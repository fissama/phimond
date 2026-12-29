#!/usr/bin/env python3
"""Mô phỏng nhịp phiên chơi và kinh tế của Căn Mạch Linh Viên (Task 12, docs/garden/PLAN-v3.md).

Đọc số thật trong data/garden/{crops,pots,garden}.json (sinh từ garden_balance.py), cho ba kiểu người chơi chạy 30 ngày:
  A. ghé 3 lần mỗi ngày, mỗi lần 5 phút (8:00, 13:00, 20:00 giờ VN)
  B. ghé 1 lần mỗi ngày, 10 phút (20:00)
  C. ngồi 30 phút liền mỗi ngày (20:00)
rồi in: ngày mở từng tầng, cấp vườn theo ngày, tỉ lệ làm xong đơn, vàng mỗi giờ chơi, thời gian chờ dài nhất trong 20 phút đầu
của phiên đầu tiên, và đường hứng thú của 20 phút đầu (beat list của fun-curve).

Luật mô phỏng khớp server (apps/game-server/internal/character/garden*.go): cây chỉ lớn khi đất ẩm, một lần tưới giữ ẩm
moist_share_pct% thời gian chín (kẹp moist_min_s..moist_max_s; từ moist_full_from_s trở lên thì tưới một lần là đủ tới khi chín),
lần gieo đầu của tài khoản chín sau first_plant_grow_s, đơn hằng ngày theo rules.orders, Triều Mạch theo rules.tide.

Giả định (KHÔNG có trong server, chỉnh bằng cờ dòng lệnh): mỗi thao tác chạm tốn TAP_S giây; người chơi tham lam (thu, gieo
lại, tưới, giao đơn, mở tầng ngay khi đủ cấp và vàng); bỏ qua chậu hạng cao, sâu bọ, vật phẩm rơi và quest; biến dị tính theo
kỳ vọng (không tung xúc xắc) nên mỗi lần chạy ra cùng số, riêng việc chọn đơn dùng random cố định seed.

Dùng:  python3 tools/garden/sim_sessions.py            # in báo cáo markdown ra màn hình
       python3 tools/garden/sim_sessions.py --days 60 --tap 5
"""
import argparse
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "garden"
H = 3600
DAY = 86400
VN_DAY0_WEEKDAY_SHIFT = 3  # 1970-01-01 là thứ Năm: số tuần = (số ngày VN + 3) // 7
START_EPOCH_DAYS = 20816  # 2026-12-29 (thứ Ba) tính theo ngày VN từ 1970-01-01

SEEDS = 5  # số lần chạy với bộ đơn ngẫu nhiên khác nhau; bảng tóm tắt lấy trung bình (ngày mở tầng lấy trung vị)
PROFILES = {
    "A. 3 lần/ngày × 5 phút": [(8, 5), (13, 5), (20, 5)],
    "B. 1 lần/ngày × 10 phút": [(20, 10)],
    "C. ngồi 30 phút liền": [(20, 30)],
}
START_GOLD = 100  # vàng lúc vào vườn lần đầu (màn hình thật cho thấy 110 sau khi mua hạt/thu đầu tiên)

# Trọng số hứng thú của từng loại khoảnh khắc (ước lượng thiết kế theo fun-curve, KHÔNG đo từ người chơi thật).
BEAT_WEIGHT = {"enter": 3, "plant": 4, "water": 3, "sprout": 5, "ripe": 6, "harvest": 7, "order": 8, "level": 8, "unlock": 9, "tier": 10}


class World:
    def __init__(self, tap_s):
        self.crops = json.load(open(DATA / "crops.json", encoding="utf-8"))
        self.cat = {c["id"]: c for c in self.crops}
        self.rules = json.load(open(DATA / "garden.json", encoding="utf-8"))
        self.tap = tap_s


