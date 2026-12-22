from mat import *; from edges import edge
G={}
slate=['1f252f','343d4a','4c5766','667382','8592a0','adb9c3'];slate2=['2a2c33','454a52','636a72','848b90','a9aeb0'];snow=['7f93aa','b4c4d4','dbe5ee','f6fafc'];dry=['3d3f26','5e6236','878c4c','b1b56c'];soil=['2b221f','463830','655142','856c55','a68c6c']
G['windrock-rock-floor-01']=lambda:F(1).ground(0,1,.08,t=.35).stones(5,6,.9,7,1.1,m=1,gap=.9,bev=3,H=2.6,tilt=.05,tj=.07,rough=.7,alt=2,altp=.25).cracks(7,(14,30),dep=1.3,t=.2).patch(3,11,.55,t=.42,H=1,low=True).out({0:(slate,.5),1:slate,2:(slate2,.8),3:(dry,.5)})
G['windrock-rock-floor-02']=lambda:F(2).strata(1,4,15,9,1.5,t=.47).cracks(8,(16,40),dep=1.6,t=.18,ay=.45).patch(3,12,.50,t=.5,H=1.1,low=True,ay=2,grain=.5).out({1:slate,3:(snow,.6)})
G['windrock-gravel-floor']=lambda:F(3).ground(0,1,.1,t=.33).stones(26,30,.95,2,1.2,m=1,gap=.5,bev=1.8,H=1.8,tj=.14,alt=2,altp=.28,keep=.86,size=.9,rough=.3).pebbles(26,(3.5,6),m=1,t=.55,alt=2).out({0:(soil[:4],.6),1:(slate,1),2:(['322c2b','55493f','786857','9a8871'],.7)})
G['windrock-mountain-path-floor']=lambda:F(4).ground(0,1.6,.16,6,t=.5).patch(2,8,.24,t=.58,H=.5,ay=2,grain=.6).pebbles(90,(1.4,3.6),m=1,t=.55).tufts(34,3,(4,7),5,.5).out({0:soil,2:(soil[1:],.8),1:(slate,.6),3:(dry,.5)})
G['windrock-scree-floor']=lambda:F(5).ground(0,1,.08,t=.25).stones(15,20,1.,3,1.35,m=1,gap=.4,bev=1.6,H=2,tilt=.22,tj=.13,alt=2,altp=.3,rough=.25,size=.6).pebbles(24,(1.5,3),m=3,t=.6).out({0:(slate[:3],.4),1:slate,2:(slate2,.7),3:(dry,.35)})
G['windrock-edge-01']=lambda:edge(0,11,1.15,{1:slate,2:slate2,3:slate2,5:dry},tuft=1,tn=12)
G['windrock-edge-02']=lambda:edge(1,12,1.1,{1:slate,3:slate2,4:snow},topm=.72)
G['windrock-edge-03']=lambda:edge(2,13,1.15,{1:slate,2:soil,3:slate2,5:dry},tuft=1,tn=34)
pur=['1c1428','2e2340','43335c','584474','745d90','9882b2'];pur2=['241a33','3d2e50','594568','78627f','9c879d'];glow=['7a35c8','b26bff','e4c4ff'];mos=['1f3227','37573a','55804d','86ad67'];ruin=['2f2038','4c3650','6b4f6a','8b6c84','ab8fa0'];root=['1d1420','38262e','5a3f3c','806050']
G['nightmare-floor-01']=lambda:F(21).ground(0,2.6,.16,12,t=.45).pebbles(70,(1.3,3),m=1,t=.5).cracks(11,(16,40),m=2,dep=2.4,t=.22,br=.5).out({0:pur,1:(pur2,.7),2:(glow,.4)})
G['nightmare-floor-03']=lambda:F(22).ground(0,2,.12,12,t=.38).bricks(12,7,.35,2.4,m=1,gap=1.3,bev=2.2,H=2.4,tilt=.09,tj=.10,rough=.6,keep=.60).pebbles(110,(1.2,3.2),m=1,t=.5).patch(3,12,.55,t=.42,low=True).out({0:pur,1:(ruin,.9),3:(mos,.4)})
G['nightmare-floor-extra-02']=lambda:F(23).ground(0,1.2,.08,t=.26).stones(12,13,.7,1.5,1.,m=1,gap=1.1,bev=4.2,H=3.4,tj=.10,rough=.35,size=1.2,alt=2,altp=.3).out({0:(pur[:4],.6),1:pur2,2:(pur,.9)})
G['nightmare-floor-extra-03']=lambda:F(24).ground(0,2.2,.14,12,t=.42).patch(3,11,.16,t=.40,H=1.5).patch(3,18,.36,t=.55,H=1).tufts(40,3,(3,6),5,.55).pebbles(46,(1.3,3),m=1,t=.5).out({0:pur,1:(pur2,.6),3:(mos,.9)})
G['nightmare-floor-extra-04']=lambda:F(25).ground(0,2.2,.14,12,t=.4).cracks(10,(24,60),m=2,dep=-1.8,t=.3,w=1.5,br=.5).pebbles(40,(1.3,2.8),m=1,t=.5).tufts(26,3,(3,6),5,.5).out({0:pur,2:(root,.8),1:(pur2,.5),3:(mos,.4)})
