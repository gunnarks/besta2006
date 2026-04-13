from __future__ import annotations

import json
from pathlib import Path
from openpyxl import load_workbook

BASE = Path(r"\\fs20.itnet.is\Taeknigolf\Besta Deild 2026")
OUT = Path(r"C:\Besta2026\data")

FILES = {
    "karlar": BASE / "Besta deild karla.xlsx",
    "konur": BASE / "Besta deild kvenna.xlsx",
}


def format_date(value):
    if value is None:
        return ""
    if hasattr(value, "strftime"):
        return value.strftime("%d.%b").lower()
    return str(value).strip()


def normalize_slot(value):
    return {"code": str(value or "").strip(), "status": ""}


def import_sheet(path: Path, title: str):
    workbook = load_workbook(path, data_only=True)
    sheet = workbook[workbook.sheetnames[0]]
    rows = []

    for index, row in enumerate(sheet.iter_rows(min_row=2, values_only=True), start=1):
        if not any(cell is not None and str(cell).strip() for cell in row):
            continue
        date, match, slot_a, slot_b, slot_c, slot_d = (list(row) + [None] * 6)[:6]
        rows.append(
            {
                "id": str(index),
                "date": format_date(date),
                "match": str(match or "").strip(),
                "slots": {
                    "a": normalize_slot(slot_a),
                    "b": normalize_slot(slot_b),
                    "c": normalize_slot(slot_c),
                    "d": normalize_slot(slot_d),
                },
            }
        )

    return {
        "title": title,
        "headers": ["Dags.", "Leikur", "a", "b", "c", "d"],
        "rows": rows,
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for key, path in FILES.items():
        data = import_sheet(path, "Karlar" if key == "karlar" else "Konur")
        (OUT / f"{key}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Imported {key}: {len(data['rows'])} rows")


if __name__ == "__main__":
    main()
