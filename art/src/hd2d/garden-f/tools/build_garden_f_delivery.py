#!/usr/bin/env python3
"""Build review composites/contact sheet/manifests for garden-e v2b and garden-f."""
from __future__ import annotations
import hashlib, json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[5]
ART=ROOT/"art/src/hd2d"
E=ART/"garden-e"; F=ART/"garden-f"
WALL=Image.open(ART/"garden-a/gd-wall-soil-01/final.png").convert("RGBA")
LIMIT=48

META={
 "gd-ui-sheet":([192,192],None,[96,96],"nine-slice",[56,56,56,56],"Large garden window frame; broad root corners, dark quiet inset."),
 "gd-ui-sheet-title":([384,64],None,[192,32],"three-slice-horizontal",[96,0,96,0],"Title bar with root-scroll ends and a clear center."),
 "gd-ui-panel":([128,128],None,[64,64],"nine-slice",[40,40,40,40],"Compact pot panel with restrained wood/root border."),
 "gd-ui-card":([128,128],None,[64,64],"nine-slice",[32,32,32,32],"Standard warm wood card with a flat inset."),
 "gd-ui-card-ready":([128,128],None,[64,64],"nine-slice",[32,32,32,32],"Ready card with gold rim and corner sparkles."),
 "gd-ui-card-locked":([128,128],None,[64,64],"nine-slice",[32,32,32,32],"Locked gray stone card with dry roots."),
 "gd-ui-btn":([192,192],[192,64],[96,32],"nine-slice-atlas-3v",[40,24,40,24],"Three standard button states: normal, pressed, locked."),
 "gd-ui-btn-primary":([192,192],[192,64],[96,32],"nine-slice-atlas-3v",[40,24,40,24],"Three green-accent primary button states."),
 "gd-ui-side":([288,96],[96,96],[48,48],"sprite-atlas-3h",None,"Three side-button states: normal, active, pending."),
 "gd-ui-topbar":([384,80],None,[192,40],"nine-slice",[96,40,96,40],"Topbar with root ends and a separate right-side level inset."),
 "gd-ui-xpbar":([256,32],None,[128,16],"nine-slice",[24,16,24,16],"Hollow wooden experience groove."),
 "gd-ui-xpbar-fill":([16,16],None,[8,8],"tile-horizontal",None,"Seamless sap-green XP fill tile."),
 "gd-ui-hint":([256,56],None,[128,28],"nine-slice",[28,28,28,28],"Leaf-paper hint strip with dark writing field."),
 "gd-ui-badge":([32,32],None,[16,16],"sprite",None,"Red-orange count bead; center left clear for number overlay."),
 "gd-ui-close":([96,48],[48,48],[24,24],"sprite-atlas-2h",None,"Two twig-X close states, normal and pressed."),
}

def font(size):
    for p in ["/System/Library/Fonts/Supplemental/Arial.ttf","/System/Library/Fonts/Supplemental/Arial Unicode.ttf","/System/Library/Fonts/SFNS.ttf"]:
        try:return ImageFont.truetype(p,size)
        except OSError:pass
    return ImageFont.load_default()

def tile_wall(size):
    im=Image.new("RGBA",size,(24,22,22,255))
    for y in range(0,size[1],WALL.height):
        for x in range(0,size[0],WALL.width):
            part=WALL.crop((0,0,min(WALL.width,size[0]-x),min(WALL.height,size[1]-y)))
            im.alpha_composite(part,(x,y))
    return im

def crop9(im,box):return im.crop(box)
def render9(im,slice_px,target):
    l,t,r,b=slice_px; w,h=im.size; tw,th=target
    if tw<l+r or th<t+b:raise ValueError(f"target {target} too small for slice {slice_px}")
    xs=[0,l,w-r,w]; ys=[0,t,h-b,h]; tx=[0,l,tw-r,tw]; ty=[0,t,th-b,th]
    out=Image.new("RGBA",target,(0,0,0,0))
    for row in range(3):
      for col in range(3):
        src=im.crop((xs[col],ys[row],xs[col+1],ys[row+1]))
        dw,dh=tx[col+1]-tx[col],ty[row+1]-ty[row]
        if src.width==0 or src.height==0 or dw==0 or dh==0:continue
        if src.size!=(dw,dh):src=src.resize((dw,dh),Image.Resampling.NEAREST)
        out.alpha_composite(src,(tx[col],ty[row]))
    return out

def render3h(im,slice_px,target):
    l,_,r,_=slice_px; w,h=im.size; tw,th=target
    if tw<l+r:raise ValueError("target too narrow")
    out=Image.new("RGBA",target,(0,0,0,0)); widths=[l,tw-l-r,r]; sx=[0,l,w-r]; sw=[l,w-l-r,r]; dx=[0,l,tw-r]
    for i in range(3):
        p=im.crop((sx[i],0,sx[i]+sw[i],h))
        p=p.resize((widths[i],th),Image.Resampling.NEAREST)
        out.alpha_composite(p,(dx[i],0))
    return out

