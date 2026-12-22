# phối cảnh thử: camera nhìn xuống 24°, fov 30° như game; sàn lát 4 đv, viền dựng đứng nghiêng theo camera
import numpy as np,cv2,sys
D='/tmp/art/fl/'
def scene(fa,fb,ed,sky,W=960,H=430):
    A=cv2.imread(D+fa+'.png');B=cv2.imread(D+fb+'.png');E=cv2.imread(D+ed+'.png',-1);t=np.radians(24);f=H/2/np.tan(np.radians(15))
    yy,xx=np.mgrid[0:H,0:W];dx=(xx-W/2)/f;dy=-(yy-H*.5)/f;C=np.array([0,5.2,11.]);ry=dy*np.cos(t)-np.sin(t);rz=-dy*np.sin(t)-np.cos(t);k=np.where(ry<-1e-3,-C[1]/ry,1e9);X=dx*k;Z=C[2]+rz*k
    im=np.full((H,W,3),sky,np.uint8);g=(ry<0)&(Z>-9);u=(np.floor(X*128)%512).astype(int);v=(np.floor(Z*128)%512).astype(int);z0=-1.4
    im[g]=np.where((Z<z0)[...,None],B[v,u],A[v,u])[g];q=(Z-C[2]);fog=np.clip((-Z-3)/6,0,.55)[...,None];im=np.where(g[...,None],im*(1-fog)+np.array(sky)*fog,im).astype(np.uint8)
    # viền ở z0
    def P(x,y,z): v=np.array([x,y,z])-C;d=-v[1]*np.sin(t)-v[2]*np.cos(t);w=v[1]*np.cos(t)-v[2]*np.sin(t);return W/2+f*v[0]/d,H/2-f*w/d
    for i in range(-3,4):
        a=P(i*4,1.0,z0);b=P(i*4+4,0,z0);w=int(np.floor(P(i*4+4,1.0,z0)[0])-np.floor(a[0]));h=int(round(b[1]-a[1]));s=cv2.resize(E,(w,h),interpolation=cv2.INTER_NEAREST);x,y=int(np.floor(a[0])),int(round(a[1]))
        for c in range(w):
            if 0<=x+c<W: m=s[:,c,3]>0;im[y:y+h,x+c][m]=s[m,c,:3]
    return im
R=[('windrock-rock-floor-01','windrock-mountain-path-floor','windrock-edge-01',(190,170,150)),('nightmare-floor-extra-02','nightmare-floor-extra-03','maze-edge-02',(90,60,80)),('crossroads-floor-01','crossroads-floor-02','crossroads-edge-01',(90,50,30)),('tower-floor-01','tower-floor-03','tower-edge-02',(220,220,150)),('guild-floor-01','minigame-floor-01','guild-edge-03',(240,200,120)),('maya-floor-01','maya-floor-extra-01','maya-edge-01',(70,60,20))]
o=[scene(*r) for r in R];cv2.imwrite('/tmp/art/scene.png',np.vstack([np.hstack(o[i:i+2]) for i in(0,2,4)]))
