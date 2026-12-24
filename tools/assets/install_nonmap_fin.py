#!/usr/bin/env python3
"""Cài lô nonmap-fin (icon kỹ năng, chân dung, hiệu ứng tộc, idle NPC, lính gác) vào client.

Chạy từ gốc repo (cần Pillow):  python3 tools/assets/install_nonmap_fin.py
Nguồn: art/src/hd2d/nonmap-fin/*.png — chỉ cài khi tools/check.py của lô báo LỖI 0. Chạy lại cho cùng kết quả.
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art/src/hd2d/nonmap-fin"
PUB = ROOT / "apps/client/public"


def dump(p: Path, j: dict) -> None:
    p.write_text(json.dumps(j, indent=1, ensure_ascii=False))


def main() -> None:
    if subprocess.run([sys.executable, str(SRC / "tools/check.py"), "all"]).returncode:
        sys.exit("Lô chưa đạt kiểm tra, không cài.")
    ui, hd = json.loads((PUB / "ui/ui.json").read_text()), json.loads((PUB / "hd2d/assets.json").read_text())
    n = {"ui": 0, "hd2d": 0, "battle": 0}
    for f in sorted(SRC.glob("*.png")):
        k = f.stem
        d = "ui" if k.startswith(("skill_", "bust-")) else "battle" if k.startswith("fx-") else "hd2d"
        shutil.copyfile(f, PUB / d / f.name)
        n[d] += 1
        if d == "ui":
            ui[k] = {"px": list(Image.open(f).size), "slice": None}
        elif k.endswith(".idle"):
            hd[k[:-5]]["idle_frames"] = Image.open(f).width // 192
    dump(PUB / "ui/ui.json", ui)
    dump(PUB / "hd2d/assets.json", hd)
    print("Đã cài", n)


if __name__ == "__main__":
    main()
