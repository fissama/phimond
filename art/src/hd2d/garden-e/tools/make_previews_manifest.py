#!/usr/bin/env python3
"""Render review previews on approved garden walls and build a review-only manifest."""
import hashlib, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[5]
E = ROOT / "art/src/hd2d/garden-e"
GARDEN = ROOT / "art/src/hd2d"
IDS = [
    "bubble-ripe", "bubble-pest", "gd-tier-plaque-v2-shallow", "gd-tier-plaque-v2-deep",
    "gd-tier-plaque-v2-abyss", "gd-well-mouth", "gd-lock-roots", "gd-lock-board",
    "gd-band-shallow-deep", "gd-band-deep-abyss", "gd-seal-gate-v2", "icon-tend",
]
META = {
    "bubble-ripe": ("status-bubble", [256,64], [64,64], [32,60], "shallow", "Four-frame ripe harvest bubble; gold rim, fruit basket, sparkles."),
    "bubble-pest": ("status-bubble", [256,64], [64,64], [32,60], "shallow", "Four-frame pest bubble; red-orange rim, side-view caterpillar and bitten leaf."),
    "gd-tier-plaque-v2-shallow": ("tier-plaque", [192,64], None, [96,32], "shallow", "Blank dark walnut tier plaque with warm root/bronze frame."),
    "gd-tier-plaque-v2-deep": ("tier-plaque", [192,64], None, [96,32], "deep", "Blank dark inset plaque in mossy stone and oxidized bronze."),
    "gd-tier-plaque-v2-abyss": ("tier-plaque", [192,64], None, [96,32], "abyss", "Blank navy inset plaque with subtle violet/cyan border veins."),
    "gd-well-mouth": ("scene-overlay", [640,240], None, [320,0], "shallow", "Bottom-up stone well rim, descending rope/bucket and pixel light shaft."),
    "gd-lock-roots": ("tile", [384,300], None, [192,150], "deep", "Horizontally tileable braided neutral-brown root curtain for a locked tier."),
    "gd-lock-board": ("signboard", [560,120], None, [280,60], "deep", "Blank hanging dark wooden condition board with ropes and bronze nails."),
    "gd-band-shallow-deep": ("transition-band", [512,128], None, [256,64], "shallow", "Seamless soil-to-moss-rock strip with crossing root."),
    "gd-band-deep-abyss": ("transition-band", [512,128], None, [256,64], "deep", "Seamless moss-rock-to-indigo-abyss strip with thin spirit veins."),
    "gd-seal-gate-v2": ("animation-atlas", [2560,960], [640,320], [320,316], "deep", "Large 4x3 sealed gate atlas; four sealed idle frames and eight breaking frames."),
    "icon-tend": ("ui-icon", [48,48], None, [24,24], "shallow", "One-tap garden care icon with watering can, sickle and spirit sparkles."),
}

def wall(zone):
    name = {"shallow":"gd-wall-soil-01", "deep":"gd-wall-deep-01", "abyss":"gd-wall-abyss-01"}[zone]
    return Image.open(GARDEN / ("garden-a" if zone == "shallow" else "garden-d") / name / "final.png").convert("RGBA")

def fill_wall(size, zone):
    base = Image.new("RGBA", size, (25,24,25,255)); t = wall(zone)
    for y in range(0,size[1],t.height):
        for x in range(0,size[0],t.width):
            base.alpha_composite(t.crop((0,0,min(t.width,size[0]-x),min(t.height,size[1]-y))), (x,y))
    return base

def up2(im): return im.resize((im.width*2, im.height*2), Image.Resampling.NEAREST)

