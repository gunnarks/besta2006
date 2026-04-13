from __future__ import annotations

import json
import sys
from pathlib import Path
from openpyxl import load_workbook

BASE = Path(r"\\fs20.itnet.is\Taeknigolf\Besta Deild 2026")
DATA_DIR = Path(r"C:\Besta2026\data")

FILES = {
    "karlar": BASE / "Besta deild karla.xlsx",
    "konur": BASE / "Besta deild kvenna.xlsx",
}

TITLES = {
    "karlar": "Karlar",
    "konur": "Konur",
}


def format_date(value):
    if value is None:
        return ""
    if hasattr(value, "strftime"):
        return value.strftime("%d.%b").lower()
    return str(value).strip()


def row_key(row: dict) -> str:
    slots = row.get("slots", {})
    slot_a = str((slots.get("a") or {}).get("code", "")).strip()
    slot_b = str((slots.get("b") or {}).get("code", "")).strip()
    slot_c = str((slots.get("c") or {}).get("code", "")).strip()
    slot_d = str((slots.get("d") or {}).get("code", "")).strip()
    date = str(row.get("date", "")).strip()
    match = str(row.get("match", "")).strip()
    return "|".join([date, match, slot_a, slot_b, slot_c, slot_d])


def excel_rows(category: str) -> list[dict]:
    path = FILES[category]
    workbook = load_workbook(path, data_only=True)
    sheet = workbook[workbook.sheetnames[0]]
    output = []

    for row in sheet.iter_rows(min_row=2, values_only=True):
        if not any(cell is not None and str(cell).strip() for cell in row):
            continue

        date, match, slot_a, slot_b, slot_c, slot_d = (list(row) + [None] * 6)[:6]
        output.append(
            {
                "date": format_date(date),
                "match": str(match or "").strip(),
                "slots": {
                    "a": {"code": str(slot_a or "").strip(), "status": ""},
                    "b": {"code": str(slot_b or "").strip(), "status": ""},
                    "c": {"code": str(slot_c or "").strip(), "status": ""},
                    "d": {"code": str(slot_d or "").strip(), "status": ""},
                },
            }
        )

    return output


def sync_category(category: str) -> dict:
    if category not in FILES:
        raise ValueError("Invalid category")

    data_path = DATA_DIR / f"{category}.json"
    if data_path.exists():
        schedule = json.loads(data_path.read_text(encoding="utf-8"))
    else:
        schedule = {
            "title": TITLES[category],
            "headers": ["Dags.", "Leikur", "a", "b", "c", "d"],
            "rows": [],
        }

    existing_rows = list(schedule.get("rows", []))
    existing_keys = {row_key(row) for row in existing_rows}
    added_rows = []

    current_max_id = 0
    for row in existing_rows:
        try:
            current_max_id = max(current_max_id, int(row.get("id", 0) or 0))
        except Exception:
            continue

    for row in excel_rows(category):
        key = row_key(row)
        if key in existing_keys:
            continue
        current_max_id += 1
        new_row = {
            "id": str(current_max_id),
            "date": row["date"],
            "match": row["match"],
            "slots": row["slots"],
        }
        existing_rows.append(new_row)
        existing_keys.add(key)
        added_rows.append(new_row)

    schedule["title"] = schedule.get("title") or TITLES[category]
    schedule["headers"] = schedule.get("headers") or ["Dags.", "Leikur", "a", "b", "c", "d"]
    schedule["rows"] = existing_rows

    data_path.write_text(json.dumps(schedule, ensure_ascii=False, indent=2), encoding="utf-8")

    return {
        "ok": True,
        "category": category,
        "added": len(added_rows),
        "total": len(existing_rows),
        "added_ids": [row["id"] for row in added_rows],
    }


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python tools/sync_schedule_from_excel.py <karlar|konur>")

    category = sys.argv[1].strip().lower()
    result = sync_category(category)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
