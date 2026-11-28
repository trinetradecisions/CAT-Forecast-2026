"""Step 22: merge NIRF data and the per-college research files into the tool's dataset.

Inputs : data/colleges/colleges_selected.csv, nirf_placements.csv, research/<college_id>.json
Outputs: data/colleges/colleges.csv      one row per college (values only)
         data/colleges/sources.csv       one row per value: field, value, raw text, period, source, location, type, note
         data/colleges/coverage_report.md which fields are filled, per college and overall
Nothing is estimated here: a field with no sourced value stays empty.
"""
import csv, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "data" / "colleges"
sel = list(csv.DictReader(open(DIR / "colleges_selected.csv", encoding="utf-8")))
nirf = list(csv.DictReader(open(DIR / "nirf_placements.csv", encoding="utf-8")))
AACSB = {r["college_id"]: r for r in csv.DictReader(open(DIR / "aacsb_check.csv", encoding="utf-8"))}

FIELDS = [  # (output column, path in research JSON)
    ("programme", "programme.name"), ("degree_type", "programme.degree_type"), ("duration_years", "programme.duration_years"),
    ("batch_size", "programme.batch_size"), ("legal_status", "legal_status"),
    ("aicte", "approvals.aicte"), ("aiu_equivalence", "approvals.aiu_mba_equivalence"), ("nba", "approvals.nba"),
    ("aacsb", "accreditations.aacsb"), ("equis", "accreditations.equis"), ("amba", "accreditations.amba"),
    ("fee_total_inr", "fees.total_programme_fee"), ("fee_includes", "fees.includes"), ("hostel_mess_inr", "fees.hostel_mess"),
    ("placement_report", "final_placements.report_url"), ("placements_audited", "final_placements.audited"),
    ("students_in_process", "final_placements.students_in_process"), ("pct_placed", "final_placements.pct_placed"),
    ("median_ctc_inr", "final_placements.median_ctc"), ("average_ctc_inr", "final_placements.average_ctc"),
    ("highest_domestic_ctc_inr", "final_placements.highest_domestic_ctc"), ("sector_split", "final_placements.sector_split"),
    ("top_recruiters", "final_placements.top_recruiters"),
    ("sip_report", "summer_placements.report_url"), ("sip_avg_stipend_inr", "summer_placements.average_stipend"),
    ("sip_median_stipend_inr", "summer_placements.median_stipend"), ("sip_highest_stipend_inr", "summer_placements.highest_stipend"),
    ("sip_top_recruiters", "summer_placements.top_recruiters"), ("admission_tests", "admission_tests"),
]
KEY = ["fee_total_inr", "median_ctc_inr", "average_ctc_inr", "sip_avg_stipend_inr", "sector_split", "top_recruiters"]


def get(d, path):
    for k in path.split("."):
        d = d.get(k) if isinstance(d, dict) else None
    return d if isinstance(d, dict) else None


def show(v):
    if isinstance(v, list):
        return "; ".join(f"{x.get('sector', '')} {x.get('share_pct', x.get('offers', ''))}".strip() if isinstance(x, dict) else str(x) for x in v)
    return "" if v is None else str(v)


