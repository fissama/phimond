from kits3 import *
G={}
# HẦM NGỤC
be=['4a4630','6f6a49','959065','b9b587','d8d5ab','eeecce'];ol=['33391f','525b35','788252','a1aa77','c8cf9f'];br=['4a3524','715338','997450','bf9a6e','dfc095']
b=lambda s,t=.3:F(s).ground(0,.7,t=t)
G['dungeon-floor-01']=lambda:b(161).scales(8,14,m=1,gap=.8,bev=2,H=1.8,tilt=.03,tj=.08,rough=.25,t=.55,alt=2,altp=.3).out({0:(be[:3],.4),1:(be,1.6),2:(ol,1)})
G['dungeon-floor-02']=lambda:b(162).stones(7,9,.6,2,1.2,m=1,gap=1.1,bev=2.2,H=2,tj=.07,rough=.4,t=.55).patch(2,14,.5,t=.42,H=.8,low=True).out({0:(ol[:3],.5),1:(be,2),2:(ol,.7)})
G['dungeon-floor-03']=lambda:F(163).ground(0,1.8,.14,12,t=.56).pebbles(90,(1,2.8),m=1,t=.55).cracks(10,(12,28),t=.22,on=[0]).out({0:(be,2),1:(br,.7)})
G['dungeon-floor-extra-01']=lambda:b(164).bricks(9,5,.15,.8,m=1,gap=1,bev=2,H=2.2,tj=.09,rough=.4,t=.55,alt=2,altp=.25).out({0:(be[:3],.4),1:(be,1.6),2:(ol,1)})
G['dungeon-floor-extra-02']=lambda:b(165).stones(14,16,.85,1.4,1.2,m=1,gap=.8,bev=3,H=2.6,tj=.10,rough=.35,t=.52,alt=2,altp=.3).out({0:(be[:3],.4),1:(be,1.6),2:(ol,1)})
G['dungeon-floor-extra-03']=lambda:b(166).tiles(6 if 256%6==0 else 8,m=1,gap=.9,bev=1.8,H=1.9,tilt=.03,tj=.09,rough=.35,t=.55,alt=2,altp=.3).cracks(9,(10,24),t=.22,on=[1,2]).out({0:(be[:3],.4),1:(be,1.6),2:(ol,1)})
G['dungeon-floor-extra-04']=lambda:b(167).scales(5,9,m=1,gap=1,bev=2.6,H=2.2,tilt=.02,tj=.07,rough=.4,t=.55).cracks(7,(10,22),t=.22,on=[1]).out({0:(be[:3],.4),1:(be,2.6)})
G['dungeon-floor-extra-05']=lambda:b(168).tiles(4,diag=True,m=1,gap=1,bev=2,H=2,tilt=.02,tj=.07,rough=.4,t=.55,alt=2,altp=.35).out({0:(be[:3],.4),1:(be,1.6),2:(ol,1)})
G['dungeon-edge-01']=lambda:edge(0,171,1.1,{1:be,2:be,3:ol})
G['dungeon-edge-02']=lambda:edge(1,172,.95,{1:be,3:ol})
G['dungeon-edge-03']=lambda:edge(2,173,1.1,{1:be,2:ol,3:br})
# BANG HỘI + SÓI CỪU: phiến đá nâu be
fb=['2f2115','503a24','76583a','9b7a53','bd9c72','dcc298'];fb2=['3b3024','5f5140','86755e','ac9a7f','d0c1a5'];gg=['1f3a16','366424','568f36','86b954','b9dc86'];dg=['4b4019','7a6a2c','a89647','d0c072','ebe0a4'];di=['2c1c13','4a3221','6d4d33','90694a','b28b68']
G['guild-floor-01']=lambda:b(181,.2).stones(6,9,.75,3,1.6,m=1,gap=1.1,bev=2.4,H=2.6,tilt=.05,tj=.09,rough=.5).cracks(8,(12,28),t=.18,on=[1]).out({0:(fb[:2],.4),1:(fb,3)})
G['guild-floor-02']=lambda:F(182).bricks(10,3,.3,.4,m=1,gap=.9,bev=1.5,H=2,tj=.09,rough=.2).grain().out({0:(di[:2],.3),1:(['3a2415','5e3d22','865c35','ad8050','cfa674'],2.8)})
def rug():
    f=F(183);X,Y=f.X,f.Y;f.m[:]=1;f.h=.35*f.n(128,64)+.3*f.fb(12,3);f.t[:]=.45+.06*f.fb(8,3)
    a=np.abs((X%64)-32);c=np.abs((Y%64)-32);q=a+c;R=(np.abs(q-28)<1.6)|(np.abs(q-20)<.8);D=q<7;K=(q>=7)&(q<9);w=((X%64)-32)**2+((Y%64)-32)**2
    f.m[R|K]=2;f.t[R|K]=.55;f.m[D]=3;f.t[D]=.5;s=np.minimum(X%64,64-X%64)+np.minimum(Y%64,64-Y%64);f.m[s<5]=2;f.t[s<5]=.6;f.h[R|K|(s<5)]+=.6
    return f.out({1:(vel,2),2:gl,3:(['14284a','24457a','4470a8'],.6)})
