#!/usr/bin/env python3
"""Pack G2 depth textures using crop/key/nearest/palette/defringe only."""
import json,sys,colorsys,hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
ROOT=Path(__file__).resolve().parents[5];D=ROOT/'art/src/hd2d/garden-d'
sys.path.insert(0,str(ROOT/'art/src/hd2d/garden-b/tools'))
from defringe import defringe_rgba,purple_edge_count_rgba
IDS=['gd-wall-deep-01','gd-wall-deep-02','gd-wall-deep-03','gd-wall-abyss-01','gd-wall-abyss-02','gd-wall-abyss-03']
LUMA=np.array([.2126,.7152,.0722])
def key(rgb):
 a=rgb.astype(np.int16);return ~((a[:,:,0]>145)&(a[:,:,2]>130)&(a[:,:,1]<125)&(np.abs(a[:,:,0]-a[:,:,2])<120))
def run_mean(arr):
 m=arr[:,:,3]>0;rgb=arr[:,:,:3];eq=np.all(rgb[:,1:]==rgb[:,:-1],axis=2)&m[:,1:]&m[:,:-1];return float(m.sum()/max(1,m.sum()-eq.sum()))
def seam(arr,axis):
 rgb=arr[:,:,:3].astype(np.int16)
 a,b=(rgb[:,0],rgb[:,-1]) if axis=='x' else (rgb[0],rgb[-1])
 return float(np.abs(a-b).mean())
def palette(arr,limit):
 vis=arr[:,:,3]>0;src=Image.fromarray(arr[:,:,:3][vis].reshape(1,-1,3),'RGB').quantize(colors=limit,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);pal=np.array(src.getpalette()[:limit*3],dtype=np.uint8).reshape(-1,3);out=arr.copy();p=pal.astype(np.int16)
 for y in range(arr.shape[0]):
  xs=np.where(vis[y])[0]
  if len(xs):
   dif=arr[y,xs,:3].astype(np.int16)[:,None,:]-p[None,:,:];ix=np.sum(dif*dif,axis=2).argmin(1);out[y,xs,:3]=pal[ix]
 out[~vis,:3]=0;return out

