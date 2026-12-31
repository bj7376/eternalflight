"""One cell becomes two: a small wet pop, for the leaflet. Writes ../snd/bub.mp3 and rip.mp3"""
import numpy as np,soundfile as sf,subprocess,os
SR=44100;n=int(.13*SR);t=np.arange(n)/SR;f=300*(1+2.1*np.clip(t/.05,0,1)**1.4);y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*38)*np.minimum(1,t*900);t2=np.maximum(0,t-.036);f2=430*(1+2.3*np.clip(t2/.04,0,1)**1.4);y+=.6*np.sin(2*np.pi*np.cumsum(f2)/SR)*np.exp(-t2*46)*(t>.036)*np.minimum(1,t2*900)
y=np.concatenate([np.zeros(int(.002*SR)),y/np.abs(y).max()*.8]);sf.write('/tmp/snd/bub.wav',y,SR);O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../snd/bub.mp3');subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/snd/bub.wav','-ac','1','-c:a','libmp3lame','-b:a','64k','-map_metadata','-1',O],check=True);print(os.path.getsize(O))

# meat, torn
from scipy.signal import butter,sosfilt
n=int(.24*SR);t=np.arange(n)/SR;r=np.random.default_rng(4);g=np.repeat(r.random(n//160+1)**2.2,160)[:n];y=r.standard_normal(n)*g*np.minimum(1,t*120)*np.clip((.24-t)/.05,0,1)*(.4+t*3);y=sosfilt(butter(2,[260,2600],'band',fs=SR,output='sos'),y);y=y/np.abs(y).max()*.8
sf.write('/tmp/snd/rip.wav',y,SR);O=O.replace('bub.mp3','rip.mp3');subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/snd/rip.wav','-ac','1','-c:a','libmp3lame','-b:a','64k','-map_metadata','-1',O],check=True);print(os.path.getsize(O))
