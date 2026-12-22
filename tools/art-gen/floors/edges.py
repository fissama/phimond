import numpy as np,subprocess,os,tempfile
_T=tempfile.mkdtemp();_B=os.path.join(_T,'edgegen')
subprocess.run(['cc','-O3','-ffast-math',os.path.join(os.path.dirname(os.path.abspath(__file__)),'edge.c'),'-o',_B,'-lm'],check=True)
from mat import ramp,F
def edge(mode,seed,size,pal,topm=None,topt=.6,tuft=None,tn=26,con=1.):
    """pal: 1=đá, 2=mặt nền, 3=đá phụ, 4=lớp phủ mặt trên (tuyết/rêu), 5=cỏ, 0 không dùng"""
    subprocess.run([_B,_T+'/e.bin',str(mode),str(seed),str(size)],check=True)
    o=np.fromfile(_T+'/e.bin',np.float32).reshape(64,256,8);id=o[...,0].round().astype(int);M=id>0
    v=.10+.62*o[...,1]*np.clip(o[...,2],0,1)+.16*np.clip(o[...,4],0,1);v=v*(.4+.6*o[...,3])+.05*o[...,6]+.03*o[...,7];m=id.copy()
    if topm is not None and 4 in pal:
        c=(o[...,4]>topm)&M&(o[...,7]+.6*o[...,6]>-.35);m[c]=4;v[c]=v[c]*.75+.22
    ro=lambda a,d,x:np.roll(a,d,x)
    dk=np.zeros_like(M);si=np.zeros_like(M)
    for d,x in((1,0),(-1,0),(1,1),(-1,1)):
        n=ro(id,d,x);z=ro(o[...,5],d,x);dk|=M&(n>0)&(o[...,5]-z>.14);si|=M&(n==0)
    v=.5+(v-.5)*con;v=np.where(dk,v*.55,v);v=np.where(si,np.minimum(v*.45,.22),v)
    r=np.random.default_rng(seed)
    if tuft:
        for k in range(tn):
            cx=int((k+r.random())*256/tn)%256;ys=np.where(M[:,cx])[0]
            if len(ys)<6: continue
            cy=int(r.integers(ys[0]+2,ys[-1]+1))
            for z in range(6):
                a=(z/5-.5)*1.2+r.normal(0,.1);l=r.uniform(4,9);tt=r.uniform(-.1,.1)
                for q in np.arange(0,l,.5):
                    y=int(round(cy-np.cos(a)*q));x=int(round(cx+np.sin(a)*q*(1+.4*q/l)))%256
                    if 5<=y<60: m[y,x]=5;v[y,x]=.25+tt+.5*q/l;M[y,x]=True
    M[:4]=0;M[60:]=0
    for b in range(8,60):
        im=np.zeros((64,256,4),np.uint8)
        for i,c in pal.items():
            R=ramp(c,b);K=(m==i)&M;q=np.clip((v*b+(r.random(v.shape)-.5)*.0).astype(int),0,b-1);im[K,:3]=R[q][K];im[K,3]=255
        u=len(np.unique(im[M][:,:3],axis=0))
        if u>=34: break
    assert u<=48,u
    return im.repeat(2,0).repeat(2,1)
