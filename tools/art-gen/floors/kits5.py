from kits4 import *
G={}
# LĂNG MỘ (phần loại tile) + HOÀNG CUNG + PHÒNG THÚ CƯNG
tb=['171f22','28343a','3f4f56','5c6f74','7f9290','a7b5ac'];ash=['3a332c','5a5044','7d705f','a09280','c2b5a1'];gs=['7a5c24','a07c34','c49e4e','deBe74','f0d99c','fbeec2'];gvd=['1b1511','30261d','4a3b2c','69553f','8a7357'];lam=['2c4f45','4f8a72','8cc9a4']
G['tomb-floor-ashen-dust']=lambda:F(301).ground(0,2,.14,12,t=.5).patch(2,11,.24,t=.58,H=.4,grain=.5).pebbles(120,(1,2.8),m=1,t=.5).cracks(8,(10,24),t=.22,on=[0]).out({0:ash,2:(ash[1:],.8),1:(tb,.7)})
G['tomb-floor-cracked-slate']=lambda:F(302).ground(0,.8,t=.2).stones(6,8,.75,3,1.3,m=1,gap=1,bev=2.2,H=2.4,tilt=.05,tj=.08,rough=.5).cracks(26,(12,34),dep=1.7,t=.16,br=.5,on=[1]).patch(3,15,.58,t=.42,H=.9,low=True).out({0:(tb[:3],.4),1:(tb,2.2),3:(mos,.5)})
G['tomb-floor-golden-sand']=lambda:F(303).ground(0,1.5,.12,10,3,t=.56).strata(0,6,18,7,.45,t=.56).pebbles(34,(.9,2),m=1,t=.5).out({0:(gs,2),1:(ash,.6)})
G['tomb-graveyard-dirt']=lambda:F(304).ground(0,2.6,.17,12,t=.46).pebbles(100,(1,3.4),m=1,t=.48).tufts(26,2,(3,7),5,.42,1.3).cracks(6,(10,22),t=.18,on=[0]).out({0:(gvd,2),1:(tb,.7),2:(thorn,.6)})
G['tomb-tile-edge-decal']=lambda:F(305).ground(0,2.2,.14,12,t=.44).bricks(8,5,.25,2,m=1,gap=1.4,bev=2.4,H=2.6,tilt=.08,tj=.09,rough=.6,keep=.5).pebbles(120,(1,3),m=1,t=.5).patch(2,14,.5,t=.42,low=True).out({0:(gvd,1.1),1:(tb,1.2),2:(mos,.5)})
pm=['12161f','1f2632','2f3947','445060','616e7e','8a96a3']
def marble():
    f=F(306).ground(0,.6,t=.25).tiles(4,m=1,gap=.8,bev=1.5,H=1.6,tilt=.008,tj=.05,rough=.12,t=.5,alt=2,altp=lambda i:((i//4)+(i%4))%2==0)
    v=np.abs(f.fb(5,4)+.25*f.fb(11,3));f.t+=np.where(f.m>0,.16*np.exp(-(v/.035)**2)+.07*np.exp(-(v/.12)**2)-.03,0);return f.out({0:(pm[:2],.3),1:(pm,1.6),2:(['1a1d2b','2b3046','424861','62687f','8f94a6'],1.3)},k=.13)
G['palace-floor-marble']=marble
hw=['5a3414','865224','b07434','cf9650','e6b874','f4d69c']
G['pet-floor-wood-fine']=lambda:F(307).bricks(16,3,.32,.25,m=1,gap=.6,bev=1.1,H=1.3,tj=.07,rough=.12,alt=2,altp=.3).grain().out({0:(hw[:2],.3),1:(hw,2),2:(hw[:5],1)})
