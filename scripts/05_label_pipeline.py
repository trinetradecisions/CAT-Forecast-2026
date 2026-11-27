"""Step 5: Merge gold labels, train/validate topic classifiers, label the old era.

Gold (hand) labels exist for every 2017-2025 question (QA subtopic, DILR set architecture,
RC passage domain; VA/RC question type by validated rules). Classifiers are trained on the
gold set and evaluated with GroupKFold by paper (no paper leaks between train and test)
plus a temporal split (train 2017-2021 -> test 2022-2025). The best model labels 1991-2008.

Outputs:
  data/master_dataset.csv / .xlsx       question-level master dataset (all eras)
  models/qa_topic_clf.joblib            trained QA classifier
  models/dilr_arch_clf.joblib           trained DILR architecture classifier
  results/classifier_cv.csv             model comparison table
"""
import json
import os
import re
import sys
import warnings

sys.path.insert(0, os.path.dirname(__file__))
warnings.filterwarnings("ignore")
import joblib
import numpy as np
import pandas as pd
from scipy.sparse import hstack
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline, make_union
from sklearn.preprocessing import LabelEncoder
from sklearn.svm import LinearSVC
from xgboost import XGBClassifier

from catlib import DATA, ROOT
from varc_rules import is_rc, tag_varc

RES = ROOT / "results"; RES.mkdir(exist_ok=True)
MOD = ROOT / "models"; MOD.mkdir(exist_ok=True)
SEED = 42

Q = pd.read_csv(DATA / "questions_raw.csv")
S = pd.read_csv(DATA / "sets_raw.csv")
man = pd.read_csv(DATA / "manual_transcriptions.csv").set_index("uid")
for uid, r in man.iterrows():  # manual transcriptions of image-only questions
    Q.loc[Q.uid == uid, ["stem", "options"]] = [r.stem, r.options if isinstance(r.options, str) else ""]
    Q.loc[Q.uid == uid, "flag_image_or_empty"] = False
Q["stem"] = Q.stem.fillna("").str.replace("​", "", regex=False)
Q["options"] = Q.options.fillna("")
Q["short"] = Q.paper.str[4:8] + "S" + Q.paper.str[-1] + "-" + Q.qno.astype(str)
Q["text"] = Q.stem + " || " + Q.options

TOPIC_OF = lambda sub: sub.split("_")[0] if isinstance(sub, str) else None
FAMILY = {"TABLE_DI": "DI", "CHART_DI": "DI", "CASELET_DI": "DI"}

# ---------------- gold merge ----------------
gq = pd.read_csv(DATA / "labeling" / "gold_QA.csv").rename(columns={"id": "short"})
Q = Q.merge(gq, on="short", how="left")
Q.loc[Q.section != "QA", ["sub", "conf", "sec_tag"]] = np.nan

gd = pd.read_csv(DATA / "labeling" / "gold_DILR_sets.csv")
for _c in ["dilr_arch", "dilr_visual", "dilr_set_gold", "sub_pred"]:
    Q[_c] = pd.Series([None] * len(Q), dtype=object)
Q["sub_pred_prob"] = np.nan; Q["dilr_arch_prob"] = np.nan
for r in gd.itertuples():
    m = (Q.section == "DILR") & (Q.short.str.split("-").str[0] == r.paper) & Q.qno.between(r.q_from, r.q_to)
    Q.loc[m, ["dilr_arch", "dilr_visual", "dilr_set_gold"]] = [r.arch, r.visual, f"{r.paper}_Q{r.q_from}-{r.q_to}"]

dom = pd.read_csv(DATA / "labeling" / "gold_RC_domains.csv").set_index("set_id").domain
Q["rc_domain"] = Q.set_id.map(dom)
Q["varc_is_rc"] = [is_rc(s, isinstance(z, str)) if sec == "VARC" else np.nan for s, z, sec in zip(Q.stem, Q.set_id, Q.section)]
Q["varc_qtype"] = [tag_varc(s, isinstance(z, str)) if sec == "VARC" else np.nan for s, z, sec in zip(Q.stem, Q.set_id, Q.section)]

# Data-sufficiency detection (old-era format; rule, high precision)
DS_RE = re.compile(r"statement (I|1|A)\b.*alone|both (the )?statements|cannot be answered even|data (is|are) (in)?sufficient|statements? (I|A) and (II|B) together", re.I | re.S)
Q["is_data_sufficiency"] = Q.text.str.contains(DS_RE)

modern = Q.year >= 2017

