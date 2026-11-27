"""Step 6: Question DNA - structural features, unsupervised archetype discovery, recurrence.

1. Structural features per question (length, numeric density, constraint count, optimisation
   cues, integer cues, conditionality, multi-concept tags, reasoning-step proxy).
2. Unsupervised learning on QA stems: TF-IDF + MiniLM embeddings ->
   K-means (k chosen by silhouette), agglomerative (Ward), DBSCAN (cosine), NMF & LDA topics.
   Clusters are validated against gold subtopics (NMI / ARI) - i.e. do they recover real structure?
3. Archetypes = K-means clusters on embeddings within each QA topic; named by top TF-IDF terms.
4. Cross-year recurrence: for every question, its most similar question in any EARLIER year
   (cosine on embeddings). Recurrence rate and gap distribution by topic.
5. DILR set DNA: entities, constraint statements, visual type, questions per set.
Outputs: data/question_dna.csv, results/clustering_eval.csv, results/archetypes_QA.csv,
         results/recurrence_pairs.csv, results/recurrence_by_topic.csv, results/topic_models.txt
"""
import os
import re
import sys
import warnings

sys.path.insert(0, os.path.dirname(__file__))
warnings.filterwarnings("ignore")
import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans
from sklearn.decomposition import NMF, LatentDirichletAllocation
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score, silhouette_score

from catlib import DATA, ROOT

RES = ROOT / "results"
M = pd.read_csv(DATA / "master_dataset.csv")
E = np.load(DATA / "embeddings_minilm.npy")  # aligned with questions_raw row order == master row order
assert len(E) == len(M)
M["stem"] = M.stem.fillna(""); M["options"] = M.options.fillna("")
text = (M.stem + " " + M.options)

# ---------- 1. structural features ----------
num_re = re.compile(r"\d+(?:\.\d+)?")
M["n_words"] = M.stem.str.split().str.len()
M["n_numbers"] = M.stem.map(lambda s: len(num_re.findall(s)))
M["numeric_density"] = M.n_numbers / M.n_words.clip(lower=1)
M["cue_optimisation"] = M.stem.str.contains(r"\b(minimum|maximum|least|greatest|largest|smallest|highest|lowest)\b", case=False)
M["cue_integer"] = M.stem.str.contains(r"\b(integer|natural number|whole number|digits?)\b", case=False)
M["cue_count"] = M.stem.str.contains(r"\b(how many|number of (ways|integers|solutions|pairs|values))\b", case=False)
M["cue_conditional"] = M.stem.str.count(r"\b(if|such that|provided|given that|whereas|while)\b")
M["n_constraints"] = M.stem.str.count(r"(?:^|\s)(?:\d{1,2}\.|\([ivx]+\)|[ivx]+\.)\s") + M.stem.str.count(r";")
M["multi_concept"] = M.secondary_tag.notna()
M["is_tita"] = M.format.eq("TITA")
# reasoning-step proxy (documented heuristic, NOT a validated difficulty label)
z = lambda s: (s - s.mean()) / (s.std() + 1e-9)
qa = M.section.eq("QA")
M["complexity_index"] = np.nan
M.loc[qa, "complexity_index"] = (z(M.loc[qa, "n_words"]) + z(M.loc[qa, "cue_conditional"]) + 0.5 * z(M.loc[qa, "n_numbers"])
                                + M.loc[qa, "cue_optimisation"] + M.loc[qa, "cue_integer"] * 0.5 + M.loc[qa, "multi_concept"]
                                + M.loc[qa, "is_tita"] * 0.25)

