"""Step 21: extract the 2-year PG programme placement block from each NIRF 2025 data PDF.

For each of the last 3 graduating batches: intake, admitted, graduating, placed, median salary, higher studies.
Writes data/colleges/nirf_placements.csv (one row per college per batch) and prints anything it could not parse.
NIRF's median is for ALL 2-year PG programmes the institution reports together (e.g. an IIM's PGP plus
other 2-year programmes), so it is a comparable baseline, not the flagship programme's own figure.
"""
import csv, re, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "data" / "colleges"
ROW = re.compile(
    r"(\d{4}-\d{2})\n(\d+)\n(\d+)\n(\d{4}-\d{2})\n(\d+)\n(\d+)\n(\d+)\s*\((?:[^)]*)\)\n(\d+)", re.S)

colleges = list(csv.DictReader(open(DIR / "colleges_selected.csv", encoding="utf-8")))
out, problems = [], []
for c in colleges:
    if not c["nirf_id"]: continue
    text = "\n".join(p.get_text() for p in pymupdf.open(DIR / "raw" / "nirf" / f"{c['nirf_id']}.pdf"))
    intake = re.search(r"Sanctioned \(Approved\) Intake.*?PG \[2 Year Program\(s\)\]\n(\d+)", text, re.S)
    m = re.search(r"PG \[2 Years? Program\(s\)\]: Placement & higher studies.*?(?=\nPG \[|\nPh\.D|\nPG-Integrated|\nUG \[|\Z)", text, re.S)
    if not m:
        problems.append((c["college_id"], c["name"], "no 2-year PG placement block")); continue
    rows = ROW.findall(m.group(0))
    if len(rows) != 3:
        problems.append((c["college_id"], c["name"], f"{len(rows)} batch rows parsed"))
    for adm_y, cap, admitted, grad_y, grad, placed, median, higher in rows:
        out.append(dict(college_id=c["college_id"], name=c["short_name"], nirf_id=c["nirf_id"],
                        sanctioned_intake_latest=intake.group(1) if intake else "",
                        admission_year=adm_y, intake=cap, admitted=admitted, graduation_year=grad_y,
                        graduating=grad, placed=placed, median_salary_inr=median, higher_studies=higher,
                        pct_placed=f"{100 * int(placed) / int(grad):.1f}" if int(grad) else "",
                        source=c["nirf_pdf_url"]))

with open(DIR / "nirf_placements.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(out[0])); w.writeheader(); w.writerows(out)
print(len(out), "batch rows from", len({r['college_id'] for r in out}), "colleges")
for p in problems: print("PROBLEM", *p)
