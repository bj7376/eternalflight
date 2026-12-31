"""The sound of the advert, 26.4 s, in stems. 100 beats a minute: a beat is .6 s, and every cut falls on one."""
import sys;sys.path.insert(0,'/home/claude/eternalflight/making')
from kit import *
END=28.6;M=Mix(END);b=.6;OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/snd/w';os.makedirs(OUT,exist_ok=True)
vl=Inst('Strings/Violin Section/susVib/*','_v2');vlp=Inst('Strings/Violin Section/susVib/*','_v1');tr=Inst('Strings/Violin Section/Trem/*','_v1');va=Inst('Strings/Viola Section/susvib/*','_v2');vc=Inst('Strings/Cello Section/susvib/*','_v3');vcp=Inst('Strings/Cello Section/susvib/*','_v1');cb=Inst('Strings/Solo Contrabass/SusVib/*','_v3')
sv=Inst('Strings/Violin Section/Spic/*','_v2');sa=Inst('Strings/Viola Section/spic/*','_v2');sc=Inst('Strings/Cello Section/spic/*','_v2');hn=Inst('Brass/F Horn/sus/*','_v3');tb=Inst('Brass/Tenor Trombone/sus/*','_v3');tu=Inst('Brass/Tuba/sus/*','_v3');tp=Inst('Brass/Trumpet/sus/*','_v3');hp=Inst('Strings/Harp/*',shift=0);fl=Inst('Woodwinds/Flute/susvib/*');gl=Inst('Percussion/Glock/*')
def one(p,sec=None):
    x=load(glob.glob(VS+p)[0]);e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.05*e.max()))-100):];x=x/np.abs(x).max()
    if sec: x=x[:int(sec*SR)].copy();w=min(len(x),int(.3*SR));x[-w:]*=np.linspace(1,0,w)[:,None]
    return x
