"""The printed middle, 21.6 s: a small dance band, an announcer, and an old radio they both come out of.
   200 beats a minute, swung: a beat is .3 s, eight of them to one bar of the big music."""
import sys;sys.path.insert(0,'/home/claude/eternalflight/making')
from kit import *
END=23.0;M=Mix(END);b=.3
pno=Inst('Keys/Upright Piano/none*') if 0 else None
class Piano:
    def __init__(s): s.L={d:sorted(glob.glob(VS+f'Keys/Upright Piano/Player_dyn{d}_rr1_*.wav')) for d in(2,3)}
    def __call__(s,note,dur,vel=1,dyn=3):
        q=m(note) if isinstance(note,str) else note;L=s.L[dyn];K={21+int(re.search(r'_(\d+)\.wav',p)[1])*2:p for p in L};k=min(K,key=lambda a:abs(a-q));x=load(K[k]);e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.05*e.max()))-100):];r=2**((q-k)/12);n=int((dur+.12)*SR);t=np.arange(n)*r;t=t[t<len(x)-2];j=t.astype(int);f=(t-j)[:,None];y=x[j]*(1-f)+x[j+1]*f;g=np.ones(len(y));o=min(len(y)-1,int(dur*SR));g[o:]=np.linspace(1,0,len(y)-o);return (y*g[:,None]/np.abs(x[:SR]).max()*vel).astype(np.float32)
P=Piano();x=load(P.L[3][12]);print('piano check, 69 expected:',round(69+12*np.log2(f0(x[:,0],SR)/440),1))
pz=Inst('Strings/Solo Contrabass/Pizz/*','_v3');cs=Inst('Woodwinds/Clarinet/stac/*','_v2');cl=Inst('Woodwinds/Clarinet/susLong/*');mt=Inst('Brass/Trumpet/harmonM-sus/*','_v3');ts=Inst('Brass/Trumpet/stac/*','_v3');gl=Inst('Percussion/Glock/*');bn=Inst('Woodwinds/Bassoon/stac/*');fall=Inst('Brass/OldTrombone/Fall/*')
def one(p,sec=None,rate=1.):
    x=load(sorted(glob.glob(VS+p))[0]);e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.05*e.max()))-100):];x=x/np.abs(x).max()
    if rate!=1: i=np.arange(0,len(x)-2,rate);j=i.astype(int);x=x[j]
    if sec: x=x[:int(sec*SR)].copy();w=min(len(x),int(.08*SR));x[-w:]*=np.linspace(1,0,w)[:,None]
    return x
SN=[one(f'VSCO 1 Percussion/drums/snare/OldSnare/snare_{n}.wav',.35) for n in('mf','mf2','p','p2')];RIM=one('VSCO 1 Percussion/drums/snare/OldSnare/snare_rim.wav',.3);BD=one('VSCO 1 Percussion/drums/bass/bdrum_muted_mf_1.wav',.5);TRI=one('Percussion/Triangle3-Hit_v2_rr1*',1.6);ROLL=one('Percussion/Triangle6-Roll*',1.3);FLEX=one('VSCO 1 Percussion/varMetal/various/flexatone1.wav',1.0);RAT=one('Percussion/Ratchet1-Fast*',1.7);CHI=one('VSCO 1 Percussion/varMetal/various/windchimes_fastAsc1.wav',1.8);COW=one('VSCO 1 Percussion/varMetal/various/cowbell_mf_1.wav',.4);CY=one('VSCO 1 Percussion/varMetal/Cymbals/clash/*.wav',2.0)
A=M.add
# chords: two beats of bass and off-beat piano, bar by bar (1.2 s)
def oom(t,ch,bass,fifth,k=1):
    A('band',pz(bass,.26,1,.002,.06),t,.62*k,-.1);A('band',pz(fifth,.26,1,.002,.06),t+2*b,.56*k,-.1);A('band',BD,t,.22*k);A('band',BD,t+2*b,.18*k)
    for q in(1,3):
        for n in ch.split(): A('band',P(n,.16),t+q*b,.17*k,.15)
        A('band',SN[q%4],t+q*b,.17*k,.2)
    A('band',SN[2],t+1*b+.2,.07*k,.2);A('band',SN[3],t+3*b+.2,.07*k,.2)
def lick(t,ns,inst=cs,g=.30,pan=-.2,also=None):
    for q,d,n in ns:
        A('lead',inst(n,d*b*.92,1,.004,.05),t+q*b,g,pan)
        if also: A('lead',also(m(n)-12 if also is mt else n,d*b*.92,1,.008,.05),t+q*b,g*.7,-pan)
