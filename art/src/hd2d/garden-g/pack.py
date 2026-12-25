#!/usr/bin/env python3
"""Cut ImageGen sources into Garden G candidates and build review images."""
from pathlib import Path
import hashlib
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent
ART = OUT.parent
NN = Image.Resampling.NEAREST
INSET = (48, 24, 48, 24)
P = "gd-tide-emblem-"
I = "gd-ico-"
ASSETS = {
    "gd-board-orders": ("A", "boards", [(0, 0, 627, 627)], (288, 224), "Bảng đơn treo bằng hai dây rễ, có ba giấy trắng ghim đồng và một cụm lá."),
    "gd-board-slip": ("A", "slips-v2", [(0, 0, 768, 1024), (768, 0, 1536, 1024)], (64, 80), "Hai trạng thái giấy trắng cùng chốt đồng, khung đủ hàng có viền vàng và hai điểm sáng."),
    "gd-stamp-done": ("A", "boards", [(627, 627, 1254, 1254)], (64, 48), "Dấu lá và vòng mực đỏ son trên nền trong suốt."),
    "gd-tide-plaque": ("B", "plaque", [(0, 0, 2172, 724)], (256, 64), "Biển gỗ sẫm, hai đầu bọc đồng và rễ, sóng xanh ngọc chạy sát đáy."),
    "fx-tide-pot": ("B", "waves", [], (96, 96), "Sáu pha gợn sóng quanh miệng chậu, lõi trong suốt."),
    "gd-board-ranking": ("C", "boards", [(627, 0, 1254, 627)], (224, 192), "Bảng hơi nghiêng, có vòng rễ trên đỉnh và năm rãnh ngang chìm."),
    "gd-rank-medal": ("C", "states", [(0,450,440,840),(440,450,800,840),(800,450,1254,840)], (32, 32), "Ba huy hiệu lá cùng hình, lần lượt vàng, bạc, đồng."),
}
EMBLEMS = [
    ("H", "Thảo · lá xanh thon có gân sáng."),
    ("F", "Hoa · năm cánh hồng cam."),
    ("D", "Quả · quả tròn đỏ, cuống và lá."),
    ("R", "Củ · củ nâu vàng có rễ râu."),
    ("N", "Nấm · mũ tím nhạt có chấm."),
    ("T", "Tinh thể · ba mũi tinh thể lam, cạnh sáng lạnh."),
]
SOCIAL = [
    ("neighbors", "Hai sợi rễ nối thành vòng, chấm hổ phách tại mối nối."),
    ("visit-water", "Gáo gỗ nghiêng và giọt nước xanh ở đầu gáo."),
    ("visit-pest", "Kẹp tre giữ một con sâu xanh nhỏ."),
    ("visit-grab", "Bàn tay rễ ngửa đỡ bên dưới một quả đỏ đang rơi."),
    ("gift", "Gói hạt giấy dó buộc dây, lá xanh làm nơ."),
]
GRID = [(418*x,627*y,418*(x+1),627*(y+1)) for y in range(2) for x in range(3)]
ASSETS["fx-tide-pot"][2].extend(GRID)
for (label, desc), box in zip(EMBLEMS, GRID):
    ASSETS[P + label] = ("B","emblems",[box],(32,32),desc)
for (label, desc), box in zip(SOCIAL, GRID):
    ASSETS[I + label] = ("D","social",[box],(32,32),desc)

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")

def font(size, bold=False):
    face = "Arial Bold.ttf" if bold else "Arial.ttf"
    return ImageFont.truetype(f"/System/Library/Fonts/Supplemental/{face}",size)

def sprite(sheet, box, threshold):
    data = np.array(sheet.crop(box))
    opaque = data[...,3] >= threshold
    data[...,3] = opaque * 255
    data[~opaque] = 0
    tile = Image.fromarray(data)
    bounds = tile.getbbox()
    assert bounds is not None, box
    return tile.crop(bounds), [bounds[i]+box[i%2] for i in range(4)]

