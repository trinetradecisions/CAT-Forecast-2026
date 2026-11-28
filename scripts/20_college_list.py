"""Step 20: MBA college list for the "Is an MBA worth it for me?" tool.

Source: NIRF 2025 Management ranking (https://www.nirfindia.org/Rankings/2025/ManagementRanking.html),
read on 2026-11-28; NIRF 2026 was not published then (its page returned 404).
Top 50 by rank (ranks 46 is a tie, so 50 rows = ranks 1-50), plus well-known schools outside the top 50
or outside NIRF, each marked in `list_basis`.
Writes data/colleges/colleges_list.csv and downloads each NIRF data PDF into data/colleges/raw/nirf/.
"""
import csv, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "colleges"; RAW = OUT / "raw" / "nirf"; RAW.mkdir(parents=True, exist_ok=True)
PDF = "https://www.nirfindia.org/nirfpdfcdn/2025/pdf/Management/{}.pdf"

# nirf_id, name as listed by NIRF, city, state, score, rank
NIRF_TOP50 = """IR-M-S-8890|Indian Institute of Management Ahmedabad|Ahmedabad|Gujarat|83.29|1
IR-M-S-8903|Indian Institute of Management Bangalore|Bengaluru|Karnataka|81.56|2
IR-M-S-8909|Indian Institute of Management Kozhikode|Kozhikode|Kerala|79.85|3
IR-M-I-1074|Indian Institute of Technology Delhi|New Delhi|Delhi|78.94|4
IR-M-S-8959|Indian Institute of Management Lucknow|Lucknow|Uttar Pradesh|77.97|5
IR-M-S-8931|Indian Institute of Management, Mumbai|Mumbai|Maharashtra|77.58|6
IR-M-S-8972|Indian Institute of Management Calcutta|Kolkata|West Bengal|77.34|7
IR-M-S-8918|Indian Institute of Management Indore|Indore|Madhya Pradesh|75.68|8
IR-M-I-1170|Management Development Institute|Gurugram|Haryana|71.96|9
IR-M-S-132|XLRI - Xavier School of Management|Jamshedpur|Jharkhand|70.63|10
IR-M-C-19343|Symbiosis Institute of Business Management|Pune|Maharashtra|67.90|11
IR-M-U-0573|Indian Institute of Technology Kharagpur|Kharagpur|West Bengal|66.97|12
IR-M-U-0456|Indian Institute of Technology Madras|Chennai|Tamil Nadu|66.50|13
IR-M-U-0306|Indian Institute of Technology Bombay|Mumbai|Maharashtra|65.82|14
IR-M-S-8868|Indian Institute of Management Raipur|Raipur|Chhattisgarh|65.03|15
IR-M-S-8948|Indian Institute of Management Tiruchirappalli|Tiruchirappalli|Tamil Nadu|64.95|16
IR-M-U-0102|Indian Institute of Foreign Trade|New Delhi|Delhi|62.93|17
IR-M-S-8904|Indian Institute of Management Ranchi|Ranchi|Jharkhand|62.77|18
IR-M-S-8895|Indian Institute of Management Rohtak|Rohtak|Haryana|62.60|19
IR-M-I-1044|S. P. Jain Institute of Management and Research|Mumbai|Maharashtra|62.06|20
IR-M-S-8942|Indian Institute of Management Udaipur|Udaipur|Rajasthan|61.79|21
IR-M-U-0560|Indian Institute of Technology Roorkee|Roorkee|Uttarakhand|61.77|22
IR-M-S-8967|Indian Institute of Management Kashipur|Kashipur|Uttarakhand|61.74|23
IR-M-N-10|SVKM's Narsee Monjee Institute of Management Studies|Mumbai|Maharashtra|60.99|24
IR-M-S-15962|Indian Institute of Management Nagpur|Nagpur|Maharashtra|60.88|25
IR-M-U-0436|Amrita Vishwa Vidyapeetham|Coimbatore|Tamil Nadu|60.25|26
IR-M-I-1075|Indian Institute of Technology Kanpur|Kanpur|Uttar Pradesh|60.15|27
IR-M-U-0108|Jamia Millia Islamia|New Delhi|Delhi|60.06|28
IR-M-U-1007|Indian Institute of Management Visakhapatnam|Visakhapatnam|Andhra Pradesh|59.95|29
IR-M-S-394|Institute of Management Technology|Ghaziabad|Uttar Pradesh|59.85|30
IR-M-U-1006|Indian Institute of Management Bodh Gaya|Gaya|Bihar|59.65|31
IR-M-U-0747|Chandigarh University|Mohali|Punjab|59.40|32
IR-M-S-14875|MICA|Ahmedabad|Gujarat|59.22|33
IR-M-S-6|Indian Institute of Management Sambalpur|Sambalpur|Odisha|58.59|34
IR-M-U-1004|Indian Institute of Management Jammu|Jammu|Jammu and Kashmir|58.50|35
IR-M-U-0564|UPES|Dehradun|Uttarakhand|58.33|36
IR-M-N-16|Great Lakes Institute of Management|Chennai|Tamil Nadu|58.05|37
IR-M-S-8937|Indian Institute of Management Shillong|Shillong|Meghalaya|57.70|38
IR-M-S-156|T. A. Pai Management Institute Manipal|Manipal|Karnataka|57.13|39
IR-M-I-1064|IMI Delhi|New Delhi|Delhi|56.59|40
IR-M-S-3283|Jaipuria Institute of Management|Noida|Uttar Pradesh|56.46|41
IR-M-I-1408|IMI Kolkata|Kolkata|West Bengal|55.42|42
IR-M-S-87|Goa Institute of Management|Sanquelim|Goa|55.27|43
IR-M-U-0379|Lovely Professional University|Phagwara|Punjab|55.00|44
IR-M-U-0715|XIM University|Bhubaneswar|Odisha|54.73|45
IR-M-U-0012|ICFAI Foundation for Higher Education, Hyderabad|Hyderabad|Telangana|54.40|46
IR-M-I-1480|Thapar Institute of Engineering and Technology|Patiala|Punjab|54.40|46
IR-M-U-0205|Indian Institute of Technology (Indian School of Mines)|Dhanbad|Jharkhand|54.34|48
IR-M-U-0497|Amity University|Gautam Budh Nagar|Uttar Pradesh|54.15|49
IR-M-S-17295|Great Lakes Institute of Management|Gurgaon|Haryana|54.08|50"""

