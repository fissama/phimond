#!/usr/bin/env python3
"""Pack only mutation aura L1/L2 candidate rows; preserve approved L3 pixels."""
from pathlib import Path
import json, hashlib, sys, shutil
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT=Path(__file__).resolve().parents[5]
D=ROOT/'art/src/hd2d/garden-d'; P=D/'mutation-aura'
sys.path.insert(0,str(ROOT/'art/src/hd2d/garden-b/tools'))
from defringe import defringe_rgba,purple_edge_count_rgba

def mask_rgb(a):
    # Key only the solid magenta color. Hue-connected background flood fill
    # incorrectly retained the enclosed magenta interior of hollow rings.
    rgb=a.astype(np.uint8)
    hsv=np.asarray(Image.fromarray(rgb,'RGB').convert('HSV'))
    hue=hsv[:,:,0].astype(np.float32)*(360.0/255.0)
    saturation=hsv[:,:,1].astype(np.float32)/255.0
    # Remove the magenta key and its generated color fringe, including enclosed
    # ring interiors; intended gold/white artwork is outside this hue interval.
    key=(hue>=270)&(hue<=345)&(saturation>0.20)
    return ~key

def main():
    rawpath=P/(sys.argv[1] if len(sys.argv)>1 else 'raw-polish-01.png'); src=np.asarray(Image.open(rawpath).convert('RGB')); h,w=src.shape[:2]
    if w<1000 or h<1000: raise ValueError(f'expected 4x4 imagegen sheet, got {w}x{h}')
    base=np.asarray(Image.open(P/'mutation-aura.png').convert('RGBA'))
    if base.shape!=(1152,768,4): raise ValueError('approved aura atlas dimensions changed')
    if not (P/'final-before-polish.png').exists(): shutil.copy2(P/'mutation-aura.png',P/'final-before-polish.png')
    candidate=base.copy(); rects=[]; bbox_rows=[]; clip_count=0; changed_defringe=[]
    scale=min(192/(w/4),192/(h/4))
    for row in range(4):
      row_bboxes=[]
      for col in range(4):
        x0=round(col*w/4);x1=round((col+1)*w/4);y0=round(row*h/4);y1=round((row+1)*h/4)
        crop=src[y0:y1,x0:x1]; mask=mask_rgb(crop); yy,xx=np.where(mask)
        if not len(xx): raise ValueError(f'empty cell row={row} col={col}')
        tx=np.rint((xx-crop.shape[1]/2)*scale+96).astype(int)
        ty=np.rint((yy-crop.shape[0]*.875)*scale+168).astype(int)
        inside=(tx>=0)&(tx<192)&(ty>=0)&(ty<192);clip_count+=int((~inside).sum())
        cell=np.zeros((192,192,4),np.uint8);cell[ty[inside],tx[inside],:3]=crop[yy[inside],xx[inside]];cell[ty[inside],tx[inside],3]=255
        cell,cell_df=defringe_rgba(cell); changed_defringe.append(cell_df)
        # Keep the approved L3 palette and colors exactly while reducing new rows.
        base_visible=base[:,:,3]>0; palette=np.unique(base[:,:,:3][base_visible],axis=0).astype(np.int32)
        vis=cell[:,:,3]>0; pix=cell[:,:,:3][vis].astype(np.int32)
        nearest=((pix[:,None,:]-palette[None,:,:])**2).sum(axis=2).argmin(axis=1)
        cell[:,:,:3][vis]=palette[nearest].astype(np.uint8);cell[cell[:,:,3]==0,:3]=0
        candidate[row*192:(row+1)*192,col*192:(col+1)*192]=cell
        by,bx=np.where(cell[:,:,3]>0);row_bboxes.append([int(bx.min()),int(by.min()),int(bx.max()+1),int(by.max()+1)])
        rects.append([x0,y0,x1,y1])
      bbox_rows.append(row_bboxes)
    candidate[candidate[:,:,3]==0,:3]=0
    if not np.array_equal(candidate[4*192:,:,:],base[4*192:,:,:]):
        raise ValueError('L3 changed during candidate pack/defringe')
    Image.fromarray(candidate,'RGBA').save(P/'candidate-final.png')
    colors=int(len(np.unique(candidate[:,:,:3][candidate[:,:,3]>0],axis=0)));alpha=np.unique(candidate[:,:,3]).astype(int).tolist()
    bright=[];row_loop=[];frame_masks=[]
    lum=candidate[:,:,:3]@np.array([.2126,.7152,.0722])
    for level in range(3):
      rows=[level*2,level*2+1];cnt=int(sum(np.count_nonzero((candidate[r*192:(r+1)*192,:,3]>0)&(lum[r*192:(r+1)*192]>=180)) for r in rows))
      bright.append(cnt)
    for row in range(6):
      ms=[candidate[row*192:(row+1)*192,c*192:(c+1)*192,3]>0 for c in range(4)]
      ious=[]
      for i in range(4):
        a,b=ms[i],ms[(i+1)%4];union=np.count_nonzero(a|b);ious.append(float(np.count_nonzero(a&b)/union) if union else 1.0)
      row_loop.append({'row':row,'adjacent_loop_iou':ious,'min_iou':min(ious)})
      frame_masks.append(ms)
    # Test overlay coverage on six representative ripe crops, across both changed front rows.
    plants=['cr-bac-ha','cr-cuc-hoa','cr-dua-hau','cr-khoai-lang','cr-nam-rom','cr-tinh-hoa-lien'];cover=[]
    for pid in plants:
      crop_path=ROOT/f'art/src/hd2d/garden-b/{pid}/final.png'
      if not crop_path.exists(): continue
      crop=np.asarray(Image.open(crop_path).convert('RGBA'));plant=crop[2*192:3*192,0:192,3]>0;den=max(1,int(plant.sum()))
      for level,row in [(1,1),(2,3)]:
        maxima=0.0
        for c in range(4):
          aura=candidate[row*192:(row+1)*192,c*192:(c+1)*192,3]>0
          ratio=float(np.count_nonzero(aura&plant)/den);maxima=max(maxima,ratio)
          if c==0:
            bg=Image.new('RGBA',(192,192),(30,30,35,255));bg.alpha_composite(Image.fromarray(crop[2*192:3*192,0:192,:],'RGBA'));bg.alpha_composite(Image.fromarray(candidate[row*192:(row+1)*192,c*192:(c+1)*192,:],'RGBA'))
            bg.resize((768,768),Image.Resampling.NEAREST).convert('RGB').save(P/f'candidate-overlap-{pid}-mutation-{level}-4x.png')
        cover.append({'plant':pid,'level':level,'max_front_overlap_ratio':maxima})
    ratios=[bright[i+1]/max(1,bright[i]) for i in range(2)]
    opaque=candidate[:,:,3]>0;hidden=int(np.count_nonzero(np.any(candidate[:,:,:3]!=0,axis=2)[~opaque]))
    unchanged=bool(np.array_equal(candidate[4*192:,:,:],base[4*192:,:,:]))
    changed_purple=0
    for row in range(4): changed_purple+=purple_edge_count_rgba(candidate[row*192:(row+1)*192])
    qa={'asset_id':'mutation-aura polish candidate','source':rawpath.name,'source_sha256':hashlib.sha256(rawpath.read_bytes()).hexdigest(),'approved_final_sha256':hashlib.sha256((P/'mutation-aura.png').read_bytes()).hexdigest(),'dimensions_px':[768,1152],'cell_px':[192,192],'grid':[4,6],'changed_rows':[0,1,2,3],'preserved_L3_pixel_identical':unchanged,'source_rects':rects,'packed_bboxes':bbox_rows,'uniform_scale':scale,'clipped_source_pixels':clip_count,'palette_colors':colors,'palette_limit':16,'alpha_values':alpha,'hidden_rgb_nonzero':hidden,'purple_edge_after':purple_edge_count_rgba(candidate),'purple_edge_changed_rows_after':changed_purple,'defringe_cells':changed_defringe,'bright_luma_ge_180_by_level':bright,'bright_level_ratios':ratios,'front_overlap_samples':cover,'front_overlap_max':max((x['max_front_overlap_ratio'] for x in cover),default=0),'loop_rows':row_loop}
    qa['checks']={'dimensions':candidate.shape==(1152,768,4),'preserved_L3_pixel_identical':unchanged,'all_16_new_frames_nonempty':all(np.any(candidate[r*192:(r+1)*192,c*192:(c+1)*192,3]>0) for r in range(4) for c in range(4)),'colors_le_16':colors<=16,'alpha_binary':set(alpha)<={0,255},'hidden_rgb_zero':hidden==0,'no_clipping':clip_count==0,'front_overlap_le_12pct':qa['front_overlap_max']<=.12,'bright_pixels_levels_increase_1_5x':ratios[0]>=1.5 and ratios[1]>=1.5,'loop_iou_ge_0_85_changed_rows':all(x['min_iou']>=.85 for x in row_loop[:4])}
    qa['all_pass']=all(qa['checks'].values());(P/'qa-polish.json').write_text(json.dumps(qa,indent=2)+'\n')
    out=Image.fromarray(candidate,'RGBA');bg=Image.new('RGBA',out.size,(30,30,35,255));bg.alpha_composite(out);bg.resize((3072,4608),Image.Resampling.NEAREST).convert('RGB').save(P/'candidate-review-4x-dark.png')
    for r in range(6):
      row=out.crop((0,r*192,768,(r+1)*192));q=Image.new('RGBA',row.size,(30,30,35,255));q.alpha_composite(row);q.resize((3072,768),Image.Resampling.NEAREST).convert('RGB').save(P/f'candidate-preview-row-{r+1}.png')
    (P/'review-polish.md').write_text('# Mutation aura L1/L2 polish candidate\n\nOnly rows L1 back/front and L2 back/front were repacked from the new ImageGen sheet. The approved L3 rows remain pixel-identical. Candidate composites and 4× dark previews are provided.\n\n'+json.dumps(qa,indent=2)+'\n')
    print(json.dumps({'all_pass':qa['all_pass'],'checks':qa['checks'],'bright':bright,'ratios':ratios,'colors':colors,'front_overlap_max':qa['front_overlap_max'],'loop_min':[x['min_iou'] for x in row_loop]},indent=2))
if __name__=='__main__': main()