# ---------- 2. unsupervised on modern gold QA ----------
gold_qa = M[qa & M.label_source.isin(["gold", "gold_audit"])].index.values
Xe = E[gold_qa]; ys = M.loc[gold_qa, "subtopic"].values; yt = M.loc[gold_qa, "topic"].values
tf = TfidfVectorizer(ngram_range=(1, 2), min_df=2, stop_words="english", sublinear_tf=True)
Xt = tf.fit_transform(text.iloc[gold_qa])
evals = []
best_k, best_sil = None, -1
for k in [5, 10, 15, 20, 25, 30, 40]:
    km = KMeans(k, n_init=10, random_state=42).fit(Xe)
    sil = silhouette_score(Xe, km.labels_, metric="cosine")
    evals.append({"method": "kmeans_minilm", "k": k, "silhouette": sil, "NMI_subtopic": normalized_mutual_info_score(ys, km.labels_),
                  "ARI_subtopic": adjusted_rand_score(ys, km.labels_), "NMI_topic": normalized_mutual_info_score(yt, km.labels_)})
    if sil > best_sil: best_sil, best_k = sil, k
    km2 = KMeans(k, n_init=10, random_state=42).fit(Xt)
    evals.append({"method": "kmeans_tfidf", "k": k, "silhouette": silhouette_score(Xt, km2.labels_, metric="cosine"),
                  "NMI_subtopic": normalized_mutual_info_score(ys, km2.labels_), "ARI_subtopic": adjusted_rand_score(ys, km2.labels_),
                  "NMI_topic": normalized_mutual_info_score(yt, km2.labels_)})
for k in [15, 25]:
    ag = AgglomerativeClustering(n_clusters=k, linkage="ward").fit(Xe)
    evals.append({"method": "agglomerative_ward_minilm", "k": k, "silhouette": silhouette_score(Xe, ag.labels_, metric="cosine"),
                  "NMI_subtopic": normalized_mutual_info_score(ys, ag.labels_), "ARI_subtopic": adjusted_rand_score(ys, ag.labels_),
                  "NMI_topic": normalized_mutual_info_score(yt, ag.labels_)})
for eps in [0.25, 0.35, 0.45]:
    db = DBSCAN(eps=eps, min_samples=4, metric="cosine").fit(Xe)
    lab = db.labels_; n_cl = len(set(lab)) - (-1 in lab)
    evals.append({"method": f"dbscan_minilm_eps{eps}", "k": n_cl, "noise_frac": (lab == -1).mean(),
                  "NMI_subtopic": normalized_mutual_info_score(ys, lab), "ARI_subtopic": adjusted_rand_score(ys, lab),
                  "NMI_topic": normalized_mutual_info_score(yt, lab)})
ev = pd.DataFrame(evals); ev.to_csv(RES / "clustering_eval.csv", index=False)
print(ev.round(3).to_string(index=False))

# topic models (NMF on TF-IDF, LDA on counts) - all QA questions, all eras
with open(RES / "topic_models.txt", "w", encoding="utf-8") as fh:
    allqa = text[qa]
    tfa = TfidfVectorizer(max_df=0.5, min_df=3, stop_words="english"); Xa = tfa.fit_transform(allqa)
    nmf = NMF(20, random_state=42, init="nndsvda", max_iter=500).fit(Xa); terms = tfa.get_feature_names_out()
    fh.write("NMF (20 topics) on all-era QA stems\n")
    for i, c in enumerate(nmf.components_):
        fh.write(f"  T{i:02d}: " + ", ".join(terms[c.argsort()[-10:][::-1]]) + "\n")
    cv = CountVectorizer(max_df=0.5, min_df=3, stop_words="english"); Xc = cv.fit_transform(allqa)
    lda = LatentDirichletAllocation(15, random_state=42, learning_method="batch").fit(Xc); terms = cv.get_feature_names_out()
    fh.write("\nLDA (15 topics) on all-era QA stems\n")
    for i, c in enumerate(lda.components_):
        fh.write(f"  T{i:02d}: " + ", ".join(terms[c.argsort()[-10:][::-1]]) + "\n")

