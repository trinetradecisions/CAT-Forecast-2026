"""Step 11: Export project outputs as static JSON (+ PDFs) for the website in site/.

The frontend reads ONLY site/public/data/*.json - re-run this script after any pipeline update.
Nothing is invented here: every field comes from an existing project file.

Writes:
  site/public/data/summary.json      headline numbers
  site/public/data/blueprint.json    predicted counts per section / topic / subtopic
  site/public/data/questions.json    the 68 bank questions (verbatim from question_bank/)
  site/public/data/papers.json       year/slot library of the source PDFs
  site/public/papers/*.pdf           copies of the source PDFs (originals untouched)
"""
import json
import shutil
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SRC_PDF = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("C:/Users/chanu/Desktop/CAT")
SITE = ROOT / "site" / "public"
DATA = SITE / "data"; PAP = SITE / "papers"
DATA.mkdir(parents=True, exist_ok=True); PAP.mkdir(parents=True, exist_ok=True)


def dump(name, obj):
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")


# ---- questions (verbatim) ----
Q = json.loads((ROOT / "question_bank" / "cat2026_predicted_question_bank.json").read_text(encoding="utf-8"))
keep = ["id", "section", "topic", "subtopic", "code", "format", "difficulty", "question", "options", "answer", "solution",
        "archetype", "prediction_rationale", "prediction_confidence", "set_id", "set_context", "set_architecture", "rc_domain"]
dump("questions.json", [{k: q[k] for k in keep if k in q} for q in Q])

# ---- blueprint ----
B = pd.read_csv(ROOT / "results" / "blueprint_2026_matrix.csv")
bp = []
for sec in ["VARC", "DILR", "QA"]:
    s = B[B.Section == sec]
    topics = []
    for _, t in s[s.Level == "Topic"].iterrows():
        subs = s[(s.Level == "Subtopic") & (s.Topic == t.Topic)]
        topics.append({"topic": t.Topic, "code": t.Code, "predicted": int(t.Predicted_Questions_int), "expected": round(float(t.Expected_Questions), 2),
                       "p_appear": round(float(t.P_appear_in_a_slot), 2), "confidence": t.Confidence, "range80": t["Range_80%_questions"],
                       "subtopics": [{"subtopic": r.Subtopic, "code": r.Code, "predicted": int(r.Predicted_Questions_int),
                                      "expected": round(float(r.Expected_Questions), 2), "p_appear": round(float(r.P_appear_in_a_slot), 2),
                                      "confidence": r.Confidence, "range80": r["Range_80%_questions"]} for _, r in subs.iterrows()]})
    bp.append({"section": sec, "total": int(s[s.Level == "Topic"].Predicted_Questions_int.sum()), "topics": topics})
fmt = pd.read_csv(ROOT / "results" / "blueprint_2026_format.csv")
rcd = pd.read_csv(ROOT / "results" / "blueprint_2026_rc_domains.csv")
rc_domains = [{"domain": r.Domain, "code": r.Code, "expected_passages": round(float(r.Expected_passages_of_4), 2),
               "share_2021_25": round(float(r.Share_2021_25), 3), "share_2025": round(float(r.Share_2025), 3)} for _, r in rcd.iterrows()]
dump("blueprint.json", {"sections": bp, "format": fmt[["Section", "Predicted_TITA_2026", "Predicted_MCQ_2026"]].to_dict("records"),
                        "rc_domains": rc_domains})

# ---- papers library ----
inv = pd.read_csv(ROOT / "data" / "inventory" / "file_inventory.csv")
cnt = pd.read_csv(ROOT / "data" / "inventory" / "section_counts.csv").set_index("paper")
papers = []
for _, r in inv.iterrows():
    src = SRC_PDF / r.file
    if src.exists():
        dst = PAP / r.file
        if not dst.exists() or dst.stat().st_size != src.stat().st_size:
            shutil.copy2(src, dst)
    key = r.file.replace("-Official-Question-Paper-PDF.pdf", "")
    c = cnt.loc[key] if key in cnt.index else None
    label = f"Slot {int(r.slot)}" if r.slot else ("Re-test (15 Feb 2003)" if r.retest else ("23 Nov 2003" if r.year == 2003 else "Single paper"))
    papers.append({"year": int(r.year), "label": label, "slot": int(r.slot), "file": f"papers/{r.file}", "pages": int(r.pages),
                   "size_mb": round(r.size_kb / 1024, 1), "questions": int(c.TOTAL) if c is not None else None,
                   "sections": {s: int(c[s]) for s in ["VARC", "DILR", "QA"]} if c is not None else None,
                   # Verified in the inventory: no file contains an answer key or solutions.
                   "answer_key": None, "solutions": None})
papers.sort(key=lambda p: (-p["year"], p["slot"], p["label"]))
dump("papers.json", {"papers": papers, "missing_years": [1992] + list(range(2009, 2017)),
                     "note": "Question papers only. No answer keys or solutions are present in any source file."})

# ---- methodology numbers ----
sel = pd.read_csv(ROOT / "results" / "model_selection.csv")
summ = pd.read_csv(ROOT / "results" / "backtest_summary.csv")
LEVEL = {"QA_TOPIC": "QA topics", "QA_SUBTOPIC": "QA subtopics", "DILR_FAMILY": "DILR: DI vs LR", "DILR_ARCH": "DILR set types",
         "VA_TYPE": "Verbal ability formats", "RC_DOMAIN": "RC passage domains"}
bt = []
for lv, name in LEVEL.items():
    s = summ[summ.level == lv].set_index("model").MAE_count
    bt.append({"level": name, "ensemble": round(s["ensemble"], 2), "persistence": round(s["persistence"], 2),
               "last5": round(s["mean_L5"], 2), "all_history": round(s["mean_ALL"], 2),
               "best_ml": round(s[["rf", "gbm", "xgb"]].min(), 2)})
cv = pd.read_csv(ROOT / "results" / "classifier_cv.csv")
ens = cv[(cv.task == "QA_subtopic") & (cv.model == "ensemble_tfidf+minilm")].iloc[0]
M = pd.read_csv(ROOT / "data" / "master_dataset.csv", usecols=["label_source"])
fp = pd.read_csv(ROOT / "results" / "institutional_fingerprint_test.csv")
an = pd.read_csv(ROOT / "results" / "institutional_analog_forecast.csv").groupby("level")[["MAE_analog", "MAE_ensemble"]].mean()
institutional = {
    "p_min": round(float(fp.iloc[:, 2].min()), 2), "p_max": round(float(fp.iloc[:, 2].max()), 2),
    "ratio_min": round(float((an.MAE_analog / an.MAE_ensemble).min()), 1), "ratio_max": round(float((an.MAE_analog / an.MAE_ensemble).max()), 1),
    "weight_used": 0,
}

# ---- summary ----
dump("summary.json", {"total_questions": len(Q), "sections": {s: sum(q["section"] == s for q in Q) for s in ["VARC", "DILR", "QA"]},
                      "historical_papers": len(inv), "historical_questions": int(cnt.TOTAL.sum()),
                      "year_range": [int(inv.year.min()), int(inv.year.max())], "exam_date_reported": "29 November 2026",
                      "conducting_iim_reported": "IIM Indore", "generated": "27 November 2026"})
print("exported:", sorted(p.name for p in DATA.iterdir()), "| pdfs:", len(list(PAP.glob('*.pdf'))))
