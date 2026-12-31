"""The middle of the advert, 52.8 s: the tape is stopped and wound back, a small dance band and its announcer explain, the band goes home, the tape is wound on.
   200 beats a minute, swung: a beat is .3 s. Times are counted from the moment the tape stops. score.py puts it into the film."""
import sys,json;sys.path.insert(0,'/home/claude/eternalflight/making')
from kit import *
END=54.0;LONG=52.8;M=Mix(END);b=.3;A=M.add;T_=np.arange(M.L)/SR;LEN=json.load(open('/tmp/snd/nar/len.json'))
class Piano:
    def __init__(s): s.L={d:sorted(glob.glob(VS+f'Keys/Upright Piano/Player_dyn{d}_rr1_*.wav')) for d in(2,3)}
    def __call__(s,note,dur,vel=1,dyn=3):
        q=m(note) if isinstance(note,str) else note;K={21+int(re.search(r'_(\d+)\.wav',p)[1])*2:p for p in s.L[dyn]};k=min(K,key=lambda a:abs(a-q));x=load(K[k]);e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.05*e.max()))-100):];r=2**((q-k)/12);n=int((dur+.12)*SR);t=np.arange(n)*r;t=t[t<len(x)-2];j=t.astype(int);f=(t-j)[:,None];y=x[j]*(1-f)+x[j+1]*f;g=np.ones(len(y));o=min(len(y)-1,int(dur*SR));g[o:]=np.linspace(1,0,len(y)-o);return (y*g[:,None]/np.abs(x[:SR]).max()*vel).astype(np.float32)
P=Piano();pz=Inst('Strings/Solo Contrabass/Pizz/*','_v3');cs=Inst('Woodwinds/Clarinet/stac/*','_v2');cl=Inst('Woodwinds/Clarinet/susLong/*');mt=Inst('Brass/Trumpet/harmonM-sus/*','_v3');ts=Inst('Brass/Trumpet/stac/*','_v3');gl=Inst('Percussion/Glock/*');bn=Inst('Woodwinds/Bassoon/stac/*');fall=Inst('Brass/OldTrombone/Fall/*');vcp=Inst('Strings/Cello Section/susvib/*','_v1');tr=Inst('Strings/Violin Section/Trem/*','_v1');vap=Inst('Strings/Viola Section/susvib/*','_v1')
def one(p,sec=None,rate=1.):
    x=load(sorted(glob.glob(VS+p))[0]);e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.05*e.max()))-100):];x=x/np.abs(x).max()
    if rate!=1: x=x[np.arange(0,len(x)-2,rate).astype(int)]
    if sec: x=x[:int(sec*SR)].copy();w=min(len(x),int(.08*SR));x[-w:]*=np.linspace(1,0,w)[:,None]
    return x
V1='VSCO 1 Percussion/'
SN=[one(V1+f'drums/snare/OldSnare/snare_{n}.wav',.35) for n in('mf','mf2','p','p2')];RIM=one(V1+'drums/snare/OldSnare/snare_rim.wav',.3);BD=one(V1+'drums/bass/bdrum_muted_mf_1.wav',.5);BIG=one(V1+'drums/bass/bdrum_ff_1.wav',1.6);TRI=one('Percussion/Triangle3-Hit_v2_rr1*',1.6);ROLL=one('Percussion/Triangle6-Roll*',1.3);FLEX=one(V1+'varMetal/various/flexatone1.wav',1.0);RAT=one('Percussion/Ratchet1-Fast*',2.4);CHI=one(V1+'varMetal/various/windchimes_fastAsc1.wav',1.8);COW=one(V1+'varMetal/various/cowbell_mf_1.wav',.4);CY=one(V1+'varMetal/Cymbals/clash/*.wav',2.0);ANV=one('Percussion/Anvil_Hit1_v2*',.9);BRK=one(V1+'varMetal/various/brake_mf_1.wav',.8)
S=2/3
def oom(t,ch,bass,fifth,k=1,n4=4):
    for q in range(n4):
        if q%2==0: A('band',pz(bass if q%4==0 else fifth,.26,1,.002,.06),t+q*b,.60*k,-.1);A('band',BD,t+q*b,.20*k)
        else:
            for n in ch.split(): A('band',P(n,.16),t+q*b,.17*k,.15)
            A('band',SN[q%4],t+q*b,.17*k,.2);A('band',SN[2],t+q*b+.2,.07*k,.2)