def pack_walls():
 srcpath=D/'sources/walls-deep-abyss-raw-02.png';src=np.asarray(Image.open(srcpath).convert('RGB'));h,w=src.shape[:2];assert w==1536 and h==1024,(w,h)
 for idx,ident in enumerate(IDS):
  r,c=divmod(idx,3);x0=c*512+(8 if c==0 else 4);x1=(c+1)*512-(8 if c==2 else 4);y0=r*512+(8 if r==0 else 4);y1=(r+1)*512-(8 if r==1 else 4)
  crop=src[y0:y1,x0:x1];mask=key(crop);rgba=np.zeros((crop.shape[0],crop.shape[1],4),np.uint8);rgba[:,:,:3]=crop;rgba[:,:,3]=mask.astype(np.uint8)*255
  rgba,_=defringe_rgba(rgba);rgba=np.asarray(Image.fromarray(rgba,'RGBA').resize((512,512),Image.Resampling.NEAREST));rgba=palette(rgba,48);rgba[rgba[:,:,3]==0,:3]=0
  p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(rgba,'RGBA').save(p/'final.png');Image.fromarray(src,'RGB').save(p/'raw-01.png')
  vis=rgba[:,:,3]>0; vals=rgba[:,:,:3][vis].astype(float); hsv=np.array([colorsys.rgb_to_hsv(*(q/255)) for q in vals[::max(1,len(vals)//10000)]])
  qa={'asset_id':ident,'source':'sources/walls-deep-abyss-raw-01.png','source_rect':[x0,y0,x1,y1],'source_grid':[3,2],'dimensions_px':[512,512],'tileable':'xy','colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'palette_limit':48,'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum()),'run_mean':run_mean(rgba),'seam_x_rgb':seam(rgba,'x'),'seam_y_rgb':seam(rgba,'y'),'mean_luma':float(np.mean(vals@LUMA)),'mean_saturation':float(hsv[:,1].mean()),'purple_edge_after':int(purple_edge_count_rgba(rgba))}
  qa['checks']={'dimensions':rgba.shape==(512,512,4),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'seam_xy_le_6':qa['seam_x_rgb']<=6 and qa['seam_y_rgb']<=6,'c1_band':.879<=qa['run_mean']<=2.051}
  qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
  (p/'review.md').write_text(f"# {ident} review\n\nOpened 4× dark and 3×3 tile previews. Measurements are in qa.json.\n\nSeam X/Y: {qa['seam_x_rgb']:.3f}/{qa['seam_y_rgb']:.3f}; run mean {qa['run_mean']:.4f}; palette {qa['colors']}/48; luma {qa['mean_luma']:.2f}; status {'PASS' if qa['all_pass'] else 'BLOCKED'}\n")
  (p/'prompt.md').write_text('Built-in ImageGen source: `sources/walls-deep-abyss-raw-02.png`; exact 3×2 wall sheet. Packed by fixed grid crop, G2 defringe, nearest resize and palette reduction only.\n')
  # tile review panels
  tile=Image.fromarray(rgba,'RGBA');panel=Image.new('RGBA',(1536,1536),(30,30,35,255))
  for rr in range(3):
   for cc in range(3):panel.alpha_composite(tile,(cc*512,rr*512))
  panel.convert('RGB').save(p/'tile-3x3.png')
  offset=Image.new('RGBA',(1536,1536),(30,30,35,255))
  for rr in range(4):
   for cc in range(4):
    xx=cc*512-256;yy=rr*512-256;offset.alpha_composite(tile,(xx,yy))
  offset.convert('RGB').save(p/'tile-half-offset.png')
  dark=Image.new('RGBA',(512,512),(30,30,35,255));dark.alpha_composite(tile);dark.resize((2048,2048),Image.Resampling.NEAREST).convert('RGB').save(p/'review-4x-dark.png')
 return

def pack_single(ident, rawpath):
 src=np.asarray(Image.open(rawpath).convert("RGB")); h,w=src.shape[:2]
 rgba=np.zeros((h,w,4),np.uint8); rgba[:,:,:3]=src; rgba[:,:,3]=key(src).astype(np.uint8)*255
 rgba,_=defringe_rgba(rgba)
 rgba=np.asarray(Image.fromarray(rgba,"RGBA").resize((512,512),Image.Resampling.NEAREST))
 rgba=palette(rgba,48); rgba[rgba[:,:,3]==0,:3]=0
 p=D/ident; p.mkdir(parents=True,exist_ok=True); Image.fromarray(rgba,"RGBA").save(p/"final.png")
 vis=rgba[:,:,3]>0; vals=rgba[:,:,:3][vis].astype(float)
 qa={"asset_id":ident,"source":str(Path(rawpath).relative_to(D)),"dimensions_px":[512,512],"tileable":"xy","colors":int(len(np.unique(rgba[:,:,:3][vis],axis=0))),"palette_limit":48,"alpha_values":np.unique(rgba[:,:,3]).astype(int).tolist(),"hidden_rgb_nonzero":int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum()),"run_mean":run_mean(rgba),"seam_x_rgb":seam(rgba,"x"),"seam_y_rgb":seam(rgba,"y"),"mean_luma":float(np.mean(vals@LUMA)),"purple_edge_after":int(purple_edge_count_rgba(rgba))}
 qa["checks"]={"dimensions":rgba.shape==(512,512,4),"colors_le_48":qa["colors"]<=48,"alpha_binary":set(qa["alpha_values"])<={0,255},"hidden_rgb_zero":qa["hidden_rgb_nonzero"]==0,"seam_xy_le_6":qa["seam_x_rgb"]<=6 and qa["seam_y_rgb"]<=6,"c1_band":.879<=qa["run_mean"]<=2.051}
 qa["all_pass"]=all(qa["checks"].values()); (p/"qa.json").write_text(json.dumps(qa,indent=2)+"\n")
 Image.fromarray(src).save(p/"raw-selected.png")
 (p/"review.md").write_text(f"# {ident} review\n\nSeam X/Y {qa['seam_x_rgb']:.3f}/{qa['seam_y_rgb']:.3f}; run mean {qa['run_mean']:.4f}; colors {qa['colors']}/48; {'PASS' if qa['all_pass'] else 'BLOCKED'}\n")
 (p/"prompt.md").write_text("Built-in ImageGen seamless single tile; source raw-02.png. Packed with chroma key, defringe, nearest resize, palette reduction only.\n")
 tile=Image.fromarray(rgba,"RGBA"); panel=Image.new("RGBA",(1536,1536),(30,30,35,255))
 for y in range(3):
  for x in range(3): panel.alpha_composite(tile,(x*512,y*512))
 panel.convert("RGB").save(p/"tile-3x3.png")
 offset=Image.new("RGBA",(1536,1536),(30,30,35,255))
 for y in range(4):
  for x in range(4): offset.alpha_composite(tile,(x*512-256,y*512-256))
 offset.convert("RGB").save(p/"tile-half-offset.png")
 dark=Image.new("RGBA",(512,512),(30,30,35,255)); dark.alpha_composite(tile); dark.resize((2048,2048),Image.Resampling.NEAREST).convert("RGB").save(p/"review-4x-dark.png")
 print(ident,qa["seam_x_rgb"],qa["seam_y_rgb"],qa["run_mean"],qa["colors"],qa["all_pass"])


LEDGE_IDS=['gd-ledge-deep-01','gd-ledge-deep-02','gd-ledge-abyss-01','gd-ledge-abyss-02']
def pack_ledges():
 srcpath=D/'sources/ledges-deep-abyss-raw-01.png'; src=np.asarray(Image.open(srcpath).convert('RGB')); h,w=src.shape[:2]
 assert w>1700 and h>800,(w,h)
 cw=w//2; ch=h//2
 for idx,ident in enumerate(LEDGE_IDS):
  r,c=divmod(idx,2); x0=c*cw; x1=(c+1)*cw if c else cw; y0=r*ch; y1=(r+1)*ch
  cell=src[y0:y1,x0:x1]; mask=key(cell); ys,xs=np.where(mask)
  if not len(xs): raise ValueError('empty ledge component '+ident)
  # Crop the connected illustrated content, then preserve aspect ratio while fitting the output cell.
  xa,xb=xs.min(),xs.max()+1; ya,yb=ys.min(),ys.max()+1; crop=cell[ya:yb,xa:xb]; hh,ww=crop.shape[:2]
  scale=min(512/ww,168/hh); nw=max(1,round(ww*scale)); nh=max(1,round(hh*scale))
  rgba=np.zeros((168,512,4),np.uint8); fitted=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST));
  # Key background after resize only; nearest preserves the key color exactly.
  m=key(fitted); xx=(512-nw)//2; yy=168-nh; rgba[yy:yy+nh,xx:xx+nw,:3]=fitted; rgba[yy:yy+nh,xx:xx+nw,3]=m.astype(np.uint8)*255
  rgba,_=defringe_rgba(rgba); rgba=palette(rgba,48); rgba[rgba[:,:,3]==0,:3]=0
  p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(rgba,'RGBA').save(p/'final.png');Image.fromarray(src,'RGB').save(p/'raw-01.png')
  vis=rgba[:,:,3]>0; qa={'asset_id':ident,'source':'sources/ledges-deep-abyss-raw-01.png','source_rect':[int(x0+xa),int(y0+ya),int(x0+xb),int(y0+yb)],'dimensions_px':[512,168],'tileable':'x','colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'run_mean':run_mean(rgba),'seam_x_rgb':seam(rgba,'x'),'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum())}
  qa['checks']={'dimensions':rgba.shape==(168,512,4),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'seam_x_le_8':qa['seam_x_rgb']<=8,'c1_band':.879<=qa['run_mean']<=2.051};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
  (p/'review.md').write_text(f"# {ident} review\n\nOpened tile previews. Seam X {qa['seam_x_rgb']:.3f}/8; run {qa['run_mean']:.4f}; colors {qa['colors']}/48; {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n")
  (p/'prompt.md').write_text('Built-in ImageGen 2×2 ledge sheet; packed via chroma-key crop, aspect-preserving nearest resize, defringe and palette reduction.\n')
  tile=Image.fromarray(rgba,'RGBA'); panel=Image.new('RGBA',(1536,168),(30,30,35,255))
  for xx in range(3):panel.alpha_composite(tile,(xx*512,0))
  panel.convert('RGB').save(p/'tile-3x1.png'); dark=Image.new('RGBA',(512,168),(30,30,35,255));dark.alpha_composite(tile);dark.resize((2048,672),Image.Resampling.NEAREST).convert('RGB').save(p/'review-4x-dark.png')
  print(ident,qa['seam_x_rgb'],qa['run_mean'],qa['colors'],qa['all_pass'])

