#!/usr/bin/env python3
"""P15 S03 — sinh dải cấp toàn thế giới: data/world/levels.json.

Nguồn (đã duyệt ở P12):
- .ai/plan/phases/P12-world/stage4/P12-S4-map-registry.json — 51 field + map hỗn hợp, dải cấp theo vùng;
- .ai/plan/phases/P12-world/stage4/P12-S4-floor-templates.json — tầng tháp (mỗi tầng 1 cấp), quái gác, mật thất;
- .ai/plan/phases/P12-world/review/portal-edits/portal-graph.json — đồ thị cổng owner duyệt (thứ tự sâu dần);
- data/pets/species.json — loài, tộc, hệ, sao;
- data/maps/p01/*.json — hai map Emerald đang chạy (giữ nguyên bãi, file này phải khớp).

Luật P15 (owner chốt 2026-12-14):
- D02/D07: mỗi map một dải cấp cố định riêng; mỗi bãi một loài, một cấp; quái cùng bãi lệch tối đa 2 cấp (dùng 1);
- vùng có nhiều map cùng dải P12 được chia thành dải con 2 cấp, map càng sâu (theo cổng) càng cao;
- tầng tháp: tầng f = cấp first+f−1, mỗi tầng 3 bãi cùng cấp; quái gác ở tầng gác (9, 19, …) cấp tầng +2,
  4★ (tầng gác cuối mỗi map 5★); mật thất cấp 190–200 hoặc theo tầng chẵn;
- D05: quái tới Lv200.

Chạy:  python3 tools/p15/build_world_levels.py          (ghi file)
       python3 tools/p15/build_world_levels.py --check  (so file hiện có, lệch thì exit 1)
"""
from __future__ import annotations

import argparse
import collections
import glob
import hashlib
import json
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))
P12 = os.path.join(ROOT, ".ai/plan/phases/P12-world")
OUT = os.path.join(ROOT, "data/world/levels.json")

# Chủ đề quái theo vùng field: (tộc ưu tiên, hệ ưu tiên). Tầng tháp dùng tộc trong floor-templates.
THEMES = {
    "Bãi biển": (["beast", "insect", "bird", "dragon"], ["water", "wind"]),
    "Sa Mạc": (["beast", "insect", "dragon", "undead"], ["earth", "fire"]),
    "Mỏm Đá Gió": (["bird", "dragon", "beast"], ["wind", "earth"]),
    "Đảo Ác Mộng": (["demon", "spirit", "undead"], ["dark", "fire"]),
    "Lăng Mộ": (["undead", "spirit"], ["dark", "earth"]),
    "Giao Điểm": (["beast", "bird", "demon", "dragon", "insect", "plant", "spirit", "undead"], []),
    "Tinh Không": (["spirit", "bird", "plant"], ["light", "wind", "dark"]),
    "Di Tích Cổ": (["dragon", "beast", "undead"], ["earth", "fire"]),
}
RACE_VI = {"Linh Thể / Spirit": "spirit", "Ác Ma / Demon": "demon", "Sâu / Insect": "insect", "Thực Vật / Plant": "plant",
           "Chim / Bird": "bird", "Bất Tử / Undead": "undead"}
RUNTIME = {"emerald_forest_main_woods", "emerald_forest_deep_woods"}
SUB_BAND = 2  # độ rộng dải con khi chia vùng


