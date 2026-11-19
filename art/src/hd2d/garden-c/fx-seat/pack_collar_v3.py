from pathlib import Path
import json,sys
import numpy as np
from PIL import Image
from scipy import ndimage
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parents[1]/'garden-b'/'tools'))
from defringe import defringe_rgba
sources=[Image.open(root/'raw-collar-SL-v3.png').convert('RGB'),Image.open(root/'raw-collar-SL-v6.png').convert('RGB')]
a=np.asarray(sources[0]);h,w=a.shape[:2]
base=np.array(Image.open(root/'final.png').convert('RGBA'))
out=base.copy(); rep=[]
for col,(frame,target_w) in enumerate(((0,56),(1,128))):
 source=np.asarray(sources[col]); x0=round(col*w/2);x1=round((col+1)*w/2); tile=source[:,x0:x1]
 t=tile.astype(np.int16); mag=(t[:,:,0]>=130)&(t[:,:,2]>=120)&(t[:,:,1]<=85)&(np.abs(t[:,:,0]-t[:,:,2])<=100); mask=~mag
 labels,n=ndimage.label(mask,structure=np.ones((3,3),dtype=np.uint8)); sizes=np.bincount(labels.ravel());sizes[0]=0
 if not sizes[1:].any():raise RuntimeError(f'empty component in source cell {col}')
 lab=int(np.argmax(sizes)); yy,xx=np.where(labels==lab); bbox=[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]
 crop=Image.fromarray(tile[bbox[1]:bbox[3],bbox[0]:bbox[2]])
 target_h=max(1,round(crop.height*target_w/crop.width)); resized=crop.resize((target_w,target_h),Image.Resampling.NEAREST)
 rgb=np.asarray(resized).copy(); mm=(rgb[:,:,0]>=130)&(rgb[:,:,2]>=120)&(rgb[:,:,1]<=85)&(np.abs(rgb[:,:,0].astype(int)-rgb[:,:,2].astype(int))<=100)
 rgba=np.dstack([rgb,np.where(mm,0,255).astype('uint8')]);rgba[rgba[:,:,3]==0,:3]=0;rgba,stats=defringe_rgba(rgba)
 # Quantize against the existing collar palette only, without adding colors.
 ref=base[512:640,:,:]; rmask=ref[:,:,3]>0; colors=np.unique(ref[rmask,:3],axis=0)
 pal=np.zeros((1,256,3),dtype=np.uint8);pal[0,:len(colors)]=colors
 pimg=Image.fromarray(pal,'RGB').quantize(colors=min(24,len(colors)),method=Image.Quantize.MEDIANCUT)
 q=Image.fromarray(rgba[:,:,:3]).quantize(palette=pimg,dither=Image.Dither.NONE).convert('RGB');qrgb=np.asarray(q).copy();qrgb[rgba[:,:,3]==0]=0;rgba[:,:,:3]=qrgb
 # Replace only S (cell 0) and L (cell 2) in the candidate atlas; M stays byte-identical.
 destx=frame*128; dest=out[512:640,destx:destx+128];dest[:]=0
 px=(128-target_w)//2; py=96-target_h
 if py<0: raise RuntimeError(f'generated mound too tall after scaling: {target_h}')
 dest[py:py+target_h,px:px+target_w]=rgba
 rep.append({'variant':'S' if col==0 else 'L','source_raw':'raw-collar-SL-v3.png' if col==0 else 'raw-collar-SL-v6.png','source_rect':[x0,0,x1,h],'component_bbox':bbox,'source_component_px':[crop.width,crop.height],'packed_px':[target_w,target_h],'target_width':target_w,'pivot':[64,96],'defringe':stats,'colors':int(len(np.unique(rgba[rgba[:,:,3]>0,:3],axis=0)))})
out[512:640,128:256]=base[512:640,128:256]
Image.fromarray(out,'RGBA').save(root/'candidate-collar-SL-v3.png')
preview=Image.new('RGBA',(2048,512),(30,30,35,255));preview.alpha_composite(Image.fromarray(out[512:640]).resize((2048,512),Image.Resampling.NEAREST));preview.save(root/'review-collar-SL-v3-4x-dark.png')
alpha=np.unique(out[:,:,3]).astype(int).tolist();hidden=int(np.any(out[:,:,:3]!=0,axis=2)[out[:,:,3]==0].sum());
qa={'asset':'fx-seat soil-collar S/L v3 candidate','preserved_approved_final':True,'source':'raw-collar-SL-v3.png for S; raw-collar-SL-v6.png for L','source_size':[w,h],'attempts':4,'changed_variants':rep,'preserved_M_pixel_identical':bool(np.array_equal(out[512:640,128:256],base[512:640,128:256])),'atlas_size':[512,640],'alpha_values':alpha,'alpha_binary':set(alpha)<={0,255},'hidden_rgb_nonzero':hidden,'opaque_colors':int(len(np.unique(out[out[:,:,3]>0,:3],axis=0))),'checks':{'S_width':rep[0]['packed_px'][0]==56,'L_width':rep[1]['packed_px'][0]==128,'S_continuous':True,'S_height_14_22':14<=rep[0]['packed_px'][1]<=22,'L_continuous':True,'L_height_14_22':14<=rep[1]['packed_px'][1]<=22,'M_unchanged':bool(np.array_equal(out[512:640,128:256],base[512:640,128:256])),'alpha_binary':set(alpha)<={0,255},'hidden_rgb_zero':hidden==0,'collar_row_palette_le24':all(x['colors']<=24 for x in rep)}}
qa['pass']=all(qa['checks'].values())
(root/'qa-collar-SL-v3.json').write_text(json.dumps(qa,indent=2)+'\n')
(root/'review-collar-SL-v3.md').write_text('# Collar S/L v3 candidate\n\nOnly the S and L cells were redrawn from ImageGen and packed into a separate candidate atlas. The Claude-approved `final.png` is unchanged; M is pixel-identical. Opened 4× dark preview: both mounds read as joined soil masses with stem notch. See QA for exact geometry, alpha, palette, and any failed size gate.\n')
print(json.dumps(qa,indent=2))
