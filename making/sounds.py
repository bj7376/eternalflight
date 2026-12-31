"""Everything the rest of the site sounds like. Writes ../snd/*.mp3
   Loops are written with a little of themselves before and after, so the player can loop inside them without a gap."""
import sys,subprocess;sys.path.insert(0,'/home/claude/eternalflight/making')
from kit import *
OUT='/home/claude/eternalflight/snd/';TMP='/tmp/snd/site/';os.makedirs(OUT,exist_ok=True);os.makedirs(TMP,exist_ok=True)
PRE=.12
def save(n,y,k=80,mono=False,peak=.8,norm=True):
    y=np.asarray(y,np.float32);y=np.stack([y,y],1) if y.ndim==1 else y
    if norm: y=y/np.abs(y).max()*peak
    sf.write(TMP+n+'.wav',np.clip(y,-1,1),SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-loglevel','error','-i',TMP+n+'.wav','-ac','1' if mono else '2','-ar','44100','-c:a','libmp3lame','-b:a',f'{k}k','-map_metadata','-1',OUT+n+'.mp3'],check=True);print(n,round(len(y)/SR,2),'s',os.path.getsize(OUT+n+'.mp3')//1024,'KB',flush=True)
def loop(y,sec,x=.8):
    """fold the tail over the head so that it repeats, then add the margins"""
    n=int(sec*SR);w=int(x*SR);y=np.array(y[:n+w]);r=np.linspace(0,1,w)[:,None];h=y[:n].copy();h[:w]=h[:w]*np.sqrt(r)+y[n:n+w]*np.sqrt(1-r);p=int(PRE*SR);return np.concatenate([h[-p:],h,h[:p]])
def wrap(y,sec):
    """for music: what rings past the end is laid over the beginning"""
    n=int(sec*SR);h=y[:n].copy();t=y[n:2*n];h[:len(t)]+=t;p=int(PRE*SR);return np.concatenate([h[-p:],h,h[:p]])
want=sys.argv[1:]
def do(n): return not want or n in want
if do('music'):
    L=19.2;M=Mix(L+5);hall=ir(2.4);plate=ir(1.1,300,8000,.008,2)
    vl=Inst('Strings/Violin Section/susVib/*','_v2');va=Inst('Strings/Viola Section/susvib/*','_v2');vc=Inst('Strings/Cello Section/susvib/*','_v3');cb=Inst('Strings/Solo Contrabass/SusVib/*','_v3');sv=Inst('Strings/Violin Section/Spic/*','_v2');sa=Inst('Strings/Viola Section/spic/*','_v2');sc=Inst('Strings/Cello Section/spic/*','_v2');hn=Inst('Brass/F Horn/sus/*','_v3');tb=Inst('Brass/Tenor Trombone/sus/*','_v3');hp=Inst('Strings/Harp/*',shift=0);gl=Inst('Percussion/Glock/*')
    def one(p,sec):
        x=load(VS+p);e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.05*e.max()))-100):];x=x[:int(sec*SR)].copy()/np.abs(x).max();w=min(len(x),int(.3*SR));x[-w:]*=np.linspace(1,0,w)[:,None];return x
    BD=one('VSCO 1 Percussion/drums/bass/bdrum_ff_1.wav',2.4);MU=[one(f'VSCO 1 Percussion/drums/bass/{n}.wav',1.) for n in('bdrum_muted_fff_1','bdrum_muted_ff_1','bdrum_muted_mf_1')]
    CH=[(2.4,'D2 D3 A3 D4 F#4 A4'),(2.4,'B1 B2 F#3 D4 F#4 B4'),(2.4,'G1 G2 D3 B3 D4 G4'),(1.2,'E2 E3 B3 E4 G4 B4'),(1.2,'A1 A2 E3 A3 C#4 E4'),(2.4,'F#1 F#2 D3 A3 D4 A4'),(2.4,'G1 G2 D3 B3 D4 B4'),(2.4,'A#1 A#2 F3 A#3 D4 F4'),(2.4,'C2 C3 G3 C4 E4 G4')]
    t=0
    for d,ns in CH:
        ns=ns.split()
        for I,k,g,p in((cb,0,.34,.35),(vc,1,.26,.3),(va,3,.15,.1),(va,4,.14,-.05),(vl,5,.13,-.45)): M.add('low',I(ns[k],d,1,.09,.2),t+.0,g,p)
        for I,k,g,p in((tb,1,.10,.35),(tb,2,.09,.2),(hn,3,.09,-.35)): M.add('low',I(ns[k],d*.95,1,.05,.2),t,g,p)
        pat=[ns[3],ns[5],ns[4],ns[5]]
        for k in range(int(round(d/.15))):
            a=1 if k%4==0 else .62 if k%2==0 else .48;q=m(pat[k%4]);M.add('drive',sa(q,.14,1,.001,.07),t+k*.15,.19*a,.12);M.add('drive',sv(q+(12 if k%4 in(1,3) else 0),.13,1,.001,.07),t+k*.15,.15*a,-.4)
            if k%2==0: M.add('drive',sc(m(ns[1]),.22,1,.001,.08),t+k*.15,.26*(1 if k%4==0 else .7),.3)
        t+=d
    for bar in range(8):
        for k,g in((0,.62),): M.add('drive',BD,bar*2.4,g);M.add('drive',boom(1.1),bar*2.4,.30)
        for k,g,p in((1.5,.42,.2),(2,.62,-.1),(3,.5,.2),(3.5,.55,-.2),(3.75,.38,.1)): M.add('drive',MU[int(k*4)%3],bar*2.4+k*.6,.5*g,p)
    T=[(0,.6,'D4'),(.6,1.8,'A4'),(2.4,.9,'B4'),(3.3,.3,'C#5'),(3.6,1.2,'D5'),(4.8,1.2,'B4'),(6.,.6,'A4'),(6.6,.6,'G4'),(7.2,.6,'B4'),(7.8,.6,'E4'),(8.4,1.2,'C#5'),(9.6,1.8,'A4'),(11.4,.6,'F#4'),(12.,.9,'G4'),(12.9,.3,'A4'),(13.2,1.2,'B4'),(14.4,1.8,'F5'),(16.2,.6,'D5'),(16.8,1.2,'E5'),(18.,1.2,'G5')]
    for a,d,n in T:
        q=m(n);M.add('tune',hn(q,d,1,.025,.1),a,.24,-.3);M.add('tune',hn(q-12,d,1,.03,.1),a,.12,-.15);M.add('tune',vl(q,d,1,.05,.15),a,.18,-.5);M.add('tune',vl(q+12,d,1,.06,.15),a,.10,-.25)
        if d>=1.2: M.add('tune',gl(q+24 if q<72 else q+12,1.8),a,.05,.35)
    for k,(h,w) in {'low':(hall,.23),'drive':(plate,.14),'tune':(hall,.24)}.items():
        x=M.b[k];y=wrap(x+rev(x,h,w),L);save('m_'+k,y*{'low':1.0,'drive':1.35,'tune':1.15}[k]*.62,88,norm=False)
