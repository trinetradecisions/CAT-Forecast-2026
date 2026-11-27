"""Step 9: CAT 2026 predicted blueprint.

Structure (reported for CAT 2026 by multiple sources; unchanged from 2024-25): 68 questions, 120 min,
VARC 24 (4 RC passages x 4 = 16, VA 8) | DILR 22 | QA 22. +3 correct, -1 wrong MCQ, 0 for wrong TITA.

Base case     = validated ensemble shares (results/predicted_shares_2026.csv), QA subtopics reconciled
                top-down to the QA topic forecast.
Conservative  = mean of 2023-2025 (recent pattern continues).
Disruptive    = 50/50 mix of ensemble and the full-history (1991-2025) mean + the 2021-23 structure
                (VARC 24 / DILR 20 / QA 22 = 66 q) - a meaningful structural change scenario.
Probability of appearance (per slot) = Platt-calibrated on 2019-2025 backtest slot outcomes
                (logistic regression of presence on log expected count), separately per level.
Difficulty   = PROXY ONLY (complexity index tertiles fixed on 2017-2022); no ground-truth labels exist.
Outputs: results/blueprint_2026.xlsx (+ csv per sheet)
"""
import os
import sys
import warnings

sys.path.insert(0, os.path.dirname(__file__))
warnings.filterwarnings("ignore")
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

from catlib import DATA, ROOT

RES = ROOT / "results"
P = pd.read_csv(RES / "predicted_shares_2026.csv")
CAL = pd.read_csv(RES / "backtest_slot_predictions_ensemble.csv")
M = pd.read_csv(DATA / "master_dataset.csv")
DNA = pd.read_csv(DATA / "question_dna.csv")

BASE = {"VARC": 24, "DILR": 22, "QA": 22}
RC_Q, VA_Q = 16, 8
NAMES = {
    "ARITH": "Arithmetic", "ALG": "Algebra", "GEOM": "Geometry & Mensuration", "NUM": "Number Systems", "MOD": "Modern Maths",
    "ARITH_PCT": "Percentages", "ARITH_PL": "Profit, Loss & Discount", "ARITH_INT": "Simple & Compound Interest",
    "ARITH_RATIO": "Ratio, Proportion & Variation", "ARITH_AVG": "Averages", "ARITH_MIX": "Mixtures & Alligation",
    "ARITH_TW": "Time & Work / Pipes", "ARITH_TSD": "Time, Speed & Distance",
    "ALG_LIN": "Linear Equations", "ALG_QUAD": "Quadratics & Polynomials", "ALG_INEQ": "Inequalities, Modulus & Max-Min",
    "ALG_FUNC": "Functions & Graphs", "ALG_LOG": "Logarithms, Exponents & Surds", "ALG_PROG": "Progressions & Series",
    "GEOM_TRI": "Triangles", "GEOM_CIRC": "Circles", "GEOM_POLY": "Quadrilaterals & Polygons", "GEOM_COORD": "Coordinate Geometry",
    "GEOM_MENS": "Mensuration (2D/3D)", "NUM_FACT": "Factors, Divisibility & HCF-LCM", "NUM_REM": "Remainders",
    "NUM_DIGIT": "Digits & Number Formation", "NUM_INT": "Integer Solutions & Properties",
    "MOD_PNC": "Permutations & Combinations", "MOD_PROB": "Probability", "MOD_SET": "Set Theory & Venn",
    "TABLE_DI": "DI - Tables", "CHART_DI": "DI - Charts/Graphs", "CASELET_DI": "DI - Caselets",
    "ARRANGE": "LR - Arrangements", "GAMES_TOURN": "LR - Games & Tournaments", "SCHEDULING": "LR - Scheduling & Timelines",
    "DISTRIBUTION": "LR - Distribution/Matching", "ROUTES_NETWORK": "LR - Routes & Networks", "VENN_SETS": "LR - Venn/Set-based",
    "NUMBER_PUZZLE": "LR - Number Puzzles/Grids", "LOGICAL_DEDUCTION": "LR - Logical Deduction/Rules",
    "VA_PARA_JUMBLE": "Para Jumbles", "VA_PARA_SUMMARY": "Para Summary", "VA_ODD_ONE_OUT": "Odd Sentence Out",
    "VA_SENTENCE_PLACEMENT": "Sentence Placement",
}


def largest_remainder(shares, total):
    raw = np.asarray(shares) * total
    base = np.floor(raw).astype(int)
    rem = total - base.sum()
    order = np.argsort(-(raw - base))
    base[order[:rem]] += 1
    return base


