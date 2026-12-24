"""Bố cục 17 map vùng Bãi biển (Lv10–15), Sa Mạc (Lv15–20) và Mỏm Đá Gió (Lv20–25) — build_maps.py gọi `region_maps()`.

Cổng theo P12 `review/portal-edits/portal-graph.json` (hướng trái/phải/dưới/trên giữ như bản gốc); bãi quái lấy thẳng từ
`data/world/levels.json` (nguồn chuẩn của cấp quái) để hai bên không lệch. Ký tự riêng của vùng: xem `REGION_PROPS` ở
`apps/client/src/render/regions.ts`; `~` nước (Mỏm Đá Gió: khe vực / biển mây), `x` ô chặn không vẽ gì (phần thân của vật rộng), `=` cầu gỗ (đi được).
"""
from __future__ import annotations

import json
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEVELS = {f["map"]: f for f in json.loads((ROOT / "data/world/levels.json").read_text())["fields"]}


def region_maps(Grid, carve_path, scatter):
    def put(g, ch, x, y, w=1):
        """Vật rộng `w` ô, neo giữa-đáy ở (x, y): các ô hai bên thành ô chặn không vẽ."""
        for i in range(x - (w - 1) // 2, x + w // 2 + 1):
            g.set(i, y, "x")
        g.set(x, y, ch)

    def strip(w, h, top, bottom=2):
        g = Grid(w, h, ".")
        g.rect(0, 0, w, 2, top)
        g.rect(0, h - bottom, w, bottom, "#")
        g.rect(0, 2, 1, h - 2, "#")
        g.rect(w - 1, 2, 1, h - 2, "#")
        return g

    def gate(g, pid, x, y, to, ax, ay, face):
        """Cổng vòm: vùng chạm 2×2 ngay trước vòm (2×1 nếu sát mép dưới), hàng sau vòm bị chặn (trừ cổng mép dưới)."""
        hgt = 1 if y >= g.h - 3 else 2
        g.rect(x, y, 2, hgt, ",")
        # Cổng sát mép dưới: người chơi tới từ phía sau vòm nên chỉ chặn hai chân vòm, lòng vòm đi thẳng qua được.
        for i in (x - 1, x, x + 1, x + 2) if hgt == 2 else (x - 1, x + 2):
            if 0 < i < g.w - 1 and g.get(i, y - 1) != "~":
                g.set(i, y - 1, "x")
        return {"id": pid, "rect": [x, y, 2, hgt], "to": to, "arrive": {"x": ax, "y": ay, "face": face}}

    def zones(mid, rects, counts):
        zs = LEVELS[mid]["zones"]
        assert len(zs) == len(rects) == len(counts), mid
        return [{"id": z["id"], "rect": r, "species": [z["species"]], "level": z["level"], "spread": z["spread"],
                 "max_alive": n, "respawn_s": 10} for z, r, n in zip(zs, rects, counts)]

    def field(mid, name, theme, g, spawn, respawn, portals, npcs, rects, counts, lane_y=7, arrivals=None):
        """min_level = cấp thấp nhất của map (khóa theo cấp người chơi, owner 2026-12-23); 24 điểm quái chung cho mọi người (22 ở Bộ Lạc Hồ Lô: hết chỗ), hiện lại 10 giây sau khi bị chạm."""
        lane = [[(4, lane_y), (g.w - 5, lane_y)]]
        return {"id": mid, "name": name, "kind": "field", "theme": theme, "level": LEVELS[mid]["band"],
                "min_level": LEVELS[mid]["band"][0], "lane": lane, "grid": g,
                "spawn_default": spawn, "respawn_to": respawn, "portals": portals, "npcs": npcs,
                "spawn_zones": zones(mid, rects, counts), "backdrop": BACK[theme], **({"arrivals": arrivals} if arrivals else {})}

    def hub(mid, name, theme, g, spawn, portals, npcs, min_level):
        return {"id": mid, "name": name, "kind": "safe_hub", "theme": theme, "level": None, "min_level": min_level, "grid": g,
                "spawn_default": spawn, "respawn_to": mid, "portals": portals, "npcs": npcs, "spawn_zones": [],
                "backdrop": BACK[theme]}

    BACK = {"beach": "sea-islands-far", "desert": "desert-dunes-mid", "windrock": "windrock-peaks-mid"}
    BEACH, DESERT = "treasure_beach_fishermen_beach", "desert_shicheng_ruins"
    CAMP = "windrock_mountain_camp"
    at = lambda x, y, f: {"x": x, "y": y, "face": f}
    npc = lambda i, x, y, f="down": {"id": i, "x": x, "y": y, "face": f}

    def shells(g, seed, n=9, grass=8):
        r = random.Random(seed)
        scatter(g, r, "f", n, (2, 3, g.w - 4, g.h - 6), spacing=1)
        scatter(g, r, "g", grass, (2, 3, g.w - 4, g.h - 6), spacing=1)

    def dunes(g, seed, n=6, rocks=5):
        """Xương/bụi cỏ lăn (đi xuyên) và đá nhỏ (chặn), chừa hàng giữa 5–7 làm lối đi thông suốt."""
        r = random.Random(seed)
        scatter(g, r, "f", n, (2, 3, g.w - 4, g.h - 6), spacing=1)
        scatter(g, r, "r", rocks // 2 + 1, (6, 8, g.w - 12, 2), spacing=2)
        scatter(g, r, "r", rocks // 2, (6, 3, g.w - 12, 2), spacing=2)

    # ------------------------------------------------------------ Bãi biển
    def east_beach():
        g = strip(36, 13, "~")
        g.rect(8, 2, 14, 1, "~")
        g.rect(11, 3, 7, 1, "~")
        p = [gate(g, "east_to_fishermen", 2, 5, BEACH, 21, 7, "left"),
             gate(g, "east_to_square", 32, 5, "city_square", 22, 9, "down")]
        put(g, "L", 28, 2, 2)
        put(g, "D", 25, 2, 3)
        put(g, "k", 6, 2, 3)
        put(g, "T", 9, 3)
        put(g, "T", 21, 3)
        put(g, "r", 34, 3)
        put(g, "t", 15, 10, 2)
        put(g, "T", 7, 10)
        put(g, "b", 23, 10)
        put(g, "b", 30, 10)
        shells(g, 3101)
        return field("treasure_beach_east_beach", "Bờ Đông Ngọc Bích", "beach", g, at(29, 6, "left"), BEACH, p,
                     [npc("east_camp", 27, 4), npc("east_free", 26, 9, "up")],
                     [[21, 3, 10, 8], [13, 3, 8, 8], [4, 3, 9, 8]], [7, 8, 9])

    def fishermen():
        g = strip(28, 13, "~")
        g.rect(9, 2, 10, 1, "~")
        g.rect(13, 1, 2, 3, "=")
        p = [gate(g, "fish_to_west", 2, 5, "treasure_beach_west_beach", 28, 7, "left"),
             gate(g, "fish_to_east", 24, 5, "treasure_beach_east_beach", 6, 7, "right"),
             gate(g, "fish_to_deep", 13, 10, "treasure_beach_deep_sea", 6, 7, "right")]
        put(g, "H", 7, 3, 4)
        put(g, "H", 20, 3, 4)
        put(g, "n", 10, 3, 2)
        g.set(17, 1, "j")
        g.set(10, 1, "k")
        put(g, "X", 17, 4)
        put(g, "X", 18, 4)
        put(g, "T", 4, 9)
        put(g, "T", 23, 9)
        put(g, "t", 8, 10, 2)
        put(g, "n", 19, 9, 3)
        put(g, "b", 21, 10)
        shells(g, 3102, 7, 5)
        return hub(BEACH, "Bến Ngư Châu", "beach", g, at(13, 6, "down"), p,
                   [npc("beach_guide", 11, 5), npc("fish_shop", 18, 5), npc("fish_skill", 7, 5), npc("fish_free", 13, 1)], 10)

    def west_beach():
        g = strip(34, 13, "~")
        g.rect(2, 2, 7, 1, "~")
        g.rect(22, 2, 9, 1, "~")
        p = [gate(g, "west_to_prosperity", 2, 5, "treasure_beach_prosperity_island", 6, 7, "right"),
             gate(g, "west_to_fishermen", 30, 5, BEACH, 6, 7, "right")]
        put(g, "k", 16, 2, 4)
        put(g, "D", 11, 2, 3)
        put(g, "E", 7, 3, 3)
        put(g, "T", 13, 3)
        put(g, "T", 20, 3)
        put(g, "T", 21, 9)
        put(g, "r", 6, 9)
        put(g, "t", 12, 10, 2)
        put(g, "T", 28, 10)
        put(g, "b", 17, 10)
        shells(g, 3103, 10, 9)
        return field("treasure_beach_west_beach", "Bờ Tây Hoàng Sa", "beach", g, at(26, 6, "left"), BEACH, p,
                     [npc("west_healer", 25, 4), npc("west_free", 27, 9, "up")],
                     [[17, 3, 13, 8], [4, 3, 13, 8]], [10, 14])

    def deep_sea():
        g = strip(34, 13, "~")
        g.rect(0, 2, 34, 1, "~")
        g.rect(9, 3, 9, 1, "~")
        g.rect(24, 3, 8, 1, "~")
        g.rect(19, 8, 3, 2, "~")  # vũng triều giữa bãi
        p = [gate(g, "deep_to_fishermen", 2, 5, BEACH, 13, 7, "up")]
        put(g, "D", 21, 3, 3)
        put(g, "i", 19, 3)
        put(g, "c", 9, 4)
        put(g, "E", 13, 4, 3)
        put(g, "e", 23, 9)
        put(g, "u", 17, 9)
        put(g, "c", 31, 5)
        put(g, "u", 30, 9)
        put(g, "e", 12, 10)
        put(g, "r", 25, 4)
        put(g, "i", 7, 10)
        put(g, "r", 32, 8)
        shells(g, 3104, 12, 5)
        return field("treasure_beach_deep_sea", "Vực Hải Lam", "beach", g, at(6, 6, "right"), BEACH, p,
                     [npc("deep_diver", 8, 7)],
                     [[5, 3, 13, 8], [18, 3, 14, 8]], [12, 12])

    def prosperity():
        g = strip(34, 13, "~")
        g.rect(4, 2, 12, 1, "~")
        g.rect(29, 2, 5, 11, "~")  # mũi đảo: biển ôm cạnh phải
        g.rect(28, 9, 2, 4, "~")
        g.rect(30, 2, 1, 2, "~")
        p = [gate(g, "island_to_west", 2, 5, "treasure_beach_west_beach", 6, 7, "right")]
        put(g, "Q", 25, 4, 2)
        put(g, "D", 23, 2, 3)
        put(g, "T", 27, 3)
        put(g, "T", 21, 3)
        put(g, "T", 18, 3)
        put(g, "T", 26, 9)
        put(g, "r", 28, 7)
        put(g, "t", 14, 10, 2)
        put(g, "T", 8, 10)
        put(g, "b", 19, 10)
        shells(g, 3105, 9, 9)
        return field("treasure_beach_prosperity_island", "Đảo Phú Quý", "beach", g, at(6, 6, "right"), BEACH, p,
                     [npc("isl_captain", 8, 4)],
                     [[4, 3, 12, 8], [16, 3, 11, 8]], [11, 13])

    # ------------------------------------------------------------ Sa Mạc
    def entrance():
        g = strip(36, 13, "#")
        carve_path(g, [(4, 6), (14, 6), (14, 7), (31, 7)])
        p = [gate(g, "entrance_to_ruins", 2, 5, DESERT, 21, 7, "left"),
             gate(g, "entrance_to_square", 32, 5, "city_square", 22, 9, "down")]
        put(g, "E", 27, 3, 5)
        put(g, "T", 9, 3)
        put(g, "D", 14, 3, 3)
        put(g, "t", 20, 3, 2)
        put(g, "n", 30, 4, 2)
        put(g, "V", 6, 10, 3)
        put(g, "B", 18, 10, 3)
        put(g, "b", 24, 10)
        put(g, "b", 28, 10)
        dunes(g, 3201)
        return field("desert_entrance", "Cửa Ngõ Hoàng Mạc", "desert", g, at(29, 6, "left"), DESERT, p,
                     [npc("desert_edda", 24, 5)],
                     [[21, 3, 10, 8], [13, 3, 8, 8], [4, 3, 9, 8]], [8, 8, 8])

    def ruins():
        g = strip(28, 13, "#")
        g.rect(8, 4, 12, 5, ":")
        carve_path(g, [(4, 6), (23, 6)], ":")
        carve_path(g, [(13, 6), (13, 9)], ":")
        p = [gate(g, "ruins_to_hulu", 2, 5, "desert_hulu_tribe", 29, 7, "left"),
             gate(g, "ruins_to_entrance", 24, 5, "desert_entrance", 6, 7, "right"),
             gate(g, "ruins_to_sealed", 13, 10, "desert_sealed_land", 6, 7, "right")]
        put(g, "E", 14, 3, 5)
        put(g, "z", 8, 3, 4)
        put(g, "A", 20, 3, 3)
        put(g, "C", 5, 3)
        put(g, "C", 23, 3)
        put(g, "W", 18, 8, 2)
        put(g, "h", 5, 9, 3)
        put(g, "q", 7, 9)
        put(g, "X", 8, 10)
        put(g, "k", 21, 9)
        put(g, "k", 22, 9)
        put(g, "o", 21, 10)
        put(g, "Y", 24, 9)
        put(g, "y", 17, 10, 2)
        put(g, "b", 10, 10)
        return hub(DESERT, "Sa Thạch Cổ Thành", "desert", g, at(13, 6, "down"), p,
                   [npc("desert_aven", 11, 5), npc("desert_brisa", 20, 8, "left"), npc("desert_calder", 17, 4),
                    npc("desert_dalia", 8, 8, "right")], 15)

    def sealed():
        g = strip(34, 13, "#")
        carve_path(g, [(4, 6), (24, 6)])
        g.rect(22, 4, 8, 5, ":")
        p = [gate(g, "sealed_to_ruins", 2, 5, DESERT, 13, 7, "up")]
        put(g, "E", 26, 4, 4)
        put(g, "S", 22, 4)
        put(g, "S", 30, 4)
        put(g, "C", 32, 7)
        put(g, "D", 9, 3, 3)
        put(g, "z", 15, 3, 4)
        put(g, "y", 20, 10, 2)
        put(g, "V", 13, 10, 3)
        put(g, "S", 6, 9)
        put(g, "C", 31, 10)
        put(g, "b", 25, 10)
        dunes(g, 3203, 5, 4)
        return field("desert_sealed_land", "Phong Ấn Cổ Địa", "desert", g, at(6, 6, "right"), DESERT, p, [],
                     [[4, 3, 10, 8], [14, 3, 8, 8], [22, 4, 9, 7]], [8, 8, 8])

    def hulu():
        g = strip(36, 13, "#")
        carve_path(g, [(4, 6), (31, 6)])
        carve_path(g, [(24, 4), (24, 6)])
        p = [gate(g, "hulu_to_barren", 2, 5, "desert_barren_sands", 28, 7, "left"),
             gate(g, "hulu_to_ruins", 32, 5, DESERT, 6, 7, "right"),
             gate(g, "hulu_to_disaster", 24, 3, "desert_disaster_sands", 26, 7, "left")]
        put(g, "E", 14, 3, 5)
        put(g, "H", 19, 3, 4)
        put(g, "h", 29, 3, 3)
        put(g, "n", 9, 3, 2)
        put(g, "Y", 6, 3)
        put(g, "q", 17, 4)
        put(g, "W", 27, 9, 2)
        put(g, "Y", 30, 9)
        put(g, "X", 25, 10)
        put(g, "k", 22, 10)
        put(g, "b", 7, 10)
        put(g, "o", 11, 10)
        put(g, "n", 18, 10, 2)
        dunes(g, 3204, 4, 3)
        return field("desert_hulu_tribe", "Bộ Lạc Hồ Lô", "desert", g, at(29, 6, "left"), DESERT, p,
                     [npc("desert_fenwick", 28, 8, "left")],
                     [[16, 3, 12, 8], [4, 3, 12, 8]], [9, 13])

    def barren():
        g = strip(34, 13, "#")
        p = [gate(g, "barren_to_hulu", 30, 5, "desert_hulu_tribe", 6, 7, "right")]
        put(g, "E", 7, 4, 4)
        put(g, "P", 13, 3, 2)
        put(g, "u", 18, 3, 4)
        put(g, "T", 23, 3)
        put(g, "B", 11, 10, 3)
        put(g, "M", 17, 10, 2)
        put(g, "u", 25, 10, 4)
        put(g, "P", 4, 9, 2)
        put(g, "b", 21, 10)
        dunes(g, 3205, 9, 6)
        return field("desert_barren_sands", "Hoang Sa Vô Tận", "desert", g, at(28, 6, "left"), DESERT, p,
                     [npc("desert_galen", 26, 4)],
                     [[20, 3, 10, 8], [12, 3, 8, 8], [3, 3, 9, 8]], [8, 8, 8])

    def disaster():
        g = strip(34, 13, "#")
        p = [gate(g, "disaster_to_hulu", 28, 5, "desert_hulu_tribe", 25, 7, "down")]
        put(g, "E", 9, 4, 5)
        put(g, "V", 15, 3, 3)
        put(g, "M", 20, 3, 2)
        put(g, "D", 24, 3, 3)
        g.rect(14, 7, 5, 3, "x")
        g.set(16, 9, "G")
        put(g, "V", 4, 9, 3)
        put(g, "P", 31, 8, 2)
        put(g, "B", 23, 10, 3)
        put(g, "M", 10, 10, 2)
        dunes(g, 3206, 7, 6)
        return field("desert_disaster_sands", "Tai Ương Sa Mạc", "desert", g, at(26, 6, "left"), DESERT, p, [],
                     [[16, 3, 12, 8], [3, 3, 12, 8]], [12, 12], lane_y=6)

    # ------------------------------------------------------------ Mỏm Đá Gió
    def crags(g, seed, n=8, rocks=5):
        """Khóm đá + cỏ khô (đi xuyên) và tảng đá phủ tuyết (chặn), chừa hàng giữa làm lối đi."""
        r = random.Random(seed)
        scatter(g, r, "f", n, (2, 3, g.w - 4, g.h - 6), spacing=1)
        scatter(g, r, "r", rocks // 2 + 1, (6, 8, g.w - 12, 2), spacing=2)
        scatter(g, r, "r", rocks // 2, (6, 3, g.w - 12, 2), spacing=2)

    def camp():
        g = strip(28, 13, "#")
        g.rect(7, 4, 14, 5, ":")
        carve_path(g, [(4, 6), (23, 6)])
        carve_path(g, [(9, 4), (9, 6)])
        p = [gate(g, "camp_to_bridge", 2, 5, "windrock_mountain_stone_bridge", 29, 7, "left"),
             gate(g, "camp_to_canyon", 24, 5, "windrock_mountain_howling_canyon", 6, 7, "right"),
             gate(g, "camp_to_range", 9, 3, "windrock_mountain_mountain_range", 29, 7, "left")]
        put(g, "E", 14, 3, 4)
        put(g, "H", 20, 3, 4)
        put(g, "n", 6, 3)
        put(g, "t", 17, 3)
        put(g, "W", 23, 3)
        put(g, "q", 9, 9)
        put(g, "k", 18, 9)
        put(g, "k", 19, 9)
        put(g, "X", 20, 9)
        put(g, "o", 21, 9)
        put(g, "y", 22, 10, 3)
        put(g, "y", 12, 10, 3)
        g.set(13, 8, "c")
        put(g, "L", 11, 4)
        put(g, "L", 21, 5)
        put(g, "s", 25, 9, 2)
        put(g, "B", 10, 10)
        put(g, "b", 4, 3)
        put(g, "b", 25, 3)
        put(g, "b", 16, 10)
        return hub(CAMP, "Trại Phong Thạch", "windrock", g, at(14, 6, "down"), p,
                   [npc("wind_hesper", 12, 5), npc("wind_iris", 19, 8), npc("wind_jorin", 18, 4), npc("wind_kestra", 7, 8, "right")], 20)

    def bridge():
        g = strip(36, 13, "#")
        carve_path(g, [(4, 6), (31, 6)])
        g.rect(16, 2, 4, 9, "~")
        g.rect(15, 5, 6, 3, "=")
        p = [gate(g, "bridge_to_square", 2, 5, "city_square", 22, 9, "down"),
             gate(g, "bridge_to_camp", 32, 5, CAMP, 6, 7, "right")]
        put(g, "E", 13, 4, 3)
        put(g, "M", 22, 4, 3)
        put(g, "n", 6, 3)
        put(g, "T", 9, 3)
        put(g, "D", 27, 3, 5)
        put(g, "T", 31, 3)
        put(g, "P", 24, 3)
        put(g, "b", 11, 10)
        put(g, "P", 5, 10)
        put(g, "b", 28, 10)
        put(g, "b", 23, 10)
        crags(g, 3301, 9, 3)
        return field("windrock_mountain_stone_bridge", "Cầu Thiên Thạch", "windrock", g, at(6, 6, "right"), CAMP, p,
                     [npc("wind_loren", 7, 4)],
                     [[4, 3, 11, 8], [21, 3, 5, 8], [26, 3, 6, 8]], [11, 5, 5], lane_y=6, arrivals=[(6, 7), (29, 7)])

    def canyon():
        g = strip(34, 13, "#")
        carve_path(g, [(4, 6), (27, 6)])
        p = [gate(g, "canyon_to_camp", 2, 5, CAMP, 21, 7, "left")]
        put(g, "E", 29, 5, 3)
        put(g, "T", 8, 3)
        put(g, "D", 13, 3, 5)
        put(g, "T", 19, 3)
        put(g, "T", 25, 3)
        put(g, "b", 23, 10)
        put(g, "b", 10, 10)
        put(g, "b", 30, 10)
        put(g, "t", 6, 3)
        put(g, "P", 16, 10)
        crags(g, 3302, 9, 5)
        return field("windrock_mountain_howling_canyon", "Hẻm Gió Gào", "windrock", g, at(6, 6, "right"), CAMP, p, [],
                     [[4, 3, 9, 8], [13, 3, 9, 8], [22, 3, 10, 8]], [8, 8, 8])

    def mrange():
        g = strip(36, 13, "#")
        carve_path(g, [(4, 6), (31, 6)])
        p = [gate(g, "range_to_path", 2, 5, "windrock_mountain_mountain_path", 29, 7, "left"),
             gate(g, "range_to_camp", 32, 5, CAMP, 10, 7, "down")]
        put(g, "E", 18, 3, 5)
        put(g, "D", 10, 3, 5)
        put(g, "T", 14, 3)
        put(g, "T", 24, 3)
        put(g, "P", 30, 3)
        put(g, "b", 6, 10)
        put(g, "S", 33, 3)
        put(g, "b", 21, 10)
        put(g, "b", 12, 10)
        crags(g, 3303, 9, 6)
        return field("windrock_mountain_mountain_range", "Dãy Phong Lĩnh", "windrock", g, at(29, 6, "left"), CAMP, p,
                     [npc("wind_mirel", 27, 4)],
                     [[21, 3, 10, 8], [13, 3, 8, 8], [4, 3, 9, 8]], [8, 8, 8])

    def mpath():
        g = strip(36, 13, "#")
        carve_path(g, [(4, 6), (12, 6), (12, 7), (24, 7), (24, 6), (31, 6)])
        p = [gate(g, "path_to_summit", 2, 5, "windrock_mountain_summit", 27, 7, "left"),
             gate(g, "path_to_range", 32, 5, "windrock_mountain_mountain_range", 6, 7, "right")]
        put(g, "E", 12, 3, 5)
        put(g, "A", 20, 3, 4)
        put(g, "T", 7, 3)
        put(g, "T", 27, 3)
        put(g, "n", 30, 4)
        put(g, "u", 24, 10, 5)
        put(g, "P", 16, 10)
        put(g, "b", 8, 10)
        put(g, "b", 29, 10)
        put(g, "t", 17, 3)
        crags(g, 3304, 9, 5)
        return field("windrock_mountain_mountain_path", "Sơn Đạo Phong Vân", "windrock", g, at(29, 6, "left"), CAMP, p,
                     [npc("wind_nolan", 27, 4 + 1)],
                     [[21, 3, 10, 8], [13, 3, 8, 8], [4, 3, 9, 8]], [8, 8, 8])

    def summit():
        g = strip(34, 13, "#")
        g.rect(0, 0, 5, 13, "~")  # mép tây: vách đổ xuống biển mây
        g.rect(5, 2, 2, 2, "~")
        g.rect(5, 9, 1, 4, "~")
        carve_path(g, [(12, 6), (29, 6)])
        p = [gate(g, "summit_to_path", 30, 5, "windrock_mountain_mountain_path", 6, 7, "right")]
        put(g, "E", 11, 4, 3)
        put(g, "t", 8, 5)
        put(g, "T", 18, 3)
        put(g, "D", 24, 3, 5)
        put(g, "T", 7, 3)
        put(g, "S", 21, 3)
        put(g, "b", 29, 10)
        put(g, "P", 19, 10)
        put(g, "b", 25, 10)
        put(g, "b", 13, 10)
        crags(g, 3305, 8, 6)
        return field("windrock_mountain_summit", "Đỉnh Thiên Phong", "windrock", g, at(27, 6, "left"), CAMP, p,
                     [npc("wind_orla", 13, 5)],
                     [[19, 3, 11, 8], [7, 3, 12, 8]], [11, 9], lane_y=6, arrivals=[(27, 7)])

    return [east_beach, fishermen, west_beach, deep_sea, prosperity, entrance, ruins, sealed, hulu, barren, disaster,
            camp, bridge, canyon, mrange, mpath, summit]