# ---------------- QA classifier ----------------
qa = Q[(Q.section == "QA") & modern & Q["sub"].notna()].copy()
qa_old = Q[(Q.section == "QA") & ~modern].copy()


def clean_math(t):
    return re.sub(r"\s+", " ", t)


def featurizer():
    return make_union(
        TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, stop_words="english"),
        TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=3, sublinear_tf=True, max_features=40000),
    )


MODELS = {
    "logreg_tfidf": lambda: make_pipeline(featurizer(), LogisticRegression(C=8, max_iter=3000, class_weight="balanced")),
    "linsvc_tfidf": lambda: make_pipeline(featurizer(), LinearSVC(C=0.5, class_weight="balanced")),
    "rf_tfidf": lambda: make_pipeline(featurizer(), RandomForestClassifier(n_estimators=500, class_weight="balanced_subsample", random_state=SEED, n_jobs=-1)),
}


def eval_cv(texts, y, groups, mk, topic_fn=None):
    gkf = GroupKFold(n_splits=6)
    pred = np.empty(len(y), dtype=object)
    for tr, te in gkf.split(texts, y, groups):
        m = mk(); m.fit(texts[tr], y[tr]); pred[te] = m.predict(texts[te])
    out = {"acc": accuracy_score(y, pred), "macro_f1": f1_score(y, pred, average="macro")}
    if topic_fn:
        out["topic_acc"] = accuracy_score([topic_fn(a) for a in y], [topic_fn(b) for b in pred])
    return out, pred


def xgb_eval(texts, y, groups):
    le = LabelEncoder().fit(y)
    yy = le.transform(y)
    pred = np.empty(len(y), dtype=object)
    for tr, te in GroupKFold(n_splits=6).split(texts, yy, groups):
        f = featurizer(); Xtr = f.fit_transform(texts[tr]); Xte = f.transform(texts[te])
        m = XGBClassifier(n_estimators=300, max_depth=4, learning_rate=0.1, subsample=0.8, colsample_bytree=0.5,
                          tree_method="hist", random_state=SEED, n_jobs=4)
        # classes absent from a training fold: map through full label space
        m.fit(Xtr, yy[tr]) if len(np.unique(yy[tr])) == len(le.classes_) else None
        if len(np.unique(yy[tr])) == len(le.classes_):
            pred[te] = le.inverse_transform(m.predict(Xte))
        else:
            fb = make_pipeline(featurizer(), LogisticRegression(max_iter=2000)); fb.fit(texts[tr], y[tr]); pred[te] = fb.predict(texts[te])
    return pred


def embed(texts):
    from sentence_transformers import SentenceTransformer
    st = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2", device="cpu")
    return st.encode(list(texts), batch_size=64, show_progress_bar=False, normalize_embeddings=True)


rows = []
texts = qa.text.map(clean_math).values; y = qa["sub"].values; groups = qa.paper.values
best, best_pred, best_name = -1, None, None
for name, mk in MODELS.items():
    r, p = eval_cv(texts, y, groups, mk, TOPIC_OF)
    rows.append({"task": "QA_subtopic", "model": name, **r})
    if r["macro_f1"] > best:
        best, best_pred, best_name = r["macro_f1"], p, name
p = xgb_eval(texts, y, groups)
rows.append({"task": "QA_subtopic", "model": "xgboost_tfidf", "acc": accuracy_score(y, p), "macro_f1": f1_score(y, p, average="macro"),
             "topic_acc": accuracy_score([TOPIC_OF(a) for a in y], [TOPIC_OF(b) for b in p])})

# sentence-embedding model
E_all = embed(Q.text.map(clean_math).values)
np.save(DATA / "embeddings_minilm.npy", E_all)
Eqa = E_all[qa.index.values]
pred = np.empty(len(y), dtype=object)
for tr, te in GroupKFold(n_splits=6).split(Eqa, y, groups):
    m = LogisticRegression(C=10, max_iter=3000, class_weight="balanced").fit(Eqa[tr], y[tr]); pred[te] = m.predict(Eqa[te])
rows.append({"task": "QA_subtopic", "model": "logreg_minilm_embeddings", "acc": accuracy_score(y, pred),
             "macro_f1": f1_score(y, pred, average="macro"), "topic_acc": accuracy_score([TOPIC_OF(a) for a in y], [TOPIC_OF(b) for b in pred])})

