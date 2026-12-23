"""Sàn + mặt bờ cho Sa Mạc và Bãi biển (dựng map 2026-12-23). Màu lấy theo kit Sa Mạc (cát đất nung) và cát Bãi biển."""
from mat import *
G={}
sand=['b48f62','c8a575','d6b688','e2c69a','ecd5ae','f4e3c4'];pack=['a07c58','b58f68','c6a27a','d4b38c','e0c39e'];stone=['7d5a3c','a07a52','bf9a6c','d6b688','e8cfa4','f2e0be'];brick=['a07458','b58b6c','c79f7e','d8b494'];rust=['8a6248','a57a5a','bd946f','cfab84','dfc19c','ecd6b6']
wood=['6e6152','8b7c69','a69680','bdae96','cfc2ab','ded3bf'];wet=['5b4a3a','75604a','8d765a','a48c6c']
G['desert-sand-soft']=lambda:F(601).strata(1,3,16,9,.55,t=.56).pebbles(12,(1.2,2.2),m=2,t=.55,H=.8).out({1:sand,2:(rust[2:],.4)},con=.62)
G['desert-sand-packed']=lambda:F(602).ground(1,1.1,.12,7,ay=2,t=.55).cracks(5,(10,24),dep=.9,t=.32,ay=.6).pebbles(46,(1.2,2.6),m=2,t=.55,H=.9).out({1:pack,2:(rust[1:],.5)},con=.8)
G['desert-flagstone']=lambda:F(603).ground(0,1.2,.12,t=.42).stones(6,8,.55,2.2,1.2,m=1,gap=1.5,bev=2.4,H=2.4,tilt=.05,tj=.09,rough=.5,alt=2,altp=.06,keep=.9).cracks(6,(8,20),dep=1.1,t=.3,on=[1]).patch(0,8,.5,t=.6,H=.7,low=True).out({0:sand,1:stone,2:(brick[1:]+['d59a72'],.6)})
G['beach-boardwalk']=lambda:F(604).ground(0,.2,.05,t=.1).bricks(8,1,.3,.5,m=1,gap=1.1,bev=1.6,H=2.2,tilt=.02,tj=.10,rough=.3).grain().out({0:(['2b1d14','3a281b','4a3220'],.3),1:wood})
def face(im,top): return im
G['desert-cliff-face']=lambda:F(605).strata(1,5,12,9,1.7,t=.5).out({1:rust},k=.2)[:256]
G['desert-bank-face']=lambda:F(606).strata(1,4,10,9,1.5,t=.5).pebbles(30,(2,5),m=2,t=.55).out({1:pack,2:(stone,.6)},k=.2)[:128]
G['beach-bank-face']=lambda:F(607).strata(1,4,10,9,1.3,t=.55).pebbles(34,(2,5),m=2,t=.5).out({1:['8d7450','a88d63','c0a679','d3bc90','e2cfa8'],2:(['4d5866','6a7685','8b97a4','aab4bd'],.6)},k=.2)[:128]
