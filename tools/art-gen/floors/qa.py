import numpy as np,glob,os,json,itertools,sys
from PIL import Image
D=sys.argv[1];Q={}
for p in sorted(glob.glob(D+'/*.png')):
    a=np.array(Image.open(p).convert('RGBA')).astype(int);n=os.path.basename(p)[:-4];f=a[...,:3];al=a[...,3]
    c=len(np.unique(a[al>0][:,:3],axis=0));q={'size':[a.shape[1],a.shape[0]],'colors':c,'alpha':sorted(map(int,np.unique(al)))}
    st=2 # lưới pixel 2 px: so cột mép với chênh lệch kề bên trong
    ix=np.abs(f[:,st::st]-f[:,:-st:st]).mean();q['wrap_x']=round(float(np.abs(f[:,0]-f[:,-1]).mean()/ix),3)
    q['seam_mae']=round(float(np.abs(a[:,0]-a[:,-1]).mean()),3)
    if a.shape[0]==512: q['wrap_y']=round(float(np.abs(f[0]-f[-1]).mean()/np.abs(f[st::st]-f[:-st:st]).mean()),3)
    else:
        y=np.where((al>0).any(1))[0];q['margin_top_bottom']=[int(y[0]),int(a.shape[0]-1-y[-1])]
    Q[n]=q
def xc(a,b):
    a=a-a.mean();b=b-b.mean();c=np.fft.ifft2(np.fft.fft2(a)*np.conj(np.fft.fft2(b))).real;return c.max()/np.sqrt((a**2).sum()*(b**2).sum())
L={n:np.array(Image.open(f'{D}/{n}.png').convert('L')).astype(float) for n in Q if '-floor' in n}
w=(0,)
for a,b in itertools.combinations(L,2):
    if a.split('-')[0]==b.split('-')[0]: w=max(w,(round(float(xc(L[a],L[b])),3),a,b))
json.dump(Q,open(D+'/qa_all.json','w'),indent=1)
print(len(Q),'asset; màu',min(q['colors'] for q in Q.values()),max(q['colors'] for q in Q.values()),'| wrap_x max',max((q['wrap_x'],n) for n,q in Q.items()),'| wrap_y max',max((q.get('wrap_y',0),n) for n,q in Q.items()),'| xc max',w,'| lề nhỏ nhất',min(min(q['margin_top_bottom']) for q in Q.values() if 'margin_top_bottom' in q) if any('margin_top_bottom' in q for q in Q.values()) else '-')
print([ (n,q['wrap_x'],q.get('wrap_y')) for n,q in Q.items() if '-floor' in n and max(q['wrap_x'],q['wrap_y'])>1.25])

E=[(q['seam_mae'],round(float(q['wrap_x']),2),n) for n,q in Q.items() if '-edge' in n];print(sorted(E)[-8:])
