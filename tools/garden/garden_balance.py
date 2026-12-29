#!/usr/bin/env python3
"""Sinh dữ liệu cân bằng Căn Mạch Linh Viên (data/garden/*.json) từ roster 60 Linh Thảo.

Chạy:  python3 tools/garden/garden_balance.py          # ghi data/garden + in bảng kiểm
       python3 tools/garden/garden_balance.py --check  # chỉ so sánh, lỗi nếu file lệch (dùng trong tools/check.sh)

Mọi con số cân bằng nằm ở khối THAM SỐ bên dưới; không sửa tay JSON sinh ra.
"""
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ROSTER = ROOT / ".ai/design/gpt-redo/15b-garden-crops-roster-v2.md"
OUT = ROOT / "data/garden"

# ---------------------------------------------------------------- THAM SỐ
GROW_S_FIRST = 120          # cây Lv1 chín sau 2 phút
GROW_S_LAST = 36_000        # cây Lv100 chín sau 10 giờ
PROFIT_FIRST = 1            # lãi mỗi lần thu (vàng) của cây đầu
PROFIT_STEP = 1.055         # lãi mỗi lần thu tăng 5,5% mỗi cây mới
EXP_FIRST = 6               # EXP vườn mỗi lần thu của cây đầu
EXP_STEP = 1.065
SEED_SHARE = 0.4            # giá hạt ~40% doanh thu trung bình một lần thu
YIELD_MIN, YIELD_SPREAD = 2, 1  # sản lượng 2–3 nông sản (cây sau thêm 1 mỗi 20 cây)
LEVEL_EXP_BASE = 2         # EXP cần lên cấp L: round(BASE * L^POW)
LEVEL_EXP_POW = 2.1
MAX_LEVEL = 100
MOIST_SHARE = 0.4           # một lần tưới giữ ẩm 40% thời gian chín (tối thiểu MOIST_MIN_S)
MOIST_MIN_S = 60
MOIST_MAX_S = 4 * 3600
# Cây chín từ 1 giờ trở lên: một lần tưới (lúc gieo) giữ ẩm tới khi chín, để người vắng nhà không bị phạt.
MOIST_FULL_FROM_S = 3600
FIRST_PLANT_GROW_S = 45     # lần gieo đầu của tài khoản chín sau 45 giây (D1, móc nhử 2 phút đầu)
# "Chăm cả vườn" (thu + bắt sâu + tưới + gieo lại mọi tầng bằng một chạm) mở từ cấp vườn này.
TEND_UNLOCK_LEVEL = 5
TEND_ENABLED = False  # G14: chăm tay; chăm tự động sẽ do pet trợ thủ làm (trả Tinh Thạch theo giờ)
# Cây đầu game chín chậm hơn (G24, 2026-11-27): giá bán Lv1–15 đều tròn 1 vàng nên không cắt 2/3 giá được; thay vào đó
# thời gian chín của Lv1 nhân EARLY_GROW_MUL rồi giảm dần về 1× ở cây mở tại cấp EARLY_GROW_UNTIL+1 (vàng + EXP mỗi giờ
# của cây Lv1 còn 2/3). Đường cong thời gian vẫn tăng đều theo cấp.
EARLY_GROW_MUL = 1.5
EARLY_GROW_UNTIL = 15
SLOTS_PER_TIER = 10
# Tầng: (farm level cần, vàng mở). Tầng 1 mở sẵn; tầng 10 có cổng phong ấn.
TIERS = [(1, 0), (8, 300), (16, 1_200), (25, 3_000), (35, 6_000), (45, 10_000), (55, 16_000), (65, 24_000),
         (75, 34_000), (85, 48_000)]