S=2/3
# 0.0 the needle comes down. A stab and a run up
for n in('D2','A2'): A('band',pz(n,.3,1,.002,.1),.0,.6)
for n in('F#4','A4','C5','D5'): A('band',P(n,.22),0,.22);A('lead',ts(n,.20,1,.002,.06),0,.13,.2)
A('band',SN[0],0,.3)
lick(.6,[(0,.6,'A4'),(S,.33,'B4'),(1,.6,'C5'),(1+S,.33,'C#5')],cs,.28)
# 1.2 hungry: a sad horn, a sad belly
for i,(n,d) in enumerate((('A#4',.75),('A4',.75),('G#4',.75),('G4',1.9))):
    y=mt(n,d*b*2*.9,1,.03,.12);k=1-.45*np.sin(np.linspace(0,np.pi,len(y)))**2;A('lead',y*k[:,None],1.2+i*.45+.02,.34,.1)
for i,n in enumerate(('D3','C#3','C3','B2')): A('lead',bn(n,.20,1,.004,.06),1.2+i*.45,.40,-.2)
A('fx',fall('A2',1.0,1,.01,.15),2.92,.34,.2);A('band',COW,3.42,.10)
# 3.6 the car, the steak, the house: each a step up, each with a pop
for i,(t,ch,bs,ff,r) in enumerate(((3.6,'D4 F#4 A4 B4','D2','A2','D5'),(4.8,'D#4 G4 A#4 C5','D#2','A#2','D#5'),(6.0,'E4 G#4 B4 C#5','E2','B2','E5'))):
    oom(t,ch,bs,ff,1.05);q=m(r);lick(t,[(0,.5,q),(S,.3,q+2),(1,.5,q+4),(2,.5,q+7),(2+S,.3,q+4),(3,.8,q+9)],cs,.30,-.25)
    n=int(.09*SR);w=np.arange(n)/SR;A('fx',np.sin(2*np.pi*np.cumsum(420+5200*w)/SR)*np.exp(-w*38),t+.04,.40)
# 7.2 but who wants to do that? The band stops to shrug
A('band',pz('A1',.4,1,.002,.1),7.2,.6)
for n in('C#4','G4','A4'): A('band',P(n,.2),7.2,.22)
lick(7.8,[(0,.4,'E5'),(S,.3,'F5')],cs,.22);A('band',RIM,8.4,.20);A('band',RIM,8.6,.16)
lick(8.85,[(0,.4,'A4'),(.5,.4,'B4'),(1,.4,'C#5'),(1.5,.4,'D5'),(2,.4,'E5')],cs,.28,-.2);A('fx',FLEX,8.75,.13)
# 9.6 the tune, with everybody
CH=[('D4 F#4 A4 B4','D2','A2'),('D4 F#4 A4 B4','D2','A2'),('D4 G4 B4','G1','D2'),('C#4 E4 G4 A4','A1','E2'),('D4 F#4 A4 B4','D2','A2'),('D4 F#4 A4 C5','D2','A2'),('D4 G4 B4','G1','D2'),('D4 F4 G#4 B4','G#1','D2'),('D4 F#4 A4 B4','A1','D2'),('C#4 E4 G4 A4','A1','E2')]
for i,(c,x1,x2) in enumerate(CH): oom(9.6+i*1.2,c,x1,x2)
TU=[(9.6,[(0,.6,'D5'),(S,.3,'E5'),(1,1,'F#5'),(2,.6,'A5'),(2+S,.3,'F#5'),(3,1,'E5')]),(10.8,[(0,1,'F#5'),(1,.6,'D5'),(1+S,.3,'B4'),(2,1.8,'A4')]),(12.,[(0,.6,'B4'),(S,.3,'C5'),(1,1,'D5'),(2,.6,'G5'),(2+S,.3,'E5'),(3,1,'D5')]),(13.2,[(0,1,'C#5'),(1,.6,'E5'),(1+S,.3,'G5'),(2,1.8,'A5')]),
    (14.4,[(0,.6,'F#5'),(S,.3,'E5'),(1,1,'D5'),(2,1.6,'A4')]),(15.6,[(0,.4,'D5'),(.5,.4,'E5'),(1,.4,'F#5'),(1.5,.4,'G5'),(2,.4,'A5'),(2.5,.4,'B5'),(3,.9,'D6')]),(16.8,[(0,.6,'B5'),(S,.3,'A5'),(1,1,'G5'),(2,.6,'D5'),(2+S,.3,'E5'),(3,1,'G5')]),(18.,[(0,1,'F5'),(1,1,'G#5'),(2,1.6,'B5')]),
    (19.2,[(0,.6,'A5'),(S,.3,'A5'),(1,1,'F#5'),(2,.6,'A5'),(2+S,.3,'A5'),(3,1,'F#5')]),(20.4,[(0,.4,'E5'),(.5,.4,'F#5'),(1,.4,'G5'),(1.5,.4,'G#5'),(2,.4,'A5'),(2.5,.4,'B5'),(3,.9,'C#6')])]