def calibrator(level):
    d = CAL[CAL.level == level]
    X = np.log(d.expected_count.clip(lower=1e-3)).values.reshape(-1, 1)
    if d.present.nunique() < 2:
        return lambda lam: np.ones_like(lam)
    lr = LogisticRegression(C=1e3).fit(X, d.present.values)
    return lambda lam: lr.predict_proba(np.log(np.clip(lam, 1e-3, None)).reshape(-1, 1))[:, 1]


def conf_label(sd_q, p):
    if sd_q <= 0.5 and (p >= 0.85 or p <= 0.15):
        return "High"
    if sd_q <= 1.0:
        return "Medium"
    return "Low"


rows = []
# ---- QA: topic level then reconcile subtopics ----
qt = P[P.level == "QA_TOPIC"].set_index("category"); qs = P[P.level == "QA_SUBTOPIC"].set_index("category")
qs = qs.assign(topic=qs.index.str.split("_").str[0])
qs["recon"] = qs.groupby("topic").pred_share.transform(lambda s: s / s.sum()) * qs.topic.map(qt.pred_share)
cal_t, cal_s = calibrator("QA_TOPIC"), calibrator("QA_SUBTOPIC")
qt_cnt = largest_remainder(qt.pred_share.values, BASE["QA"])
for (c, r), n in zip(qt.iterrows(), qt_cnt):
    lam = r.pred_share * BASE["QA"]
    rows.append({"Section": "QA", "Level": "Topic", "Topic": NAMES[c], "Code": c, "Subtopic": "(all)", "Expected_Questions": lam,
                 "Predicted_Questions_int": n, "Expected_Marks": 3 * lam, "Weightage_%_of_section": 100 * r.pred_share,
                 "Weightage_%_of_paper": 100 * lam / 68, "P_appear_in_a_slot": cal_t(np.array([lam]))[0],
                 "Range_80%_questions": f"{max(0, lam - 1.28 * r.resid_sd_share * 22):.1f}-{lam + 1.28 * r.resid_sd_share * 22:.1f}",
                 "Confidence": conf_label(r.resid_sd_share * 22, cal_t(np.array([lam]))[0]),
                 "Share_2025": r.last_year_share_2025, "Share_2021_25": r.share_2021_25, "Share_pre2017": r.share_pre2017})
# subtopic integers allocated within each topic's integer count
for t, n_t in zip(qt.index, qt_cnt):
    sub = qs[qs.topic == t]
    ints = largest_remainder((sub.recon / sub.recon.sum()).values, n_t)
    for (c, r), n in zip(sub.iterrows(), ints):
        lam = r.recon * BASE["QA"]
        p = cal_s(np.array([lam]))[0]
        rows.append({"Section": "QA", "Level": "Subtopic", "Topic": NAMES[t], "Code": c, "Subtopic": NAMES.get(c, c),
                     "Expected_Questions": lam, "Predicted_Questions_int": n, "Expected_Marks": 3 * lam,
                     "Weightage_%_of_section": 100 * r.recon, "Weightage_%_of_paper": 100 * lam / 68, "P_appear_in_a_slot": p,
                     "Range_80%_questions": f"{max(0, lam - 1.28 * r.resid_sd_share * 22):.1f}-{lam + 1.28 * r.resid_sd_share * 22:.1f}",
                     "Confidence": conf_label(r.resid_sd_share * 22, p), "Share_2025": r.last_year_share_2025,
                     "Share_2021_25": r.share_2021_25, "Share_pre2017": r.share_pre2017})

# ---- DILR ----
da = P[P.level == "DILR_ARCH"].set_index("category"); df_ = P[P.level == "DILR_FAMILY"].set_index("category")
fam = da.index.map(lambda c: "DI" if c.endswith("_DI") else "LR")
da["recon"] = da.pred_share / da.groupby(fam).pred_share.transform("sum") * fam.map(df_.pred_share)
cal_a = calibrator("DILR_ARCH")
ints = largest_remainder(da.recon.values, BASE["DILR"])
for f in ["DI", "LR"]:
    lam = df_.loc[f, "pred_share"] * 22
    rows.append({"Section": "DILR", "Level": "Topic", "Topic": "Data Interpretation" if f == "DI" else "Logical Reasoning", "Code": f,
                 "Subtopic": "(all)", "Expected_Questions": lam, "Predicted_Questions_int": int(sum(n for c, n in zip(da.index, ints) if (c.endswith('_DI')) == (f == 'DI'))),
                 "Expected_Marks": 3 * lam, "Weightage_%_of_section": 100 * df_.loc[f, "pred_share"], "Weightage_%_of_paper": 100 * lam / 68,
                 "P_appear_in_a_slot": 1.0, "Range_80%_questions": f"{max(0, lam - 1.28 * df_.loc[f, 'resid_sd_share'] * 22):.1f}-{lam + 1.28 * df_.loc[f, 'resid_sd_share'] * 22:.1f}",
                 "Confidence": conf_label(df_.loc[f, "resid_sd_share"] * 22, 1.0), "Share_2025": df_.loc[f, "last_year_share_2025"],
                 "Share_2021_25": df_.loc[f, "share_2021_25"], "Share_pre2017": df_.loc[f, "share_pre2017"]})
