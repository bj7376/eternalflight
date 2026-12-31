"""The leaflet on the site: one plate a day, and an arm. plates.py OUTDIR [days]   e.g. plates.py /tmp/plates 71-120"""
exec(open('/tmp/work/dv.py').read())
import os
out=sys.argv[1];a,b_=map(int,(sys.argv[2] if len(sys.argv)>2 else '1-120').split('-'));os.makedirs(out,exist_ok=True)
ARM="{h:0,a:[-1.2,.9,.4,1.8,0],n:[0,.55,.06],g:.15,s:2.6,p:[.262,1.545,2.4],q:[.262,1.500,0],f:12.4}"
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS);W,H=1120,896
    for todo,w,h in(([('day',d) for d in range(a,b_+1)],W,H),([('arm',1)] if a==1 else [],2500,2000)):
        if not todo: continue
        pg=b.new_page(viewport={'width':w,'height':h});pg.route('**/*',route);pg.add_init_script(INIT('low',3,1));pg.on('pageerror',lambda e:print('ERR',str(e)[:300],flush=True))
        pg.goto('http://site.test/making/film.html');pg.wait_for_function("window.F&&F.ready",timeout=90000);pg.evaluate("F.print()");pg.evaluate("window.ARM="+ARM)
        for n,t in todo:
            f=f'{out}/{n}{t:02d}.png';open(f+'.part','wb').write(base64.b64decode(pg.evaluate("([n,t])=>F.plate(n,t)",[n,t]).split(',')[1]));os.rename(f+'.part',f)
        pg.close();print('done',todo[0][0],flush=True)