# Chậu hạng cao tăng tỉ lệ biến dị (G25): chance_pm × (100 + bonus)/100 cho cả 3 mức.
POT_MUTATION_BONUS_PCT = {1: 0, 2: 0, 3: 25, 4: 50, 5: 100}
# Chậu: hạng → (rút ngắn %, farm level cần, vàng nâng từ hạng trước, 2 skin)
POTS = [
    (1, 0, 1, 0, ["pot-g1-tho-dao", "pot-g1b-thung-tre"]),
    (2, 8, 10, 400, ["pot-g2a-gao-dua", "pot-g2b-truc-dong"]),
    (3, 15, 25, 2_000, ["pot-g3a-can-moc", "pot-g3b-sanh-nau"]),
    (4, 22, 45, 8_000, ["pot-g4a-lam-su", "pot-g4b-linh-thach"]),
    (5, 30, 70, 25_000, ["pot-g5a-dong-co", "pot-g5b-tinh-mach"]),
]
POT_NAMES = {
    "pot-g1-tho-dao": "Thổ Đào", "pot-g1b-thung-tre": "Thúng Tre", "pot-g2a-gao-dua": "Gáo Dừa",
    "pot-g2b-truc-dong": "Trúc Đồng", "pot-g3a-can-moc": "Căn Mộc", "pot-g3b-sanh-nau": "Sành Nâu",
    "pot-g4a-lam-su": "Lam Sứ", "pot-g4b-linh-thach": "Linh Thạch", "pot-g5a-dong-co": "Đồng Cổ",
    "pot-g5b-tinh-mach": "Tinh Mạch",
}
FAMILIES = {"H": "Thảo", "F": "Hoa", "D": "Quả", "R": "Củ", "N": "Nấm", "T": "Tinh thể"}
STARTER_SEEDS = {"cr-bac-ha": 5}  # quà lần đầu xuống vườn
STACK_MAX = 9999
# Lối vào: giếng có sẵn ở Điền Trang Lục Dã (ô W trong tools/p01/build_maps.py).
ENTRANCE = {"map": "city_farm", "x": 21, "y": 5}
# Ra khỏi vườn luôn về Quảng Trường, ô xuất hiện mặc định.
EXIT_MAP = "city_square"
# Biến dị: quyết định lúc gieo (‰), nhân sản lượng khi thu.
MUTATIONS = [(1, "Linh Quang", 60, 2), (2, "Huyền Quang", 18, 3), (3, "Thần Quang", 4, 5)]
# Sâu bọ: xác suất xuất hiện mỗi lần gieo (‰), lúc cây đạt [min, max]% thời gian chín. Sâu KHÔNG làm cây ngừng lớn;
# thu hoạch khi sâu còn bám thì mất PEST_YIELD_CUT_PCT% sản lượng (tối thiểu 1) và không nhận vật phẩm sâu.
PEST_CHANCE_PM = 220
PEST_AT_PCT = (30, 75)
PEST_EXP_PCT = 50           # bắt sâu cho 50% EXP của cây
PEST_YIELD_CUT_PCT = 30

# Bảng đơn hàng hằng ngày (đã chốt 2026-11-06: thưởng chủ yếu EXP vườn, ít vàng). Làm mới lúc 0 giờ giờ Việt Nam.
# Đơn thứ k: ORDER_ITEMS[k] loại cây khác nhau lấy trong ORDER_RECENT cây mở gần nhất; mỗi loại cần sản lượng
# của ORDER_HARVESTS[k] lần thu (theo sản lượng trung bình). Thưởng: EXP = ORDER_EXP_PCT[k]% EXP của số lần thu đó
# (cộng thêm EXP đã nhận khi thu), vàng = ORDER_GOLD_PCT% giá bán số hàng giao (giao đơn lấy ít vàng hơn bán).
ORDERS_PER_DAY = 3
ORDER_DAY_OFFSET_MIN = 7 * 60
ORDER_RECENT = 6
ORDER_ITEMS = [1, 2, 3]
ORDER_HARVESTS = [2, 3, 4]
ORDER_EXP_PCT = [100, 130, 160]
ORDER_GOLD_PCT = 60
# Thưởng thêm (G26): đơn k tặng ORDER_SEED_QTY[k] hạt của cây mở mới nhất (hạt đắt, tiết kiệm vàng) và ORDER_CRYSTALS[k]
# Tinh Thạch. Chỉ đơn khó nhất có: 3 hạt + 1 Tinh Thạch mỗi ngày. Giá Tinh Thạch chưa chốt (P15), giữ nhỏ.
ORDER_SEED_QTY = [0, 0, 3]
ORDER_CRYSTALS = [0, 0, 1]
# Triều Mạch (D2): mỗi tuần (giờ VN, thứ Hai 0h) Mạch dâng về một họ, quay vòng theo thứ tự này. Họ được dâng: +50% tỉ lệ biến dị lúc gieo
# (cộng với chậu), +20% EXP vườn khi thu.
TIDE_CYCLE = ["H", "F", "D", "R", "N", "T"]
TIDE_MUTATION_PCT = 50
TIDE_EXP_PCT = 20
# (id, tên, trọng số, tầng thấp nhất, id vật phẩm rơi, tên vật phẩm, giá bán)
PESTS = [
    ("bug-sau-xanh", "Sâu Xanh", 40, 1, "drop-sau-xanh", "Tơ Sâu Xanh", 2),
    ("bug-bo-rua", "Bọ Rùa", 30, 1, "drop-bo-rua", "Vỏ Bọ Rùa", 3),
    ("bug-oc-sen", "Ốc Sên", 16, 2, "drop-oc-sen", "Vỏ Ốc Xoắn", 5),
    ("bug-buom-dem", "Bướm Đêm", 9, 4, "drop-buom-dem", "Phấn Bướm Đêm", 9),
    ("bug-dom-dom", "Đom Đóm", 4, 6, "drop-dom-dom", "Đèn Đom Đóm", 16),
    ("bug-ve-linh", "Ve Linh", 1, 8, "drop-ve-linh", "Xác Ve Linh", 40),
]
# Ngưỡng giai đoạn (% thời gian chín đã tích lũy).
TAPS_PER_HOUR = 150         # mô phỏng: người chơi thu + gieo tối đa ~150 ô mỗi giờ online
STAGES = [("seed", 0), ("sprout", 15), ("grow", 45), ("sparkle", 85), ("ripe", 100)]
# ----------------------------------------------------------------


