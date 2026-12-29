#!/usr/bin/env python3
"""Chép art Căn Mạch Linh Viên đã duyệt từ art/src/hd2d/garden-{a,b,c,d} vào apps/client/public/hd2d/garden/.

Chạy:  python3 tools/garden/install_garden_art.py          # chép (giữ nguyên pixel, chỉ đổi tên file)
       python3 tools/garden/install_garden_art.py --check  # chỉ kiểm: thiếu/lệch thì báo lỗi

Chỉ chép asset có `approved: true` trong manifest; tên file runtime = id asset (vd `cr-bac-ha.png`).
Art vòng 2 (lô garden-e, đề bài docs/garden/ART-BRIEF-v2.md): asset nào đã duyệt thì chép và ghi id vào
apps/client/src/garden/art-v2.gen.ts để client dùng; chưa duyệt thì client vẽ tạm bằng canvas.
Bản build tự băm tên và thêm WebP (apps/client/vite-hash-public.ts) như mọi ảnh trong public/hd2d.
"""
import hashlib
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "art/src/hd2d"
OUT = ROOT / "apps/client/public/hd2d/garden"
GEN = ROOT / "apps/client/src/garden/art-v2.gen.ts"
# Id art vòng 2 client biết dùng (docs/garden/ART-BRIEF-v2.md); id khác trong garden-e bị từ chối.
V2_IDS = [
    "bubble-ripe", "bubble-pest",
    "gd-tier-plaque-v2-shallow", "gd-tier-plaque-v2-deep", "gd-tier-plaque-v2-abyss",
    "gd-well-mouth", "gd-lock-roots", "gd-lock-board", "gd-band-shallow-deep", "gd-band-deep-abyss",
    "gd-seal-gate-v2", "icon-tend",
]
# Lô garden-g (docs/garden/ART-BRIEF-v3.md): chỉ cài asset đã có chỗ dùng; thêm id vào đây khi task cần (PLAN-v3).
G_IDS = ["gd-board-orders", "gd-board-slip", "gd-stamp-done"] + [f"gd-tide-emblem-{f}" for f in "HFDRNT"]
# Lô garden-h (docs/garden/ART-BRIEF-v3h.md): đồ trang trí cảnh.
H_IDS = ["gd-prop-shallow-mushrooms", "gd-prop-shallow-tools", "gd-prop-shallow-dew", "gd-vein-glow", "gd-prop-deep-bucket", "gd-prop-deep-lantern", "gd-prop-deep-crystal", "gd-prop-deep-chest", "gd-firefly"]
# Kit khung giao diện vườn (lô garden-f, docs/garden/ART-BRIEF-v2b.md). Ảnh nhiều trạng thái được cắt thành từng file
# `<id>-<trạng thái>.png` (CSS border-image không cắt được một phần ảnh): (hướng xếp khung, tên trạng thái).
UI_IDS = [
    "gd-ui-sheet", "gd-ui-sheet-title", "gd-ui-panel", "gd-ui-card", "gd-ui-card-ready", "gd-ui-card-locked",
    "gd-ui-btn", "gd-ui-btn-primary", "gd-ui-side", "gd-ui-topbar", "gd-ui-xpbar", "gd-ui-xpbar-fill",
    "gd-ui-hint", "gd-ui-badge", "gd-ui-close",
]
UI_FRAMES = {
    "gd-ui-btn": ("v", ["normal", "pressed", "disabled"]),
    "gd-ui-btn-primary": ("v", ["normal", "pressed", "disabled"]),
    "gd-ui-side": ("h", ["normal", "on", "ready"]),
    "gd-ui-close": ("h", ["normal", "pressed"]),
}

