#!/usr/bin/env python3
"""P15 S02 — kinh tế và nhịp luyện theo cấp, từ số đo chiến đấu thật của engine.

Đầu vào:
- số đo chiến đấu: P15_SIM_OUT=/tmp/p15sim.json go test ./internal/character -run TestP15CombatSample -count=1
  (chạy trong apps/game-server; mỗi dòng = pet sao S cấp L đánh bãi cấp L+Δ bằng lệnh auto, trung bình nhiều trận);
- data/balance/rules.json, data/shops/shops.json, data/items/items.json, data/gear/gear.json, data/skills/skills.json.

Giả định (ghi rõ trong báo cáo):
- một trận gồm đi tìm quái = SECS giây (mặc định 50);
- hồi máu/MP sau trận bằng vật phẩm rẻ nhất tính theo vàng/điểm (Thuốc Rễ Dại, Sương Sao), hoặc về NPC hồi miễn phí;
- thua trận: về điểm hồi sinh, hồi đầy, không mất vàng/EXP (luật hiện hành).

Chạy:  python3 tools/p15/economy_report.py /tmp/p15sim.json [--secs 50] [--md out.md]
"""
from __future__ import annotations

import argparse
import json
import os

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))


def load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def items_by_id():
    d = load("data/items/items.json")
    lst = d if isinstance(d, list) else d.get("items", d)
    lst = lst if isinstance(lst, list) else list(lst.values())
    return {x["id"]: x for x in lst}


def shop_prices():
    out = {}
    for s in load("data/shops/shops.json").values():
        if s["currency"] != "gold":
            continue
        for x in s["stock"]:
            out[x["item"]] = min(out.get(x["item"], 10**9), x["price"])
    return out


def per_point(kind):
    """Giá vàng rẻ nhất cho 1 điểm HP (kind='hp') hoặc MP, chỉ tính vật phẩm hồi lượng cố định."""
    it, pr = items_by_id(), shop_prices()
    best = None
    for iid, price in pr.items():
        x = it.get(iid, {})
        amt = 0
        eff = (x.get("use") or {}).get("effect") or {}
        if kind == "hp" and (eff.get("type") == "heal_hp" or x.get("kind") == "heal"):
            amt = eff.get("amount") or x.get("power") or 0
        if kind == "mp" and (eff.get("type") == "restore_mp" or x.get("kind") == "mp"):
            amt = eff.get("amount") or x.get("power") or 0
        if amt > 0:
            v = price / amt
            if best is None or v < best[0]:
                best = (v, iid, price, amt)
    return best


def xp_need(rules, tier, L):
    t = rules["xp_curve"][tier]
    return round(t["a"] * L ** t["p"])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sim")
    ap.add_argument("--secs", type=float, default=50.0)
    ap.add_argument("--md")
    a = ap.parse_args()
    sim = json.load(open(a.sim))
    rules = load("data/balance/rules.json")
    hp_rate, mp_rate = per_point("hp"), per_point("mp")
    per_hour = 3600 / a.secs
    lines = []
    w = lines.append
    w(f"Giả định: {a.secs:.0f} giây/trận (gồm đi tìm quái) → {per_hour:.0f} trận/giờ; hồi bằng `{hp_rate[1]}` "
      f"({hp_rate[2]} vàng/{hp_rate[3]} HP) và `{mp_rate[1]}` ({mp_rate[2]} vàng/{mp_rate[3]} MP). "
      f"Mẫu: {sim['samples_per_row']} trận mỗi dòng, quái bằng cấp pet (Δ=0), lệnh auto, chưa trang bị.\n")
    w("| Sao | Cấp | Thắng | Thua | Lượt | Mất HP | Mất MP | Vàng/trận | Hồi HP+MP/trận | Ròng/trận | Ròng/giờ | Trận lên cấp | Giờ lên cấp |")
    w("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
    table = []
    for r in sim["rows"]:
        if r["Delta"] != 0:
            continue
        star, L = r["Star"], r["Level"]
        cost_hp = r["HPLost"] * hp_rate[0]
        cost_mp = r["MPLost"] * mp_rate[0]
        cost = cost_hp + cost_mp
        net = r["Gold"] - cost
        tier = star - 1
        battles = xp_need(rules, tier, L) / r["XP"] if r["XP"] > 0 else None
        row = dict(star=star, L=L, win=r["Wins"] / r["Battles"], loss=r["Losses"] / r["Battles"], turns=r["Turns"],
                   hp=r["HPLost"] / r["MaxHP"], mp=r["MPLost"] / max(1, r["MaxMP"]), gold=r["Gold"], cost=cost,
                   cost_hp=cost_hp, cost_mp=cost_mp, net=net, battles=battles)
        table.append(row)
        b = f"{battles:.1f}" if battles else "—"
        h = f"{battles / per_hour:.2f}" if battles else "—"
        w(f"| {star}★ | {L} | {row['win']:.0%} | {row['loss']:.0%} | {row['turns']:.1f} | {row['hp']:.0%} | {row['mp']:.0%} | "
          f"{row['gold']:.0f} | {cost:.0f} ({cost_hp:.0f}+{cost_mp:.0f}) | {net:.0f} | {net * per_hour:.0f} | {b} | {h} |")
    # Chi phí chính theo mốc cấp.
    sk = load("data/skills/skills.json")
    sk = sk if isinstance(sk, dict) else {x["id"]: x for x in sk}
    sk = sk.get("skills", sk) if "skills" in sk and isinstance(sk.get("skills"), (dict, list)) else sk
    if isinstance(sk, list):
        sk = {x["id"]: x for x in sk}
    gear = load("data/gear/gear.json")
    w("\n**Chi phí lớn theo mốc** (vàng):\n")
    w("| Khoản | Giá | Ghi chú |")
    w("|---|---|---|")
    pr = shop_prices()
    for k, note in [("capture_seal", "bắt quái 1★ thường"), ("seal_one_star", "Phù Nhất Tinh"), ("seal_two_star", "Phù Nhị Tinh"),
                    *[(f"synthesis_soul{x}", f"mỗi lần ghép ra {n}★") for n, x in ((1, ""), (2, "_2"), (3, "_3"), (4, "_4"))],
                    *[(f"blessing_leaf{x}", f"tuỳ chọn khi ghép ra {n}★") for n, x in ((1, ""), (2, "_2"), (3, "_3"), (4, "_4"))], ("revive", "hồi sinh ngoài trận"),
                    ("town_scroll", "về thành")]:
        if k in pr:
            w(f"| `{k}` | {pr[k]} | {note} |")
    for lv in (1, 10, 20, 30, 40, 60):
        w(f"| Học kỹ năng cấp học {lv} | {20 + 10 * lv} | bậc 2 = ×3, bậc 3 = ×6 |")
    for s in gear["stars"]:
        enh = sum(s["enhance"]["gold_per_level"] * (p + 1) for p in range(10))
        w(f"| Rèn trang bị {s['star']}★ | {s['forge']['gold']} + nguyên liệu | cường hoá +0→+10: {enh} vàng + đá |")
    if a.md:
        open(a.md, "w").write("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
