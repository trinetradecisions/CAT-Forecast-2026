"""Step 1: Inventory of raw CAT papers.

Reads every PDF in the source folder (read-only), records metadata, text-layer
quality, answer-key / solution markers, section markers, and a content hash for
duplicate detection. Writes full extracted text per file to data/raw_text/.

Usage:  python -I scripts/01_inventory.py <source_dir>
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import pandas as pd
import pymupdf

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
OUT_TXT = ROOT / "data" / "raw_text"
OUT_INV = ROOT / "data" / "inventory"
OUT_TXT.mkdir(parents=True, exist_ok=True)
OUT_INV.mkdir(parents=True, exist_ok=True)

NAME_RE = re.compile(
    r"CAT-(?P<year>\d{4})(?:-(?P<mon>[A-Za-z]{3})-(?P<day>\d{1,2}))?"
    r"(?:-(?P<retest>Re-test))?(?:-Slot-(?P<slot>\d))?", re.I)

SECTION_PATTERNS = {
    "VARC": r"verbal ability|reading comprehension|\bVARC\b",
    "DILR": r"data interpretation|logical reasoning|\bDILR\b",
    "QA": r"quantitative ability|quantitative aptitude|\bQA\b",
}


def classify_pages(doc):
    chars, img_pages, low_text = [], 0, 0
    for p in doc:
        t = p.get_text()
        n = len(t.strip())
        chars.append(n)
        if p.get_images():
            img_pages += 1
        if n < 200:
            low_text += 1
    return chars, img_pages, low_text


rows = []
for pdf in sorted(SRC.glob("*.pdf")):
    m = NAME_RE.search(pdf.name)
    raw = pdf.read_bytes()
    rec = {
        "file": pdf.name,
        "size_kb": round(len(raw) / 1024, 1),
        "sha256": hashlib.sha256(raw).hexdigest(),
        "year": int(m["year"]) if m else None,
        "date": f"{m['day']}-{m['mon']}" if m and m["mon"] else "",
        "slot": int(m["slot"]) if m and m["slot"] else (0 if m else None),
        "retest": bool(m and m["retest"]),
    }
    try:
        doc = pymupdf.open(pdf)
        chars, img_pages, low_text = classify_pages(doc)
        text = "\n".join(f"\n=====PAGE {i+1}=====\n" + p.get_text() for i, p in enumerate(doc))
        (OUT_TXT / (pdf.stem + ".txt")).write_text(text, encoding="utf-8")
        low = text.lower()
        rec.update({
            "pages": len(doc),
            "total_text_chars": sum(chars),
            "median_chars_per_page": int(pd.Series(chars).median()),
            "pages_with_images": img_pages,
            "pages_low_text(<200ch)": low_text,
            "needs_ocr": low_text > 0.5 * len(doc),
            "encrypted": doc.is_encrypted,
            "has_answer_key_marker": bool(re.search(r"answer key|correct answer|answer\s*:|ans\s*[:.]", low)),
            "has_solution_marker": bool(re.search(r"solution|explanation|sol\s*[:.]", low)),
            "question_marker_count": len(re.findall(r"(?m)^\s*(?:Q\.?\s*)?\d{1,3}[.)]\s", text)),
            "sections_detected": ",".join(k for k, pat in SECTION_PATTERNS.items() if re.search(pat, text, re.I)),
            "producer": (doc.metadata or {}).get("producer", ""),
            "read_error": "",
        })
    except Exception as e:  # never silently drop a file
        rec["read_error"] = repr(e)
    rows.append(rec)

df = pd.DataFrame(rows)
df["duplicate_of"] = df.duplicated("sha256", keep="first")
df.to_csv(OUT_INV / "file_inventory.csv", index=False)
df.to_excel(OUT_INV / "file_inventory.xlsx", index=False)

# Coverage table 1991-2025
years = range(1991, 2026)
cov = []
for y in years:
    sub = df[df.year == y]
    cov.append({"year": y, "files": len(sub),
                "slots": ",".join(str(s) for s in sub.slot.tolist()),
                "status": "present" if len(sub) else "MISSING"})
pd.DataFrame(cov).to_csv(OUT_INV / "year_coverage.csv", index=False)
print(df.drop(columns=["sha256", "producer"]).to_string())
print("\nMISSING YEARS:", [c["year"] for c in cov if c["status"] == "MISSING"])
print("DUPLICATES:", df[df.duplicate_of].file.tolist())
