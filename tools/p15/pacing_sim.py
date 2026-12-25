#!/usr/bin/env python3
"""P15 — mô phỏng nhịp luyện theo luật đã chốt (S01–S03), đọc thẳng data/.

Mô hình (khớp server):
- EXP lên cấp kế: need(L) = round(a × L^p) theo bậc loài (rules.xp_curve; bậc = sao−1, 5★ đặc biệt = 5);
- EXP một trận = 20 × cấp quái × hệ số theo cấp (rules.battle_xp_ramp) × hệ số chênh cấp (rules.xp_level_diff, tính theo cấp CHÍNH pet đó) × hệ số đàn
  trung bình (encounter_weights, pack_reward) ≈ 1,48;
- quái lấy từ bãi thường trong data/world/levels.json (field + tầng tháp); bãi cấp N lệch s → quái N…N+s đều nhau;
- người chơi luôn đứng ở bãi cho nhiều EXP nhất với cấp hiện tại của pet (đổi map khi pet vượt dải);
- trainer nhận EXP gốc (không chênh cấp) của chính trận đó; trần trainer 200;
- một trận gồm đi tìm quái = --secs giây (mặc định 50; số đo engine: 4–16 lượt/trận tuỳ sao, xem economy_report).

Chạy: python3 tools/p15/pacing_sim.py [--secs 50] [--json] [--md out.md]
"""
from __future__ import annotations

import argparse
import json
import os

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))
STARS = [(1, "1★"), (2, "2★"), (3, "3★"), (4, "4★"), (5, "5★"), (6, "5★ đặc biệt")]


def load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


class Model:
    def __init__(self, secs, runtime_only=False):
        self.r = load("data/balance/rules.json")
        self.w = load("data/world/levels.json")
        self.secs = secs
        w, pr = self.r["encounter_weights"], self.r["pack_reward"]
        self.pack = sum(a * b for a, b in zip(w, pr)) / sum(w)
        zones = []  # (cấp thấp, cấp cao, map)
        for f in self.w["fields"]:
            if runtime_only and not f["runtime"]:
                continue
            for z in f["zones"]:
                zones.append((z["level"], z["level"] + z["spread"], f["map"]))
        for t in ([] if runtime_only else self.w["towers"]):
            for fl in t["floor_list"]:
                zones.append((fl["level"], fl["level"], f"{t['map']}#{fl['floor']}"))
        self.zones = sorted(set(zones))
        self._best = {}

    def need(self, tier, L):
        t = self.r["xp_curve"][tier]
        return round(t["a"] * L ** t["p"])

    def trainer_need(self, L):
        t = self.r["trainer_xp_curve"]
        return round(t["a"] * L ** t["p"])

    def monster_xp(self, lv):
        """Khớp Rules.MonsterXP ở server."""
        x, xp = self.r.get("battle_xp_ramp"), self.r["battle_xp"] * lv
        pct = 100
        if x and lv > x["from"]:
            pct = x["pct"] if lv >= x["to"] else 100 - (100 - x["pct"]) * (lv - x["from"]) / (x["to"] - x["from"])
        g = self.r.get("endgame")
        if g and lv > g["from"]:
            pct *= 1 + (g["xp_pct"] - 100) / 100 * min(1, (lv - g["from"]) / (g["xp_to"] - g["from"]))
        return round(xp * pct / 100)

    def diff(self, d):
        x = self.r["xp_level_diff"]
        d = abs(d)
        if d <= x["full_within"]:
            return 100
        if d > x["zero_beyond"]:
            return 0
        return max(0, 100 - (d - x["full_within"]) * x["step_pct"])

    def best(self, L):
        """(EXP/trận cho pet cấp L, EXP trainer/trận, map) ở bãi tốt nhất."""
        if L not in self._best:
            cand = []
            for lo, hi, m in self.zones:
                lv = range(lo, hi + 1)
                xp = sum(self.monster_xp(v) * self.diff(v - L) / 100 for v in lv) / len(lv) * self.pack
                base = sum(self.monster_xp(v) for v in lv) / len(lv) * self.pack
                cand.append((xp, base, m))
            self._best[L] = max(cand)
        return self._best[L]

    def train(self, tier, start, end, mult=1):
        """Số trận để một pet bậc tier đi từ start tới end; trả (trận, giờ, map đã dùng)."""
        battles, maps = 0.0, []
        for L in range(start, end):
            xp, _, m = self.best(L)
            if xp <= 0:
                return None
            battles += self.need(tier, L) / (xp * mult)
            if not maps or maps[-1] != m.split("#")[0]:
                maps.append(m.split("#")[0])
        return battles, battles * self.secs / 3600, maps


