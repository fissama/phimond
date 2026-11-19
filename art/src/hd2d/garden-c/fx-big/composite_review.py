import json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[5]
ART=ROOT/'art/src/hd2d'
def lookup(pack,ident):
 d=json.loads((ART/f'garden-{pack}'/'manifest.json').read_text())
 meta=next(x for x in d['assets'] if x['id']==ident)
 return Image.open(ART/f'garden-{pack}'/meta['file']).convert('RGBA')
def cell(im,row,col,sz=192):return im.crop((col*sz,row*sz,(col+1)*sz,(row+1)*sz))
bg=(30,30,35,255); pot=lookup('b','pot-g1-tho-dao')
plants=[('cr-bac-ha','Bac Ha · small'),('cr-ca-chua','Ca Chua · medium'),('cr-thanh-long','Thanh Long · large')]
fx=Image.open(Path(__file__).parent/'final.png').convert('RGBA');defs=json.loads((Path(__file__).parent/'anim.json').read_text())['rows']
selected=[('water-rain',2),('harvest-glow',4),('pot-upgrade-flare',4),('level-up-ring',3),('spirit-motes',0)]
W=192*3; rowh=342; H=rowh*len(selected)
out=Image.new('RGBA',(W,H),bg);draw=ImageDraw.Draw(out)
for ri,(name,frame) in enumerate(selected):
 d=next(x for x in defs if x['name']==name); label_y=ri*rowh
 draw.text((4,label_y+4),f"{name} · frame {frame+1}",fill=(241,226,194,255))
 for ci,(ident,label) in enumerate(plants):
  y0=label_y+22; base=Image.new('RGBA',(192,320),bg)
  crop=lookup('b',ident)
  base.alpha_composite(cell(pot,0,0),(0,108))
  base.alpha_composite(cell(crop,2,0),(0,52))
  # Each row pivot lands on pot mouth/root point: pot mouth is y=220; crop root is also y=220.
  overlay=cell(fx,d['row'],frame)
  px=96-d['pivot'][0];py=220-d['pivot'][1]
  base.alpha_composite(overlay,(px,py))
  draw.text((ci*192+4,y0+2),label,fill=(241,226,194,255))
  out.alpha_composite(base,(ci*192,y0+18))
out.resize((W*4,H*4),Image.Resampling.NEAREST).save(Path(__file__).parent/'test-pot-crops-4x.png')
# Test candidate S/M/L collars on their corresponding true root-size examples.
cdir=ART/'garden-c'/'fx-seat'; cand=Image.open(cdir/'candidate-collar-SL-v3.png').convert('RGBA')
sc=Image.new('RGBA',(192*3,342),(30,30,35,255));d=ImageDraw.Draw(sc)
collar_plants=[('cr-ca-chua','Ca Chua · root S'),('cr-bac-ha','Bac Ha · root M'),('cr-thanh-long','Thanh Long · root L')]
variants=[(0,'S · 56px'),(1,'M · approved'),(2,'L · 128px')]
for i,(ident,label) in enumerate(collar_plants):
 d.text((i*192+4,2),f'{ident} · {label}',fill=(241,226,194,255))
 base=Image.new('RGBA',(192,320),bg);crop=lookup('b',ident)
 base.alpha_composite(cell(pot,0,0),(0,108));base.alpha_composite(cell(crop,2,0),(0,52))
 # The test chart applies each collar variant by size representative.
 variant=variants[i][0]
 col=cell(cand,4,variant,128)
 base.alpha_composite(col,(32,220-96))
 # pot front pass over crop base
 front=cell(pot,0,0).crop((0,112,192,192));base.alpha_composite(front,(0,108+112))
 sc.alpha_composite(base,(i*192,22))
sc.resize((sc.width*4,sc.height*4),Image.Resampling.NEAREST).save(cdir/'review-collar-v3-plants-4x.png')
print(json.dumps({'fx_composite_px':[W*4,H*4],'fx_rows':[x[0] for x in selected],'plants':[x[0] for x in plants],'collar_preview':str(cdir/'review-collar-v3-plants-4x.png')}))
