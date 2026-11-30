"""Step 31: export reviewed interview experiences for the website's Interview Experiences page.

Reads data/interviews/interviews.jsonl and writes site/public/data/interviews.json.
- Source links and site names are NOT exported (the page shows our own rewritten version only).
- Records removed after review are listed in DROP with the reason.
- Question text is tidied (capitalised, ends with '?' or '.'), exact duplicates within a record are removed.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "interviews" / "interviews.jsonl"
DST = ROOT / "site" / "public" / "data" / "interviews.json"

DROP = {
    "IV020": "IIM Bangalore executive programme (EPGP), not the 2-year MBA",
    "IV103": "JBIMS MSc Finance, not the MMS; summary centred on a personal remark by a panelist",
}
# Display order and grouping of colleges on the page.
GROUPS = [
    ("IIM A, B, C, L, K, I", ["IIM Ahmedabad", "IIM Bangalore", "IIM Calcutta", "IIM Lucknow", "IIM Kozhikode", "IIM Indore"]),
    ("Other IIMs", ["IIM Mumbai", "IIM Shillong", "IIM Rohtak", "IIM Raipur", "IIM Visakhapatnam", "IIM Amritsar", "IIM Sambalpur",
                    "IIM Bodh Gaya (CAP venue)", "IIM CAP (newer IIMs, college not stated)"]),
    ("IIT schools of management", ["IIT Bombay (SJMSOM)", "IIT Delhi (DMS)", "IIT Kharagpur (VGSoM)", "IIT Madras (DoMS)",
                                   "IIT Roorkee (DoMS)", "IIT Kanpur (DoMS/IME)"]),
    ("Other B-schools", ["FMS Delhi", "IIFT", "MDI", "XLRI", "SPJIMR", "JBIMS"]),
]
SHORT = {"IIM Bodh Gaya (CAP venue)": "IIM Bodh Gaya", "IIM CAP (newer IIMs, college not stated)": "CAP IIMs (college not named)"}


def tidy(q):
    q = " ".join(q.split()).strip()
    if not q: return q
    q = q[0].upper() + q[1:]
    return q if q[-1] in "?.!" else q + "?"


SOURCE_WORDS = ("insideiim", "reddit", "catking", "hitbullseye", "iquanta", "quora", "pagalguy", "shiksha", "cracku",
                "geeksforgeeks", "campusutra", "compilation", "subreddit", "this post", "the post", "thread")


def clean_summary(text):
    """Drop any sentence that refers to where the account was found."""
    import re
    parts = re.split(r"(?<=[.!?])\s+", (text or "").strip())
    return " ".join(x for x in parts if not any(w in x.lower() for w in SOURCE_WORDS))


def profile_text(p):
    p = p or {}
    bits = []
    if p.get("ug"): bits.append(p["ug"])
    if p.get("fresher") is True or p.get("work_ex_months") == 0: bits.append("fresher")
    elif p.get("work_ex_months"):
        m = int(round(p["work_ex_months"])); y, mo = divmod(m, 12)
        bits.append(f"{m} months of work experience" if m < 24 else f"{y} years{f' {mo} month' + ('s' if mo > 1 else '') if mo else ''} of work experience")
    if p.get("work_area"): bits.append(p["work_area"])
    return ", ".join(bits) or "Profile not stated"


out, missing = [], set()
order = [c for _, cs in GROUPS for c in cs]
for line in SRC.read_text(encoding="utf-8").splitlines():
    r = json.loads(line)
    if r["id"] in DROP: continue
    if r["college"] not in order: missing.add(r["college"])
    qs, seen = [], set()
    for q in r["questions"]:
        t = tidy(q["q"])
        if t and t.lower() not in seen:
            seen.add(t.lower()); qs.append({"q": t, "area": q.get("area", "other")})
    p = r.get("profile") or {}
    season = str(r["season"]) if r.get("season") else None
    out.append({
        "id": r["id"], "college": SHORT.get(r["college"], r["college"]), "college_key": r["college"],
        "season": season, "season_estimated": bool(r.get("season_note")) and bool(season),
        "profile": profile_text(p), "fresher": p.get("fresher") is True or p.get("work_ex_months") == 0,
        "work_ex": bool(p.get("work_ex_months")), "rounds": r.get("rounds") or [], "panel": r.get("panel"),
        "duration_min": r.get("duration_min"), "tone": r.get("tone"), "wat_or_gd_topic": r.get("wat_or_gd_topic"),
        "questions": qs, "summary": clean_summary(r.get("summary")),
        "outcome": r.get("outcome") if r.get("outcome") in ("converted", "waitlisted", "rejected") else None,
    })
assert not missing, f"colleges not placed in a group: {missing}"
groups = [{"group": g, "colleges": [SHORT.get(c, c) for c in cs if any(x["college_key"] == c for x in out)]} for g, cs in GROUPS]
for x in out: x.pop("college_key")
out.sort(key=lambda x: (order.index(next(c for c in order if SHORT.get(c, c) == x["college"])), -(int(x["season"][:4]) if x["season"] else 0)))
DST.write_text(json.dumps({"updated": "2026-11-30", "groups": groups, "experiences": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
blob = DST.read_text(encoding="utf-8")
assert "http" not in blob and "reddit" not in blob.lower() and "insideiim" not in blob.lower(), "source references leaked"
print(f"{len(out)} experiences, {sum(len(x['questions']) for x in out)} questions -> {DST.relative_to(ROOT)} ({len(blob) // 1024} KB); dropped {len(DROP)}")
