"""Step 30: merge interview-experience records collected by the helpers into one checked dataset.

Inputs : data/interviews/raw/*.jsonl  (one record per line, format in data/interviews/BRIEF.md)
Outputs: data/interviews/interviews.jsonl   cleaned, de-duplicated records with ids
         data/interviews/questions.csv      one row per question (college, season, profile, area, question, source)
         data/interviews/coverage.md        counts per college, per area, per source, and rule problems found
Checks: required fields present, summary <= 60 words, no e-mail / phone / @username patterns, no question longer
than 40 words (a sign of copied passages), duplicates (same URL + same questions) dropped.
"""
import csv, json, re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "data" / "interviews"
AREAS = {"academics", "work-ex", "why-mba", "career-goals", "hometown-state", "hobbies-extracurricular", "current-affairs",
         "general-awareness", "situational-ethics", "stress", "technical", "about-college", "other"}
PII = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+|(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)|(?:^|\s)u/[A-Za-z0-9_-]{3,}|(?:^|\s)@[A-Za-z0-9_.]{3,}")

records, problems, seen = [], [], set()
for f in sorted((DIR / "raw").glob("*.jsonl")):
    for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            r = json.loads(line)
        except json.JSONDecodeError:
            problems.append(f"{f.name}:{n} not valid JSON"); continue
        # One spelling per college (helpers labelled a few differently).
        c = r.get("college") or ""
        if "CAP" in c and "Bodh Gaya" not in c:
            if "venue" in c: r["cap_note"] = c
            c = "IIM CAP (newer IIMs, college not stated)"
        c = {"SPJIMR Mumbai": "SPJIMR", "MDI Gurgaon": "MDI", "XLRI Jamshedpur": "XLRI"}.get(c, c)
        r["college"] = c
        where = f"{f.name}:{n} ({r.get('college')})"
        if not r.get("college") or not r.get("source_url") or not r.get("questions"):
            problems.append(f"{where} missing college, source_url or questions; dropped"); continue
        qs = [q for q in r["questions"] if isinstance(q, dict) and q.get("q")]
        for q in qs:
            if q.get("area") not in AREAS: q["area"] = "other"
            if len(q["q"].split()) > 40: problems.append(f"{where} long question (possible copied text): {q['q'][:60]}...")
        r["questions"] = qs
        words = len((r.get("summary") or "").split())
        if words > 60: problems.append(f"{where} summary has {words} words (limit 60)")
        blob = json.dumps(r, ensure_ascii=False)
        if PII.search(blob.replace(r.get("source_url", ""), "")): problems.append(f"{where} possible personal data (email/phone/handle)")
        key = (r["source_url"].split("?")[0].rstrip("/"), tuple(sorted(q["q"].lower() for q in qs)))
        if key in seen:
            problems.append(f"{where} duplicate; dropped"); continue
        seen.add(key)
        r["helper_file"] = f.name
        if f.name == "blogs.jsonl" and r.get("season"):
            r["season_note"] = "may be estimated from events mentioned in the interview, not stated on the page"
        records.append(r)

records.sort(key=lambda r: (r["college"], str(r.get("season") or "")))
for i, r in enumerate(records, 1):
    r["id"] = f"IV{i:03d}"
with open(DIR / "interviews.jsonl", "w", encoding="utf-8") as fh:
    for r in records:
        fh.write(json.dumps(r, ensure_ascii=False) + "\n")

with open(DIR / "questions.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh)
    w.writerow(["record_id", "college", "season", "fresher", "work_ex_months", "ug", "area", "question", "source_url"])
    for r in records:
        p = r.get("profile") or {}
        for q in r["questions"]:
            w.writerow([r["id"], r["college"], r.get("season"), p.get("fresher"), p.get("work_ex_months"), p.get("ug"), q["area"], q["q"], r["source_url"]])

by_college = Counter(r["college"] for r in records)
by_area = Counter(q["area"] for r in records for q in r["questions"])
by_site = Counter(r.get("source_site") or "?" for r in records)
by_season = Counter(str(r.get("season") or "unknown") for r in records)
nq = sum(len(r["questions"]) for r in records)
lines = ["# Interview experiences: coverage", "",
         f"{len(records)} experiences, {nq} questions, from {len(by_site)} kinds of source. Collected 2026-11-30.", "",
         "## By college", "", "| College | Experiences |", "|---|---:|"]
lines += [f"| {c} | {k} |" for c, k in by_college.most_common()]
lines += ["", "## Questions by area", "", "| Area | Questions |", "|---|---:|"] + [f"| {a} | {k} |" for a, k in by_area.most_common()]
lines += ["", "## By source", "", "| Source | Experiences |", "|---|---:|"] + [f"| {s} | {k} |" for s, k in by_site.most_common()]
lines += ["", "## By season", "", "| Season | Experiences |", "|---|---:|"] + [f"| {s} | {k} |" for s, k in sorted(by_season.items())]
lines += ["", "## Problems found by the checks", ""] + ([f"- {p}" for p in problems] or ["- none"])
(DIR / "coverage.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"{len(records)} records, {nq} questions, {len(problems)} problems")
