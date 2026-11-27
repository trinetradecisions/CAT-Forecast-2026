# Project CAT Intelligence 2026: Research Report

**Status:** complete pipeline, executed end to end on 27 Nov 2026.
**Scope:** prediction of the CAT 2026 blueprint and an original predicted question bank. No website or app was built.
**Reproduce:** see `README.md` for the run order; every number in this report comes from a file in `results/` or `data/`.

---

## 0. Executive summary

| Question | Answer (evidence) |
|---|---|
| How much of the 1991–2025 archive helps predict 2026? | **Very little beyond the last ~3–5 years.** At every level, the all-history mean is significantly worse than recency-based forecasts. For example, the QA topic error is 0.88 vs 0.47–0.50 questions per topic. The all-history mean is never within one standard error of the best model (`results/model_selection.csv`). Old papers matter mainly as an archetype library and a weak prior for RC domains. |
| Do ML models beat simple statistics? | **Mostly no.** Recent-window means, recency weighting and a Bayesian Dirichlet model match or beat RF, GBM and XGBoost. Random Forest wins narrowly only on DILR set architecture, and that win is within noise. Primary model: an out-of-sample, inverse-error ensemble of the top-3 models, which is within 1 SE of the best at every level. |
| Does the conducting IIM matter? | **No measurable effect.** Same-IIM paper pairs are not more similar (permutation p = 0.37–0.93). Forecasting from the same IIM's last paper is 1.3–2.4× worse than the ensemble. The 2026 forecast is therefore *not* tilted toward IIM Indore's 2020 paper. |
| Predicted QA 2026 (22 q) | Arithmetic **8**, Algebra **8**, Geometry **3**, Number Systems **2**, Modern Maths **1** (P = 0.45 that any Modern Maths appears in a given slot). |
| Predicted DILR 2026 (22 q, ~5 sets of 4–5) | DI **10** (Tables 4, Charts 3, Caselets 3) / LR **12** (Distribution 3, Logical deduction 2, Number puzzles 2, Arrangement/Games/Scheduling/Routes/Venn ~1 each). Architecture-level confidence is **Low**. |
| Predicted VARC 2026 (24 q) | RC **16** (4 passages × 4) + VA **8** (Para jumbles 2, Summary 2, Odd-one-out 2, Sentence placement 2). |
| What is weakest? | RC passage domains and DILR set architectures. Backtest errors are about 1.2–1.3 questions per category, and appearance probabilities are only 0.2–0.6. Difficulty has **no ground-truth labels**, so only a proxy is reported. |

---

## 1. Historical data inventory

- **Files:** 42 PDFs at `Desktop/CAT` (originals untouched). All have a text layer, none are duplicates (SHA-256), and none are encrypted (`data/inventory/file_inventory.xlsx`).
- **Coverage:** 1991, 1993–2008 (2003 has a Nov paper plus a Feb re-test), 2017–2025 (2 slots for 2017–19, 3 slots for 2020–25).
- **Missing:** **1992 and 2009–2016.** This is the entire early computer-based era, during which papers were not publicly released in this archive.
- **Questions parsed:** **4,498**, all mapped to VARC, DILR or QA. Parsed counts match the official structures for all 24 modern papers (100/76/66/68).
- **Answer keys and solutions:** none in any file. Historical answers were therefore not validated. This was not needed for topic forecasting, and it is reported as a limitation.
- **Quality issues fixed or flagged:**
  - Page-break question splits were merged.
  - Section mislabels were corrected: RC continuations filed in DILR, 2007 and 2008 QA questions filed in DILR, and "QA & Data Sufficiency" sections.
  - 10 image-only questions from 2025 Slot 1 were transcribed manually from page renders (`data/manual_transcriptions.csv`).
  - 15 other image or fragment questions remain flagged (`data/inventory/needs_manual_or_ocr.csv`).
  - Flattened math (for example, "7^2008" extracted as "72008") affects about 100 QA stems.
- **Provenance:** the PDFs use a third-party compilation template, not IIM-issued originals.

## 2. Examination evolution

