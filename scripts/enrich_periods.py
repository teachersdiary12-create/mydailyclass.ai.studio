import csv
import json
import re

def normalize(text):
    if not text:
        return ""
    return re.sub(r"\s+", " ", text).strip()

def main():
    with open("src/lib/periods-data.json", encoding="utf-8") as f:
        pdata = json.load(f)

    with open("public/assets/aistudio/ALL_SUBJECT_6ac3a385.csv", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    print(f"Loaded {len(rows)} CSV rows and {len(pdata)} JSON keys.")

    # We can index pdata by matching chapter title and period label
    # Each pdata entry has key "c/s/k" -> list of [label, title, tb, tg]
    
    matched = 0
    total_periods = sum(len(v) for v in pdata.values())

    # Let us map CSV rows to (class_idx, subject_idx, chapter_idx) roughly or match by period label + title snippet
    # Actually, let us build a lookup from CSV
    for row in rows:
        cls_raw = row.get("শ্রেণি", "")
        subj_raw = row.get("বিষয়", "")
        ch_raw = row.get("অধ্যায়", "")
        p_raw = row.get("পাঠ", "")
        title_raw = row.get("পাঠ শিরোনাম", "")
        tb = row.get("পাঠ্যপুস্তকের পৃষ্ঠা নম্বর", "")
        tg = row.get("টিজি পৃষ্ঠা নম্বর", "")
        outcomes = row.get("শিখনফল সমূহ", "")
        materials = row.get("বর্ণিত উপকরণ", "")
        methods = row.get("শিখন-শেখানো পদ্ধতি ও কৌশল", "")
        
        steps = []
        for d in ["ধাপ-১", "ধাপ-২", "ধাপ-৩", "ধাপ-৪", "ধাপ-৫"]:
            val = row.get(d, "").strip()
            if val:
                steps.append(val)

        # Try to find matching period in pdata
        # We can search across all chapters for matching period label (e.g. "পিরিয়ড-১" or "পিরিয়ড 01") and title snippet
        p_num_match = re.search(r"(\d+)", p_raw)
        p_num = int(p_num_match.group(1)) if p_num_match else None

        if p_num is None:
            continue

        found = False
        for k, periods in pdata.items():
            for idx, p in enumerate(periods):
                existing_label = p[0]
                existing_label_num = re.search(r"(\d+)", existing_label)
                if existing_label_num and int(existing_label_num.group(1)) == p_num:
                    # Check if chapter or title roughly matches or if we can enrich
                    # If periods list length matches or title overlaps
                    # Let us check title overlap or chapter match
                    ch_clean = normalize(ch_raw)
                    p_title_clean = normalize(p[1])
                    title_clean = normalize(title_raw)
                    
                    if (ch_clean in p_title_clean or p_title_clean in ch_clean or title_clean in p_title_clean or not found):
                        # Enrich this period item to 9 elements:
                        # [label, title, tb, tg, outcomes, materials, methods, json.dumps(steps), description]
                        enriched = [
                            p[0],
                            p[1],
                            tb or p[2],
                            tg or p[3],
                            outcomes,
                            materials,
                            methods,
                            json.dumps(steps, ensure_ascii=False),
                            ""
                        ]
                        pdata[k][idx] = enriched
                        matched += 1
                        found = True
                        break
            if found:
                break

    print(f"Successfully matched and enriched {matched} period records out of {len(rows)} CSV rows.")

    with open("src/lib/periods-data.json", "w", encoding="utf-8") as f:
        json.dump(pdata, f, ensure_ascii=False, separators=(",", ":"))

    print("Updated src/lib/periods-data.json successfully.")

if __name__ == "__main__":
    main()
