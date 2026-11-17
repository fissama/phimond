#!/usr/bin/env python3
"""P19: kiểm phần catalog vật phẩm mà server không biết (server tự chặn luật nguồn/giá/binding lúc khởi động).

- Mọi item có mô tả tiếng Việt (`description` trong items.json hoặc ITEM_DESC ở client).
- Mọi item có tên tiếng Việt trong apps/client/public/i18n/vi.json.
- Icon: báo thiếu trong apps/client/public/ui/ui.json (cảnh báo, không chặn — client có fallback).

Dùng: python3 tools/p19/check_items.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]


def main() -> int:
    items = json.loads((ROOT / "data/items/items.json").read_text(encoding="utf-8"))
    vi = json.loads((ROOT / "apps/client/public/i18n/vi.json").read_text(encoding="utf-8")).get("items", {})
    content_ts = (ROOT / "apps/client/src/game/content.ts").read_text(encoding="utf-8")
    m = re.search(r"ITEM_DESC[^=]*=\s*\{(.*?)\n\};", content_ts, re.S)
    client_desc = set(re.findall(r"^\s*([a-z0-9_]+):", m.group(1), re.M)) if m else set()
    ui_path = ROOT / "apps/client/public/ui/ui.json"
    icons = set(json.loads(ui_path.read_text(encoding="utf-8")).keys()) if ui_path.exists() else set()
    errors, warns = [], []
    for iid, it in items.items():
        if not it.get("description") and iid not in client_desc:
            errors.append(f"{iid}: thiếu mô tả tiếng Việt")
        if iid not in vi:
            errors.append(f"{iid}: thiếu tên tiếng Việt trong i18n/vi.json")
        icon = it.get("icon", iid)
        if icons and icon not in icons:
            warns.append(f"{iid}: chưa có icon '{icon}' (client hiện ô trống)")
    for w in warns:
        print("CẢNH BÁO", w)
    for e in errors:
        print("LỖI", e)
    print(f"{len(items)} item, {len(errors)} lỗi, {len(warns)} cảnh báo")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
