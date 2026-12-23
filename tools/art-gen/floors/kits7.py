"""Sàn, mặt vách và mặt bờ cho Mỏm Đá Gió (dựng map 2026-12-23). Cùng công thức với sàn windrock ở kits1 nhưng màu đá sáng và
trung tính hơn: hậu kỳ trong game kéo đá xám lam gốc thành xanh đen như ban đêm."""
from mat import *
from kits1 import slate,slate2,snow,dry,soil
G={}
rock=['4a4b4c','6e6f6e','8f8f8b','aeada6','c8c6bd','dedbd1'];rock2=['56514a','7b746a','9c9488','bab1a3','d3cbbc'];snowy=['a9b9c9','d3dfe9','eef4f9','ffffff'];grass=['55572f','7a7c3e','9c9d56','c0bf78'];earth=['4d3d30','6d5744','8c7259','ab8f71','c6ab8a']
G['windrock-ground-slab']=lambda:F(1).ground(0,1,.08,t=.45).stones(5,6,.9,7,1.1,m=1,gap=.9,bev=3,H=2.6,tilt=.05,tj=.07,rough=.7,alt=2,altp=.3).cracks(6,(14,30),dep=1.1,t=.3).patch(3,11,.52,t=.5,H=1,low=True).out({0:(rock2,.5),1:rock,2:(rock2[1:],.8),3:(grass,.5)},con=.8)
G['windrock-ground-snow']=lambda:F(2).strata(1,3,15,9,1.1,t=.55).cracks(5,(14,34),dep=1.2,t=.3,ay=.5).patch(3,14,.36,t=.62,H=1.6,ay=1.7,grain=.3).out({1:rock,3:(snowy,.7)},con=.8)
G['windrock-ground-path']=lambda:F(4).ground(0,1.4,.14,6,t=.55).patch(2,8,.24,t=.62,H=.5,ay=2,grain=.6).pebbles(80,(1.4,3.4),m=1,t=.6).tufts(26,3,(4,7),5,.55).out({0:earth,2:(earth[1:],.8),1:(rock,.6),3:(grass,.5)},con=.8)
G['windrock-ground-gravel']=lambda:F(3).ground(0,1,.1,t=.45).pebbles(260,(1.6,4.2),m=1,t=.55,alt=2).out({0:earth,1:(rock,.9),2:(rock2,.8)},con=.8)
G['windrock-cliff-face']=lambda:F(701).strata(1,5,12,9,1.9,t=.55).cracks(9,(18,44),dep=1.6,t=.25,ay=1.6).patch(3,9,.42,t=.66,H=1.1,ay=3,grain=.5).out({1:rock,3:(snowy,.6)},k=.2)[:256]
G['windrock-bank-face']=lambda:F(702).strata(1,4,10,9,1.6,t=.5).pebbles(34,(2,5),m=2,t=.55).out({1:rock,2:(rock2,.7)},k=.2)[:128]