for t,ns in TU: lick(t,ns,cs,.30,-.25,ts if t>=19 else mt)
for t in(9.6,14.4,19.2): A('band',CY,t,.10)
for t0 in(19.2,20.4):
    for q in(1,3):
        for n in('A3','D4','F#4'): A('lead',ts(m(n) if t0<20 else m(n)-2,.18,1,.002,.05),t0+q*b,.09,.3)
# what things sound like
A('fx',TRI,10.55,.20,.1);[A('lead',gl(n,1.2),10.5+i*.075,.10,.3) for i,n in enumerate(('D6','F#6','A6','D7'))]
A('fx',RAT,12.05,.20);A('fx',TRI,13.78,.30,.1);A('lead',gl('A6',1.2),13.78,.12)
for i in range(4): n=int(.07*SR);A('fx',bp(noise(.07),500,3400,1)*(np.hanning(n)**.7)[:,None],14.52+i*.15,.26,(-.1,.1)[i%2])
for i in range(2): A('fx',flap(1,.30),15.62+i*.36,.62)
A('fx',CHI,15.5,.10);A('fx',ROLL,17.0,.22,.2);A('fx',RAT[:int(.5*SR)],20.9,.0)
# ---------------------------------------------------------------- the announcer
nar=np.zeros((M.L,1),np.float32);step=np.ones((M.L,1),np.float32);T_=np.arange(M.L)/SR
for n,t in(('a',.20),('b',1.45),('c',3.62),('d',4.88),('e',5.98),('f',7.55),('g',9.72),('h',12.02),('i',14.46),('j',15.66),('k',16.95),('l',19.32)):
    x=load(f'/tmp/snd/nar/{n}.wav')[:,0];x=bp(x,120,None,2);e=np.sqrt(np.convolve(x**2,np.ones(int(.04*SR))/int(.04*SR),'same'));x=x/np.clip(e/np.percentile(e[e>e.max()*.1],60),.25,4)**.55;act=np.sqrt((x[e>e.max()*.12]**2).mean());x=x/act*.20;d=len(x)/SR;i=int(t*SR);nar[i:i+len(x),0]+=x;step*=1-.50*np.clip(np.minimum((T_-t+.06)/.06,(t+d+.12-T_)/.12),0,1).astype(np.float32)[:,None];print('says',n,t,round(t+d,2))
room=ir(.55,260,5200,.006,9);y=0
for k,g,w in(('band',.95,.16),('lead',.95,.20),('fx',.9,.10)): x=M.b[k];y=y+(x+rev(x,room,w))*g*step
mono=y.mean(1,keepdims=True)+nar*1.0
# the radio: narrow, a little too loud for its own speaker, and dusty
r=bp(mono,210,4600,2);r=np.tanh(r*2.1)/1.55;r=r+bp(r,900,2600,1)*.35
hiss=bp(noise(END,1),1200,5200,1)*.006+(np.sin(2*np.pi*100*T_)*.004)[:,None].astype(np.float32);dust=np.zeros((M.L,1),np.float32)
for i in range(int(END*9)):
    j=int(rng.uniform(0,M.L-400));n=int(rng.uniform(20,140));dust[j:j+n,0]+=rng.standard_normal(n)*np.exp(-np.arange(n)/(n/4))*rng.uniform(.02,.12)
r=r+hiss+bp(dust,500,6000,1)
# the needle scratches in
n=int(.30*SR);t=np.arange(n)/SR;sc=bp(noise(.30,1),700,4200,1)*(np.sin(np.pi*np.clip(t/.13,0,1))**2+.8*np.sin(np.pi*np.clip((t-.14)/.15,0,1))**2)[:,None];r[:n]+=sc*.35
out=np.repeat(r,2,1)*curve(END,[(0,1),(21.45,1),(21.6,.0),(END,0)])[:M.L]
sf.write('/tmp/snd/w/print.wav',np.clip(out,-1,1),SR,subtype='PCM_16')
rat=lambda a,c:20*np.log10(np.sqrt((a**2).mean())/np.sqrt((c**2).mean()));print('announcer over the band %.1f dB'%rat(bp(nar,400,4000)[int(9.7*SR):int(11*SR)],bp((y.mean(1,keepdims=True)),400,4000)[int(9.7*SR):int(11*SR)]))