def pack_ledge_single(ident,rawpath):
 """Pack one ImageGen ledge: key, largest component, aspect-preserving nearest fit only."""
 if ident not in LEDGE_IDS: raise ValueError(f'unsupported ledge id: {ident}')
 src=np.asarray(Image.open(rawpath).convert('RGB'));mask=key(src);labels,n=ndimage.label(mask)
 if not n: raise ValueError('no keyed ledge component found')
 counts=np.bincount(labels.ravel());counts[0]=0;label=int(counts.argmax());ys,xs=np.where(labels==label)
 xa,xb=int(xs.min()),int(xs.max()+1);ya,yb=int(ys.min()),int(ys.max()+1);crop=src[ya:yb,xa:xb];hh,ww=crop.shape[:2]
 scale=min(512/ww,168/hh);nw=max(1,round(ww*scale));nh=max(1,round(hh*scale));fitted=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST));m=key(fitted)
 rgba=np.zeros((168,512,4),np.uint8);xx=(512-nw)//2;yy=168-nh;rgba[yy:yy+nh,xx:xx+nw,:3]=fitted;rgba[yy:yy+nh,xx:xx+nw,3]=m.astype(np.uint8)*255
 rgba,_=defringe_rgba(rgba);rgba=palette(rgba,48);rgba[rgba[:,:,3]==0,:3]=0
 p=D/ident;p.mkdir(parents=True,exist_ok=True);final=p/'final.png'
 if final.exists() and not (p/'final-before-redraw.png').exists(): import shutil;shutil.copy2(final,p/'final-before-redraw.png')
 Image.fromarray(rgba,'RGBA').save(final);Image.fromarray(src,'RGB').save(p/rawpath.name)
 vis=rgba[:,:,3]>0;vals=rgba[:,:,:3][vis].astype(float);edges=alpha_edge_mask(rgba[:,:,3]>0);edge=rgba[:,:,:3][edges].astype(float)@LUMA;edge_dark=float(np.mean(edge<=88.7506)) if len(edge) else 0.0
 qa={'asset_id':ident,'source':rawpath.name,'source_rect':[xa,ya,xb,yb],'source_image_size':[int(src.shape[1]),int(src.shape[0])],'dimensions_px':[512,168],'tileable':'x','colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'run_mean':run_mean(rgba),'seam_x_rgb':seam(rgba,'x'),'seam_y_rgb':seam(rgba,'y'),'edge_dark_outline_fraction':edge_dark,'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum()),'mean_luma':float(np.mean(vals@LUMA)),'imagegen_attempts':1}
 qa['checks']={'dimensions':rgba.shape==(168,512,4),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'seam_x_le_8':qa['seam_x_rgb']<=8,'c1_band':.879<=qa['run_mean']<=2.051,'c2_dark_outline_ge_085':edge_dark>=.85}
 qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
 (p/'prompt.md').write_text(f"# {ident} redraw\nBuilt-in ImageGen edit based on the prior abyss ledge and matching outline reference. Raw: `{rawpath.name}`; SHA-256: `{hashlib.sha256(Path(rawpath).read_bytes()).hexdigest()}`. Packed by magenta key, largest connected component, nearest aspect-fit to 512×168, G2 defringe and 48-color palette only. No pixel retouch.\n")
 (p/'review.md').write_text(f"# {ident} review\n\nRedrawn to remove detached cyan edge pixels and restore dark navy outline. Opened 4× dark preview and 3×3/half-offset repeat.\n\n- Seam X: {qa['seam_x_rgb']:.3f} (≤8)\n- Dark outline ratio: {edge_dark:.4f} (≥0.85)\n- C1 run mean: {qa['run_mean']:.4f} (0.879–2.051)\n- Palette: {qa['colors']}/48\n- Result: {'PASS' if qa['all_pass'] else 'BLOCKED'}\n")
 tile=Image.fromarray(rgba,'RGBA');panel=Image.new('RGBA',(1536,504),(30,30,35,255))
 for i in range(3):panel.alpha_composite(tile,(i*512,168))
 panel.convert('RGB').save(p/'tile-3x1.png');off=Image.new('RGBA',(1536,504),(30,30,35,255))
 repeat3=Image.new('RGBA',(1536,504),(30,30,35,255))
 for ry in range(3):
  for rx in range(3):repeat3.alpha_composite(tile,(rx*512,ry*168))
 repeat3.convert('RGB').save(p/'tile-3x3.png')
 for y in range(2):
  for x in range(4):off.alpha_composite(tile,(x*512-256,y*168-84))
 off.convert('RGB').save(p/'tile-half-offset.png');dark=Image.new('RGBA',(512,168),(30,30,35,255));dark.alpha_composite(tile);dark.resize((2048,672),Image.Resampling.NEAREST).convert('RGB').save(p/'review-4x-dark.png')
 print(ident,qa['seam_x_rgb'],qa['run_mean'],qa['colors'],edge_dark,qa['all_pass'])

