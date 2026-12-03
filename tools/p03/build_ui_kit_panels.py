#!/usr/bin/env python3
"""P03-UK: ghép khung bảng `uk-panel` với 4 nền lặp thành khung 9-slice có nền.

Kết quả `uk-panel-<nền>/final.png` (cỡ logic 152×152, ×3): góc/cạnh là khung đồng-vàng, tâm đúng
một ô nền 128×128 nên CSS `border-image-repeat: repeat` lặp liền mạch. Nền chỉ phủ từ đường
viền vào trong (bỏ 2 px logic ngoài cùng) để không lộ nền ra ngoài khung.

Chạy: python3 tools/p03/build_ui_kit_panels.py  (rồi chạy tools/p01/sync_client_assets.py)
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "art/src/hd2d/p03-ui-kit"
S = 3  # ui_scale
B = 12 * S  # viền khung (slice)
T = 128 * S  # một ô nền lặp
SURFACES = ["leather", "parchment", "jade", "night"]


def nine(img: Image.Image, sl: int, W: int, H: int) -> Image.Image:
    """Kéo khung 9-slice tới W×H bằng nearest (cạnh đều nên kéo không lộ)."""
    w, h = img.size
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cx, cy = W - 2 * sl, H - 2 * sl

    def put(box, size, at):
        out.alpha_composite(img.crop(box).resize(size, Image.NEAREST), at)

    put((0, 0, sl, sl), (sl, sl), (0, 0))
    put((w - sl, 0, w, sl), (sl, sl), (W - sl, 0))
    put((0, h - sl, sl, h), (sl, sl), (0, H - sl))
    put((w - sl, h - sl, w, h), (sl, sl), (W - sl, H - sl))
    put((sl, 0, w - sl, sl), (cx, sl), (sl, 0))
    put((sl, h - sl, w - sl, h), (cx, sl), (sl, H - sl))
    put((0, sl, sl, h - sl), (sl, cy), (0, sl))
    put((w - sl, sl, w, h - sl), (sl, cy), (W - sl, sl))
    return out


def main() -> None:
    W = T + 2 * B
    frame = nine(Image.open(KIT / "uk-panel/final.png").convert("RGBA"), B, W, W)
    manifest = json.loads((KIT / "manifest.json").read_text())
    assets = manifest.get("assets", manifest)
    ids = {a["id"] for a in assets} if isinstance(assets, list) else set(assets)
    for s in SURFACES:
        tile = Image.open(KIT / f"uk-surface-{s}/final.png").convert("RGBA")
        bg = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        for x in range(B - T, W, T):
            for y in range(B - T, W, T):
                bg.paste(tile, (x, y))
        mask = Image.new("L", (W, W), 0)
        mask.paste(255, (2 * S, 2 * S, W - 2 * S, W - 2 * S))
        out = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        out.paste(bg, (0, 0), mask)
        out.alpha_composite(frame)
        aid = f"uk-panel-{s}"
        (KIT / aid).mkdir(exist_ok=True)
        out.save(KIT / aid / "final.png")
        if aid not in ids and isinstance(assets, list):
            assets.append({
                "id": aid, "logical_body": [W // S, W // S], "slice": [B, B, B, B], "tileable": "none", "frames": 1,
                "category": "ui_9slice", "kit": "p03-ui-kit", "file": f"{aid}/final.png", "px": [W, W], "frame_px": [W, W],
                "pivot": "center", "ui_scale": S,
                "source_refs": ["art/src/hd2d/p03-ui-kit/uk-panel/final.png", f"art/src/hd2d/p03-ui-kit/uk-surface-{s}/final.png"],
                "notes": "Ghép bằng tools/p03/build_ui_kit_panels.py; tâm đúng 1 ô nền để border-image-repeat lặp liền.",
                "approved": True, "status": "approved", "approved_by": "claude 2026-12-03 (owner-delegated)",
            })
    (KIT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n")
    print(f"ok: {len(SURFACES)} khung có nền {W}×{W}")


if __name__ == "__main__":
    main()