Format facts are from `reports/source_register.md` (MBA Universe, Wikipedia); the counts are observed in our data.

| Era | Years in data | Questions per paper (observed) | Format |
|---|---|---|---|
| E1 | 1991–1998 | 175–190 (mean 179) | Paper-based; VA + RC heavy; DI + Data Sufficiency; long QA |
| E2 | 1999–2003 | 150–165 | Paper-based; 3 sections of ~50; verbal reasoning blocks in DI&R (1999–2000) |
| E3 | 2004–2008 | 75–123 | Paper-based; shorter, harder; 2003 leak and re-test |
| E4 | 2009–2016 | **no papers** | CBT from 2009 (Prometric 2009–13, TCS from 2014); 100 q/180 min from 2014; TITA from 2015; 3 sections from 2015 |
| E5 | 2017–2019 | 100 (34/32/34) | CBT, 180 min, 2 slots |
| E6 | 2020 | 76 (26/24/26) | 120 min, 40 min per section, 3 slots (COVID) |
| E7 | 2021–2023 | 66 (24/20/22) | 120 min |
| E8 | 2024–2025 | 68 (24/22/22) | 120 min; 5 DILR sets |

**Change-point detection** (PELT, `results/change_points.csv`) found breaks after **2001 and 2006** in QA-topic and DI/LR shares, and after **1996, 2001, 2006 and 2019** in questions per paper. These coincide with the documented format changes.

**Topic share by era** (`results/topic_frequency_by_era.csv`):

| Era | QA: Arith / Alg / Geom / Num / Mod | DILR: DI / LR / DS | VARC: RC / VA |
|---|---|---|---|
| 1991–2000 | 35 / 31 / 14 / 11 / 9 % | 62 / 12 (+9 verbal) / 17 % | 46 / 54 % |
| 2001–2008 | 24 / 34 / 21 / 14 / 7 % | 51 / 39 / 11 % | 52 / 48 % |
| 2017–2019 | 39 / 31 / 18 / 6 / 5 % | 33 / 67 / – | 71 / 29 % |
| 2021–2023 | 39 / 37 / 14 / 7 / 3 % | 46 / 54 / – | 67 / 33 % |
| 2024–2025 | 36 / 36 / 14 / 11 / 3 % | 43 / 57 / – | 67 / 33 % |

Data Sufficiency, grammar, vocabulary and verbal-reasoning formats have disappeared. Modern VA has used exactly four formats since 2017.

## 3. Question-level dataset and labels

- **`data/master_dataset.csv`/`.xlsx`** has one row per question. Columns: uid, paper, year, slot, era, section, qno, official QID, format (MCQ/TITA), set id, topic, subtopic, secondary tag, label source, label confidence, DILR visual, RC domain, data-sufficiency flag, and stem/option text.
- **Gold labels (hand, 2017–2025):** 612 QA subtopics (470 high / 119 medium / 23 low confidence), 129 DILR set architectures, 102 RC passage domains. Hand labels also cover all 713 old-era DILR questions, plus a blind audit of 80 old-era QA questions.
- **Rules:** VARC question type. All 204 modern VA questions are correct on a 25-question sample, and VA counts match the official 8 or 10 per paper. Data sufficiency is detected by pattern.
- **Model labels:** the 664 remaining old-era QA questions, labelled by a TF-IDF + MiniLM ensemble.
- **Taxonomy:** QA has 5 topics and 25 subtopics. DILR has 11 architectures (3 DI, 8 LR) plus 2 legacy ones. VA has 4 formats; RC has 9 question types. RC passages have 11 domains.

**Taxonomy gaps:**
- *Probability* never appears in 2017–2025 QA, so it has no modern category.
- *Trigonometry* appears only inside geometry questions.

## 4. Question DNA and archetypes

- **Features** (`data/question_dna.csv`): length, numeric density, optimisation/integer/count cues, conditionals, constraint count, multi-concept flag, a **complexity index** (a proxy, not difficulty), K-means archetype, and the nearest earlier-year question.
- **Unsupervised structure** (`results/clustering_eval.csv`):
  - **MiniLM-embedding K-means and Ward clusters recover real subtopic structure:** NMI 0.59–0.62 and ARI 0.36–0.39 at k = 20–30, against TF-IDF NMI of 0.47–0.54.
  - **DBSCAN is unsuitable:** 54–91% of points come out as noise.
  - Topic models: NMF and LDA (`results/topic_models.txt`).