for (c, r), n in zip(da.iterrows(), ints):
    lam = r.recon * 22; p = cal_a(np.array([lam]))[0]
    rows.append({"Section": "DILR", "Level": "Subtopic", "Topic": "Data Interpretation" if c.endswith("_DI") else "Logical Reasoning",
                 "Code": c, "Subtopic": NAMES[c], "Expected_Questions": lam, "Predicted_Questions_int": n, "Expected_Marks": 3 * lam,
                 "Weightage_%_of_section": 100 * r.recon, "Weightage_%_of_paper": 100 * lam / 68, "P_appear_in_a_slot": p,
                 "Range_80%_questions": f"{max(0, lam - 1.28 * r.resid_sd_share * 22):.1f}-{lam + 1.28 * r.resid_sd_share * 22:.1f}",
                 "Confidence": conf_label(r.resid_sd_share * 22, p), "Share_2025": r.last_year_share_2025,
                 "Share_2021_25": r.share_2021_25, "Share_pre2017": r.share_pre2017})

# ---- VARC ----
rows.append({"Section": "VARC", "Level": "Topic", "Topic": "Reading Comprehension", "Code": "RC", "Subtopic": "(4 passages x 4 q)",
             "Expected_Questions": 16, "Predicted_Questions_int": 16, "Expected_Marks": 48, "Weightage_%_of_section": 100 * 16 / 24,
             "Weightage_%_of_paper": 100 * 16 / 68, "P_appear_in_a_slot": 1.0, "Range_80%_questions": "16-16", "Confidence": "High (structural)",
             "Share_2025": 16 / 24, "Share_2021_25": 16 / 24, "Share_pre2017": np.nan})
rows.append({"Section": "VARC", "Level": "Topic", "Topic": "Verbal Ability", "Code": "VA", "Subtopic": "(all)",
             "Expected_Questions": 8, "Predicted_Questions_int": 8, "Expected_Marks": 24, "Weightage_%_of_section": 100 * 8 / 24,
             "Weightage_%_of_paper": 100 * 8 / 68, "P_appear_in_a_slot": 1.0, "Range_80%_questions": "8-8", "Confidence": "High (structural)",
             "Share_2025": 8 / 24, "Share_2021_25": 8 / 24, "Share_pre2017": np.nan})
va = P[P.level == "VA_TYPE"].set_index("category"); cal_v = calibrator("VA_TYPE")
for (c, r), n in zip(va.iterrows(), largest_remainder(va.pred_share.values, VA_Q)):
    lam = r.pred_share * VA_Q; p = cal_v(np.array([lam]))[0]
    rows.append({"Section": "VARC", "Level": "Subtopic", "Topic": "Verbal Ability", "Code": c, "Subtopic": NAMES[c], "Expected_Questions": lam,
                 "Predicted_Questions_int": n, "Expected_Marks": 3 * lam, "Weightage_%_of_section": 100 * lam / 24,
                 "Weightage_%_of_paper": 100 * lam / 68, "P_appear_in_a_slot": p,
                 "Range_80%_questions": f"{max(0, lam - 1.28 * r.resid_sd_share * VA_Q):.1f}-{lam + 1.28 * r.resid_sd_share * VA_Q:.1f}",
                 "Confidence": conf_label(r.resid_sd_share * VA_Q, p), "Share_2025": r.last_year_share_2025,
                 "Share_2021_25": r.share_2021_25, "Share_pre2017": r.share_pre2017})
rd = P[P.level == "RC_DOMAIN"].set_index("category")
DOM = {"SCI": "Science", "ARTS": "Arts, Literature & Culture", "ECON": "Economics & Business", "SOC": "Sociology & Anthropology",
       "TECH": "Technology & AI", "PHIL": "Philosophy", "HIST": "History", "ENV": "Environment & Ecology", "POL": "Politics & Policy",
       "PSY": "Psychology & Cognition", "LANG": "Language & Linguistics"}
domrows = []
for c, r in rd.sort_values("pred_share", ascending=False).iterrows():
    domrows.append({"Domain": DOM[c], "Code": c, "Expected_passages_of_4": 4 * r.pred_share, "P_at_least_one_passage": 1 - (1 - r.pred_share) ** 4,
                    "Share_2021_25": r.share_2021_25, "Share_2025": r.last_year_share_2025})
B = pd.DataFrame(rows)

