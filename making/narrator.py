"""The announcer, and three people in the square. Kokoro-82M (Apache 2.0). narrator.py [voice]
   Every line is spoken once or twice, faster or slower, until it fits its place."""
import sys,os,numpy as np,soundfile as sf,pyworld as pw
from kokoro_onnx import Kokoro
K=Kokoro('/tmp/snd/kokoro/k.onnx','/tmp/snd/kokoro/v.bin');OUT='/tmp/snd/nar/';os.makedirs(OUT,exist_ok=True);VOICE=sys.argv[1] if len(sys.argv)>1 else 'am_fenrir'
# name, words, longest it may be (s), slowest pace, how much livelier the melody of the voice is made
LINES=[('1','This is you.',1.2,.90,1.0),('2','This... could be you.',1.7,.90,1.0),
 ('a','How? It\'s easy!',1.12,1.05,1.2),('b','Vultures are hungry!',1.7,.98,1.2),('c','You could give up your car!',1.16,1.05,1.2),('d','Or your steak!',.95,.98,1.2),('e','Or your nice, big house!',1.16,1.05,1.2),('f','But who wants to do that?',1.55,.98,1.25),('g','Just give us, one grain, of you!',2.05,.94,1.15),('h','We grow it into two hundred and fourteen dinners!',2.3,1.08,1.2),('i','The bird eats!',.95,1.0,1.2),('j','You fly!',.95,.95,1.25),('k','And you\'re home by dinner time!',1.75,1.02,1.2),('l','Everybody wins!',1.3,.95,1.25),
 ('3','You can see your house from here.',1.75,.98,1.0),('4','Everyone, will still know, it\'s you.',2.1,.92,1.0),('5','Feed a vulture your flesh.',1.75,.90,1.0),('6','Become one.',1.0,.86,1.0),('7','You don\'t even have to die.',1.6,.90,1.0)]
def trim(x,sr):
    e=np.abs(x);on=np.where(e>.018*e.max())[0];return x[max(0,on[0]-int(.02*sr)):on[-1]+int(.05*sr)]
def lively(x,sr,k):
    if k==1: return x
    y=x.astype(np.float64);f,t=pw.harvest(y,sr,f0_floor=65,f0_ceil=420);sp=pw.cheaptrick(y,f,t,sr);ap=pw.d4c(y,f,t,sr);v=f>0;m=np.exp(np.log(f[v]).mean());g=f.copy();g[v]=np.clip(m*1.05*(f[v]/m)**k,62,460);return pw.synthesize(g,sp,ap,sr).astype(np.float32)
for n,t,L,s,k in LINES:
    for _ in range(6):
        x,sr=K.create(t,voice=VOICE,speed=s,lang='en-gb' if VOICE[0]=='b' else 'en-us');x=trim(np.asarray(x,np.float32),sr)
        if len(x)/sr<=L: break
        s*=max(1.03,len(x)/sr/L*1.005)
    x=lively(x,sr,k);sf.write(f'{OUT}{n}.wav',x/np.abs(x).max()*.9,sr);print(n,round(len(x)/sr,2),'at',round(s,2),flush=True)
os.makedirs('/tmp/snd/say3',exist_ok=True)
for k,t,v in(('you',"It's you!",'af_sarah'),('great','You look great!','am_puck'),('bit',"You haven't changed a bit!",'af_aoede')):
    x,sr=K.create(t,voice=v,speed=1.0,lang='en-us');x=np.asarray(x,np.float32);sf.write(f'/tmp/snd/say3/{k}.wav',x/np.abs(x).max(),sr)