# (thư mục batch, id asset, đường dẫn nguồn trong batch). Garden-b lấy toàn bộ cây + chậu từ manifest.
FIXED = [
    ("garden-a", i, f"{i}/final.png") for i in [
        "gd-wall-soil-01", "gd-wall-soil-02", "gd-wall-soil-03", "gd-ledge-mid-01", "gd-ledge-mid-02",
        "gd-pillar-01", "gd-pillar-02", "gd-lantern-lit", "gd-lantern-unlit", "gd-shadow-pot",
        "gd-shadow-crop-small", "gd-decor-07", "gd-decor-08"]
] + [
    ("garden-c", "seeds", "seeds/final.png"),
    ("garden-c", "bubble-thirsty", "bubble-thirsty/final.png"),
    ("garden-c", "fx-seat", "fx-seat/final.png"),
    ("garden-c", "fx-big", "fx-big/final.png"),
] + [
    ("garden-d", i, f"{i}/final.png") for i in [
        "gd-wall-deep-01", "gd-wall-deep-02", "gd-wall-deep-03", "gd-wall-abyss-01", "gd-wall-abyss-02",
        "gd-wall-abyss-03", "gd-ledge-deep-01", "gd-ledge-deep-02", "gd-ledge-abyss-01", "gd-ledge-abyss-02",
        "gd-backdrop-far-deep", "gd-backdrop-far-abyss", "gd-tier-plaque-blank-shallow",
        "gd-tier-plaque-blank-deep", "gd-tier-plaque-blank-abyss", "gd-slot-locked-shallow",
        "gd-slot-locked-deep", "gd-slot-locked-abyss", "gd-slot-dig-spot", "gd-tier-lock-cover",
        "gd-seal-gate", "gd-transition-roots", "bug-bite-overlay", "bug-drop-icon"]
] + [
    ("garden-d", "bugs", "bugs/bugs.png"),
    ("garden-d", "mutation-aura", "mutation-aura/mutation-aura.png"),
    ("garden-d", "icons", "icons.png"),
]


def approved_ids(batch):
    m = json.loads((ART / batch / "manifest.json").read_text(encoding="utf-8"))
    ok = set()
    for a in m.get("assets", []):
        if a.get("approved") is True:
            ok.add(a["id"])
    return ok


def plan():
    items = []
    b = json.loads((ART / "garden-b/manifest.json").read_text(encoding="utf-8"))
    for a in b["assets"]:
        if a.get("approved") is True:
            items.append((ART / "garden-b" / a["file"], a["id"]))
    ok = {batch: approved_ids(batch) for batch in ("garden-a", "garden-c", "garden-d")}
    missing = []
    for batch, aid, src in FIXED:
        if aid not in ok[batch] and not (batch == "garden-c" and aid == "fx-seat"):
            missing.append(f"{batch}/{aid} chưa duyệt")
            continue
        items.append((ART / batch / src, aid))
    return items, missing


def plan_v2():
    """Asset vòng 2 đã duyệt trong garden-e: [(nguồn, id)] theo thứ tự V2_IDS."""
    got = {}
    for batch, ids in (("garden-e", V2_IDS), ("garden-g", None), ("garden-h", None)):
        man = ART / batch / "manifest.json"
        if not man.exists():
            continue
        m = json.loads(man.read_text(encoding="utf-8"))
        for a in m.get("assets", []):
            if a.get("approved") is not True:
                continue
            if ids is None:  # garden-g/h: id ngoài G_IDS/H_IDS là chưa cần cài, bỏ qua
                if a["id"] not in (G_IDS if batch == "garden-g" else H_IDS):
                    continue
            elif a["id"] not in ids:
                sys.exit(f"{batch}/{a['id']}: id lạ, xem V2_IDS trong {Path(__file__).name}")
            got[a["id"]] = ART / batch / a["file"]
    return [(got[i], i) for i in V2_IDS + G_IDS + H_IDS if i in got]


def plan_ui():
    """Kit khung UI đã duyệt trong garden-f: [(nguồn, id runtime, ô cắt hoặc None)]."""
    man = ART / "garden-f/manifest.json"
    if not man.exists():
        return []
    m = json.loads(man.read_text(encoding="utf-8"))
    got = {}
    for a in m.get("assets", []):
        if a.get("approved") is not True:
            continue
        if a["id"] not in UI_IDS:
            sys.exit(f"garden-f/{a['id']}: id lạ, xem UI_IDS trong {Path(__file__).name}")
        got[a["id"]] = (ART / "garden-f" / a["file"], a.get("cell_px"))
    out = []
    for aid in UI_IDS:
        if aid not in got:
            continue
        src, cell = got[aid]
        if aid not in UI_FRAMES:
            out.append((src, aid, None))
            continue
        axis, states = UI_FRAMES[aid]
        cw, ch = cell
        for k, st in enumerate(states):
            box = (0, k * ch, cw, (k + 1) * ch) if axis == "v" else (k * cw, 0, (k + 1) * cw, ch)
            out.append((src, f"{aid}-{st}", box))
    return out


