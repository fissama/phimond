"""Bố cục vùng Lv25–60 (dựng 2026-12-24): Đảo Ác Mộng, Lăng Mộ, Giao Điểm, Hải Tặc Hào, Di Tích Cổ, Tinh Không; và cổng + tầng mẫu
của bốn tháp Lv61–200. build_maps.py gọi `region_maps2()`.

Mỗi map là một mục `field(...)`/`hub(...)`: chiều rộng, cổng theo cạnh (L/R/T/B), NPC, vật hàng sau (`back`), hàng trước (`front`), mảng
sàn lát (`slab`), hồ/khe (`pool`). Điểm đến của mỗi cổng tính từ cổng ngược chiều ở map đích nên hai chiều luôn khớp.
Ký tự → hình của từng vùng: `apps/client/src/render/regionThemes.ts`.
"""
from __future__ import annotations

import json
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORLD = json.loads((ROOT / "data/world/levels.json").read_text())
LEVELS = {f["map"]: f for f in WORLD["fields"]}
SQUARE = {"to": "city_square", "arrive": {"x": 22, "y": 9, "face": "down"}}
# Bề rộng (ô) của vật theo ký tự: thân chặn đúng phần nhìn thấy ở chân.
WIDE = {"E": 4, "D": 3, "z": 3, "H": 3, "A": 3, "C": 3, "O": 1, "M": 2, "k": 2, "s": 2, "w": 4, "F": 4}


