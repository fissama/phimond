#!/usr/bin/env python3
"""Chỉnh kỹ năng theo quyết định owner 2026-12-23, áp SAU dữ liệu P11/P13 (apply_p11_p13.py gọi lại hàm này).

- Chiêu nhẹ khởi đầu (Cường kích, 6 Linh kích hệ): 3 MP, 1.10× (trước 8–10 MP, 1.20×). Giữ trên 1.00× vì đòn thường
  là 1.00×ATK và 0 MP.
- Thuẫn kích (mới): chiêu nhẹ vật lý tính theo Thủ, cho 22 loài thủ có Thủ gốc cao hơn cả Công lẫn Phép.
Chạy riêng: python3 tools/p01/skill_overrides.py  (chạy lại nhiều lần cho kết quả giống nhau)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIGHT = ["strike"] + [f"bolt_{e}" for e in ("fire", "water", "wind", "earth", "light", "dark")]
LIGHT_MP, LIGHT_PM = 3, 1100
BASH = "shield_bash"


def apply(skills: dict, species: dict) -> None:
    for i in LIGHT:
        s = skills[i]
        s["mp"], s["power_pm"] = LIGHT_MP, LIGHT_PM
        s["description"] = s["description"].replace("1.20×", "1.10×")
    skills[BASH] = {
        **skills["strike"], "id": BASH, "name": "Thuẫn kích", "description": "Một địch, 1.00×DEF; không hiệu ứng phụ.",
        "functions": ["tank"], "power_pm": 1000, "effect": {"scale": "def"}, "source": "Owner 2026-12-23 (phimond_authored)",
    }
    for sp in species.values():
        b = sp["base"]
        own = [k for k in sp["skills"] if k != BASH]
        sp["skills"] = [BASH] + own if max(b["atk"], b["mag"]) < b["def"] else own


if __name__ == "__main__":
    ps, pk = ROOT / "data/pets/species.json", ROOT / "data/skills/skills.json"
    species, skills = json.loads(ps.read_text()), json.loads(pk.read_text())
    apply(skills, species)
    ps.write_text(json.dumps(species, ensure_ascii=False, indent=1) + "\n")
    pk.write_text(json.dumps(skills, ensure_ascii=False, indent=1) + "\n")
    print("skills", len(skills), "loài có Thuẫn kích:", sum(BASH in s["skills"] for s in species.values()))
