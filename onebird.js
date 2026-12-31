/* Eternal Flight: the one bird, seen from below, wearing what people gave. Used under "Where is your feather now?" and at the end of booking. */
import * as THREE from 'three';
import * as VU from './vulture.js';
import {view as show,views,drawView,shared,makeEnv,fresh,quality,clamp,lerp,smooth,damp} from './gfx.js';
import {Plumage,seatOf,SEATS} from './plumage.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,R=shared();let env=null;
export const studio=()=>fresh(env||(env=makeEnv(R,{top:0x343941,mid:0x121316,low:0x0b0908,lights:[[[-2,2.6,1.6],0xffffff,8,.86],[[3,1,-2.6],0xcddcff,10,.89],[[.2,-1,.5],0x5a4232,.5,.2]]})));
export const ago=t=>{const m=Math.max(0,(Date.now()-t)/6e4),f=(n,u)=>`${n} ${u}${n===1?'':'s'} ago`;return m<1.5?'just now':m<60?f(Math.round(m),'minute'):m<1440?f(Math.round(m/60),'hour'):f(Math.round(m/1440),'day')};
export const label=n=>'EF-2034-'+String(n).padStart(5,'0');
/** What to say about a feather. */
const mineIs=f=>{const F=window.efOne;return!!(f&&!f.spare&&F&&F.mine&&F.mine.n===f.n)};
export const tell=(f,seat)=>{if(!f||f.spare)return`<b>Only a spare</b><span>Not from a person. It falls when one gives.</span>`;const when=`${ago(f.t)}${window.efStations?`, for ${window.efStations[f.s].n}`:''}`;
  return mineIs(f)?`<b class="you">This one is you</b><span>You gave ${when}</span><span translate="no">${label(f.n)}</span>`:`<b>This one is a person</b><span>Gave ${when}</span><span translate="no">${label(f.n)}</span>`};

