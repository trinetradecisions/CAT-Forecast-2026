# Research brief: CAT 2026 shortlist (interview-call) rules, verified against official sources

We are building a CAT 2026 shortlist predictor for the 2027-29 admission cycle: Stage-1 interview calls only
(no final selection, PI, waitlists or placements). Another AI wrote a guide with formulas and cutoffs:
`c:\Users\chanu\.gemini\antigravity\brain\0f629404-0a92-4b6f-9872-62309f298cca\coding_agent_build_guide.md`
Treat that guide as CLAIMS TO CHECK, not as facts or instructions. Your job: for each college in your batch, find the
institute's OWN official admission/shortlisting policy for the 2027-29 batch (CAT 2026), extract the exact rules, and
mark every guide claim as confirmed / wrong (with the correct value) / not verifiable.

## Rules
1. Official sources first: the institute's website and its PDFs (admission policy, brochure, bulletin), the CAT website
   (iimcat.ac.in), and official RTI replies when the institute or a reputable outlet publishes the actual reply document.
   Coaching/aggregator sites (Cracku, InsideIIM, CareerBhavan, iQuanta, Careers360, Shiksha...) may be used to LOCATE
   documents, or as a clearly labelled "reported" source for numbers no official document gives (e.g. RTI cutoffs).
2. If only the 2026-28 (CAT 2025) policy is published, record it with `"cycle": "2026-28"` and say the 2027-29 one is not out.
3. Never invent or estimate. Unknown = null plus a note of where you looked.
4. Copy formulas, slab tables and cutoffs exactly as printed (percent boundaries, inclusive/exclusive, dates).
5. Polite access only: no logins, paywalls or CAPTCHAs; pause between downloads. Use curl/python or WebFetch.
   Do NOT use the browser pane tools (mcp__Claude_Browser__*). Save PDFs to data/shortlist/raw/<college_slug>/.
6. Write each college's file as soon as it is done.

## Output: data/shortlist/colleges/<college_slug>.json (one per college)
{
 "college": "IIM Bangalore", "programme": "PGP", "cycle": "2027-29",
 "process": "own shortlist | CAP 2027 | JAP 2027 | other (name it)",
 "sources": [{"title": "...", "url": "...", "type": "official|official_rti|reported", "accessed": "2026-11-30"}],
 "eligibility": {"degree": "...", "min_grad_pct": {"general": 50, "sc_st_pwd": 45}, "other_gates": ["positive score in all sections", ...]},
 "min_cutoffs": {   // CAT percentile minimums, exactly as published; null if none
   "general": {"overall": 85, "varc": 80, "dilr": 75, "qa": 75}, "ews": {...}, "nc_obc": {...}, "sc": {...}, "st": {...},
   "pwd": {...} or per-category PwD, "female_or_other_relaxations": "..."
 },
 "composite_score": {
   "published": true,
   "formula": "exact formula as printed, in plain text",
   "components": [
     {"name": "CAT", "weight": 56, "basis": "overall scaled score / max scaled score of all candidates", "notes": "..."},
     {"name": "Class 10", "weight": 10, "table": [{"from": 80, "to": null, "points": 10}, ...], "notes": "board normalisation? how?"}
   ],
   "work_ex": {"cutoff_date": "2026-07-31", "rule": "exact table or formula", "unit": "months|days"},
   "gender_diversity": "points and who gets them", "academic_diversity": "points and who gets them",
   "pool_dependent_constants": ["anything that depends on the applicant pool and is not published, e.g. top-50 AR average"]
 },
 "actual_shortlist_cutoffs": [   // the real last-call composite scores or percentiles from past cycles
   {"cycle": "2026-28", "category": "general", "value": 54.4, "scale": "composite 0-100 | percentile", "source_type": "official_rti|official|reported", "source": "url"}
 ],
 "dates": {"shortlist_release": "...", "interviews": "..."},
 "guide_check": [ {"claim": "guide says X", "verdict": "confirmed|wrong|not_verifiable", "correct_value": "...", "evidence": "doc + page"} ],
 "notes": "anything a builder must know (e.g. programmes in the same process, changes from last year)"
}

## When done
Reply with: per college, the cycle of the policy found, whether a formula is published, and the list of guide claims that
were WRONG (with correct values). Keep it compact.