def preview(id_):
    d=E/id_; art=Image.open(d/"final.png").convert("RGBA")
    if id_ in ("gd-lock-roots", "gd-band-shallow-deep", "gd-band-deep-abyss"):
        reps=5 if id_=="gd-lock-roots" else 3
        logical=Image.new("RGBA", (art.width*reps,art.height), (24,23,24,255))
        if "band-" in id_:
            top=wall("shallow" if id_.endswith("shallow-deep") else "deep")
            bot=wall("deep" if id_.endswith("shallow-deep") else "abyss")
            for x in range(0,logical.width,top.width):
                logical.alpha_composite(top.crop((0,0,min(top.width,logical.width-x),64)), (x,0))
                logical.alpha_composite(bot.crop((0,0,min(bot.width,logical.width-x),64)), (x,64))
        else:
            back=wall("deep")
            for y in range(0,logical.height,back.height):
                for x in range(0,logical.width,back.width):
                    logical.alpha_composite(back.crop((0,0,min(back.width,logical.width-x),min(back.height,logical.height-y))), (x,y))
        for i in range(reps): logical.alpha_composite(art,(i*art.width,0))
        return up2(logical)
    if id_ == "gd-seal-gate-v2":
        logical=fill_wall(art.size,"deep"); logical.alpha_composite(art,(0,0)); return up2(logical)
    if id_ == "gd-well-mouth":
        logical=fill_wall(art.size,"shallow"); logical.alpha_composite(art,(0,0)); return up2(logical)
    if id_ == "gd-lock-board":
        logical=fill_wall((720,220),"deep"); logical.alpha_composite(art,((720-art.width)//2,50)); return up2(logical)
    if id_.startswith("gd-tier-plaque"):
        logical=fill_wall((384,128),META[id_][4]); logical.alpha_composite(art,((384-art.width)//2,(128-art.height)//2)); return up2(logical)
    if id_ in ("bubble-ripe","bubble-pest"):
        logical=fill_wall((384,160),"shallow"); logical.alpha_composite(art,((384-art.width)//2,42)); return up2(logical)
    if id_ == "icon-tend":
        logical=fill_wall((96,96),"shallow"); logical.alpha_composite(art,((96-art.width)//2,(96-art.height)//2)); return up2(logical)
    raise ValueError(id_)

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()

def main():
    assets=[]; thumbs=[]
    for id_ in IDS:
        d=E/id_; img=preview(id_); img.save(d/"preview.png", optimize=True)
        qa=json.loads((d/"qa.json").read_text())
        category,px,cell,anchor,zone,notes=META[id_]
        ok=qa.get("all_pass",False)
        e={"id":id_,"category":category,"file":f"{id_}/final.png","px":px,
           "cell_px":cell,"anchor":anchor,"approved":False,
           "status":"ready_for_claude_review" if ok else "blocked",
           "notes":notes,"qa_file":f"{id_}/qa.json","prompt_file":f"{id_}/prompt.md",
           "preview_file":f"{id_}/preview.png","sha256":sha(d/"final.png"),
           "all_checks_pass":bool(ok)}
        anim=d/"anim.json"
        if anim.exists(): e["anim_file"]=f"{id_}/anim.json"
        if not ok: e["blocker"]="One or more QA checks failed; see qa.json."
        assets.append(e)
        thumb=img.copy(); thumb.thumbnail((360,180),Image.Resampling.NEAREST)
        cellim=Image.new("RGBA",(380,216),(25,25,28,255));cellim.alpha_composite(thumb,((380-thumb.width)//2,4))
        ImageDraw.Draw(cellim).text((8,190),id_,fill=(235,226,206,255),font=ImageFont.load_default())
        thumbs.append(cellim)
        (d/"review.md").write_text(f"# {id_} — candidate review\n\nPreview is composited on the approved {zone} wall at 2×. This is a candidate; `approved:false`.\n\nQA: {'PASS' if ok else 'FAIL'}; see `qa.json` for measurements.\n")
    manifest={"batch":"garden-e","status":"ready_for_claude_review","approved":False,
              "assets":assets,"last_updated":"2026-11-25"}
    (E/"manifest.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n")
    sheet=Image.new("RGBA",(4*380,3*216),(18,18,21,255))
    for i,im in enumerate(thumbs): sheet.alpha_composite(im,((i%4)*380,(i//4)*216))
    sheet.save(E/"contact-sheet.png",optimize=True)
    print(f"garden-e: {len(assets)} assets, ready={sum(a['status']=='ready_for_claude_review' for a in assets)}, blocked={sum(a['status']=='blocked' for a in assets)}")

if __name__=="__main__": main()
