"""Step 7: Forecasting models + rolling-origin backtest + ensemble + 2026 prediction.

Prediction target: for each LEVEL (category space) and target year T, the vector of category
shares within the section; converted to expected question counts with the known section size.

Rolling origin: T in 2019..2025; models see only years < T (no leakage). Hyper-parameters
(half-life, smoothing alpha, prior strength) are tuned on inner origins < T only.

Models
  persistence                 last observed year
  mean_ALL / L15 / L10 / L5 / L3 / MODERN / CURSTRUCT   window means (calendar windows)
  expw                        recency-weighted mean over ALL years, half-life tuned
  ses                         statsmodels SimpleExpSmoothing per category (alpha fitted)
  bayes_dirichlet             Dirichlet prior from pre-2017 shares (strength k) updated with
                              recency-weighted modern counts (half-life h); k,h tuned
  rf / gbm / xgb              ML regressors on lag features (pooled over categories)
  ensemble                    inverse-MAE weights of the 3 best models on inner origins < T
Presence (slot level): binomial-from-share vs Markov transition (P(appear | appeared last year)).
Metrics: MAE / RMSE of per-slot question counts, total-variation distance of share vectors,
presence Brier, log-loss, ECE, precision / recall / F1.
"""
import os
import sys
import warnings

sys.path.insert(0, os.path.dirname(__file__))
warnings.filterwarnings("ignore")
import joblib
import numpy as np
import pandas as pd
import ruptures as rpt
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from statsmodels.tsa.holtwinters import SimpleExpSmoothing
from xgboost import XGBRegressor

from catlib import DATA, ROOT

RES = ROOT / "results"; MOD = ROOT / "models"
M = pd.read_csv(DATA / "master_dataset.csv")
ORIGINS = list(range(2019, 2026))
SEED = 42

MODERN_DILR = ["TABLE_DI", "CHART_DI", "CASELET_DI", "ARRANGE", "GAMES_TOURN", "SCHEDULING", "DISTRIBUTION",
               "ROUTES_NETWORK", "VENN_SETS", "NUMBER_PUZZLE", "LOGICAL_DEDUCTION"]
VA4 = ["VA_PARA_JUMBLE", "VA_PARA_SUMMARY", "VA_ODD_ONE_OUT", "VA_SENTENCE_PLACEMENT"]
QA_TOP = ["ARITH", "ALG", "GEOM", "NUM", "MOD"]


def level_rows(level):
    """Return (df with columns paper, year, slot, cat) and category list for a level."""
    qa = M[M.section.eq("QA") & M.topic.isin(QA_TOP)]
    if level == "QA_TOPIC":
        return qa.assign(cat=qa.topic), QA_TOP
    if level == "QA_SUBTOPIC":
        cats = sorted(M.loc[M.section.eq("QA") & (M.year >= 2017), "subtopic"].dropna().unique())
        return qa[qa.subtopic.isin(cats)].assign(cat=qa.subtopic), cats
    d = M[M.section.eq("DILR") & M.subtopic.isin(MODERN_DILR)]
    if level == "DILR_ARCH":
        return d.assign(cat=d.subtopic), MODERN_DILR
    if level == "DILR_FAMILY":
        return d.assign(cat=np.where(d.subtopic.str.endswith("_DI"), "DI", "LR")), ["DI", "LR"]
    v = M[M.section.eq("VARC") & M.subtopic.isin(VA4)]
    if level == "VA_TYPE":
        return v.assign(cat=v.subtopic), VA4
    if level == "RC_DOMAIN":
        r = M[M.section.eq("VARC") & M.rc_domain.notna()]
        cats = sorted(r.rc_domain.unique())
        return r.assign(cat=r.rc_domain), cats
    raise ValueError(level)


LEVELS = ["QA_TOPIC", "QA_SUBTOPIC", "DILR_FAMILY", "DILR_ARCH", "VA_TYPE", "RC_DOMAIN"]


def tables(level):
    d, cats = level_rows(level)
    slot_counts = d.groupby(["paper", "year", "slot", "cat"]).size().unstack(fill_value=0).reindex(columns=cats, fill_value=0)
    slot_counts = slot_counts[slot_counts.sum(1) > 0]
    slot_shares = slot_counts.div(slot_counts.sum(1), axis=0)
    year_shares = slot_shares.groupby(level="year").mean()
    year_N = slot_counts.sum(1).groupby(level="year").mean()  # questions per slot in this level space
    return slot_counts, year_shares, year_N, cats


