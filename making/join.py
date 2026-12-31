"""Joins the scenes, lays the sound under them, and makes the files for the site. join.py /tmp/film/w wide | /tmp/film/p tall"""
import sys,subprocess as sp,os
src,name=sys.argv[1],sys.argv[2];OUT='/home/claude/eternalflight/film/';AU='/tmp/snd/w/film.wav';os.makedirs(OUT,exist_ok=True)
run=lambda *a:sp.run(['ffmpeg','-y','-loglevel','error',*a],check=True)
open(src+'/list.txt','w').write(''.join(f"file '{s}.mp4'\n" for s in('shadow','z_in',*('y_'+p for p in('hungry','poison','wires','clean','hard','dump','bury','lawn','why','easy','grain','grow','eat','fly','home','win','best','gone','notall')),'z_out','high','greet','pass','sun')))
run('-f','concat','-safe','0','-i',src+'/list.txt','-c','copy',src+'/all.mp4')
# the last picture stays for 4.6 s while the sound dies away
br={'wide':('2100k','5200k'),'tall':('1300k','3200k')}[name]
flt='tpad=stop_mode=clone:stop_duration=4.6,format=yuv420p'
common=['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','slow','-profile:v','high','-b:v',br[0],'-maxrate',br[1],'-bufsize','8000k','-g','60']
run('-i',src+'/all.mp4','-vf',flt,*common,'-pass','1','-passlogfile',src+'/x','-an','-f','null','/dev/null')
run('-i',src+'/all.mp4','-i',AU,'-map','0:v','-map','1:a','-vf',flt,*common,'-pass','2','-passlogfile',src+'/x','-c:a','aac','-b:a','160k','-movflags','+faststart','-map_metadata','-1',OUT+name+'.mp4')
run('-sseof','-0.2','-i',OUT+name+'.mp4','-frames:v','1','-q:v','4',OUT+name+'.jpg')
print(name,os.path.getsize(OUT+name+'.mp4')//1024,'KB',os.path.getsize(OUT+name+'.jpg')//1024,'KB')