G['guild-floor-03']=rug
G['guild-floor-04']=lambda:F(184).ground(0,2,.15,12,t=.5).patch(2,10,.2,t=.6,H=.4,grain=.6).pebbles(80,(1,2.8),m=1,t=.55).cracks(7,(10,24),t=.2,on=[0]).out({0:(fb,1.6),2:(fb[2:],.7),1:(fb2,.7)})
G['guild-floor-extra-01']=lambda:b(185,.2).bricks(8,5,.2,1,m=1,gap=1.1,bev=2.2,H=2.4,tilt=.04,tj=.09,rough=.5,alt=2,altp=.3).out({0:(fb[:2],.4),1:(fb,1.7),2:(fb2,1)})
G['guild-floor-extra-02']=lambda:b(186,.2).stones(14,15,.8,1.3,1.2,m=1,gap=.9,bev=3.4,H=3,tj=.11,rough=.35,size=.8,alt=2,altp=.35).out({0:(fb[:2],.4),1:(fb,1.7),2:(fb2,1)})
G['guild-floor-extra-03']=lambda:b(187,.2).tiles(4,m=1,gap=1.1,bev=2,H=2.2,tilt=.03,tj=.08,rough=.5,alt=2,altp=.35).cracks(9,(12,28),t=.18,on=[1,2]).out({0:(fb[:2],.4),1:(fb,1.7),2:(fb2,1)})
G['guild-floor-extra-04']=lambda:b(188,.3).stones(5,7,.8,4,1.4,m=1,gap=1.8,bev=2.6,H=2.4,tilt=.05,tj=.08,rough=.5,alt=2,altp=.3).patch(3,15,.42,t=.45,H=1.1,low=True).tufts(24,3,(3,6),5,.5).out({0:(fb[:3],.5),1:(fb,1.4),2:(fb2,.8),3:(gg,.6)})
G['guild-edge-01']=lambda:edge(0,191,1.15,{1:fb,2:fb2,3:fb2})
G['guild-edge-02']=lambda:edge(1,192,1.0,{1:fb2,3:fb})
G['guild-edge-03']=lambda:edge(2,193,1.1,{1:fb2,2:fb,3:fb2,5:gg},tuft=1,tn=22)
G['minigame-floor-01']=lambda:F(201).ground(0,1.6,.14,12,t=.45).tufts(300,1,(3,7),5,.52).pebbles(22,(.9,1.4),m=2,t=.8,H=.5).out({0:(gg,1.1),1:(gg,1.3),2:(['f2e6b0','ffffff'],.35)})
G['minigame-floor-02']=lambda:F(202).ground(0,1.8,.15,12,t=.48).tufts(200,1,(4,8),6,.52,1.4).pebbles(30,(1,2.2),m=2,t=.5).out({0:(dg,1.4),1:dg,2:(fb2,.6)})
G['minigame-floor-03']=lambda:F(203).ground(0,2.4,.16,12,t=.46).pebbles(90,(1.3,4),m=1,t=.5,H=1.6).cracks(9,(12,28),t=.2,on=[0]).out({0:(di,2),1:(fb2,.9)})
G['minigame-floor-04']=lambda:F(204).bricks(7,2,.3,.4,m=1,gap=1,bev=1.6,H=2,tj=.10,rough=.2,alt=2,altp=.35).grain().out({0:(di[:2],.3),1:(['4a3018','704c28','9a7040','c29760','e2c08c'],1.8),2:(di,1)})
G['minigame-floor-extra-01']=lambda:b(205,.22).stones(8,9,.7,2.5,1.4,m=1,gap=1,bev=2.4,H=2.4,tilt=.05,tj=.10,rough=.5,alt=2,altp=.4).out({0:(fb[:2],.4),1:(fb,1.7),2:(fb2,1)})
G['minigame-floor-extra-02']=lambda:F(206).ground(0,1.7,.14,12,t=.45).stones(8,10,.8,2,1.3,m=1,gap=2.2,bev=2.4,H=2.2,tj=.08,keep=.42,size=1.5).tufts(140,2,(3,6),5,.5,mask=None).out({0:(gg,1),1:fb2,2:(gg,.9)})
G['minigame-floor-extra-03']=lambda:F(207).ground(0,1.8,.14,12,t=.5).patch(1,11,.12,t=.45,H=1.1).tufts(100,1,(3,6),5,.52).pebbles(30,(1,2.4),m=2,t=.5).out({0:(di,1.3),1:(gg,1.2),2:(fb2,.6)})
G['minigame-floor-extra-04']=lambda:b(208,.22).bricks(11,6,.3,1.6,m=1,gap=1.,bev=2.2,H=2.2,tilt=.06,tj=.11,rough=.5).cracks(8,(8,18),t=.18,on=[1]).out({0:(fb[:2],.4),1:(fb,2.8)})
# CỔ ĐIỆN
my=['0b1b14','16301f','264a2f','3b6744','598a5f','84ae82'];my2=['1b2a26','2f443d','4a645a','6c887a','97b09d'];ms=['5c6f4a','8ba06e','bccb9b']
G['maya-floor-01']=lambda:b(211,.2).tiles(4,m=1,gap=1.1,bev=2,H=2.4,tilt=.02,tj=.07,rough=.4).glyph(4).cracks(6,(10,22),t=.18,on=[1]).out({0:(my[:2],.4),1:(my,1.8),2:(my2,1)})
G['maya-floor-02']=lambda:b(212,.2).bricks(6,3,.2,.7,m=1,gap=1.2,bev=3,H=4,tilt=.0,tj=.07,rough=.5,alt=2,altp=.3).cracks(9,(10,26),t=.16,on=[1,2]).out({0:(my[:2],.4),1:(my,1.8),2:(my2,1)})
G['maya-floor-extra-01']=lambda:b(213,.22).stones(7,8,.65,2,1.2,m=1,gap=1.1,bev=2.2,H=2.4,tj=.08,rough=.45,alt=2,altp=.3).out({0:(my[:2],.4),1:(my,1.8),2:(my2,1)})
G['maya-floor-extra-02']=lambda:F(214).strata(1,4,14,8,1.3,t=.45).cracks(9,(14,32),t=.18,ay=.5).patch(3,14,.45,t=.45,H=1,low=True).out({1:(my,2.4),3:(ms,.7)})
G['maya-floor-extra-03']=lambda:b(215,.22).bricks(12,7,.2,1,m=1,gap=.9,bev=1.9,H=2,tj=.10,rough=.4,alt=2,altp=.35).out({0:(my[:2],.4),1:(my,1.8),2:(my2,1)})
G['maya-floor-extra-04']=lambda:b(216,.22).stones(14,16,.85,1.3,1.2,m=1,gap=.9,bev=3.2,H=2.8,tj=.11,rough=.35,alt=2,altp=.3).out({0:(my[:2],.4),1:(my,1.8),2:(my2,1)})
G['maya-floor-extra-05']=lambda:b(217,.22).tiles(4,oct=.44,m=1,om=2,gap=1,bev=1.9,H=2.2,tilt=.015,tj=.07,rough=.4).cracks(9,(10,24),t=.18,on=[1]).out({0:(my[:2],.4),1:(my,1.8),2:(my2,1)})
G['maya-edge-01']=lambda:edge(0,221,1.1,{1:my,2:my2,3:my2,5:gg},tuft=1,tn=8,con=1.1)
G['maya-edge-02']=lambda:edge(1,222,1.0,{1:my2,3:my,4:ms},topm=.9)
G['maya-edge-03']=lambda:edge(2,223,1.1,{1:my2,2:my,3:my2})
