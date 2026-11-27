"""Step 3: Build the clean question-level master dataset.

- Parses every paper into questions with options.
- Groups consecutive questions sharing a repeated preamble (RC passage / DI-LR set)
  into a `set_id`, stores the shared context once in sets.csv, and keeps only the
  question-specific stem in questions.csv (original wording preserved).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import pandas as pd
from catlib import DATA, TXT, norm_section, paper_meta, parse_file, split_body

MIN_SHARED_CHARS = 400  # instructions (~250ch) must not form sets; passages/DILR sets are longer


def lcp(a, b):
    n = 0
    for x, y in zip(a, b):
        if x != y:
            break
        n += 1
    return n


qrows, srows = [], []
for f in sorted(TXT.glob("*.txt")):
    paper, year, slot = paper_meta(f)
    qs = parse_file(f)
    for q in qs:
        q["section"] = norm_section(q["section_raw"])
        q["pre"], q["opts"] = split_body(q["lines"])
        if q["qtype"] == "SA":  # TITA: numbered lines are sentences, not options
            q["pre"], q["opts"] = [l for l in q["lines"] if l not in ("Options", "Type in the answer: ____________________")], []
        q["words"] = " ".join(q["pre"]).split()

    # group consecutive questions with a long shared line-prefix
    groups, i = [], 0
    while i < len(qs):
        j, common = i, None
        while j + 1 < len(qs) and qs[j + 1]["section"] == qs[i]["section"]:
            k = lcp(qs[i]["words"], qs[j + 1]["words"])
            shared = " ".join(qs[i]["words"][:k])
            if len(shared) < (MIN_SHARED_CHARS if qs[i]["section"] == "VARC" else 150):
                break
            common = k if common is None else min(common, k)
            j += 1
        groups.append((i, j, common or 0))
        i = j + 1

    for gi, (a, b, k) in enumerate(groups):
        members = qs[a:b + 1]
        set_id = f"{paper}_{members[0]['section']}_S{gi:02d}" if b > a else ""
        if set_id:
            ctx = " ".join(members[0]["words"][:k])
            srows.append({"set_id": set_id, "paper": paper, "year": year, "slot": slot,
                          "section": members[0]["section"], "n_questions": len(members),
                          "first_qno": members[0]["qno"], "last_qno": members[-1]["qno"],
                          "is_rc_passage": members[0]["section"] == "VARC",
                          "context_chars": len(ctx), "context_text": ctx})
        for q in members:
            stem_lines = [" ".join(q["words"][k:])] if set_id else q["pre"]
            qrows.append({
                "uid": f"{paper}_{q['section']}_{q['qno']:03d}", "paper": paper, "year": year, "slot": slot,
                "section": q["section"], "section_raw": q["section_raw"], "qno": q["qno"],
                "qid_official": q["qid"], "format": {"SA": "TITA", "MCQ": "MCQ"}.get(q["qtype"], q["qtype"] or "UNKNOWN"),
                "set_id": set_id, "n_options": len(q["opts"]),
                "stem": "\n".join(stem_lines), "options": " || ".join(q["opts"]),
                "stem_chars": len(" ".join(stem_lines)),
                "flag_image_or_empty": len(" ".join(stem_lines + q["opts"])) < 25,
            })

Q = pd.DataFrame(qrows)
S = pd.DataFrame(srows)
assert not Q.uid.duplicated().any(), "duplicate uids"
Q.to_csv(DATA / "questions_raw.csv", index=False, encoding="utf-8-sig")
S.to_csv(DATA / "sets_raw.csv", index=False, encoding="utf-8-sig")
print("questions", len(Q), "sets", len(S))
print(S.groupby(["section"]).agg(sets=("set_id", "count"), avg_q=("n_questions", "mean")).to_string())
modern = S[S.year >= 2017]
print("\nModern sets per paper by section:\n", modern.groupby(["paper", "section"]).size().unstack(fill_value=0).to_string())
print("\nNon-set (standalone) modern questions by section:\n",
      Q[(Q.year >= 2017) & (Q.set_id == "")].groupby(["paper", "section"]).size().unstack(fill_value=0).to_string())