# Well-known schools outside NIRF's top 50 (with their NIRF rank) or not in the NIRF Management list at all.
EXTRA = [
    ("IR-M-S-16881", "Indian Institute of Management Amritsar", "Amritsar", "Punjab", "51.70", "64", "IIM outside NIRF top 50"),
    ("IR-M-S-220", "K.J. Somaiya Institute of Management", "Mumbai", "Maharashtra", "51.28", "65", "outside NIRF top 50; common CAT choice"),
    ("", "Faculty of Management Studies, University of Delhi", "New Delhi", "Delhi", "", "", "not in NIRF 2025 Management list"),
    ("", "Jamnalal Bajaj Institute of Management Studies", "Mumbai", "Maharashtra", "", "", "not in NIRF 2025 Management list"),
]

rows = []
for line in NIRF_TOP50.splitlines():
    i, n, c, s, sc, rk = line.split("|")
    rows.append(dict(nirf_id=i, name=n, city=c, state=s, nirf_score=sc, nirf_rank=rk, list_basis="NIRF 2025 top 50"))
for i, n, c, s, sc, rk, basis in EXTRA:
    rows.append(dict(nirf_id=i, name=n, city=c, state=s, nirf_score=sc, nirf_rank=rk, list_basis=basis))
for k, r in enumerate(rows, 1):
    r["college_id"] = f"C{k:02d}"
    r["nirf_pdf_url"] = PDF.format(r["nirf_id"]) if r["nirf_id"] else ""

