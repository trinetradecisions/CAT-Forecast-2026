"""Step 2: Structural parse of every paper -> question-level skeleton.

For each file: split into sections and questions, capture question type,
option count, text length, and flag questions whose text is empty / tiny
(likely image-only, needs OCR or manual entry) or that contain flattened math.
Writes data/inventory/question_skeleton.csv and section_counts.csv.
"""
import re
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
TXT = ROOT / "data" / "raw_text"
OUT = ROOT / "data" / "inventory"

NOISE = re.compile(r"^(CAT \d{4}.*Question Paper.*|\d+ / \d+|=====PAGE \d+=====|Option \d ID : \d+)$")
SEC_RE = re.compile(r"^Section : (.+)$")
Q_RE = re.compile(r"^Q\.(\d+)$")
QT_RE = re.compile(r"^Question Type : (\w+)")
QID_RE = re.compile(r"^Question ID : (\d+)")
OPT_RE = re.compile(r"^([1-5])\.(\s|$)")


def parse(path):
    lines = [l.rstrip() for l in path.read_text(encoding="utf-8").splitlines()]
    section, cur, out = None, None, []
    for l in lines:
        s = l.strip()
        if not s or NOISE.match(s):
            continue
        if m := SEC_RE.match(s):
            section = m[1].strip()
            continue
        if m := Q_RE.match(s):
            qno = int(m[1])
            # Page-break continuation: same question number re-opened in same section
            if cur and cur["qno"] == qno and cur["section_raw"] == section:
                cur["continued"] = True
                continue
            if cur:
                out.append(cur)
            cur = {"section_raw": section, "qno": qno, "body": [], "qtype": "", "qid": "", "continued": False}
            continue
        if cur is not None and re.match(r"^Question \d+ - continued", s):
            s = re.sub(r"^Question \d+ - continued\s*", "", s)
            if not s:
                continue
        if cur is None:
            continue
        if m := QT_RE.match(s):
            cur["qtype"] = m[1]
            continue
        if m := QID_RE.match(s):
            cur["qid"] = m[1]
            continue
        cur["body"].append(s)
    if cur:
        out.append(cur)
    return out


def norm_section(s):
    s = (s or "").lower()
    if re.search(r"quant|^qa$", s):  # incl. 'Quantitative Ability and Data Sufficiency'
        return "QA"
    if re.search(r"varc|verbal|english|reading|language", s):
        return "VARC"
    if re.search(r"dilr|data interp|logical|reasoning|data suff|analytical", s):
        return "DILR"
    if re.search(r"quant|qa|math|problem solving", s):
        return "QA"
    return "OTHER"


rows = []
for f in sorted(TXT.glob("*.txt")):
    year = int(re.search(r"CAT-(\d{4})", f.name)[1])
    slot = re.search(r"Slot-(\d)", f.name)
    paper = f.stem.replace("-Official-Question-Paper-PDF", "")
    for q in parse(f):
        body = q["body"]
        # Drop recent-era passage preamble repeated before each RC question; keep stem heuristically
        stem_lines = [b for b in body if not OPT_RE.match(b) and b not in ("Options", "Type in the answer: ____________________")]
        n_opts = sum(1 for b in body if OPT_RE.match(b))
        text = " ".join(stem_lines)
        rows.append({
            "paper": paper, "year": year, "slot": int(slot[1]) if slot else 0,
            "section_raw": q["section_raw"], "section": norm_section(q["section_raw"]),
            "qno": q["qno"], "qid_official": q["qid"], "qtype": q["qtype"] or "UNKNOWN",
            "n_options_detected": n_opts, "text_chars": len(text),
            "has_passage": "Comprehension:" in body or any("passage" in b.lower() for b in body[:3]),
            "flag_image_or_empty": len(text) < 25,
            "flag_math_flattened": bool(re.search(r"\b\d{5,}\b|\?\s*$|^\s*$", text)) and norm_section(q["section_raw"]) == "QA",
            "text": text,
        })

df = pd.DataFrame(rows)
df.insert(0, "uid", df.paper + "_" + df.section + "_" + df.qno.astype(str).str.zfill(3))
df["dup_uid"] = df.duplicated("uid", keep=False)
df.to_csv(OUT / "question_skeleton.csv", index=False, encoding="utf-8-sig")

sc = (df.groupby(["paper", "year", "slot", "section"]).size().unstack(fill_value=0))
sc["TOTAL"] = sc.sum(axis=1)
flags = df.groupby("paper").agg(image_or_empty=("flag_image_or_empty", "sum"),
                                 math_flattened=("flag_math_flattened", "sum"),
                                 unknown_type=("qtype", lambda s: (s == "UNKNOWN").sum()),
                                 tita=("qtype", lambda s: (s == "SA").sum()))
sc = sc.reset_index().merge(flags, on="paper")
sc.to_csv(OUT / "section_counts.csv", index=False)
print(sc.to_string(index=False))
print("\nRaw section labels:\n", df.groupby("section_raw").size().sort_values(ascending=False).to_string())
print("\nTotal questions:", len(df), "| image/empty:", df.flag_image_or_empty.sum(), "| dup uids:", df.dup_uid.sum())