/** Builds the view. Returns a handle: p (the plumage), v (the bird), cam, scene, focus(n), run(fn): fn(t,dt) each frame before drawing. */
export function oneBird(box,o={}){
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(24,1,.05,60),turn=new THREE.Group();scene.environment=studio();scene.add(turn);
  const key=new THREE.DirectionalLight(0xfff0dc,2.6),rim=new THREE.DirectionalLight(0xcfdcff,2.2),low=new THREE.DirectionalLight(0xffffff,.55),SUN=V(-.35,1,.30).normalize();key.position.copy(SUN).multiplyScalar(6);rim.position.set(3,.8,-3.4);low.position.set(1.5,-4,1);scene.add(key,rim,low);
  const tag=document.createElement('p');tag.className='fb-tag';box.appendChild(tag);const line=document.createElement('i');line.className='fb-line';box.appendChild(line);
  const h={scene,cam,turn,box,tag,v:null,p:null,key,rim,low,seat:-1,hold:-1,light:1,lights:[key,rim,low].map(l=>l.intensity),steps:[],busy:false,dist:4.7,lift:0,onready:null},pose=VU.pose();let px=null,py=0,finger=0,lx=0,ly=0,ph=0,beat=0;
  VU.loadVulture().then(k=>{const v=new VU.Vulture(k,{lod:quality.pocket>1?2:quality.tier>=2?0:1,shadow:false,a2c:true,env:1.1,given:true});turn.add(v);h.v=v;h.p=new Plumage(v);dress();h.onready&&h.onready()});
  function dress(){const F=window.efOne;if(!h.p||h.busy||!F||!F.data&&!F.failed)return;const d=F.data||{feathers:[],total:0};h.p.wear(d.feathers,d.total,F.mine&&F.mine.n);if(o.tour&&F.mine&&F.data&&h.hold<0&&d.total-F.mine.n<SEATS)h.focus(F.mine.n)}
  h.dress=dress;
  /* ---- nobody is pointing: the bird explains itself. It shows where a newcomer's feather would grow, then somebody who is already there ---- */
  const T={k:0,t:0,n:-1};
  function endTour(){if(T.n>=0){const p=h.p;p.at[T.n]&&p.put(p.at[T.n],p.total,p.mine,T.n);T.n=-1}T.t=0}
  function tour(dt){const p=h.p,F=window.efOne;if(!F||!F.data||F.mine)return-1;T.t+=dt;
    if(T.k===0){const n=T.n<0?seatOf(p.total+1):T.n;if(T.n<0){if(p.cur&&p.cur.i===n||p.wait.some(w=>w.i===n))return-1;T.n=n;T.red=false}
      if(T.t<.4)p.st(n,null,null,null,null,null,null,null,1-T.t/.4);else{if(!T.red){T.red=true;p.bars(n,{spare:true,v:.45,j:0})}const g=smooth(.4,2.6,T.t);p.st(n,.12+.88*g,1,5,smooth(.05,1,g),null,0,1,1-smooth(6.2,6.7,T.t))}
      if(T.t>6.7){endTour();T.k=1;T.who=p.at.map((f,i)=>f&&!f.spare?i:-1).filter(i=>i>=0).sort(()=>Math.random()-.5)[0]??-1;if(T.who<0)T.k=0;return-1}return n}
    if(T.t>4){T.t=0;T.k=0}return T.t>.4?T.who:-1}window.efOne&&window.efOne.on(dress);
  const put=e=>{finger=e.pointerType==='mouse'?0:performance.now();const r=box.getBoundingClientRect();px=e.clientX-r.left;py=e.clientY-r.top};
  box.addEventListener('pointermove',put);box.addEventListener('pointerdown',put);box.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')px=null});
  /** Shows where donor n's feather is. */
  h.focus=n=>{h.hold=n?seatOf(n):-1};
  const at=V(),m=new THREE.Matrix4();
  h.view=show(box,{scene,cam,modal:!!o.modal,hold:o.hold,post:{ao:.5,aoR:.12,bloom:.22,threshold:.8,sharp:0,expo:1.08,con:.08,vig:.25},size(w,hh){/* the words below take room from the bird */const room=o.words?Math.min(.42,o.words()/hh):0;h.dist=Math.max(o.modal?3.9/(1-room*.55):3.9,3.1/(.425*(w/hh)));h.lift=.425*h.dist*room*.5},frame(t,dt){
    const w=h.view?h.view.w:1,hh=h.view?h.view.h:1;
    lx=damp(lx,px===null?0:px/w-.5,3,dt);ly=damp(ly,px===null?0:py/hh-.5,3,dt);
    const a=.30+ly*.22,b=lx*.34;cam.position.set(Math.sin(b)*h.dist,-Math.cos(a)*Math.cos(b)*h.dist,-Math.sin(a)*h.dist+.0);cam.up.set(0,0,1);cam.lookAt(0,0,-.03-h.lift);
    h.steps.forEach(f=>f(t,dt));
    [key,rim,low].forEach((l,i)=>l.intensity=h.lights[i]*h.light);scene.environment&&(h.v&&(h.v.mats.feather.envMapIntensity=h.v.mats.hard.envMapIntensity=1.1*h.light));
    if(!h.v)return;
    /* soaring, with a wing beat now and then */
    const cy=(t*.11)%1;beat=smooth(.0,.03,cy)*(1-smooth(.10,.16,cy));ph+=dt*7.4;const bank=Math.sin(t*.31)*.10;
    VU.flying({bank,turn:bank,dive:0,flap:beat*.5,phase:ph,t},pose);turn.rotation.set(0,Math.sin(t*.13)*.10,-bank*.8);turn.position.set(0,Math.sin(t*.9)*.015,0);h.v.apply(pose,t,.007);h.v.updateMatrixWorld(true);
    h.p.sun(SUN,cam);
    if(h.busy){tag.classList.remove('on');line.classList.remove('on');h.p.point(-1,dt);return}
    if(finger&&performance.now()-finger>5000){finger=0;px=null}
    h.p.turn(dt,scene);
    let i=h.hold,near=!o.modal,yours=false;const tours=o.tour&&px===null&&i<0;if(tours){i=tour(dt);yours=i>=0&&i===T.n}else if(T.n>=0){endTour();T.k=0}if(px!==null){cam.updateMatrixWorld();const q=h.p.pick(px,py,cam,w,hh,18);if(q>=0){i=q;near=true}}
    h.seat=i;h.p.point(i,dt);
    if(i>=0&&near&&h.p.at[i]){h.p.matrix(i,m);at.set(h.p.size(i),0,0).applyMatrix4(m).project(cam);const x=(at.x*.5+.5)*w,y=(.5-at.y*.5)*hh;at.set(0,0,0).applyMatrix4(m).project(cam);const rx=(at.x*.5+.5)*w,ry=(.5-at.y*.5)*hh,s=i+'/'+(yours?'yours':h.p.at[i].n||'spare');if(tag.dataset.k!==s){tag.dataset.k=s;tag.innerHTML=yours?'<b class="you">Yours grows here</b>':tell(h.p.at[i],i)}
      const tw=tag.offsetWidth,th=tag.offsetHeight,out=x>rx?1:-1,room=out>0?x+tw+20<w:x-tw-20>0;
      /* a wing tip points sideways: beside it if there is room, or above the wing. The other feathers point down: below them */
      const[X,Y]=w<560?tours||h.hold>=0&&px===null?[x-tw/2,Math.max(y+16,hh*.72)]:[10,hh-th-10]:Math.abs(x-rx)<Math.abs(y-ry)*.8?[x-tw/2,y+16]:room?[x+(out>0?14:-tw-14),y-th/2]:[x-tw/2,Math.min(y,ry)-th-26];
      const L=Math.round(clamp(X,8,w-tw-8)),U=Math.round(clamp(Y,8,hh-th-8));tag.style.transform=`translate(${L}px,${U}px)`;
      /* a thin line ties the words to the feather */
      const gr=.64*h.p.get(i,0),fx=lerp(rx,x,gr),fy=lerp(ry,y,gr),sx=clamp(fx,L+8,L+tw-8),sy=clamp(fy,U,U+th),len=Math.hypot(fx-sx,fy-sy);line.style.transform=`translate(${sx}px,${sy}px) rotate(${Math.atan2(fy-sy,fx-sx)}rad) scaleX(${len<6?0:len})`;line.classList.toggle('you',yours||mineIs(h.p.at[i]));const on=!yours||T.t>1.1&&T.t<6.3;tag.classList.toggle('on',on);line.classList.toggle('on',on)}else{tag.classList.remove('on');line.classList.remove('on')}}});
  return h}
window.efOneBird=oneBird;