def png_palette(image, limit, *, reserve_jade=False):
    a = np.array(image)
    keep = a[...,3] == 255
    rgb = a[...,:3].astype(np.int16)
    jade = (rgb[...,1] > rgb[...,0]+9) & (rgb[...,2] > rgb[...,0]+1)
    groups = [(keep & ~jade, limit-5), (keep & jade, 5)] if reserve_jade else [(keep, limit)]
    for mask, cap in groups:
        data = a[mask,:3]
        unique, indices = np.unique(data, axis=0, return_inverse=True)
        if len(unique) > cap:
            # Preserve a small separate palette for the generated jade line.
            q = Image.fromarray(data.reshape(1,-1,3)).quantize(cap, dither=Image.Dither.NONE)
            palette = np.array(q.getpalette()[:cap*3], dtype=np.int32).reshape(cap,3)
            diff = unique[:,None,:].astype(np.int32) - palette[None,:,:]
            a[mask,:3] = palette[(diff**2).sum(axis=2).argmin(axis=1)][indices]
    return Image.fromarray(a)

def pack(asset_id, source, boxes, cell):
    raw = OUT / "raw" / f"raw-{source}.png"
    sheet = Image.open(raw).convert("RGBA")
    parts, trims = zip(*(sprite(sheet, box, 175) for box in boxes))
    w,h = cell
    padding = 2 if w <= 64 else (4 if asset_id == "gd-tide-plaque" else 6)
    scale = min((w-padding*2)/max(p.width for p in parts),(h-padding*2)/max(p.height for p in parts))
    atlas = Image.new("RGBA",(w*len(parts),h))
    for i, part in enumerate(parts):
        width,height = (round(part.width*scale),round(part.height*scale))
        if asset_id == "gd-board-slip":
            width,height = (52,68)
        if asset_id == "gd-tide-plaque":
            width,height = (248,54)
        dst = part.resize((width,height),NN)
        atlas.paste(dst,(w*i+(w-width)//2,(h-height)//2))
    if asset_id == "gd-stamp-done":
        # Crop-generated stamp: select its red ink plate and discard the faint paper tint via alpha key.
        data = np.array(atlas)
        rgb = data[...,:3].astype(np.int16)
        ink = ((rgb[...,0] - rgb[...,1]) >= 39) & (rgb[...,1] <= 113)
        data[~ink] = 0
        atlas = Image.fromarray(data)
    limit = 20 if asset_id.startswith((P,I)) else 48
    return png_palette(atlas,limit,reserve_jade=asset_id == "gd-tide-plaque"), raw, trims

def split(im, cell):
    return [im.crop((x,0,x+cell[0],cell[1])) for x in range(0,im.width,cell[0])]

def measure(im, cell):
    a = np.array(im)
    al = a[...,3]
    tiles = split(im,cell)
    bounds = [t.getbbox() for t in tiles]
    centers = np.array([((x0+x1)/2,(y0+y1)/2) for x0,y0,x1,y1 in bounds])
    delta = float(np.ptp(centers,axis=0).max())
    colors = len(np.unique(a[al>0,:3],axis=0))
    return {"bbox_xyxy_cell":bounds,"center_drift_max_axis_px":delta,"visible_colors":colors,
            "alpha_values":np.unique(al).tolist(),
            "checks":{"rgba":im.mode=="RGBA","binary_alpha":set(np.unique(al))=={0,255},
                      "hidden_rgb_zero":not a[al==0,:3].any(),"palette_le_48":colors<=48,
                      "frame_center_drift_le_2":delta<=2,
                      "alpha_clear_margin":all(x0>0 and y0>0 and x1<cell[0] and y1<cell[1] for x0,y0,x1,y1 in bounds)}}

def wall(size):
    pattern = Image.open(ART/"garden-a/gd-wall-soil-01/final.png").convert("RGBA")
    im = Image.new("RGBA", size, "#201710")
    for y in range(0,size[1],pattern.height):
        for x in range(0,size[0],pattern.width):
            im.paste(pattern,(x,y),pattern)
    return im

def label(im, xy, value, size=13):
    ImageDraw.Draw(im).text(xy,value,font=font(size),fill="#f4ecd6",stroke_width=1,stroke_fill="#201510")

def render9(im, size):
    l,t,r,b = INSET
    xs = [0,l,im.width-r,im.width]
    ys = [0,t,im.height-b,im.height]
    tx = [0,l,size[0]-r,size[0]]
    ty = [0,t,size[1]-b,size[1]]
    result = Image.new("RGBA",size)
    for j in range(3):
        for i in range(3):
            patch = im.crop((xs[i],ys[j],xs[i+1],ys[j+1]))
            result.paste(patch.resize((tx[i+1]-tx[i],ty[j+1]-ty[j]),NN),(tx[i],ty[j]))
    return result

def previews(finals):
    backgrounds = {g:wall((740,280 if g in "AB" else 248 if g=="C" else 112)) for g in "ABCD"}
    for g, title in zip("ABCD",["Bảng đơn","Triều Mạch","Bảng gỗ ở giếng","Nhánh bạn"]):
        label(backgrounds[g],(18,10),title,17)
    scenes = {
      "gd-board-orders":(22,42),"gd-board-slip":(342,70),"gd-stamp-done":(491,95),
      "gd-tide-plaque":(20,42),"fx-tide-pot":(20,130),"gd-board-ranking":(22,45),"gd-rank-medal":(275,88),
    }
    scenes.update({P+k:(305+56*i,60) for i,(k,_) in enumerate(EMBLEMS)})
    scenes.update({I+k:(28+136*i,44) for i,(k,_) in enumerate(SOCIAL)})
    pot = Image.open(ART/"garden-b/pot-g1-tho-dao/final.png").convert("RGBA").crop((0,0,192,192))
    pot = pot.resize((100,100),NN)
    # Composite effect around the mouth point at y=58 in the resized pot cell.
    for i in range(6):
        backgrounds["B"].alpha_composite(pot,(18+96*i,120))
    backgrounds["A"].alpha_composite(split(finals["gd-board-slip"],(64,80))[0],(491,70))
    for aid,(g,_,boxes,cell,_) in ASSETS.items():
        img = finals[aid]
        x,y = scenes[aid]
        backgrounds[g].alpha_composite(img,(x,y))
        if aid == "gd-stamp-done":
            backgrounds["A"].alpha_composite(img,(571,90))
        size = (max(200,img.width+32),max(135,img.height+47))
        standalone = wall(size)
        label(standalone,(12,8),aid)
        standalone.alpha_composite(img,((size[0]-img.width)//2,34))
        if cell == (32,32):
            strip = Image.new("RGBA",(24*len(boxes),24))
            for i,tile in enumerate(split(img,cell)):
                strip.paste(tile.resize((24,24),NN),(i*24,0))
            label(standalone,(16,80),"24 px")
            standalone.alpha_composite(strip,(68,76))
            strip.save(OUT/aid/"icon-24.png")
        standalone.save(OUT/aid/"preview.png")
    contact = Image.new("RGBA",(760, sum(im.height for im in backgrounds.values()) + 52),"#1a1511")
    y = 12
    for g, im in backgrounds.items():
        im.save(OUT/f"preview-{g.lower()}.png")
        contact.alpha_composite(im,(10,y))
        y += im.height+10
    contact.save(OUT/"contact-sheet.png")

def main():
    finals = {}
    entries = []
    for aid, (group,source,boxes,cell,desc) in ASSETS.items():
        d=OUT/aid
        d.mkdir(exist_ok=True)
        image, raw, trims = pack(aid,source,boxes,cell)
        image.save(d/"final.png",optimize=True)
        finals[aid] = image
        qa = measure(image,cell)
        expected = (cell[0]*len(boxes),cell[1])
        qa["checks"]["size_exact"]=image.size==expected
        qa.update(asset_id=aid,px=image.size,cell_px=cell,frame_count=len(boxes),
                  source_file=str(raw.relative_to(OUT)),source_sha256=sha(raw),source_rects_xyxy=trims)
        if aid == "fx-tide-pot":
            frames = [np.array(tile)[...,3]>0 for tile in split(image,cell)]
            dx = max(abs(a-b) for a,b in zip(qa["bbox_xyxy_cell"][0],qa["bbox_xyxy_cell"][-1]))
            qa["loop_first_last_bbox_delta_px"] = dx
            qa["loop_first_last_alpha_iou"] = float((frames[0]&frames[-1]).sum()/(frames[0]|frames[-1]).sum())
            qa["hollow_center_opaque_counts_28x8"]=[int(f[44:52,34:62].sum()) for f in frames]
            sample_delta = [int(np.abs(frames[i].astype(int)-frames[(i+1)%6]).sum()) for i in range(6)]
            qa["loop_alpha_change_by_transition_px"] = sample_delta
            qa["checks"]["loop_transition_no_larger_than_internal_max"] = sample_delta[-1] <= max(sample_delta[:-1])
            qa["checks"]["hollow_center"] = max(qa["hollow_center_opaque_counts_28x8"])==0
        if aid == "gd-tide-plaque":
            stretched = render9(image,(1024,256))
            bg = wall((1056,398))
            label(bg,(16,9),"Tấm gốc · 256 × 64")
            bg.alpha_composite(image,(16,32))
            label(bg,(16,115),"9-slice ×4 · 1024 × 256")
            bg.alpha_composite(stretched,(16,136))
            bg.save(d/"stretch-4x.png")
            pa = np.array(image).astype(int)
            jade = (pa[...,1] > pa[...,0]+9) & (pa[...,2] > pa[...,0]+1) & (pa[...,3]==255)
            jade_rows = np.where(jade)[0]
            qa["jade_rows_y_range"]=[int(jade_rows.min()),int(jade_rows.max())]
            qa["checks"]["jade_in_bottom_slice"] = bool(jade_rows.min()>=40)
            qa.update(slice=INSET,stretch_preview_px=[1024,256],stretch_preview_file="stretch-4x.png")
            qa["checks"]["four_slice_corners_pixel_exact"] = all(
              image.crop((x,y,x+48,y+24)).tobytes()==stretched.crop((u,v,u+48,v+24)).tobytes()
              for x,u in [(0,0),(208,976)] for y,v in [(0,0),(40,232)])
        qa["all_pass"]=all(qa["checks"].values())
        dump(d/"qa.json",qa)
        entry = {
          "id":aid,"category":"fx" if aid.startswith("fx-") else "garden-ui", "file":f"{aid}/final.png",
          "px":image.size,"cell_px":cell if len(boxes)>1 else None,"frames":len(boxes),
          "anchor":[n//2 for n in cell],"slice":INSET if aid=="gd-tide-plaque" else None,
          "notes":desc,"sha256":sha(d/"final.png"),"qa_file":f"{aid}/qa.json",
          "prompt_file":f"{aid}/prompt.md","review_file":f"{aid}/review.md",
          "preview_file":f"{aid}/preview.png","all_checks_pass":qa["all_pass"],
          "approved":False,"status":"needs_review"}
        if aid == "fx-tide-pot":
            entry.update(fps=8,loop=True)
        entries.append(entry)
        print(aid,image.size,qa["visible_colors"],qa["center_drift_max_axis_px"],qa["all_pass"])
    previews(finals)
    manifest = OUT/"manifest.json"
    previous = json.loads(manifest.read_text()) if manifest.exists() else {"assets":[]}
    prior = {a["id"]:a for a in previous["assets"]}
    for entry in entries:
        old = prior.get(entry["id"],{})
        if old.get("sha256")==entry["sha256"] and old.get("status")=="ready_for_claude_review":
            entry["status"] = old["status"]
    complete = all(a["status"] == "ready_for_claude_review" for a in entries)
    dump(manifest,{"batch":"garden-g","approved":False,
                   "status":"ready_for_claude_review" if complete else "needs_review","assets":entries})

if __name__ == "__main__":
    main()
