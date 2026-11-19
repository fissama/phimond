#!/usr/bin/env python3
"""Assemble a dark review sheet from packed garden-d assets; does not edit assets."""
from pathlib import Path
from PIL import Image, ImageDraw
D=Path(__file__).resolve().parents[1]; A=D.parent/'garden-a'; bg=(30,30,35)
sheet=Image.new('RGB',(1536,2110),bg); draw=ImageDraw.Draw(sheet)
def label(text,xy): draw.text(xy,text,fill=(240,230,210))
at=Image.open(D/'bugs/bugs.png').convert('RGBA');label('BUGS · species × idle / crawl / caught',(20,15))
for si in range(6):
 for row in range(3):
  tile=at.crop((0,(si*3+row)*64,64,(si*3+row+1)*64)).resize((128,128),Image.Resampling.NEAREST)
  sheet.paste(tile.convert('RGB'),(20+si*128,40+row*128))
label('BITE OVERLAYS',(810,15));im=Image.open(D/'bug-bite-overlay/review-4x-dark.png').convert('RGB');im.thumbnail((384,192),Image.Resampling.NEAREST);sheet.paste(im,(810,40))
label('DROP ICONS · 32px each',(810,250));im=Image.open(D/'bug-drop-icon/review-4x-dark.png').convert('RGB');im.thumbnail((680,128),Image.Resampling.NEAREST);sheet.paste(im,(810,275))
label('MUTATION AURA · back/front, levels 1–3',(20,440));aura=Image.open(D/'mutation-aura/mutation-aura.png').convert('RGBA')
for row in range(6):
 for col in range(4):
  tile=aura.crop((col*192,row*192,(col+1)*192,(row+1)*192)).resize((96,96),Image.Resampling.NEAREST)
  comp=Image.new('RGBA',(96,96),(*bg,255));comp.alpha_composite(tile);sheet.paste(comp.convert('RGB'),(20+col*100,470+row*80))
 draw.text((430,472+row*80),['Lv1 back','Lv1 front','Lv2 back','Lv2 front','Lv3 back','Lv3 front'][row],fill=(220,205,180))
label('1× CONTEXT · bugs on pot and crop',(810,440));im=Image.open(D/'bugs/bugs-context-preview-1x.png').convert('RGB');im.thumbnail((480,500),Image.Resampling.NEAREST);sheet.paste(im,(810,465))
sheet.save(D/'contact-sheet.png')

# Depth kit review strip: one wall/ledge/backdrop and the floor-state/entrance art per zone.
draw=ImageDraw.Draw(sheet);label('DEPTH ZONES · WALL / LEDGE / BACKDROP / LOCK / ENTRY',(20,1010))
zones=[('SHALLOW','soil','mid','', 'shallow'),('DEEP','deep','deep','deep','deep'),('ABYSS','abyss','abyss','abyss','abyss')]
for col,(title,wall,ledge,bgname,suffix) in enumerate(zones):
 x=20+col*500;label(title,(x,1040))
 wall_id=f'gd-wall-{wall}-01' if wall!='soil' else 'gd-wall-soil-01'
 ledge_id=f'gd-ledge-{ledge}-01' if ledge!='mid' else 'gd-ledge-mid-01'
 wall_root=A if wall_id.startswith('gd-wall-soil-') else D
 ledge_root=A if ledge_id.startswith('gd-ledge-mid-') else D
 im=Image.open(wall_root/wall_id/'final.png').convert('RGBA').resize((192,192),Image.Resampling.NEAREST);sheet.paste(im.convert('RGB'),(x,1065))
 tile=Image.open(ledge_root/ledge_id/'final.png').convert('RGBA').resize((384,126),Image.Resampling.NEAREST);sheet.paste(tile.convert('RGB'),(x+205,1098))
 if bgname:
  im=Image.open(D/f'gd-backdrop-far-{bgname}'/'final.png').convert('RGBA');im.thumbnail((384,115),Image.Resampling.NEAREST);sheet.paste(im.convert('RGB'),(x+205,1235))
 plaque=Image.open(D/f'gd-tier-plaque-blank-{suffix}'/'final.png').convert('RGBA').resize((256,96),Image.Resampling.NEAREST);sheet.paste(plaque.convert('RGB'),(x,1275))
 lock=Image.open(D/f'gd-slot-locked-{suffix}'/'final.png').convert('RGBA').resize((96,120),Image.Resampling.NEAREST);sheet.paste(lock.convert('RGB'),(x+270,1275))
 dig=Image.open(D/'gd-slot-dig-spot/final.png').convert('RGBA').resize((96,120),Image.Resampling.NEAREST);sheet.paste(dig.convert('RGB'),(x+370,1275))
label('ENTRANCE WELL + BACKDROP + ROOT TRANSITION',(20,1430))
for idx,ident in enumerate(('gd-entrance-well','gd-entrance-backdrop','gd-transition-roots')):
 im=Image.open(D/ident/'final.png').convert('RGBA')
 im.thumbnail((450,210),Image.Resampling.NEAREST);sheet.paste(im.convert('RGB'),(20+idx*500,1460))
label('SEAL GATE · 16 frames · 1024×1024 · ready for Claude review',(20,1670))
gate=Image.open(D/'gd-seal-gate/review-4x-dark.png').convert('RGB');gate.thumbnail((448,400),Image.Resampling.NEAREST);sheet.paste(gate,(20,1692))
sheet.save(D/'contact-sheet.png')
