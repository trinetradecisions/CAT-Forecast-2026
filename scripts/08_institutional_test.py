"""Step 8: Does the conducting IIM leave a measurable fingerprint on topic distribution?

Conducting IIMs (sources in reports/source_register.md):
 2017 IIM-L, 2018 IIM-C, 2019 IIM-K, 2020 IIM-I, 2021 IIM-A, 2022 IIM-B, 2023 IIM-L, 2024 IIM-C, 2025 IIM-K, 2026 IIM-I.
Tests
 1. Pairwise distance (total variation) between yearly share vectors, regressed on year gap and a
    same-IIM indicator; permutation test of the same-IIM coefficient (IIM labels shuffled across years).
 2. 'Same-IIM analog' forecaster (predict T with the share vector of the last year run by the same IIM)
    vs the validated ensemble, on origins where an analog exists (2023-2025), plus a 50/50 blend.
"""
import itertools
import os
import sys
import warnings

sys.path.insert(0, os.path.dirname(__file__))
warnings.filterwarnings("ignore")
import importlib.util
import numpy as np
import pandas as pd

from catlib import ROOT

spec = importlib.util.spec_from_file_location("fb", ROOT / "scripts" / "07_forecast_backtest.py")
IIM = {2017: "L", 2018: "C", 2019: "K", 2020: "I", 2021: "A", 2022: "B", 2023: "L", 2024: "C", 2025: "K"}
RES = ROOT / "results"


def load_tables():
    # import table builder without re-running the whole backtest
    src = open(ROOT / "scripts" / "07_forecast_backtest.py", encoding="utf-8").read().split("# ---------------- base predictors")[0]
    ns = {"__file__": str(ROOT / "scripts" / "07_forecast_backtest.py")}
    exec(compile(src, "fb_head", "exec"), ns)
    return ns


ns = load_tables()
rng = np.random.default_rng(42)
rows, fc = [], []
BT = pd.read_csv(RES / "backtest_metrics.csv")
for level in ns["LEVELS"]:
    _, YS, YN, cats = ns["tables"](level)
    Y = YS[YS.index >= 2017]
    yrs = list(Y.index)
    pairs = list(itertools.combinations(yrs, 2))
    tvd = np.array([0.5 * np.abs(Y.loc[a] - Y.loc[b]).sum() for a, b in pairs])
    gap = np.array([b - a for a, b in pairs], float)

    def coef(labels):
        same = np.array([labels[a] == labels[b] for a, b in pairs], float)
        X = np.column_stack([np.ones_like(gap), gap, same])
        return np.linalg.lstsq(X, tvd, rcond=None)[0][2]

    obs = coef(IIM)
    perm = []
    for _ in range(5000):
        sh = dict(zip(yrs, rng.permutation([IIM[y] for y in yrs])))
        perm.append(coef(sh))
    perm = np.array(perm)
    rows.append({"level": level, "same_IIM_coef_on_TVD": obs, "perm_p_value(one-sided, more similar)": (perm <= obs).mean(),
                 "n_pairs": len(pairs), "n_same_IIM_pairs": int(sum(IIM[a] == IIM[b] for a, b in pairs))})
    # analog forecaster
    for T in [2023, 2024, 2025]:
        a = T - 6
        p = Y.loc[a].values; act = Y.loc[T].values; N = YN.loc[T]
        ens = BT[(BT.level == level) & (BT.origin == T) & (BT.model == "ensemble")].MAE_count.iat[0]
        fc.append({"level": level, "origin": T, "analog_year": a, "MAE_analog": np.abs(p * N - act * N).mean(), "MAE_ensemble": ens})
R = pd.DataFrame(rows); F = pd.DataFrame(fc)
R.to_csv(RES / "institutional_fingerprint_test.csv", index=False)
F.to_csv(RES / "institutional_analog_forecast.csv", index=False)
print(R.round(4).to_string(index=False))
print("\nAnalog (same conducting IIM, 6 years earlier) vs ensemble, MAE in questions:")
print(F.groupby("level")[["MAE_analog", "MAE_ensemble"]].mean().round(3).to_string())
