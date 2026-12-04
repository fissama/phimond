#!/usr/bin/env python3
"""P15 — mô phỏng nhịp luyện pet (không đụng runtime).

Mô hình (khớp code server hiện hành, xem P15-scope §2):
- EXP một trận thắng = battle_xp × cấp quái × hệ số đàn trung bình (pack_reward theo encounter_weights).
- Cấp quái hoang = trong dải cấp của map, bám cấp trainer: max(lo, min(hi, trainer+1−rand(0..2))).
- EXP lên cấp kế = need(L). Hiện hành: need(L) = 25 × L (tuyến tính).
- Người chơi luôn luyện ở map có dải cấp phù hợp nhất (dải P12 Stage 4), trainer ≈ cấp pet.
- Thời gian một trận (gồm đi tìm quái) là tham số, mặc định 50 giây.

Chạy: python3 tools/p15/pacing_sim.py            (bảng so sánh phương án)
      python3 tools/p15/pacing_sim.py --json     (số liệu thô)
"""
from __future__ import annotations

import argparse
import json
import math

# Dải cấp field theo P12-S4-map-registry (tầng tháp: mỗi tầng 1 cấp).
BANDS = [(1, 5), (5, 10), (10, 12), (12, 13), (13, 14), (14, 15), (15, 20), (20, 25), (25, 30), (30, 35), (35, 40),
         (41, 44), (45, 48), (49, 52), (53, 56), (57, 60)] + [(lv, lv) for lv in range(61, 201)]
BATTLE_XP = 20
ENC_WEIGHTS = [0, 40, 60]
PACK_REWARD = [1.0, 1.3, 1.6]
AVG_PACK = sum(w * p for w, p in zip(ENC_WEIGHTS, PACK_REWARD)) / sum(ENC_WEIGHTS)
MILESTONES = [10, 20, 30, 40, 60, 80, 100, 120, 159, 199]


def best_monster_level(L: int) -> float:
    """Cấp quái trung bình khi pet/trainer ở cấp L và chọn map hợp nhất."""
    lo, hi = max((b for b in BANDS if b[0] <= L), key=lambda b: b[0])
    # trainer+1−rand(0..2) → trung bình trainer, kẹp trong dải.
    vals = [max(lo, min(hi, L + 1 - r)) for r in range(3)]
    return sum(vals) / 3


def xp_per_fight(L: int, diff_mod=None) -> float:
    m = best_monster_level(L)
    xp = BATTLE_XP * m * AVG_PACK
    if diff_mod:
        xp *= diff_mod(L, m)
    return xp


CURVES = {
    "hien_hanh": lambda L: 25 * L,
    # Phương án đề xuất: need(L) = A × L^p, A chọn để lv20 ≈ số trận mục tiêu.
}


def curve_power(A: float, p: float):
    return lambda L: round(A * L ** p)


def run(need, secs_per_fight=50.0, share=1, mult=1):
    """Số trận/giờ để một pet đi từ lv1 tới từng mốc. share = số pet nhận đủ EXP mỗi trận (EXP share D33)."""
    out, fights = {}, 0.0
    for L in range(1, 200):
        fights += need(L) / (xp_per_fight(L) * mult)
        if L + 1 in MILESTONES:
            out[L + 1] = {"fights": round(fights), "hours": round(fights * secs_per_fight / 3600, 1)}
    return out


def solve_A(p: float, target_fights_lv20: float) -> float:
    base = sum(L ** p / xp_per_fight(L) for L in range(1, 20))
    return target_fights_lv20 / base


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--secs", type=float, default=50.0, help="giây mỗi trận gồm đi tìm quái")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    plans = {"hien_hanh (25×L)": CURVES["hien_hanh"]}
    # Ba phương án: mục tiêu số trận tới lv20 cho MỘT pet từ lv1 và độ dốc p.
    for name, target, p in [("A nhanh", 60, 2.2), ("B vừa", 90, 2.4), ("C chậm", 130, 2.6)]:
        A = solve_A(p, target)
        plans[f"{name}: need=round({A:.2f}×L^{p})"] = curve_power(A, p)
    res = {k: run(f, a.secs) for k, f in plans.items()}
    if a.json:
        print(json.dumps(res, ensure_ascii=False, indent=1))
        return
    print(f"EXP/trận trung bình = {BATTLE_XP} × cấp quái × {AVG_PACK:.2f} (hệ số đàn); {a.secs:.0f} giây/trận")
    print("Số giờ chơi để MỘT pet từ lv1 tới mốc (không EXP share, không nhân EXP):\n")
    hdr = "Phương án".ljust(34) + "".join(f"lv{m}".rjust(8) for m in MILESTONES[1:])
    print(hdr)
    for k, r in res.items():
        print(k.ljust(34) + "".join(f"{r[m]['hours']:>8}" for m in MILESTONES[1:]))
    print("\nSố trận tới lv20:", {k: r[20]["fights"] for k, r in res.items()})


if __name__ == "__main__":
    main()
