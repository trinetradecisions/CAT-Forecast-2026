"""Write compact per-section dumps of modern-era (2017+) questions for gold labelling."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import pandas as pd
from catlib import DATA
Q = pd.read_csv(DATA / "questions_raw.csv"); S = pd.read_csv(DATA / "sets_raw.csv").set_index("set_id")
out = DATA / "labeling"
def short(p): return p[4:8] + "S" + p[-1]
for sec in ["QA", "DILR", "VARC"]:
    m = Q[(Q.year >= 2017) & (Q.section == sec)]
    with open(out / f"dump_{sec}.txt", "w", encoding="utf-8") as fh:
        last_set = None
        for r in m.itertuples():
            stem = (r.stem if isinstance(r.stem, str) else "").replace("\n", " ").replace("​", "")
            opts = r.options if isinstance(r.options, str) else ""
            if sec != "QA" and isinstance(r.set_id, str) and r.set_id != last_set:
                fh.write(f"\n## SET {r.set_id} ({S.loc[r.set_id,'n_questions']}q): {S.loc[r.set_id,'context_text'][:420]}\n")
            if sec != "QA" and not isinstance(r.set_id, str):
                fh.write(f"\n## NOSET {short(r.paper)}-{r.qno}\n")
            last_set = r.set_id if isinstance(r.set_id, str) else None
            lim = 230 if sec == "QA" else 170
            line = f"{short(r.paper)}-{r.qno}|{r.format}|{stem[:lim]}"
            if len(stem) < 60: line += f" [{opts[:80]}]"
            fh.write(line + "\n")
print("ok")