rows, srcs, missing = [], [], {}
for c in sel:
    cid = c["college_id"]
    row = {k: c[k] for k in ("college_id", "short_name", "category", "city", "state", "nirf_rank", "nirf_score")}
    # NIRF: latest graduating batch (2023-24) + the 3-batch history as a compact string
    nb = sorted((r for r in nirf if r["college_id"] == cid), key=lambda r: r["graduation_year"])
    if nb:
        last = nb[-1]
        row.update(nirf_median_salary_inr=last["median_salary_inr"], nirf_pct_placed=last["pct_placed"],
                   nirf_batch=last["graduation_year"], nirf_median_trend=" | ".join(f"{r['graduation_year']}: {r['median_salary_inr']}" for r in nb))
        srcs.append(dict(college_id=cid, field="nirf_median_salary_inr", value=last["median_salary_inr"], raw=last["median_salary_inr"],
                         period=f"graduated {last['graduation_year']}, all 2-year PG programmes", source_url=last["source"],
                         source_title="NIRF 2025 data submitted by institution", location="Placement & Higher Studies table",
                         source_type="government", note="median of all 2-year PG programmes reported to NIRF"))
    f = DIR / "research" / f"{cid}.json"
    data = json.loads(f.read_text(encoding="utf-8")) if f.exists() else None
    row["research_file"] = "yes" if data else "no"
    for col, path in FIELDS:
        fact = get(data, path) if data else None
        v = fact.get("value") if fact else None
        row[col] = show(v)
        if v not in (None, "", []):
            srcs.append(dict(college_id=cid, field=col, value=show(v), raw=fact.get("raw", ""), period=fact.get("period", ""),
                             source_url=fact.get("source_url", ""), source_title=fact.get("source_title", ""),
                             location=fact.get("location", ""), source_type=fact.get("source_type", ""), note=fact.get("note", "")))
        elif col in KEY:
            missing.setdefault(cid, []).append(col)
    # AACSB: our own name search of AACSB's directory (aacsb_check.csv) replaces the per-agent checks.
    if cid in AACSB:
        a = AACSB[cid]
        srcs[:] = [s for s in srcs if not (s["college_id"] == cid and s["field"] == "aacsb")]
        row["aacsb"] = a["aacsb_accredited"]
        srcs.append(dict(college_id=cid, field="aacsb", value=a["aacsb_accredited"], raw=a["listed_as"],
                         period="checked 2026-11-28", source_url="https://www.aacsb.edu/accredited",
                         source_title="AACSB-Accredited Schools search", location="name search", source_type="accreditor",
                         note="'no' = not found under the school's name or city in AACSB's directory"))
    # Stipend for the whole internship: only where the report states the period. "Per month" figures are
    # doubled for a 2-month internship (the standard CAT-college summer term); unstated periods stay blank.
    for kind in ("avg", "median"):
        fact = get(data, f"summer_placements.{'average' if kind == 'avg' else 'median'}_stipend") if data else None
        v, unit = (fact or {}).get("value"), ((fact or {}).get("unit") or "").lower()
        raw_note = (((fact or {}).get("raw") or "") + " " + ((fact or {}).get("note") or "")).lower()
        total, basis = "", ""
        if isinstance(v, (int, float)):
            if "month" in unit and "2 month" not in unit and "two month" not in unit:
                total, basis = int(v) * 2, "reported per month; x2 for a 2-month internship"
            elif "typically" in raw_note:
                basis = "period not stated in source; not normalised"
            elif "2 month" in unit or "two month" in raw_note or "for two months" in raw_note or "2 months" in raw_note:
                total, basis = int(v), "reported for the 2-month internship"
            elif "not stated" in raw_note or "not stated" in unit or "as reported" in unit:
                basis = "period not stated in source; not normalised"
            elif "total" in unit:
                total, basis = int(v), "reported as internship total"
        row[f"sip_{kind}_stipend_total_inr"] = total
        row[f"sip_{kind}_stipend_basis"] = basis
    rows.append(row)

cols = list(rows[0]) if rows else []
for r in rows:
    for k in r:
        if k not in cols: cols.append(k)
with open(DIR / "colleges.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=cols, restval=""); w.writeheader(); w.writerows(rows)
with open(DIR / "sources.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(srcs[0])); w.writeheader(); w.writerows(srcs)

n = len(rows)
lines = ["# Coverage report: MBA college dataset", "",
         f"{n} colleges. Values come only from cited sources (see sources.csv); empty means not found, never estimated.", "",
         "| Field | Colleges with a value |", "|---|---:|"]
for col in ["nirf_median_salary_inr"] + [c for c, _ in FIELDS]:
    k = sum(1 for r in rows if r.get(col))
    lines.append(f"| {col} | {k} / {n} |")
lines += ["", "## Key gaps by college", "", "| College | Missing key fields |", "|---|---|"]
for r in rows:
    if r["college_id"] in missing:
        lines.append(f"| {r['short_name']} | {', '.join(missing[r['college_id']])} |")
(DIR / "coverage_report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"{n} colleges, {len(srcs)} sourced values, research files: {sum(r['research_file'] == 'yes' for r in rows)}")