class State:
    def __init__(self, w, seed=0):
        self.w = w
        self.seed = seed
        self.level, self.exp, self.gold = 1, 0, START_GOLD
        self.tiers = 1
        self.cells = [dict(crop=None, grown=0.0, settled=0.0, moist_until=0.0, need=0.0) for _ in range(10)]
        self.seeds = dict(w.rules["starter_seeds"])
        self.stock = {}
        self.first_planted = False
        self.orders, self.orders_day = [], -1
        self.log = []  # (t, loại khoảnh khắc, ghi chú)
        self.taps = []
        self.income = self.seed_cost = self.tier_cost = 0.0
        self.delivered = self.offered = 0
        self.tier_day, self.level_day = {}, {}
        self.rng = random.Random(7)
        self.seen_unlock = {c["id"] for c in w.crops if c["unlock_level"] <= 1}

    # ---- luật
    def unlocked(self):
        return [c for c in self.w.crops if c["unlock_level"] <= self.level]

    def tide(self, t):
        cyc = self.w.rules["tide"]["cycle"]
        days = START_EPOCH_DAYS + int(t // DAY)
        return cyc[((days + VN_DAY0_WEEKDAY_SHIFT) // 7) % len(cyc)]

    def exp_of(self, c, t):
        r = self.w.rules["tide"]
        return max(c["exp"] + 1, c["exp"] * (100 + r["exp_pct"]) // 100) if c["family"] == self.tide(t) else c["exp"]

    def yield_of(self, c, t):
        r = self.w.rules
        bonus = r["tide"]["mutation_pct"] if c["family"] == self.tide(t) else 0
        mul = 1 + sum(m["chance_pm"] / 1000 * (100 + bonus) / 100 * (m["yield_mul"] - 1) for m in r["mutations"])
        return (c["yield_min"] + c["yield_max"]) / 2 * mul

    def need_s(self, c):
        f = self.w.rules.get("first_plant_grow_s", 0)
        return f if (f and not self.first_planted and f < c["grow_s"]) else c["grow_s"]

    def moist_s(self, need):
        r = self.w.rules
        if r["moist_full_from_s"] and need >= r["moist_full_from_s"]:
            return need
        return min(max(need * r["moist_share_pct"] / 100, r["moist_min_s"]), r["moist_max_s"])

    def settle(self, t):
        for c in self.cells[: self.tiers * 10]:
            if c["crop"] and t > c["settled"]:
                end = min(t, c["moist_until"])
                if end > c["settled"]:
                    c["grown"] = min(c["need"], c["grown"] + end - c["settled"])
                c["settled"] = t

    def ripe(self, c):
        return c["crop"] and c["grown"] >= c["need"] - 1e-9

    def ready_at(self, c, t):
        """Thời điểm cây sẽ chín nếu không ai tưới thêm (inf nếu sẽ khô trước khi chín)."""
        left = c["need"] - c["grown"]
        wet = max(0.0, c["moist_until"] - t)
        return t + left if wet >= left else math.inf

    def thirsty_at(self, c, t):
        return c["moist_until"] if c["crop"] and not self.ripe(c) and c["moist_until"] > t else (t if c["crop"] and not self.ripe(c) else math.inf)

    # ---- phần thưởng
    def add_exp(self, x, t):
        self.exp += x
        lv = self.w.rules["level_exp"]
        while self.level < self.w.rules["max_level"] and self.exp >= lv[self.level]:
            self.exp -= lv[self.level]
            self.level += 1
            self.level_day.setdefault(self.level, int(t // DAY) + 1)
            self.log.append((t, "level", f"Vườn lên cấp {self.level}"))
            for c in self.w.crops:
                if c["unlock_level"] == self.level and c["id"] not in self.seen_unlock:
                    self.seen_unlock.add(c["id"])
                    self.log.append((t, "unlock", f"mở hạt {c['name']}"))

    def pay(self, x, tier=False):
        self.gold -= x
        if tier:
            self.tier_cost += x
        else:
            self.seed_cost += x

    # ---- đơn hàng
    def refresh_orders(self, t):
        day = int(t // DAY)
        if day == self.orders_day:
            return
        self.orders_day = day
        o = self.w.rules["orders"]
        opn = [c for c in self.w.crops if c["unlock_level"] <= self.level][-o["recent_crops"]:]
        rng = random.Random(1000 + day + 7919 * self.seed)
        self.orders = []
        for k in range(o["per_day"]):
            pool = opn[:]
            rng.shuffle(pool)
            items, exp, gold = [], 0, 0
            for cr in pool[: min(o["items"][k], len(pool))]:
                h = o["harvests"][k]
                qty = max(1, (h * (cr["yield_min"] + cr["yield_max"]) + 1) // 2)
                items.append((cr["id"], qty))
                exp += h * cr["exp"]
                gold += qty * cr["sell_price"]
            self.orders.append(dict(items=items, exp=max(1, exp * o["exp_pct"][k] // 100), gold=max(1, gold * o["gold_pct"] // 100), done=False))
            self.offered += 1

    def reserved(self):
        need = {}
        for od in self.orders:
            if not od["done"]:
                for cid, q in od["items"]:
                    need[cid] = need.get(cid, 0) + q
        return need

    def shortfall(self):
        have = dict(self.stock)
        out = {}
        for cid, q in self.reserved().items():
            for c in self.cells:
                if c["crop"] == cid:
                    q -= 1  # đang trồng dở coi như đã có (tính 1 quả/ô, bảo thủ)
            if q > have.get(cid, 0):
                out[cid] = q - have.get(cid, 0)
        return out


def simulate(w, name, visits, days, seed=0):
    st = State(w, seed)
    tap = w.tap
    sessions = []
    for d in range(days):
        for hh, mm in visits:
            sessions.append((d * DAY + hh * H, mm * 60))
    play_s = 0.0
    day_snap = {}
    first_session = []
    for si, (t0, dur) in enumerate(sessions):
        upcoming = [s for s, _ in sessions[si + 1: si + 4]]
        t, end = float(t0), float(t0 + dur)
        play_s += dur
        st.settle(t)
        st.refresh_orders(t)
        if si == 0:
            st.log.append((t, "enter", "vào vườn"))
        tap_times = []
        while True:
            st.settle(t)
            st.refresh_orders(t)
            act = None
            for ci, c in enumerate(st.cells[: st.tiers * 10]):
                if st.ripe(c):
                    act = ("harvest", ci)
                    break
            if not act:
                # giao đơn đủ hàng
                for oi, od in enumerate(st.orders):
                    if not od["done"] and all(int(st.stock.get(cid, 0)) >= q for cid, q in od["items"]):
                        act = ("deliver", oi)
                        break
            if not act:
                nxt = next_tier(st)
                if nxt:
                    act = ("tier", nxt)
            if not act:
                for ci, c in enumerate(st.cells[: st.tiers * 10]):
                    if not c["crop"]:
                        pick = choose_crop(st, t, end, upcoming)
                        if pick:
                            act = ("plant", ci, pick)
                            break
            if not act:
                for ci, c in enumerate(st.cells[: st.tiers * 10]):
                    if c["crop"] and not st.ripe(c) and c["moist_until"] <= t + 1e-9:
                        act = ("water", ci)
                        break
            if act:
                kind = act[0]
                if kind == "harvest":
                    c = st.cells[act[1]]
                    cr = w.cat[c["crop"]]
                    st.stock[cr["id"]] = st.stock.get(cr["id"], 0) + st.yield_of(cr, t)
                    st.add_exp(st.exp_of(cr, t), t)
                    st.log.append((t, "harvest", f"thu {cr['name']}"))
                    c.update(crop=None, grown=0.0, need=0.0)
                elif kind == "deliver":
                    od = st.orders[act[1]]
                    for cid, q in od["items"]:
                        st.stock[cid] -= q
                    od["done"] = True
                    st.delivered += 1
                    st.gold += od["gold"]
                    st.income += od["gold"]
                    st.add_exp(od["exp"], t)
                    st.log.append((t, "order", f"giao đơn {act[1] + 1}"))
                elif kind == "tier":
                    tr = w.rules["tiers"][st.tiers]
                    st.pay(tr["unlock_cost"], tier=True)
                    st.tiers += 1
                    st.tier_day.setdefault(st.tiers, int(t // DAY) + 1)
                    st.log.append((t, "tier", f"mở tầng {st.tiers}"))
                elif kind == "plant":
                    cr = w.cat[act[2]]
                    if st.seeds.get(cr["id"], 0) < 1:
                        st.pay(cr["seed_price"])
                    else:
                        st.seeds[cr["id"]] -= 1
                    c = st.cells[act[1]]
                    need = st.need_s(cr)
                    st.first_planted = True
                    c.update(crop=cr["id"], grown=0.0, settled=t, need=float(need), moist_until=t + st.moist_s(need))
                    st.log.append((t, "plant", f"gieo {cr['name']}"))
                    st.log.append((t + need * 0.15, "sprout", "nảy mầm"))
                    st.log.append((t + need, "ripe", "chín"))
                elif kind == "water":
                    c = st.cells[act[1]]
                    c["moist_until"] = t + st.moist_s(c["need"])
                    st.log.append((t, "water", "tưới"))
                st.taps.append(t)
                tap_times.append(t)
                t += tap
                if t > end:
                    break
                continue
            # không có việc: chờ tới sự kiện kế tiếp trong phiên
            evs = []
            for c in st.cells[: st.tiers * 10]:
                if c["crop"] and not st.ripe(c):
                    r = st.ready_at(c, t)
                    evs.append(r if r != math.inf else c["moist_until"])
            evs = [e for e in evs if e > t]
            if not evs or min(evs) > end:
                break
            t = min(evs)
        # cuối phiên: bán phần hàng không dành cho đơn
        st.settle(min(t, end))
        res = st.reserved()
        for cid, q in list(st.stock.items()):
            sell = int(q - res.get(cid, 0))
            if sell > 0:
                g = sell * w.cat[cid]["sell_price"]
                st.gold += g
                st.income += g
                st.stock[cid] -= sell
        if si == 0:
            first_session = tap_times
        day = int(t0 // DAY) + 1
        if si == len(sessions) - 1 or int(sessions[si + 1][0] // DAY) + 1 != day:
            day_snap[day] = (st.level, st.tiers, st.gold, st.delivered, st.offered)
    return st, play_s, day_snap, first_session


def next_tier(st):
    if st.tiers >= len(st.w.rules["tiers"]):
        return None
    tr = st.w.rules["tiers"][st.tiers]
    return tr["tier"] if st.level >= tr["unlock_level"] and st.gold >= tr["unlock_cost"] else None


def choose_crop(st, t, end, upcoming):
    """Chọn hạt: điểm = EXP kỳ vọng mỗi giây tính tới LẦN THU THỰC (lần ghé đầu tiên sau khi chín), ưu tiên cây đơn hàng đang thiếu."""
    short = st.shortfall()
    visits = [t + k * 30 for k in range(0, max(1, int((end - t) // 30)) + 1)] + upcoming
    best, best_score = None, 0.0
    for c in st.unlocked():
        if st.seeds.get(c["id"], 0) < 1 and st.gold < c["seed_price"]:
            continue
        need = st.need_s(c)
        moist = st.moist_s(need)
        ready = t + need
        if moist < need:  # sẽ khô trước khi chín: cần một lần tưới ở lần ghé kế sau khi khô
            dry = t + moist
            wake = next((v for v in visits if v >= dry), None)
            if wake is None:
                continue
            ready = wake + (need - moist)  # tưới lại một lần rồi chín (gần đúng với 1 lần khô)
            if st.moist_s(need) < need - moist:  # còn khô nữa: thêm một vòng
                wake2 = next((v for v in visits if v >= ready - (need - moist) + moist), None)
                if wake2 is None:
                    continue
                ready = wake2 + (need - moist - moist)
        harvest = next((v for v in visits if v >= ready), None)
        if harvest is None:
            continue
        wait = max(harvest - t, 1.0)
        score = st.exp_of(c, t) / wait
        if c["id"] in short:
            score *= 3
        if score > best_score:
            best, best_score = c["id"], score
    return best


def run(days, tap, harvests=None):
    w = World(tap)
    if harvests:  # so sánh phương án: thử số lần thu của đơn khác data hiện tại
        w.rules["orders"]["harvests"] = harvests
    out = []
    p = out.append
    p(f"# Mô phỏng nhịp phiên và kinh tế vườn ({days} ngày, một chạm = {tap} giây)\n")
    p(f"Số lấy từ `data/garden/*.json` hiện tại. Bảng tóm tắt là trung bình {SEEDS} lần chạy với bộ đơn ngẫu nhiên khác nhau. Giả định và giới hạn: xem đầu `tools/garden/sim_sessions.py`.\n")
    results = {}
    p("## Tóm tắt từng kiểu người chơi\n")
    p("| Kiểu | Cấp vườn ngày 1 / 3 / 7 / 14 / cuối | Mở tầng 2 / 3 / 4 (ngày) | Đơn giao xong | Vàng thu về / giờ chơi (đã trừ hạt) | Đã chi mở tầng |")
    p("|---|---|---|---|---|---|")
    for name, visits in PROFILES.items():
        runs = [simulate(w, name, visits, days, sd) for sd in range(SEEDS)]
        results[name] = runs[0]  # chi tiết 20 phút lấy lần chạy đầu
        mean = lambda f: sum(f(r) for r in runs) / len(runs)
        lv = lambda d: mean(lambda r: r[2].get(d, r[2][max(r[2])])[0])
        def td(t):
            ds = sorted(r[0].tier_day.get(t, 10**6) for r in runs)
            m = ds[len(ds) // 2]
            return "-" if m >= 10**6 else m
        net = mean(lambda r: (r[0].income - r[0].seed_cost) / (r[1] / H))
        done = mean(lambda r: 100 * r[0].delivered / max(1, r[0].offered))
        p(f"| {name} | {lv(1):.0f} / {lv(3):.0f} / {lv(7):.0f} / {lv(14):.0f} / {lv(days):.0f} | {td(2)} / {td(3)} / {td(4)} | {done:.0f}% | {net:,.0f} | {mean(lambda r: r[0].tier_cost):,.0f} |")
    p("")
    p("## 20 phút đầu của phiên đầu tiên (kiểu C)\n")
    st, play_s, snap, first = results["C. ngồi 30 phút liền"]
    t0 = 20 * H
    taps = [x for x in first if x - t0 <= 20 * 60]
    gaps = [(b - a, a - t0) for a, b in zip([t0] + taps, taps)]
    gaps.sort(reverse=True)
    p(f"- Số lần chạm trong 20 phút đầu: {len(taps)}.")
    if gaps:
        p(f"- Quãng chờ dài nhất giữa hai lần chạm: **{gaps[0][0]:.0f} giây** (bắt đầu ở giây {gaps[0][1]:.0f}). Năm quãng dài nhất: " + ", ".join(f"{g:.0f}s@{a:.0f}" for g, a in gaps[:5]) + ".")
    p("")
    p("### Beat list và đường hứng thú\n")
    beats = sorted(b for b in st.log if t0 <= b[0] <= t0 + 20 * 60)
    p("| Giây | Khoảnh khắc | Điểm (trọng số thiết kế) |")
    p("|---|---|---|")
    shown = 0
    for t, kind, note in beats:
        if kind in ("plant", "water", "sprout") and shown > 18:
            continue
        p(f"| {t - t0:.0f} | {note} | {BEAT_WEIGHT[kind]} |")
        shown += 1
    p("")
    # đường cong theo phút: điểm cao nhất trong phút
    curve = [0] * 20
    for t, kind, _ in beats:
        m = int((t - t0) // 60)
        if 0 <= m < 20:
            curve[m] = max(curve[m], BEAT_WEIGHT[kind])
    p("Đường cong theo phút (điểm cao nhất trong phút):\n")
    p("```")
    for m, v in enumerate(curve):
        p(f"phút {m:2d} {'#' * v:<10s} {v}")
    p("```")
    first_peak = min((t - t0 for t, k, _ in beats if BEAT_WEIGHT[k] >= 6), default=None)
    peaks, i = [], 0
    while i < 20:  # mỗi chuỗi phút liên tiếp có điểm ≥ 7 là MỘT đỉnh, cao bằng phút cao nhất của chuỗi
        if curve[i] >= 7:
            j = i
            while j + 1 < 20 and curve[j + 1] >= 7:
                j += 1
            peaks.append((i, max(curve[i:j + 1])))
            i = j + 1
        else:
            i += 1
    valleys = all(any(curve[k] <= 4 for k in range(a[0], b[0])) for a, b in zip(peaks, peaks[1:])) if len(peaks) > 1 else None
    rising = all(b[1] > a[1] for a, b in zip(peaks, peaks[1:])) if len(peaks) > 1 else None
    p("")
    p(f"- Điểm ≥ 6 đầu tiên ở giây {first_peak:.0f} (mục tiêu: trước 120 giây): {'ĐẠT' if first_peak is not None and first_peak < 120 else 'CHƯA ĐẠT'}.")
    p(f"- Đỉnh (chuỗi phút liền có điểm ≥ 7): {len(peaks)}, ở phút " + ", ".join(f"{a} (cao {b})" for a, b in peaks) + ".")
    p(f"- Có điểm giảm tải (≤ 4) giữa hai đỉnh liên tiếp: {'CÓ' if valleys else 'KHÔNG'}. Đỉnh sau cao hơn đỉnh trước: {'CÓ' if rising else 'KHÔNG'}.")
    ups = [(t - t0, n) for t, k, n in beats if k == "unlock"]
    p("- Lần mở hạt mới trong 20 phút (giây: hạt): " + (", ".join(f"{t:.0f}: {n.replace('mở hạt ', '')}" for t, n in ups) or "không có") + ".")
    lv20 = max((int(n.split()[-1]) for _, k, n in beats if k == "level"), default=1)
    p(f"- Cấp vườn sau 20 phút: {lv20}.")
    p("")
    p("## Theo ngày (cấp vườn, tầng, vàng, đơn đã giao/đã ra)\n")
    for name in PROFILES:
        st, _, snap, _ = results[name]
        row = " | ".join(f"n{d}: Lv{snap[d][0]} T{snap[d][1]} {int(snap[d][2]):,}◈ {snap[d][3]}/{snap[d][4]}" for d in sorted(snap) if d in (1, 2, 3, 5, 7, 10, 14, 21, days))
        p(f"- **{name}**: {row}")
    return "\n".join(out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--tap", type=float, default=3.0, help="giây cho mỗi lần chạm (giả định)")
    ap.add_argument("--harvests", type=lambda x: [int(v) for v in x.split(",")], help="ghi đè rules.orders.harvests, ví dụ 2,2,3")
    a = ap.parse_args()
    print(run(a.days, a.tap, a.harvests))
