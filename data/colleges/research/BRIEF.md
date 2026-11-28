# Research brief: MBA college data for "Is an MBA worth it for me?"

Project: C:\Users\chanu\Projects\CAT_Intelligence_2026. College list: data/colleges/colleges_selected.csv
(college_id, short_name, category, flagship_programme_guess, NIRF fields). NIRF median salaries are already
extracted in data/colleges/nirf_placements.csv — do NOT redo those.

For each college in your batch, collect the fields below for the FLAGSHIP 2-year full-time programme
(e.g. IIM PGP/MBA, XLRI PGDM-BM, SPJIMR PGDM, FMS MBA, JBIMS MMS). Ignore executive, 1-year, online,
PhD and secondary programmes (but say so if a figure mixes programmes).

## Rules (non-negotiable)
1. Every value needs a source. Prefer, in order: the college's own website / PDFs (placement report, fee page,
   admission brochure), the accreditor's own directory, government sources. News articles only when no official
   document exists, marked `"source_type": "news"`. Aggregators (Shiksha, Careers360, Collegedunia, InsideIIM,
   coaching sites) may be used ONLY to locate an official document — never as the source of a value.
2. Never estimate, average, round or infer a missing number. If you can't find it: `"value": null` plus a note
   saying what you searched. A null is far better than a guess.
3. Record the batch/year each figure belongs to. Prefer the most recent: final placements of the batch graduating
   in 2025 or 2026; summer placements of 2025 or 2026; fees for the batch entering 2025-27 or 2026-28.
4. Copy the exact figure as written (e.g. "INR 32.8 LPA"), then also give a normalised number in INR per year
   (CTC) or INR total (fees). Note whether a salary figure is median, average, highest, domestic or international.
5. Accreditations (AACSB, EQUIS, AMBA): confirm in the accreditor's own list, not the college's claim:
   AACSB https://www.aacsb.edu/accredited  EQUIS https://www.efmdglobal.org/accreditations/business-schools/equis/
   AMBA https://www.associationofmbas.com/ (accredited schools search). If you can't reach a directory, record the
   college's claim with `"source_type": "official_claim"`.
6. Be polite: no logins, no paywalls, no CAPTCHA, a pause between downloads. Use curl/python (Bash) or WebFetch.
   Do NOT use the browser pane tools (another agent uses them). If a site blocks you, try WebFetch, then move on
   and note it.
7. Save every downloaded PDF to data/colleges/raw/docs/<college_id>/ (keep the original filename).
   Do not edit any other project files.

## Output: one file per college, data/colleges/research/<college_id>.json
Every field is a "fact" object:
{"value": <number|string|list|null>, "raw": "<exact text as printed>", "unit": "INR/yr | INR total | % | count | text",
 "period": "<batch or year, e.g. 'Final placements 2023-25 batch'>", "source_url": "...", "source_title": "...",
 "location": "<page number or section>", "source_type": "official|accreditor|government|news|official_claim",
 "note": "<anything a reader must know, e.g. 'includes PGP-FABM'>"}

{
 "college_id": "S01", "short_name": "...",
 "programme": {"name": fact, "degree_type": fact /* MBA degree | PGDM | MMS */, "duration_years": fact, "batch_size": fact},
 "legal_status": fact /* e.g. 'IIM under IIM Act 2017 (awards MBA)', 'AICTE-approved autonomous PGDM', 'university department' */,
 "approvals": {"aicte": fact, "aiu_mba_equivalence": fact, "nba": fact},
 "accreditations": {"aacsb": fact, "equis": fact, "amba": fact},
 "fees": {"total_programme_fee": fact, "includes": fact /* what the total covers */, "hostel_mess": fact /* if separate */},
 "final_placements": {"report_url": fact, "audited": fact /* IPRS / named auditor / none stated */,
   "students_in_process": fact, "pct_placed": fact, "median_ctc": fact, "average_ctc": fact, "highest_domestic_ctc": fact,
   "sector_split": fact /* list of {sector, share_pct or offers}, exactly as reported */,
   "top_recruiters": fact /* list of names as printed, max 20 */},
 "summer_placements": {"report_url": fact, "average_stipend": fact, "median_stipend": fact, "highest_stipend": fact,
   "top_recruiters": fact /* max 20 */},
 "admission_tests": fact /* e.g. ['CAT'] or ['XAT','GMAT'] */,
 "searched_but_missing": ["<what you could not find and where you looked>"]
}

## When done
Reply with a compact table: college | fees | final median/avg | SIP stipend | accreditations | gaps. Keep it short.
Time budget: about 60 minutes for your batch; prioritise fees, final placements (median/average), SIP stipend,
then sector split and recruiters, then accreditations.
