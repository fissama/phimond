/* viền đá: raymarch SDF 256x64, lặp ngang. args: out mode seed size(kích đá) snowless */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct{float x,y,z;}V;static V v(float x,float y,float z){V r={x,y,z};return r;}
#define A(a,b) v((a).x+(b).x,(a).y+(b).y,(a).z+(b).z)
#define M(a,k) v((a).x*(k),(a).y*(k),(a).z*(k))
static float D(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V N(V a){return M(a,1/(sqrtf(D(a,a))+1e-9f));}
#define PER (256/30.f)
static float h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*1274126177u;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffffff)/16777215.f;}
static float ns(V p,int px){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float fx=p.x-X,fy=p.y-Y,fz=p.z-Z,r=0;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);fz*=fz*(3-2*fz);
 for(int i=0;i<8;i++){int a=i&1,b=i>>1&1,c=i>>2;r+=h3((((X+a)%px)+px)%px,Y+b,Z+c)*(a?fx:1-fx)*(b?fy:1-fy)*(c?fz:1-fz);}return r*2-1;}
typedef struct{V c,r;int n;V nn[22];float hh[22];int id;}Rk;static Rk R[120];static int nr,mode;
static float rnd(){return rand()/(float)RAND_MAX;}
static void rock(float x,float y,float z,float a,float b,float c,int id){if(nr>=120)return;Rk*k=&R[nr++];k->c=v(x,y,z);k->r=v(a,b,c);k->n=18;k->id=id;for(int i=0;i<18;i++){float t=(i+.5f)/18,ph=i*2.4f+rnd()*.8f,cy=1-2*t+(rnd()-.5f)*.15f;cy=fmaxf(-1,fminf(1,cy));float s=sqrtf(1-cy*cy);k->nn[i]=v(cosf(ph)*s,cy,sinf(ph)*s);k->hh[i]=.76f+.24f*rnd();}}
static float dr(Rk*k,V p){V q=v(p.x-k->c.x,p.y-k->c.y,p.z-k->c.z);q.x-=PER*roundf(q.x/PER);float mx=fmaxf(k->r.x,fmaxf(k->r.y,k->r.z)),l=sqrtf(D(q,q));if(l>mx*1.3f+.3f)return l-mx*1.3f;q=v(q.x/k->r.x,q.y/k->r.y,q.z/k->r.z);float d=-9;for(int i=0;i<k->n;i++){float e=D(q,k->nn[i])-k->hh[i];if(e>d)d=e;}return d*fminf(k->r.x,fminf(k->r.y,k->r.z));}
static float w(float x,int a,float ph){return sinf(x*6.28318f*a/PER+ph);}
static float map(V p,int*I){float d=9;*I=0;float s=17/PER;float n=.06f*ns(v(p.x*s,p.y*2,p.z*2),17)+.025f*ns(v(p.x*s*4,p.y*8,p.z*8),68);V pp=v(p.x+n,p.y+n,p.z-n);for(int i=0;i<nr;i++){float e=dr(&R[i],pp);if(e<d){d=e;*I=R[i].id;}}
 float back=-.75f-.16f*w(p.x,2,1)-.12f*w(p.x,5,2)-.35f*ns(v(p.x*s,.5f,3.5f),17),fr=.55f+.12f*w(p.x,1,0)+.08f*w(p.x,3,1);
 if(mode==0){float e=fmaxf(p.y+.05f*ns(v(p.x*s*2,0,p.z*4),34),fmaxf(p.z-fr-n*2,back-p.z))*.7f;if(e<d){d=e;*I=2;}}
 if(mode==2){float g=.16f*(1-powf(fabsf((p.z-(fr+back)*.5f)/((fr-back)*.5f)),2))-.02f+.06f*ns(v(p.x*s*2,1,p.z*3),34);float e=fmaxf(p.y-g,fmaxf(p.z-fr,back-p.z))*.6f;if(e<d){d=e;*I=2;}}
 return d;}
int main(int c,char**a){mode=atoi(a[2]);int sd=atoi(a[3]);float sz=atof(a[4]);srand(sd*977+5);float t=(mode?32:38)*M_PI/180,ct=cosf(t),st=sinf(t);
 if(mode==0){float x=0;while(x<PER-.2f){float q=sz*(.3f+.38f*rnd());if(PER-x-q*1.45f<.3f)q=(PER-x)/1.45f;float xc=x+q*.72f,z=.12f*w(xc,1,0)+.08f*w(xc,3,1);rock(xc,-.22f-.06f*rnd(),.42f+z,q,.24f,.34f,1);rock(xc+q*(rnd()-.5f),-.5f-.08f*rnd(),.44f+z,q*(.5f+.3f*rnd()),.22f,.26f,1);if(rnd()<.45f)rock(xc,.02f,-.1f-.5f*rnd(),q*.35f,.13f,.2f,3);x+=q*1.45f;}}
 else{int n=mode==1?46:20;for(int i=0;i<n;i++){float f=(i+rnd())/n,b=rnd();float q=sz*(mode==1?(b<.22f?.42f+.2f*rnd():.13f+.2f*rnd()):(b<.3f?.24f+.14f*rnd():.09f+.1f*rnd()));rock(f*PER*3-PER*(int)(f*3),q*.30f,(rnd()-.55f)*(q>.3f?.5f:1.35f),q*(1+.4f*rnd()),q*(.62f+.3f*rnd()),q*.85f,rnd()<.35f?3:1);}}
 FILE*f=fopen(a[1],"wb");V dir=v(0,-st,-ct),up=v(0,ct,-st),L=N(v(-.55f,.72f,.42f));
 for(int y=0;y<64;y++)for(int x=0;x<256;x++){float o[8]={0},sy=(57-y-.5f)/30.f-(mode==0?.98f:.52f);V ro=A(A(v((x+.5f)/30.f,0,0),M(up,sy)),M(dir,-7));float tt=0,d=1;int id=0,q;for(int i=0;i<220&&tt<13;i++){d=map(A(ro,M(dir,tt)),&id);if(d<.003f)break;tt+=d*.7f;}
  V p=A(ro,M(dir,tt));float lo=mode==0?-.72f+.07f*ns(v(p.x*17/PER,0,0),17):-.02f;if(d<.012f&&p.y>lo){float e=.02f;float k0=map(v(p.x+e,p.y-e,p.z-e),&q),k1=map(v(p.x-e,p.y-e,p.z+e),&q),k2=map(v(p.x-e,p.y+e,p.z-e),&q),k3=map(v(p.x+e,p.y+e,p.z+e),&q);V n=N(v(k0-k1-k2+k3,-k0-k1+k2+k3,-k0+k1-k2+k3));
   float ao=0;for(int i=1;i<=4;i++){float g=i*.09f;ao+=(g-map(A(p,M(n,g)),&q))/i;}ao=fmaxf(0,1-ao*1.6f);float sh=1,s=.05f;for(int i=0;i<40&&s<3;i++){float g=map(A(p,M(L,s)),&q);if(g<.003f){sh=0;break;}sh=fminf(sh,9*g/s);s+=fmaxf(g,.02f);}
   o[0]=id;o[1]=fmaxf(0,D(n,L));o[2]=sh;o[3]=ao;o[4]=n.y;o[5]=tt;o[6]=ns(v(p.x*68/PER,p.y*8,p.z*8),68);o[7]=ns(v(p.x*34/PER,p.y*3,p.z*4),34);}
  fwrite(o,4,8,f);}
 fclose(f);}