def gen_text(ids):
    body = "".join(f"  '{i}',\n" for i in ids)
    return ("// SINH TỰ ĐỘNG bởi tools/garden/install_garden_art.py — đừng sửa tay.\n"
            "// Art vòng 2 + kit khung UI (docs/garden/ART-BRIEF-v2.md, ART-BRIEF-v2b.md) đã duyệt, cài vào public/hd2d/garden.\n"
            + (f"export const INSTALLED_V2: readonly string[] = [\n{body}];\n" if ids else "export const INSTALLED_V2: readonly string[] = [];\n"))


THUMB = 160  # ô ảnh thu nhỏ (px), 10 cột theo thứ tự roster (data/garden/crops.json)


def crop_thumbs():
    """Tấm ảnh thu nhỏ khung chín của 60 cây (cho túi hạt/sách, khỏi tải 60 atlas). Giữ pixel 1:1, chỉ thu nhỏ khi quá ô."""
    from PIL import Image  # Pillow: đã dùng trong các công cụ art khác của repo

    order = [c["id"] for c in json.loads((ROOT / "data/garden/crops.json").read_text(encoding="utf-8"))]
    cols = 10
    sheet = Image.new("RGBA", (cols * THUMB, ((len(order) + cols - 1) // cols) * THUMB), (0, 0, 0, 0))
    for i, cid in enumerate(order):
        atlas = Image.open(ART / "garden-b" / cid / "final.png").convert("RGBA")
        cell = atlas.crop((0, 2 * 192, 192, 3 * 192))  # hàng ripe, khung 0
        box = cell.getbbox() or (0, 0, 192, 192)
        spr = cell.crop(box)
        if spr.width > THUMB or spr.height > THUMB:
            k = min(THUMB / spr.width, THUMB / spr.height)
            spr = spr.resize((max(1, int(spr.width * k)), max(1, int(spr.height * k))), Image.NEAREST)
        x = (i % cols) * THUMB + (THUMB - spr.width) // 2
        y = (i // cols) * THUMB + THUMB - spr.height  # đặt đáy ô
        sheet.alpha_composite(spr, (x, y))
    return sheet


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main():
    items, missing = plan()
    if missing:
        sys.exit("thiếu duyệt: " + ", ".join(missing))
    check = "--check" in sys.argv
    bad = []
    v2 = plan_v2()
    ui = plan_ui()
    items = items + v2 + [(src, aid) for src, aid, box in ui if box is None]
    crops = [(src, aid, box) for src, aid, box in ui if box is not None]
    gen = gen_text([i for _, i in v2] + [aid for _, aid, _ in ui])
    if check:
        if not GEN.exists() or GEN.read_text(encoding="utf-8") != gen:
            bad.append(f"lệch {GEN.relative_to(ROOT)} (chạy lại install_garden_art.py)")
    else:
        GEN.write_text(gen, encoding="utf-8")
    for src, aid in items:
        dst = OUT / f"{aid}.png"
        if not src.exists():
            bad.append(f"thiếu nguồn {src.relative_to(ROOT)}")
            continue
        if check:
            if not dst.exists() or sha(dst) != sha(src):
                bad.append(f"lệch {dst.relative_to(ROOT)}")
        else:
            OUT.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dst)
    if crops:
        from PIL import Image

        for src, aid, box in crops:
            dst = OUT / f"{aid}.png"
            part = Image.open(src).convert("RGBA").crop(box)
            if check:
                if not dst.exists() or Image.open(dst).convert("RGBA").tobytes() != part.tobytes():
                    bad.append(f"lệch {dst.relative_to(ROOT)}")
            else:
                part.save(dst, "PNG", optimize=True)
    thumbs = crop_thumbs()
    tdst = OUT / "crop-thumbs.png"
    if check:
        from PIL import Image

        # So pixel (không so byte: mỗi bản Pillow nén PNG hơi khác).
        if not tdst.exists() or Image.open(tdst).convert("RGBA").tobytes() != thumbs.tobytes():
            bad.append(f"lệch {tdst.relative_to(ROOT)}")
    else:
        thumbs.save(tdst, "PNG", optimize=True)
    if bad:
        sys.exit("\n".join(bad))
    print(f"{'khớp' if check else 'đã chép'} {len(items) + len(crops)} ảnh vườn ({len(v2)} ảnh vòng 2, {len(ui)} ảnh khung UI) → {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
