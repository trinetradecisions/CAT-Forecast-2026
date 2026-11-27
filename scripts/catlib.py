"""Shared parsing utilities for CAT papers."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TXT = ROOT / "data" / "raw_text"
DATA = ROOT / "data"

NOISE = re.compile(r"^(CAT \d{4}.*Question Paper.*|\d+ / \d+|=====PAGE \d+=====|Option \d ID : \d+|"
                   r"Common Admission Test - Indian Institutes of Management|Subject|Paper|Test Date|Test Time|"
                   r"CAT \d{4}( - Slot \d Question Paper)?|Slot \d|\d{2}/\d{2}/\d{4}|\d{1,2}:\d{2} [AP]M - .*)$")
SEC_RE = re.compile(r"^Section : (.+)$")
Q_RE = re.compile(r"^Q\.(\d+)$")
QT_RE = re.compile(r"^Question Type : (\w+)")
QID_RE = re.compile(r"^Question ID : (\d+)")
OPT_START = re.compile(r"^([1-5])\.(?:\s+(.*))?$")
TITA = "Type in the answer: ____________________"


def norm_section(s):
    s = (s or "").lower()
    if re.search(r"quant|^qa$", s):
        return "QA"
    if re.search(r"varc|verbal|english|reading|language", s):
        return "VARC"
    if re.search(r"dilr|data interp|logical|reasoning|data suff|analytical", s):
        return "DILR"
    return "OTHER"


def parse_file(path):
    lines = [l.strip() for l in path.read_text(encoding="utf-8").splitlines()]
    section, cur, out, pending = None, None, [], []
    for s in lines:
        if not s or NOISE.match(s) or s.startswith("SubQuestion No"):
            continue
        if m := SEC_RE.match(s):
            section = m[1].strip()
            continue
        if m := Q_RE.match(s):
            qno = int(m[1])
            if cur and cur["qno"] == qno and cur["section_raw"] == section:
                continue  # page-break continuation
            if cur:
                out.append(cur)
            cur = {"section_raw": section, "qno": qno, "lines": pending, "qtype": "", "qid": "", "closed": False}
            pending = []
            continue
        if cur is None:
            continue
        if cur["closed"] and not QID_RE.match(s):
            pending.append(s)  # text printed after a closed question belongs to the next one
            continue
        if re.match(r"^Question \d+ - continued", s):
            s = re.sub(r"^Question \d+ - continued\s*", "", s)
            if not s:
                continue
        if m := QT_RE.match(s):
            cur["qtype"] = m[1]
            cur["closed"] = True
            continue
        if m := QID_RE.match(s):
            cur["qid"] = m[1]
            continue
        cur["lines"].append(s)
    if cur:
        out.append(cur)
    return out


def split_body(lines):
    """Return (pre_option_lines, options list). Options are '1.'..'5.' blocks after the stem."""
    lines = [l for l in lines if l not in ("Options", TITA)]
    # Find first option '1.' such that subsequent numbering is 1,2,3,4(,5)
    idx = None
    for i, l in enumerate(lines):
        m = OPT_START.match(l)
        if m and m[1] == "1":
            # verify a '2.' later
            if any(OPT_START.match(x) and OPT_START.match(x)[1] == "2" for x in lines[i + 1:]):
                idx = i  # keep last valid start (options come at end; numbered lists in passages appear earlier)
    if idx is None:
        return lines, []
    pre, rest = lines[:idx], lines[idx:]
    opts, curo = [], None
    expected = 1
    for l in rest:
        m = OPT_START.match(l)
        if m and int(m[1]) == expected:
            if curo is not None:
                opts.append(" ".join(curo).strip())
            curo = [m[2] or ""]
            expected += 1
        elif curo is not None:
            curo.append(l)
    if curo is not None:
        opts.append(" ".join(curo).strip())
    return pre, opts


def paper_meta(path):
    name = path.stem.replace("-Official-Question-Paper-PDF", "")
    year = int(re.search(r"CAT-(\d{4})", name)[1])
    slot = re.search(r"Slot-(\d)", name)
    return name, year, int(slot[1]) if slot else 0
