import sys,importlib,os
from PIL import Image,ImageDraw
import numpy as np
O='/tmp/art/fl/';os.makedirs(O,exist_ok=True)
def go(mod,show=None):
    G=importlib.import_module(mod).G;names=[n for n in G if not show or any(s in n for s in show)];ims={}
    for n in names:
        a=G[n]();Image.fromarray(a).save(O+n+'.png');ims[n]=a
    fl=[n for n in names if ims[n].shape[0]==512];ed=[n for n in names if n not in fl];c=4
    W=c*392;H=-(-len(fl)//c)*(262+140)+-(-len(ed)//2)*215;S=Image.new('RGB',(W,H),(58,54,68));d=ImageDraw.Draw(S)
    for i,n in enumerate(fl):
        x,y=i%c*392,i//c*402;im=Image.fromarray(ims[n]);S.paste(im.crop((0,0,384,384)).crop((0,0,384,250)),(x,y+12));T=Image.new('RGB',(1536,1024));[T.paste(im,(p*512,q*512)) for p in range(3) for q in range(2)]
        S.paste(T.resize((384,256),Image.LANCZOS).crop((0,0,384,132)),(x,y+264));d.text((x,y),f'{n} {len(np.unique(ims[n].reshape(-1,3),axis=0))}m',fill=(255,240,160))
    y0=-(-len(fl)//c)*402
    for i,n in enumerate(ed):
        x,y=i%2*784,y0+i//2*215;im=Image.fromarray(ims[n]).convert('RGBA');b=im.resize((768,192),0).crop((0,0,768,192));S.paste(b,(x,y+6),b);T=Image.new('RGBA',(1536,128));[T.paste(im,(p*512,0)) for p in range(3)];T=T.resize((384,32),Image.LANCZOS);S.paste(T,(x+390,y),T);d.text((x,y),n,fill=(255,240,160))
    S.save(f'/tmp/art/{mod}.png')
if __name__=='__main__': go(sys.argv[1],sys.argv[2:])
