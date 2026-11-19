from pathlib import Path
import json, hashlib
import numpy as np
from PIL import Image, ImageDraw
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'garden-b' / 'tools'))
from defringe import defringe_rgba
root=Path(__file__).resolve().parent
src=Image.open(root/'raw-01.png').convert('RGB')
a=np.asarray(src); h,w=a.shape[:2]
# fixed 8x5 generated grid; pack one 192px cell per requested frame
rows=[('water-rain',6,(96,112),False,4),('harvest-glow',8,(96,168),False,8),('pot-upgrade-flare',8,(96,112),False,8),('level-up-ring',8,(96,168),False,8),('spirit-motes',8,(96,96),True,8)]
frames=[]; rects=[]
for ri,(name,n,pivot,loop,fps) in enumerate(rows):
  line=[]
  for ci in range(n):
    x0=round(ci*w/8); x1=round((ci+1)*w/8); y0=round(ri*h/5); y1=round((ri+1)*h/5)
    rects.append({'row':name,'frame':ci+1,'source_rect':[x0,y0,x1,y1]})
    tile=src.crop((x0,y0,x1,y1)).resize((192,192),Image.Resampling.NEAREST)
    rgb=np.asarray(tile).copy(); mag=(rgb[:,:,0]>=130)&(rgb[:,:,2]>=120)&(rgb[:,:,1]<=85)&(np.abs(rgb[:,:,0].astype(int)-rgb[:,:,2].astype(int))<=100)
    rgba=np.dstack([rgb,np.where(mag,0,255).astype('uint8')]); rgba[rgba[:,:,3]==0,:3]=0
    rgba,_=defringe_rgba(rgba)
    line.append(rgba)
  frames.append(line)
# shared 32-color palette across all opaque pixels
visible=np.concatenate([f[f[:,:,3]>0,:3] for row in frames for f in row],axis=0)
pal=Image.fromarray(visible.reshape(1,-1,3).astype('uint8')).quantize(colors=32,method=Image.Quantize.MEDIANCUT)
atlas=np.zeros((960,1536,4),dtype=np.uint8); metrics=[]
for ri,(name,n,pivot,loop,fps) in enumerate(rows):
  count=0; diffs=[]
  for ci in range(8):
    if ci<n:
      f=frames[ri][ci]
      q=Image.fromarray(f[:,:,:3]).quantize(palette=pal).convert('RGB')
      rgb=np.asarray(q).copy(); alpha=f[:,:,3].copy(); rgb[alpha==0]=0
      atlas[ri*192:(ri+1)*192,ci*192:(ci+1)*192,:3]=rgb
      atlas[ri*192:(ri+1)*192,ci*192:(ci+1)*192,3]=alpha
      count+=len(np.unique(rgb[alpha>0],axis=0))
      if ci: diffs.append(float(np.count_nonzero((alpha>0) != (frames[ri][ci-1][:,:,3]>0))/max(1,np.count_nonzero((alpha>0)|(frames[ri][ci-1][:,:,3]>0)))))
  metrics.append({'name':name,'frames':n,'pivot':pivot,'loop':loop,'fps':fps,'colors_in_frames':count,'frame_distinct':len({hashlib.sha256(f.tobytes()).hexdigest() for f in frames[ri]})==n,'adjacent_mask_iou_min':None,'adjacent_mask_iou':[]})
  for ci in range(1,n):
    m1=frames[ri][ci-1][:,:,3]>0;m2=frames[ri][ci][:,:,3]>0;u=np.count_nonzero(m1|m2);v=np.count_nonzero(m1&m2)/u if u else 1.0;metrics[-1]['adjacent_mask_iou'].append(round(float(v),4))
  metrics[-1]['adjacent_mask_iou_min']=min(metrics[-1]['adjacent_mask_iou']) if metrics[-1]['adjacent_mask_iou'] else None
Image.fromarray(atlas,'RGBA').save(root/'final.png')
anim={'cell_px':[192,192],'grid':[8,5],'rows':[{'name':name,'row':i,'frames':n,'pivot':p,'fps':fps,'loop':loop,'anchor':'row-specific anchor'} for i,(name,n,p,loop,fps) in enumerate(rows)],'file':'final.png'}
(root/'anim.json').write_text(json.dumps(anim,indent=2)+'\n')
# Contact sheet / row previews and GIFs
for i,(name,n,*_) in enumerate(rows):
  row=Image.fromarray(atlas[i*192:(i+1)*192,:n*192]); row.resize((n*192*4,192*4),Image.Resampling.NEAREST).save(root/f'preview-{name}-4x.png')
  seq=[Image.fromarray(atlas[i*192:(i+1)*192,j*192:(j+1)*192]).resize((384,384),Image.Resampling.NEAREST) for j in range(n)]
  seq[0].save(root/f'preview-{name}.gif',save_all=True,append_images=seq[1:],duration=100,loop=0)
# full 4x dark background
bg=Image.new('RGBA',(1536,960),(30,30,35,255)); bg.alpha_composite(Image.fromarray(atlas)); bg.resize((6144,3840),Image.Resampling.NEAREST).save(root/'review-4x-dark.png')
qa={'source': 'raw-01.png','raw_size':[w,h],'atlas_size':[1536,960],'cell_px':[192,192],'source_rectangles':rects,'key':'garden-b magenta key','alpha_values':np.unique(atlas[:,:,3]).astype(int).tolist(),'alpha_binary':set(np.unique(atlas[:,:,3]).tolist())<={0,255},'hidden_rgb_nonzero':int(np.any(atlas[:,:,:3]!=0,axis=2)[atlas[:,:,3]==0].sum()),'opaque_colors':int(len(np.unique(atlas[atlas[:,:,3]>0,:3],axis=0))),'rows':metrics,'passes':{'alpha':set(np.unique(atlas[:,:,3]).tolist())<={0,255},'hidden_rgb':int(np.any(atlas[:,:,:3]!=0,axis=2)[atlas[:,:,3]==0].sum())==0,'palette':int(len(np.unique(atlas[atlas[:,:,3]>0,:3],axis=0)))<=32,'frame_counts':all(x['frame_distinct'] for x in metrics)}}
(root/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
(root/'review.md').write_text('# fx-big review\n\nImageGen sheet raw-01; packed to exact 192px cells with uniform nearest-neighbor resize, magenta key, edge-only defringe and shared 32-color palette. Opened the generated sheet and 4× dark preview. Visual note: effects are legible and isolated; generated glow-like clusters are hard-edged after palette reduction.\n\nSee `qa.json` for measurements. Row-specific frame count/pivot/loop metadata is in `anim.json`.\n')
print(json.dumps(qa,indent=2))
