"""Renders the printed middle, one file per page. render_print.py W H tier outdir"""
exec(open('/tmp/work/dv.py').read())
import subprocess,os,time
W,H,T,out=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];os.makedirs(out,exist_ok=True)
PAGES=[('stop',1.2),('hungry',2.4),('car',1.2),('steak',1.2),('house',1.2),('why',2.4),('grain',2.4),('grow',2.4),('eat',1.2),('fly',1.2),('home',2.4),('win',2.4)];FPS=15
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS);pg=b.new_page(viewport={'width':W,'height':H});pg.route('**/*',route);pg.add_init_script(INIT('low',T,1));pg.on('pageerror',lambda e:print('ERR',str(e)[:300],flush=True))
    pg.goto('http://site.test/making/film.html');pg.wait_for_function("window.F&&F.ready",timeout=90000);pg.evaluate("F.print()");k=0
    for s,L in PAGES:
        dst=f'{out}/x_{s}.mp4';n=round(L*FPS)
        if os.path.exists(dst): k+=n;continue
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,fps=30','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','12','-preset','veryfast','-r','30',dst+'.part.mp4'],stdin=subprocess.PIPE);t0=time.time()
        for i in range(n):
            ff.stdin.write(base64.b64decode(pg.evaluate("([n,t,T])=>n==='stop'?F.stop(t,T):F.leaf(n,t,T)",[s,i/FPS,k]).split(',')[1]));k+=1
        ff.stdin.close()
        if ff.wait()==0: os.rename(dst+'.part.mp4',dst);print('done',s,round(time.time()-t0),flush=True)
print('all done',flush=True)
