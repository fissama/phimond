"""Build the two manifests and review images from the individual PNGs."""
import json
from PIL import Image, ImageDraw, ImageFont
from draw_ui import ROOT, catalog

GREEN = "#365D40"
BEIGE = "#DCC9A3"
NIGHT = "#121B24"
try:
    FONT = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 15)
except OSError:
    FONT = ImageFont.load_default(size=15)
NEAREST = Image.Resampling.NEAREST


def stretch(im, margins, size):
    left, top, right, bottom = margins
    result = Image.new("RGBA", size)
    def grid(w, h):
        return [0, left, w-right, w], [0, top, h-bottom, h]
    sx, sy = grid(*im.size)
    dx, dy = grid(*size)
    for row in range(3):
        for col in range(3):
            w = dx[col+1] - dx[col]
            h = dy[row+1] - dy[row]
            if w and h:
                part = im.crop((sx[col], sy[row], sx[col+1], sy[row+1]))
                result.paste(part.resize((w, h), NEAREST), (dx[col], dy[row]))
    return result


def show_frames(frames, review):
    widths = [245, 370, 545]
    rows = []
    for name, im, margins in frames:
        variants = []
        for factor in (1.15, 1.7, 2.65):
            w, h = im.size
            width = round(w * factor) if sum(margins[::2]) else w
            height = round(h * (1 + (factor-1)*.55)) if sum(margins[1::2]) else h
            variants.append(stretch(im, margins, (width, height)))
        rows.append((name, variants, max(v.height for v in variants)+30))
    board = Image.new("RGB", (sum(widths), sum(r[2] for r in rows)), NIGHT)
    pen = ImageDraw.Draw(board)
    y = 0
    for name, variants, height in rows:
        x = 0
        for i, (v, width) in enumerate(zip(variants, widths)):
            pen.text((x+5, y+1), f"{name}   {v.width} × {v.height}", "#E8DDBF", FONT)
            pen.rectangle((x+2, y+20, x+width-3, y+height-3), [GREEN, BEIGE, "#465463"][i])
            board.paste(v, (x+(width-v.width)//2, y+9+(height-v.height)//2), v)
            x += width
        y += height
    board.save(review/"frames-stretched.png")


def build(ui):
    root = ROOT if ui else ROOT.parent / "hdp-diorama"
    review = root / "review"
    review.mkdir(exist_ok=True)
    assets, frames = [], []
    columns, width, height = (4, 350, 148) if ui else (2, 540, 224)
    entries = list(catalog(ui))
    contact = Image.new("RGB", (width*columns, height*(len(entries)//columns)), NIGHT)
    pen = ImageDraw.Draw(contact)
    for i, (name, size, margins) in enumerate(entries):
        file = f"{name}/final.png"
        image = Image.open(root/file).convert("RGBA")
        source = name.replace("-2", "-1") if name.startswith("mark-quest-") else name
        raw = root/source/"raw-01.png"
        refs = [f"{source}/raw-01.png"] if raw.exists() else ["tools/draw_ui.py"]
        item = dict(id=name, kit=root.name, file=file, px=image.size, frame_px=image.size,
                    frames=1, approved=False, status="candidate", source_refs=refs)
        if ui:
            item.update(category="ui_sprite", ui_scale=3, logical_body=size, slice=margins,
                        pivot="center", tileable="none")
            if margins:
                frames.append((name, image.resize(size, NEAREST), margins))
        else:
            axis = "xy" if name.endswith("-top") or name.startswith("city-roof-tiles") else "x"
            item.update(category="tile", seamless=axis, world=[n/128 for n in size])
            repeat = Image.new("RGBA", (3*size[0], 2*size[1]))
            for x in range(3):
                for y in range(2):
                    repeat.paste(image, (x*size[0], y*size[1]))
            repeat.save(review/f"tile-3x2-{name}.png")
            repeat.crop((0, 0, 2*size[0], 2*size[1])).save(root/name/"seam-check.png")
        assets.append(item)
        x, y = (i%columns)*width, (i//columns)*height
        label = f"{name}   {image.width} × {image.height}"
        if ui:
            label += f"   ({size[0]} × {size[1]})"
        pen.text((x+6, y+4), label, "#E8DDBF", FONT)
        ratio = min((width//2-12)/image.width, (height-36)/image.height)
        if ui and ratio >= 1:
            ratio = min(3, int(ratio))
        small = image.resize(tuple(round(ratio*n) for n in image.size), NEAREST)
        for color in (GREEN, BEIGE):
            pen.rectangle((x+2, y+24, x+width//2-2, y+height-3), color)
            contact.paste(small, (x+(width//2-small.width)//2, y+11+(height-small.height)//2), small)
            x += width//2
    contact.save(review/"contact.png")
    if ui:
        show_frames(frames, review)
    else:
        sheet = Image.new("RGBA", (2048, sum(max(a[1][1], b[1][1])*2
                                              for a, b in zip(entries[::2], entries[1::2]))))
        y = 0
        for a, b in zip(entries[::2], entries[1::2]):
            for x, entry in enumerate((a, b)):
                sheet.paste(Image.open(root/entry[0]/"seam-check.png"), (x*1024, y))
            y += max(a[1][1], b[1][1])*2
        sheet.save(root/"seam-check.png")
    route = "PIL geometry and individually pixelated ImageGen icons" if ui else "Individual ImageGen textures, offset wrap and overlap quilting"
    manifest = dict(approved=False, status="candidate", route=route, assets=assets)
    (root/"manifest.json").write_text(json.dumps(manifest, indent=2)+"\n")


if __name__ == "__main__":
    build(True)
    build(False)