if do('air'):
    n=9;a=pink(n+2);g=1+.4*np.interp(np.arange(len(a))/SR,np.arange(16)*.8,rng.uniform(-1,1,16))[:,None];save('wind',loop((bp(a,130,900,1)+bp(pink(n+2),900,5200,1)*.28)*g,n),64,peak=.7)
    # the heap: wind, a thousand small papers, the hum of the board
    n=12;w=bp(pink(n+2),90,520,1)*1.0;P=np.zeros(((n+2)*SR,2),np.float32)
    for i in range(130):
        t=rng.uniform(0,n+1.5);d=rng.uniform(.02,.16);y=bp(noise(d),rng.uniform(900,2600),rng.uniform(4200,9000),1)*(np.hanning(int(d*SR))**2)[:,None];y*=(1+.8*np.sin(2*np.pi*rng.uniform(40,120)*np.arange(len(y))/SR))[:,None];i0=int(t*SR);p=rng.uniform(.15,1.4);k=min(len(y),len(P)-i0);P[i0:i0+k]+=y[:k]*np.array([np.cos(p),np.sin(p)])*rng.uniform(.1,.7)**2
    q=np.arange((n+2)*SR)/SR;hum=sum(np.sin(2*np.pi*f*q)*a for f,a in((100,.5),(200,.32),(300,.18),(500,.07),(900,.03)))[:,None]*.030;save('heap',loop(w+P*.9+hum,n),72,peak=.6)
    # the room with the chair: air, a lamp, a clock that nobody winds
    n=8;w=bp(pink(n+2),60,260,1)*.5;q=np.arange((n+2)*SR)/SR;hum=sum(np.sin(2*np.pi*f*q+f)*a for f,a in((60,.4),(120,.5),(240,.22),(360,.10),(1080,.02)))[:,None]*.05;K=np.zeros_like(w)
    for i in range(n+1):
        y=bp(noise(.03),1800,6000,1)*np.exp(-np.arange(int(.03*SR))/SR*220)[:,None];i0=int((i+.1)*SR);K[i0:i0+len(y)]+=y*(.10 if i%2 else .07)
    save('room',loop(w+hum+K,n,.05),56,True,peak=.4)