- **Archetypes:** 42 QA archetypes with top terms and lifespans (`results/archetypes_QA.csv`).
- **Recurrence** (`results/recurrence_by_topic.csv`):
  - Near-duplicate structures (cosine ≥ 0.80 to any earlier-year question) are rare: 4–13% of modern QA, highest for Number Systems, and **0% for DILR and RC**.
  - Only 16% of these recurrences point back to pre-2017 papers.
  - **CAT recycles topics and archetypes, not question structures.** This is why the bank below is original and archetype-based rather than "repeat-based".

## 5. Institutional and examination intelligence

Sources are in `reports/source_register.md`.

| Year | Conducting IIM | Convenor (as reported) |
|---|---|---|
| 2014 | IIM Indore | Dr Rohit Kapoor |
| 2015 | IIM Ahmedabad | Dr Tathagat Bandyopadhyay |
| 2016 | IIM Bangalore | Dr Rajendra K Bandi |
| 2017 | IIM Lucknow | Dr Neeraj Dwivedi |
| 2018 | IIM Calcutta | Dr Sumanta Basu |
| 2019 | IIM Kozhikode | Dr Shubhasis Dey |
| 2020 | IIM Indore | Dr Harshal Lowalekar |
| 2021 | IIM Ahmedabad | Prof M P Ram Mohan |
| 2022 | IIM Bangalore | Dr Ashis Mishra |
| 2023 | IIM Lucknow | Prof Sanjeet Singh |
| 2024 | IIM Calcutta | Prof Ramya T. Venkateswaran (one source's table is garbled; treat as reported, not confirmed) |
| 2025 | IIM Kozhikode | Prof P N Ram Kumar (Quantitative Methods & Operations Management) |
| 2026 | IIM Indore | Prof Aditya Billore (Marketing) |

**What is and is not known:**
- Public sources say the convenor, *with an expert committee*, finalises the **structure** of the exam: sections, question types, duration and marking.
- No source found identifies who writes the questions.
- **We make no attribution of questions to any person.** We did not profile individual academics' research, because no evidence links any person's research to specific questions, and inferring one would be speculation.

**Tested hypothesis: an IIM "fingerprint"** (`scripts/08_institutional_test.py`)
- **Method:** regression of pairwise paper distance on year gap plus a same-IIM indicator, with a permutation test of 5,000 shuffles.
- **Result:** the same-IIM coefficient is not significant at any level (one-sided p = 0.37–0.93). The "same IIM, 6 years earlier" analog forecaster loses to the ensemble everywhere; for example, QA topic error is 0.94 vs 0.40 questions.
- **Conclusion:** the rotation of conducting IIMs has no detectable effect on topic distribution in 2017–2025. Caveat: there are only 3 same-IIM pairs.

## 6. Examination psychology and assessment design

These are design principles from established literature (cited from the author's knowledge, not fetched in this run; see the source register). Each is linked to what the data shows.

- **Cognitive load** (Sweller, 1988): the 2020 shift to 40-minute sections with fewer, longer DILR sets (4–5 questions per set, against 4 in 2017–19) raises *intrinsic* load per set and lowers *switching* cost. Our data show sets per slot falling from 8 to 4–5 and questions per set rising from 4.0 to 4.4–5.0 (`blueprint_2026.xlsx` → `DILR_set_structure`).
- **Item-writing and distractor design** (Haladyna, Downing & Rodriguez, 2002): CAT's RC items lean heavily on EXCEPT/NOT stems and on "most strengthens/weakens" items. These use plausible, text-adjacent distractors rather than absurd ones; 29% of modern RC stems are EXCEPT/NOT by our rules.
- **TITA as guessing control:** non-MCQ items remove the 25% guessing floor and the negative marking. TITA counts in QA (8) and DILR (8 → 11) have risen since 2021, increasing the weight of fully worked solutions.
- **Speededness:** a fixed 40 minutes for 22–24 items (about 100–110 seconds each) makes item *selection* a measured skill. This is consistent with CAT's deliberate mix of 1-step and multi-step QA items. It is reflected in our complexity proxy: 2023–25 QA is 25% lower, 32% middle and 43% upper band.
- **Cognitive design systems** (Embretson, 1998): item difficulty can be engineered from features such as the number of constraints and the information density. These are the features in our DNA table. Without response data, however, we **cannot calibrate** them to real difficulty.

We make no claims about the private psychology of examiners.

## 7. ML implementation (all executed; artefacts saved)

| Component | Script | Artefact / result |
|---|---|---|
| Inventory, parsing, set grouping | `01`–`03` | `data/inventory/*`, `data/questions_raw.csv`, `data/sets_raw.csv` |
| Topic classifiers: LR / LinearSVC / RF / XGBoost on TF-IDF; LR on MiniLM; TF-IDF + MiniLM ensemble | `05_label_pipeline.py` | `models/qa_topic_clf.joblib`, `results/classifier_cv.csv` |
| Transformer embeddings (all-MiniLM-L6-v2), K-means, Ward, DBSCAN, NMF, LDA, recurrence | `06_question_dna.py` | `data/embeddings_minilm.npy`, `results/clustering_eval.csv` … |
| Forecasting: persistence, window means (ALL/L15/L10/L5/L3/MODERN/CURSTRUCT), recency-weighted, statsmodels SES, Bayesian Dirichlet, RF/GBM/XGBoost on lag features, Markov presence, PELT change-points, ensemble | `07_forecast_backtest.py` | `models/forecaster_*.joblib`, `results/backtest_*.csv`, `results/model_selection.csv` |
| Institutional test | `08_institutional_test.py` | `results/institutional_*.csv` |
| Blueprint | `09_blueprint.py` | `results/blueprint_2026.xlsx` |
| Question bank with programmatic answer verification | `10_question_bank.py` | `question_bank/*` |

**Classifier validation** (GroupKFold by paper, 6 folds):

| Model | QA subtopic accuracy | QA topic accuracy |
|---|---|---|
| TF-IDF LogReg | 0.685 (macro-F1 0.68) | 0.88 |
| MiniLM embeddings | 0.678 | 0.91 |
| XGBoost | 0.623 | — |
| **Ensemble** | **0.721** (macro-F1 0.73) | **0.91** |

- **Temporal split** (train ≤ 2021, test ≥ 2022): 0.65 subtopic, 0.87 topic.
- **Blind audit on old papers:** 0.54 subtopic and 0.73 topic. This is a clear domain shift, so old-era subtopic labels are treated as noisy.
- **DILR architecture classifier: 0.26 accuracy. Rejected**; old-era DILR was hand-labelled instead.

**Deep learning:** a pretrained transformer encoder (MiniLM) was used for representations. Fine-tuning a large network was **not** attempted: with 612 labelled QA items and 9 modern years of forecast targets, it would overfit, and the backtests already show that simpler models win.

## 8. Rolling-origin backtests

- **Design:** origins 2019–2025, 7 per level. Each model sees only years before T, and its hyper-parameters are tuned on inner origins before T.
- **Metric:** mean absolute error in **questions per category per slot** (`results/backtest_summary.csv`).

| Level | Ensemble | Best single | Persistence | Last-15y mean | **All-history mean** | Best ML |
|---|---|---|---|---|---|---|
| QA topic (5) | 0.495 | 0.472 (L3) | 0.527 | 0.786 | **0.880** | GBM 0.654 |
| QA subtopic (25) | 0.407 | 0.407 (recency-wt) | 0.527 | 0.426 | **0.494** | RF 0.455 |
| DILR DI/LR | 1.22 | 1.12 (recency-wt) | 1.30 | 1.91 | **5.10** | GBM 1.51 |
| DILR architecture (11) | 1.29 | 1.24 (RF) | 1.93 | 1.38 | **1.53** | RF 1.24 |
| VA format (4) | 0.618 | 0.605 (current-structure) | 0.614 | 1.03 | **1.85** | GBM 0.71 |
| RC domain (11) | 1.21 | 1.18 (Bayes) | 1.53 | 1.36 | **1.36** | RF 1.23 |

**Windows:**
- Last-10 and last-5 windows give identical results to the modern-only window, because 2009–2016 is missing.
- Shorter, recency-weighted windows win for format-driven categories: QA topics, VA, DI/LR.
- Longer memory helps only where categories are sparse: RC domains and DILR architectures, through the Bayesian prior and RF.

**Selection:**
- The one-standard-error rule puts the ensemble within 1 SE of the best at every level, so it is primary.
- **The all-history mean is never within 1 SE.** A bootstrap over origins gives P(the ensemble beats the all-history mean) ≥ 0.99 at every level.

**Appearance probabilities** (slot level, `results/backtest_presence_summary.csv`):
- Converting expected counts to probabilities with a naive binomial is **over-confident**, with calibration error (ECE) up to 0.45 for DILR and RC.
- The Markov transition model is better calibrated (ECE 0.05–0.16).
- The blueprint therefore uses **Platt-calibrated** probabilities fitted on the 2019–2025 slot outcomes.

## 9. CAT 2026 predicted blueprint (base case)

Full matrix with ranges: `results/blueprint_2026.xlsx` (sheet `blueprint_matrix`).

**Structure assumed** (reported for CAT 2026 by multiple outlets, unchanged from 2024–25; verify against the official bulletin): 68 questions, 120 minutes, VARC 24 / DILR 22 / QA 22. Marking is +3 per correct answer and −1 per wrong MCQ, with no negative marking for TITA.

In the tables below, "Expected q" is the fractional forecast and "Predicted (int)" is the whole-number allocation. Marks = 3 × expected questions.

**QA (22)**

| Topic | Expected q | Predicted (int) | Marks | % of section | P(appears in a slot) | Confidence |
|---|---:|---:|---:|---:|---:|---|
| Arithmetic | 8.21 | 8 | 24.6 | 37.3% | 0.99 | High |
| Algebra | 8.00 | 8 | 24.0 | 36.3% | 0.99 | Medium |
| Geometry & Mensuration | 3.01 | 3 | 9.0 | 13.7% | 0.96 | High |
| Number Systems | 2.21 | 2 | 6.6 | 10.1% | 0.92 | Medium |
| Modern Maths | 0.57 | 1 | 1.7 | 2.6% | 0.45 | Medium |

Top subtopics:

| Subtopic | Expected q | Predicted (int) | P(appears in a slot) |
|---|---:|---:|---:|
| Logarithms, Exponents & Surds | 2.02 | 2 | 0.89 |
| Time, Speed & Distance | 1.67 | 1 | 0.86 |
| Quadratics & Polynomials | 1.52 | 2 | 0.84 |
| Progressions & Series | 1.40 | 1 | 0.83 |

All 25 subtopics are in the matrix.

**DILR (22)**
- **Split:** DI 10.1 questions and LR 11.9, with an 80% range of DI 8–12.
- **Structure:** about 5 sets of 4–5 questions each.
- **Expected questions by architecture:**

| Architecture | Expected q |
|---|---:|
| Tables | 4.1 |
| Caselets | 3.2 |
| Charts | 2.8 |
| Distribution | 2.5 |
| Logical deduction | 2.4 |
| Number puzzles | 1.6 |
| Routes | 1.2 |
| Scheduling | 1.2 |
| Games | 1.1 |
| Venn | 1.0 |
| Arrangement | 0.9 |

- **Confidence:** Low. Any single LR architecture has only a 25–47% chance of appearing in a given slot.

**VARC (24)**
- **RC:** 16 questions (4 passages × 4); high confidence, since the count is structural.
- **VA:** 8 questions, about 2 of each format. P(appears in a slot) ≈ 0.9 per format.
- **RC domains:** low confidence. The expected number of passages out of 4 is 0.4–0.6 each for Sociology, Technology/AI, Philosophy and Arts.

**Format:**

| Section | TITA | MCQ |
|---|---:|---:|
| QA | 8 | 14 |
| DILR | 10 | 12 |
| VARC | 3–4 | 20–21 |

**Difficulty (proxy only):** QA questions by complexity band are 5 lower, 7 middle and 10 upper, against tertile cut-offs fixed on 2017–22. **This is not a validated difficulty forecast**: no historical difficulty labels or response statistics exist in the data.

**Scenarios** (`results/blueprint_2026_scenarios.csv`):

| Scenario | QA: Arith / Alg / Geom / Num / Mod | DILR DI / LR | VA: PJ / Summary / OOS / Placement |
|---|---|---|---|
| Conservative (2021–25 continues) | 8.4 / 8.0 / 3.0 / 1.9 / 0.7 | 9.9 / 12.1 | 2.0 / 2.6 / 1.6 / 1.8 |
| **Base (ensemble)** | **8.2 / 8.0 / 3.0 / 2.2 / 0.6** | **10.1 / 11.9** | **1.9 / 2.3 / 1.8 / 2.0** |
| Disruptive (structural reversion + 66-q structure) | 7.8 / 7.7 / 3.3 / 2.3 / 1.0 | 10.7 / 9.3 (DILR 20) | 3.4 / 1.9 / 1.5 / 1.3 |

## 10. Original predicted question bank

`question_bank/cat2026_predicted_question_bank.{md,xlsx,csv,json}` contains **68 original questions**, organised Section → Topic → Subtopic. Counts **exactly equal** the integer allocation for every subtopic; the script asserts this.

- **QA (22):** every answer is computed in code with exact fractions, enumeration and identity checks, and the build fails if any key disagrees.
- **DILR (5 sets, 22 questions):** every set is brute-force enumerated and must have exactly one solution. Every answer is derived from that solution, including "how many solutions if a rule is dropped" questions.
  - Verification caught and fixed three defects during build: a non-unique set (Set 2), a tied maximum (Set 1) and a mis-keyed "must be true" item (Set 4).
- **VARC (24):** 4 original passages in the top-predicted domains plus 8 VA items in the official instruction formats. Keys were reviewed for ambiguity; one para jumble was rewritten after a second valid order was found. **These keys are author-validated only; no programmatic check is possible.**
- **Fields per question:** ID, section, topic, subtopic, format, difficulty (design intent), question, options, answer, worked solution, archetype, prediction rationale (expected count, P(appear), 2025 and 2021–25 share) and confidence.
- **Hybrid sets:** DILR Sets 3–5 are hybrids, so that one-question architectures (Arrangement, Scheduling, Games, Routes, Venn) can appear without unrealistic one-question sets.

## 11. Limitations (read before using the forecast)

1. **Only 9 modern years and 7 backtest origins.** Differences between good models are mostly within noise; the 80% ranges are wide for DILR and RC.
2. **2009–2016 is missing,** so the archive cannot inform the CBT transition, and "last 10 years" collapses to "modern".
3. **No answer keys, response data or difficulty labels.** Difficulty is a proxy. Historical answers were not validated.
4. **Label noise:** modern gold labels contain 23 low-confidence QA items, often math-flattened ones. Old-era QA subtopic labels are about 54% accurate.
5. **Structure assumption:** if CAT 2026 changes structure, the "disruptive" scenario is the relevant one.
6. **The question bank is a forecast-shaped sample,** not a guarantee: any individual question's archetype has a modest probability of appearing.
7. **Timing:** CAT 2026 is reported for **29 Nov 2026**. This forecast was produced two days before and is not informed by the actual paper.

## 12. Traceability

The forecast is traceable end to end:

1. Historical evidence: `data/master_dataset.csv`, which records the label source for every question.
2. Statistical analysis: `results/topic_frequency_by_era.csv`, `change_points.csv`.
3. ML prediction: `results/backtest_*.csv`, `model_selection.csv`, `predicted_shares_2026.csv`.
4. Predicted weightage: `results/blueprint_2026_matrix.csv`.
5. Predicted question: `question_bank/*`, whose `prediction_rationale` quotes the blueprint row for its subtopic.