def jload(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def wild_stars(level):
    """Sao quái thường theo cấp: đầu game 1★, giữa 1–2★, sau 2–3★."""
    if level <= 20:
        return [1]
    if level <= 40:
        return [1, 2]
    if level <= 60:
        return [2, 3]
    return [2, 3]


def depth_order():
    g = jload(os.path.join(P12, "review/portal-edits/portal-graph.json"))["graph"]
    pm = {p["id"]: p["map"] for p in g["ports"]}
    adj = collections.defaultdict(set)
    for l in g["links"]:
        a, b = pm.get(l["a"]), pm.get(l["b"])
        if a and b and a != b:
            adj[a].add(b)
            if not l["oneway"]:
                adj[b].add(a)
    d, q = {"summoning_hall_main_hall": 0}, collections.deque(["summoning_hall_main_hall"])
    while q:
        u = q.popleft()
        for v in sorted(adj[u]):
            if v not in d:
                d[v] = d[u] + 1
                q.append(v)
    return d


class Picker:
    """Chọn loài theo chủ đề, xoay vòng để các map trong vùng không trùng loài nếu đủ loài."""

    def __init__(self, species):
        self.sp = species
        self.used = collections.Counter()

    def pool(self, races, elems, stars):
        cands = [s for s in self.sp.values() if s["class"] == "normal" and s["star"] in stars and s["race"] in races]
        both = [s for s in cands if not elems or s["element"] in elems]
        return sorted(both or cands, key=lambda s: s["id"])

    def take(self, races, elems, stars, avoid):
        pool = [s for s in self.pool(races, elems, stars) if s["id"] not in avoid]
        if not pool:
            pool = self.pool(races, elems, stars)
        pool.sort(key=lambda s: (self.used[s["id"]], s["id"]))
        s = pool[0]
        self.used[s["id"]] += 1
        return s["id"]


def zones_for_band(lo, hi, k, pick):
    """Bãi phủ kín dải [lo, hi]: cấp lo, lo+2, … (mỗi bãi N…N+1), thêm bãi trùng cấp cho đủ k (khác loài)."""
    levels = list(range(lo, hi + 1, 2))
    extra = 0
    while len(levels) < k:
        levels.append(levels[extra % len(levels)])
        extra += 1
    levels.sort()
    out, chosen = [], set()
    for j, lv in enumerate(levels):
        spread = 1 if lv + 1 <= hi else 0
        sid = pick(lv, chosen)
        chosen.add(sid)
        out.append({"id": f"z{j + 1}", "species": sid, "level": lv, "spread": spread})
    return out


def parse_band(s):
    m = re.match(r"^(\d+)[–-](\d+)$", s or "")
    return (int(m.group(1)), int(m.group(2))) if m else None


def build():
    reg = jload(os.path.join(P12, "stage4/P12-S4-map-registry.json"))
    tpl = jload(os.path.join(P12, "stage4/P12-S4-floor-templates.json"))
    species = jload(os.path.join(ROOT, "data/pets/species.json"))
    depth = depth_order()
    picker = Picker(species)
    runtime, built = {}, set()
    for f in glob.glob(os.path.join(ROOT, "data/maps/p01/*.json")):
        m = jload(f)
        built.add(m["id"])  # map vùng khác đã dựng: bãi của nó lấy TỪ file này nên chỉ bật cờ, không đọc ngược
        if m["id"] in RUNTIME:
            runtime[m["id"]] = m
    floor_maps = {r["floor_map"] for r in tpl["regions"]} | {r["secret_map"] for r in tpl["regions"]}

    fields = []
    by_region = collections.defaultdict(list)
    order = {m["id"]: i for i, m in enumerate(reg)}
    for m in reg:
        if m["kind"] not in ("field", "mixed") or m["id"] in floor_maps:
            continue
        by_region[m["group"]].append(m)
    for group, maps in by_region.items():
        maps.sort(key=lambda m: (depth.get(m["id"], 99), order[m["id"]]))
        for m in maps:
            if m["id"] in runtime:
                rm = runtime[m["id"]]
                fields.append({"map": m["id"], "name": m["name_vi"], "region": group, "band": rm["level"], "runtime": True,
                               "zones": [{"id": z["id"], "species": z["species"][0], "level": z["level"], "spread": z["spread"]}
                                         for z in rm["spawn_zones"]]})
                continue
            lo, hi = parse_band(m["level"])
            # Chỉ chia dải con khi nhiều map trong vùng dùng chung một dải P12; map đã có dải riêng giữ nguyên.
            same = [x for x in maps if x["level"] == m["level"] and x["id"] not in runtime]
            if hi - lo + 1 > SUB_BAND and len(same) > 1:
                i = same.index(m)
                start = lo + round(i * (hi - lo + 1 - SUB_BAND) / (len(same) - 1))
                lo, hi = start, start + SUB_BAND - 1
            races, elems = THEMES[group]
            k = 3 if m["spawn_target"] >= 12 else 2
            zones = zones_for_band(lo, hi, k, lambda lv, avoid: picker.take(races, elems, wild_stars(lv), avoid))
            fields.append({"map": m["id"], "name": m["name_vi"], "region": group, "band": [lo, hi], "runtime": m["id"] in built,
                           "zones": zones})
    fields.sort(key=lambda f: (f["band"][0], f["band"][1], f["map"]))

    towers, secrets = [], []
    for r in tpl["regions"]:
        races = [RACE_VI[x] for x in r["races"]]
        floors = []
        for f in range(1, r["floors"] + 1):
            lv = r["level_first"] + f - 1
            avoid = set()
            zones = []
            for j in range(3):
                sid = picker.take(races, [], [2, 3], avoid)
                avoid.add(sid)
                zones.append({"id": f"f{f}z{j + 1}", "species": sid, "level": lv, "spread": 0})
            entry = {"floor": f, "level": lv, "zones": zones}
            if f in r["guard_floors"]:
                star = 5 if f == r["guard_floors"][-1] else 4
                gid = picker.take(races, [], [star], set())
                entry["guard"] = {"id": f"f{f}g", "species": gid, "star": star, "level": min(lv + 2, tpl["level_cap"]),
                                  "spread": 0, "role": "guard", "unlocks": [f + 1, min(f + 10, r["floors"])]}
            floors.append(entry)
        towers.append({"region": r["group"], "map": r["floor_map"], "floors": r["floors"], "level_first": r["level_first"],
                       "level_last": r["level_last"], "races": races, "guard_floors": r["guard_floors"], "floor_list": floors})
        # Mật thất: Lâu Đài Ma / Cây Thế Giới cấp 190–200 cố định; Tháp Chim / Mê Thành theo tầng chẵn đã vào.
        sec = {"region": r["group"], "map": r["secret_map"], "races": races, "role": "secret"}
        if "190" in r["secret"]["level"]:
            # Map ẩn sau tầng cuối: khó hơn mật tầng một nấc (owner 2026-12-25).
            sec["role"] = "hidden"
            avoid = set()
            sec["mode"] = "fixed"
            sec["band"] = [190, 200]
            sec["zones"] = []
            for j, lv in enumerate(range(190, 201, 2)):
                sid = picker.take(races, [], [3], avoid)
                avoid.add(sid)
                sec["zones"].append({"id": f"s{j + 1}", "species": sid, "level": lv, "spread": 1 if lv < 200 else 0,
                                     "role": "hidden"})
        else:
            sec["mode"] = "per_even_floor"
            sec["floors"] = []
            for f in range(2, r["floors"] + 1, 2):
                lv = r["level_first"] + f - 1
                sid = picker.take(races, [], [3], set())
                sec["floors"].append({"floor": f, "level": lv,
                                      "zones": [{"id": f"s{f}", "species": sid, "level": lv, "spread": 0, "role": "secret"}]})
        secrets.append(sec)

    src = {}
    for rel in ("stage4/P12-S4-map-registry.json", "stage4/P12-S4-floor-templates.json", "review/portal-edits/portal-graph.json"):
        with open(os.path.join(P12, rel), "rb") as f:
            src[rel] = hashlib.sha256(f.read()).hexdigest()[:16]
    return {
        "version": 1,
        "phase": "P15-S03",
        "note": "Dải cấp toàn thế giới (sinh bằng tools/p15/build_world_levels.py, đừng sửa tay). Map runtime=true phải khớp "
                "spawn_zones trong data/maps/p01; map còn lại là dữ liệu chờ dựng map (P01/art). Mỗi bãi một loài, một cấp, "
                "quái trong bãi cấp level…level+spread.",
        "source_sha256": src,
        "monster_level_cap": tpl["level_cap"],
        "fields": fields,
        "towers": towers,
        "secrets": secrets,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    text = json.dumps(build(), ensure_ascii=False, indent=1) + "\n"
    if a.check:
        cur = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
        if cur != text:
            print("data/world/levels.json lệch nguồn — chạy lại tools/p15/build_world_levels.py", file=sys.stderr)
            sys.exit(1)
        print("ok")
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w", encoding="utf-8").write(text)
    d = json.loads(text)
    print(f"{OUT}: {len(d['fields'])} field, {sum(t['floors'] for t in d['towers'])} tầng, {len(d['secrets'])} mật thất")


if __name__ == "__main__":
    main()