def lick(t,ns,inst=cs,g=.30,pan=-.2,also=None):
    for q,d,n in ns:
        A('lead',inst(n,d*b*.92,1,.004,.05),t+q*b,g,pan)
        if also: A('lead',also((m(n) if isinstance(n,str) else n)-12 if also is mt else n,d*b*.92,1,.008,.05),t+q*b,g*.7,-pan)
def wah(t,ns,g=.32):
    for n,d in ns: y=mt(n,d*.92,1,.03,.12);A('lead',y*(1-.45*np.sin(np.linspace(0,np.pi,len(y)))**2)[:,None],t,g,.1);t+=d
# ---- 0.0 the tape. A clunk, a motor, everything backwards and too fast, a clunk
def clunk(t,g=1): n=int(.16*SR);w=np.arange(n)/SR;A('tape',(np.sin(2*np.pi*np.cumsum(150*(1+1.6*np.exp(-w*60)))/SR)*np.exp(-w*34)*.9+rng.standard_normal(n)*np.exp(-w*120)*.45),t,.55*g)
def wind(t,d,src,g,up=True):
    """tape past the head at speed: chatter of the sound itself, and the motor"""
    n=int(d*SR);u=np.arange(n)/n;e=u*u*(3-2*u);j=(e*(len(src)-2)).astype(int);x=src[j];sp=np.gradient(e)*len(src);x=bp(x,500,8000,2)*np.clip(sp/3,0,1)[:,None]*1.6
    f=70+230*np.sin(np.pi*u)**.6;p=2*np.pi*np.cumsum(f)/SR;mo=(np.sin(p)+.5*np.sin(2*p)+.35*np.sin(3.02*p))*.10+bp(rng.standard_normal((n,1)),900,3800,1)[:,0]*.10;A('tape',(x+(mo*np.sin(np.pi*np.clip(u*1.0,0,1))**.5)[:,None])*np.minimum(1,np.minimum(u,1-u)*25)[:,None],t,g)
sc=load('/tmp/snd/w/score.wav') if os.path.exists('/tmp/snd/w/score.wav') else noise(8)*.1
clunk(.02);clunk(.93,.8);wind(.95,1.16,sc[:int(7.2*SR)][::-1],.50);clunk(2.10,.9)
n=int(.95*SR);w=np.arange(n)/SR;A('tape',(np.sin(2*np.pi*59.8*w)*.03+bp(rng.standard_normal((n,1)),2000,7000,1)[:,0]*.018),.0,1)     # a paused tape hums
for i in range(3): n=int(.085*SR);w=np.arange(n)/SR;A('tape',np.sin(2*np.pi*1000*w)*np.minimum(1,np.minimum(w,.085-w)*400),2.12+i*.3,.17)
for i in range(int(.95*18)): n=int(.02*SR);A('tape',bp(rng.standard_normal((n,1)),700,3600,1)[:,0]*np.exp(-np.arange(n)/SR*260),2.1+i/18,.14)
# ---- 3.0 life is hard: a sad horn, a sad belly
wah(3.02,(('A#4',.6),('A4',.6),('G#4',.6),('G4',1.05)))
for i,n in enumerate(('D3','C#3','C3','B2')): A('lead',bn(n,.24,1,.004,.06),3.0+i*.6,.42,-.2)
A('fx',fall('A2',1.0,1,.01,.15),5.02,.32,.2)
# ---- 6.0 what is wrong: on tiptoe, in the minor
def creep(t,L,k=1):
    for i,(x,ch) in enumerate(L):
        A('band',pz(x,.3,1,.002,.06),t+i*.6,.60*k,-.1);A('lead',bn(m(x)+12,.16,1,.004,.05),t+i*.6,.26*k,-.25)
        for n in ch.split(): A('band',P(n,.12,1,2),t+i*.6+.3,.13*k,.15)
        A('band',RIM,t+i*.6+.3,.07*k,.2)