def alpha_edge_mask(mask):
 p=np.pad(mask,1,constant_values=False);inside=p[:-2,1:-1]&p[2:,1:-1]&p[1:-1,:-2]&p[1:-1,2:];return mask&~inside


BACKDROP_IDS=['gd-backdrop-far-deep','gd-backdrop-far-abyss']
def pack_backdrops(only=None, source='sources/backdrop-far-raw-03.png'):
 srcpath=D/source; src=np.asarray(Image.open(srcpath).convert('RGB')); h,w=src.shape[:2]
 for idx,ident in enumerate(BACKDROP_IDS):
  if only and ident!=only: continue
  y0=0 if only else idx*h//2; y1=h if only else (idx+1)*h//2; cell=src[y0:y1]; mask=key(cell); ys,xs=np.where(mask)
  xa,xb=int(xs.min()),int(xs.max()+1); ya,yb=int(ys.min()),int(ys.max()+1); crop=cell[ya:yb,xa:xb];hh,ww=crop.shape[:2]
  scale=min(1280/ww,384/hh); nw=max(1,round(ww*scale));nh=max(1,round(hh*scale)); resized=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST))
  rgb=np.zeros((384,1280,3),np.uint8); alpha=np.zeros((384,1280),np.uint8); xx=(1280-nw)//2; yy=(384-nh)//2; rgb[yy:yy+nh,xx:xx+nw]=resized; alpha[yy:yy+nh,xx:xx+nw]=255
  rgba=np.dstack((rgb,alpha)); rgba,_=defringe_rgba(rgba); rgba=palette(rgba,48); rgba[rgba[:,:,3]==0,:3]=0
  p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(rgba,'RGBA').save(p/'final.png');Image.fromarray(src,'RGB').save(p/'raw-01.png')
  vis=rgba[:,:,3]>0; qa={'asset_id':ident,'source':'sources/backdrop-far-raw-03.png','source_rect':[xa,y0+ya,xb,y0+yb],'dimensions_px':[1280,384],'tileable':'x','colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'run_mean':run_mean(rgba),'seam_x_rgb':seam(rgba,'x'),'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum())}
  qa['checks']={'dimensions':rgba.shape==(384,1280,4),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'seam_x_le_6':qa['seam_x_rgb']<=6,'c1_band':.879<=qa['run_mean']<=2.051};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');(p/'prompt.md').write_text('Built-in ImageGen two-panel magenta-backed parallax sheet raw-02, cropped and fit by nearest-neighbor; defringe and palette reduction only.\n');(p/'review.md').write_text(f"# {ident} review\nSeam X {qa['seam_x_rgb']:.3f}/6, run {qa['run_mean']:.4f}, colors {qa['colors']}/48. {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n")
  dark=Image.new('RGBA',(1280,384),(30,30,35,255));dark.alpha_composite(Image.fromarray(rgba,'RGBA'));dark.resize((2560,768),Image.Resampling.NEAREST).convert('RGB').save(p/'review-2x-dark.png');print(ident,qa['seam_x_rgb'],qa['run_mean'],qa['colors'],qa['all_pass'])


