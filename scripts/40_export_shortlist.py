"""Step 40: export verified shortlisting rules for the CAT 2026 shortlist predictor.

Reads data/shortlist/colleges/<slug>.json (each built from the institute's own admission documents, see
data/shortlist/BRIEF.md) and writes site/public/data/shortlist.json with, per college:
  minimum CAT percentile cutoffs by category, with and without PwD (normalised to {o, v, d, q});
  past actual shortlist cutoffs (latest cycle first) with their scale and source type;
  the policy cycle the rules come from, official source links, key dates and short notes.
The scoring formulas themselves live in site/src/lib/shortlist.js, each citing its policy.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "shortlist" / "colleges"
DST = ROOT / "site" / "public" / "data" / "shortlist.json"
CATS = ["general", "ews", "nc_obc", "sc", "st"]

COLLEGES = [  # slug, display name, group, programme label
    ("iim_ahmedabad", "IIM Ahmedabad", "IIM", "PGP (MBA)"), ("iim_bangalore", "IIM Bangalore", "IIM", "PGP (MBA)"),
    ("iim_calcutta", "IIM Calcutta", "IIM", "MBA"), ("iim_lucknow", "IIM Lucknow", "IIM", "MBA"),
    ("iim_kozhikode", "IIM Kozhikode", "IIM", "PGP (MBA)"), ("iim_indore", "IIM Indore", "IIM", "PGP (MBA)"),
    ("iim_mumbai", "IIM Mumbai", "IIM", "MBA"), ("iim_shillong", "IIM Shillong", "IIM", "PGP (MBA)"),
    ("iim_rohtak", "IIM Rohtak", "IIM", "PGP (MBA)"), ("iim_udaipur", "IIM Udaipur", "IIM", "MBA"),
    ("iim_nagpur", "IIM Nagpur", "IIM", "MBA"), ("iim_amritsar", "IIM Amritsar", "IIM", "MBA"),
    ("iim_visakhapatnam", "IIM Visakhapatnam", "IIM", "MBA"), ("iim_sambalpur", "IIM Sambalpur", "IIM", "MBA"),
    ("iim_guwahati", "IIM Guwahati", "IIM", "MBA"),
    ("jap_2027", "JAP: IIM Trichy, Ranchi, Raipur, Kashipur", "IIM", "MBA (joint process)"),
    ("cap_2027", "CAP: IIM Bodh Gaya, Jammu, Sirmaur (2026 members)", "IIM", "MBA (common process)"),
    ("fms_delhi", "FMS Delhi", "Other", "MBA"), ("iit_delhi_dms", "IIT Delhi (DMS)", "IIT", "MBA"),
    ("iit_kharagpur_vgsom", "IIT Kharagpur (VGSoM)", "IIT", "MBA"), ("iit_bombay_sjmsom", "IIT Bombay (SJMSOM)", "IIT", "MBA"),
    ("iit_madras_doms", "IIT Madras (DoMS)", "IIT", "MBA"), ("iit_kanpur", "IIT Kanpur", "IIT", "MBA"),
    ("iit_roorkee", "IIT Roorkee (DoMS)", "IIT", "MBA"), ("iisc_mgmt", "IISc Bangalore", "Other", "M.Mgt"),
    ("iift", "IIFT", "Other", "MBA (IB)"), ("mdi_gurgaon", "MDI Gurgaon", "Other", "PGDM"),
    ("spjimr", "SPJIMR", "Other", "PGDM"), ("tiss", "TISS Mumbai", "Other", "MA HRM&LR / ODCL, MSc Analytics, MHA"),
]


def gate(x):
    if not isinstance(x, dict): return None
    o = x.get("overall")
    sec = x.get("sectional")
    g = {"o": o, "v": x.get("varc", sec), "d": x.get("dilr", sec), "q": x.get("qa", sec)}
    return g if any(v is not None for v in g.values()) else None


def gates(mc):
    mc = mc or {}
    out = {"base": {c: gate(mc.get(c)) for c in CATS}, "pwd": {c: None for c in CATS}}
    p = mc.get("pwd")
    if isinstance(p, dict):
        if "overall" in p or "sectional" in p:  # one PwD cutoff for everyone
            for c in CATS: out["pwd"][c] = gate(p)
        else:  # per category: general_ews / nc_obc / sc / st, or DAP-General ...
            key = {"general": ["general_ews", "general", "DAP-General"], "ews": ["general_ews", "ews", "DAP-EWS"],
                   "nc_obc": ["nc_obc", "DAP-NC-OBC"], "sc": ["sc", "DAP-SC"], "st": ["st", "DAP-ST"]}
            for c in CATS:
                for k in key[c]:
                    if k in p:
                        out["pwd"][c] = gate(p[k]) if isinstance(p[k], dict) else {"o": p[k], "v": None, "d": None, "q": None}
                        break
    return out


def norm_cat(c):
    c = (c or "").lower()
    for k in ["nc_obc", "ews", "general", "sc", "st", "pwd"]:
        if c.startswith(k) or c == k: return c
    return c


data = []
for slug, name, group, prog in COLLEGES:
    d = json.loads((SRC / f"{slug}.json").read_text(encoding="utf-8"))
    actual = [{"cycle": a.get("cycle"), "category": norm_cat(a.get("category")), "value": a.get("value"),
               "scale": a.get("scale"), "source_type": a.get("source_type")}
              for a in d.get("actual_shortlist_cutoffs") or [] if isinstance(a.get("value"), (int, float))]
    sources = [{"title": s.get("title"), "url": s.get("url")} for s in d.get("sources") or []
               if (s.get("type") or "").startswith("official") and s.get("url")][:3]
    data.append({"slug": slug, "name": name, "group": group, "programme": prog, "cycle": d.get("cycle"),
                 "process": d.get("process"), "gates": gates(d.get("min_cutoffs")),
                 "relaxations": (d.get("min_cutoffs") or {}).get("female_or_other_relaxations"),
                 "actual": actual, "sources": sources, "dates": d.get("dates"),
                 "eligibility": d.get("eligibility")})

DST.write_text(json.dumps({"updated": "2026-11-30", "exam": "CAT 2026", "cycle": "2027-29", "colleges": data},
                          ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(data)} colleges -> {DST.relative_to(ROOT)} ({DST.stat().st_size // 1024} KB)")
for x in data:
    g = x["gates"]["base"]["general"]
    print(f"{x['slug']:20s} {x['cycle'] or '-':8s} gen={g} pwd_gen={x['gates']['pwd']['general']} actual={len(x['actual'])}")
