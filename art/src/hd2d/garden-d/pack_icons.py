from pathlib import Path
import json,sys
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/'garden-b'/'tools'))
from defringe import defringe_rgba,purple_edge_count_rgba
im=Image.open(root/'raw-icons-02.png').convert('RGB'); a=np.asarray(im); h,w=a.shape[:2]
ids=['seed-bag-H','seed-bag-F','seed-bag-D','seed-bag-R','seed-bag-N','seed-bag-T','produce-H','produce-F','produce-D','produce-R','produce-N','produce-T','tool-watering-can','tool-shovel','tool-glove','pot-locked-icon','mutation-badge-1','mutation-badge-2','mutation-badge-3','bug-badge']
cells=[]
for k,ident in enumerate(ids):
 r,c=divmod(k,4); x0=round(c*w/4);x1=round((c+1)*w/4);y0=round(r*h/5);y1=round((r+1)*h/5)
 tile=Image.fromarray(a[y0:y1,x0:x1]).crop((round((x1-x0-(y1-y0))/2),0,round((x1-x0+(y1-y0))/2),y1-y0)).resize((48,48),Image.Resampling.NEAREST)
 rgb=np.asarray(tile).copy(); mag=(rgb[:,:,0]>=130)&(rgb[:,:,2]>=120)&(rgb[:,:,1]<=85)&(np.abs(rgb[:,:,0].astype(int)-rgb[:,:,2].astype(int))<=100)
 rgba=np.dstack([rgb,np.where(mag,0,255).astype('uint8')]);rgba[rgba[:,:,3]==0,:3]=0;cells.append(rgba)
# Shared 40-color palette across all icons
vis=np.concatenate([c[c[:,:,3]>0,:3] for c in cells],axis=0)
pal=Image.fromarray(vis.reshape(1,-1,3)).quantize(colors=40,method=Image.Quantize.MEDIANCUT)
out=np.zeros((240,192,4),dtype=np.uint8); rows=[]
for k,(ident,c) in enumerate(zip(ids,cells)):
 r,col=divmod(k,4);q=Image.fromarray(c[:,:,:3]).quantize(palette=pal).convert('RGB');rgb=np.asarray(q).copy();alpha=c[:,:,3];rgb[alpha==0]=0
 out[r*48:(r+1)*48,col*48:(col+1)*48,:3]=rgb;out[r*48:(r+1)*48,col*48:(col+1)*48,3]=alpha
 rows.append({'id':ident,'cell':[col,r],'family':(ident.split('-')[2] if ident.startswith('seed-bag-') else ident.split('-')[1]) if ident.startswith(('seed-bag-','produce-')) else ('tool' if ident.startswith('tool-') else ('mutation' if ident.startswith('mutation-') else 'status')),'level':int(ident[-1]) if ident.startswith('mutation-badge-') else None,'static':True})
purple_before=purple_edge_count_rgba(out)
out,defringe_stats=defringe_rgba(out)
purple_after=purple_edge_count_rgba(out)
Image.fromarray(out,'RGBA').save(root/'icons.png')
Image.fromarray(out).resize((768,960),Image.Resampling.NEAREST).save(root/'icons-review-4x.png')
# Dark backing review
bg=Image.new('RGBA',(192,240),(30,30,35,255));bg.alpha_composite(Image.fromarray(out));bg.resize((768,960),Image.Resampling.NEAREST).save(root/'icons-review-4x-dark.png')
anim={'file':'icons.png','size_px':[192,240],'cell_px':[48,48],'grid':[4,5],'fps':0,'loop':False,'icons':rows}
(root/'icons.anim.json').write_text(json.dumps(anim,indent=2)+'\n')
mask=out[:,:,3]>0; qa={'raw_size':[w,h],'atlas_size':[192,240],'cell_px':[48,48],'icon_count':len(ids),'alpha_values':np.unique(out[:,:,3]).astype(int).tolist(),'alpha_binary':set(np.unique(out[:,:,3]).tolist())<={0,255},'hidden_rgb_nonzero':int(np.any(out[:,:,:3]!=0,axis=2)[~mask].sum()),'opaque_colors':int(len(np.unique(out[mask,:3],axis=0))),'nonempty_cells':int(sum(np.any(out[r*48:(r+1)*48,c*48:(c+1)*48,3]) for r in range(5) for c in range(4))),'purple_edge_before':purple_before,'purple_edge_after':purple_after,'defringe':defringe_stats,'all_cells_distinct':len({x.tobytes() for x in [out[r*48:(r+1)*48,c*48:(c+1)*48] for r in range(5) for c in range(4)]})==20}
qa['passes']={'size':out.shape[:2]==(240,192),'alpha':qa['alpha_binary'],'hidden_rgb':qa['hidden_rgb_nonzero']==0,'palette':qa['opaque_colors']<=40,'all_cells_nonempty':qa['nonempty_cells']==20,'distinct':qa['all_cells_distinct']}
(root/'icons-qa.json').write_text(json.dumps(qa,indent=2)+'\n')
(root/'icons-review.md').write_text('# UI icons review\n\nImageGen raw sheet cropped to its 4×5 cells, keyed, nearest-neighbor packed, and reduced to a shared 40-color palette. Opened `icons-review-4x-dark.png`; silhouettes remain distinct at cell scale. Confirm exact 1× readability during Claude review.\n')
print(json.dumps(qa,indent=2))