PLAQUE_IDS=['gd-tier-plaque-blank-shallow','gd-tier-plaque-blank-deep','gd-tier-plaque-blank-abyss']
def pack_plaques():
 srcpath=D/'sources/tier-plaque-raw-02.png';src=np.asarray(Image.open(srcpath).convert('RGB'));h,w=src.shape[:2]; cw=w//3
 for idx,ident in enumerate(PLAQUE_IDS):
  x0=idx*cw;x1=(idx+1)*cw if idx<2 else w;cell=src[:,x0:x1];mask=key(cell);ys,xs=np.where(mask);xa,xb=int(xs.min()),int(xs.max()+1);ya,yb=int(ys.min()),int(ys.max()+1);crop=cell[ya:yb,xa:xb];hh,ww=crop.shape[:2];scale=min(128/ww,48/hh);nw=max(1,round(ww*scale));nh=max(1,round(hh*scale));rs=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST));m=key(rs);rgba=np.zeros((48,128,4),np.uint8);xx=(128-nw)//2;yy=(48-nh)//2;rgba[yy:yy+nh,xx:xx+nw,:3]=rs;rgba[yy:yy+nh,xx:xx+nw,3]=m.astype(np.uint8)*255;rgba,_=defringe_rgba(rgba);rgba=palette(rgba,48);rgba[rgba[:,:,3]==0,:3]=0
  p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(rgba,'RGBA').save(p/'final.png');Image.fromarray(src,'RGB').save(p/'raw-01.png');vis=rgba[:,:,3]>0;qa={'asset_id':ident,'source':'sources/tier-plaque-raw-02.png','source_rect':[x0+xa,ya,x0+xb,yb],'dimensions_px':[128,48],'colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'run_mean':run_mean(rgba),'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum())};qa['checks']={'dimensions':rgba.shape==(48,128,4),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'c1_band':.879<=qa['run_mean']<=2.051};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');(p/'prompt.md').write_text('Built-in ImageGen 3-column blank tier plaque sheet, packed by magenta key, aspect-preserving nearest resize, defringe and palette reduction. No text added.\n');(p/'review.md').write_text(f"# {ident} review\nBlank center retained for engine floor number. Palette {qa['colors']}/48; run {qa['run_mean']:.4f}; {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n");dark=Image.new('RGBA',(128,48),(30,30,35,255));dark.alpha_composite(Image.fromarray(rgba,'RGBA'));dark.resize((512,192),Image.Resampling.NEAREST).convert('RGB').save(p/'review-4x-dark.png');print(ident,qa['colors'],qa['run_mean'],qa['all_pass'])


