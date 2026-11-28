"""Step 23: export the college dataset for the website's "Is an MBA worth it for me?" calculator.

Reads data/colleges/colleges.csv (merged values) and research/<id>.json (periods, sources, notes) and writes
site/public/data/colleges.json. Only sourced values are exported; missing values stay null.
"""
import csv, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "data" / "colleges"
rows = list(csv.DictReader(open(DIR / "colleges.csv", encoding="utf-8")))
FILL = {r["college_id"]: r for r in csv.DictReader(open(DIR / "fee_fill.csv", encoding="utf-8"))}

# Interest areas, matched by keywords in each published sector/domain label. A label naming several areas
# (e.g. "GenMan, Ops & HR") is split equally between them; unmatched labels ("Others") count only in the total.
AREAS = {
    "consulting": ["consult", "strategy", "professional services"],
    "finance": ["bfsi", "financ", "bank", "insurance", "fintech", "ib", "investment"],
    "marketing": ["marketing", "sales", "fmcg", "fmcd", "consumer goods", "consumer durables", "retail", "media", "ott"],
    "tech": ["it", "ites", "information technology", "e commerce", "tech", "product", "analytics", "software", "saas", "digital", "e-comm", "ecomm", "e-commerce", "gcc"],
    "operations": ["operations", "ops", "manufactur", "logistics", "supply chain", "automo", "auto", "engineering", "energy", "infrastructure", "trade"],
    "general": ["general management", "genman", "conglomerate"],
    "hr": ["hr", "human resource"],
}
import re as _re

def _match(label):
    words = _re.sub(r"[^a-z0-9& -]", " ", label.lower().replace("/", " ").replace("e-comm", "ecomm"))
    toks = [t for t in _re.split(r"[\s&,-]+", words) if t]
    exact = {"it", "ib", "hr", "ott", "ops", "pe"}
    hit = []
    for area, keys in AREAS.items():
        if any((" " in k and k in words) or any(t == k if k in exact else t.startswith(k) for t in toks) for k in keys):
            hit.append(area)
    return hit

def fit_shares(sectors):
    if not sectors: return None
    parts = []
    for item in sectors.split(";"):
        m = _re.match(r"\s*(.+?)\s+([0-9]+(?:\.[0-9]+)?)\s*$", item)
        if m: parts.append((m.group(1), float(m.group(2))))
    if not parts: return None
    total = sum(v for _, v in parts)
    denom = 100.0 if total <= 110 else total
    out = {a: 0.0 for a in AREAS}
    for label, v in parts:
        hit = _match(label)
        for a in hit: out[a] += v / len(hit)
    return {a: round(100 * x / denom, 1) for a, x in out.items()}



def num(x):
    try:
        return int(float(x)) if str(x).strip() not in ("", "None", "nan") else None
    except ValueError:
        return None


def fact(d, path):
    for k in path.split("."):
        d = d.get(k) if isinstance(d, dict) else None
    if not isinstance(d, dict) or d.get("value") in (None, "", []):
        return None
    return {"period": d.get("period") or "", "source": d.get("source_url") or "", "note": d.get("note") or "",
            "type": d.get("source_type") or ""}


out = []
for r in rows:
    res = json.loads((DIR / "research" / f"{r['college_id']}.json").read_text(encoding="utf-8"))
    fee, med, avg = num(r["fee_total_inr"]), num(r["median_ctc_inr"]), num(r["average_ctc_inr"])
    fee_info = fact(res, "fees.total_programme_fee")
    fee_basis = "official" if fee else None
    if not fee and r["college_id"] in FILL:
        x = FILL[r["college_id"]]
        fee, fee_basis = int(x["fee_total_inr"]), x["basis"]
        fee_info = {"period": x["period"], "source": x["source_url"], "note": f"{x['method']}. {x['note']}", "type": x["basis"]}
    out.append({
        "id": r["college_id"], "name": r["short_name"], "category": r["category"], "city": r["city"], "state": r["state"],
        "nirf_rank": num(r["nirf_rank"]), "programme": r["programme"], "degree": r["degree_type"],
        "fee": fee, "fee_basis": fee_basis, "fee_info": fee_info, "fee_raw": ((res.get("fees") or {}).get("total_programme_fee") or {}).get("raw") or None,
        "fee_raw_source": ((res.get("fees") or {}).get("total_programme_fee") or {}).get("source_url") or None, "fee_includes": r["fee_includes"] or None,
        "hostel_mess": r["hostel_mess_inr"] or None,
        "median": med, "median_info": fact(res, "final_placements.median_ctc"),
        "average": avg, "average_info": fact(res, "final_placements.average_ctc"),
        "highest": num(r["highest_domestic_ctc_inr"]), "pct_placed": r["pct_placed"] or None,
        "audited": r["placements_audited"] or None, "placement_report": r["placement_report"] or None,
        "nirf_median": num(r["nirf_median_salary_inr"]), "nirf_batch": r.get("nirf_batch") or None, "nirf_pct_placed": r.get("nirf_pct_placed") or None,
        "nirf_source": f"https://www.nirfindia.org/nirfpdfcdn/2025/pdf/Management/{next(c for c in csv.DictReader(open(DIR / 'colleges_selected.csv', encoding='utf-8')) if c['college_id'] == r['college_id'])['nirf_id']}.pdf" if r["nirf_median_salary_inr"] else None,
        "stipend": num(r["sip_avg_stipend_total_inr"]), "stipend_basis": r["sip_avg_stipend_basis"] or None,
        "stipend_raw": num(r["sip_avg_stipend_inr"]), "stipend_info": fact(res, "summer_placements.average_stipend"),
        "sectors": r["sector_split"] or None, "fit": fit_shares(r["sector_split"]), "recruiters": r["top_recruiters"] or None,
        "aacsb": r["aacsb"] == "yes", "equis": r["equis"] == "True", "amba": r["amba"] == "True",
    })

dst = ROOT / "site" / "public" / "data" / "colleges.json"
dst.write_text(json.dumps({"generated": "2026-11-28", "nirf_year": 2025, "colleges": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
ok = sum(1 for c in out if c["fee"] and (c["median"] or c["average"] or c["nirf_median"]))
print(f"{len(out)} colleges exported, {ok} with a fee and a salary figure -> {dst.relative_to(ROOT)} ({dst.stat().st_size // 1024} KB)")
