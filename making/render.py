"""Renders the advert, one file per scene. render.py W H tier outdir [scenes] [fps] [blur 0/1]"""
exec(open('/tmp/work/dv.py').read())
import subprocess,os,time
W,H,T,out=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
LEN={'shadow':7.2,'high':2.4,'greet':2.4,'pass':3.6,'sun':8.4}
want=sys.argv[5].split(',') if len(sys.argv)>5 and sys.argv[5] else list(LEN);FPS=int(sys.argv[6]) if len(sys.argv)>6 else 30;BL=int(sys.argv[7]) if len(sys.argv)>7 else 1
def shutter(s,t):
    if not BL: return 1
    return {'shadow':1 if t<4.1 else 2 if t<4.75 else 4 if t<6.4 else 3,'high':3,'greet':3,'pass':4,'sun':2 if t<2 else 1}[s]
os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    for s in want:
        dst=f'{out}/{s}.mp4'
        if os.path.exists(dst): continue
        b=p.chromium.launch(args=ARGS);pg=b.new_page(viewport={'width':W,'height':H});pg.route('**/*',route);pg.add_init_script(INIT('low',T,1));pg.on('pageerror',lambda e:print('ERR',str(e)[:300],flush=True))
        pg.goto('http://site.test/making/film.html');pg.wait_for_function("window.F&&F.ready",timeout=90000);pg.evaluate("n=>F.scene(n)",s)
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','12','-preset','veryfast','-r',str(FPS),dst+'.part.mp4'],stdin=subprocess.PIPE)
        n=round(LEN[s]*FPS);t0=time.time()
        for i in range(n):
            t=i/FPS;ff.stdin.write(base64.b64decode(pg.evaluate("([t,n])=>F.shoot(t,n)",[t,shutter(s,t)]).split(',')[1]))
            if i%30==0: print(s,i,n,round(time.time()-t0),flush=True)
        ff.stdin.close();ok=ff.wait()==0;b.close()
        if ok: os.rename(dst+'.part.mp4',dst);print('done',s,round(time.time()-t0),flush=True)
print('all done',flush=True)
