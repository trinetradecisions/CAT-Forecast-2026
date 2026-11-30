# Research brief: MBA interview experiences (for the AI mock-interview question bank)

Goal: collect real, recent interview experiences for top Indian B-schools and turn each into a structured record.
Target overall: 50-100 records across all helpers. Your share is stated in your task message.

## Colleges to cover (spread your records across these; don't fill up on one college)
- BLACKI: IIM Bangalore, Lucknow, Ahmedabad, Calcutta, Kozhikode, Indore
- IIM Mumbai, IIM Shillong
- CAP / newer IIMs: Trichy, Udaipur, Raipur, Ranchi, Kashipur, Nagpur, Rohtak, Visakhapatnam, Bodh Gaya, Amritsar, Sambalpur, Sirmaur, Jammu
- IIT management schools: IIT Bombay (SJMSOM), IIT Delhi (DMS), IIT Kharagpur (VGSoM), IIT Madras (DoMS), IIT Kanpur, IIT Roorkee
- Others if found: FMS Delhi, MDI, XLRI, SPJIMR, IIFT, JBIMS
Prefer interview seasons 2022-2026. Older is fine only if recent ones run out (record the year).

## Rules (non-negotiable)
1. One record = one candidate's experience at one college, from one public URL. Never merge two people.
2. Do NOT copy the full text. Store: the questions asked (short, paraphrased or quoted only if a question is a single short line),
   a summary of at most 60 words IN YOUR OWN WORDS, and the link. No passages longer than one sentence.
3. No personal data: no usernames, real names, emails, phone numbers, photos, roll numbers. Profile details only in general terms
   (e.g. "B.Tech Mechanical, 24 months at an IT services firm").
4. Never invent anything. Unknown fields are null. If a page doesn't say the year or outcome, leave it null.
5. Public pages only: no logins, no paywalls, no CAPTCHAs, pause between requests. If a site blocks you, skip it and note it.
   Do NOT use the browser pane tools (mcp__Claude_Browser__*), another agent may be using them.
6. Write records as you go (append), so nothing is lost if you are interrupted.

## Output
Append one JSON object per line to data/interviews/raw/<your-file>.jsonl (file name given in your task). Format:
{
 "college": "IIM Ahmedabad", "programme": "PGP/MBA", "season": "2025" , "process": "IIMA own PI | CAP | ...",
 "rounds": ["PI", "WAT"], "panel": "2 professors" , "duration_min": 25,
 "profile": {"work_ex_months": 24, "work_area": "IT services, developer", "ug": "B.Tech CSE", "fresher": false},
 "questions": [
   {"q": "Why an MBA after two years in IT?", "area": "why-mba"},
   {"q": "Explain normalisation in databases.", "area": "academics"}
 ],
 "wat_or_gd_topic": "AI will replace managers" ,
 "tone": "friendly | neutral | stress",
 "summary": "<= 60 words, own words: how it went, what the panel focused on, any tip the candidate gave.",
 "outcome": "converted | waitlisted | rejected | unknown",
 "source_url": "...", "source_site": "reddit | insideiim | pagalguy | quora | shiksha | blog | ...", "source_date": "2025-03-14",
 "collected": "2026-11-30"
}
Question `area` values: academics, work-ex, why-mba, career-goals, hometown-state, hobbies-extracurricular, current-affairs,
general-awareness, situational-ethics, stress, technical, about-college, other.

## When done
Reply with: number of records, a count per college, which sources worked or blocked you, and anything odd.
