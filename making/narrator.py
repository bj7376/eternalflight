"""The announcer, and three people in the square. Kokoro-82M (Apache 2.0). narrator.py [voice]
   He is never hurried: every line is spoken at its own pace, | is a breath, and the pictures wait for him."""
import sys,os,json,re,numpy as np,soundfile as sf,pyworld as pw
from kokoro_onnx import Kokoro
K=Kokoro('/tmp/snd/kokoro/k.onnx','/tmp/snd/kokoro/v.bin');OUT='/tmp/snd/nar/';os.makedirs(OUT,exist_ok=True);VOICE=sys.argv[1] if len(sys.argv)>1 else 'am_fenrir'
# name, words, pace, how much livelier the melody of the voice is made, length of a breath (s)
LINES=[('1','This is you.',.88,1,0),('2','This could be you.',.88,1,0),
 ('a','Wait!|Why would you do that?',.94,1.15,.34),
 ('b','Because life is hard for a vulture.',.92,1.12,0),
 ('c','There is poison in the meat.',.92,1.12,0),
 ('d','There are wires in the sky.',.92,1.12,0),
 ('e','And nobody leaves a dead cow lying around any more.',.95,1.12,0),
 ('f','You could help.|The hard way.',.90,1.15,.50),
 ('g','You could throw out all the poison.',.95,1.12,0),
 ('h','You could bury every wire.',.95,1.12,0),
 ('i','Or you could keep a dead cow on your lawn.',.95,1.15,0),
 ('j','But that sounds like a lot of work!',.95,1.18,0),
 ('k','So here is the easy way.',.92,1.12,0),
 ('l','Just give us one grain... of you.',.93,1.12,0),
 ('m','We grow it into two hundred and fourteen dinners.',.95,1.12,0),
 ('n','The bird eats.',.92,1.15,0),('o','You fly!',.90,1.2,0),
 ('p','And you are home by dinner time.',.92,1.12,0),
 ('q','Everybody wins!',.92,1.2,0),
 ('r','And here is the best part.',.86,1,0),('s','One day,|you will be gone.',.86,1,.30),('t','But not all of you.',.80,1,0),
 ('3','You can see your house from here.',.92,1,0),('4','Everyone will still know it\'s you.',.90,1,0),('5','Feed a vulture your flesh.',.92,1,0),('6','Become one.',.86,1,0),('7','You don\'t even have to die.',.88,1,0)]
def trim(x,sr):
    e=np.abs(x);on=np.where(e>.018*e.max())[0];return x[max(0,on[0]-int(.03*sr)):on[-1]+int(.08*sr)]
def lively(x,sr,k):
    if k==1: return x
    y=x.astype(np.float64);f,t=pw.harvest(y,sr,f0_floor=65,f0_ceil=420);sp=pw.cheaptrick(y,f,t,sr);ap=pw.d4c(y,f,t,sr);v=f>0;m=np.exp(np.log(f[v]).mean());g=f.copy();g[v]=np.clip(m*1.03*(f[v]/m)**k,62,440);return pw.synthesize(g,sp,ap,sr).astype(np.float32)
D={}
for n,t,s,k,br in LINES:
    P=[]
    for c in t.split('|'):
        x,sr=K.create(c,voice=VOICE,speed=s,lang='en-gb' if VOICE[0]=='b' else 'en-us');x=lively(trim(np.asarray(x,np.float32),sr),sr,k);P+=[x/np.abs(x).max()*.9,np.zeros(int(br*sr),np.float32)]
    x=np.concatenate(P[:-1]);sf.write(f'{OUT}{n}.wav',x,sr);D[n]=round(len(x)/sr,2)
json.dump(D,open(OUT+'len.json','w'));print(D)
os.makedirs('/tmp/snd/say3',exist_ok=True)
for k,t,v in(('you',"It's you!",'af_sarah'),('great','You look great!','am_puck'),('bit',"You haven't changed a bit!",'af_aoede')):
    x,sr=K.create(t,voice=v,speed=1.0,lang='en-us');x=np.asarray(x,np.float32);sf.write(f'/tmp/snd/say3/{k}.wav',x/np.abs(x).max(),sr)