cols = ["college_id", "name", "city", "state", "nirf_rank", "nirf_score", "nirf_id", "list_basis", "nirf_pdf_url"]
with open(OUT / "colleges_list.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows({k: r[k] for k in cols} for r in rows)
print(len(rows), "colleges")

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36"}
for r in rows:
    if not r["nirf_id"]: continue
    dst = RAW / f"{r['nirf_id']}.pdf"
    if dst.exists() and dst.stat().st_size > 1000: continue
    with urllib.request.urlopen(urllib.request.Request(r["nirf_pdf_url"], headers=UA), timeout=60) as resp:
        dst.write_bytes(resp.read())
    time.sleep(1.0)  # polite
print("NIRF PDFs:", len(list(RAW.glob("*.pdf"))))


# ---- Selection used for the tool (2026-11-28): all 21 IIMs, the top 15 standalone private B-schools by
# NIRF 2025 rank, FMS Delhi, JBIMS, IIFT and the management schools of IIT Bombay, Delhi, Kharagpur, Madras.
SIRMAUR = dict(nirf_id="IR-M-S-15911", name="Indian Institute of Management Sirmaur", city="Sirmaur", state="Himachal Pradesh",
               nirf_score="54.03", nirf_rank="51", list_basis="IIM outside NIRF top 50")
SEL = [  # (match on name, city, short name, category, flagship programme)
    ("Ahmedabad", "Ahmedabad", "IIM Ahmedabad", "IIM", "PGP (MBA)"), ("Bangalore", "Bengaluru", "IIM Bangalore", "IIM", "PGP (MBA)"),
    ("Calcutta", "Kolkata", "IIM Calcutta", "IIM", "MBA"), ("Lucknow", "Lucknow", "IIM Lucknow", "IIM", "PGP (MBA)"),
    ("Kozhikode", "Kozhikode", "IIM Kozhikode", "IIM", "PGP (MBA)"), ("Indore", "Indore", "IIM Indore", "IIM", "PGP (MBA)"),
    ("Mumbai", "Mumbai", "IIM Mumbai", "IIM", "PGP (MBA)"), ("Shillong", "Shillong", "IIM Shillong", "IIM", "PGP (MBA)"),
    ("Rohtak", "Rohtak", "IIM Rohtak", "IIM", "PGP (MBA)"), ("Ranchi", "Ranchi", "IIM Ranchi", "IIM", "MBA"),
    ("Raipur", "Raipur", "IIM Raipur", "IIM", "PGP (MBA)"), ("Tiruchirappalli", "Tiruchirappalli", "IIM Tiruchirappalli", "IIM", "PGP (MBA)"),
    ("Udaipur", "Udaipur", "IIM Udaipur", "IIM", "MBA"), ("Kashipur", "Kashipur", "IIM Kashipur", "IIM", "MBA"),
    ("Nagpur", "Nagpur", "IIM Nagpur", "IIM", "MBA"), ("Visakhapatnam", "Visakhapatnam", "IIM Visakhapatnam", "IIM", "MBA"),
    ("Bodh Gaya", "Gaya", "IIM Bodh Gaya", "IIM", "MBA"), ("Amritsar", "Amritsar", "IIM Amritsar", "IIM", "MBA"),
    ("Sambalpur", "Sambalpur", "IIM Sambalpur", "IIM", "MBA"), ("Sirmaur", "Sirmaur", "IIM Sirmaur", "IIM", "MBA"),
    ("Jammu", "Jammu", "IIM Jammu", "IIM", "MBA"),
    ("Management Development Institute", "Gurugram", "MDI Gurgaon", "Private", "PGDM"),
    ("XLRI", "Jamshedpur", "XLRI Jamshedpur", "Private", "PGDM (BM)"),
    ("Symbiosis Institute of Business Management", "Pune", "SIBM Pune", "Private", "MBA"),
    ("S. P. Jain", "Mumbai", "SPJIMR Mumbai", "Private", "PGDM"),
    ("Narsee Monjee", "Mumbai", "NMIMS Mumbai", "Private", "MBA"),
    ("Institute of Management Technology", "Ghaziabad", "IMT Ghaziabad", "Private", "PGDM"),
    ("MICA", "Ahmedabad", "MICA Ahmedabad", "Private", "PGDM-C"),
    ("Great Lakes Institute of Management", "Chennai", "Great Lakes Chennai", "Private", "PGDM"),
    ("T. A. Pai", "Manipal", "TAPMI Manipal", "Private", "PGDM"),
    ("IMI Delhi", "New Delhi", "IMI Delhi", "Private", "PGDM"),
    ("Jaipuria Institute of Management", "Noida", "Jaipuria Noida", "Private", "PGDM"),
    ("IMI Kolkata", "Kolkata", "IMI Kolkata", "Private", "PGDM"),
    ("Goa Institute of Management", "Sanquelim", "GIM Goa", "Private", "PGDM"),
    ("XIM University", "Bhubaneswar", "XIM Bhubaneswar", "Private", "MBA (BM)"),
    ("Great Lakes Institute of Management", "Gurgaon", "Great Lakes Gurgaon", "Private", "PGDM"),
    ("Faculty of Management Studies", "New Delhi", "FMS Delhi", "Government", "MBA"),
    ("Jamnalal Bajaj", "Mumbai", "JBIMS Mumbai", "Government", "MMS (MBA)"),
    ("Indian Institute of Foreign Trade", "New Delhi", "IIFT Delhi", "Government", "MBA (IB)"),
    ("Indian Institute of Technology Bombay", "Mumbai", "IIT Bombay SJMSOM", "Government", "MBA"),
    ("Indian Institute of Technology Delhi", "New Delhi", "IIT Delhi DMS", "Government", "MBA"),
    ("Indian Institute of Technology Kharagpur", "Kharagpur", "IIT Kharagpur VGSoM", "Government", "MBA"),
    ("Indian Institute of Technology Madras", "Chennai", "IIT Madras DoMS", "Government", "MBA"),
]
pool = rows + [dict(SIRMAUR, college_id="", nirf_pdf_url=PDF.format(SIRMAUR["nirf_id"]))]
sel = []
for key, city, short, cat, prog in SEL:
    hit = [r for r in pool if key in r["name"] and r["city"] == city]
    assert len(hit) == 1, (key, city, len(hit))
    sel.append(dict(hit[0], short_name=short, category=cat, flagship_programme_guess=prog))
for k, r in enumerate(sel, 1): r["college_id"] = f"S{k:02d}"
cols2 = ["college_id", "short_name", "category", "flagship_programme_guess"] + cols[1:]
with open(OUT / "colleges_selected.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=cols2); w.writeheader(); w.writerows({k: r[k] for k in cols2} for r in sel)
dst = RAW / f"{SIRMAUR['nirf_id']}.pdf"
if not dst.exists():
    with urllib.request.urlopen(urllib.request.Request(PDF.format(SIRMAUR["nirf_id"]), headers=UA), timeout=60) as resp:
        dst.write_bytes(resp.read())
print("selected:", len(sel), {c: sum(r["category"] == c for r in sel) for c in ("IIM", "Private", "Government")})
