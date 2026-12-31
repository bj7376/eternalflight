"""Instruments, room and tools for the sound of Eternal Flight.
   Orchestra: VSCO 2 Community Edition (CC0). Voices: LibriTTS-R through piper (CC BY 4.0). Everything else is made here."""
import numpy as np,soundfile as sf,glob,os,re,json
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000;VS='/tmp/snd/vsco/';rng=np.random.default_rng(5)
PC={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def m(name):
    a=re.match(r'([A-G]#?b?)(-?\d)',name);n=a[1];return 12*(int(a[2])+1)+(PC[n] if n in PC else PC[n[0]]-1)
def f0(x,sr,lo=28,hi=2200):
    x=x[:int(sr*1.2)];i=int(np.argmax(np.abs(x)>.25*np.abs(x).max()));x=x[i+int(.08*sr):i+int(.08*sr)+16384]
    if len(x)<4000: return 0
    x=x-x.mean();x=x*np.hanning(len(x));n=1<<17;S=np.abs(np.fft.rfft(x,n));f=np.fft.rfftfreq(n,1/sr);best=(0,0)
    for k in np.arange(np.log2(lo),np.log2(hi),1/48):
        c=2**k;e=sum(S[max(1,int(h*c*n/sr)-8):int(h*c*n/sr)+9].max()/h**.35 for h in range(1,9) if h*c<sr/2)-.5*sum(S[max(1,int((h-.5)*c*n/sr)-8):int((h-.5)*c*n/sr)+9].max() for h in range(1,5))
        if e>best[0]: best=(e,c)
    return best[1]
_c={}
def load(p):
    if p not in _c:
        x,sr=sf.read(p,always_2d=True);x=x.astype(np.float32)
        if sr!=SR: x=resample_poly(x,SR,sr,axis=0).astype(np.float32)
        if x.shape[1]==1: x=np.repeat(x,2,1)
        _c[p]=x[:,:2]
    return _c[p]
class Inst:
    def __init__(s,pat,vel=None,shift=12,trim=True):
        s.S={}
        for p in sorted(glob.glob(VS+pat)):
            b=os.path.basename(p)
            if vel and not re.search(vel,b): continue
            a=re.search(r'_([A-G]#?)(\d)(?:_|\.)',b)
            if a: s.S.setdefault(12*(int(a[2])+1)+PC[a[1]]+shift,[]).append(p)
        s.trim=trim;s.n=0
        if not s.S: raise Exception('none '+pat)
    def __call__(s,note,dur,vel=1,att=.004,rel=.12,early=0):
        note=m(note) if isinstance(note,str) else note;k=min(s.S,key=lambda q:(abs(q-note),q));L=s.S[k];s.n+=1;x=load(L[s.n%len(L)])
        e=np.abs(x).max(1);i=max(0,int(np.argmax(e>.06*e.max()))-int(.004*SR)) if s.trim else 0;x=x[i:]
        r=2**((note-k)/12);n=int((dur+rel)*SR);t=np.arange(n)*r;t=t[t<len(x)-2];j=t.astype(int);f=(t-j)[:,None].astype(np.float32);y=x[j]*(1-f)+x[j+1]*f
        g=np.minimum(1,np.arange(len(y))/max(1,att*SR));o=int(dur*SR);tail=len(y)-o
        if tail>0: g[o:]*=np.cos(np.linspace(0,np.pi/2,tail))**1.5
        w=int(.01*SR);g[-w:]*=np.linspace(1,0,w)
        return y*g[:,None].astype(np.float32)*vel/(np.abs(x[:SR*2]).max()+1e-6)
class Mix:
    def __init__(s,sec): s.L=int(sec*SR);s.b={}
    def bus(s,n):
        if n not in s.b: s.b[n]=np.zeros((s.L,2),np.float32)
        return s.b[n]
    def add(s,n,y,t,g=1,pan=0):
        y=np.asarray(y,np.float32);y=np.stack([y,y],1) if y.ndim==1 else y;i=int(t*SR)
        if i<0: y=y[-i:];i=0
        k=min(len(y),s.L-i)
        if k>0:
            a=(pan+1)*np.pi/4;s.bus(n)[i:i+k]+=y[:k]*np.array([np.cos(a),np.sin(a)],np.float32)*1.414*g
def bp(x,lo,hi,o=2):
    ny=SR/2
    sos=butter(o,[lo/ny,hi/ny],'band',output='sos') if lo and hi else butter(o,hi/ny,'low',output='sos') if hi else butter(o,lo/ny,'high',output='sos')
    return sosfilt(sos,x,axis=0).astype(np.float32)
def noise(sec,ch=2): return rng.standard_normal((int(sec*SR),ch)).astype(np.float32)
def pink(sec):
    n=int(sec*SR);out=[]
    for _ in range(2):
        S=np.fft.rfft(rng.standard_normal(n));f=np.maximum(np.fft.rfftfreq(n,1/SR),20);out.append(np.fft.irfft(S/np.sqrt(f),n))
    y=np.stack(out,1);return (y/np.abs(y).max()).astype(np.float32)
def curve(sec,P):
    t=np.arange(int(sec*SR))/SR;return np.interp(t,[p[0] for p in P],[p[1] for p in P]).astype(np.float32)[:,None]
def ir(sec=2.2,lo=180,hi=6500,pre=.018,seed=1):
    r=np.random.default_rng(seed);n=int(sec*SR);t=np.arange(n)/SR;y=r.standard_normal((n,2))*np.exp(-t*6.9/sec)[:,None];hf=bp(y,lo,hi,1);lf=bp(y,lo,1800,1)*np.exp(-t*1.2)[:,None];y=hf*np.exp(-t*3/sec)[:,None]+lf
    y[:int(.004*SR)]*=np.linspace(0,1,int(.004*SR))[:,None];y=np.concatenate([np.zeros((int(pre*SR),2)),y]);return (y/np.sqrt((y**2).sum(0))).astype(np.float32)
def rev(x,h,g): return np.stack([fftconvolve(x[:,c],h[:,c])[:len(x)] for c in range(2)],1).astype(np.float32)*g
def flap(k=1,d=.34):
    """one wing beat: air pushed down, then the long feathers"""
    n=int(d*SR);t=np.arange(n)/SR;e=np.sin(np.clip(t/d,0,1)*np.pi)**1.6;a=bp(noise(d),40,260,2)*3.2*(e**1.2)[:,None];b=bp(noise(d),500,2600,1)*.55*(np.sin(np.clip((t-.05)/(d-.05),0,1)*np.pi)**3)[:,None]
    fl=1+.7*np.sin(2*np.pi*46*t+np.cumsum(rng.standard_normal(n))*.02);s=np.sin(2*np.pi*(64*t-60*t*t))*np.exp(-((t-.09)/.07)**2)*.55
    return (a+b*fl[:,None]+s[:,None]).astype(np.float32)*k
def boom(d=1.8,f=52):
    n=int(d*SR);t=np.arange(n)/SR;p=2*np.pi*np.cumsum(f*(1+1.6*np.exp(-t*26)))/SR;return (np.tanh(np.sin(p)*2.2)*np.exp(-t*2.8)*.8).astype(np.float32)
def heart(k=1):
    def th(f,d,g):
        t=np.arange(int(.32*SR))/SR;return np.sin(2*np.pi*np.cumsum(f*(1+.7*np.exp(-t*40)))/SR)*np.exp(-t*d)*np.minimum(1,t/.004)*g
    y=np.zeros(int(.75*SR));a=th(50,17,1);b=th(62,24,.62);y[:len(a)]+=a;i=int(.27*SR);y[i:i+len(b)]+=b;return y.astype(np.float32)*k
def master(x,ceil=.89,drive=1.0):
    x=bp(x,28,None,2)*drive;w=int(.004*SR);p=np.abs(x).max(1);from scipy.ndimage import maximum_filter1d,uniform_filter1d
    e=uniform_filter1d(maximum_filter1d(p,int(.012*SR)),int(.010*SR));g=np.minimum(1,ceil/np.maximum(e,1e-6));
    r=np.empty_like(g);c=1.;rel=np.exp(-1/(.14*SR))
    for i in range(len(g)):
        c=min(g[i],1-(1-c)*rel);r[i]=c
    return np.clip(x*r[:,None],-ceil,ceil)
