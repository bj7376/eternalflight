"""The two joints between the film and the printed middle: somebody stops the tape and winds it.
   In (3.0 s): the leap is paused, wound back to 1957, and an old film leader counts down.
   Out (1.8 s): the tape is wound on, through 2034 and far beyond it, and let go.   tape.py DIR"""
import sys,subprocess as sp,numpy as np,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D=sys.argv[1];FPS=30;F5='/tmp/work/m5.ttf';rng=np.random.default_rng(3)
def read(p,vf=''):
    w,h=map(int,sp.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',p],capture_output=True,text=True).stdout.strip().split(','));b=sp.run(['ffmpeg','-loglevel','error','-i',p,*(['-vf',vf] if vf else []),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(b,np.uint8).reshape(-1,h,w,3)
leap=read(D+'/shadow.mp4');H,W=leap.shape[1:3];U=min(W,H)/1080;last=read(D+'/y_notall.mp4')[-1]
def out(p):
    return sp.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','12','-preset','veryfast','-r','30',p+'.part.mp4'],stdin=sp.PIPE)
def close(f,p): f.stdin.close();assert f.wait()==0;os.rename(p+'.part.mp4',p)
Y=np.arange(H);small=lambda n,s:np.repeat(np.repeat(rng.random((H//s+1,W//s//6+1)),s,0)[:H],s*6,1)[:,:W]
def vhs(im,t,k,fast=0.,old=0.):
    """k: how badly the tape reads. fast: bars of noise from winding. old: colour gone to sepia"""
    x=im.astype(np.float32)/255
    # each line starts a little late
    s=(np.sin(Y/H*9+t*31)*3+rng.normal(0,1,H)*1.6)*k*U+np.where((Y/H*3.1+t*2.3)%1<.05*k,rng.normal(0,34,H)*U,0)
    if fast:
        for b in range(4):
            c=((b*.27+t*(1.9+b*.31))%1.15)-.07;d=np.abs(Y/H-c);s+=np.where(d<.055,(1-d/.055)*np.sin(Y*.09+t*70)*150*U*fast,0)
        s+=np.sin(Y/H*4+t*17)*26*U*fast
    idx=(np.arange(W)[None,:]-s[:,None]).astype(int)%W;x=x[Y[:,None],idx]
    # colour is written more loosely than light
    l=x@np.array([.3,.59,.11],np.float32);c=x-l[...,None];n=max(1,int((5+9*k)*U));c=np.roll(c,int(5*k*U),1);cs=np.cumsum(np.pad(c,((0,0),(n,n),(0,0)),'edge'),1);c=(cs[:,2*n:]-cs[:,:-2*n])/(2*n);c=c[:,:W]
    g=l+(l-np.roll(l,2,1))*.5;x=g[...,None]+c*(1.15-old*.95);x=x*(1-old)+x*old*np.array([1.06,.97,.80],np.float32)+old*np.array([.03,.015,-.02],np.float32)
    if fast:
        for b in range(4):
            c0=((b*.27+t*(1.9+b*.31))%1.15)-.07;d=np.abs(Y/H-c0);m=np.clip(1-d/.045,0,1)[:,None]*fast;ns=small(0,max(1,int(2*U)));x+=((ns>.62)*m)[...,None]*.85-(m*.10)[...,None]
    # snow along the bottom edge, where the heads change over
    e=np.clip((Y/H-.955)/.045,0,1)[:,None]*min(1,k*1.4);x=x*(1-e[...,None]*.6)+((small(0,max(1,int(2*U)))>.55)*e)[...,None]*.9
    x+=(rng.random((H,W))-.5)[...,None]*.07*k;x*=(1-.10*k*(Y%max(2,int(3*U))==0))[:,None,None]
    return np.clip(x*255,0,255).astype(np.uint8)
def words(im,left,year=None,t=0.):
    p=Image.fromarray(im);d=ImageDraw.Draw(p);s=int((78 if W>H else 72)*U);f=ImageFont.truetype(F5,s);m=int(W*(.09 if W>H else .155));y0=int(H*(.11 if W>H else .13))
    def w(x,y,q,a='la'):
        for o,c in((int(4*U)+1,(0,0,0)),(0,(255,255,255))): d.text((x+o,y+o),q,font=f,fill=c,anchor=a)
    def tri(x,y,r,k):
        for o,c in((int(4*U)+1,(0,0,0)),(0,(255,255,255))): d.polygon([(x+o+(r if k<0 else 0),y+o),(x+o+(r if k<0 else 0),y+o+s*.72),(x+o+(0 if k<0 else r),y+o+s*.36)],fill=c)
    r=int(s*.52);y=y0+int(s*.20)
    if left=='PAUSE':
        for o,c in((int(4*U)+1,(0,0,0)),(0,(255,255,255))): [d.rectangle([m+o+i*r*.62,y+o,m+o+i*r*.62+r*.34,y+o+s*.72],fill=c) for i in(0,1)]
    elif left=='PLAY': tri(m,y,r,1)
    else:
        for i in(0,1): tri(m+i*r,y,r,-1 if left=='REW' else 1)
    w(m+int(r*(1.75 if left in("PAUSE","PLAY") else 2.8)),y0,left)
    if year is not None: w(W-m,y0,str(year),'ra')
    return np.asarray(p)
# ------------------------------------------------ in
f=out(D+'/z_in.mp4');N=90;frz=leap[-1]
def paper():
    a=read(D+'/y_notall.mp4','select=eq(n\\,0)')[0].astype(np.float32);return a
PAP=np.asarray(Image.fromarray(last).filter(ImageFilter.GaussianBlur(60*U))).astype(np.float32);PAP=np.full((H,W,3),[240,233,215],np.float32)+rng.normal(0,3,(H,W,1));vg=np.hypot((np.arange(W)/W-.5)[None,:],((Y/H)-.5)[:,None]);PAP*=(1-.28*np.clip((vg-.30)/.45,0,1))[...,None]
def leader(n,u,t):
    """an old countdown: rings, a hand that sweeps, a number, dust and a shaky gate"""
    j=rng.normal(0,2.2,2)*U;p=Image.fromarray(np.clip(PAP*(1+rng.normal(0,.03)),0,255).astype(np.uint8));o=Image.new('RGBA',p.size,(0,0,0,0));d=ImageDraw.Draw(o);cx,cy=W/2+j[0],H/2+j[1];R=min(W,H)*.60;d.pieslice([cx-2*R,cy-2*R,cx+2*R,cy+2*R],-90,-90+360*u,fill=(40,34,28,70))
    ink=(26,22,19,255);lw=max(2,int(6*U));d.line([0,cy,W,cy],fill=ink,width=lw);d.line([cx,0,cx,H],fill=ink,width=lw)
    for q in(.40,.345): d.ellipse([cx-min(W,H)*q,cy-min(W,H)*q,cx+min(W,H)*q,cy+min(W,H)*q],outline=ink,width=int(9*U)+1)
    a=np.radians(-90+360*u);d.line([cx,cy,cx+np.cos(a)*2*R,cy+np.sin(a)*2*R],fill=ink,width=lw);d.text((cx,cy),str(n),font=ImageFont.truetype(F5,int(520*U)),fill=(213,42,29,255),anchor='mm')
    for _ in range(9):
        x,y=rng.integers(0,W),rng.integers(0,H);r=rng.integers(1,6)*U;d.ellipse([x,y,x+r,y+r*rng.uniform(.6,2)],fill=(20,18,16,220))
    for _ in range(2):
        x=rng.integers(0,W);d.line([x,0,x+rng.integers(-6,6),H],fill=(70,60,50,90),width=1)
    p.paste(o,(0,0),o);return np.asarray(p)
for i in range(N):
    t=i/FPS
    if t<.95: k=1.5*np.exp(-t*7)+.55;im=np.roll(frz,int((rng.integers(-1,2) if i%2 else 0)*3*U),0);im=words(vhs(im,t,k,.55*np.exp(-t*9)),'PAUSE',2034,t)
    elif t<2.1:
        u=(t-.95)/1.15;e=u*u*(3-2*u);im=leap[int((1-e)*(len(leap)-1))];im=words(vhs(im,t,1.25,min(1,.5+u),max(0,(u-.35)/.65)),'REW',int(round(2034-77*min(1,e*1.03))),t)
    else:
        u=t-2.1;n=3-int(u/.3);im=leader(n,(u%.3)/.3,t)
        if u<.07: im=vhs(im,t,1.6,1,1)
    f.stdin.write(im.tobytes())
close(f,D+'/z_in.mp4');print('in',flush=True)
# ------------------------------------------------ out: the leap again, wound on; the years do not stop at 2034
f=out(D+'/z_out.mp4');N=54
for i in range(N):
    t=i/FPS
    if t<.22: im=words(vhs(last,t,.5+t*4,t*2.5,0),'FF',1957,t)
    elif t<1.55:
        u=(t-.22)/1.33;e=u**1.25;im=leap[min(len(leap)-1,int(e*(len(leap)-1)))];yr=1957+77*min(1,u/.42) if u<.42 else 2034+int(2966*((u-.42)/.58)**2.6);
        if u<.10: m=1-u/.10;im=(last*m+im*(1-m)).astype(np.uint8)
        im=words(vhs(im,t+9,1.2-.5*u,1-.35*u,max(0,1-u/.42)),'FF',int(yr),t)
    else: u=(t-1.55)/.25;im=words(vhs(leap[-1],t,1.3*(1-u)+.1,.6*(1-u)**2),'PLAY',None,t)
    f.stdin.write(im.tobytes())
close(f,D+'/z_out.mp4');print('out',flush=True)