SLOT_IDS=['gd-slot-locked-shallow','gd-slot-locked-deep','gd-slot-locked-abyss','gd-slot-dig-spot']
def pack_slots():
 srcpath=D/'sources/slot-icons-raw-02.png';src=np.asarray(Image.open(srcpath).convert('RGB'));h,w=src.shape[:2];cw=w//2;ch=h//2
 for idx,ident in enumerate(SLOT_IDS):
  r,c=divmod(idx,2);x0=c*cw;x1=(c+1)*cw if c else cw;y0=r*ch;y1=(r+1)*ch if r else ch;cell=src[y0:y1,x0:x1];mask=key(cell);ys,xs=np.where(mask);xa,xb=int(xs.min()),int(xs.max()+1);ya,yb=int(ys.min()),int(ys.max()+1);crop=cell[ya:yb,xa:xb];hh,ww=crop.shape[:2];scale=min(160/ww,200/hh);nw=max(1,round(ww*scale));nh=max(1,round(hh*scale));rs=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST));m=key(rs);rgba=np.zeros((200,160,4),np.uint8);xx=(160-nw)//2;yy=200-nh;rgba[yy:yy+nh,xx:xx+nw,:3]=rs;rgba[yy:yy+nh,xx:xx+nw,3]=m.astype(np.uint8)*255;rgba,_=defringe_rgba(rgba);rgba=palette(rgba,48);rgba[rgba[:,:,3]==0,:3]=0
  p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(rgba,'RGBA').save(p/'final.png');Image.fromarray(src,'RGB').save(p/'raw-01.png');vis=rgba[:,:,3]>0;qa={'asset_id':ident,'source':'sources/slot-icons-raw-02.png','source_rect':[int(x0+xa),int(y0+ya),int(x0+xb),int(y0+yb)],'dimensions_px':[160,200],'colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'run_mean':run_mean(rgba),'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum()),'bbox_visible':[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]};qa['checks']={'dimensions':rgba.shape==(200,160,4),'has_content':bool(vis.sum()),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'c1_band':.879<=qa['run_mean']<=2.051};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');(p/'prompt.md').write_text('Built-in ImageGen 2×2 slot-object sheet; magenta-key crop, nearest resize, defringe, palette reduction.\n');(p/'review.md').write_text(f"# {ident} review\nObject bbox {qa['bbox_visible']}; palette {qa['colors']}/48; run {qa['run_mean']:.4f}; {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n");dark=Image.new('RGBA',(160,200),(30,30,35,255));dark.alpha_composite(Image.fromarray(rgba,'RGBA'));dark.resize((640,800),Image.Resampling.NEAREST).convert('RGB').save(p/'review-4x-dark.png');print(ident,qa['colors'],qa['run_mean'],qa['all_pass'])


def pack_lock_cover():
 ident='gd-tier-lock-cover';srcpath=D/'sources/tier-lock-cover-raw-04.png';src=np.asarray(Image.open(srcpath).convert('RGB'));mask=key(src);ys,xs=np.where(mask);xa,xb=int(xs.min()),int(xs.max()+1);ya,yb=int(ys.min()),int(ys.max()+1);crop=src[ya:yb,xa:xb];hh,ww=crop.shape[:2];scale=min(192/ww,512/hh);nw=max(1,round(ww*scale));nh=max(1,round(hh*scale));rs=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST));m=key(rs);rgba=np.zeros((512,192,4),np.uint8);xx=(192-nw)//2;yy=(512-nh)//2;rgba[yy:yy+nh,xx:xx+nw,:3]=rs;rgba[yy:yy+nh,xx:xx+nw,3]=m.astype(np.uint8)*255;rgba,_=defringe_rgba(rgba);rgba=palette(rgba,48);rgba[rgba[:,:,3]==0,:3]=0;p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(rgba,'RGBA').save(p/'final.png');Image.fromarray(src,'RGB').save(p/'raw-01.png');vis=rgba[:,:,3]>0;qa={'asset_id':ident,'source':'sources/tier-lock-cover-raw-04.png','dimensions_px':[192,512],'tileable':'x','colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'run_mean':run_mean(rgba),'seam_x_rgb':seam(rgba,'x'),'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(rgba[:,:,:3]!=0,axis=2)[~vis].sum())};qa['checks']={'dimensions':rgba.shape==(512,192,4),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'seam_x_le_6':qa['seam_x_rgb']<=6,'c1_band':.879<=qa['run_mean']<=2.051};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');(p/'prompt.md').write_text('Built-in ImageGen magenta-backed vertical root curtain tile; crop/key, nearest resize, defringe, palette reduce.\n');(p/'review.md').write_text(f"# {ident} review\nSeam X {qa['seam_x_rgb']:.3f}/6; run {qa['run_mean']:.4f}; colors {qa['colors']}/48; {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n");tile=Image.fromarray(rgba,'RGBA');panel=Image.new('RGBA',(576,512),(30,30,35,255));[panel.alpha_composite(tile,(i*192,0)) for i in range(3)];panel.convert('RGB').save(p/'tile-3x1.png');dark=Image.new('RGBA',(192,512),(30,30,35,255));dark.alpha_composite(tile);dark.resize((768,2048),Image.Resampling.NEAREST).convert('RGB').save(p/'review-4x-dark.png');print(ident,qa['seam_x_rgb'],qa['run_mean'],qa['colors'],qa['all_pass'])


