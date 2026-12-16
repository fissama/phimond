"""Extended round 3 QA. Read only live manifest entries, never archived art."""
from hashlib import sha256
import json
import sys
import numpy as np
from PIL import Image
from draw_ui import ROOT, ROUND3, catalog, INK, WARM

seen = [{}, {}]
problems = []
frames = {"oc-frame": INK, "oc-frame-focus": INK, "oc-frame-thin": INK,
          "oc-dialog-frame": WARM, "oc-chat-frame": INK, "quest-tracker": (58, 46, 34, 204),
          "oc-minimap-frame": (0, 0, 0, 0)}
strips = {"city-roof-ridge", "cliff-forest-ledge", "city-wall-cap"}


def check(condition, message):
    if not condition:
        problems.append(message)


def brightness(a):
    rgb = a[a[:, :, 3] > 0, :3]
    return rgb.mean() if rgb.size else None


def check_texture(name, a, axis):
    h, w = a.shape[:2]
    center = brightness(a[h//4:3*h//4, w//4:3*w//4])
    check(set(np.unique(a[:, :, 3])) == ({0, 255} if name in strips else {255}), name+" alpha")
    for label, edge in zip("LRTB", (a[:, :4], a[:, -4:], a[:4], a[-4:])):
        level = brightness(edge)
        if level is not None:
            check(level >= .85*center, f"{name} {label} {level/center:.3f}")
    ratios = []
    for direction in axis:
        src = a if direction == "x" else a.transpose(1, 0, 2)
        mid = src.shape[1]//2
        seam = abs(src[:, 0]-src[:, -1]).mean()
        middle = abs(src[:, mid]-src[:, mid-1]).mean()
        region = np.abs(np.diff(src[:, mid//2:3*mid//2], axis=1)).mean()
        check(seam <= 1.5*min(middle, region), f"{name} {direction} {seam:.3f} vs {middle:.3f}/{region:.3f}")
        ratios.append(f"{direction} {seam:.2f}/{middle:.2f}")
    print(name, *ratios)


def check_ui(name, im, size, margins):
    logical = im.resize(size, Image.Resampling.NEAREST)
    check(logical.resize(im.size, Image.Resampling.NEAREST).tobytes() == im.tobytes(), name+" ×3")
    a = np.array(logical)
    mask = a[:, :, 3] > 0
    w, h = size
    if max(size) <= 64 and not margins and name != "oc-dialog-portrait":
        if name in ("oc-close", "oc-close-hover"):
            # A one-pixel X has only 20 lit pixels on a 16×16 canvas.
            y, x = np.indices((h, w))
            strokes = ((x == y) | (x+y == 15)) & (x >= 3) & (x <= 12)
            color = (240, 212, 138, 255) if name.endswith("hover") else (232, 221, 191, 255)
            check(np.array_equal(mask, strokes) and (a[mask] == color).all(), name+" strokes")
        else:
            check(mask.mean() >= .35, f"{name} coverage {mask.mean():.3f}")
        check(not (mask[[0, -1]].any() or mask[:, [0, -1]].any()), name+" padding")
    if name in frames:
        check(mask[0].any() and mask[-1].any() and mask[:, 0].any() and mask[:, -1].any(), name+" edges")
        left, top, right, bottom = margins
        check((a[top:h-bottom, left:w-right] == frames[name]).all(), name+" fill")
    if margins and name not in frames:
        if name in {"oc-tab", "oc-tab-active", "npc-plate", "oc-dialog-name",
                    "oc-dialog-choice-hover", "oc-row-select"}:
            check(mask[0].any() and mask[-1].any() and mask[:, 0].any() and mask[:, -1].any(), name+" extents")
            check(a[h//2, w//2, 3] == 204, name+" interior")
        elif name in {"oc-divider-h", "oc-dialog-choice"}:
            check(mask[:, 0].any() and mask[:, -1].any(), name+" horizontal ends")
        elif name in {"oc-divider-v", "oc-scroll-thumb"}:
            check(mask[0].any() and mask[-1].any(), name+" vertical ends")
    if name == "oc-dialog-portrait":
        check(not mask[12:-12, 12:-12].any(), name+" portrait")
    if name == "area-title":
        check(not mask[14:42, 60:260].any(), name+" title")
    if name == "oc-dialog-frame":
        check(np.array_equal(a[:4, 16:-16], a[-4:, 16:-16][::-1]), name+" continuous top")
    if name == "quest-tracker":
        for edge in (mask, mask[::-1]):
            check(set(edge.argmax(axis=0)) == {0, 1, 2}, name+" torn edge")
        wax = a[:, :, 3] == 255
        rows, cols = np.where(wax)
        check(wax.any() and (cols.min(), rows.min(), cols.max(), rows.max()) == (150, 2, 157, 9), name+" wax")
    if name in {"npc-role-main", "npc-role-side", "npc-role-shop"}:
        check(len(np.unique(a[mask], axis=0)) <= 5, name+" five-color limit")
    if name.startswith(("mark-quest", "npc-role", "mm-")) or name in ("oc-corner", "area-title", "quest-tracker"):
        check(len(logical.getcolors(65536)) <= 16, name+" palette")


def verify(ui):
    root = ROOT if ui else ROOT.parent/"hdp-diorama"
    manifest = json.loads((root/"manifest.json").read_text())
    assets = {item["id"]: item for item in manifest["assets"]}
    expected = list(catalog(ui))
    check(len(manifest["assets"]) == len(assets) == (52 if ui else 16), "count")
    check({p.parent.name for p in root.glob("*/final.png")} == set(assets), "inventory")
    for name, size, margins in expected:
        item = assets[name]
        approved = name not in ROUND3
        status = "approved" if approved else "candidate"
        check(item["file"] == f"{name}/final.png" and item["status"] == status
              and item["approved"] is approved, name+" metadata")
        im = Image.open(root/item["file"])
        check(im.mode == "RGBA" and im.size == tuple(item["px"]) == tuple(n*(3 if ui else 1) for n in size), name+" size")
        check(im.getbbox() and set(np.unique(np.array(im)[:, :, 3])) <= {0, 204, 255}, name+" alpha")
        for index, sample in enumerate((im, im.resize((16, 16), Image.Resampling.BOX))):
            digest = sha256(sample.tobytes()).hexdigest()
            check(digest not in seen[index], f"{name} duplicate {seen[index].get(digest)}")
            seen[index][digest] = name
        if ui:
            check(item["category"] == "ui_sprite" and item["ui_scale"] == 3 and item["slice"] == margins
                  and tuple(item["logical_body"]) == size, name+" UI")
            check_ui(name, im, size, margins)
        else:
            axis = "xy" if name.endswith("-top") or name.startswith("city-roof-tiles") else "x"
            check(item["category"] == "tile" and item["world"] == [n/128 for n in size]
                  and item["seamless"] == axis, name+" tile")
            check_texture(name, np.array(im, dtype=float), axis)
    print(root.name, len(assets), "asset")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] not in ("hdp-ui-oc", "hdp-diorama"):
        sys.exit("Expected hdp-ui-oc or hdp-diorama")
    for ui in (False, True):
        if len(sys.argv) == 1 or sys.argv[1] == ("hdp-ui-oc" if ui else "hdp-diorama"):
            verify(ui)
    for issue in problems:
        print(issue)
    print("LỖI", len(problems))
    sys.exit(bool(problems))