def roster():
    rows = re.findall(r"^\| (\d+) \| (cr-[a-z-]+) \| ([^|]+?) \| ([HFDRNT]) \|", ROSTER.read_text(encoding="utf-8"), re.M)
    if len(rows) != 60:
        sys.exit(f"roster có {len(rows)} dòng, cần 60")
    return [(int(lv), cid, name.strip(), fam) for lv, cid, name, fam in rows]


def build():
    crops = []
    n = 60
    for i, (lv, cid, full, fam) in enumerate(roster()):
        t = i / (n - 1)
        grow_f = GROW_S_FIRST * (GROW_S_LAST / GROW_S_FIRST) ** t
        if lv <= EARLY_GROW_UNTIL:
            grow_f *= 1 + (EARLY_GROW_MUL - 1) * (EARLY_GROW_UNTIL + 1 - lv) / EARLY_GROW_UNTIL
        grow = int(round(grow_f / 10.0) * 10)
        profit = PROFIT_FIRST * PROFIT_STEP ** i
        ymin = YIELD_MIN + i // 20
        ymax = ymin + YIELD_SPREAD
        yavg = (ymin + ymax) / 2
        # doanh thu = profit + seed, seed = SEED_SHARE * doanh thu
        revenue = profit / (1 - SEED_SHARE)
        sell = max(1, round(revenue / yavg))
        seed = max(1, round(sell * yavg * SEED_SHARE))
        crops.append({
            "id": cid,
            "name": full.split(" (")[0],
            "full_name": full,
            "family": fam,
            "unlock_level": lv,
            "grow_s": grow,
            "seed_price": seed,
            "sell_price": sell,
            "yield_min": ymin,
            "yield_max": ymax,
            "exp": max(1, round(EXP_FIRST * EXP_STEP ** i)),
            "atlas": cid,
        })
    pots = []
    for grade, cut, lvl, cost, skins in POTS:
        for s in skins:
            pots.append({"id": s, "name": POT_NAMES[s], "grade": grade, "grow_cut_pct": cut, "unlock_level": lvl,
                         "upgrade_cost": cost, "mutation_bonus_pct": POT_MUTATION_BONUS_PCT[grade], "atlas": s})
    levels = [0] + [round(LEVEL_EXP_BASE * L ** LEVEL_EXP_POW) for L in range(1, MAX_LEVEL)]
    rules = {
        "id": "garden-v2",
        "slots_per_tier": SLOTS_PER_TIER,
        "tiers": [{"tier": i + 1, "unlock_level": lv, "unlock_cost": cost, "sealed": i + 1 == len(TIERS)}
                  for i, (lv, cost) in enumerate(TIERS)],
        "level_exp": levels,
        "max_level": MAX_LEVEL,
        "moist_share_pct": round(MOIST_SHARE * 100),
        "moist_min_s": MOIST_MIN_S,
        "moist_max_s": MOIST_MAX_S,
        "moist_full_from_s": MOIST_FULL_FROM_S,
        "first_plant_grow_s": FIRST_PLANT_GROW_S,
        "tend_unlock_level": TEND_UNLOCK_LEVEL,
        "tend_enabled": TEND_ENABLED,
        "stages": [{"id": s, "from_pct": p} for s, p in STAGES],
        "families": FAMILIES,
        "starter_seeds": STARTER_SEEDS,
        "stack_max": STACK_MAX,
        "mutations": [{"level": lv, "name": n, "chance_pm": pm, "yield_mul": mul} for lv, n, pm, mul in MUTATIONS],
        "pest_chance_pm": PEST_CHANCE_PM,
        "pest_at_min_pct": PEST_AT_PCT[0],
        "pest_at_max_pct": PEST_AT_PCT[1],
        "pest_exp_pct": PEST_EXP_PCT,
        "pest_yield_cut_pct": PEST_YIELD_CUT_PCT,
        "orders": {"per_day": ORDERS_PER_DAY, "day_offset_min": ORDER_DAY_OFFSET_MIN, "recent_crops": ORDER_RECENT,
                   "items": ORDER_ITEMS, "harvests": ORDER_HARVESTS, "exp_pct": ORDER_EXP_PCT, "gold_pct": ORDER_GOLD_PCT,
                   "seed_qty": ORDER_SEED_QTY, "crystals": ORDER_CRYSTALS},
        "tide": {"cycle": TIDE_CYCLE, "mutation_pct": TIDE_MUTATION_PCT, "exp_pct": TIDE_EXP_PCT},
        "pests": [{"id": i, "name": n, "weight": w, "min_tier": t, "drop": d, "drop_name": dn, "drop_price": pr}
                  for i, n, w, t, d, dn, pr in PESTS],
        "entrance": ENTRANCE,
        "exit_map": EXIT_MAP,
        "confidence": "designed",
        "source": "tools/garden/garden_balance.py (bản nháp cân bằng v1, chờ chủ dự án duyệt)",
    }
    return {"crops.json": crops, "pots.json": pots, "garden.json": rules}


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, indent=1) + "\n"