creep(6.0,(('D2','D4 F4'),('F2','D4 F4'),('E2','C#4 G4'),('A1','C#4 G4')));lick(6.6,[(0,.5,'F4'),(1,.5,'E4'),(2,.5,'F4'),(3,.5,'G#4'),(4,1.4,'A4')],cs,.20)
for i in range(9): n=int(.10*SR);w=np.arange(n)/SR;f=rng.uniform(260,520);A('fx',np.sin(2*np.pi*np.cumsum(f*(1+5*w))/SR)*np.exp(-w*42),6.55+i*.17+rng.uniform(0,.05),.20,rng.uniform(-.3,.3))
creep(8.4,(('D2','D4 F4'),('F2','D4 F4')));lick(8.4,[(0,.4,'A4'),(.75,.4,'A#4'),(1.5,.4,'B4'),(2.25,.4,'C5'),(3,.4,'C#5'),(3.75,.6,'D5')],cs,.22)
n=int(.62*SR);w=np.arange(n)/SR;z=np.sign(np.sin(2*np.pi*120*w+3*np.sin(2*np.pi*31*w)))*rng.uniform(.4,1,n)*np.exp(-w*4.5);A('fx',bp(z[:,None],300,6000,1)*(rng.random((n,1))>.25),9.85,.42);A('band',CY,9.85,.20);A('band',BIG,9.85,.40);A('fx',FLEX,9.98,.14)
creep(10.8,(('D2','D4 F4'),('A1','C#4 G4'),('D2','D4 F4'),('A1','C#4 G4'),('D2','D4 F4')))
n=int(3.1*SR);w=np.arange(n)/SR;ea=np.exp(-((w-1.45)/.75)**2);pu=np.maximum(0,np.sin(2*np.pi*np.cumsum(13+7*np.exp(-((w-1.4)/.9)**2))/SR))**6;A('fx',bp((pu*rng.uniform(.6,1,n)+rng.standard_normal(n)*.15*pu)[:,None],70,900,1)*ea[:,None]*3.2,11.1,.42)     # an engine goes by
for t in(12.05,12.32): [A('fx',ts(q,.16 if t<12.2 else .30,1,.004,.05),t,.16,.0) for q in('F4','G#4')]
wah(13.55,(('F4',.36),('E4',.5)),.24)
# ---- 14.4 you could help; and then the letters fall
lick(14.4,[(0,.5,'D5'),(1,.5,'F#5'),(2,.5,'A5'),(3,.9,'D6')],cs,.28);oom(14.4,'D4 F#4 A4','D2','A2',.9)
A('band',BIG,15.86,.75);A('fx',ANV,15.86,.24);[A('band',P(q,1.2),15.86,.26) for q in('D1','D#1','A1','D2')];wah(16.5,(('D4',.75),),.18)
# ---- 17.4 the hard way: a work song, each job a step higher
for t,L,ch,x1,x2,r in((17.4,2,'D4 F4 A4','D2','A1','D4'),(19.8,2,'D#4 F#4 A#4','D#2','A#1','D#4'),(22.2,2.5,'E4 G4 B4','E2','B1','E4')):
    k=int(L*4)
    for q in range(k):
        t1=t+q*b
        if q%2==0: A('band',pz(x1 if q%4==0 else x2,.28,1,.002,.06),t1,.62,-.1);A('lead',bn(x1 if q%4==0 else x2,.18,1,.004,.05),t1,.34,-.25);A('band',BD,t1,.26)
        else: [A('band',P(n,.14),t1,.15,.15) for n in ch.split()]
        if q%4==2: A('fx',ANV if t<22 else BRK,t1,.15,.25)
    q=m(r);lick(t+.0,[(0,.8,q),(1,.5,q),(1+S,.3,q+2),(2,.8,q+3),(3,.8,q+7),(4,.8,q+5),(5,.5,q+3),(5+S,.3,q+2),(6,1.4,q)],cs,.24,-.2,mt)
