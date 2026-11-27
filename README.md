# CAT Intelligence 2026: prediction pipeline

Main report: `reports/CAT2026_Prediction_Research_Report.md`

## Run order (Python 3.12, venv in `.venv`)
```
.venv/Scripts/python -I scripts/01_inventory.py "C:/Users/chanu/Desktop/CAT"   # inventory + text extraction
.venv/Scripts/python -I scripts/02_structure.py                                # structural skeleton + section counts
.venv/Scripts/python -I scripts/03_build_dataset.py                            # questions + shared passages/sets
.venv/Scripts/python -I scripts/04_dump_for_labeling.py                        # dumps used for gold labelling
.venv/Scripts/python -I scripts/05_label_pipeline.py                           # gold merge, classifiers, master dataset
.venv/Scripts/python -I scripts/06_question_dna.py                             # features, clustering, archetypes, recurrence
.venv/Scripts/python -I scripts/07_forecast_backtest.py                        # forecasting models, rolling backtest, ensemble
.venv/Scripts/python -I scripts/08_institutional_test.py                       # conducting-IIM fingerprint test
.venv/Scripts/python -I scripts/09_blueprint.py                                # CAT 2026 blueprint + scenarios
.venv/Scripts/python -I scripts/10_question_bank.py                            # original question bank (with verification)
```
Dependencies: pymupdf, pandas, openpyxl, scikit-learn, xgboost, statsmodels, scipy, ruptures, sentence-transformers.

## Layout
- `data/` holds raw text, the inventory, the master dataset (CSV/XLSX), the gold labels (`labeling/`), embeddings and the Question DNA table.
- `models/` holds the trained classifier and forecaster artefacts (joblib).
- `results/` holds every evaluation table, the backtests, the 2026 predictions and `blueprint_2026.xlsx`.
- `question_bank/` holds the 68 original predicted questions (MD, XLSX, CSV, JSON).
- `reports/` holds the research report, the data inventory and the source register.

Hand labels live in `data/labeling/gold_*.csv`. They are the ground truth for 2017–2025 and for old-era DILR, and are documented in the report, section 3.

## Website (`site/`): React + Vite + Tailwind
The site reads all of its content from `site/public/data/*.json` and `site/public/papers/*.pdf`. These are generated from the project outputs by:
```
.venv/Scripts/python -I scripts/11_export_site_data.py "C:/Users/chanu/Desktop/CAT"
```
Re-run this after changing the question bank, the blueprint; no frontend code changes are needed.
```
cd site
npm install
npm run dev       # local preview at http://localhost:5173
npm run build     # static build in site/dist (hash routing, works on any static host)
```