def fmt_h(h):
    return f"{h:.1f}" if h < 100 else f"{h:.0f}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--secs", type=float, default=50.0)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--md")
    a = ap.parse_args()
    m = Model(a.secs)
    rt = Model(a.secs, runtime_only=True)
    caps = m.r["level_caps"]
    out, lines = {}, []
    w = lines.append
    w(f"Giả định: {a.secs:.0f} giây/trận, luôn đứng bãi hợp cấp nhất trong `data/world/levels.json`, không EXP share, không ×EXP.\n")
    w("**Giờ chơi cho MỘT pet từ Lv1** (số trong ngoặc: số map phải đổi qua):\n")
    marks = [10, 20, 30, 40, 60, 70, 80, 90, 100]
    w("| Loài | " + " | ".join(f"Lv{x}" for x in marks) + " | Trần |")
    w("|---|" + "---|" * (len(marks) + 1))
    for tier, (star, name) in enumerate(STARS):
        cap = caps[min(star, 5) - 1]
        cells = []
        for x in marks:
            if x > cap:
                cells.append("—")
                continue
            b, h, maps = m.train(tier, 1, x)
            cells.append(f"{fmt_h(h)} ({len(maps)})")
        b, h, maps = m.train(tier, 1, cap)
        out[name] = {"cap": cap, "hours_to_cap": round(h, 1), "battles_to_cap": round(b), "maps": len(maps)}
        w(f"| {name} | " + " | ".join(cells) + f" | Lv{cap}: {fmt_h(h)} h |")
    # Đường tới trần có độ cộng (+99, P16 mở): 1★ tới Lv159 … 5★ tới Lv199 (quái tầng tháp tới Lv200).
    w("\n**Khi mở độ cộng +99 (P16, chưa mở)** — giờ cho một pet từ Lv1 tới trần mới, đường cong giữ nguyên:\n")
    w("| Loài | Trần +00 | Trần +99 | Giờ tới trần +00 | Giờ tới trần +99 |")
    w("|---|---|---|---|---|")
    for tier, (star, name) in enumerate(STARS):
        cap = caps[min(star, 5) - 1]
        plus = min(cap + 99, 199)
        _, h0, _ = m.train(tier, 1, cap)
        _, h1, _ = m.train(tier, 1, plus)
        out[name]["hours_to_plus99"] = round(h1)
        w(f"| {name} | Lv{cap} | Lv{plus} | {fmt_h(h0)} | {fmt_h(h1)} |")
    # Trainer đánh quái đúng cấp của mình tới Lv200.
    tb = 0.0
    for L in range(1, 200):
        _, base, _ = m.best(L)
        need = m.trainer_need(L)
        tb += need / base
        if L + 1 in (20, 60, 100, 160, 200):
            out[f"trainer_lv{L + 1}_hours"] = round(tb * a.secs / 3600, 1)
    w(f"\n**Trainer** (EXP gốc, đường cong {m.r['trainer_xp_curve']}): Lv20 ≈ {out['trainer_lv20_hours']} h, "
      f"Lv60 ≈ {out['trainer_lv60_hours']} h, Lv100 ≈ {out['trainer_lv100_hours']} h, Lv200 ≈ {out['trainer_lv200_hours']} h "
      f"(đánh quái đúng cấp trainer).\n")
    # Mốc hai bố mẹ Lv20 (S04) và chuỗi thế hệ tới 5★.
    w("**Hai bố mẹ Lv20** (mốc dung hợp đầu, công thức cần Lv20):\n")
    w("| Bố mẹ | Không share (luyện lần lượt) | Có share (luyện cùng lúc) | Share + ×2 EXP |")
    w("|---|---|---|---|")
    for tier, (star, name) in enumerate(STARS[:5]):
        b, h, _ = m.train(tier, 1, 20)
        _, h2, _ = m.train(tier, 1, 20, mult=2)
        out[f"parents20_{star}"] = {"no_share": round(2 * h, 2), "share": round(h, 2), "share_x2": round(h2, 2)}
        w(f"| 2 × {name} | {2 * h:.2f} h | {h:.2f} h | {h2:.2f} h |")
    b1, h1, _ = rt.train(0, 1, 20)
    out["runtime_parents20_1star"] = {"battles_no_share": round(2 * b1), "battles_share": round(b1)}
    w(f"\nChỉ với hai map đang chạy (Lv1–10, quái tối đa Lv10 nên EXP giảm dần từ Lv12): 2 × 1★ tới Lv20 ≈ "
      f"{2 * b1:.0f} trận ({2 * h1:.1f} h) không share, {b1:.0f} trận ({h1:.1f} h) có share.")
    w("\n**Chuỗi thế hệ 1★ → 5★** (mỗi bước luyện 2 bố mẹ cùng sao tới Lv20 rồi dung hợp ra con sao kế tiếp ở Lv1):\n")
    total, total_share = 0.0, 0.0
    steps = []
    for tier in range(4):
        _, h, _ = m.train(tier, 1, 20)
        total += 2 * h
        total_share += h
        steps.append(f"{tier + 1}★ {2 * h:.1f} h")
    out["chain_to_5star"] = {"no_share": round(total, 1), "share": round(total_share, 1)}
    w(f"- Không share: {' + '.join(steps)} = **{total:.1f} h**; có share: **{total_share:.1f} h**.")
    w(f"- Sau đó con 5★ Lv1 → Lv100: {out['5★']['hours_to_cap']} h (5★ thường).")
    if a.md:
        open(a.md, "w").write("\n".join(lines) + "\n")
    if a.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
    else:
        print("\n".join(lines))


if __name__ == "__main__":
    main()
