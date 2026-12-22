from kits1 import *; from kits1 import G as _g
G={}
# LĂNG MỘ / DI TÍCH CỔ
bone=['2f2f27','55553f','7f7c5a','a8a47c','cdc9a0','e6e3c3'];thorn=['34401f','5b6b30','889a49','b3c070']
G['tomb-edge-ruin-rubble']=lambda:edge(1,31,1.05,{1:['23292b','3b4646','586664','7a8a84','a3b0a5'],3:bone[:5],4:thorn,5:thorn},topm=.90,tuft=1,tn=9)
jade=['0f2a26','1b443a','2a6350','3f8367','62a583','93c7a2'];jade2=['1c2f33','2f4d50','4a6f6d','6e958c','9bbcae'];jm=['26451f','43702c','6b9c3f','9bc561']
G['ancient-floor-extra-02']=lambda:F(41).ground(0,1,.1,t=.25).stones(5,5,.55,2,1.,m=1,gap=1.3,bev=3,H=3,tj=.08,rough=.4,alt=2,altp=.35).cracks(9,(12,26),t=.2,on=[1,2]).patch(3,14,.52,t=.45,H=1.2,low=True).out({0:(jade[:3],.4),1:jade,2:(jade2,.8),3:(jm,.5)})
G['ancient-edge-03']=lambda:edge(0,42,.8,{1:jade,2:jade2,3:jade2,4:jm,5:jm},topm=2,tuft=1,tn=10)
# GIAO ĐIỂM
tq=['041a1f','0a2f35','12494f','1b6369','2b8086','4ea4a6'];tq2=['0a2430','153d4c','245a69','3b7a88','639ea8'];cy=['0f5a5a','22908a','5accba','b8f5e4']
G['crossroads-floor-01']=lambda:F(51).strata(1,4,20,9,1.1,t=.46).cracks(6,(14,34),dep=1.4,t=.2,ay=.35).out({1:(tq,3.4)})
G['crossroads-floor-02']=lambda:F(52).strata(0,3,12,7,1.0,t=.38).stones(9,13,.9,3,1.5,m=1,gap=1.2,bev=4,H=2.4,tj=.10,keep=.55,size=1.5,alt=2,altp=.4).out({0:tq,1:(tq,1),2:tq2})
G['crossroads-floor-extra-02']=lambda:F(53).strata(1,5,16,10,1.7,t=.44).pebbles(50,(1.4,3.4),m=2,t=.5).patch(3,13,.48,t=.42,H=1,low=True,ay=2).out({1:(tq,2),2:(tq2,.6),3:(cy[:3],.7)})
G['crossroads-edge-01']=lambda:edge(0,54,1.25,{1:tq,2:tq,3:tq2},con=1.05)
# LÂU ĐÀI MA / CÂY THẾ GIỚI
gb=['10141d','1c2430','2b3746','3f5061','596c7c','7d909c'];gd=['17131a','2b242a','43383a','5f5049','7f6d5d'];gr=['3a3526','64593a','928353','bfae78'];vein=['1a4a50','2f7d7c','6fbdb0'];vel=['24060d','450c18','6b1524','932534','b84a4c'];gold=['4a3418','86632a','c39a48','ecd083']
G['ghost_castle-floor-03']=lambda:F(61).ground(0,2.4,.16,12,t=.46).pebbles(60,(1.2,3.2),m=1,t=.5).tufts(46,3,(5,10),6,.45,1.4).out({0:(gd,1.6),1:(gb,.6),3:(gr,.8)})
G['ghost_castle-floor-extra-01']=lambda:F(62).ground(0,.8,.1,t=.34).bricks(7,4,.32,1.2,m=1,gap=1.2,bev=2.4,H=2.6,tilt=.05,tj=.09,rough=.6,alt=2,altp=.35).cracks(9,(10,24),t=.2,on=[1,2]).out({0:(gb[2:],.4),1:gb,2:(['161a26','272c3d','3d4458','596177'],.7)})
G['ghost_castle-floor-extra-05']=lambda:F(63).tiles(4,oct=.56,m=1,om=2,gap=1.1,bev=1.8,H=2,tilt=.0,tj=.06,rough=.25).cracks(12,(12,30),m=3,dep=.6,t=.25,on=[1]).out({0:(gb[:2],.3),1:gb,2:(['1b2a33','2f4a52','4f7276','7fa09c'],.7),3:(vein,.4)})
def carpet():
    f=F(64);X,Y=f.X,f.Y;f.m[:]=1;d=((X+Y)%16)/16;e=((X-Y)%16)/16;f.h=.5*f.fb(12,3)+.35*f.n(128,64);f.t[:]=.42+.10*f.fb(6,3)
    lat=(np.abs(d-.5)<.045)|(np.abs(e-.5)<.045);f.t[lat]+=.13;im=f.out({1:vel},con=1.25)[::2,::2][:64].copy();r=np.random.default_rng(6)
    P=lambda q:sum(r.random()*np.sin(np.arange(256)*6.28318*k/256+r.random()*6.28)*q/k for k in(1,2,3,5,9,17))
    top=15+P(3)+np.abs(P(4));bot=53-np.abs(P(4))+P(1.5);y=np.mgrid[0:64,0:256][0];a=(y>top)&(y<bot);R=ramp(gold,9)[[0,2,3,4,5,6,7,8,8]] if 0 else ramp(gold,9);V=ramp(vel,14)
    out=np.zeros((64,256,4),np.uint8);out[...,:3]=im
    for o,c in((5,3),(6,6),(7,7),(8,4)): M=(y-top>o-.5)&(y-top<=o+.5);out[M,:3]=R[c]
    u=(y-top<=1.2)|(bot-y<=1.2);out[u,:3]=V[1]
    for x in range(0,256):
        if r.random()<.5:
            for k in range(r.integers(1,5)): yy=int(bot[x])+k;out[yy,x,:3]=R[max(1,5-k)];a[yy,x]=True
    hole=(np.random.default_rng(3).random(1)>2);a[:4]=0;a[60:]=0;out[...,3]=a*255;out[~a,:3]=0
    return out.repeat(2,0).repeat(2,1)
