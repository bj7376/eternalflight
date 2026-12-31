"""People in the square. Many short shouts from many readers; the liveliest are kept."""
import sys;sys.path.insert(0,'/home/claude/eternalflight/making')
from kit import *
from piper import PiperVoice,SynthesisConfig
D=glob.glob('/tmp/snd/voice/*/')[0];M=glob.glob(D+'*.onnx')[0];V=PiperVoice.load(M,M+'.json')
class A: pass
class T:
    @staticmethod
    def generate(text,sid=0,speed=1):
        c=list(V.synthesize(text,SynthesisConfig(speaker_id=sid,length_scale=1/speed,noise_scale=.95,noise_w_scale=1.0)));a=A();a.samples=np.concatenate([q.audio_float_array for q in c]);a.sample_rate=c[0].sample_rate;return a
def track(x,sr):
    h=int(.01*sr);w=int(.04*sr);F=[]
    for i in range(0,len(x)-w,h):
        s=x[i:i+w];s=s-s.mean()
        if np.sqrt((s**2).mean())<.03: continue
        a=np.correlate(s,s,'full')[w-1:];lo,hi=int(sr/520),int(sr/75);k=lo+int(np.argmax(a[lo:hi]))
        if a[k]>.45*a[0]: F.append(sr/k)
    return np.array(F) if F else np.zeros(1)
os.makedirs('/tmp/snd/say2',exist_ok=True)
LINES={'you':"It's you!",'great':"You look great!",'bit':"You haven't changed a bit!",'hey':"Hey!",'here':"Over here!",'wow':"Wow!",'hello':"Hello!",'look':"Look up!",'name':"I knew it was you!"}
want=sys.argv[1:] or list(LINES)
for k in want:
    R=[]
    for sid in range(3,900,23 if k in('you','great','bit') else 47):
        a=T.generate(LINES[k],sid=sid,speed=1.05);x=np.array(a.samples,np.float32);sr=a.sample_rate;x/=np.abs(x).max()+1e-6;f=track(x,sr);f=f[f>0]
        if len(f)<8: continue
        rg=12*np.log2(np.percentile(f,92)/np.percentile(f,10))
        if rg>19: continue
        R.append((min(rg,15)+np.median(f)/(24 if len(R)%3 else 12),sid,np.median(f),rg,x,sr))
    R.sort(key=lambda r:-r[0]);print(k,[(r[1],int(r[2]),round(r[3],1),round(len(r[4])/r[5],2)) for r in R[:8]],flush=True)
    for i,r in enumerate(R[:8]): sf.write(f'/tmp/snd/say2/{k}_{i}_{"m" if r[2]<165 else "f"}.wav',r[4],r[5])
