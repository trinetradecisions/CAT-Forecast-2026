# Phase 1 — Data Inventory & Validation

Source: `C:\Users\chanu\Desktop\CAT` (42 PDFs, 43 MB). Originals are read-only and untouched.
Scripts: `scripts/01_inventory.py`, `scripts/02_structure.py`. Outputs in `data/inventory/`.

## Coverage
| Item | Result |
|---|---|
| Files | 42 PDFs, 0 duplicates (SHA-256), 0 unreadable, 0 encrypted |
| Text layer | Present on every page — no full-document OCR needed |
| Years present | 1991, 1993–2008 (2003 has Nov paper + Feb re-test), 2017–2025 (2 slots 2017–19, 3 slots 2020–25) |
| **Missing years** | **1992, 2009–2016** (the entire early computer-based era) |
| Questions parsed | **4,498** (VARC / DILR / QA tagged), 0 duplicate IDs after fixes |
| Answer keys | **None.** Files are question-only. (Initial "answer key" hits were false positives such as "key in the answer".) |
| Solutions | **None.** |
| Difficulty labels | **None** in source data. |

## Parsed counts match official structures
| Era | Questions/paper (VARC/DILR/QA) | Parsed |
|---|---|---|
| 2017–2019 | 100 (34/32/34) | all 6 papers match |
| 2020 | 76 (26/24/26) | all 3 match |
| 2021–2023 | 66 (24/20/22) | all 9 match |
| 2024–2025 | 68 (24/22/22) | all 6 match |
| 2004 | 123 | match |
| 1991–2008 others | 75–185 | plausible; not yet checked against an independent source |

## Known data-quality issues
1. **25 QA questions are image-only or near-empty** (list: `data/inventory/needs_manual_or_ocr.csv`). Ten of them are in 2025 Slot 1. These need OCR or manual entry.
2. **Math is flattened.** Superscripts and fractions are lost (e.g. 7^2008 is extracted as "72008"). About 100 QA questions are flagged.
3. **Old-era sections are not equivalent to today's.** "Quantitative Ability and Data Sufficiency" and "Data Interpretation" do not map cleanly to modern QA/DILR. Data-sufficiency questions need reclassifying at the question level.
4. Passage text repeats inside every RC question in recent papers. Passages need de-duplicating into a separate passages table.
5. The files appear to be a third-party compilation, not IIM-issued originals. This affects provenance claims.

## Implications for the project
- Topic-weightage modelling has only **24 modern-format papers (2017–2025)** and **9 exam years**. A rolling backtest has about 5–7 test points, so simple, well-calibrated statistical models will likely beat complex ML. Section 8 of the brief should be designed to test exactly that.
- With no answer keys, every historical answer must either be solved and verified, or come from an external official key (IIMs publish response sheets and keys each year).
- With no difficulty labels, any difficulty model must use proxy features or an external labelling source, and this has to be disclosed.

## External context (unverified against official bulletin)
CAT 2026: reported for **29 Nov 2026**, conducted by **IIM Indore**, 68 questions / 120 min / 3 sections (per Shiksha, PW, Collegedunia). Confirm at iimcat.ac.in before fixing the blueprint.
