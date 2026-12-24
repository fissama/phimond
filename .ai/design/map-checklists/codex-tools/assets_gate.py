#!/usr/bin/env python3
"""Cổng hoàn thành của CODEX-ASSETS-2026-12-23.csv. Mã thoát 0 = xong hết, 1 = còn việc. Chỉ đọc, không sửa gì.

Chạy: python3 .ai/design/map-checklists/codex-tools/assets_gate.py
Dòng được tính là xong khi: DONE_CANDIDATE, hoặc BEST_EFFORT với attempts >= 3, và có ảnh + qa.json thật;
hoặc SKIP_OWNER cho đúng các mã owner đã bỏ."""
import csv
import hashlib
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
QUEUE = ROOT / ".ai/design/map-checklists/CODEX-ASSETS-2026-12-23.csv"
TOTAL = 137
SKIP = {"REDRAW-gd-trunk-seg-02"}


def problem(row, seen):
    st = row["status"]
    if st == "SKIP_OWNER":
        return None if row["task_id"] in SKIP else "SKIP_OWNER không được phép cho mã này"
    if st not in {"DONE_CANDIDATE", "BEST_EFFORT"}:
        return st or "trống"
    if st == "BEST_EFFORT" and int(row["attempts"] or 0) < 3:
        return "BEST_EFFORT nhưng chưa đủ 3 lần vẽ"
    for key in ("best_candidate", "qa"):
        if not row[key] or not (ROOT / row[key]).is_file():
            return f"thiếu file {key}"
    raw = (ROOT / row["best_candidate"]).read_bytes()
    try:
        with Image.open(ROOT / row["best_candidate"]) as im:
            im.load()
            size = im.size
    except Exception as e:  # ảnh hỏng
        return f"ảnh không mở được: {e}"
    if row["cat"] == "battle_bg" and size != (1920, 1080):
        return f"nền trận phải 1920x1080, đang {size}"
    if min(size) < 32:
        return f"ảnh quá nhỏ {size}"
    h = hashlib.sha256(raw).hexdigest()
    if h in seen:
        return f"trùng ảnh với {seen[h]}"
    seen[h] = row["task_id"]
    return None


def main():
    with QUEUE.open(encoding="utf-8-sig", newline="") as f:
        rows = sorted(csv.DictReader(f), key=lambda r: int(r["order"]))
    seen, left = {}, []
    for r in rows:
        p = problem(r, seen)
        if p:
            left.append((r, p))
    if len(rows) != TOTAL:
        print(f"SAI: CSV có {len(rows)} dòng, phải là {TOTAL}. Không được thêm hay xóa dòng.")
        return 1
    print(f"XONG {TOTAL - len(left)}/{TOTAL} · CÒN {len(left)}")
    for r, p in left[:5]:
        print(f"  order {r['order']} {r['task_id']} [{r['kit']}/{r['cat']}/{r['action']}]: {p}")
    if left:
        print("CHƯA ĐƯỢC DỪNG, CHƯA ĐƯỢC BÁO CÁO. Làm tiếp ngay order", left[0][0]["order"])
        return 1
    print("ASSETS_GATE_PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