# ---------- 3. archetypes: k-means within each QA topic (all eras, embeddings) ----------
arch_rows = []
M["archetype"] = None
for topic, g in M[qa & M.topic.notna()].groupby("topic"):
    if len(g) < 12:
        M.loc[g.index, "archetype"] = f"{topic}_A0"; continue
    k = max(2, min(12, len(g) // 25))
    km = KMeans(k, n_init=10, random_state=42).fit(E[g.index.values])
    tfk = TfidfVectorizer(stop_words="english", min_df=2, max_df=0.6).fit(text[g.index])
    Xk = tfk.transform(text[g.index]); terms = tfk.get_feature_names_out()
    for c in range(k):
        idx = g.index[km.labels_ == c]
        cen = np.asarray(Xk[km.labels_ == c].mean(axis=0)).ravel()
        name = f"{topic}_A{c}"
        M.loc[idx, "archetype"] = name
        sub = M.loc[idx]
        arch_rows.append({"archetype": name, "topic": topic, "n": len(idx), "top_terms": ", ".join(terms[cen.argsort()[-8:][::-1]]),
                          "dominant_subtopic": sub.subtopic.mode().iat[0] if sub.subtopic.notna().any() else None,
                          "years_present": sub.year.nunique(), "first_year": sub.year.min(), "last_year": sub.year.max(),
                          "share_modern": (sub.year >= 2017).mean()})
pd.DataFrame(arch_rows).sort_values(["topic", "n"], ascending=[True, False]).to_csv(RES / "archetypes_QA.csv", index=False)

# ---------- 4. recurrence: nearest earlier-year neighbour ----------
rec = []
for sec in ["QA", "DILR", "VARC"]:
    idx = M.index[M.section.eq(sec) & ~M.flag_image_or_empty & (M.stem.str.len() > 40)]
    Es = E[idx]; years = M.loc[idx, "year"].values
    sims = Es @ Es.T
    for j, i in enumerate(idx):
        earlier = years < years[j]
        if not earlier.any():
            continue
        s = np.where(earlier, sims[j], -1); b = s.argmax()
        rec.append({"uid": M.at[i, "uid"], "section": sec, "year": years[j], "topic": M.at[i, "topic"], "subtopic": M.at[i, "subtopic"],
                    "nearest_earlier_uid": M.at[idx[b], "uid"], "nearest_year": years[b], "similarity": s[b], "gap_years": years[j] - years[b]})
R = pd.DataFrame(rec)
R.to_csv(RES / "recurrence_pairs.csv", index=False)
TH = 0.80  # 'structural near-duplicate' threshold on MiniLM cosine; checked manually on samples
R["recurs"] = R.similarity >= TH
rb = R[R.year >= 2017].groupby(["section", "topic"]).agg(n=("uid", "size"), recur_rate=("recurs", "mean"),
                                                        median_sim=("similarity", "median"),
                                                        median_gap_if_recur=("gap_years", lambda s: s[R.loc[s.index, "recurs"]].median()))
rb.to_csv(RES / "recurrence_by_topic.csv")
print("\nModern-era recurrence (cos>=0.80 to any earlier-year question):")
print(rb.round(3).to_string())
print("\nOld-era (pre-2017) source share of modern recurrences:",
      round((R[(R.year >= 2017) & R.recurs].nearest_year < 2017).mean(), 3))

# ---------- 5. save DNA table ----------
dna_cols = ["uid", "paper", "year", "slot", "section", "topic", "subtopic", "secondary_tag", "archetype", "format", "n_words", "n_numbers",
            "numeric_density", "cue_optimisation", "cue_integer", "cue_count", "cue_conditional", "n_constraints", "multi_concept",
            "complexity_index"]
D = M[dna_cols].merge(R[["uid", "nearest_earlier_uid", "nearest_year", "similarity"]], on="uid", how="left")
D.to_csv(DATA / "question_dna.csv", index=False)
print("\nbest k by silhouette (minilm):", best_k, round(best_sil, 3))