if do('small'):
    for i in range(3): save(f'flap{i+1}',flap(1,.34+.03*i),64,peak=.8)
    save('heart',heart(),48,True,peak=.8)
    # a page turned over
    for i in range(2):
        d=.42;n=int(d*SR);t=np.linspace(0,1,n);y=bp(noise(d),700+i*300,7800,1)*(np.exp(-((t-.30)/.16)**2)*.8+np.exp(-((t-.72)/.07)**2))[:,None];c=np.interp(np.arange(n),np.arange(0,n,180),rng.uniform(.2,1,len(np.arange(0,n,180))));save(f'page{i+1}',y*c[:,None]*np.stack([1-t*.6,.4+t*.6],1),56,peak=.5)
    # the pen: a dry scratch to be turned up and down by the hand
    n=2;a=bp(noise(n+.5),1400,6500,1);c=np.interp(np.arange(len(a)),np.arange(0,len(a),130),rng.uniform(.25,1,len(np.arange(0,len(a),130))));save('pen',loop(a*c[:,None],n,.3),56,True,peak=.5)
    # one second of the bird: a door opened on the wind, and shut again. A tag knocks on a wing
    d=1.6;n=int(d*SR);a=bp(pink(d),110,1500,1)*1.3+bp(pink(d),1500,6000,1)*.3;q=np.arange(n)/SR
    def tag(t,g):
        y=np.zeros(n)
        for f,k in((2310,30),(3890,42),(5240,60),(7100,85)): y+=np.where(q>=t,np.sin(2*np.pi*f*(q-t))*np.exp(-(q-t)*k),0)*g
        return y
    TG=sum(tag(t,g) for t,g in((.22,.10),(.31,.06),(.71,.12),(.76,.07),(1.12,.08)))
    P=np.zeros((n,2))
    for i in range(34):
        t=rng.uniform(0,d-.2);k=int(rng.uniform(.02,.12)*SR);y=bp(noise(k/SR),1200,8000,1)[:k]*(np.hanning(k)**2)[:,None];i0=int(t*SR);P[i0:i0+k]+=y*rng.uniform(.1,.5)
    # it breathes: slow, close, through a hooked beak
    br=bp(noise(d),320,1900,1)*(np.exp(-((q-.55)/.20)**2)*.9+np.exp(-((q-1.22)/.16)**2)*.6)[:,None]*(1+.6*np.sin(2*np.pi*31*q))[:,None]
    save('near',a+TG[:,None]+P*.5+br*.55,72,peak=.85)
    # the board changes: forty relays, not quite together. Then the number is up
    d=.9;n=int(d*SR);Y=np.zeros((n,2),np.float32)
    for i in range(40):
        t=.02+abs(rng.normal(0,.10));k=int(.018*SR);y=(bp(noise(.018),1600,7600,1)*np.exp(-np.arange(k)/SR*380)[:,None]+(np.sin(2*np.pi*rng.uniform(380,620)*np.arange(k)/SR)*np.exp(-np.arange(k)/SR*260))[:,None]*.8);i0=int(t*SR);p=rng.uniform(.2,1.35);Y[i0:i0+k]+=y*np.array([np.cos(p),np.sin(p)])*rng.uniform(.3,1)
    th=(np.sin(2*np.pi*np.cumsum(70*(1+.8*np.exp(-np.arange(n)/SR*40)))/SR)*np.exp(-np.arange(n)/SR*9));i0=int(.30*SR);Y[i0:]+=th[:n-i0,None]*1.4;save('board',Y+rev(Y,ir(1.6),.30),72,peak=.8)
    # a ticket comes down on the others
    d=1.3;n=int(d*SR);q=np.arange(n)/SR;fl=(.5+.5*np.sin(2*np.pi*(7*q+3*q*q)))**3;y=bp(noise(d),900,6500,1)*(fl*np.clip(q/.2,0,1)*np.where(q<1.02,1,0))[:,None]*.5;k=int(.12*SR);i0=int(1.03*SR);y[i0:i0+k]+=bp(noise(.12),300,5200,1)[:k]*np.exp(-np.arange(k)/SR*45)[:,None]*1.4;save('ticket',y,64,peak=.5)
if do('say'):
    L={'ad':[('you',1,1.10),('great',0,1.05),('name',4,1.08),('bit',1,1.08),('hello',2,1.05),('hey',0,1.06),('look',5,1.05),('wow',0,1.04)]}
    for k,i,up in L['ad']:
        p=f'/tmp/snd/say3/{k}.wav' if os.path.exists(f'/tmp/snd/say3/{k}.wav') else sorted(glob.glob(f'/tmp/snd/say2/{k}_{i}_*'))[0];x,sr=sf.read(p);x=np.interp(np.arange(0,len(x)-1,sr*up/SR),np.arange(len(x)),x).astype(np.float32);x=x[max(0,int(np.argmax(np.abs(x)>.05))-200):];y=bp(x,190,9000,1);y=y+bp(y,1500,4200,1)*1.0;y=np.tanh(y/np.abs(y).max()*1.6)*.8;y=np.concatenate([y,np.zeros(int(.5*SR))]);y=np.stack([y,y],1);save('say_'+k,y+rev(y,ir(.9,300,5000,.03,3),.10),56,True,peak=.8)