# ---------------- base predictors: f(history_shares(df years<T), T, params) -> share vector ----------------
def norm(v):
    v = np.clip(np.asarray(v, float), 0, None); s = v.sum()
    return v / s if s > 0 else np.full(len(v), 1 / len(v))


def wmean(H, w):
    return norm((H.values * w[:, None]).sum(0) / w.sum())


def p_persist(H, T, **_): return norm(H.iloc[-1].values)
def p_window(H, T, lo=None, **_):
    h = H[H.index >= lo] if lo else H
    return norm((h if len(h) else H.iloc[[-1]]).mean().values)
def p_expw(H, T, half=3.0, **_):
    w = 0.5 ** ((T - H.index.values) / half); return wmean(H, w)
def p_ses(H, T, **_):
    out = []
    for c in H.columns:
        s = H[c].values
        if len(s) < 3 or np.allclose(s, s[0]):
            out.append(s[-1]); continue
        try:
            out.append(SimpleExpSmoothing(s, initialization_method="estimated").fit(optimized=True).forecast(1)[0])
        except Exception:
            out.append(s[-1])
    return norm(out)


def p_bayes(H, T, k=20.0, half=3.0, Ncounts=None, **_):
    old = H[H.index < 2017]; mod = H[H.index >= 2017]
    prior = norm(old.mean().values if len(old) else np.ones(H.shape[1])) * k + 0.5
    if len(mod):
        w = 0.5 ** ((T - mod.index.values) / half)
        n = Ncounts.reindex(mod.index).values if Ncounts is not None else np.full(len(mod), 25)
        post = prior + (mod.values * (w * n)[:, None]).sum(0)
    else:
        post = prior
    return norm(post)


def lag_features(H, cats, T):
    rows = []
    for j, c in enumerate(cats):
        s = H[c]
        mod = s[s.index >= 2017]
        last = s.iloc[-1]; m2 = s.iloc[-2:].mean(); m3 = s.iloc[-3:].mean()
        rows.append([last, m2, m3, s.mean(), s[s.index < 2017].mean() if (s.index < 2017).any() else s.mean(),
                     mod.mean() if len(mod) else s.mean(), (s.iloc[-3:] > 0).mean(),
                     np.polyfit(np.arange(min(3, len(s))), s.iloc[-3:].values, 1)[0] if len(s) >= 2 else 0.0])
    return np.array(rows)


def p_ml(H, T, algo="rf", cats=None, **_):
    X, y = [], []
    years = [t for t in H.index if t >= 2018]
    for t in years:
        Ht = H[H.index < t]
        if len(Ht) < 2:
            continue
        X.append(lag_features(Ht, cats, t)); y.append(H.loc[t].values)
    if not X:
        return p_window(H, T)
    X = np.vstack(X); y = np.concatenate(y)
    if algo == "rf":
        m = RandomForestRegressor(300, min_samples_leaf=3, random_state=SEED, n_jobs=-1)
    elif algo == "gbm":
        m = GradientBoostingRegressor(n_estimators=150, max_depth=2, learning_rate=0.05, subsample=0.8, random_state=SEED)
    else:
        m = XGBRegressor(n_estimators=200, max_depth=2, learning_rate=0.05, subsample=0.8, random_state=SEED, n_jobs=2)
    m.fit(X, y)
    return norm(m.predict(lag_features(H, cats, T)))


HALVES = [1.0, 2.0, 3.0, 5.0, 8.0]
KS = [0.0, 5.0, 20.0, 60.0]