def fmt_s(s):
    return f"{s // 3600}h{(s % 3600) // 60:02d}" if s >= 3600 else f"{s // 60}m{s % 60:02d}"


def report(data):
    crops, rules = data["crops.json"], data["garden.json"]
    print("Lv  cây                      chín    hạt bán  sl   lãi/lần  lãi/giờ/ô  exp")
    for c in crops:
        if c["unlock_level"] in (1, 2, 5, 10, 12, 20, 30, 40, 50, 60, 70, 80, 90, 100):
            prof = c["sell_price"] * (c["yield_min"] + c["yield_max"]) / 2 - c["seed_price"]
            print(f"{c['unlock_level']:3d} {c['name'][:22]:22s} {fmt_s(c['grow_s']):>7s} {c['seed_price']:5d} {c['sell_price']:4d} "
                  f"{c['yield_min']}-{c['yield_max']} {prof:8.1f} {prof * 3600 / c['grow_s']:10.1f} {c['exp']:4d}")
    # Mô phỏng: mỗi ngày S phiên cách đều; mỗi phiên thu + gieo lại mọi ô với cây tốt nhất mà kịp chín trước phiên sau.
    print("\nMô phỏng (vàng/ngày ròng, ngày tới cấp vườn):")
    for name, sessions, active_h in [("1 phiên/ngày", 1, 0.25), ("3 phiên/ngày", 3, 0.33), ("cày 8h + 2 phiên", 2, 8)]:
        lvl, exp, gold, day = 1, 0, 0, 0
        marks, gold_at = {}, {}
        while lvl < 100 and day < 2000:
            day += 1
            tiers = sum(1 for t in rules["tiers"] if t["unlock_level"] <= lvl)
            cells = tiers * SLOTS_PER_TIER
            unlocked = [c for c in crops if c["unlock_level"] <= lvl]
            gap = 24 / sessions
            # phiên offline: chọn cây có lãi/lần cao nhất mà chín trong khoảng giữa hai phiên
            off = max((c for c in unlocked if c["grow_s"] <= gap * 3600), key=lambda c: c["exp"], default=unlocked[0])
            # lúc online liên tục: chọn cây ngắn cho nhiều EXP/giờ
            on = max(unlocked, key=lambda c: c["exp"] * 3600 / c["grow_s"] if c["grow_s"] <= active_h * 3600 else 0)
            h_off = sessions * cells
            h_on = min(cells * (active_h * 3600 // on["grow_s"]), TAPS_PER_HOUR * active_h) if on["grow_s"] <= active_h * 3600 else 0
            for c, h in ((off, h_off), (on, h_on)):
                exp += c["exp"] * h
                gold += (c["sell_price"] * (c["yield_min"] + c["yield_max"]) / 2 - c["seed_price"]) * h
            while lvl < 100 and exp >= rules["level_exp"][lvl]:
                exp -= rules["level_exp"][lvl]
                lvl += 1
            for m in (12, 20, 50, 100):
                if lvl >= m and m not in marks:
                    marks[m] = day
                    gold_at[m] = gold
        print(f"  {name:18s} " + "  ".join(f"Lv{m}: ngày {marks.get(m, '-')}" for m in (12, 20, 50, 100))
              + f"   vàng ròng tới Lv50: {int(gold_at.get(50, gold)):,}")


def main():
    data = build()
    check = "--check" in sys.argv
    bad = []
    for name, obj in data.items():
        p = OUT / name
        text = dump(obj)
        if check:
            if not p.exists() or p.read_text(encoding="utf-8") != text:
                bad.append(name)
        else:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(text, encoding="utf-8")
    if check:
        if bad:
            sys.exit(f"data/garden lệch so với garden_balance.py: {', '.join(bad)} (chạy lại không có --check)")
        print("data/garden khớp garden_balance.py")
        return
    report(data)


if __name__ == "__main__":
    main()