# ---- integrity checks ----
for sec, n in BASE.items():
    tot = B[(B.Section == sec) & (B.Level == ("Topic"))].Predicted_Questions_int.sum()
    assert tot == n, (sec, tot)
assert B[(B.Section == "QA") & (B.Level == "Subtopic")].Predicted_Questions_int.sum() == 22
assert B[(B.Section == "DILR") & (B.Level == "Subtopic")].Predicted_Questions_int.sum() == 22
assert B[(B.Section == "VARC") & (B.Level == "Subtopic")].Predicted_Questions_int.sum() == 8

# ---- scenarios ----
sc = []
for level, size in [("QA_TOPIC", 22), ("DILR_FAMILY", 22), ("VA_TYPE", 8)]:
    p = P[P.level == level].set_index("category")
    cons = p.share_2021_25  # conservative: recent (2021-25 current-structure) average
    disr = 0.5 * p.pred_share + 0.5 * p.share_mean_ALL
    size_d = {"QA_TOPIC": 22, "DILR_FAMILY": 20, "VA_TYPE": 8}[level]
    for c in p.index:
        sc.append({"Level": level, "Category": NAMES.get(c, c), "Conservative_q": cons[c] * size, "Base_q": p.pred_share[c] * size,
                   "Disruptive_q": disr[c] / disr.sum() * size_d})
SC = pd.DataFrame(sc)

# ---- format distribution (TITA) ----
tita = M[M.year >= 2021].groupby(["year", "paper", "section"]).format.apply(lambda s: (s == "TITA").sum()).groupby(["year", "section"]).mean().unstack()
fmt = pd.DataFrame({"Section": tita.columns, "TITA_2021_25_mean": tita.mean().values, "TITA_2023_25_mean": tita.loc[2023:].mean().values,
                    "TITA_2025": tita.loc[2025].values})
fmt["Predicted_TITA_2026"] = fmt.TITA_2023_25_mean.round().astype(int)
fmt["Predicted_MCQ_2026"] = fmt.Section.map(BASE) - fmt.Predicted_TITA_2026

# ---- difficulty proxy ----
q = DNA[(DNA.section == "QA") & DNA.complexity_index.notna()]
lo, hi = q[q.year.between(2017, 2022)].complexity_index.quantile([1 / 3, 2 / 3])
q = q.assign(band=pd.cut(q.complexity_index, [-np.inf, lo, hi, np.inf], labels=["Lower", "Middle", "Upper"]))
yb = q[q.year >= 2017].groupby("year").band.value_counts(normalize=True).unstack()
diff = pd.DataFrame({"Band (complexity proxy)": yb.columns, "2023-25 mean share": yb.loc[2023:].mean().values,
                     "Predicted 2026 QA questions": (yb.loc[2023:].mean().values * 22)})
dl = M[(M.section == "DILR") & (M.year >= 2017)].groupby(["year", "dilr_set_gold"]).agg(n=("uid", "size"), chars=("stem_chars", "sum"))
dset = dl.groupby("year").agg(sets_per_slot=("n", lambda s: len(s)), mean_q_per_set=("n", "mean"))
dset["sets_per_slot"] = dset.sets_per_slot / M[M.year >= 2017].groupby("year").paper.nunique()

out = RES / "blueprint_2026.xlsx"
with pd.ExcelWriter(out) as xw:
    B.round(3).to_excel(xw, sheet_name="blueprint_matrix", index=False)
    pd.DataFrame(domrows).round(3).to_excel(xw, sheet_name="RC_domains", index=False)
    SC.round(2).to_excel(xw, sheet_name="scenarios", index=False)
    fmt.round(2).to_excel(xw, sheet_name="format_TITA", index=False)
    diff.round(3).to_excel(xw, sheet_name="difficulty_proxy_QA", index=False)
    dset.round(2).to_excel(xw, sheet_name="DILR_set_structure")
B.to_csv(RES / "blueprint_2026_matrix.csv", index=False)
pd.DataFrame(domrows).to_csv(RES / "blueprint_2026_rc_domains.csv", index=False)
SC.to_csv(RES / "blueprint_2026_scenarios.csv", index=False)
fmt.to_csv(RES / "blueprint_2026_format.csv", index=False)
diff.to_csv(RES / "blueprint_2026_difficulty_proxy.csv", index=False)
pd.set_option("display.width", 220)
print(B[["Section", "Level", "Topic", "Subtopic", "Expected_Questions", "Predicted_Questions_int", "Weightage_%_of_section",
         "P_appear_in_a_slot", "Range_80%_questions", "Confidence"]].round(2).to_string(index=False))
print(pd.DataFrame(domrows).round(2).to_string(index=False))
print(SC.round(2).to_string(index=False)); print(fmt.to_string(index=False)); print(diff.round(2).to_string(index=False)); print(dset.round(2))