def individual_preview(id_):
    im=Image.open(F/id_/"final.png").convert("RGBA")
    scale=2; disp=im.resize((im.width*scale,im.height*scale),Image.Resampling.NEAREST)
    canvas=tile_wall((max(480,disp.width+32),max(220,disp.height+32)))
    canvas.alpha_composite(disp,((canvas.width-disp.width)//2,(canvas.height-disp.height)//2))
    canvas.save(F/id_/"preview.png",optimize=True)

def stretch_preview(id_):
    size,cell,anchor,kind,slices,_=META[id_]
    im=Image.open(F/id_/"final.png").convert("RGBA")
    if kind=="nine-slice-atlas-3v":im=im.crop((0,0,cell[0],cell[1]))
    if kind=="three-slice-horizontal":
        a=render3h(im,slices,(im.width*4,im.height)); b=render3h(im,slices,(im.width,im.height))
    else:
        a=render9(im,slices,(im.width*4,im.height)); b=render9(im,slices,(im.width,im.height*4))
    pad=12; bg=Image.new("RGBA",(max(a.width,b.width)+pad*2,a.height+b.height+pad*3),(26,24,24,255))
    bg.alpha_composite(a,(pad,pad)); bg.alpha_composite(b,(pad,pad*2+a.height))
    bg.save(F/id_/"stretch-preview.png",optimize=True)
    return f"{id_}/stretch-preview.png"

def make_contact_sheet():
    ids=list(META); cw,ch=320,210; sheet=Image.new("RGBA",(4*cw,4*ch),(18,18,21,255))
    draw=ImageDraw.Draw(sheet)
    for i,id_ in enumerate(ids):
        im=Image.open(F/id_/"preview.png").convert("RGBA"); im.thumbnail((cw-18,ch-48),Image.Resampling.NEAREST)
        x=(i%4)*cw+(cw-im.width)//2; y=(i//4)*ch+4
        sheet.alpha_composite(im,(x,y))
        draw.text(((i%4)*cw+8,(i//4)*ch+ch-34),id_,fill=(240,232,210,255),font=font(14))
    sheet.save(F/"contact-sheet.png",optimize=True)

def screen_preview():
    screen=tile_wall((1280,720)); d=ImageDraw.Draw(screen)
    # Top status bar and name/zone level.
    top=render9(Image.open(F/"gd-ui-topbar/final.png").convert("RGBA"),META["gd-ui-topbar"][4],(1240,80))
    screen.alpha_composite(top,(20,16)); d=ImageDraw.Draw(screen)
    d.text((50,37),"Căn Mạch Linh Viên · Tầng 2 · Vùng nông",font=font(20),fill=(244,236,214,255),stroke_width=1,stroke_fill=(45,30,22,255))
    d.text((1080,40),"Cấp 12",font=font(17),fill=(244,236,214,255),stroke_width=1,stroke_fill=(45,30,22,255))
    # XP bar: 60 percent fill under the transparent groove.
    bar=render9(Image.open(F/"gd-ui-xpbar/final.png").convert("RGBA"),META["gd-ui-xpbar"][4],(360,32)); fill=Image.open(F/"gd-ui-xpbar-fill/final.png").convert("RGBA")
    bw,bh=360,32; inner=(24,16,bw-24,bh-16); x0,y0=48,112
    area=Image.new("RGBA",(bw,bh),(0,0,0,0)); fw=round((bw-48)*.60)
    for x in range(24,24+fw,fill.width):
        area.alpha_composite(fill.crop((0,0,min(fill.width,24+fw-x),16)),(x,8))
    area.alpha_composite(bar,(0,0)); screen.alpha_composite(area,(x0,y0))
    d=ImageDraw.Draw(screen); d.text((x0+bw+10,y0+8),"EXP vườn",font=font(13),fill=(244,236,214,255))
    # Main 9-slice sheet and title.
    panel=render9(Image.open(F/"gd-ui-sheet/final.png").convert("RGBA"),META["gd-ui-sheet"][4],(1080,520))
    screen.alpha_composite(panel,(24,160))
    title=render3h(Image.open(F/"gd-ui-sheet-title/final.png").convert("RGBA"),META["gd-ui-sheet-title"][4],(820,64))
    screen.alpha_composite(title,(70,134)); d=ImageDraw.Draw(screen)
    d.text((340,153),"Vườn của tôi",font=font(20),fill=(244,236,214,255),stroke_width=1,stroke_fill=(45,30,22,255))
    # Three state cards.
    cards=["gd-ui-card","gd-ui-card-ready","gd-ui-card-locked"]
    labels=["Hạt giống","Sẵn sàng","Chưa mở"]
    for i,(cid,label) in enumerate(zip(cards,labels)):
        card=render9(Image.open(F/cid/"final.png").convert("RGBA"),META[cid][4],(220,116))
        x=60+i*250; screen.alpha_composite(card,(x,208)); d=ImageDraw.Draw(screen)
        d.text((x+20,250),label,font=font(16),fill=(244,236,214,255),stroke_width=1,stroke_fill=(45,30,22,255))
        d.text((x+20,276),"• • •",font=font(16),fill=(212,183,130,255))
    # Compact panel shows the smaller panel treatment.
    small=render9(Image.open(F/"gd-ui-panel/final.png").convert("RGBA"),META["gd-ui-panel"][4],(300,218))
    screen.alpha_composite(small,(765,386)); d=ImageDraw.Draw(screen)
    d.text((810,420),"Chăm chậu",font=font(17),fill=(244,236,214,255),stroke_width=1,stroke_fill=(45,30,22,255))
    d.text((810,452),"Đất ẩm · Cây khỏe",font=font(13),fill=(226,211,183,255))
    # Two button rows: all three states in each atlas.
    for row,aid,y,labels2 in [(0,"gd-ui-btn",402,["Mua","Nhấn","Khóa"]),(1,"gd-ui-btn-primary",492,["Gieo","Giao","Thu hoạch"])]:
        atlas=Image.open(F/aid/"final.png").convert("RGBA")
        for state in range(3):
            cell=atlas.crop((0,state*64,192,(state+1)*64))
            btn=render9(cell,[40,24,40,24],(218,58))
            x=58+state*238; screen.alpha_composite(btn,(x,y)); d=ImageDraw.Draw(screen)
            d.text((x+77,y+20),labels2[state],font=font(14),fill=(244,236,214,255),stroke_width=1,stroke_fill=(45,30,22,255))
    # Six side buttons, demonstrating normal/active/pending states.
    side=Image.open(F/"gd-ui-side/final.png").convert("RGBA")
    icon_sheet=Image.open(ART/"garden-d/icons/final.png").convert("RGBA")
    icon_manifest=json.loads((ART/"garden-d/icons/anim.json").read_text())
    icon_cells={it["id"]:it["cell"] for it in icon_manifest["icons"]}
    side_icon_ids=["seed-bag-H","tool-watering-can","produce-D","seed-bag-R","seed-bag-N","pot-locked-icon"]
    side_labels=["Túi hạt","Chăm vườn","Đơn hàng","Kho","Sách","Mở tầng"]
    for i,(label,icon_id) in enumerate(zip(side_labels,side_icon_ids)):
        state=i//2; cell=side.crop((state*96,0,(state+1)*96,96)).resize((72,72),Image.Resampling.NEAREST)
        x,y=1146,158+i*82; screen.alpha_composite(cell,(x,y))
        cx,cy=icon_cells[icon_id]; ico=icon_sheet.crop((cx*48,cy*48,(cx+1)*48,(cy+1)*48)).resize((34,34),Image.Resampling.NEAREST)
        screen.alpha_composite(ico,(x+19,y+8)); d=ImageDraw.Draw(screen)
        bb=d.textbbox((0,0),label,font=font(10)); d.text((x+(72-(bb[2]-bb[0]))//2,y+49),label,font=font(10),fill=(244,236,214,255),stroke_width=1,stroke_fill=(40,29,23,255))
    # Badge, hint, close control.
    badge=Image.open(F/"gd-ui-badge/final.png").convert("RGBA").resize((32,32),Image.Resampling.NEAREST); screen.alpha_composite(badge,(1202,116))
    d=ImageDraw.Draw(screen); d.text((1211,123),"3",font=font(14),fill=(255,255,245,255),stroke_width=1,stroke_fill=(100,26,18,255))
    hint=render9(Image.open(F/"gd-ui-hint/final.png").convert("RGBA"),META["gd-ui-hint"][4],(1080,56)); screen.alpha_composite(hint,(24,652))
    d=ImageDraw.Draw(screen); d.text((54,672),"Gợi ý: tưới cây để tăng độ ẩm đất.",font=font(14),fill=(244,236,214,255),stroke_width=1,stroke_fill=(45,30,22,255))
    close=Image.open(F/"gd-ui-close/final.png").convert("RGBA").crop((0,0,48,48)).resize((48,48),Image.Resampling.NEAREST); screen.alpha_composite(close,(1200,656))
    screen.save(F/"garden-ui-mock-1280x720.png",optimize=True)

def asset_preview_and_manifest():
    assets=[]; thumbs=[]
    for id_,(px,cell,anchor,kind,slice_px,notes) in META.items():
        individual_preview(id_)
        stretch=None
        if slice_px:stretch=stretch_preview(id_)
        p=F/id_/"final.png"; q=json.loads((F/id_/"qa.json").read_text())
        entry={"id":id_,"category":"garden-ui","file":f"{id_}/final.png","px":px,"cell_px":cell,
          "anchor":anchor,"approved":False,"status":"ready_for_claude_review" if q["all_pass"] else "blocked",
          "notes":notes,"slice":slice_px,"qa_file":f"{id_}/qa.json","prompt_file":f"{id_}/prompt.md",
          "preview_file":f"{id_}/preview.png","sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"all_checks_pass":q["all_pass"]}
        if stretch:entry["stretch_preview_file"]=stretch
        if (F/id_/"anim.json").exists():entry["anim_file"]=f"{id_}/anim.json"
        assets.append(entry)
        (F/id_/"review.md").write_text(f"# {id_} — candidate review\n\nCandidate for Claude review (`approved:false`). `preview.png` shows the packed asset over the approved shallow garden wall at 2×. `stretch-preview.png` (when present) shows 4× nine-slice stretch trials.\n\nVisual review: pending final human inspection of the generated preview.\n\nQA: {'PASS' if q['all_pass'] else 'FAIL'}; measured values are in `qa.json`.\n")
    (F/"manifest.json").write_text(json.dumps({"batch":"garden-f","status":"ready_for_claude_review","approved":False,"assets":assets,"last_updated":"2026-11-25"},indent=2,ensure_ascii=False)+"\n")
    make_contact_sheet(); screen_preview()

def band_previews_and_manifest():
    for id_,wallname in [("gd-band-shallow-deep","gd-wall-soil-01"),("gd-band-deep-abyss","gd-wall-deep-01")]:
        d=E/id_; band=Image.open(d/"final.png").convert("RGBA")
        bg=Image.new("RGBA",(2048,128),(25,24,25,255)); wall=Image.open(ART/("garden-a" if wallname=="gd-wall-soil-01" else "garden-d")/wallname/"final.png").convert("RGBA")
        for x in range(0,bg.width,wall.width):
            bg.alpha_composite(wall.crop((0,0,min(wall.width,bg.width-x),128)),(x,0))
        for x in range(0,2048,512):bg.alpha_composite(band,(x,0))
        bg.save(d/"preview.png",optimize=True)
        q=json.loads((d/"qa.json").read_text()); q["preview_file"]="preview.png"
        (d/"qa.json").write_text(json.dumps(q,indent=2)+"\n")
        (d/"review.md").write_text(f"# {id_} — v2b candidate\n\nClaude's previous review requested jagged top/bottom transparency while preserving the middle transition. `preview.png` is a 4-tile 2048×128 strip composited over the approved wall at native scale.\n\nVisual review: pending final inspection of the four-tile join and lower edge.\n\nQA: {'PASS' if q['all_pass'] else 'FAIL'}; opaque coverage {q['opaque_coverage']:.3%}, alpha edge mismatches {q['tile_alpha_edge_mismatch_pixels']}/128, RGB seam mean {q['tile_rgb_seam_mean']:.3f}.\n")
    m=json.loads((E/"manifest.json").read_text())
    for a in m["assets"]:
        if a["id"] in {"gd-band-shallow-deep","gd-band-deep-abyss"}:
            q=json.loads((E/a["qa_file"]).read_text()); p=E/a["file"]
            a["approved"]=False; a["status"]="ready_for_claude_review" if q["all_pass"] else "needs_redraw"
            a["notes"]="v2b: jagged binary-alpha top/bottom edge, four-tile preview; middle transition preserved."
            a.pop("claude_review",None); a["sha256"]=hashlib.sha256(p.read_bytes()).hexdigest(); a["all_checks_pass"]=q["all_pass"]
    m["last_updated"]="2026-11-25"
    (E/"manifest.json").write_text(json.dumps(m,indent=2,ensure_ascii=False)+"\n")
    # Rebuild e contact sheet with new band previews, leaving all approved images untouched.
    ids=[a["id"] for a in m["assets"]]; cw,ch=380,216
    sheet=Image.new("RGBA",(4*cw,3*ch),(18,18,21,255)); draw=ImageDraw.Draw(sheet)
    for i,id_ in enumerate(ids):
        im=Image.open(E/id_/"preview.png").convert("RGBA"); im.thumbnail((cw-16,ch-42),Image.Resampling.NEAREST)
        x=(i%4)*cw+(cw-im.width)//2; y=(i//4)*ch+4; sheet.alpha_composite(im,(x,y))
        draw.text(((i%4)*cw+8,(i//4)*ch+ch-30),id_,font=font(12),fill=(235,226,206,255))
    sheet.save(E/"contact-sheet.png",optimize=True)

if __name__=="__main__":
    asset_preview_and_manifest(); band_previews_and_manifest()
