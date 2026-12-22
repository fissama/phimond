"""Bộ vẽ sàn thủ tục Phimond (owner chốt 2026-12-22: Claude vẽ sàn/viền bằng code).
Vẽ ở lưới 256×256 lặp 4 cạnh → nearest ×2 = 512×512. Mỗi lớp ghi độ cao h, vật liệu m, tông t; đèn trên-trái chung."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
N=256
def ramp(cs,n):
    c=np.array([[int(x[i:i+2],16) for i in(0,2,4)] for x in cs],float);t=np.linspace(0,len(c)-1,n)
    return np.stack([np.interp(t,range(len(c)),c[:,k]) for k in range(3)],1).round().astype(np.uint8)
def blur(a,s): return nd.gaussian_filter(a,s,mode='wrap')
def sm(x): x=np.clip(x,0,1); return x*x*(3-2*x)
class F:
    def __init__(s,seed):
        s.r=np.random.default_rng(seed);s.h=np.zeros((N,N));s.m=np.zeros((N,N),int);s.t=np.full((N,N),.5)
        s.Y,s.X=np.mgrid[0:N,0:N].astype(float)
    def n(s,px,py=None):
        py=py or px;g=s.r.random((py,px));x=np.arange(N)/N*px;y=np.arange(N)/N*py;i=x.astype(int);j=y.astype(int);fx=sm(x-i);fy=sm(y-j)[:,None]
        a=g[j][:,i]*(1-fx)+g[j][:,(i+1)%px]*fx;b=g[(j+1)%py][:,i]*(1-fx)+g[(j+1)%py][:,(i+1)%px]*fx;return (a*(1-fy)+b*fy)*2-1
    def fb(s,p,o=4,ay=1): return sum(s.n(p*2**k,max(1,round(p*ay))*2**k)*.5**k for k in range(o))/1.6
    def ground(s,m=0,amp=1.2,blotch=.10,p=8,ay=1,t=.5):
        s.h=s.fb(p,5,ay)*amp;s.m[:]=m;s.t[:]=t;b=s.fb(p,3,ay);s.t+=blotch*(b-.6*blur(b,18))+.045*s.n(N//2)+.05*s.n(60)*(s.n(24)>.1);return s
    def cells(s,nx,ny,jit=.8,warp=2.5,ay=1.,brick=False):
        gx,gy=np.meshgrid(np.arange(nx),np.arange(ny));gx=gx+.5*(gy%2)
        P=np.stack([(gx+.5+(s.r.random(gx.shape)-.5)*jit)*N/nx,(gy+.5+(s.r.random(gx.shape)-.5)*jit)*N/ny*ay],-1).reshape(-1,2)
        B=np.array([N,N*ay]);P%=B;q=np.stack([(s.X+warp*s.fb(12,3))%N,((s.Y+warp*s.fb(12,3))%N)*ay],-1);q=np.minimum(q%B,B-1e-6)
        d,i=cKDTree(P,boxsize=B).query(q,k=6);c=P[i[...,0]];bd=np.full((N,N),1e9)
        for k in range(1,6):
            v=(P[i[...,k]]-c+B/2)%B-B/2;bd=np.minimum(bd,(d[...,k]**2-d[...,0]**2)/(2*np.hypot(v[...,0],v[...,1])+1e-6))
        rel=(q-c+B/2)%B-B/2;return i[...,0],bd,rel,len(P)
    def lay(s,id,bd,rel,K,m=1,gap=1.4,bev=2.5,H=3.,tilt=.05,tj=.10,rough=.5,t=.5,alt=None,altp=.2,keep=1.,size=0):
        k=s.r.random(K);tx,ty=(s.r.random((2,K))-.5)*2*tilt;g=gap+size*s.r.random(K)[id];on=(bd>g)&(k[id]<keep)
        hh=H*sm((bd-g)/bev)+tx[id]*rel[...,0]+ty[id]*rel[...,1]+rough*s.fb(20,3)
        s.h=np.where(on,s.h*.15+hh+.6,s.h);mm=np.full(K,m)
        if alt is not None: mm[altp(np.arange(K)) if callable(altp) else s.r.random(K)<altp]=alt
        s.m=np.where(on,mm[id],s.m);tt=t+(s.r.random(K)-.5)*2*tj;s.t=np.where(on,tt[id]+.05*s.fb(10,3),s.t);return s
    def stones(s,nx,ny,jit=.8,warp=2.5,ay=1.,**k): return s.lay(*s.cells(nx,ny,jit,warp,ay),**k)
    def bricks(s,rows,cols,var=.25,warp=.8,vert=False,**k):
        X,Y=(s.Y,s.X) if vert else (s.X,s.Y);X=X+warp*s.fb(10,3);Y=(Y+warp*s.fb(10,3))%N;rh=N/rows;ro=(Y//rh).astype(int)%rows
        id=np.zeros((N,N),int);bd=np.zeros((N,N));rx=np.zeros((N,N));K=rows*cols
        for r in range(rows):
            c=np.sort((np.arange(cols)+(s.r.random(cols)-.5)*var*2+s.r.random())*N/cols%N);M=ro==r;x=X[M]%N
            j=np.searchsorted(c,x)-1;L=c[j%cols];R=c[(j+1)%cols];a=(x-L)%N;b=(R-x)%N;w=(R-L)%N;y=Y[M]%rh
            id[M]=r*cols+j%cols;bd[M]=np.minimum(np.minimum(a,b),np.minimum(y,rh-y));rx[M]=a-w/2
        rel=np.stack([rx,Y%rh-rh/2],-1);return s.lay(id,bd,rel,K,**k)
    def tiles(s,n,diag=False,oct=0,warp=.5,sub=0,**k):
        X=s.X+warp*s.fb(10,2);Y=s.Y+warp*s.fb(10,2)
        if diag: X,Y=(X+Y),(X-Y)
        w=N/n;i=np.floor(X/w).astype(int);j=np.floor(Y/w).astype(int);a=X-i*w;b=Y-j*w;bd=np.minimum(np.minimum(a,w-a),np.minimum(b,w-b))
        L=2*n if diag else n
        if diag: ii,jj=i%(2*n),j%(2*n);sw=(X//(2*N)).astype(int);id=((i+0)%(2*n))*(2*n)+(j%(2*n));u=(s.Y//w).astype(int);v=0
        else: id=(i%n)*n+j%n
        if diag: # đồng nhất hoá qua mép
            cx=(((i+.5)*w+(j+.5)*w)/2)%N;cy=(((i+.5)*w-(j+.5)*w)/2)%N;id=(np.round(cx/w*2).astype(int)%(2*n))*(2*n)+np.round(cy/w*2).astype(int)%(2*n)
        K=max(id.max()+1,4*n*n)
        if oct:
            ca=np.minimum(a,w-a);cb=np.minimum(b,w-b);dd=(ca+cb-oct*w)/1.414;s.lay(np.zeros((N,N),int),-dd,np.zeros((N,N,2)),1,m=k.pop('om',2),gap=k.get('gap',1.4),bev=2,H=k.get('H',3),t=.55);bd=np.minimum(bd,dd)
        return s.lay(id,bd,np.stack([a-w/2,b-w/2],-1),K,**k)
    def strata(s,m=0,px=5,py=22,step=9,H=.9,t=.5):
        w=.5*s.n(px,py)+.27*s.n(px*2,py*2)+.15*s.n(px*5,py*4);q=np.floor((w+1)*step/2);s.h+=q*H+.35*s.n(40,128);s.m[:]=m;s.t[:]=t+.14*w+.05*s.n(3,4)+.05*s.n(20,64);return s
    def pebbles(s,n,r=(1.5,4),m=2,t=.55,H=1.3,tj=.15,alt=None,flat=.8):
        k=int(np.ceil(np.sqrt(n)))
        for a in range(k*k):
            if a>=n: break
            cx,cy=((a%k)+s.r.random())*N/k,((a//k)+s.r.random())*N/k;R=s.r.uniform(*r)*(1 if s.r.random()<.8 else 1.3);an=s.r.random()*3.14
            dx=(s.X-cx+N/2)%N-N/2;dy=((s.Y-cy+N/2)%N-N/2)/flat;u=dx*np.cos(an)+dy*np.sin(an);v=(-dx*np.sin(an)+dy*np.cos(an))*1.3
            c=s.r.random(5)*6.28;d=np.hypot(u,v)*(1+.10*np.cos(3*np.arctan2(v,u)+c[0])+.07*np.cos(5*np.arctan2(v,u)+c[1]));o=d<R
            s.h=np.where(o,s.h*.2+blur(s.h,3)*.8+H*R*.55*np.sqrt(np.clip(1-(d/R)**2,0,1))+.5,s.h);s.m[o]=m if alt is None or s.r.random()<.6 else alt;s.t[o]=t+(s.r.random()-.5)*2*tj
        return s
    def cracks(s,n=9,L=(14,34),m=None,dep=2.2,t=.12,w=1.,br=.35,ay=.8,on=None,ang=None):
        """vết nứt = đường gãy khúc, rải đều theo lưới lệch, có nhánh"""
        k=int(np.ceil(np.sqrt(n)));Q=[]
        for a in range(n): Q.append((((a%k)+s.r.random())*N/k,((a//k)+s.r.random())*N/k,s.r.uniform(0,6.28) if ang is None else ang+s.r.normal(0,.35),s.r.uniform(*L),w))
        while Q:
            x,y,a,l,ww=Q.pop();a0=a;q=0;seg=0
            while q<l:
                if seg<=0: a=a0+s.r.normal(0,.6);seg=s.r.uniform(3,8);\
                    (Q.append((x,y,a+s.r.choice([-1,1])*s.r.uniform(.6,1.2),(l-q)*.6,ww*.7)) if s.r.random()<br and l-q>8 else None)
                x+=np.cos(a)*.5;y+=np.sin(a)*.5*ay;q+=.5;seg-=.5;W=ww*(1-q/l*.6);R=1 if W>.8 and s.r.random()<.6 else 0
                for d in range(R+1):
                    b=int(y+d)%N;c=int(x)%N
                    if on is not None and s.m[b,c] not in on: continue
                    s.h[b,c]-=dep if s.h[b,c]>-50 else 0;s.t[b,c]=t+.45*(1-q/l if m is not None else 0)
                    if m is not None: s.m[b,c]=m
        return s
    def patch(s,m=3,p=9,cov=.25,t=.5,H=1.4,low=False,ay=1,grain=1.):
        f=s.fb(p,4,ay)+.18*s.n(64);f=f-blur(f,14)*.8;f=f-(.18*(s.h-blur(s.h,6)) if low else 0);M=f>cov
        e=np.clip((f-cov)/.12,0,1);s.h=np.where(M,s.h*.35+blur(s.h,2)*.65+H*e+grain*.8*s.n(90),s.h);s.m[M]=m;s.t[M]=(t+.10*s.fb(8,2)+.10*s.n(80))[M];return s
    def tufts(s,n,m=3,L=(4,8),b=6,t=.5,spread=1.1,mask=None):
        k=int(np.ceil(np.sqrt(n)));C=sorted([(((a//k)+s.r.random())*N/k,((a%k)+s.r.random())*N/k) for a in range(n)])
        for cy,cx in C:
            if mask is not None and not mask[int(cy)%N,int(cx)%N]: continue
            for z in range(b):
                a=(z/(b-1 or 1)-.5)*spread+s.r.normal(0,.12);l=s.r.uniform(*L)*(1-.35*abs(a));tt=t+s.r.uniform(-.13,.13)
                for q in np.arange(0,l,.5):
                    f=q/l;x=int(round(cx+np.sin(a)*q*(1+.4*f)))%N;y=int(round(cy-np.cos(a)*q))%N;s.m[y,x]=m;s.t[y,x]=tt-.28+.55*f;s.h[y,x]=s.h[(y+1)%N,x]*.0+2+f*.6
            for o in range(-2,3): y,x=int(cy+1)%N,int(cx+o)%N;s.t[y,x]-=.12
        return s
    def leaves(s,n,m=3,L=(9,15),t=(.25,.65),w=.34):
        for a in range(n):
            f=a/n;cx,cy=s.r.random(2)*N;ln=s.r.uniform(*L);an=s.r.uniform(0,6.28);dx=(s.X-cx+N/2)%N-N/2;dy=(s.Y-cy+N/2)%N-N/2;c,q=np.cos(an),np.sin(an)
            u=(dx*c+dy*q)/ln;v=(-dx*q+dy*c)/ln-.12*u*u;hw=w*np.sin(np.pi*np.clip(u,0,1)**.8)**.8;o=(u>0)&(u<1)&(np.abs(v)<hw)
            tt=t[0]+(t[1]-t[0])*f+s.r.normal(0,.04);s.m[o]=m;s.t[o]=(tt+.10*np.sign(-v*c+u*0)-.10*np.abs(v)/(hw+1e-6)+.14*u)[o]
            rib=o&(np.abs(v)*ln<.55);s.t[rib]+=.12;rim=o&((hw-np.abs(v))*ln<.9);s.t[rim]=tt*.45;s.h[o]=(f*2+.5*(1-np.abs(v)/(hw+1e-6)))[o]
        return s
    def grain(s,vert=False):
        g=(s.n(8,128)*.5+s.n(20,128)*.5+.5*s.n(5,60));g=g.T if vert else g;o=s.m>0;s.t[o]+=.10*g[o];s.h[o]+=.5*g[o];return s
    def glyph(s,n):
        w=N/n
        for j in range(n):
            for i in range(n):
                k=(i*2+j*3)%4;x=(s.X-(i+.5)*w);y=(s.Y-(j+.5)*w);r=np.hypot(x,y);a=np.arctan2(y,x);b=np.maximum(np.abs(x),np.abs(y))
                g=np.abs(b-w*.36)<1.1
                if k==0: g|=(np.abs(((r/(w*.07)-a/6.283)%1)-.5)<.17)&(r<w*.27)
                elif k==1: g|=(np.abs(b-w*.24)<1.1)|(np.abs(b-w*.12)<1.1)
                elif k==2: g|=((np.abs(np.abs(x)-np.abs(y))<1.1)&(b<w*.28))|(np.abs(r-w*.16)<1)
                else: g|=(np.abs(r-w*.24)<1.1)|((np.abs(x)<1)&(r<w*.24))|((np.abs(y)<1)&(r<w*.24))
                s.h[g]-=1.6;s.t[g]-=.10
        return s
    def scales(s,nx,ny,**k):
        w=N/nx;h=N/ny;X=s.X+.8*s.fb(12,2);Y=(s.Y+.8*s.fb(12,2));best=np.full((N,N),-1e9);id=np.zeros((N,N),int);bd=np.zeros((N,N));rel=np.zeros((N,N,2))
        r0=np.floor(Y/h).astype(int)
        for d in(1,0,-1,-2):
            r=r0+d;x=X-(r%2)*w/2;c=np.floor(x/w).astype(int);u=x-(c+.5)*w;v=Y-r*h;R=w*.74;e=R-np.hypot(u,v*w/h*.5);o=(e>0)&(v>0)&(bd==0)
            id[o]=((r%ny)*nx+c%nx)[o];bd[o]=e[o]+.01;rel[o]=np.stack([u,v-h/2],-1)[o]
        return s.lay(id,bd,rel,nx*ny,**k)
    def out(s,pal,k=.16,ao=.16,con=1.,seed=0):
        h=s.h;gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2;gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2;l=np.sqrt(gx*gx+gy*gy+1)
        li=(.45*gx+.62*gy+.64)/l-.64;v=s.t+k*1.6*li-ao*np.clip(blur(h,2.2)-h,0,2.5)*.5+.05*np.clip(h-blur(h,3),0,2);v=.5+(v-.5)*con
        g=s.r.random((N,N))-.5
        for b in range(8,90):
            im=np.zeros((N,N,3),np.uint8)
            for i,c in pal.items():
                nn=max(3,round(b*(c[1] if isinstance(c,tuple) else 1)));R=ramp(c[0] if isinstance(c,tuple) else c,nn);M=s.m==i
                q=np.clip(np.floor(v*nn+g*.35),0,nn-1).astype(int);im[M]=R[q][M]
            u=len(np.unique(im.reshape(-1,3),axis=0))
            if u>=36: break
        if u>48: raise SystemExit(f'colors {u}')
        # ảnh lặp hoàn toàn nên được dời gốc: chọn đường cắt ít lệch nhất để mạch gạch không nằm đúng mép
        f=im.astype(int);dx=np.abs(f-np.roll(f,1,1)).mean((0,2));im=np.roll(im,-int(dx.argmin()),1);f=im.astype(int);dy=np.abs(f-np.roll(f,1,0)).mean((1,2));im=np.roll(im,-int(dy.argmin()),0)
        return im.repeat(2,0).repeat(2,1)
