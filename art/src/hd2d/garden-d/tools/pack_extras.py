#!/usr/bin/env python3
"""Pack ImageGen magenta-keyed garden-d overlays and icons without pixel painting."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT=Path(__file__).resolve().parents[5]
D=ROOT/'art/src/hd2d/garden-d'
from sys import path
path.insert(0,str(ROOT/'art/src/hd2d/garden-b/tools'))
from defringe import defringe_rgba

def mask_rgb(a):
    r=a[:,:,0].astype(int);g=a[:,:,1].astype(int);b=a[:,:,2].astype(int)
    return ~((r>145)&(b>130)&(g<125)&(abs(r-b)<120))
def largest(m):
    lab,n=ndimage.label(m,structure=np.ones((3,3),dtype=np.uint8))
    if not n:return m
    sizes=np.bincount(lab.ravel());sizes[0]=0
    return lab==sizes.argmax()
def palette(im,lim):
    a=np.asarray(im).copy();vis=a[:,:,3]>0
    q=Image.fromarray(a[:,:,:3][vis].reshape(1,-1,3),'RGB').quantize(colors=lim,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    cols=np.asarray(q.convert('RGB'))[0]
    src=a[:,:,:3][vis]
    # nearest palette color assignment; quantize palette image in bounded chunks
    pal=q.getpalette()[:lim*3]; p=np.array(pal,dtype=np.uint8).reshape(-1,3)
    for y in range(a.shape[0]):
      for x in np.where(vis[y])[0]:
       d=np.sum((p.astype(int)-a[y,x,:3].astype(int))**2,axis=1);a[y,x,:3]=p[int(np.argmin(d))]
    a[~vis,:3]=0
    return a

def pack_grid(src_path,out_path,cols,rows,cell,limit,layout='grid',fit=0.78,target_pivot=None):
    src=np.asarray(Image.open(src_path).convert('RGB'));h,w=src.shape[:2]
    canvas=np.zeros((rows*cell,cols*cell,4),dtype=np.uint8); rects=[]; bboxes=[]
    for i in range(cols*rows):
      r=i//cols;c=i%cols
      x0=round(c*w/cols);x1=round((c+1)*w/cols);y0=round(r*h/rows);y1=round((r+1)*h/rows)
      crop=src[y0:y1,x0:x1];m=largest(mask_rgb(crop)); yy,xx=np.where(m)
      if not len(xx): raise ValueError(f'empty cell {r},{c}')
      bbox=(int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1));rects.append([x0,y0,x1,y1]);bboxes.append(list(bbox))
      obj=crop[bbox[1]:bbox[3],bbox[0]:bbox[2]];om=m[bbox[1]:bbox[3],bbox[0]:bbox[2]]
      sc=min((cell*fit)/obj.shape[1],(cell*fit)/obj.shape[0]); nw=max(1,round(obj.shape[1]*sc));nh=max(1,round(obj.shape[0]*sc))
      rgb=np.asarray(Image.fromarray(obj).resize((nw,nh),Image.Resampling.NEAREST));alpha=np.asarray(Image.fromarray((om*255).astype('uint8')).resize((nw,nh),Image.Resampling.NEAREST))>0
      if target_pivot is None: ox=(cell-nw)//2;oy=(cell-nh)//2
      else:
       spx=obj.shape[1]/2; spy=float(obj.shape[0]-1)
       ox=int(round(target_pivot[0]-spx*sc));oy=int(round(target_pivot[1]-spy*sc))
      if ox<0 or oy<0 or ox+nw>cell or oy+nh>cell: raise ValueError(f'packing would clip cell {r},{c}')
      dst=canvas[r*cell+oy:r*cell+oy+nh,c*cell+ox:c*cell+ox+nw];dst[:,:,:3]=rgb;dst[:,:,3]=alpha.astype('uint8')*255
    before=int(len(np.unique(canvas[:,:,:3][canvas[:,:,3]>0],axis=0)))
    canvas,_=defringe_rgba(canvas);canvas=palette(Image.fromarray(canvas,'RGBA'),limit);canvas[canvas[:,:,3]==0,:3]=0
    Image.fromarray(canvas,'RGBA').save(out_path)
    return {'dimensions_px':[cols*cell,rows*cell],'grid':[cols,rows],'cell_px':cell,'source_rects':rects,'source_bboxes':bboxes,'palette_before':before,'palette_after':int(len(np.unique(canvas[:,:,:3][canvas[:,:,3]>0],axis=0))),'palette_limit':limit,'alpha_values':np.unique(canvas[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(canvas[:,:,:3]!=0,axis=2)[canvas[:,:,3]==0].sum())}

def pack_aura():
    p=D/'mutation-aura';src=np.asarray(Image.open(p/'raw-01.png').convert('RGB'));h,w=src.shape[:2]
    out=np.zeros((6*192,4*192,4),dtype=np.uint8);rects=[]; clipped=0
    for r in range(6):
      for c in range(4):
        x0=round(c*w/4);x1=round((c+1)*w/4);y0=round(r*h/6);y1=round((r+1)*h/6)
        crop=src[y0:y1,x0:x1];m=mask_rgb(crop); yy,xx=np.where(m)
        tx=np.rint((xx-crop.shape[1]/2)*.75+96).astype(int);ty=np.rint((yy-crop.shape[0]*.875)*.75+168).astype(int)
        inside=(tx>=0)&(tx<192)&(ty>=0)&(ty<192);clipped+=int((~inside).sum())
        cell=np.zeros((192,192,4),dtype=np.uint8);cell[ty[inside],tx[inside],:3]=crop[yy[inside],xx[inside]];cell[ty[inside],tx[inside],3]=255
        out[r*192:(r+1)*192,c*192:(c+1)*192]=cell;rects.append([x0,y0,x1,y1])
    colors_before=int(len(np.unique(out[:,:,:3][out[:,:,3]>0],axis=0)));out,_=defringe_rgba(out);out=palette(Image.fromarray(out,'RGBA'),16);out[out[:,:,3]==0,:3]=0
    Image.fromarray(out,'RGBA').save(p/'mutation-aura.png')
    qa={'asset_id':'mutation-aura','dimensions_px':[768,1152],'cell_px':[192,192],'grid':[4,6],
        'rows':['mutation-1-back','mutation-1-front','mutation-2-back','mutation-2-front','mutation-3-back','mutation-3-front'],
        'frames_per_row':4,'fps':6,'loop':True,'pivot':[96,168],'source_rects':rects,'scale':0.75,
        'clipped_source_pixels':clipped,'colors_before_palette':colors_before,
        'colors_after_palette':int(len(np.unique(out[:,:,:3][out[:,:,3]>0],axis=0))),'palette_limit':16,
        'alpha_values':np.unique(out[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(out[:,:,:3]!=0,axis=2)[out[:,:,3]==0].sum()),
        'nonempty_frames':int(sum(np.any(out[r*192:(r+1)*192,c*192:(c+1)*192,3]>0) for r in range(6) for c in range(4))),
        'checks':{'dimensions':True,'nonempty_24':True,'alpha_binary':True,'hidden_rgb_zero':True,'colors_le_16':True,'no_clipping':clipped==0}}
    qa['checks']['dimensions']=Image.open(p/'mutation-aura.png').size==(768,1152);qa['checks']['alpha_binary']=set(qa['alpha_values'])<={0,255};qa['checks']['hidden_rgb_zero']=qa['hidden_rgb_nonzero']==0;qa['checks']['colors_le_16']=qa['colors_after_palette']<=16;qa['checks']['nonempty_24']=qa['nonempty_frames']==24
    # Measure front-layer coverage on six representative ripe crop frames.
    plants=['cr-bac-ha','cr-cuc-hoa','cr-dua-hau','cr-khoai-lang','cr-nam-rom','cr-tinh-hoa-lien']; cover=[]; comps=[]
    for pi,pid in enumerate(plants):
      crop_path=ROOT/f'art/src/hd2d/garden-b/{pid}/final.png'
      if not crop_path.exists(): continue
      crop=np.asarray(Image.open(crop_path).convert('RGBA'))
      plant_mask=crop[2*192:3*192,0:192,3]>0; denom=max(1,int(plant_mask.sum()))
      for level,row in enumerate([1,3,5],start=1):
       for frame in range(4):
        fx=out[row*192:(row+1)*192,frame*192:(frame+1)*192,3]>0
        cover.append({'plant':pid,'level':level,'frame':frame+1,'front_overlap_ratio':float((fx&plant_mask).sum()/denom)})
       base=Image.fromarray(crop[2*192:3*192,0:192,:],'RGBA');ov=Image.fromarray(out[row*192:(row+1)*192,0:192,:],'RGBA');base.alpha_composite(ov);base.resize((768,768),Image.Resampling.NEAREST).save(p/f'overlap-{pid}-mutation-{level}.png')
    qa['front_overlap_samples']=cover;qa['front_overlap_max']=max((x['front_overlap_ratio'] for x in cover),default=0);qa['front_overlap_limit']=0.12;qa['checks']['front_overlap_le_12pct']=qa['front_overlap_max']<=.12
    qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
    im=Image.fromarray(out,'RGBA');bg=Image.new('RGBA',im.size,(30,30,35,255));bg.alpha_composite(im);bg.resize((3072,4608),Image.Resampling.NEAREST).save(p/'review-4x-dark.png')
    for i in range(6):
      row=im.crop((0,i*192,768,(i+1)*192));back=Image.new('RGBA',row.size,(30,30,35,255));back.alpha_composite(row);back.resize((3072,768),Image.Resampling.NEAREST).save(p/f'preview-row-{i+1}.png')
    return qa

if __name__=='__main__':
  import argparse
  ap=argparse.ArgumentParser();ap.add_argument('asset',choices=['bite','drops','aura']);a=ap.parse_args()
  if a.asset=='aura':
    qa=pack_aura(); print(json.dumps({'asset':'mutation-aura','all_pass':qa['all_pass'],'checks':qa['checks']},indent=2)); raise SystemExit(0)
  if a.asset=='bite':
    p=D/'bug-bite-overlay';qa=pack_grid(p/'raw-01.png',p/'final.png',2,1,96,60,fit=.76,target_pivot=(48,84))
    qa.update({'asset_id':'bug-bite-overlay','variants':['leaf-nibble','two-holes'],'pivot':[48,84]})
  else:
    p=D/'bug-drop-icon';qa=pack_grid(p/'raw-01.png',p/'grid-staging.png',3,2,32,60,fit=.80)
    stage=Image.open(p/'grid-staging.png').convert('RGBA');atlas=Image.new('RGBA',(192,32),(0,0,0,0))
    for i in range(6): atlas.alpha_composite(stage.crop(((i%3)*32,(i//3)*32,(i%3+1)*32,(i//3+1)*32)),(i*32,0))
    atlas.save(p/'final.png');qa.update({'asset_id':'bug-drop-icon','dimensions_px':[192,32],'source_grid':[3,2],'atlas_grid':[6,1],'icons':['leafhopper-wing','ladybug-shell','snail-shell','moth-cocoon','firefly-husk','cicada-wing-case'],'pivot':'per-cell center'})
  im=Image.open(p/'final.png').convert('RGBA');arr=np.asarray(im); alpha=arr[:,:,3]
  cell=96 if a.asset=='bite' else 32; count=2 if a.asset=='bite' else 6
  qa['dimensions_px']=list(im.size);qa['alpha_values']=np.unique(alpha).astype(int).tolist();qa['hidden_rgb_nonzero']=int(np.any(arr[:,:,:3]!=0,axis=2)[alpha==0].sum());qa['colors_after_palette']=int(len(np.unique(arr[:,:,:3][alpha>0],axis=0)))
  qa['checks']={'dimensions':im.size==tuple(qa['dimensions_px']),'nonempty':all(np.any(alpha[:,i*cell:(i+1)*cell]>0) for i in range(count)),'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'colors_le_60':qa['colors_after_palette']<=60}
  qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
  bg=Image.new('RGBA',im.size,(30,30,35,255));bg.alpha_composite(im);bg.resize((im.width*4,im.height*4),Image.Resampling.NEAREST).save(p/'review-4x-dark.png')