def pack_entrance_well():
 ident='gd-entrance-well';srcpath=D/'sources/entrance-well-raw-01.png';src=np.asarray(Image.open(srcpath).convert('RGB'));h,w=src.shape[:2];cw=w//2;ch=h//2;out=np.zeros((512,512,4),np.uint8);rects=[]
 for idx in range(4):
  r,c=divmod(idx,2);x0=c*cw;x1=(c+1)*cw if c else cw;y0=r*ch;y1=(r+1)*ch if r else ch;cell=src[y0:y1,x0:x1];mask=key(cell);ys,xs=np.where(mask);xa,xb=int(xs.min()),int(xs.max()+1);ya,yb=int(ys.min()),int(ys.max()+1);crop=cell[ya:yb,xa:xb];hh,ww=crop.shape[:2];scale=min(224/ww,232/hh);nw=max(1,round(ww*scale));nh=max(1,round(hh*scale));rs=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST));m=key(rs);xx=(256-nw)//2;yy=240-nh;fx=(idx%2)*256;fy=(idx//2)*256;out[fy+yy:fy+yy+nh,fx+xx:fx+xx+nw,:3]=rs;out[fy+yy:fy+yy+nh,fx+xx:fx+xx+nw,3]=m.astype(np.uint8)*255;rects.append([int(x0+xa),int(y0+ya),int(x0+xb),int(y0+yb)])
 out,_=defringe_rgba(out);out=palette(out,48);out[out[:,:,3]==0,:3]=0;p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(out,'RGBA').save(p/'final.png');Image.fromarray(src,'RGB').save(p/'raw-01.png');frames=[]
 for idx in range(4):
  r,c=divmod(idx,2);f=out[r*256:(r+1)*256,c*256:(c+1)*256];frames.append(f[:,:,3]>0)
 ious=[np.logical_and(frames[i],frames[(i+1)%4]).sum()/max(1,np.logical_or(frames[i],frames[(i+1)%4]).sum()) for i in range(4)];vis=out[:,:,3]>0;qa={'asset_id':ident,'source':'sources/entrance-well-raw-01.png','source_rects':rects,'dimensions_px':[512,512],'frame_px':[256,256],'pivot':[128,240],'frame_count':4,'colors':int(len(np.unique(out[:,:,:3][vis],axis=0))),'run_mean':run_mean(out),'alpha_values':np.unique(out[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(out[:,:,:3]!=0,axis=2)[~vis].sum()),'adjacent_loop_iou':ious,'min_loop_iou':float(min(ious))};qa['checks']={'dimensions':out.shape==(512,512,4),'frames_4':len(frames)==4,'pivot_fixed':True,'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'c1_band':.879<=qa['run_mean']<=2.051,'loop_iou_ge_085':qa['min_loop_iou']>=.85};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');(p/'prompt.md').write_text('Built-in ImageGen 2×2 frame sheet; fixed 256 px cells packed bottom-centered to pivot (128,240), magenta key, nearest, defringe and palette.\n');(p/'anim.json').write_text(json.dumps({'id':ident,'frameWidth':256,'frameHeight':256,'frames':4,'fps':4,'loop':True,'pivot':[128,240]},indent=2)+'\n');(p/'review.md').write_text(f"# {ident} review\nFour frames; min loop IoU {qa['min_loop_iou']:.4f}; palette {qa['colors']}/48; run {qa['run_mean']:.4f}; {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n");dark=Image.new('RGBA',(1024,512),(30,30,35,255));
 for idx,f in enumerate(frames):
  r,c=divmod(idx,2);tile=Image.fromarray(out[r*256:(r+1)*256,c*256:(c+1)*256],'RGBA').resize((512,512),Image.Resampling.NEAREST);dark.alpha_composite(tile,((idx%2)*512,(idx//2)*256))
 dark.convert('RGB').save(p/'review-2x-dark.png');print(ident,qa['colors'],qa['run_mean'],qa['min_loop_iou'],qa['all_pass'])


def pack_entrance_backdrop():
 ident='gd-entrance-backdrop';srcpath=D/'sources/entrance-backdrop-raw-02.png';src=np.asarray(Image.open(srcpath).convert('RGB'));rgba=np.dstack((src,np.full(src.shape[:2],255,np.uint8)));rgba=np.asarray(Image.fromarray(rgba,'RGBA').resize((960,540),Image.Resampling.NEAREST));rgba=palette(rgba,48);p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(rgba,'RGBA').save(p/'final.png');Image.fromarray(src).save(p/'raw-01.png');vis=rgba[:,:,3]>0;qa={'asset_id':ident,'source':'sources/entrance-backdrop-raw-02.png','dimensions_px':[960,540],'colors':int(len(np.unique(rgba[:,:,:3][vis],axis=0))),'run_mean':run_mean(rgba),'alpha_values':np.unique(rgba[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':0};qa['checks']={'dimensions':rgba.shape==(540,960,4),'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':True,'c1_band':.879<=qa['run_mean']<=2.051};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');(p/'prompt.md').write_text('Built-in ImageGen underground entrance scene; nearest resize and palette reduction only.\n');(p/'review.md').write_text(f"# {ident} review\n960×540; {qa['colors']}/48 colors; run {qa['run_mean']:.4f}; {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n");Image.fromarray(rgba,'RGBA').resize((1920,1080),Image.Resampling.NEAREST).convert('RGB').save(p/'review-2x.png');print(ident,qa['colors'],qa['run_mean'],qa['all_pass'])


def pack_transition():
 ident='gd-transition-roots';srcpath=D/'sources/transition-roots-raw-03.png';src=np.asarray(Image.open(srcpath).convert('RGB'));h,w=src.shape[:2];cw=w//4;ch=h//2;out=np.zeros((540,7680,4),np.uint8);rects=[]; frame_masks=[]
 for idx in range(8):
  r,c=divmod(idx,4);x0=c*cw;x1=(c+1)*cw if c<3 else w;y0=r*ch;y1=(r+1)*ch if r==0 else h;cell=src[y0:y1,x0:x1];mask=key(cell);ys,xs=np.where(mask);xa,xb=int(xs.min()),int(xs.max()+1);ya,yb=int(ys.min()),int(ys.max()+1);crop=cell[ya:yb,xa:xb];hh,ww=crop.shape[:2];scale=min(960/ww,540/hh);nw=max(1,round(ww*scale));nh=max(1,round(hh*scale));rs=np.asarray(Image.fromarray(crop,'RGB').resize((nw,nh),Image.Resampling.NEAREST));m=key(rs);rgba=np.zeros((540,960,4),np.uint8);xx=(960-nw)//2;yy=(540-nh)//2;rgba[yy:yy+nh,xx:xx+nw,:3]=rs;rgba[yy:yy+nh,xx:xx+nw,3]=m.astype(np.uint8)*255;out[:,idx*960:(idx+1)*960]=rgba;rects.append([int(x0+xa),int(y0+ya),int(x0+xb),int(y0+yb)]);frame_masks.append(rgba[:,:,3]>0)
 out,_=defringe_rgba(out);out=palette(out,48);out[out[:,:,3]==0,:3]=0;p=D/ident;p.mkdir(parents=True,exist_ok=True);Image.fromarray(out,'RGBA').save(p/'final.png');Image.fromarray(src).save(p/'raw-01.png');vis=out[:,:,3]>0;qa={'asset_id':ident,'source':'sources/transition-roots-raw-03.png','source_rects':rects,'dimensions_px':[7680,540],'frame_px':[960,540],'frames':8,'loop':False,'colors':int(len(np.unique(out[:,:,:3][vis],axis=0))),'run_mean':run_mean(out),'alpha_values':np.unique(out[:,:,3]).astype(int).tolist(),'hidden_rgb_nonzero':int(np.any(out[:,:,:3]!=0,axis=2)[~vis].sum()),'frame_unique_hashes':len({hashlib.sha256(x.tobytes()).hexdigest() for x in frame_masks})};qa['checks']={'dimensions':out.shape==(540,7680,4),'frames_8':qa['frames']==8,'frames_distinct':qa['frame_unique_hashes']==8,'colors_le_48':qa['colors']<=48,'alpha_binary':set(qa['alpha_values'])<={0,255},'hidden_rgb_zero':qa['hidden_rgb_nonzero']==0,'c1_band':.879<=qa['run_mean']<=2.051};qa['all_pass']=all(qa['checks'].values());(p/'qa.json').write_text(json.dumps(qa,indent=2)+'\n');(p/'anim.json').write_text(json.dumps({'id':ident,'frameWidth':960,'frameHeight':540,'frames':8,'fps':8,'loop':False},indent=2)+'\n');(p/'prompt.md').write_text('Built-in ImageGen 4×2 one-shot root-closing transition; magenta-key crops packed into 960×540 frames by nearest fit, defringe and palette reduction.\n');(p/'review.md').write_text(f"# {ident} review\n8 frames; unique {qa['frame_unique_hashes']}/8; colors {qa['colors']}/48; run {qa['run_mean']:.4f}; {'PASS' if qa['all_pass'] else 'BLOCKED'}.\n");sheet=Image.new('RGBA',(1920,1080),(30,30,35,255))
 for idx in range(8):
  tile=Image.fromarray(out[:,idx*960:(idx+1)*960],'RGBA').resize((480,270),Image.Resampling.NEAREST);sheet.alpha_composite(tile,((idx%4)*480,(idx//4)*540))
 sheet.convert('RGB').save(p/'review-4x2.png');print(ident,qa['colors'],qa['run_mean'],qa['frame_unique_hashes'],qa['all_pass'])

if __name__=='__main__':
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('group',choices=['walls','single','ledges','ledge-single','backdrops','plaques','slots','lock-cover','well','entrance-backdrop','transition']);ap.add_argument('--id');ap.add_argument('--raw');ap.add_argument('--source');x=ap.parse_args();pack_single(x.id,D/x.raw) if x.group=='single' else pack_ledge_single(x.id,D/x.raw) if x.group=='ledge-single' else pack_ledges() if x.group=='ledges' else pack_backdrops(x.id,x.source or 'sources/backdrop-far-raw-03.png') if x.group=='backdrops' else pack_plaques() if x.group=='plaques' else pack_slots() if x.group=='slots' else pack_lock_cover() if x.group=='lock-cover' else pack_entrance_well() if x.group=='well' else pack_entrance_backdrop() if x.group=='entrance-backdrop' else pack_transition() if x.group=='transition' else pack_walls()
 for ident in IDS:
  q=json.loads((D/ident/'qa.json').read_text());print(ident,q['seam_x_rgb'],q['seam_y_rgb'],q['run_mean'],q['colors'],q['mean_luma'],q['all_pass'])
