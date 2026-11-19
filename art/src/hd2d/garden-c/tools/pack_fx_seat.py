#!/usr/bin/env python3
"""Pack the G2 fx-seat sheet using crop/key/nearest/palette operations only."""
from pathlib import Path
import json, hashlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import sys

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'fx-seat' / 'raw-g2-02.png'
OUT = ROOT / 'fx-seat'
KEY = lambda a: (a[:,:,0] > 200) & (a[:,:,1] < 60) & (a[:,:,2] > 180)
# Four transient effect rows, each with four adjacent source cells; last source row contains S/M/L collars.
ROWS = [
    ('pot-seat', (145, 235), [(64,225),(300,520),(570,830),(870,1120)], (64,96), 'bottom-center of pot'),
    ('plant-dirt', (390,535), [(64,225),(300,520),(570,830),(870,1120)], (64,64), 'center of pot mouth'),
    ('harvest-dirt', (630,810), [(64,225),(300,520),(570,830),(870,1120)], (64,68), 'center of plant root'),
    ('water-splash', (905,1070), [(64,225),(300,520),(570,830),(870,1120)], (64,64), 'soil surface'),
]
COLLARS = [((1200,1310),(64,225),40),((1200,1310),(300,520),70),((1200,1310),(570,830),100)]


def cc_bbox(mask):
    lab,n=ndimage.label(mask,structure=np.ones((3,3)))
    counts=np.bincount(lab.ravel()); counts[0]=0
    if not counts.size or counts.max()==0: raise ValueError('empty cell')
    comp=lab==int(counts.argmax()); ys,xs=np.where(comp)
    # Keep all nearby particles in the source frame region, not just the largest component.
    yy,xx=np.where(mask)
    return (int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1))


def crop_roi(src, yrange, xrange):
    y0,y1=yrange; x0,x1=xrange
    roi=src[y0:y1,x0:x1]; mask=~KEY(roi)
    ys,xs=np.where(mask)
    if not len(xs): raise ValueError(f'empty ROI {yrange} {xrange}')
    box=(int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1))
    return roi[box[1]:box[3],box[0]:box[2]], box, mask[box[1]:box[3],box[0]:box[2]]


