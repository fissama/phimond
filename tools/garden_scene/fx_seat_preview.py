#!/usr/bin/env python3
"""Compose crop/pot/collar review sprites from existing atlas pixels; never alters sources."""
from pathlib import Path
import json
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
ART=ROOT/'art/src/hd2d'
FX=ART/'garden-c/fx-seat/candidate-final.png'
fx=Image.open(FX).convert('RGBA')
pot_atlas=Image.open(ART/'garden-b/pot-g1-tho-dao/final.png').convert('RGBA')
panels=[];coverage=[]
for ident,name in [('cr-ca-chua','Cà Chua · gốc S'),('cr-bac-ha','Bạc Hà · gốc M'),('cr-thanh-long','Thanh Long · gốc L')]:
    atlas=Image.open(ART/f'garden-b/{ident}/final.png').convert('RGBA')
    crop=atlas.crop((0,2*192,192,3*192))
    arr=np.asarray(crop);mask=arr[:,:,3]>0
    ry,rx=np.where(mask[168:180])
    root_width=int(rx.max()-rx.min()+1) if len(rx) else 0
    size=0 if root_width<=40 else 1 if root_width<=70 else 2
    canvas=Image.new('RGBA',(192,256),(30,30,35,255))
    pot=pot_atlas.crop((0,0,192,192));pot_y=48;mouth_y=pot_y+112;root_y=mouth_y
    ps=Image.open(ART/'garden-a/gd-shadow-pot/final.png').convert('RGBA')
    rs=Image.open(ART/'garden-a/gd-shadow-crop-small/final.png').convert('RGBA')
    canvas.alpha_composite(ps,(192//2-75,pot_y+175-28))
    canvas.alpha_composite(pot,(0,pot_y))
    canvas.alpha_composite(rs,(192//2-48,root_y-24))
    canvas.alpha_composite(crop,(0,mouth_y-168))
    collar=fx.crop((size*128,4*128,(size+1)*128,5*128))
    canvas.alpha_composite(collar,(192//2-64,mouth_y-96))
    front=pot.crop((0,112,192,192))
    canvas.alpha_composite(front,(0,pot_y+112))
    panels.append(canvas)
    root_region=mask[168:180];collar_mask=np.asarray(collar)[:,:,3]>0
    pot_arr=np.asarray(pot);pot_rgb=pot_arr[:,:,:3].astype(np.int16)
    pot_luma=pot_rgb[:,:,0]*0.2126+pot_rgb[:,:,1]*0.7152+pot_rgb[:,:,2]*0.0722
    soil_mask=(pot_arr[:,:,3]>0)&(pot_luma>=28)&(pot_luma<=170)&(pot_rgb[:,:,0]>pot_rgb[:,:,1])&(pot_rgb[:,:,1]>pot_rgb[:,:,2])
    ys,xs=np.where(root_region);n=int(root_region.sum());covered_n=0
    for local_y,xx in zip(ys,xs):
        yy=mouth_y+local_y;py=yy-pot_y;cy=yy-(mouth_y-96);cx=xx-(96-64)
        # The Thổ Đào mouth's interior mound is the opaque central ellipse below its rim.
        is_soil=0<=xx<192 and 0<=py<192 and pot_arr[py,xx,3]>0 and ((xx-96)/70)**2+((py-120)/18)**2<=1
        is_collar=0<=cx<128 and 0<=cy<128 and collar_mask[cy,cx]
        if is_soil or is_collar:covered_n+=1
    ratio=covered_n/max(n,1)
    coverage.append({'id':ident,'name':name,'root_width_px':root_width,'collar_size':'SML'[size],
                     'root_pixels_in_12px_below_pivot':n,'grounded_or_collar_pixels':covered_n,'coverage':ratio,'pass_95pct':ratio>=0.95})
sheet=Image.new('RGBA',(192*3,256),(30,30,35,255))
for i,p in enumerate(panels):sheet.alpha_composite(p,(i*192,0))
sheet.resize((192*3*4,256*4),Image.Resampling.NEAREST).convert('RGB').save(ART/'garden-c/fx-seat/review-polish-M-plants-in-tho-dao-4x.png')
result={'coverage':coverage,'pass':all(x['pass_95pct'] for x in coverage)}
(ART/'garden-c/fx-seat/collar-coverage-v2.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(result,indent=2,ensure_ascii=False))