def region_maps2(Grid, carve_path, scatter):
    maps: dict[str, dict] = {}

    def put(g, ch, x, y, w):
        for i in range(x - (w - 1) // 2, x + w // 2 + 1):
            g.set(i, y, "x")
        g.set(x, y, ch)

    def spot(gate, w):
        """Ô đứng khi bước ra từ một cổng."""
        side, pos = gate[1], gate[2]
        return {"L": {"x": 6, "y": 7, "face": "right"}, "R": {"x": w - 7, "y": 7, "face": "left"},
                "B": {"x": pos, "y": 7, "face": "up"}, "T": {"x": pos + 1, "y": 7, "face": "down"}}[side]

    def base(mid, name, theme, w, gates, npcs, back, front, slab=(), pool=(), path=None, grow=(), seed=0, rocks=4, blooms=7, mark=None, extra=()):
        g = Grid(w, 13, ".")
        g.rect(0, 0, w, 2, "#")
        g.rect(0, 11, w, 2, "#")
        g.rect(0, 2, 1, 11, "#")
        g.rect(w - 1, 2, 1, 11, "#")
        for r in slab:
            g.rect(*r, ":")
        if path is not None:
            carve_path(g, path)
        for x, y, pw, ph in pool:
            g.rect(x, y, pw, ph, "~")
        ps = []
        for gid, side, pos, to in gates:
            x, y = {"L": (2, 5), "R": (w - 4, 5), "B": (pos, 10), "T": (pos, 3)}[side]
            h = 1 if side == "B" else 2
            g.rect(x, y, 2, h, ",")
            for i in (x - 1, x + 2) if side == "B" else (x - 1, x, x + 1, x + 2):
                if 0 < i < w - 1 and g.get(i, y - 1) != "~":
                    g.set(i, y - 1, "x")
            ps.append({"id": gid, "rect": [x, y, 2, h], "to": to, "side": side, "pos": pos})
        for items, y in ((back, 3), (front, 10)):
            for it in items.split():
                ch, rest = it[0], it[1:]
                x, _, yy = rest.partition("@")
                put(g, ch, int(x), int(yy) if yy else y, WIDE.get(ch, 1))
        for ch, x, y in extra:
            put(g, ch, x, y, WIDE.get(ch, 1))
        r = random.Random(seed or mid)
        scatter(g, r, "f", blooms, (2, 3, w - 4, 7), spacing=1)
        if rocks:
            scatter(g, r, "r", rocks // 2 + 1, (7, 8, w - 14, 2), spacing=2)
            scatter(g, r, "r", rocks // 2, (7, 3, w - 14, 2), spacing=2)
        m = {"id": mid, "name": name, "theme": theme, "grid": g, "portals": ps, "gates": gates,
             "npcs": [{"id": i, "x": x, "y": y, "face": f} for i, x, y, f in npcs], "backdrop": BACK[theme]}
        maps[mid] = m
        return m

    def field(mid, theme, w, gates, npcs, back, front, home, entry="L", counts=None, safe=None, **kw):
        lv = LEVELS[mid]
        m = base(mid, lv["name"], theme, w, gates, npcs, back, front, **kw)
        zs, n = lv["zones"], len(lv["zones"])
        x0, x1 = safe or (4, w - 4)
        step = (x1 - x0) / n
        rects = [[round(x0 + i * step), 3, round(x0 + (i + 1) * step) - round(x0 + i * step), 8] for i in range(n)]
        if entry == "R":
            rects.reverse()
        counts = counts or [24 // n] * n
        m.update(kind="field", level=lv["band"], min_level=lv["band"][0], lane=[[(4, 7), (w - 5, 7)]],
                 spawn_default={"x": 6, "y": 6, "face": "right"} if entry == "L" else {"x": w - 7, "y": 6, "face": "left"}, respawn_to=home,
                 spawn_zones=[{"id": z["id"], "rect": r, "species": [z["species"]], "level": z["level"], "spread": z["spread"], "max_alive": c, "respawn_s": 10}
                              for z, r, c in zip(zs, rects, counts)])

    def hub(mid, name, theme, w, gates, npcs, back, front, min_level, spawn, **kw):
        m = base(mid, name, theme, w, gates, npcs, back, front, rocks=0, **{"blooms": 5, **kw})
        m.update(kind="safe_hub", level=None, min_level=min_level, spawn_default={"x": spawn[0], "y": spawn[1], "face": "down"}, respawn_to=mid, spawn_zones=[])

    BACK = {"nightmare": "nightmare-backdrop-mid", "tomb": "tomb-necropolis-wall-mid", "crossroads": "crossroads-backdrop-far-02", "ship": "sea-islands-far",
            "ancient": "ancient-backdrop-mid", "astral": "astral-backdrop-mid", "castle": "ghost_castle-backdrop-mid-01",
            "worldtree": "world_tree-backdrop-mid", "tower": "tower-backdrop-mid", "maze": "maze-backdrop-mid", "guild": "guild-backdrop-mid", "colosseum": "arena2-backdrop-mid", "dungeon": "dungeon-backdrop-mid", "maya": "maya-backdrop-mid",
            "pasture": "minigame-backdrop-mid"}

    # ------------------------------------------------------------ Đảo Ác Mộng (Lv25–30)
    N = "nightmare_island_"
    CAMP = N + "survivor_camp"
    field(N + "east_magic_island", "nightmare", 36, [("magic_to_camp", "L", 0, CAMP), ("magic_to_square", "R", 0, "city_square")],
          [("night_soren", 29, 4, "down")], "T7 E15 t21 T25 b11 L32", "b6 b13 t18 b24 b30", CAMP, "R", path=[(4, 6), (14, 6), (14, 7), (31, 7)], pool=[(19, 9, 5, 2)])
    field(CAMP, "nightmare", 36, [("camp_to_resentment", "L", 0, N + "resentment_path"), ("camp_to_magic", "R", 0, N + "east_magic_island"),
          ("camp_to_ruins", "T", 11, N + "ruins"), ("camp_to_disaster", "B", 11, N + "disaster_gate")],
          [("night_pavel", 14, 5, "down"), ("night_quinn", 18, 5, "down"), ("night_rhea", 8, 8, "right")], "H16 E7 L10 B20 T30 t25 L20@5", "X15@9 q16@8 X17@9 b20 b7 T28 b32",
          CAMP, "L", counts=[8, 7], safe=(20, 32), slab=[(8, 4, 12, 5)], path=[(4, 6), (31, 6)], rocks=3)
    maps[CAMP].update(spawn_default={"x": 15, "y": 7, "face": "down"})
    field(N + "disaster_gate", "nightmare", 34, [("disaster_to_camp", "T", 5, CAMP)], [], "E15 T10 z22 t28 T31", "b7 z13 b18 T25 t30", CAMP, "L",
          safe=(4, 32), path=[(5, 5), (5, 6), (28, 6)], pool=[(18, 2, 3, 3)], extra=())
    field(N + "ruins", "nightmare", 34, [("ruins_to_camp", "B", 5, CAMP)], [("night_talia", 8, 4, "down")], "z12 E19 z26 b5 t30", "z14 b10 t20 z25 b30", CAMP, "L",
          safe=(4, 32), slab=[(10, 4, 18, 5)], path=[(5, 7), (5, 10)])
    field(N + "resentment_path", "nightmare", 36, [("resent_to_despair", "L", 0, N + "despair_land"), ("resent_to_camp", "R", 0, CAMP)],
          [("night_ulric", 29, 4, "down")], "T6 T12 E19 b24 L26 T33", "B9 b14 t19 b25 b30", CAMP, "R", path=[(4, 6), (31, 6)], pool=[(9, 2, 2, 2), (15, 9, 3, 2), (22, 2, 1, 2)])
    field(N + "despair_land", "nightmare", 34, [("despair_to_resent", "R", 0, N + "resentment_path")], [("night_vesna", 27, 4, "down")],
          "t5 E12 T18 B23 t25", "t8 b13 T17 b22 t28", CAMP, "R", pool=[(2, 9, 5, 2), (20, 9, 1, 2)], path=[(12, 6), (29, 6)])

    # ------------------------------------------------------------ Lăng Mộ (Lv30–35)
    T = "tomb_region_"
    TC = T + "camp"
    field(T + "resentment_path", "tomb", 36, [("tresent_to_square", "L", 0, "city_square"), ("tresent_to_despair", "R", 0, T + "despair_path")],
          [("tomb_alder", 8, 4, "down")], "T6 L10 G14 A20 S24 G27 T31", "r7 G12 b17 G22 c27 b31", TC, "L", counts=[7, 8, 8], path=[(4, 6), (15, 6), (15, 7), (31, 7)])
    field(T + "despair_path", "tomb", 36, [("tdespair_to_resent", "L", 0, T + "resentment_path"), ("tdespair_to_camp", "R", 0, TC)],
          [], "T7 D13 T18 z24 b28 T32", "b6 D12 b18 b23 o27 b31", TC, "L", path=[(4, 6), (31, 6)], pool=[(9, 2, 2, 2)])
    hub(TC, "Trạm Canh Lăng", "tomb", 30, [("tcamp_to_despair", "L", 0, T + "despair_path"), ("tcamp_to_dead", "R", 0, T + "dead_ruins"), ("tcamp_to_cemetery", "B", 14, T + "soul_cemetery")],
        [("tomb_wren", 13, 5, "down"), ("tomb_xan", 20, 7, "left"), ("tomb_yara", 17, 5, "down"), ("tomb_zora", 8, 8, "right")],
        "L6 A15 P11 P19 H23 G8 L26", "X21@8 o22@8 q11@8 q18@8 b6 G9 X22@9 G24 b18", 30, (14, 7), slab=[(8, 4, 14, 5)], path=[(4, 6), (25, 6)])
    field(T + "dead_ruins", "tomb", 36, [("tdead_to_camp", "L", 0, TC), ("tdead_to_deep", "R", 0, T + "deep_ruins")], [], "P7 D11 t16 A21 t25 D30",
          "s9 P14 y19 P24 D29", TC, "L", slab=[(6, 4, 9, 4), (19, 4, 10, 5)], path=[(4, 6), (31, 6)])
    field(T + "deep_ruins", "tomb", 34, [("tdeep_to_dead", "L", 0, T + "dead_ruins")], [], "t6 t10 O15 t20 e24 d29", "k8 q13 C18 q23 k28", TC, "L",
          slab=[(4, 3, 28, 7)], rocks=2)
    field(T + "soul_cemetery", "tomb", 38, [("tsoul_to_camp", "T", 18, TC), ("tsoul_to_gods", "L", 0, T + "gods_tomb"), ("tsoul_to_c01", "R", 0, T + "unnamed_area_01"), ("tsoul_to_c02", "B", 18, T + "unnamed_area_02")],
          [("tomb_cora", 16, 5, "right"), ("tomb_dov", 22, 5, "left")], "S7 G10 S13 L16 L22 G25 S28 G31", "G6 G9 C13 G24 C28 G33", TC, "L", counts=[11, 11],
          path=[(4, 6), (33, 6)], slab=[(16, 4, 7, 7)])
    maps[T + "soul_cemetery"].update(spawn_default={"x": 19, "y": 7, "face": "down"})
    field(T + "gods_tomb", "tomb", 34, [("tgods_to_soul", "R", 0, T + "soul_cemetery")], [("tomb_bram", 27, 4, "down")], "t5 E12 t18 q21 j24", "e7 k13 q18 e23 k29", TC, "R",
          slab=[(4, 3, 20, 7)], path=[(24, 6), (29, 6)], rocks=2)
    field(T + "unnamed_area_01", "tomb", 34, [("tc01_to_soul", "L", 0, T + "soul_cemetery")], [], "T8 D13 T17 T21 D26 T30", "b7 D12 b17 T22 b28", TC, "L", blooms=12, rocks=6)
    field(T + "unnamed_area_02", "tomb", 34, [("tc02_to_soul", "T", 5, T + "soul_cemetery")], [], "b9 M12 b15 T19 b22 M26 b30", "b7 b10 M14 b18 b21 b25 M29", TC, "L",
          safe=(4, 32), blooms=5, rocks=6, pool=[(2, 9, 3, 2)])

    # ------------------------------------------------------------ Giao Điểm (Lv35–40)
    C = "crossroads_unnamed_area_0"
    hub(C + "1", "Cổng Địa Đạo Lam Dạ", "crossroads", 30, [("c1_to_square", "L", 0, "city_square"), ("c1_to_c2", "R", 0, C + "2"), ("c1_to_c5", "B", 14, C + "5")],
        [("cross_elric", 13, 5, "down"), ("cross_fara", 19, 5, "down")], "P7 E15 P22 t10 t24", "j7 X20@8 c9 b18 j23", 35, (14, 7), slab=[(8, 4, 14, 5)], path=[(4, 6), (25, 6)])
    field(C + "2", "crossroads", 36, [("c2_to_c1", "L", 0, C + "1"), ("c2_to_c3", "R", 0, C + "3")], [], "T8 E13 j17 P21 T25 j30", "j7 b13 j19 b25 j30", C + "1", "L",
          path=[(4, 6), (31, 6)], pool=[(9, 9, 3, 2), (27, 2, 2, 2)])
    field(C + "5", "crossroads", 34, [("c5_to_c1", "T", 5, C + "1")], [("cross_ines", 9, 5, "down")], "c10 u14 c18 T22 e26 c30", "u8 e13 c18 u24 e29", C + "1", "L", safe=(4, 32),
          pool=[(12, 2, 1, 2), (20, 9, 3, 2)])
    field(C + "3", "crossroads", 36, [("c3_to_c2", "L", 0, C + "2"), ("c3_to_c4", "R", 0, C + "4")], [("cross_gwen", 8, 5, "down")], "P6 T32 j14 b22", "b7 j28 b32", C + "1", "L",
          counts=[6, 8, 8], path=[(4, 6), (31, 6)], pool=[(10, 2, 3, 2), (16, 2, 5, 2), (24, 2, 6, 2), (10, 10, 16, 1)], rocks=2)
    field(C + "4", "crossroads", 36, [("c4_to_c3", "L", 0, C + "3"), ("c4_to_c6", "B", 17, C + "6")], [("cross_hale", 14, 5, "right")], "T7 P11 j17 P22 T27 u31", "j7 b11 T24 c29 b33", C + "1", "L",
          path=[(4, 6), (17, 6), (17, 10)], slab=[(13, 4, 10, 5)])
    field(C + "6", "crossroads", 34, [("c6_to_c4", "T", 5, C + "4")], [], "T10 D14 T19 P23 D27 T31", "D8 j13 b17 D22 j28", C + "1", "L", safe=(4, 32), pool=[(2, 9, 3, 2), (24, 9, 2, 2)])

    # ------------------------------------------------------------ Hải Tặc Hào
    SHIP = "middle_corridor_main_hall"
    hub(SHIP, "Hải Tặc Hào", "ship", 32, [], [("ship_captain", 12, 5, "down"), ("ship_pillar", 22, 8, "right"), ("ship_healer", 7, 5, "down"), ("ship_skill", 17, 5, "down"),
        ("ship_shop", 21, 5, "down"), ("ship_smith", 26, 5, "down"), ("ship_free", 8, 8, "right")],
        "H12 T6 n9 n15 T20 n24 T27 X29 X4", "D6 X10 D14 o18 X22 X23 D27 L3@8 L29@8", 40, (15, 7), blooms=0, extra=[("O", 24, 8)], path=None)
    maps[SHIP]["pillar"] = {"x": 24, "y": 8, "npc": "ship_pillar", "dest": [
        {"map": "astral_realm_spacetime_rift", "arrive": {"x": 12, "y": 7, "face": "right"}}, {"map": "ancient_ruins_unnamed_area_01", "arrive": {"x": 6, "y": 7, "face": "right"}},
        {"map": "ghost_castle_gate", "arrive": {"x": 21, "y": 7, "face": "left"}}, {"map": "world_tree_gate", "arrive": {"x": 6, "y": 7, "face": "right"}},
        {"map": "tower_region_main_tower", "arrive": {"x": 6, "y": 7, "face": "right"}}, {"map": "immortal_maze_main_maze", "arrive": {"x": 21, "y": 7, "face": "left"}},
        {"map": "city_square", "arrive": {"x": 22, "y": 9, "face": "down"}}, {"map": "city_farm", "arrive": {"x": 3, "y": 6, "face": "right"}}]}

    # ------------------------------------------------------------ Di Tích Cổ (Lv41–60)
    A = "ancient_ruins_unnamed_area_0"
    hub(A + "1", "Tiền Sảnh Ngọc Lục", "ancient", 30, [("a1_to_ship", "L", 0, SHIP), ("a1_to_a2", "T", 21, A + "2"), ("a1_to_a3", "R", 0, A + "3"), ("a1_to_a4", "B", 14, A + "4")],
        [("ancient_neth", 12, 5, "down"), ("ancient_olin", 17, 5, "down")], "P6 E9 P12@3 O15 P18", "L8 c10 S20 L22 c24", 41, (14, 7), slab=[(5, 4, 20, 6)])
    field(A + "2", "ancient", 36, [("a2_to_a1", "B", 5, A + "1")], [("ancient_perrin", 8, 5, "down")], "S7 S12 T16 S20 S24 T28 S32", "S10 v14 S18 v22 S26 v30", A + "1", "L", safe=(4, 34), slab=[(9, 4, 24, 6)], rocks=0)
    field(A + "3", "ancient", 36, [("a3_to_a1", "L", 0, A + "1")], [], "c7 q10 D15 q20 c24 D28 q32", "c8 q12 v17 c22 q27 c32", A + "1", "L", path=[(4, 6), (30, 6)], rocks=6)
    field(A + "4", "ancient", 38, [("a4_to_a1", "T", 5, A + "1"), ("a4_to_a5", "R", 0, A + "5")], [("ancient_rue", 9, 5, "down")], "P11 S14 P17 S20 P23 S26 P29 L32", "P8 v11 P14 S18 P22 v26 P30", A + "1", "L", counts=[7, 8, 8], slab=[(4, 5, 30, 4)], rocks=0)
    field(A + "5", "ancient", 36, [("a5_to_a4", "L", 0, A + "4"), ("a5_to_a6", "R", 0, A + "6")], [("ancient_sable", 8, 5, "down")], "T7 O13 A19 M25 P30", "v7 L12 c17 L22 S27 v31", A + "1", "L", counts=[7, 8, 8], path=[(4, 6), (31, 6)], pool=[(9, 2, 2, 2), (21, 2, 2, 2)])
    field(A + "6", "ancient", 34, [("a6_to_a5", "L", 0, A + "5")], [], "P6 S9 z14 P18 E24 P28", "L7 S12 c17 L22 S27 L31", A + "1", "L", slab=[(12, 3, 20, 7)], pool=[(20, 2, 2, 2)], rocks=0)

    # ------------------------------------------------------------ Tinh Không (Lv41–60)
    S = "astral_realm_unnamed_area_0"
    hub("astral_realm_spacetime_rift", "Thời Không Liệt Khích", "astral", 26, [("rift_to_ship", "L", 0, SHIP), ("rift_to_s1", "R", 0, S + "1")], [], "q6 V13 q19 t9", "q7 t13 q18", 41, (12, 7),
        slab=[(4, 5, 18, 4)], pool=[(8, 2, 3, 2), (15, 2, 3, 2), (9, 10, 3, 1), (15, 10, 2, 1)])
    hub(S + "1", "Tử Vân Lâm", "astral", 30, [("s1_to_rift", "L", 0, "astral_realm_spacetime_rift"), ("s1_to_s2", "T", 21, S + "2"), ("s1_to_s4", "R", 0, S + "4"), ("s1_to_s5", "B", 20, S + "5")],
        [("astral_joss", 13, 5, "down"), ("astral_kira", 17, 5, "down")], "T6 E10 T18 t15", "w9 b14 t16 T25 b6", 41, (15, 7), path=[(4, 6), (25, 6)])
    field(S + "2", "astral", 36, [("s2_to_s1", "B", 29, S + "1"), ("s2_to_s3", "L", 0, S + "3")], [("astral_lars", 27, 5, "down")], "T7 w12 T17 b21 T24 T32", "b7 T12 b17 t21 b25", S + "1", "R", safe=(4, 34), path=[(4, 6), (29, 6), (29, 10)])
    field(S + "3", "astral", 36, [("s3_to_s2", "R", 0, S + "2")], [], "T6 T19 b28 T31", "T7 b12 t17 b23 T28", S + "1", "R", pool=[(8, 2, 9, 2), (21, 2, 5, 2), (8, 10, 3, 1)], path=[(6, 7), (31, 7)])
    field(S + "4", "astral", 36, [("s4_to_s1", "L", 0, S + "1")], [], "T7 E14 T20 E26 T32", "b8 M13 b18 M23 T29", S + "1", "L", path=[(4, 6), (26, 6)])
    field(S + "5", "astral", 36, [("s5_to_s1", "T", 5, S + "1"), ("s5_to_s6", "R", 0, S + "6")], [("astral_mara", 9, 5, "down")], "T11 T15 w20 T25 T29", "T8 b13 T18 b23 b28", S + "1", "L", safe=(4, 32), counts=[7, 8, 8], path=[(5, 6), (31, 6)])
    field(S + "6", "astral", 34, [("s6_to_s5", "L", 0, S + "5")], [], "q7 t11 q17 V23 t27 q31", "q8 t14 q20 t25 q30", S + "1", "L", slab=[(18, 4, 12, 5)], pool=[(12, 2, 3, 2), (19, 2, 2, 2), (10, 9, 2, 2), (28, 9, 1, 2)])

    towers(maps, base, hub)
    closed(hub)

    # ------------------------------------------------------------ nối cổng hai chiều
    hits: dict[str, set] = {}
    for m in maps.values():
        for p in m["portals"]:
            to = p["to"]
            if to in maps:
                back = [g for g in maps[to]["gates"] if g[3] == m["id"]]
                p["arrive"] = spot(back[0], maps[to]["grid"].w) if back else {"x": 21, "y": 7, "face": "left"} if to == SHIP else {**maps[to]["spawn_default"]}
                assert p["arrive"], f"{m['id']}/{p['id']}: {to} không có cổng ngược"
                hits.setdefault(to, set()).add((p["arrive"]["x"], p["arrive"]["y"]))
            elif to.endswith("_f01"):
                p["arrive"] = floor_spot(to[:-4], "down")
            else:
                p.update(SQUARE)
            del p["side"], p["pos"]
    out = []
    for m in maps.values():
        del m["gates"]
        if m["kind"] == "field":
            m["arrivals"] = sorted(hits.get(m["id"], set()) | {(m["spawn_default"]["x"], 7)})
        out.append(lambda m=m: m)
    return out


# Tháp: hướng đi lên, bảng vật dụng hàng sau/hàng trước. Tầng do server sinh từ tầng mẫu + data/world/levels.json (content/towers.go).
TOWERS = {
    "ghost_castle_deep_woods": {"theme": "castle", "gate": "ghost_castle_gate", "up": "L", "back": "WPnTkMWPq", "front": "bLqrL", "wall": "F"},
    "world_tree_deep_woods": {"theme": "worldtree", "gate": "world_tree_gate", "up": "R", "back": "TPtDbTAPb", "front": "bctzb", "wall": "D"},
    "tower_region_deep_woods": {"theme": "tower", "gate": "tower_region_main_tower", "up": "R", "back": "TDnbTzLTb", "front": "bDbnb", "wall": "D"},
    "immortal_maze_floor": {"theme": "maze", "gate": "immortal_maze_main_maze", "up": "L", "back": "TPDFkTPLz", "front": "btbDb", "wall": "D"},
}
SECRETS = {
    "ghost_castle_ancient_city_secret_chamber": ("ghost_castle_deep_woods", "Mật Thất Cổ Thành"), "world_tree_secret_chamber": ("world_tree_deep_woods", "Mật Thất Thế Thụ"),
    "tower_region_secret_floor": ("tower_region_deep_woods", "Điểu Tháp Mật Tầng"), "immortal_maze_secret_floor": ("immortal_maze_floor", "Bất Tử Mật Tầng"),
}
WIDE["W"] = 3
WIDE["Z"] = 2


def pick_row(r, pool, x0, x1, gap):
    """Xếp vật dụng theo hàng: chọn ngẫu nhiên có seed, chừa khoảng thở giữa các vật."""
    out, x, last = [], x0 + r.randrange(3), ""
    while x < x1:
        ch = r.choice([c for c in pool if c != last])
        out.append(f"{ch}{x + (WIDE.get(ch, 1) - 1) // 2}")
        x += WIDE.get(ch, 1) + gap + r.randrange(3)
        last = ch
    return " ".join(out)


def towers(maps, base, hub):
    """Cổng vùng của bốn tháp (map thường). Cổng lên tầng 1 và Bia Hồi Quy trỏ tới tầng do server sinh."""
    ship = "middle_corridor_main_hall"
    rows = [
        ("ghost_castle_gate", "Cổng U Lâu", "ghost_castle_deep_woods", 61, [("ghost_tove", 12, 5, "down"), ("ghost_una", 17, 5, "down")], "T6 F9 E15@4 F20", "b6 q10 b18 L23", dict(slab=[(4, 5, 22, 4)])),
        ("world_tree_gate", "Thế Thụ Môn", "world_tree_deep_woods", 61, [("tree_vik", 12, 5, "down"), ("tree_willa", 17, 5, "down")], "T6 P10 E15 P20", "b6 c10 z19 b24", dict(path=[(4, 6), (25, 6)], pool=[(12, 2, 1, 2)])),
        ("tower_region_main_tower", "Điểu Tháp", "tower_region_deep_woods", 121, [("tower_yves", 12, 5, "down"), ("tower_zane", 18, 5, "down")], "T6 n10 E15 n20", "b6 L10 D19 b24", dict(path=[(4, 6), (25, 6)])),
        ("immortal_maze_main_maze", "Trường Sinh Mê Thành", "immortal_maze_floor", 161, [("maze_bex", 11, 5, "down"), ("maze_cleo", 19, 5, "down")], "T6 P9 E15 P21", "t6 L10 D19 t24", dict(slab=[(4, 5, 22, 4)])),
    ]
    for mid, name, tower, lv, npcs, back, front, kw in rows:
        up = TOWERS[tower]["up"]
        down = "R" if up == "L" else "L"
        gates = [(f"{mid}_to_ship", down, 0, ship), (f"{mid}_to_f01", up, 0, f"{tower}_f01")]
        hub(mid, name, TOWERS[tower]["theme"], 30, gates, npcs, back, front, lv, (14, 7), extra=[("S", 24, 4)], **kw)
        n = {t["map"]: t["floors"] for t in WORLD["towers"]}[tower]
        maps[mid]["pillar"] = {"x": 24, "y": 4, "npc": "", "dest": [{"map": f"{tower}_f{f:02d}", "arrive": floor_spot(tower, "down")} for f in range(10, n + 1, 10)]}


def closed(hub):
    """Map đã dựng cảnh nhưng CHƯA MỞ: không cổng công khai nào dẫn vào, chờ luật chơi của phase tương ứng (bang hội, đấu trường, bí cảnh,
    Lang Dương). Các map trong cùng nhóm đã nối cổng với nhau; lối ra về Quảng Trường."""
    sq = "city_square"
    f = "guild_fortress"
    lay = dict(slab=[(4, 5, 26, 4)])
    hub(f, "Thành Lũy Bang Hội", "guild", 34, [("gf_to_warehouse", "L", 0, "guild_warehouse"), ("gf_to_barracks", "R", 0, "guild_barracks"), ("gf_to_treasury", "T", 24, "guild_treasury"), ("gf_to_shop", "B", 9, "guild_shop"),
        ("gf_to_stable", "B", 23, "guild_pet_stable"), ("gf_to_square", "T", 7, sq)], [], "E15 n11 n19 P29", "b6 X13 o15 b18 X20 b28", 1, (15, 7), **lay)
    room = lambda mid, name, side, back, front: hub(mid, name, "guild", 28, [(f"{mid}_out", side, 13 if side in "TB" else 0, f)], [], back, front, 1, (14, 7), slab=[(4, 5, 20, 4)])
    room("guild_treasury", "Ngân Khố Bang", "B", "P5 C9 E14 C18 P22", "C7 n10 n17 C20")
    room("guild_warehouse", "Kho Vật Tư Bang", "R", "k6 E12 k17 X20", "X6 o8 u11 X14 X16 o20")
    room("guild_barracks", "Doanh Trại Bang", "L", "w8 E13 n17 B20 B23", "w7 q11 B15 B18 w22")
    room("guild_shop", "Quầy Hàng Bang", "T", "k6 X9 E18 q22", "q7 o10 X12 u15 q19")
    room("guild_pet_stable", "Chuồng Linh Thú", "T", "H7 E18 H23", "F7 o11 F14 F20")
    hub("guild_battlefield_main_field", "Chiến Địa Kết Minh", "guild", 40, [("gb_out", "L", 0, f)], [], "P8 n12 z16 E20 z25 n29 P33", "n7 X13 F18 F23 X28 n33", 1, (20, 7), path=[(4, 6), (35, 6)])
    hub("chaos_arena_main_field", "Đấu Trường Hỗn Mang", "colosseum", 32, [("ca_out", "L", 0, sq)], [], "G7 S11 E16 S21 V25", "L6 w10 A16 w22 L26", 1, (16, 7), slab=[(9, 4, 14, 6)])
    hub("team_arena_main_field", "Đấu Trường Tổ Đội", "colosseum", 32, [("ta_out", "L", 0, sq)], [], "n6 V10 E16 G22 j26", "n6 q12 A16 q20 j26", 1, (16, 7), slab=[(6, 4, 8, 6), (18, 4, 8, 6)])
    hub("maya_floor_01", "Cổ Điện Tế Lễ · Tầng I", "maya", 34, [("my_out", "L", 0, sq)], [], "P7 T10 O14 E19 P23 D27", "t8 P13 s19 t24 T29", 1, (17, 7), slab=[(8, 4, 18, 6)], pool=[(11, 2, 1, 2)])
    hub("dungeon_floor_01", "Địa Lao · Tầng I", "dungeon", 34, [("dg_out", "L", 0, sq)], [], "M7 d11 E15 d19 M23 A27", "s8 b13 b20 s26", 1, (17, 7), slab=[(6, 5, 22, 4)])
    W = "wolf_sheep_"
    hub(W + "waiting_hall", "Sảnh Đối Quyết Lang Dương", "pasture", 32, [("ws_to_sheep", "L", 0, W + "sheep_house"), ("ws_to_wolf", "R", 0, W + "wolf_house"), ("ws_out", "T", 15, sq)], [], "P7 T10 c20 P24", "h7 F13 F18 h24", 1, (16, 7), path=[(4, 6), (27, 6)])
    hub(W + "sheep_house", "Dương Xá", "pasture", 30, [("sh_to_hall", "R", 0, W + "waiting_hall"), ("sh_to_pen", "L", 0, W + "sheep_pen")], [], "h6 E14 T19 c22", "G7 F12 F17 h22", 1, (15, 7), path=[(4, 6), (25, 6)])
    hub(W + "sheep_pen", "Dương Lan", "pasture", 32, [("sp_to_house", "R", 0, W + "sheep_house"), ("sp_to_mid", "L", 0, W + "middle_field")], [], "F7 h11 F15 c19 F23", "F6 G11 h15 F19 F24", 1, (16, 7), path=[(4, 6), (27, 6)])
    hub(W + "middle_field", "Bãi Tranh Đoạt", "pasture", 40, [("mf_to_sheep", "R", 0, W + "sheep_pen"), ("mf_to_wolf", "L", 0, W + "wolf_pen")], [], "P8 z12 h17 P20 h23 z27 P32", "r7 h12 G17 G22 h27 r32", 1, (20, 7), path=[(4, 6), (35, 6)], blooms=12)
    hub(W + "wolf_pen", "Lang Huyệt", "pasture", 32, [("wp_to_mid", "R", 0, W + "middle_field"), ("wp_to_house", "L", 0, W + "wolf_house")], [], "z8 r12 z16 r20 z24", "r7 r11 h15 r20 r25", 1, (16, 7), path=[(4, 6), (27, 6)])
    hub(W + "wolf_house", "Lang Sào", "pasture", 30, [("wh_to_hall", "L", 0, W + "waiting_hall"), ("wh_to_pen", "R", 0, W + "wolf_pen")], [], "r6 E14 c20 r23", "h7 G12 F17 r22", 1, (15, 7), path=[(4, 6), (25, 6)])


FLOOR_W = 34


def floor_spot(tower, door):
    """Ô đứng khi vào một tầng: `down` = vừa lên từ tầng dưới (đứng ở cửa xuống), `up` = vừa xuống từ tầng trên."""
    side = TOWERS[tower]["up"] if door == "up" else "R" if TOWERS[tower]["up"] == "L" else "L"
    return {"x": 6, "y": 7, "face": "right"} if side == "L" else {"x": FLOOR_W - 7, "y": 7, "face": "left"}


def tower_templates(Grid, carve_path, scatter):
    """Tầng mẫu → data/maps/towers. a1/a2 tầng lẻ, b1/b2 tầng chẵn, s tầng có Bia Hồi Quy (10, 20…), g tầng có quái gác (9, 19…);
    `secret` = mật thất. Cổng `to` là "@down", "@up", "@secret", "@gate"; loài/cấp để trống cho server điền."""
    out = []
    rec = {}

    def grid(w, seed, spec, gates, slab, pool, extra, rows=True, blooms=6, rocks=4):
        g = Grid(w, 13, ".")
        g.rect(0, 0, w, 2, "#")
        g.rect(0, 11, w, 2, "#")
        g.rect(0, 2, 1, 11, "#")
        g.rect(w - 1, 2, 1, 11, "#")
        r = random.Random(seed)
        for s in slab:
            g.rect(*s, ":")
        if not slab:
            carve_path(g, [(4, 6), (w - 5, 6)])
        for p in pool:
            g.rect(*p, "~")
        ps = []
        for gid, side, pos, to in gates:
            x, y = {"L": (2, 5), "R": (w - 4, 5), "B": (pos, 10), "T": (pos, 3)}[side]
            h = 1 if side == "B" else 2
            g.rect(x, y, 2, h, ",")
            for i in (x - 1, x + 2) if side == "B" else (x - 1, x, x + 1, x + 2):
                if 0 < i < w - 1:
                    g.set(i, y - 1, "x")
            ps.append({"id": gid, "rect": [x, y, 2, h], "to": to})

        def place(ch, x, y):
            ww = WIDE.get(ch, 1)
            cells = range(x - (ww - 1) // 2, x + ww // 2 + 1)
            if all(g.get(i, y) in ".:," and 0 < i < w - 1 for i in cells) and not any(px - 2 <= i <= px + 3 and abs(y - py) <= 2 for px, py in ((p["rect"][0], p["rect"][1]) for p in ps) for i in cells):
                for i in cells:
                    g.set(i, y, "x")
                g.set(x, y, ch)

        for ch, x, y in extra:
            place(ch, x, y)
        for it in pick_row(r, spec["back"], 7, w - 7, 1).split():
            place(it[0], int(it[1:]), 3)
        for it in pick_row(r, spec["front"], 5, w - 5, 3).split():
            place(it[0], int(it[1:]), 10)
        scatter(g, r, "f", blooms, (2, 3, w - 4, 7), spacing=1)
        scatter(g, r, "r", rocks, (7, 8, w - 14, 2), spacing=2)
        return g, ps

    for tower, spec in TOWERS.items():
        up = spec["up"]
        down = "R" if up == "L" else "L"
        has_secret = tower in ("tower_region_deep_woods", "immortal_maze_floor")
        w = FLOOR_W
        rects = [[4, 3, 9, 8], [13, 3, 8, 8], [21, 3, 9, 8]]
        if down == "R":
            rects.reverse()
        for v in ("a1", "a2", "b1", "b2", "s", "g"):
            gates = [("floor_down", down, 0, "@down"), ("floor_up", up, 0, "@up")]
            if has_secret and v in ("b1", "b2", "s"):
                gates.append(("floor_secret", "B", 16, "@secret"))
            slab = {"a1": [], "a2": [(9, 3, 16, 7)], "b1": [(4, 5, 26, 3)], "b2": [], "s": [(4, 3, 26, 7)], "g": [(10, 3, 14, 7)]}[v]
            pool = {"a1": [(15, 2, 3, 2)], "b2": [(9, 2, 2, 2), (22, 2, 3, 2)]}.get(v, [])
            sx = 9 if down == "L" else w - 10
            extra = [("S", sx, 4)] if v == "s" else []
            g, ps = grid(w, f"{tower}:{v}", spec, gates, slab, pool, extra)
            zs = [{"id": f"z{i + 1}", "rect": r, "species": [""], "level": 0, "spread": 0, "max_alive": n, "respawn_s": 10} for i, (r, n) in enumerate(zip(rects, (6, 6, 6)))]
            m = {"id": f"{tower}_{v}", "name": "", "kind": "field", "theme": spec["theme"], "level": None, "grid": g, "lane": [[(4, 7), (w - 5, 7)]],
                 "spawn_default": {**floor_spot(tower, "down"), "y": 6}, "respawn_to": spec["gate"], "portals": ps, "npcs": [], "spawn_zones": zs, "backdrop": None,
                 "arrivals": [(6, 7), (w - 7, 7)] + ([(17, 7)] if has_secret else [])}
            if v == "s":
                m["pillar"] = {"x": sx, "y": 4, "npc": "", "dest": [{"map": spec["gate"], "arrive": {"x": 14, "y": 7, "face": "down"}}]}
            if v == "a1" and tower in ("tower_region_deep_woods", "immortal_maze_floor"):  # chỉ tầng 1 có NPC (content/towers.go)
                m["npcs"] = [{"id": {"tower_region_deep_woods": "tower_aria", "immortal_maze_floor": "maze_dune"}[tower], "x": 9 if down == "L" else w - 10, "y": 5, "face": "down"}]
            if v == "g":  # quái gác đứng cạnh cửa lên, ngoài lối đi
                gx = 25 if up == "R" else 6
                m["spawn_zones"] = [{"id": "guard", "rect": [gx, 9, 3, 1], "species": [""], "level": 0, "spread": 0, "max_alive": 1, "respawn_s": 30, "role": "guard"}] + [{**z, "max_alive": 5} for z in zs]
                for x in range(gx - 1, gx + 5):
                    for y in (8, 9, 10):
                        g.set(x, y, ":")
            out.append(m)
    for mid, (tower, name) in SECRETS.items():
        spec = TOWERS[tower]
        fixed = next(s for s in WORLD["secrets"] if s["map"] == mid)["mode"] == "fixed"
        w = 44 if fixed else 28
        g, ps = grid(w, mid, spec, [("secret_out", "B", w // 2 - 1, "@gate")], [(4, 3, w - 8, 7)], [], [("Z", w // 2, 3)] if tower in ("tower_region_deep_woods", "immortal_maze_floor") else [])
        n = 6 if fixed else 1
        step = (w - 6) / n
        zs = [{"id": f"s{i + 1}", "rect": [round(3 + i * step), 3, round(3 + (i + 1) * step) - round(3 + i * step), 8], "species": [""], "level": 0, "spread": 0, "max_alive": 4 if fixed else 14, "respawn_s": 10,
               "role": "secret"} for i in range(n)]
        c = w // 2 - 1
        out.append({"id": mid, "name": name, "kind": "field", "theme": spec["theme"], "level": None, "grid": g, "lane": [[(4, 7), (w - 5, 7)]], "spawn_default": {"x": c, "y": 7, "face": "up"},
                    "respawn_to": spec["gate"], "portals": ps, "npcs": [], "spawn_zones": zs, "backdrop": None, "arrivals": [(c, 7)]})
    return out