# temporal split for the chosen family
tr = qa.year <= 2021
m = MODELS[best_name](); m.fit(texts[tr.values], y[tr.values]); pt = m.predict(texts[~tr.values])
rows.append({"task": "QA_subtopic_temporal(train<=2021,test>=2022)", "model": best_name,
             "acc": accuracy_score(y[~tr.values], pt), "macro_f1": f1_score(y[~tr.values], pt, average="macro"),
             "topic_acc": accuracy_score([TOPIC_OF(a) for a in y[~tr.values]], [TOPIC_OF(b) for b in pt])})

# ensemble: average probabilities of TF-IDF logreg and embedding logreg (CV-evaluated)
pred = np.empty(len(y), dtype=object)
for tr, te in GroupKFold(n_splits=6).split(Eqa, y, groups):
    a = MODELS["logreg_tfidf"]().fit(texts[tr], y[tr]); b = LogisticRegression(C=10, max_iter=3000, class_weight="balanced").fit(Eqa[tr], y[tr])
    pa = pd.DataFrame(a.predict_proba(texts[te]), columns=a.classes_); pb = pd.DataFrame(b.predict_proba(Eqa[te]), columns=b.classes_)
    pred[te] = ((pa + pb.reindex(columns=pa.columns, fill_value=0)) / 2).idxmax(axis=1).values
rows.append({"task": "QA_subtopic", "model": "ensemble_tfidf+minilm", "acc": accuracy_score(y, pred),
             "macro_f1": f1_score(y, pred, average="macro"), "topic_acc": accuracy_score([TOPIC_OF(a) for a in y], [TOPIC_OF(b) for b in pred])})

# final QA model = ensemble, trained on all gold
final_qa = MODELS["logreg_tfidf"]().fit(texts, y)
final_emb = LogisticRegression(C=10, max_iter=3000, class_weight="balanced").fit(Eqa, y)
joblib.dump({"tfidf_logreg": final_qa, "minilm_logreg": final_emb, "embedder": "sentence-transformers/all-MiniLM-L6-v2"}, MOD / "qa_topic_clf.joblib")
pa = pd.DataFrame(final_qa.predict_proba(qa_old.text.map(clean_math).values), columns=final_qa.classes_)
pb = pd.DataFrame(final_emb.predict_proba(E_all[qa_old.index.values]), columns=final_emb.classes_)
proba = (pa + pb.reindex(columns=pa.columns, fill_value=0)) / 2
Q.loc[qa_old.index, "sub_pred"] = proba.idxmax(axis=1).values
Q.loc[qa_old.index, "sub_pred_prob"] = proba.max(axis=1).values

# ---------------- DILR set-architecture classifier ----------------
dsets = Q[(Q.section == "DILR") & modern].groupby("dilr_set_gold").agg(
    text=("text", lambda s: " ".join(s)[:6000]), arch=("dilr_arch", "first"), paper=("paper", "first")).reset_index()
dt, dy, dg = dsets.text.values, dsets.arch.values, dsets.paper.values
for name in ["logreg_tfidf", "linsvc_tfidf", "rf_tfidf"]:
    r, _ = eval_cv(dt, dy, dg, MODELS[name], lambda a: FAMILY.get(a, "LR"))
    r["family_acc(DI_vs_LR)"] = r.pop("topic_acc")
    rows.append({"task": "DILR_set_architecture", "model": name, **r})
final_dilr = MODELS["logreg_tfidf"]().fit(dt, dy)
joblib.dump(final_dilr, MOD / "dilr_arch_clf.joblib")

# old-era DILR: predict per set (or per standalone question)
old_dilr = Q[(Q.section == "DILR") & ~modern].copy()
old_dilr["unit"] = old_dilr.set_id.fillna(old_dilr.uid)
ctx = S.set_index("set_id").context_text
unit_text = old_dilr.groupby("unit").apply(lambda g: (ctx.get(g.name, "") + " " + " ".join(g.text))[:6000])
pr = final_dilr.predict_proba(unit_text.values)
um = pd.DataFrame({"unit": unit_text.index, "arch_pred": final_dilr.classes_[pr.argmax(1)], "arch_prob": pr.max(1)}).set_index("unit")
Q.loc[old_dilr.index, "dilr_arch"] = old_dilr.unit.map(um.arch_pred).values
Q.loc[old_dilr.index, "dilr_arch_prob"] = old_dilr.unit.map(um.arch_prob).values
Q.loc[(Q.section == "DILR") & Q.is_data_sufficiency & ~modern, "dilr_arch"] = "DATA_SUFFICIENCY"

