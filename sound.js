/* Eternal Flight: what it sounds like.
   Paper is a waiting room: one clock. Bodies are wind and feathers. Music belongs to the advert and to flying, and it leaves with the colour.
   Nothing is heard until somebody asks for it, or starts to fly. */
const KEY='ef-sound',$$=s=>[...document.querySelectorAll(s)],PRE=.12;
const LEN={m_low:19.2,m_drive:19.2,m_tune:19.2,wind:9,heap:12,room:8,pen:2};
let cx=null,out=null,want=(()=>{try{return localStorage.getItem(KEY)}catch(e){return null}})(),on=false;const files=new Map(),loops=new Map(),subs=[];
const get=n=>files.get(n)||files.set(n,fetch(new URL(`./snd/${n}.mp3`,import.meta.url)).then(r=>{if(!r.ok)throw new Error(n+' '+r.status);return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>cx.decodeAudioData(b,ok,no))).catch(e=>{console.warn(e);files.delete(n);return null})).get(n);
function wake(){if(!cx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;cx=new C();out=cx.createGain();out.gain.value=0;const lim=cx.createDynamicsCompressor();lim.threshold.value=-8;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.2;out.connect(lim);lim.connect(cx.destination)}if(cx.state!=='running')cx.resume().catch(()=>{});return true}
const glide=(p,v,s)=>{const t=cx.currentTime;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(v,t+Math.max(.005,s))};
function label(){$$('[data-sound]').forEach(b=>{b.textContent=on?'Sound: on':'Sound: off';b.setAttribute('aria-pressed',on)})}
export const sound={
  get on(){return on},
  /** Call this from a click. v: true or false; soft: only if the person has not turned it off before */
  set(v,soft){if(soft&&want==='0')return;if(v&&!wake())return;on=v;if(!soft){want=v?'1':'0';try{localStorage.setItem(KEY,want)}catch(e){}}if(cx)glide(out.gain,v?1:0,.25);if(v)loops.forEach((l,n)=>l.go(n));label();subs.forEach(f=>f(on))},
  hear(f){subs.push(f)},
  /** One sound, once. */
  play(n,{g=1,pan=0,rate=1,wait=0,cut=0}={}){if(!on)return;const h={stop(){h.dead=true}};get(n).then(b=>{if(!b||!on||h.dead)return;const s=cx.createBufferSource(),v=cx.createGain();s.buffer=b;s.playbackRate.value=rate;v.gain.value=g;s.connect(v);if(cx.createStereoPanner){const p=cx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));v.connect(p);p.connect(out)}else v.connect(out);s.start(cx.currentTime+wait);
      /* a hard end, as when a door is shut */h.stop=()=>{glide(v.gain,0,cut||.012);s.stop(cx.currentTime+.05)}});return h},
  /** A sound that goes on. level: how loud, over: seconds to get there */
  level(n,level,over=.6){if(!isFinite(level))return;let l=loops.get(n);if(!l){if(!level)return;l={v:0,node:null,go(n){if(l.node||!l.v||l.busy)return;l.busy=true;get(n).then(b=>{l.busy=false;if(!b||l.node)return;const s=cx.createBufferSource(),g=cx.createGain();s.buffer=b;s.loop=true;s.loopStart=PRE;s.loopEnd=PRE+LEN[n];g.gain.value=0;s.connect(g);g.connect(out);
          /* the three parts of the music start on the same clock */
          const t=n.startsWith('m_')?(sound.t0??(sound.t0=cx.currentTime+.05)):cx.currentTime,off=Math.max(0,(cx.currentTime-t)%LEN[n]);s.start(Math.max(t,cx.currentTime),PRE+off);l.node=s;l.gain=g;glide(g.gain,l.v,l.over)})}};loops.set(n,l)}
    if(Math.abs(l.v-level)<.004&&!(level===0&&l.v))return;l.v=level;l.over=over;if(l.node){glide(l.gain.gain,level,over);if(!level&&!n.startsWith('m_')&&over>=0){const s=l.node,g=l.gain;setTimeout(()=>{if(l.v===0&&l.node===s){try{s.stop()}catch(e){}g.disconnect();l.node=null}},over*1e3+120)}}else if(on)l.go(n)},
  music(low,drive,tune,over=.8){sound.level('m_low',low,over);sound.level('m_drive',drive,over);sound.level('m_tune',tune,over);if(!low&&!drive&&!tune)setTimeout(()=>{if(['m_low','m_drive','m_tune'].every(n=>!(loops.get(n)&&loops.get(n).v)))for(const n of['m_low','m_drive','m_tune']){const l=loops.get(n);if(l&&l.node){try{l.node.stop()}catch(e){}l.node=null}}sound.t0=undefined},over*1e3+150)},
  ready(...L){if(cx&&on)L.forEach(get)}
};
$$('[data-sound]').forEach(b=>b.onclick=()=>sound.set(!on));label();
document.addEventListener('visibilitychange',()=>{if(!cx||!on)return;document.hidden?cx.suspend().catch(()=>{}):cx.resume().catch(()=>{})});
window.efSound={get on(){return on},get cx(){return cx},loops,files,sound};