for i in range(14): A('fx',gl(m('C6')+int(rng.integers(0,14)),.3),17.5+i*.16+rng.uniform(0,.05),.035,rng.uniform(-.2,.5))
for i in range(3): n=int(.16*SR);A('fx',bp(rng.standard_normal((n,1)),900,5200,1)*np.exp(-np.arange(n)/SR*24)[:,None],20.02+i*.8,.32,.1)
n=int(2.7*SR);w=np.arange(n)/SR
for q in range(4): A('fx',bp((((w*(190+17*q)*(1+.05*np.sin(2*np.pi*(1.1+.3*q)*w+q)))%1)-.5)[:,None],250,3000,1)*(np.maximum(0,np.sin(2*np.pi*(.5+.17*q)*w+q*2))**1.5)[:,None],22.4,.085,(-.6,.5,-.2,.7)[q])
# ---- 25.2 a lot of work: the band stops to shrug
A('band',pz('A1',.4,1,.002,.1),25.2,.6);[A('band',P(n,.2),25.2,.22) for n in('C#4','G4','A4')]
A('fx',fall('A2',1.0,1,.01,.15),26.75,.28,.2);lick(27.0,[(0,.4,'E5'),(S,.3,'F5')],cs,.18);A('band',RIM,27.3,.16)
# ---- 27.6 the easy way
A('fx',CHI,27.55,.16);[A('lead',gl(n,1.6),28.15+i*.06,.13,.2) for i,n in enumerate(('D6','F#6','A6'))];A('fx',TRI,28.15,.22)
for n,g in(('D4',.10),('F#4',.10),('A4',.09)): A('lead',cl(n,1.5,1,.10,.3),27.7,g,-.2)
lick(29.4,[(0,.4,'A4'),(.5,.4,'B4'),(1,.4,'C#5'),(1.5,.4,'E5')],cs,.28)
# ---- 30.0 the tune, with everybody
D_='D4 F#4 A4 B4';G_='D4 G4 B4';A7='C#4 E4 G4 A4'
for i,(c,x1,x2) in enumerate([(D_,'D2','A2'),(D_,'D2','A2'),(G_,'G1','D2'),(G_,'G1','D2'),(A7,'A1','E2'),(D_,'D2','A2'),('D4 F#4 A4 C5','D2','A2'),(G_,'G1','D2'),('D4 F4 G#4 B4','G#1','D2'),(D_,'A1','D2')]): oom(30.0+i*1.2,c,x1,x2)
TU=[[(0,.6,'D5'),(S,.3,'E5'),(1,1,'F#5'),(2,.6,'A5'),(2+S,.3,'F#5'),(3,1,'E5')],[(0,1,'F#5'),(1,.6,'D5'),(1+S,.3,'B4'),(2,1.8,'A4')],[(0,.6,'B4'),(S,.3,'C5'),(1,1,'D5'),(2,.6,'G5'),(2+S,.3,'E5'),(3,1,'D5')],[(0,1,'B4'),(1,.6,'D5'),(1+S,.3,'E5'),(2,1.8,'G5')],[(0,1,'C#5'),(1,.6,'E5'),(1+S,.3,'G5'),(2,1.8,'A5')],
    [(0,.6,'F#5'),(S,.3,'E5'),(1,1,'D5'),(2,1.6,'A4')],[(0,.4,'D5'),(.5,.4,'E5'),(1,.4,'F#5'),(1.5,.4,'G5'),(2,.4,'A5'),(2.5,.4,'B5'),(3,.9,'D6')],[(0,.6,'B5'),(S,.3,'A5'),(1,1,'G5'),(2,.6,'D5'),(2+S,.3,'E5'),(3,1,'G5')],[(0,1,'F5'),(1,1,'G#5'),(2,1.6,'B5')],[(0,.6,'A5'),(S,.3,'A5'),(1,1,'F#5'),(2,.6,'A5'),(2+S,.3,'A5'),(3,1,'F#5')]]
for i,ns in enumerate(TU): lick(30.0+i*1.2,ns,cs,.30,-.25,ts if i>=9 else mt)
for t in(30.0,36.0,40.8): A('band',CY,t,.10)
# shave and a haircut: it is over. It sounds as if it is over
for t,ns in((42.0,'D4 F#4 A4 D5'),(42.2,'C#4 E4 A4 A4'),(42.3,'C#4 E4 A4 A4'),(42.4,'D4 G4 B4 B4'),(42.6,'C#4 E4 G4 A4')): [A('band',P(n,.12),t,.19) for n in ns.split()];lick(t,[(0,.4,ns.split()[-1])],cs,.26,-.2,ts)
A('band',pz('A1',.2,1,.002,.05),42.85,.6);[A('band',P(n,.5),43.0,.24) for n in('D3','A3','D4','F#4','D5')];lick(43.0,[(0,.8,'D5')],cs,.3,-.2,ts);A('band',pz('D2',.4,1,.002,.2),43.0,.7);A('band',CY,43.0,.13);A('band',BD,43.0,.35)
# what things sound like
A('fx',TRI,31.05,.20,.1);A('fx',RAT[:int(1.75*SR)],32.5,.18);A('fx',TRI,34.25,.32,.1);A('lead',gl('A6',1.2),34.25,.12)
for i in range(4): n=int(.07*SR);A('fx',bp(noise(.07),500,3400,1)*(np.hanning(n)**.7)[:,None],36.12+i*.15,.26,(-.1,.1)[i%2])
for i in range(2): A('fx',flap(1,.30),37.22+i*.36,.62)
A('fx',CHI,37.1,.10);A('fx',ROLL,38.5,.22,.2)
# ---- 43.2 the band has gone home. A clock; then not even that; then something with a pulse
for i in range(4):
    t=44.4+i*.8;n=int(.03*SR);A('fx',bp(rng.standard_normal((n,1)),1500,5000,1)*np.exp(-np.arange(n)/SR*200)[:,None],t,.22 if i%2 else .30)