def pack_fx_row(src, name, yrange, xregions, pivot):
    pieces=[]
    for xr in xregions:
        crop,box,mask=crop_roi(src,yrange,xr)
        pieces.append((crop,mask,box))
    maxdim=max(max(c.shape[:2]) for c,m,b in pieces)
    scale=min(96/maxdim,1.0)
    row=np.full((128,512,3),(255,0,255),np.uint8); rowmask=np.zeros((128,512),bool); boxes=[]
    for i,(crop,mask,srcbox) in enumerate(pieces):
        h,w=crop.shape[:2]; nw=max(1,round(w*scale)); nh=max(1,round(h*scale))
        rgb=np.asarray(Image.fromarray(crop).resize((nw,nh),Image.Resampling.NEAREST))
        mk=np.asarray(Image.fromarray(mask.astype('uint8')*255).resize((nw,nh),Image.Resampling.NEAREST))>0
        cx=pivot[0]; cy=pivot[1]
        x0=int(cx-nw//2); y0=int(cy-nh//2)
        if name=='pot-seat': y0=pivot[1]-nh
        if x0<16 or y0<16 or x0+nw>112 or y0+nh>112: raise ValueError(f'{name} frame {i+1} outside safe region {(x0,y0,nw,nh)}')
        row[y0:y0+nh, i*128+x0:i*128+x0+nw]=rgb
        rowmask[y0:y0+nh, i*128+x0:i*128+x0+nw]=mk
        boxes.append({'source_roi':[xr[0],yrange[0],xr[1],yrange[1]],'source_content_box':[xr[0]+srcbox[0],yrange[0]+srcbox[1],xr[0]+srcbox[2],yrange[0]+srcbox[3]],'packed_box':[i*128+x0,y0,i*128+x0+nw,y0+nh],'pivot':list(pivot)})
    # Quantize a whole effect row as one palette, then retain binary key mask.
    q=np.asarray(Image.fromarray(row,'RGB').quantize(colors=24,method=Image.Quantize.MEDIANCUT).convert('RGB'))
    hsv=np.apply_along_axis(lambda p: __import__('colorsys').rgb_to_hsv(*(p/255)),2,q.astype(float))
    magenta=((hsv[:,:,0]*360>=270)&(hsv[:,:,0]*360<=345)&(hsv[:,:,1]>.2))
    rowmask &= ~magenta
    rgba=np.dstack([q,np.where(rowmask,255,0).astype(np.uint8)]); rgba[~rowmask,:3]=0
    return rgba,boxes


def pack_collar(src, yrange, xrange, target_w):
    crop,box,mask=crop_roi(src,yrange,xrange); h,w=crop.shape[:2]; scale=min(target_w/w,36/h)
    nw=max(1,round(w*scale));nh=max(1,round(h*scale)); rgb=np.asarray(Image.fromarray(crop).resize((nw,nh),Image.Resampling.NEAREST));mk=np.asarray(Image.fromarray(mask.astype('uint8')*255).resize((nw,nh),Image.Resampling.NEAREST))>0
    canvas=np.full((128,128,3),(255,0,255),np.uint8); m=np.zeros((128,128),bool); x0=64-nw//2;y0=84-nh
    if x0<16 or y0<16 or x0+nw>112 or y0+nh>112: raise ValueError('collar outside safe region')
    canvas[y0:y0+nh,x0:x0+nw]=rgb;m[y0:y0+nh,x0:x0+nw]=mk
    q=np.asarray(Image.fromarray(canvas,'RGB').quantize(colors=24,method=Image.Quantize.MEDIANCUT).convert('RGB'));hsv=np.apply_along_axis(lambda p: __import__('colorsys').rgb_to_hsv(*(p/255)),2,q.astype(float)); magenta=((hsv[:,:,0]*360>=270)&(hsv[:,:,0]*360<=345)&(hsv[:,:,1]>.2));m &= ~magenta
    rgba=np.dstack([q,np.where(m,255,0).astype(np.uint8)]);rgba[~m,:3]=0
    return rgba,{'source_roi':[xrange[0],yrange[0],xrange[1],yrange[1]],'source_content_box':[xrange[0]+box[0],yrange[0]+box[1],xrange[0]+box[2],yrange[0]+box[3]],'packed_box':[x0,y0,x0+nw,y0+nh],'pivot':[64,84],'requested_width':target_w}


def main():
    src=np.asarray(Image.open(RAW).convert('RGB')); atlas=np.zeros((640,512,4),np.uint8); rows={}; metas=[]
    for i,(name,yr,xrs,piv,anchor) in enumerate(ROWS):
        rgba,boxes=pack_fx_row(src,name,yr,xrs,piv); atlas[i*128:(i+1)*128]=rgba; rows[name]=rgba; metas.append({'name':name,'row':i,'pivot':list(piv),'anchor':anchor,'frames':boxes,'colors':int(len(np.unique(rgba[:,:,:3][rgba[:,:,3]>0],axis=0)))})
    collar_canvas=np.zeros((128,512,4),np.uint8); collar_meta=[]
    for i,(yr,xr,w) in enumerate(COLLARS):
        rgba,meta=pack_collar(src,yr,xr,w);collar_canvas[:,i*128:(i+1)*128]=rgba;meta.update({'size':['S','M','L'][i],'frame':i});collar_meta.append(meta)
    atlas[512:640]=collar_canvas
    # Defringe after key/palette reduction, using shared G2 helper.
    sys.path.insert(0,str(ROOT.parent/'garden-b'/'tools'))
    from defringe import defringe_rgba
    atlas,defstats=defringe_rgba(atlas)
    out=Image.fromarray(atlas,'RGBA');out.save(OUT/'candidate.png')
    qa={'asset_id':'fx-seat','source_raw':str(RAW.relative_to(ROOT.parent)),'raw_sha256':hashlib.sha256(RAW.read_bytes()).hexdigest(),'size_px':[512,640],'cell_px':[128,128],'alpha_values':np.unique(atlas[:,:,3]).tolist(),'alpha_binary':set(np.unique(atlas[:,:,3]).tolist()).issubset({0,255}),'hidden_rgb_zero':bool(np.all(atlas[atlas[:,:,3]==0,:3]==0)),'rows':metas,'soil_collar':collar_meta,'defringe':defstats,'z_order':['ledge','pot_shadow','pot','crop','soil-collar','pot-front','fx'],'C7b':{'required_frames_per_effect':4,'effects':4,'soil_collar_sizes':['S','M','L'],'max_colors_per_effect':24,'safe_region':[16,16,111,111],'status':'candidate'}}
    # Measurements by each row and the three collar cells.
    for entry in qa['rows']:
        i=entry['row']; cell=atlas[i*128:(i+1)*128];m=cell[:,:,3]>0;entry['measured_colors']=int(len(np.unique(cell[:,:,:3][m],axis=0)));entry['alpha_binary']=set(np.unique(cell[:,:,3]).tolist()).issubset({0,255});entry['frame_safe_region']=[bool(not (cell[:,f*128:f*128+16]).any() and not (cell[:,f*128+112:f*128+128]).any() and not cell[:16,f*128:(f+1)*128].any() and not cell[112:,f*128:(f+1)*128].any()) for f in range(4)];entry['safe_region_pass']=all(entry['frame_safe_region']);entry['pass']=entry['measured_colors']<=24 and entry['alpha_binary'] and entry['safe_region_pass']
    for i,c in enumerate(qa['soil_collar']):
        cell=atlas[512:640,i*128:(i+1)*128];m=cell[:,:,3]>0;c['measured_colors']=int(len(np.unique(cell[:,:,:3][m],axis=0)));c['alpha_binary']=set(np.unique(cell[:,:,3]).tolist()).issubset({0,255});c['safe_region_pass']=bool(not m[:16].any() and not m[112:].any() and not m[:,:16].any() and not m[:,112:].any());c['pass']=c['measured_colors']<=24 and c['alpha_binary'] and c['safe_region_pass']
    qa['C7b']['pass']=all(x['pass'] for x in qa['rows']) and all(x['pass'] for x in qa['soil_collar']) and qa['alpha_binary'] and qa['hidden_rgb_zero']
    (OUT/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
    # Per-row enlarged preview and animation GIFs; 4x dark and pivot overlays.
    for i,(name,*_) in enumerate(ROWS):
        cell=atlas[i*128:(i+1)*128]
        sheet=Image.fromarray(cell,'RGBA').resize((1024,256),Image.Resampling.NEAREST);sheet.save(OUT/f'preview-{name}.png')
        frames=[]
        for f in range(4):
            im=Image.fromarray(cell[:,f*128:(f+1)*128],'RGBA').resize((512,512),Image.Resampling.NEAREST);bg=Image.new('RGBA',im.size,(30,30,35,255));bg.alpha_composite(im);frames.append(bg.convert('P',palette=Image.Palette.ADAPTIVE))
        frames[0].save(OUT/f'preview-{name}.gif',save_all=True,append_images=frames[1:],duration=150,loop=0)
    # whole atlas on dark background and pivot/contact grid
    preview=Image.fromarray(atlas,'RGBA').resize((1024,1280),Image.Resampling.NEAREST);dark=Image.new('RGBA',preview.size,(30,30,35,255));dark.alpha_composite(preview);dark.save(OUT/'review-4x-dark.png')
    grid=dark.copy();dr=ImageDraw.Draw(grid)
    for x in range(0,1025,256):dr.line((x,0,x,1280),fill=(255,255,0,255),width=2)
    for y in range(0,1281,256):dr.line((0,y,1024,y),fill=(255,255,0,255),width=2)
    for row in range(5):dr.ellipse((250,row*256+250,262,row*256+262),fill=(255,255,0,255))
    grid.save(OUT/'review-4x-pivot.png')
    # write basic anim metadata
    anim={'cell_px':[128,128],'grid':[4,5],'rows':[{'name':x['name'],'frames':4,'loop':True,'pivot':x['pivot'],'anchor':x['anchor']} for x in qa['rows']]+[{'name':'soil-collar','frames':3,'loop':False,'variants':['S','M','L'],'pivot':[64,84]}],'z_order':qa['z_order']}
    (OUT/'anim.json').write_text(json.dumps(anim,indent=2)+'\n')
    print(json.dumps({'C7b_pass':qa['C7b']['pass'],'rows':[(x['name'],x['measured_colors'],x['safe_region_pass'],x['pass']) for x in qa['rows']],'collars':[(x['size'],x['measured_colors'],x['pass']) for x in qa['soil_collar']],'defringe':defstats},indent=2))

if __name__=='__main__': main()
