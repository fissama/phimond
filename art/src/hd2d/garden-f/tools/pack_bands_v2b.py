#!/usr/bin/env python3
"""Pack the two v2b transition bands without trimming their tile edges."""
from __future__ import annotations
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[5]
E=ROOT/"art/src/hd2d/garden-e"
SOURCES={
 "gd-band-shallow-deep":"gd-band-shallow-deep/raw-v2b-02.png",
 "gd-band-deep-abyss":"gd-band-deep-abyss/raw-v2b-02.png",
}

def max_run(values):
    vals=list(map(int,values)); best=run=0; last=None
    for v in vals:
        run=run+1 if v==last else 1
        last=v; best=max(best,run)
    return best

def pack(id_,source):
    src=Image.open(source).convert("RGBA")
    rgba=np.asarray(src).copy()
    rgba[:,:,3]=np.where(rgba[:,:,3]>=128,255,0).astype(np.uint8)
    rgba[rgba[:,:,3]==0,:3]=0
    out=Image.fromarray(rgba,"RGBA").resize((512,128),Image.Resampling.NEAREST)
    a=np.asarray(out).copy(); alpha=a[:,:,3]; visible=alpha>0
    vals=a[:,:,:3][visible]
    if len(np.unique(vals,axis=0))>48:
        q=Image.fromarray(vals.reshape(1,-1,3),"RGB").quantize(colors=48,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
        pal=np.asarray(q.getpalette()[:144],dtype=np.uint8).reshape(-1,3)
        for y in range(128):
            xs=np.flatnonzero(visible[y])
            if len(xs):
                d=a[y,xs,:3].astype(np.int32)[:,None,:]-pal.astype(np.int32)[None,:,:]
                a[y,xs,:3]=pal[(d*d).sum(2).argmin(1)]
        a[~visible,:3]=0
    out=Image.fromarray(a,"RGBA"); dest=E/id_; out.save(dest/"final.png",optimize=True)
    alpha=a[:,:,3]; m=alpha>0
    first=np.array([np.flatnonzero(m[:,x])[0] if m[:,x].any() else 128 for x in range(512)])
    last=np.array([np.flatnonzero(m[:,x])[-1] if m[:,x].any() else -1 for x in range(512)])
    edge_alpha_mismatch=int(np.count_nonzero(m[:,0]!=m[:,-1]))
    edge_rgb_mean=float(np.abs(a[:,0,:3].astype(np.int16)-a[:,-1,:3].astype(np.int16)).mean())
    colors=int(len(np.unique(a[:,:,:3][m],axis=0))) if m.any() else 0
    coverage=float(m.mean())
    checks={"size_exact":out.size==(512,128),"alpha_binary":set(np.unique(alpha).tolist())<={0,255},
      "hidden_rgb_zero":not np.any(a[:,:,:3][~m]),"colors_le_48":colors<=48,
      "opaque_coverage_70_80":.70<=coverage<=.80,
      "lower_edge_irregular_no_run_over_24px":max_run(last)<=24,
      "upper_edge_irregular_no_run_over_24px":max_run(first)<=24,
      "tile_alpha_edge_mismatch_le_3px":edge_alpha_mismatch<=3,
      "tile_rgb_seam_mean_le_16":edge_rgb_mean<=16}
    qa={"asset_id":id_,"source":Path(source).name,"px":[512,128],"colors":colors,"palette_limit":48,
      "alpha_values":sorted(int(v) for v in np.unique(alpha)),"semtransparent_pixels":0,
      "hidden_rgb_nonzero":int(np.count_nonzero(np.any(a[:,:,:3]!=0,axis=2)&~m)),
      "opaque_coverage":coverage,"tile_alpha_edge_mismatch_pixels":edge_alpha_mismatch,
      "tile_rgb_seam_mean":edge_rgb_mean,"upper_edge_first_opaque_y_range":[int(first.min()),int(first.max())],
      "upper_edge_max_straight_run_px":max_run(first),"lower_edge_last_opaque_y_range":[int(last.min()),int(last.max())],
      "lower_edge_max_straight_run_px":max_run(last),"checks":checks,"all_pass":all(checks.values())}
    (dest/"qa.json").write_text(json.dumps(qa,indent=2)+"\n")
    print(id_,"PASS" if qa["all_pass"] else "FAIL",json.dumps({k:v for k,v in qa.items() if k in ("opaque_coverage","tile_alpha_edge_mismatch_pixels","tile_rgb_seam_mean","upper_edge_max_straight_run_px","lower_edge_max_straight_run_px","checks")}))

if __name__=="__main__":
  for id_,src in SOURCES.items(): pack(id_,E/src)