def inner_tune(fn, H, grid, Ncounts=None, cats=None):
    """Pick params minimising mean abs share error on inner origins (years in H that are >=2018)."""
    inner = [t for t in H.index if t >= 2018]
    if not inner:
        return grid[len(grid) // 2]
    best, bp = 1e9, grid[0]
    for params in grid:
        errs = []
        for t in inner:
            Ht = H[H.index < t]
            if len(Ht) == 0:
                continue
            p = fn(Ht, t, Ncounts=Ncounts, cats=cats, **params)
            errs.append(np.abs(p - H.loc[t].values).mean())
        if errs and np.mean(errs) < best:
            best, bp = np.mean(errs), params
    return bp


def predict_all(H, T, cats, Ncounts):
    preds = {}
    preds["persistence"] = p_persist(H, T)
    preds["mean_ALL"] = p_window(H, T)
    for L in [15, 10, 5, 3]:
        preds[f"mean_L{L}"] = p_window(H, T, lo=T - L)
    preds["mean_MODERN"] = p_window(H, T, lo=2017)
    preds["mean_CURSTRUCT"] = p_window(H, T, lo=2021) if (H.index >= 2021).any() else p_window(H, T, lo=2017)
    bh = inner_tune(p_expw, H, [{"half": h} for h in HALVES])
    preds["expw"] = p_expw(H, T, **bh)
    preds["ses"] = p_ses(H[H.index >= 2017] if (H.index >= 2017).sum() >= 2 else H, T)
    bb = inner_tune(p_bayes, H, [{"k": k, "half": h} for k in KS for h in HALVES], Ncounts=Ncounts)
    preds["bayes_dirichlet"] = p_bayes(H, T, Ncounts=Ncounts, **bb)
    for a in ["rf", "gbm", "xgb"]:
        preds[a] = p_ml(H, T, algo=a, cats=cats)
    return preds, {"expw_half": bh["half"], "bayes_k": bb["k"], "bayes_half": bb["half"]}


def presence_metrics(p_appear, y):
    p = np.clip(np.asarray(p_appear, float), 1e-4, 1 - 1e-4); y = np.asarray(y, float)
    brier = np.mean((p - y) ** 2); ll = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    bins = np.clip((p * 10).astype(int), 0, 9)
    ece = sum(abs(p[bins == b].mean() - y[bins == b].mean()) * (bins == b).mean() for b in range(10) if (bins == b).any())
    yhat = p >= 0.5; tp = (yhat & (y == 1)).sum()
    prec = tp / max(yhat.sum(), 1); rec = tp / max((y == 1).sum(), 1)
    f1 = 2 * prec * rec / max(prec + rec, 1e-9)
    return brier, ll, ece, prec, rec, f1


# ---------------- backtest ----------------
records, pres_records, tuned = [], [], []
all_preds = {}
for level in LEVELS:
    slot_counts, YS, YN, cats = tables(level)
    for T in ORIGINS:
        if T not in YS.index:
            continue
        H = YS[YS.index < T]
        if len(H) == 0:
            continue
        preds, tp = predict_all(H, T, cats, YN)
        tuned.append({"level": level, "origin": T, **tp})
        actual = YS.loc[T].values; N = YN.loc[T]
        all_preds[(level, T)] = preds
        slots_T = slot_counts.xs(T, level="year")
        # Markov transition presence model: P(appear_T | appeared in T-1) estimated from history
        prev_present = (slot_counts.xs(H.index[-1], level="year") > 0).mean().values  # fraction of slots last year
        hist_years = list(H.index)
        trans = {}
        pairs = [(a, b) for a, b in zip(hist_years[:-1], hist_years[1:]) if b - a <= 2]
        a11 = a01 = n1 = n0 = 1e-9
        for a, b in pairs:
            pa = (slot_counts.xs(a, level="year") > 0).mean().values > 0.5
            pb = (slot_counts.xs(b, level="year") > 0).mean().values
            a11 += pb[pa].sum(); n1 += pa.sum(); a01 += pb[~pa].sum(); n0 += (~pa).sum()
        p11, p01 = a11 / n1, a01 / n0
        for name, p in preds.items():
            cnt_pred = p * N; cnt_act = actual * N
            records.append({"level": level, "origin": T, "model": name, "MAE_count": np.abs(cnt_pred - cnt_act).mean(),
                            "RMSE_count": np.sqrt(((cnt_pred - cnt_act) ** 2).mean()), "TVD": 0.5 * np.abs(p - actual).sum()})
            # presence: binomial from share, evaluated per slot x category
            pa_ = 1 - (1 - p) ** N
            y = (slots_T.values > 0).astype(int)
            b = presence_metrics(np.tile(pa_, (len(y), 1)).ravel(), y.ravel())
            pres_records.append({"level": level, "origin": T, "model": name, "brier": b[0], "logloss": b[1], "ECE": b[2],
                                 "precision": b[3], "recall": b[4], "F1": b[5]})
        pm = np.where(prev_present > 0.5, p11, p01)
        y = (slots_T.values > 0).astype(int)
        b = presence_metrics(np.tile(pm, (len(y), 1)).ravel(), y.ravel())
        pres_records.append({"level": level, "origin": T, "model": "markov_transition", "brier": b[0], "logloss": b[1], "ECE": b[2],
                             "precision": b[3], "recall": b[4], "F1": b[5]})

BT = pd.DataFrame(records)
# ---------------- ensemble (weights from inner origins only) ----------------
ens_rows, ens_weights = [], []
for level in LEVELS:
    slot_counts, YS, YN, cats = tables(level)
    for T in ORIGINS:
        if (level, T) not in all_preds:
            continue
        past = BT[(BT.level == level) & (BT.origin < T)]
        if past.empty:
            past_rank = pd.Series({"bayes_dirichlet": 1.0, "expw": 1.0, "mean_MODERN": 1.0})
        else:
            past_rank = past.groupby("model").MAE_count.mean().nsmallest(3)
        w = (1 / past_rank.clip(lower=1e-6)); w = w / w.sum()
        p = norm(sum(all_preds[(level, T)][m] * wt for m, wt in w.items()))
        actual = YS.loc[T].values; N = YN.loc[T]
        ens_rows.append({"level": level, "origin": T, "model": "ensemble", "MAE_count": np.abs(p * N - actual * N).mean(),
                         "RMSE_count": np.sqrt(((p * N - actual * N) ** 2).mean()), "TVD": 0.5 * np.abs(p - actual).sum()})
        ens_weights.append({"level": level, "origin": T, **{f"w_{k}": v for k, v in w.items()}})
        all_preds[(level, T)]["ensemble"] = p
BT = pd.concat([BT, pd.DataFrame(ens_rows)], ignore_index=True)
BT.to_csv(RES / "backtest_metrics.csv", index=False)
PR = pd.DataFrame(pres_records); PR.to_csv(RES / "backtest_presence.csv", index=False)
pd.DataFrame(tuned).to_csv(RES / "backtest_tuned_params.csv", index=False)
pd.DataFrame(ens_weights).to_csv(RES / "ensemble_weights_by_origin.csv", index=False)

summary = BT.groupby(["level", "model"]).agg(MAE_count=("MAE_count", "mean"), RMSE_count=("RMSE_count", "mean"),
                                             TVD=("TVD", "mean"), n_origins=("origin", "nunique")).reset_index()
recent = BT[BT.origin >= 2022].groupby(["level", "model"]).MAE_count.mean().rename("MAE_count_2022_25")
summary = summary.merge(recent, on=["level", "model"], how="left")
summary["rank_in_level"] = summary.groupby("level").MAE_count.rank()
summary.sort_values(["level", "MAE_count"]).to_csv(RES / "backtest_summary.csv", index=False)
psum = PR.groupby(["level", "model"])[["brier", "logloss", "ECE", "precision", "recall", "F1"]].mean().reset_index()
psum.to_csv(RES / "backtest_presence_summary.csv", index=False)

pd.set_option("display.width", 200)
for level in LEVELS:
    s = summary[summary.level == level].sort_values("MAE_count")
    print(f"\n=== {level} ===")
    print(s[["model", "MAE_count", "RMSE_count", "TVD", "MAE_count_2022_25"]].round(3).to_string(index=False))

# ---------------- model selection & 2026 prediction ----------------
COMPLEXITY = ["persistence", "mean_L3", "mean_L5", "mean_L10", "mean_L15", "mean_CURSTRUCT", "mean_MODERN", "mean_ALL",
              "expw", "ses", "bayes_dirichlet", "ensemble", "gbm", "rf", "xgb"]
print("\n=== Presence (slot-level appearance) - mean over origins ===")
print(psum[psum.model.isin(["markov_transition", "expw", "mean_L3", "bayes_dirichlet", "mean_ALL", "rf"])]
      .round(3).to_string(index=False))
sel = []
final = []
for level in LEVELS:
    slot_counts, YS, YN, cats = tables(level)
    s = summary[summary.level == level].set_index("model")
    raw_best = s.MAE_count.idxmin()
    # one-standard-error rule (parsimony): simplest model within 1 SE of the best across origins
    per_origin = BT[BT.level == level].pivot(index="origin", columns="model", values="MAE_count")
    se = per_origin[raw_best].std(ddof=1) / np.sqrt(len(per_origin))
    within = [m for m in COMPLEXITY if m in s.index and s.loc[m, "MAE_count"] <= s.loc[raw_best, "MAE_count"] + se]
    # Primary = out-of-sample ensemble whenever it is statistically indistinguishable (within 1 SE) from the best.
    best = "ensemble" if "ensemble" in within else raw_best
    # paired comparison of selected model vs all-history mean (bootstrap over origins)
    rng = np.random.default_rng(SEED); d = (per_origin["mean_ALL"] - per_origin[best]).values
    boot = np.array([rng.choice(d, len(d)).mean() for _ in range(5000)])
    base = s.loc["mean_ALL", "MAE_count"]
    sel.append({"level": level, "selected_model": best, "models_within_1SE": ";".join(within), "raw_best_model": raw_best, "raw_best_MAE": s.loc[raw_best, "MAE_count"],
                "one_SE": se, "MAE_count": s.loc[best, "MAE_count"],
                "P(selected beats mean_ALL)_bootstrap": (boot > 0).mean(),
                "baseline_mean_ALL_MAE": base, "persistence_MAE": s.loc["persistence", "MAE_count"],
                "improvement_vs_mean_ALL_%": 100 * (1 - s.loc[best, "MAE_count"] / base)})
    preds, tp = predict_all(YS, 2026, cats, YN)
    rank3 = BT[BT.level == level].groupby("model").MAE_count.mean().drop("ensemble").nsmallest(3)
    w = 1 / rank3; w = w / w.sum()
    preds["ensemble"] = norm(sum(preds[m] * wt for m, wt in w.items()))
    chosen = preds[best]
    # uncertainty: empirical residual spread of the selected model across origins, per category
    res = []
    for T in ORIGINS:
        if (level, T) in all_preds:
            res.append(all_preds[(level, T)][best] - YS.loc[T].values)
    res = np.array(res)
    sd = res.std(0) if len(res) > 1 else np.full(len(cats), np.nan)
    for j, c in enumerate(cats):
        final.append({"level": level, "category": c, "model": best, "pred_share": chosen[j], "resid_sd_share": sd[j],
                      **{f"share_{m}": preds[m][j] for m in ["mean_ALL", "mean_MODERN", "mean_CURSTRUCT", "expw", "bayes_dirichlet",
                                                             "persistence", "ensemble", "rf", "xgb"]},
                      "last_year_share_2025": YS.loc[2025].values[j], "share_2021_25": YS[YS.index >= 2021][c].mean(),
                      "share_pre2017": YS[YS.index < 2017][c].mean() if (YS.index < 2017).any() else np.nan,
                      "years_present_modern": int((YS[YS.index >= 2017][c] > 0).sum()), "n_modern_years": int((YS.index >= 2017).sum())})
    joblib.dump({"level": level, "cats": cats, "tuned": tp, "ensemble_weights": w.to_dict(), "selected": best}, MOD / f"forecaster_{level}.joblib")
SEL = pd.DataFrame(sel); SEL.to_csv(RES / "model_selection.csv", index=False)
FIN = pd.DataFrame(final); FIN.to_csv(RES / "predicted_shares_2026.csv", index=False)
print("\n=== Model selection (lowest mean backtest MAE, 2019-2025 origins) ===")
print(SEL.round(3).to_string(index=False))

# ---------------- change-point detection (descriptive) ----------------
cp_rows = []
yearly = M.groupby("year").agg(n_questions=("uid", "size")).join(
    M.groupby(["year", "paper"]).size().groupby("year").mean().rename("q_per_paper"))
for level in ["QA_TOPIC", "DILR_FAMILY"]:
    _, YS, _, cats = tables(level)
    for c in cats:
        s = YS[c].dropna()
        algo = rpt.Pelt(model="l2", min_size=2).fit(s.values.reshape(-1, 1))
        bk = algo.predict(pen=0.02)
        cp_rows.append({"series": f"{level}:{c}", "breakpoints_after_years": [int(s.index[b - 1]) for b in bk[:-1]]})
s = yearly.q_per_paper
bk = rpt.Pelt(model="l2", min_size=2).fit(s.values.reshape(-1, 1)).predict(pen=300)
cp_rows.append({"series": "questions_per_paper", "breakpoints_after_years": [int(s.index[b - 1]) for b in bk[:-1]]})
pd.DataFrame(cp_rows).to_csv(RES / "change_points.csv", index=False)
print("\n=== Change points ===")
print(pd.DataFrame(cp_rows).to_string(index=False))

# ---------------- save per-slot ensemble backtest predictions (for presence calibration) ----------------
cal = []
for level in LEVELS:
    slot_counts, YS, YN, cats = tables(level)
    for T in ORIGINS:
        if (level, T) not in all_preds:
            continue
        p = all_preds[(level, T)]["ensemble"]; N = YN.loc[T]
        for (paper, slot), row in slot_counts.xs(T, level="year").iterrows():
            for j, c in enumerate(cats):
                cal.append({"level": level, "origin": T, "paper": paper, "category": c, "pred_share": p[j],
                            "expected_count": p[j] * N, "observed_count": row[c], "present": int(row[c] > 0)})
pd.DataFrame(cal).to_csv(RES / "backtest_slot_predictions_ensemble.csv", index=False)
