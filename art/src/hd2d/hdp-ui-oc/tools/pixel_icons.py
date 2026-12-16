"""Key, reduce, and retouch each generated object at its own logical size."""
from PIL import Image, ImageDraw, ImageColor
import numpy as np
from draw_ui import ROOT, ROUND3, catalog, save, rule, CLEAR, IVORY, GOLD, LIGHT, UMBER

BASE = "20191B 4A3512 89602C C9A24A F0D48A E8DDBF FFF1C9"
JADE = "122F31 2F5A4E 378A74 70CCAA B6E8C7"
RED = "51171C 9E2B25 D54C34 FF9161"
SILVER = "141C30 393747 686873 989594 C6C3B6 E8DDBF"


def keyed(path):
    a = np.array(Image.open(path).convert("RGB")).astype(int)
    r, g, b = a.transpose(2, 0, 1)
    key = (r > g+50) & (b > g+35) & (b > r*.62)
    im = Image.fromarray(a.astype("uint8"))
    im.putalpha(Image.fromarray((~key).astype("uint8")*255))
    return im.crop(im.getbbox())


def reduce_colors(im, colors):
    palette = np.array([ImageColor.getrgb("#"+color) for color in colors.split()])
    a = np.array(im)
    distances = ((a[:, :, None, :3] - palette)**2).sum(axis=3)
    a[:, :, :3] = palette[distances.argmin(axis=2)]
    a[a[:, :, 3] == 0] = 0
    return Image.fromarray(a)


def title(source):
    im = Image.new("RGBA", (320, 56))
    pen = ImageDraw.Draw(im)
    for y in (10, 45):
        rule(pen, 320, y, 56)
    for right in (False, True):
        width = round(source.width*.131)
        x = source.width-width if right else 0
        curl = source.crop((x, 0, x+width, source.height))
        curl = reduce_colors(curl.resize((45, 48), Image.Resampling.NEAREST), BASE)
        for y in range(48):
            for x in range(45):
                if curl.getpixel((x, y))[:3] == (255, 241, 201) and (x < 11 if right else x > 33):
                    curl.putpixel((x, y), CLEAR)
        im.alpha_composite(curl, (272 if right else 3, 4))
    return im


def icon(name, size, source):
    if name == "area-title":
        return title(source)
    w, h = size
    colors = BASE
    if name == "mark-quest-active":
        colors = SILVER
    elif name.endswith("heal"):
        colors += " " + RED + " 31412C 67803A ACC052"
    elif name.endswith("service"):
        colors += " " + JADE
    marker = name.startswith("mark-quest-")
    target = (w-2, h-3 if marker else h-2)
    reduced = reduce_colors(source.resize(target, Image.Resampling.NEAREST), colors)
    im = Image.new("RGBA", size)
    im.paste(reduced, (1, 2 if name.endswith("-1") else 1))
    touch_up(name, im)
    return im


def touch_up(name, im):
    """Recover key glyphs and outlines lost when sampling to 6–10 visible pixels."""
    pen = ImageDraw.Draw(im)
    if name == "mm-npc-heal":
        pen.ellipse((1, 1, 6, 6), outline="#9E2B25")
        pen.rectangle((3, 2, 4, 5), IVORY)
        pen.rectangle((2, 3, 5, 4), IVORY)
    elif name == "npc-role-service":
        pen.ellipse((2, 2, 9, 9), "#122F31")
        pen.rectangle((5, 3, 6, 4), IVORY)
        for x in (3, 8):
            pen.line((x, 4, x, 5), IVORY)
        pen.line((5, 6, 6, 6), IVORY)
        pen.rectangle((4, 7, 7, 8), IVORY)
        pen.point((5, 7), "#FFF1C9")
    elif name == "npc-role-heal":
        pen.line([(1, 5), (2, 6), (3, 6), (4, 8)], "#ACC052")
        pen.line([(10, 5), (9, 6), (8, 6), (7, 8)], "#67803A")
        pen.point((5, 2), "#51171C")
        pen.point((5, 4), IVORY)
    elif name == "oc-corner":
        pen.line([(2, 10), (2, 7), (4, 5), (6, 4), (7, 2), (10, 2)], GOLD)
        pen.line([(2, 7), (4, 7), (5, 6), (5, 5), (4, 5)], LIGHT)
        pen.line([(6, 3), (7, 4), (8, 4), (8, 3)], UMBER)
        pen.point((2, 2), LIGHT)
        pen.point((3, 8), UMBER)
    elif name.startswith("mark-quest-"):
        # The bob is a whole-pixel translation. Keep the dot separated and round.
        y = 2 if name.endswith("-1") else 1
        silver = name.endswith("active")
        rim, body, glint = ("#141C30", "#989594", "#E8DDBF") if silver else (UMBER, GOLD, LIGHT)
        pen.rectangle((1, y+11, 10, y+16), CLEAR)
        pen.ellipse((3, y+12, 8, y+16), body, rim)
        pen.line((4, y+13, 5, y+13), glint)
        if "done" in name:
            pen.line([(4, y+8), (4, y+10), (7, y+10), (7, y+8)], rim)
            pen.rectangle((5, y+8, 6, y+9), body)
            pen.line([(3, y+4), (4, y+3), (6, y+3), (6, y+5), (5, y+6)], rim)
        else:
            for row in range(11):
                inset = min(2, row//4)
                pen.rectangle((1, y+row, 1+inset, y+row), CLEAR)
                pen.rectangle((10-inset, y+row, 10, y+row), CLEAR)
                for x in range(3+inset, 9-inset):
                    if im.getpixel((x, y+row))[3] == 0:
                        pen.point((x, y+row), body)
                pen.point((2+inset, y+row), rim)
                pen.point((9-inset, y+row), rim)
                if 1 <= row < 7:
                    pen.point((3+inset, y+row), glint)
            pen.line((2, y, 9, y), rim)
            pen.line((4, y+10, 7, y+10), rim)


if __name__ == "__main__":
    for name, size, _ in catalog():
        if name in ROUND3:
            continue
        source_id = name.replace("-2", "-1") if name.startswith("mark-quest-") else name
        path = ROOT / source_id / "raw-01.png"
        if path.exists():
            save(name, icon(name, size, keyed(path)))
