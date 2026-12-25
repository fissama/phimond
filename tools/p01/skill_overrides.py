#!/usr/bin/env python3
"""Chỉnh kỹ năng theo quyết định owner 2026-12-23, áp SAU dữ liệu P11/P13 (apply_p11_p13.py gọi lại hàm này).

- Chiêu nhẹ khởi đầu (Cường kích, 6 Linh kích hệ): 3 MP, 1.10× (trước 8–10 MP, 1.20×). Giữ trên 1.00× vì đòn thường
  là 1.00×ATK và 0 MP.
- Thuẫn kích: chiêu nhẹ vật lý 1.30×Thủ, cho 22 loài có Thủ gốc cao hơn cả Công lẫn Phép.
- Địa chấn (owner 2026-12-25): dòng đánh cả đàn theo Thủ cho đúng 22 loài đó, hồi chiêu/cấp học như dòng Càn quét,
  tốn 14/19/26 MP.
Chạy riêng: python3 tools/p01/skill_overrides.py  (chạy lại nhiều lần cho kết quả giống nhau)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIGHT = ["strike"] + [f"bolt_{e}" for e in ("fire", "water", "wind", "earth", "light", "dark")]
LIGHT_MP, LIGHT_PM = 3, 1100
BASH, BASH_PM = "shield_bash", 1300
# id, chiêu gốc, tên, phần nghìn × Thủ, MP (thấp hơn dòng Càn quét: pet thủ Lv 20 chỉ có ~59 MP, phải đánh được 3 lần)
QUAKES = [("quake", "sweep", "Địa chấn", 900, 14), ("quake_advanced", "sweep_advanced", "Địa chấn cao cấp", 1250, 19),
          ("quake_super", "sweep_super", "Địa chấn siêu cấp", 1600, 26)]


def apply(skills: dict, species: dict) -> None:
    for i in LIGHT:
        s = skills[i]
        s["mp"], s["power_pm"] = LIGHT_MP, LIGHT_PM
        s["description"] = s["description"].replace("1.20×", "1.10×")
    skills[BASH] = {
        **skills["strike"], "id": BASH, "name": "Thuẫn kích", "description": f"Một địch, {BASH_PM / 1000:.2f}×DEF; không hiệu ứng phụ.",
        "functions": ["tank"], "power_pm": BASH_PM, "effect": {"scale": "def"}, "source": "Owner 2026-12-23 (phimond_authored)",
    }
    for i, src, name, pm, mp in QUAKES:
        skills[i] = {
            **skills[src], "id": i, "name": name, "functions": ["tank"], "power_pm": pm, "mp": mp, "effect": {"scale": "def"},
            "description": f"Đánh tất cả địch; mỗi mục tiêu {pm / 1000:.2f}×DEF, trúng và bạo kích tính riêng.",
            "source": "Owner 2026-12-25 (phimond_authored)",
        }
    skills["counter"]["description"] = skills["counter"]["description"].replace("0.50×ATK sau", "0.50×(ATK hoặc DEF, lấy số cao hơn) sau")
    mine = [BASH] + [q[0] for q in QUAKES]
    for sp in species.values():
        b = sp["base"]
        own = [k for k in sp["skills"] if k not in mine]
        sp["skills"] = mine + own if max(b["atk"], b["mag"]) < b["def"] else own


if __name__ == "__main__":
    ps, pk = ROOT / "data/pets/species.json", ROOT / "data/skills/skills.json"
    species, skills = json.loads(ps.read_text()), json.loads(pk.read_text())
    apply(skills, species)
    ps.write_text(json.dumps(species, ensure_ascii=False, indent=1) + "\n")
    pk.write_text(json.dumps(skills, ensure_ascii=False, indent=1) + "\n")
    print("skills", len(skills), "loài có Thuẫn kích:", sum(BASH in s["skills"] for s in species.values()))