G['ghost_castle-edge-03']=carpet
em=['17330f','2a5718','43822a','68ad3c','97d15a','c9ec8a']
G['world_tree-floor-extra-05']=lambda:F(71).ground(0,2,.14,14,t=.36).patch(1,12,-.05,t=.44,H=1.6).patch(1,20,.25,t=.56,H=1.2).tufts(120,1,(3,6),5,.55).pebbles(60,(.8,1.4),m=2,t=.7,H=.6).out({0:em[:4],1:em,2:(gold[1:],.5)})
# MÊ THÀNH
mz=['2d2124','4b383a','6d5450','8f7268','b09385','d0b7a5'];bn=['34303a','57515d','7f7884','a8a2a8','d0cbcb','efebe4'];mv=['26222e','3d3749','59516a','7a7189','a098a9']
G['maze-floor-01']=lambda:F(81).ground(0,.8,t=.22).stones(6,7,.45,2,1.1,m=1,gap=1.1,bev=2.2,H=2.4,tj=.08,rough=.5).cracks(9,(12,28),t=.18,on=[1]).out({0:(mz[:3],.4),1:(mz,2.2)})
G['maze-floor-02']=lambda:F(82).ground(0,2,.14,12,t=.55).bricks(8,5,.25,1.6,m=1,gap=1.4,bev=2,H=1.6,tj=.08,keep=.55,rough=.5).pebbles(40,(1.2,2.8),m=2,t=.6).out({0:mz,1:(mz,1),2:(bn,.7)})
def trap():
    f=F(83).ground(0,.8,t=.2).tiles(4,m=1,gap=1.2,bev=2,H=2.2,tilt=.03,tj=.07,rough=.4);r=f.r
    for j in range(4):
        for i in range(4):
            if (i*3+j*5+(i*j)%2)%4<2:
                for a in(-1,0,1):
                    for b in(-1,0,1):
                        d=np.hypot(f.X-(i*64+32+a*15),f.Y-(j*64+32+b*15));M=d<3.2;f.h[M]=-2+d[M]*.2;f.t[M]=.05;f.m[M]=2;Q=(d>=3.2)&(d<4.4);f.h[Q]+=.8;f.m[Q]=2;f.t[Q]=.6
    return f.cracks(6,(10,22),t=.18,on=[1]).out({0:(mz[:3],.4),1:(mz,1.7),2:mv})
G['maze-floor-03']=trap
G['maze-floor-extra-01']=lambda:F(84).ground(0,1,t=.3).stones(13,14,.85,1.5,1.2,m=1,gap=.9,bev=3.6,H=3,tj=.10,size=1,alt=2,altp=.3,rough=.35).out({0:(mv[:3],.5),1:mv,2:bn[:5]})
G['maze-floor-extra-02']=lambda:F(85).ground(0,2.2,.14,12,t=.42).pebbles(170,(1,3.4),m=1,t=.55,H=1.5,flat=.6).cracks(8,(12,28),t=.2,on=[0]).out({0:mv,1:bn})
G['maze-floor-extra-03']=lambda:F(86).ground(0,.8,t=.2).tiles(4,diag=True,m=1,gap=1.2,bev=2.2,H=2.4,tilt=.03,tj=.09,rough=.5,alt=2,altp=.35).cracks(8,(12,26),t=.18,on=[1,2]).out({0:(mz[:3],.4),1:(mz,1.3),2:(mv,1)})
G['maze-floor-extra-04']=lambda:F(87).ground(0,1.8,.15,12,t=.5).cracks(16,(18,46),dep=2.2,t=.18,w=1,br=.22).pebbles(40,(1,2.2),m=1,t=.55).out({0:(mz,2),1:(bn,.6)})
G['maze-floor-extra-05']=lambda:F(88).ground(0,.8,t=.24).bricks(14,7,.12,.8,m=1,gap=.9,bev=1.7,H=2,tj=.11,rough=.35,alt=2,altp=.15).out({0:(mv[:3],.4),1:(mv,1.3),2:mz[:5]})
G['maze-edge-01']=lambda:edge(0,91,1.2,{1:mv,2:mz,3:bn})
G['maze-edge-02']=lambda:edge(1,92,1.0,{1:bn,3:mv})
G['maze-edge-03']=lambda:edge(2,93,1.2,{1:mv,2:mz,3:bn})
