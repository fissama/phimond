#!/usr/bin/env python3
"""P20 — nguồn bản vẽ theo nhóm map (owner chốt 2026-12-23) và thời gian săn.

Luật: mỗi quái bị hạ quay MỘT lần theo tỉ lệ của map; trúng thì ra ngẫu nhiên đều một loài thường đúng sao của map,
không phụ thuộc loài hay tộc của quái. 5★ và thần thú không rơi (D23/D30).

Chạy:  python3 tools/p20/blueprint_sources.py            # in bảng
       python3 tools/p20/blueprint_sources.py --json F   # ghi bảng nguồn (thiết kế, CHƯA phải data/drops)
"""
import argparse, json, math, os

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SECS = 50            # giây mỗi trận, gồm đi tìm quái (như P15)
PACK = {2: .4, 3: .6}  # rules.encounter_weights
GROUPS = {  # nhóm: (sao, phần triệu mỗi quái, tên)
    "basic": (1, 15000, "Cơ bản Lv1–40"),
    "mid": (2, 6000, "Trung cấp Lv41–60"),
    "tower": (3, 2500, "U Linh Cổ Thành, Cây Thế Giới, Tháp Chim (tầng thường)"),
    "maze": (4, 500, "Mê Thành (tầng thường)"),
    "secret_floor": (4, 1000, "Mật tầng Tháp Chim, Mê Thành"),
    "secret_chamber": (4, 1500, "Mật Thất Cổ Thành, Mật Thất Thế Thụ"),
}


def load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def build():
    sp = load("data/pets/species.json")
    sp = sp.get("species", sp)
    w = load("data/world/levels.json")
    pool = {st: sorted(k for k, v in sp.items() if v["star"] == st and v["class"] == "normal") for st in (1, 2, 3, 4)}
    rows = [(f["map"], "basic" if f["band"][0] <= 40 else "mid", f["runtime"]) for f in w["fields"]]
    rows += [(t["map"], "maze" if t["map"].startswith("immortal_maze") else "tower", False) for t in w["towers"]]
    rows += [(t["map"], "secret_floor" if t["mode"] == "per_even_floor" else "secret_chamber", False) for t in w["secrets"]]
    return pool, rows


def hours(p):
    """(trung bình, 10% xui nhất) giờ để ra lần đầu với xác suất p mỗi quái."""
    hit = sum(w * (1 - (1 - p) ** n) for n, w in PACK.items())
    return SECS / 3600 / hit, SECS / 3600 * math.ceil(math.log(.1) / math.log(1 - hit))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json")
    a = ap.parse_args()
    pool, rows = build()
    print("| Nhóm | Số map | Bản vẽ | Mỗi quái | Một bản bất kỳ: TB / 10% xui nhất | Đúng một loài định trước: TB |\n|---|---|---|---|---|---|")
    for g, (st, ppm, name) in GROUPS.items():
        n = sum(r[1] == g for r in rows)
        m, x = hours(ppm / 1e6)
        one = hours(ppm / 1e6 / len(pool[st]))[0]
        print(f"| {name} | {n} | {st}★ ({len(pool[st])} loài) | {ppm/1e4:g}% | {m:.1f} / {x:.1f} giờ | {one:.0f} giờ |")
    if a.json:
        doc = {"note": "Thiết kế P20, sinh bằng tools/p20/blueprint_sources.py; chưa phải dữ liệu runtime",
               "groups": {g: {"star": v[0], "chance_ppm": v[1], "name": v[2]} for g, v in GROUPS.items()},
               "pools": {str(k): [f"bp_{s}" for s in v] for k, v in pool.items()},
               "maps": [{"map": m, "group": g, "runtime": rt} for m, g, rt in rows]}
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
            f.write("\n")


if __name__ == "__main__":
    main()