for t,g in((48.6,.34),(49.5,.52),(50.4,.75)): A('wide',heart(),t,g)
for I,n,t,d,g,at in((vcp,'D2',44.6,7.6,.10,2.4),(vcp,'A2',45.4,6.8,.075,2.2),(vap,'E4',47.4,4.9,.055,1.8),(tr,'A5',47.4,4.9,.030,2.0),(tr,'D5',48.6,3.7,.045,1.6),(vap,'A3',48.6,3.7,.08,1.4)):
    y=I(n,d,1,at,.3);A('wide',y*curve(len(y)/SR,[(0,.7),(d*.6,1),(d,2.1)]),t,g)
clunk(51.02);clunk(52.54,1.1);wind(51.2,1.36,sc[int(.2*SR):int(7.2*SR)],.60)
n=int(1.7*SR);u=np.arange(n)/n;A('wide',(bp(noise(1.7),1800,None,1)*(u**3.2)[:,None]*.42+bp(noise(1.7),150,1200,1)*(u**2.4)[:,None]*.42)[:n]*np.where(u>.985,0,1)[:,None],51.08,.62)
# ---------------------------------------------------------------- the announcer
nar=np.zeros((M.L,1),np.float32);step=np.ones((M.L,1),np.float32);SAY=[('a',.12),('b',3.35),('c',6.35),('d',8.50),('e',11.05),('f',14.60),('g',17.65),('h',20.05),('i',22.45),('j',25.45),('k',27.80),('l',30.20),('m',32.65),('n',36.10),('o',37.35),('p',38.70),('q',41.00),('r',43.75),('s',45.72),('t',48.95)]
for n,t in SAY:
    x=load(f'/tmp/snd/nar/{n}.wav')[:,0];x=bp(x,100,None,2);e=np.sqrt(np.convolve(x**2,np.ones(int(.04*SR))/int(.04*SR),'same'));x=x/np.clip(e/np.percentile(e[e>e.max()*.1],60),.3,4)**.5;act=np.sqrt((x[e>e.max()*.12]**2).mean());x=x/act*(.20 if n not in'rst' else .15);d=len(x)/SR;i=int(t*SR);nar[i:i+len(x),0]+=x;step*=1-.50*np.clip(np.minimum((T_-t+.06)/.06,(t+d+.12-T_)/.12),0,1).astype(np.float32)[:,None];print(n,t,'to',round(t+d,2),end=' | ')
print()
room=ir(.55,260,5200,.006,9);y=0
for k,g,w in(('band',.95,.16),('lead',.95,.20),('fx',.9,.10)): x=M.b[k];y=y+(x+rev(x,room,w))*g*step
mono=y.mean(1,keepdims=True)+nar
# the radio: narrow, a little too loud for its own speaker, and dusty. At the end the wall between you and it goes away
r=bp(mono,210,4600,2);r=np.tanh(r*2.1)/1.55;r=r+bp(r,900,2600,1)*.35;hiss=bp(noise(END,1),1200,5200,1)*.007+(np.sin(2*np.pi*100*T_)*.004)[:,None].astype(np.float32);dust=np.zeros((M.L,1),np.float32)
for i in range(int(END*9)):
    j=int(rng.uniform(0,M.L-400));n=int(rng.uniform(20,140));dust[j:j+n,0]+=rng.standard_normal(n)*np.exp(-np.arange(n)/(n/4))*rng.uniform(.02,.12)
old=curve(END,[(0,0),(2.98,0),(3.0,1),(48.7,1),(50.4,0),(END,0)]);r=(r+hiss+bp(dust,500,6000,1)*(1+.7*curve(END,[(0,0),(43.2,0),(43.4,1),(END,1)])))*old
hall=ir(2.4);plate=ir(1.2,260,6500,.014,7);cl_=(nar+rev(np.repeat(nar,2,1),plate,.07)*1.0)*(1-old)*1.0
wd=M.b['wide'];wd=wd+rev(wd,hall,.30);wd=wd*(1-old*.55)
tp=M.b['tape'];out=np.repeat(r,2,1)*.72+cl_*.92+wd+tp*.85
out=out[:int(LONG*SR)];out[-int(.03*SR):]*=np.linspace(1,0,int(.03*SR))[:,None];sf.write('/tmp/snd/w/insert.wav',np.clip(out,-1,1),SR,subtype='PCM_16')