# The DILR model is NOT used for final labels (CV accuracy ~0.26): old-era DILR was hand-labelled instead.
Q["dilr_model_pred"] = Q.dilr_arch.where(~modern)
go = pd.read_csv(DATA / "labeling" / "gold_DILR_old.csv")
for r in go.itertuples():
    m = (Q.paper == r.paper) & (Q.section == "DILR") & Q.qno.between(r.q_from, r.q_to)
    if isinstance(r.section_fix, str) and r.section_fix == "QA":
        Q.loc[m, ["section", "sub", "conf"]] = ["QA", r.arch, "H"]
    elif isinstance(r.section_fix, str) and r.section_fix == "VARC":
        Q.loc[m, ["section", "varc_qtype"]] = ["VARC", "RC_CONTINUATION"]
    else:
        Q.loc[m, "dilr_arch"] = r.arch
        Q.loc[m, "dilr_set_gold"] = f"{r.paper}_Q{r.q_from}-{r.q_to}"
old_gold = (Q.section == "DILR") & ~modern & Q.dilr_arch.notna()
agree = (Q.loc[old_gold, "dilr_model_pred"] == Q.loc[old_gold, "dilr_arch"]).mean()
rows.append({"task": "DILR_arch_model_vs_oldera_handlabels", "model": "logreg_tfidf", "acc": agree})

pd.DataFrame(rows).to_csv(RES / "classifier_cv.csv", index=False)
print(pd.DataFrame(rows).round(3).to_string(index=False))

# ---------------- assemble master taxonomy ----------------
def assign(r):
    if r.section == "QA":
        if r.is_data_sufficiency and r.year < 2017:
            return "DATA_SUFFICIENCY", "DATA_SUFFICIENCY", "rule", 0.95
        if isinstance(r["sub"], str):
            return TOPIC_OF(r["sub"]), r["sub"], "gold", {"H": 0.95, "M": 0.8, "L": 0.6}[r.conf]
        return TOPIC_OF(r.sub_pred), r.sub_pred, "model", r.sub_pred_prob
    if r.section == "DILR":
        a = r.dilr_arch
        fam = "DS" if a == "DATA_SUFFICIENCY" else FAMILY.get(a, "LR")
        if a == "VERBAL_REASONING":
            fam = "LR_VERBAL"
        return fam, a, "gold", 0.9
    if r.section == "VARC":
        t = r.varc_qtype
        return ("RC" if t.startswith("RC") else "VA"), t, "rule", 0.9
    return None, None, None, None


Q[["topic", "subtopic", "label_source", "label_conf"]] = Q.apply(lambda r: pd.Series(assign(r)), axis=1)
Q["secondary_tag"] = Q.sec_tag
Q["era"] = pd.cut(Q.year, [1990, 1998, 2003, 2008, 2016, 2019, 2020, 2023, 2026],
                  labels=["E1_1991-98_paper_long", "E2_1999-2003_paper_150", "E3_2004-08_paper_short", "E4_2009-16_CBT_missing",
                          "E5_2017-19_CBT_100q_180min", "E6_2020_CBT_76q_120min", "E7_2021-23_CBT_66q_120min", "E8_2024-25_CBT_68q_120min"]).astype(str)
keep = ["uid", "paper", "year", "slot", "era", "section", "section_raw", "qno", "qid_official", "format", "set_id", "dilr_set_gold",
        "topic", "subtopic", "secondary_tag", "label_source", "label_conf", "dilr_visual", "rc_domain", "varc_is_rc",
        "is_data_sufficiency", "n_options", "stem_chars", "flag_image_or_empty", "stem", "options"]
M = Q[keep].copy()
# blind-audit human labels (old-era QA sample) override model labels
aud_path = ROOT / "results" / "audit_oldera_QA.csv"
if aud_path.exists():
    aud = pd.read_csv(aud_path).query("human != 'UNK'").set_index("uid").human
    hit = M.uid.isin(aud.index)
    M.loc[hit, "subtopic"] = M.loc[hit, "uid"].map(aud)
    M.loc[hit, "topic"] = M.loc[hit, "subtopic"].str.split("_").str[0]
    M.loc[hit, ["label_source", "label_conf"]] = ["gold_audit", 0.95]
M.to_csv(DATA / "master_dataset.csv", index=False, encoding="utf-8-sig")
with pd.ExcelWriter(DATA / "master_dataset.xlsx") as xw:
    M.drop(columns=["stem", "options"]).to_excel(xw, sheet_name="questions", index=False)
    S.drop(columns=["context_text"]).to_excel(xw, sheet_name="sets", index=False)
print("\nLabel sources:", M.label_source.value_counts().to_dict())
print(M.groupby(["section", "label_source"]).label_conf.describe()[["count", "mean"]].round(2).to_string())