BD=[one(f'VSCO 1 Percussion/drums/bass/{n}.wav',3) for n in('bdrum_fff_1','bdrum_ff_1','bdrum_f_1','bdrum3_fff_1')];MU=[one(f'VSCO 1 Percussion/drums/bass/{n}.wav',1.2) for n in('bdrum_muted_fff_1','bdrum_muted_fff_2','bdrum_muted_ff_1','bdrum_muted_mf_1')]
CR=[one(p) for p in glob.glob('VSCO 1 Percussion/varMetal/Cymbals/clash/*',root_dir=VS)] if 0 else [];cl=sorted(glob.glob(VS+'VSCO 1 Percussion/varMetal/Cymbals/clash/*.wav'));su=sorted(glob.glob(VS+'VSCO 1 Percussion/varMetal/Cymbals/susp/*.wav'))
CL=[one(p[len(VS):].replace('[','[[]')) for p in cl if re.search('ff',p)][:3] or [one(p[len(VS):]) for p in cl[:3]]
# ---------------------------------------------------------------- the standing: a low D, a high thread, a heart
def pad(I,n,t,d,g,att=.5,rel=.6,pan=0,bus='str'): M.add(bus,I(n,d,1,att,rel),t,g,pan)
for n,g,p in(('D2',.16,.1),('A2',.09,-.2)): pad(vcp,n,.1,4.5,g,1.2,.2,p)
pad(tr,'A5',.5,4.1,.035,1.6,.12,-.4);pad(tr,'D5',1.4,3.2,.045,1.4,.12,.3)
for t in(.35,1.55,2.75): M.add('fx',heart(),t,.50)
for t in(3.65,4.10,4.42): M.add('fx',heart(),t,.55)
for t,n in((.6,'D4'),(1.2,'A4'),(1.8,'E5')): M.add('keys',hp(n,2.2),t,.16,.25)
# one feather, one note: ten from the fingertips, twenty that run together
SC=[m(x) for x in('D4','E4','F#4','A4','B4','D5','E5','F#5','A5','B5','D6','E6','F#6','A6')]
for i in range(30):
    t=2.38+(i*.085 if i<10 else .85+(i-10)*.05);side=(-1)**i*.55
    d=.10 if i<10 else .06;n=noise(d,1)[:,0]*np.hanning(int(d*SR));M.add('fx',bp(n,1500+i*60,7200,1),t,.28 if i<10 else .13,side)
    if i<10 or i%2==0: M.add('keys',hp(SC[min(13,i if i<10 else 10+(i-10)//5)],1.6),t+.03,.20 if i<10 else .09,side*.6)
# the sky draws in: strings open, a cymbal swells, then nothing for a tenth of a second
CUT=4.62
for I,n,g,p in((vc,'A2',.16,.2),(va,'E4',.13,-.1),(vl,'A4',.13,-.35),(vl,'G4',.10,.3),(vl,'D5',.12,-.2),(vl,'A5',.10,.1)):
    y=I(n,CUT-2.6,1,1.9,.05);M.add('str',y*curve(len(y)/SR,[(0,.15),(1.2,.45),(CUT-2.6,1.25)]),2.6,g*1.25,p)
def swell(t1,d,g=.4,cut=.04):
    n=int(d*SR);x=noise(d);t=np.arange(n)/n;y=bp(x,2600,None,1)*(t**3.2)[:,None]*.6+bp(x,300,1800,1)*(t**2.4)[:,None]*.35;y[-int(cut*SR):]*=np.linspace(1,0,int(cut*SR))[:,None];M.add('perc',y,t1-d,g)
swell(CUT,1.9,.42)
for i in range(16):
    t=3.42+i*.075;M.add('perc',MU[3],t,.05+.022*i,.2*(-1)**i)
# ---------------------------------------------------------------- the flight
CH=[(4.8,2.4,'D','D2 D3 A3 D4 F#4 A4'),(7.2,2.4,'Bm','B1 B2 F#3 D4 F#4 B4'),(9.6,2.4,'G','G1 G2 D3 B3 D4 G4'),(12.0,1.2,'D/F#','F#1 F#2 D3 A3 D4 A4'),(13.2,1.2,'Em','E2 E3 B3 E4 G4 B4'),(14.4,1.2,'A','A1 A2 E3 A3 C#4 E4'),
    (15.6,2.4,'Bb','A#1 A#2 F3 A#3 D4 F4'),(18.0,2.4,'C','C2 C3 G3 C4 E4 G4'),(20.4,3.4,'D','D2 D3 A3 D4 A4 D5')]
for t,d,nm,ns in CH:
    ns=ns.split();last=t>20;G=.92 if t<15 else 1.08;rl=2.4 if last else .16;soft=.05 if t in(4.8,15.6,20.4) else .09
    pad(cb,ns[0],t-.03,d,.34*G,soft,rl,.35);pad(vc,ns[1],t-.03,d,.26*G,soft,rl,.3);pad(tu,ns[0] if m(ns[0])>33 else ns[1],t-.02,d*.92,.17*G,.03,rl*.6,.15,'brass')
    pad(tb,ns[1],t-.02,d*.95,.17*G,.03,rl*.6,.35,'brass');pad(tb,ns[2],t-.02,d*.95,.14*G,.03,rl*.6,.2,'brass');pad(hn,ns[3],t-.02,d*.95,.13*G,.04,rl*.6,-.35,'brass')
    pad(va,ns[3],t-.04,d,.15*G,.08,rl,.1);pad(va,ns[4],t-.04,d,.14*G,.08,rl,-.05);pad(vl,ns[5],t-.05,d,.13*G,.08,rl,-.45)
    # the engine: sixteenths in the strings, eighths below
    if not last:
        pat=[ns[3],ns[5],ns[4],ns[5]]
        for k in range(int(round(d/.15))):
            a=1 if k%4==0 else .62 if k%2==0 else .48;q=m(pat[k%4]);M.add('eng',sa(q,.14,1,.001,.07),t+k*.15,.19*a*G,.12);M.add('eng',sv(q+(12 if k%4 in(1,3) else 0),.13,1,.001,.07),t+k*.15,.15*a*G,-.4)
            if k%2==0: M.add('eng',sc(m(ns[1]),.22,1,.001,.08),t+k*.15,.26*(1 if k%4==0 else .7)*G,.3)
# the tune, over everything
TUNE=[(4.8,.6,'D4'),(5.4,1.8,'A4'),(7.2,.9,'B4'),(8.1,.3,'C#5'),(8.4,1.2,'D5'),(9.6,1.2,'B4'),(10.8,.6,'A4'),(11.4,.6,'G4'),(12.0,1.2,'A4'),(13.2,.6,'G4'),(13.8,.6,'B4'),(14.4,.6,'C#5'),(15.0,.6,'E5'),(15.6,1.8,'F5'),(17.4,.6,'D5'),(18.0,1.8,'G5'),(19.8,.6,'E5'),(20.4,2.6,'A5')]
for t,d,n in TUNE:
    q=m(n);hi=t>=15.5;r=.10 if d<2 else 1.8;pad(hn,q if q<77 else q-12,t-.03,d,.24,.025,r,-.3,'tune');pad(hn,q-12,t-.03,d,.12,.03,r,-.15,'tune');pad(vl,q,t-.05,d,.18 if not hi else .24,.05,r+.05,-.5,'tune');pad(vl,q+(12 if not hi else 0),t-.05,d,.11,.06,r+.05,-.25,'tune')
    if hi: pad(tp,q-(12 if q>79 else 0),t-.02,d*.96,.11,.02,r,.2,'tune')
    if t in(9.6,10.8,11.4): pad(fl,q+12,t-.03,d,.08,.04,.15,.1,'keys')
for t,n in((4.8,'D6'),(7.2,'F#6'),(9.6,'G6'),(12.,'A6'),(15.6,'F6'),(18.,'G6'),(20.4,'A6')): M.add('keys',gl(n,2.5),t,.07,.35)
for t0,ns in((15.6,'A#3 D4 F4 A#4 D5 F5 A#5 D6'),(18.,'C4 E4 G4 C5 E5 G5 C6 E6'),(20.4,'D4 A4 D5 E5 A5 D6 E6 A6')):
    for i,n in enumerate(ns.split()): M.add('keys',hp(n,2.4),t0+i*.075,.15,-.5+i*.14)
# drums
for t,g in((4.8,1),(7.2,.72),(9.6,.72),(12.,.72),(15.6,1),(18.,.8),(20.4,1)):
    M.add('perc',BD[0 if g==1 else 1],t,.72*g);M.add('perc',boom(1.9 if g==1 else 1.1),t,.46*g)
    if g==1:
        for i,c in enumerate(CL[:2]): M.add('perc',c,t,.26,(-.4,.4)[i])
for bar in range(7):
    t0=4.8+bar*2.4
    for k,g,p in((1.5,.42,.2),(2,.62,-.1),(3,.5,.2),(3.5,.55,-.2),(3.75,.38,.1)):
        t=t0+k*b
        if t<20.3 and abs(t-15.6)>.05: M.add('perc',MU[int(k*4)%3],t,.50*g,p);M.add('perc',boom(.5,64),t,.10*g)
for t1,d in((7.2,.9),(9.6,.9),(12.,.7),(15.6,1.8),(18.,.8),(20.4,1.6)): swell(t1,d,.20 if d<1.5 else .34,.02)
# ---------------------------------------------------------------- the world
W=pink(END);town=bp(W,250,1900,1)*curve(END,[(0,0),(.9,.055),(4.5,.05),(4.75,.0),(9.6,.0),(9.7,.05),(15.5,.03),(15.8,0)]);M.add('air',town,0)
W2=pink(END);gust=1+.35*np.interp(np.arange(len(W2))/SR,np.arange(0,END+1,.7),rng.uniform(-1,1,int((END+1)/.7)+1))[:,None]
M.add('air',bp(W2,130,900,1)*gust*curve(END,[(0,.02),(4.6,.03),(4.8,.0),(4.95,.34),(7.2,.42),(7.25,.55),(9.55,.46),(9.62,.10),(10.6,.14),(10.85,.5),(11.3,.2),(12.,.44),(15.55,.5),(15.65,.26),(20.4,.20),(23.,.15),(28.4,.02),(28.6,0)]),0)
M.add('air',bp(pink(END),900,5200,1)*gust*curve(END,[(0,0),(4.8,0),(5.,.10),(9.55,.16),(9.62,.02),(10.7,.03),(10.88,.22),(11.2,.04),(12.,.13),(15.55,.14),(15.65,.05),(23,.03),(28.6,0)]),0)
def chirp(t,g,p,k=3):
    for i in range(k):
        n=int(.07*SR);q=np.arange(n)/SR;f=3600+900*np.sin(q*70+i)+rng.uniform(-300,300);M.add('air',np.sin(2*np.pi*np.cumsum(f)/SR)*np.hanning(n),t+i*rng.uniform(.10,.16),g,p)
for t,g,p in((.7,.018,-.7),(1.9,.014,.6),(2.9,.011,.8),(9.9,.012,.8)): chirp(t,g,p,3+int(rng.integers(3)))
for t,g in((4.84,1.0),(5.40,.85),(6.0,.75),(6.6,.6),(7.55,.70),(8.75,.8),(10.72,1.05),(11.25,.6),(14.35,.75),(14.95,.7),(16.1,.45)): M.add('fx',flap(1,.36),t,.62*g,rng.uniform(-.2,.2))
# over their heads
n=int(.9*SR);q=np.linspace(0,1,n);wh=bp(noise(.9),220,2400,1)*(np.exp(-((q-.5)/.16)**2))[:,None];pan=np.stack([np.cos(q*np.pi/2),np.sin(q*np.pi/2)],1)*1.3;M.add('fx',wh*pan,10.32,.55)
wh=bp(noise(1.5),260,3000,1)*(np.exp(-((np.linspace(0,1,int(1.5*SR))-.5)/.2)**2)*(1+.5*np.sin(np.linspace(0,1,int(1.5*SR))*2*np.pi*3)))[:,None];M.add('fx',wh,12.75,.30)
# ---------------------------------------------------------------- the people
def say(k,i,up=1.05):
    p=f'/tmp/snd/say3/{k}.wav' if i=='lead' else sorted(glob.glob(f'/tmp/snd/say2/{k}_{i}_*'))[0];x,sr=sf.read(p);x=np.interp(np.arange(0,len(x)-1,sr*up/SR),np.arange(len(x)),x).astype(np.float32);e=np.abs(x);i0=int(np.argmax(e>.05));x=x[max(0,i0-200):]
    y=bp(x,190,9000,1);y=y+bp(y,1500,4200,1)*1.25;y=np.tanh(y/np.abs(y).max()*1.7)*.8;w=int(.05*SR);y[-w:]*=np.linspace(1,0,w);return y
def far(k,i,t,g,p,up=1.06): M.add('crowd',say(k,i,up),t,g,p)
M.add('vox',say('you','lead',1.09),9.78,.80,-.35);M.add('vox',say('great','lead',1.08),10.86,1.0,.30);M.add('vox',say('bit','lead',1.07),13.05,.80,-.15)
for k,i,t,g,p in(('hey',0,9.68,.22,.6),('wow',0,10.25,.20,-.7),('you',0,10.35,.20,.75),('hello',2,10.55,.16,-.5),('hey',5,11.3,.17,.5),('wow',4,11.55,.15,-.6),('look',5,5.55,.15,.6),('wow',2,5.95,.16,-.5),('look',0,6.35,.11,.3),('hey',2,6.75,.10,-.4),
    ('hello',0,12.1,.24,-.7),('hey',1,12.35,.25,.7),('here',0,12.6,.22,.5),('name',4,12.75,.16,-.6),('wow',1,13.15,.18,.7),('hey',3,13.5,.2,-.8),('hello',4,13.8,.18,.6),('here',5,14.15,.15,-.5),('you',2,14.45,.15,.4),('great',2,14.7,.12,-.4),('wow',3,14.95,.10,.5),('hey',4,15.2,.09,-.2)): far(k,i,t,g,p,rng.uniform(.98,1.12))
def cheer(t,d,g):
    """many throats at once"""
    n=int(d*SR);y=np.zeros((n,2),np.float32);tt=np.arange(n)/SR
    for v in range(26):
        f=rng.uniform(170,420);vib=f*(1+.03*np.sin(2*np.pi*rng.uniform(4,7)*tt+rng.uniform(0,6))+.10*np.sin(np.pi*np.clip(tt/d,0,1)));ph=2*np.pi*np.cumsum(vib)/SR;s=sum(np.sin(ph*h)/h**.9 for h in range(1,14));s+=rng.standard_normal(n)*.5
        o=0
        for fc,bw,ga in((rng.uniform(650,900),110,1),(rng.uniform(1100,1500),140,.7),(rng.uniform(2500,3000),220,.35)): o=o+bp(s,fc-bw,fc+bw,1)*ga
        a=rng.uniform(0,.35*d);e=np.clip((tt-a)/.12,0,1)*np.clip((d-tt)/(.5*d),0,1)*(.7+.3*np.sin(2*np.pi*rng.uniform(1,3)*tt+v));p=rng.uniform(0,np.pi/2);y+=(o*e)[:,None]*np.array([np.cos(p),np.sin(p)])
    M.add('crowd',y/np.abs(y).max(),t,g)
cheer(9.65,2.6,.15);cheer(5.35,1.7,.055);cheer(12.0,3.5,.13)
# after the light goes: the last chord has no third, and the heart is back
M.add('fx',heart(),22.80,.40);M.add('fx',heart(),24.42,.42);M.add('fx',heart(),27.05,.60)
# ---------------------------------------------------------------- the room
hall=ir(2.6);plate=ir(1.1,300,8000,.008,2);open_=ir(.9,300,5000,.03,3)
G={'str':.37,'brass':.36,'tune':.60,'eng':1.45,'keys':1.1,'perc':1.45,'fx':.80,'air':.95,'vox':1.25,'crowd':1.0};WET={'str':.42,'brass':.50,'tune':.42,'eng':.26,'keys':.55,'perc':.24,'fx':.12,'air':0,'vox':.16,'crowd':.55}
duck=np.ones((M.L,1),np.float32)
for t,d in((9.78,.62),(10.86,.95),(13.05,1.4)): duck*=1-.55*np.clip(np.minimum((np.arange(M.L)/SR-t+.08)/.1,(t+d+.2-np.arange(M.L)/SR)/.25),0,1).astype(np.float32)[:,None]
# ---------------------------------------------------------------- the voice of the advert: when it speaks, everything else steps back
NAR=[('1',.75,.105),('2',2.62,.115),('3',7.45,.185),('4',16.30,.200),('5',21.05,.215),('6',23.25,.165),('7',25.05,.150)]
nar=np.zeros((M.L,2),np.float32);step=np.ones((M.L,1),np.float32);T_=np.arange(M.L)/SR
for n,t,lv in NAR:
    x=load(f'/tmp/snd/nar/{n}.wav')[:,0];x=bp(x,75,None,2);x=x+bp(x,2600,7000,1)*.35+bp(x,110,230,1)*.25
    e=np.sqrt(np.convolve(x**2,np.ones(int(.05*SR))/int(.05*SR),'same'));k=np.clip(e/np.percentile(e[e>e.max()*.1],60),.25,4);x=x/k**.45;act=np.sqrt((x[e>e.max()*.12]**2).mean());x=x/act*lv
    d=len(x)/SR;i=int(t*SR);nar[i:i+len(x)]+=x[:,None][:M.L-i];step*=1-(.58 if 7<t<20 else .72 if 20<t<24.5 else .40)*np.clip(np.minimum((T_-t+.22)/.22,(t+d+.42-T_)/.42),0,1).astype(np.float32)[:,None];print('voice',n,t,round(t+d,2))
nar=nar+rev(nar,ir(1.3,260,6500,.014,7),.055)
# the breath before the leap
gate=curve(END,[(0,1),(CUT-.02,1),(CUT+.04,.10),(4.77,.0),(4.79,1),(END,1)])
stems={};tot=0
for k,x in M.b.items():
    h=open_ if k in('crowd','vox') else plate if k in('eng','fx') else hall;y=x*G[k];w=rev(x*G[k],h,WET[k]*.55) if WET[k] else 0
    y=y+w
    if k in('str','brass','tune','eng','keys','perc'): y=y*duck
    if k not in('fx','vox'): y=y*step
    if k!='fx': y=y*gate[:len(y)]
    stems[k]=y;tot=tot+y
    print(k,'rms %.3f peak %.2f'%(np.sqrt((y**2).mean()),np.abs(y).max()))
def tab(X,name):
    q=int(1.2*SR);print('%-6s'%name,' '.join('%4d'%max(-99,round(20*np.log10(np.sqrt((X[i:i+q]**2).mean())+1e-6))) for i in range(0,len(X)-q//2,q)))
if 'TAB' in os.environ:
    for k in stems: tab(stems[k],k)
    tab(tot,'all')
    for (n,t,_),d in zip(NAR,(.8,1.3,1.4,1.7,1.4,.8,1.3)):
        i,j=int(t*SR),int((t+d)*SR);rat=lambda a,b:20*np.log10(np.sqrt((a**2).mean())/np.sqrt((b**2).mean()));f=curve(END,[(0,.42),(2.4,.40),(4.4,.62),(4.7,.62),(4.79,1),(9.55,.92),(9.62,.80),(12.0,.80),(15.5,.92),(15.6,1.06),(END,1.06)]);print('narrator',n,'over the rest, 300-5000 Hz: %.1f dB'%rat(bp(nar,300,5000)[i:j],bp(tot*f[:len(tot)],300,5000)[i:j]))
    for t,d in((9.80,.5),(10.88,.8),(13.07,1.2)):
        i,j=int(t*SR),int((t+d)*SR);v=bp(stems['vox'],1000,4000)[i:j];r=bp(tot-stems['vox'],1000,4000)[i:j];print('voice over the rest, 1-4 kHz: %.1f dB'%(20*np.log10(np.sqrt((v**2).mean())/np.sqrt((r**2).mean()))))
tot=tot*curve(END,[(0,.42),(2.4,.40),(4.4,.62),(4.7,.62),(4.79,1),(9.55,.92),(9.62,.80),(12.0,.80),(15.5,.92),(15.6,1.06),(END,1.06)])
tot=tot*curve(END,[(0,1),(27.6,1),(28.5,0),(28.6,0)])+nar
out=master(tot,.89,float(os.environ.get('DRIVE','.80')));sf.write(OUT+'/score.wav',out,SR,subtype='PCM_16')
# the printed middle goes in at 7.2 s: the big music is stopped by hand, and comes back 21.6 s later
if os.path.exists(OUT+'/print.wav'):
    AT,LONG=7.2,21.6;pr=load(OUT+'/print.wav')[:int(LONG*SR)]*.62;head=out[:int(AT*SR)].copy();n=int(.62*SR);u=np.arange(n)/n;pos=(len(head)-n)+n*(u-.5*u**2.2)*.92;j=pos.astype(int);f=(pos-j)[:,None];head[-n:]=(out[j]*(1-f)+out[j+1]*f)*np.linspace(1,.55,n)[:,None]
    k=int(1.25*SR);t=np.arange(k)/k;w=bp(noise(1.25),1800,None,1)*(t**3)[:,None]*.30+bp(noise(1.25),200,1200,1)*(t**2.6)[:,None]*.30;pr=pr.copy();pr[-k:]+=w[:k]
    out=np.clip(np.concatenate([head,pr,out[int(AT*SR):]]),-.86,.86)
out=out*.90
sf.write(OUT+'/film.wav',out,SR,subtype='PCM_16');print('film',round(len(out)/SR,2),'s')
for k in stems: sf.write(f'{OUT}/stem_{k}.wav',np.clip(stems[k],-1,1),SR,subtype='PCM_16')
