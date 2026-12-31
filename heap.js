/* Eternal Flight: the one vulture that lives on this site. It stands on the tickets of everybody who asked to be remembered,
   and there is a board behind it. It walks about on the paper, picks a ticket up, shakes it and throws it. It has not eaten.
   There is only one of it, so its box moves: to the top of the page, behind the booking form, and back. */
import * as THREE from 'three';
import * as VU from './vulture.js';
import {view as show,shared,makeEnv,fresh,quality,clamp,lerp,smooth,damp} from './gfx.js';
import {quill,numberOf} from './quill.js';
import {board as lamps,COLS as BC,ROWS as BR} from './board.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,R=shared(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a=0,b=1)=>a+Math.random()*(b-a),h1=x=>{const s=Math.sin(x*127.1+3.7)*43758.5453;return s-Math.floor(s)};
let env=null;const studio=()=>fresh(env||(env=makeEnv(R,{top:0x343941,mid:0x121316,low:0x0b0908,lights:[[[-2,2.6,1.6],0xffffff,8,.86],[[3,1,-2.6],0xcddcff,10,.89],[[.2,-1,.5],0x5a4232,.5,.2]]})));
export const ago=t=>{const m=Math.max(0,(Date.now()-t)/6e4),f=(n,u)=>`${n} ${u}${n===1?'':'s'} ago`;return m<1.5?'just now':m<60?f(Math.round(m),'minute'):m<1440?f(Math.round(m/60),'hour'):f(Math.round(m/1440),'day')};
const MAX=72,OLD=quality.by(170,90,40,360),COL=9,ROW=8,TW=.172,TH=.336,FOOT=.369,REACH=.60,G=.16;

/* ---- all the tickets are drawn on one sheet ---- */
class Sheet{
  constructor(){const k=quality.by(1,.7,.5,1),c=this.c=document.createElement('canvas');this.w=Math.round(112*k);this.h=Math.round(219*k);c.width=this.w*COL;c.height=this.h*ROW;this.g=c.getContext('2d');this.g.fillStyle='#e9e7df';this.g.fillRect(0,0,c.width,c.height);this.t=new THREE.CanvasTexture(c);this.t.colorSpace=THREE.SRGBColorSpace;this.t.anisotropy=quality.by(8,4,2,4)}
  draw(i,f,mine){const g=this.g,k=this.w/112,x=i%COL*this.w,y=Math.floor(i/COL)*this.h;g.save();g.beginPath();g.rect(x,y,this.w,this.h);g.clip();g.translate(x,y);g.scale(k,k);
    g.fillStyle='#17171a';g.fillRect(0,0,112,151);g.fillStyle='#ece9e1';g.fillRect(0,151,112,70);
    g.fillStyle='#f0f0ec';g.font='500 8px "IBM Plex Mono",monospace';g.fillText('Eternal Flight',9,15);g.font='500 11px "IBM Plex Mono",monospace';g.textAlign='center';g.fillText(numberOf(f),56,82);g.textAlign='left';
    g.strokeStyle='rgba(240,240,236,.6)';g.lineWidth=.8;g.beginPath();g.arc(56,44,21,0,TAU);g.stroke();g.fillStyle='#ff4032';g.beginPath();g.arc(48+h1(f.d)*16,38+h1(f.j+2)*12,1.9,0,TAU);g.fill();
    g.fillStyle='rgba(240,240,236,.55)';for(const[a,b,w]of[[9,96,46],[62,96,30],[9,107,38],[62,107,24]])g.fillRect(a,b,w,2.6);g.fillStyle='#f0f0ec';for(let q=0,u=9;u<102;q++){const w=h1(q+f.d)<.35?2.2:1;g.fillRect(u,122,w,17);u+=w+1.5+(h1(q*3.1+f.j)<.4?1.4:0)}
    g.strokeStyle='#111';g.save();g.translate(12,189);g.rotate(Math.PI/2-.04);quill(g,90,f,{fine:.5,bold:1.7});g.restore();
    if(mine){g.strokeStyle='#ff4032';g.lineWidth=5;g.strokeRect(2.5,2.5,107,214)}g.restore();this.t.needsUpdate=true}}

/* ---- paper: a flat card that can curl ---- */
const cardGeo=()=>{const g=new THREE.PlaneGeometry(TW,TH,3,10);g.rotateX(-Math.PI/2);return g};
function paper(tex){const m=new THREE.MeshStandardMaterial({map:tex,roughness:.82,side:THREE.DoubleSide,envMapIntensity:.55});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aCell;attribute vec3 aCurl;')
    .replace('#include <uv_vertex>',`#include <uv_vertex>\nvMapUv=vec2((aCell.x+uv.x)/${COL}.,1.-(aCell.y+1.-uv.y)/${ROW}.);`)
    /* aCurl: bend along the length, twist, and lift of the ends */
    .replace('#include <beginnormal_vertex>',`float cz=position.z/${(TH/2).toFixed(4)},cx=position.x/${(TW/2).toFixed(4)};vec3 objectNormal=normalize(vec3(-aCurl.y*cz*1.4,1.,-(aCurl.x*2.+aCurl.z*cz*2.4+aCurl.y*cx)*1.15));`)
    .replace('#include <begin_vertex>',`vec3 transformed=position;transformed.y+=(aCurl.x*(cz+1.)*.5*(cz+1.)*.5*2.+aCurl.z*cz*cz+aCurl.y*cz*cx*.5)*${(TH*.5).toFixed(3)};transformed.z*=1.-.22*min(1.,abs(aCurl.x)+abs(aCurl.z));`);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.79,.775,.72);')};
  m.customProgramCacheKey=()=>'ticket';return m}

const up=V(0,1,0),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_m=new THREE.Matrix4(),_p=V(),_s=V(),_a=V(),_b=V(),_c=V();
/** Builds the view. Returns a handle: fill(list, total, own number), drop(ticket), to(shot), number(text for the wing tag), eye. */
export function heap(box){
  /* every ticket makes the heap a little higher */
  let Hm=.08;const mound=(x,z)=>Hm*Math.exp(-(x*x*.62+(z+.04)*(z+.04)*1.25)),up1=V(),nq=new THREE.Quaternion(),lean=(x,z,q)=>{const m=mound(x,z);up1.set(2*x*.62*m,1,2*(z+.04)*1.25*m).normalize();return q.setFromUnitVectors(up,up1)};
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(27,1,.1,40);scene.environment=studio();scene.background=new THREE.Color(0);
  const key=new THREE.DirectionalLight(0xfff1df,3.1),rim=new THREE.DirectionalLight(0xcfdcff,1.7);key.position.set(-1.7,4.2,2.3);rim.position.set(2.8,2.1,-3.2);const ms=quality.by(1536,1024,512,1024);key.castShadow=true;key.shadow.mapSize.set(ms,ms);Object.assign(key.shadow.camera,{left:-1.9,right:1.9,top:1.9,bottom:-1.9,near:.5,far:9});key.shadow.bias=-.0005;key.shadow.normalBias=.012;key.shadow.radius=3;scene.add(key,rim);
  const fm=new THREE.MeshStandardMaterial({color:0x2b2b2b,roughness:.96,envMapIntensity:.4});fm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vF;').replace('#include <begin_vertex>','#include <begin_vertex>\nvF=position.xy;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vF;').replace('#include <opaque_fragment>','outgoingLight*=smoothstep(3.3,.5,length(vF*vec2(.86,1.)));\n#include <opaque_fragment>')};fm.customProgramCacheKey=()=>'nestfloor';
  const floor=new THREE.Mesh(new THREE.RingGeometry(.0001,5,48,26),fm);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  {const p=floor.geometry.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i)),k=r?Math.pow(r/5,1.7)*5/r:1;p.setXY(i,p.getX(i)*k,p.getY(i)*k)}}
  const raise=n=>{const h2=.05+.30*clamp(Math.log10(1+n)/3.2);if(Math.abs(h2-Hm)<.004)return false;Hm=h2;const p=floor.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,mound(p.getX(i),-p.getY(i))-.006);p.needsUpdate=true;floor.geometry.computeVertexNormals();return true};
  /* ---- the board ---- */
  const L=lamps(quality.by(7,6,5,9)),bt=new THREE.CanvasTexture(L.canvas);bt.colorSpace=THREE.SRGBColorSpace;bt.anisotropy=8;const BWID=2.62,BHEI=BWID*BR/BC,sign=new THREE.Group();sign.position.set(0,1.47,-1.15);scene.add(sign);
  {const q=new THREE.Mesh(new THREE.PlaneGeometry(BWID,BHEI),new THREE.MeshBasicMaterial({map:bt,color:new THREE.Color(1.5,1.5,1.5)}));sign.add(q);const f=new THREE.MeshStandardMaterial({color:0x0b0b0b,roughness:.95,envMapIntensity:.4}),bx=(w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),f);m.position.set(x,y,z);sign.add(m)};bx(BWID+.10,BHEI+.10,.09,0,0,-.052);for(const x of[-BWID*.36,BWID*.36])bx(.06,1.5,.06,x,-1.05,-.09)}
  const glow=new THREE.PointLight(0xfff4e4,1.5,4,1.6);glow.position.set(0,1.30,-.72);scene.add(glow);
  const tag=document.createElement('p');tag.className='fb-tag';const line=document.createElement('i');line.className='fb-line';box.append(tag,line);

  /* ---- the pile ---- */
  const sheet=new Sheet(),mat=paper(sheet.t),pg=cardGeo(),cells=new THREE.InstancedBufferAttribute(new Float32Array(MAX*2),2),curls=new THREE.InstancedBufferAttribute(new Float32Array(MAX*3),3);pg.setAttribute('aCell',cells);pg.setAttribute('aCurl',curls);
  const pile=new THREE.InstancedMesh(pg,mat,MAX);pile.castShadow=pile.receiveShadow=true;pile.frustumCulled=false;pile.count=0;scene.add(pile);
  const T=[];let topY=.004;/* one per ticket: {f, mine, x,y,z, yaw, curl, away} */
  const put=(i,q=T[i])=>{if(q.away)_m.makeScale(0,0,0);else{_e.set(q.tx||0,q.yaw,q.tz||0,'YXZ');lean(q.x,q.z,nq);_m.compose(_p.set(q.x,mound(q.x,q.z)+q.y,q.z),_q.setFromEuler(_e).premultiply(nq),_s.set(1,1,1))}pile.setMatrixAt(i,_m);curls.setXYZ(i,...(q.curl||[0,0,0]));curls.needsUpdate=true;pile.instanceMatrix.needsUpdate=true};
  const lay=(q,s)=>{/* old ones have been kicked to the edge, new ones lie near its feet */const a=h1(s)*TAU,r=.16+1.12*Math.sqrt(h1(s+9))*lerp(1,.78,h1(s+4));q.x=Math.sin(a)*r*1.28;q.z=Math.cos(a)*r*.80+.16;q.yaw=h1(s+2)*TAU;q.tx=(h1(s+5)-.5)*.10;q.tz=(h1(s+6)-.5)*.12;q.curl=[h1(s+7)*.10*(h1(s+1)<.4?3:1),(h1(s+8)-.5)*.30,h1(s+3)*.10];q.y=topY+=.0011};
  /* those who came before the last 72 lie underneath, turned any way */
  const under0=cardGeo(),oc0=new THREE.InstancedBufferAttribute(new Float32Array(OLD*2),2),ou0=new THREE.InstancedBufferAttribute(new Float32Array(OLD*3),3);under0.setAttribute('aCell',oc0);under0.setAttribute('aCurl',ou0);
  const below=new THREE.InstancedMesh(under0,mat,OLD);below.receiveShadow=true;below.frustumCulled=false;below.count=0;scene.add(below);
  function bury(n){n=Math.min(OLD,Math.max(0,n));if(!T.length)n=0;for(let i=0;i<n;i++){const a=h1(i*1.9+.4)*TAU,r=1.62*Math.sqrt(h1(i*2.7+3)),x=Math.sin(a)*r*1.2,z=Math.cos(a)*r*.86,c=Math.floor(h1(i+8)*T.length);_e.set((h1(i+5)-.5)*.16,h1(i+2)*TAU,(h1(i+6)-.5)*.16,'YXZ');lean(x,z,nq);_m.compose(_p.set(x,mound(x,z)+.0004*(i%9)-.002,z),_q.setFromEuler(_e).premultiply(nq),_s.set(1,1,1));below.setMatrixAt(i,_m);oc0.setXY(i,c%COL,Math.floor(c/COL));ou0.setXYZ(i,h1(i+7)*.12,(h1(i+9)-.5)*.2,.05)}below.count=n;below.instanceMatrix.needsUpdate=oc0.needsUpdate=ou0.needsUpdate=true}
  let all=0;
  function fill(list,total,mineNo){L.show(total);list=list.slice(-MAX);const lifted=raise(total);
    for(const f of list){if(T.some(q=>q.f.n===f.n))continue;if(h.live&&T.length){if(!queue.some(q=>q.n===f.n))queue.push(f)}else add(f,numberOf(f)===mineNo)}
    /* somebody asked to be forgotten: the ticket is gone the next time you look */
    const last=list.length?list[list.length-1].n:0,first=list.length?list[0].n:0;for(let i=T.length-1;i>=0;i--){const q=T[i];if(q.f.n>=first&&q.f.n<=last&&!list.some(f=>f.n===q.f.n)&&i!==act.i&&i!==F.i)strip(i)}
    if(lifted){T.forEach((q,i)=>put(i));h.view&&h.view.w&&h.view.size()}if(lifted||total!==all)bury(total-T.length);all=total}
  function strip(i){const q=T[i];q.away=true;q.gone=true;q.f={n:-1-i};put(i)}
  function add(f,mine){let i=T.findIndex(q=>q.gone);if(i<0)i=T.length;if(i>=MAX){/* the oldest one is swept away */i=T.reduce((b,q,k)=>k!==act.i&&q.f.n<T[b].f.n?k:b,act.i===0?1:0)}const q=T[i]={f,mine};lay(q,f.n*1.37+f.d*.013);sheet.draw(i,f,false);cells.setXY(i,i%COL,Math.floor(i/COL));cells.needsUpdate=true;pile.count=T.length;put(i);return i}
  const queue=[];

  /* ---- the one in the air or in the beak ---- */
  const og=cardGeo(),oc=new THREE.InstancedBufferAttribute(new Float32Array(2),2),ou=new THREE.InstancedBufferAttribute(new Float32Array(3),3);og.setAttribute('aCell',oc);og.setAttribute('aCurl',ou);const one=new THREE.InstancedMesh(og,mat,1);one.setMatrixAt(0,_m.identity());one.castShadow=one.receiveShadow=true;one.frustumCulled=false;one.visible=false;scene.add(one);
  /* p: middle, v: speed, n: which way its face looks, d: which way its long side runs */
  const F={i:-1,mode:'',p:V(),v:V(),yaw:0,spin:0,ph:0,t:0,q:new THREE.Quaternion(),q0:new THREE.Quaternion(),curl:[0,0,0]};
  const lift=i=>{F.i=i;T[i].away=true;put(i);oc.setXY(0,i%COL,Math.floor(i/COL));oc.needsUpdate=true;one.visible=true;F.t=0};
  function release(v,spin){F.mode='air';F.t=0;F.v.copy(v);F.spin=spin;F.ph=rnd(0,TAU)}
  function rest(){const q=T[F.i];q.away=false;q.x=F.p.x;q.z=F.p.z;q.y=topY+=.0011;q.yaw=F.yaw;q.tx=rnd(-.05,.05);q.tz=rnd(-.06,.06);q.curl=[rnd(0,.22),rnd(-.16,.16),rnd(0,.12)];put(F.i);one.visible=false;F.i=-1;F.mode='';if(topY>.12){/* press the pile flat again */const s=T.map((q,i)=>[q.y,i]).sort((a,b)=>a[0]-b[0]);topY=.004;s.forEach(([,i])=>{T[i].y=topY+=.0011;put(i)})}}
  function fly(dt,tip,grip){if(F.i<0)return;F.t+=dt;
    if(F.mode==='beak'){/* it hangs from the beak and swings after it */
      _a.copy(F.p).sub(tip);const L=TH*.40;F.v.y-=9*dt;F.v.multiplyScalar(Math.exp(-2.6*dt));F.p.addScaledVector(F.v,dt);_b.copy(F.p).sub(tip);if(_b.lengthSq()<1e-8)_b.set(0,-1,0);_b.normalize();_c.copy(tip).addScaledVector(_b,L);F.v.addScaledVector(_a.copy(_c).sub(F.p),dt?.55/Math.max(dt,.012):0);F.p.copy(_c);
      /* long side along the swing, printed side toward us */
_a.set(Math.sin(F.yaw),0,Math.cos(F.yaw));_a.addScaledVector(_b,-_a.dot(_b)).normalize();_c.crossVectors(_a,_b);_m.makeBasis(_c,_a,_b);F.q.setFromRotationMatrix(_m);const sp=clamp(F.v.dot(_a)*.22,-.5,.5);F.curl[0]=damp(F.curl[0],-sp,14,dt);F.curl[1]=damp(F.curl[1],clamp(F.v.x*.10,-.3,.3),10,dt)}
    else{/* a card falls in swings, from side to side */const f=smooth(.0,.45,F.t);F.v.x*=Math.exp(-1.5*dt);F.v.z*=Math.exp(-1.5*dt);F.v.y=lerp(F.v.y-7.5*dt,-.62,damp(0,1,3.2,dt)*f);F.ph+=dt*5.2;const s=Math.cos(F.ph)*.55*f;F.p.x+=(F.v.x+Math.cos(F.yaw)*s)*dt;F.p.z+=(F.v.z-Math.sin(F.yaw)*s)*dt;F.p.y+=(F.v.y-Math.abs(Math.sin(F.ph))*.12)*dt;F.yaw+=F.spin*dt;
      const gy=mound(F.p.x,F.p.z),low=smooth(.22,.0,F.p.y-gy),r=Math.hypot(F.p.x*.8,F.p.z);if(r>1.35){F.p.x*=1.35/r;F.p.z*=1.35/r}_e.set(lerp(.35*Math.sin(F.ph*.7),0,low),F.yaw,lerp(-Math.sin(F.ph)*.75,0,low),'YXZ');_q.setFromEuler(_e);F.q.slerp(_q,clamp(dt*9));F.curl[0]=damp(F.curl[0],.12*Math.sin(F.ph),6,dt);F.curl[2]=damp(F.curl[2],.16,4,dt);
      if(F.p.y<gy+.012){F.p.y=gy+.012;return rest()}}
    one.position.copy(F.p);one.quaternion.copy(F.q);ou.setXYZ(0,...F.curl);ou.needsUpdate=true}

  /* ---- the bird ---- */
  const h={box,scene,cam,v:null,live:false,eye:null,fill,T,own:-1},B={x:-.05,z:-.18,h:.35,y:0},act={k:'rest',t:0,d:1.6,i:-1,n:0},P0=VU.pose(),P1=VU.pose(),P2=VU.pose(),P3=VU.pose(),tip=V();h.B=B;h.act=act;h.board=L;let want=-1,look=0,lookV=0,lookP=0,px=null,py=0,hot=-1,clock=0,wing=0;
  VU.loadVulture().then(k=>{const v=new VU.Vulture(k,{lod:quality.pocket>1?2:quality.tier>=2?0:1,shadow:true,a2c:true,env:1.1});scene.add(v);h.v=v;h.view.done=false});
  const go=(k,d)=>{act.k=k;act.t=0;act.d=d};
  function choose(){let best=-1,bs=1e9;for(let n=0;n<14&&T.length;n++){const i=want>=0?want:Math.floor(Math.random()*T.length),q=T[i];if(q.away||i===act.last&&want<0&&T.length>1)continue;const dx=q.x-B.x,dz=q.z-B.z,l=Math.hypot(dx,dz)||1,a=Math.atan2(dx,dz),tx=q.x-dx/l*REACH,tz=q.z-dz/l*REACH,s=Math.hypot(tx-B.x,tz-B.z)+Math.max(0,Math.abs(a)-1.5)*1.6+/* on a narrow screen it stays near the middle */Math.max(0,Math.hypot(tx*(h.small?1.3:.8),tz+.1)-(h.small?.30:.62))*(h.small?14:5)+Math.random()*.5;if(s<bs){bs=s;best=i;Object.assign(act,{i,tx,tz,ta:a})}if(want>=0)break}want=-1;return best}
  function begin(){const i=choose();if(i<0){act.i=-1;return go('rest',rnd(2,4))}act.last=i;act.x0=B.x;act.z0=B.z;act.h0=B.h;const l=Math.hypot(act.tx-B.x,act.tz-B.z),t=Math.abs(wrap(act.ta-B.h));act.n=Math.max(1,Math.ceil(l/.36),Math.ceil(t/1.1));go('hop',act.n*.42)}
  function step(dt,t){const u=act.t+=dt,k=clamp(u/act.d);B.y=0;let down=0,jaw=0,hop=0,shake=0,toss=0,q=act.i>=0?T[act.i]:null;
    if(act.k==='rest'){if(queue.length&&F.i<0){fall(add(queue.shift(),false))}if(u>act.d||want>=0&&u>.35){if(F.i<0||F.mode!=='air')begin()}}
    else if(act.k==='hop'){const g=k*act.n,n=Math.min(act.n-1,Math.floor(g)),c=g-n,e=smooth(.12,.80,c),s=(n+e)/act.n;B.x=lerp(act.x0,act.tx,s);B.z=lerp(act.z0,act.tz,s);B.h=act.h0+wrap(act.ta-act.h0)*s;const j=clamp((c-.14)/.62);B.y=Math.sin(j*Math.PI)*.075;hop=Math.sin(clamp(c*1.15)*Math.PI);if(k>=1){B.h=act.ta;go('stoop',.62)}}
    else if(act.k==='stoop'){down=smooth(0,.8,k);jaw=smooth(.2,.55,k)*(1-smooth(.82,.95,k));if(k>=1){if(F.i>=0){go('rest',1);return{down,jaw,hop,shake,toss}}lift(act.i);F.mode='beak';F.p.set(q.x,mound(q.x,q.z)+.02,q.z);F.v.set(0,0,0);F.yaw=B.h;F.curl=[...q.curl];act.kind=Math.random();go('up',.55)}}
    else if(act.k==='up'){down=1-smooth(0,1,k);if(k>=1)go('shake',act.kind<.25?.7:rnd(1.3,2.3))}
    else if(act.k==='shake'){shake=smooth(0,.12,k)*(1-smooth(.86,1,k));if(k>=1){act.dir=rnd(-1,1);go(act.kind<.25?'bow':'toss',act.kind<.25?.8:.62)}}
    else if(act.k==='bow'){down=smooth(0,.5,k)*(1-smooth(.62,1,k))*.8;if(k>.5&&F.mode==='beak')release(_a.set(rnd(-.3,.3),0,.2),rnd(-1,1));if(k>=1)go('rest',rnd(1.2,2.6))}
    else if(act.k==='toss'){toss=k;if(k>.52&&F.mode==='beak'){const a=B.h+act.dir*1.1,s=rnd(.5,1.15);release(_a.set(Math.sin(a)*s,rnd(1.5,2.3),Math.cos(a)*s),rnd(-3.4,3.4))}if(k>=1)go('rest',rnd(1.6,3.2))}
    return{down,jaw,hop,shake,toss}}
  /** A ticket comes in from above, or from where the visitor let go of it. */
  function fall(i,from){lift(i);const q=T[i];F.p.copy(from||_a.set(q.x*.7+rnd(-.3,.3),2.1,q.z*.7));F.yaw=q.yaw;F.q.setFromEuler(_e.set(.5,F.yaw,.3,'YXZ'));F.curl=[0,0,0];release(from?_a.set((.30-from.x)*.95,.55,(.62-from.z)*.95):_a.set(0,-.2,0),from?2.2:rnd(-1.6,1.6));return i}
  h.drop=(f,from)=>{for(let i=queue.length-1;i>=0;i--)if(queue[i].n===f.n)queue.splice(i,1);if(T.some(q=>q.f.n===f.n))return -1;const i=add(f,true);h.own=i;act.fresh=true;if(F.i>=0){T[F.i].away=false;put(F.i);one.visible=false;F.i=-1}if(act.k!=='hop')go('rest',9);act.i=-1;fall(i,from||V(-1.15,1.25,1.05));h.next=i;return i};
  h.call=i=>{want=i};
  box.addEventListener('pointermove',e=>{const r=box.getBoundingClientRect();px=e.clientX-r.left;py=e.clientY-r.top;h.touch=e.pointerType!=='mouse'});box.addEventListener('pointerdown',e=>{const r=box.getBoundingClientRect();px=e.clientX-r.left;py=e.clientY-r.top;h.touch=e.pointerType!=='mouse';h.pt=clock});box.addEventListener('pointerleave',()=>{px=null});
  box.addEventListener('click',()=>{if(hot>=0&&!T[hot].away)want=hot});
  const under=(w,hh)=>{if(px===null||!T.length)return-1;_a.set(px/w*2-1,1-py/hh*2,.5).unproject(cam).sub(cam.position).normalize();let x=0,z=0;for(let n=0,y=Hm*.5;n<4;n++){const k=(y-cam.position.y)/_a.y;if(k<0)return-1;x=cam.position.x+_a.x*k;z=cam.position.z+_a.z*k;y=mound(x,z)}let b=-1,by=-1;T.forEach((q,i)=>{if(q.away)return;const dx=x-q.x,dz=z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<TW*.56&&Math.abs(lz)<TH*.54&&q.y>by){by=q.y;b=i}});return b};

  /* ---- the tag on its wing, like the ones researchers put on real vultures. It has the number of somebody who booked before you ---- */
  const tc=document.createElement('canvas');tc.width=256;tc.height=150;const tt=new THREE.CanvasTexture(tc);tt.colorSpace=THREE.SRGBColorSpace;tt.anisotropy=8;const tagG=(()=>{const g=new THREE.PlaneGeometry(.118,.069,6,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-1.6*p.getX(i)*p.getX(i));g.computeVertexNormals();return g})(),tagM=new THREE.MeshStandardMaterial({map:tt,roughness:.55,side:THREE.DoubleSide,envMapIntensity:.7}),tags=[0,1].map(()=>{const m=new THREE.Mesh(tagG,tagM);m.castShadow=true;m.visible=false;scene.add(m);return m});
  h.number=n=>{const g=tc.getContext('2d');g.fillStyle='#efeee8';g.fillRect(0,0,256,150);g.fillStyle='#111';g.font='700 78px "IBM Plex Mono",monospace';g.textAlign='center';g.fillText(String(n).slice(-5),128,102);g.beginPath();g.arc(20,20,7,0,7);g.arc(236,20,7,0,7);g.fill();tt.needsUpdate=true;h.tagged=!!n};
  const w0=V(),w1=V(),out=V(),fw=V(),tb=new THREE.Matrix4();
  function wear(){tags.forEach((m,k)=>{m.visible=!!h.tagged;if(!h.tagged)return;const s=k?-1:1,b=VU.B.side[k];h.v.bone(b+1,w0);h.v.bone(b+2,w1);out.set(Math.cos(B.h)*s,.10,-Math.sin(B.h)*s).normalize();fw.copy(w1).sub(w0).normalize();fw.addScaledVector(out,-fw.dot(out)).normalize();up1.crossVectors(out,fw).normalize();if(up1.y<0){up1.negate();fw.negate()}tb.makeBasis(fw,up1,out);m.quaternion.setFromRotationMatrix(tb);m.position.copy(w0).lerp(w1,h.tagAt?h.tagAt[0]:.62).addScaledVector(out,h.tagAt?h.tagAt[1]:.052).addScaledVector(up1,h.tagAt?h.tagAt[2]:-.03)})}
  /* ---- where we stand. heap: the top of the page. near0 to near3: between the pages of the form, one step closer each time ---- */
  const SHOT={heap:(a)=>a>1.15?{p:[0,.92,4.25],l:[0,.875,0],f:Math.max(24,2*Math.atan(.452/a)*180/Math.PI),sx:.205,sy:0}:{p:[0,.98,Math.max(3.1,1.80/(.536*a)-1.15)],l:[0,.76,0],f:30,sx:0,sy:0,small:true},
    near0:a=>a>1.15?{p:[1.0,.95,5.4],l:[0,.62,0],f:26}:{p:[.35,.98,Math.max(5.2,1.86/(.4617*a)-1.15)],l:[0,.74,0],f:26,small:true},near1:()=>({p:[.62,.90,3.3],l:[0,.66,0],f:26}),near2:()=>({p:[.28,.98,1.95],l:[0,.86,0],f:25}),near3:()=>({p:[.035,.955,1.10],l:[0,.945,.12],f:21})};
  h.shot='heap';h.modal=false;h.hold=false;h.frames=0;
  /** Change the view. Between the pages the bird stands still and looks at you. */
  h.to=k=>{h.shot=k;const still=k!=='heap';if(still!==!!h.still){h.still=still;if(still){if(F.i>=0){T[F.i].away=false;put(F.i);one.visible=false;F.i=-1;F.mode=''}h.back=[B.x,B.z,B.h];B.x=B.z=0;B.h=.12;B.y=0;act.i=-1;go('rest',1e9)}else{go('rest',1.2);act.i=-1}}sign.visible=glow.visible=!still||k==='near0';h.view&&h.view.size()};
  h.view=show(box,{scene,cam,get modal(){return h.modal},hold:()=>h.hold,cap:()=>quality.by(9e5,6e5,3.8e5,[8e5,1.4e6,2.4e6,4e6][quality.tier]),post:{ao:.8,aoR:.16,bloom:.16,threshold:1.0,expo:1.12,con:.12,vig:.30},
   size(w,hh){const q=SHOT[h.shot](w/hh);h.small=!!q.small;const up2=Hm-.229;q.p[1]+=up2;q.l[1]+=up2;sign.scale.setScalar(q.small?.64:1);sign.position.y=(q.small?1.33:1.47)+up2;cam.fov=q.f;cam.position.set(...q.p);cam.lookAt(...q.l);if(q.sx||q.sy)cam.setViewOffset(w,hh,-w*(q.sx||0),hh*(q.sy||0),w,hh);else cam.clearViewOffset();h.eye=h.still?[...q.p]:null},frame(t,dt){clock=t;h.frames++;if(L.tick(performance.now()/1000))bt.needsUpdate=true;if(!h.v)return;h.live=true;const w=h.view.w,hh=h.view.h;
    if(h.touch&&px!==null&&t-(h.pt||0)>4)px=null;
    const s=step(dt,t),q=act.i>=0?T[act.i]:null;VU.resting(t,3,P0);
    /* where it looks: the ticket in the air, the one it is going for, whoever is pointing, or what it has been waiting for */
    let ex=null,ey=.5,ez=0;if(F.i>=0&&F.mode==='air'){ex=F.p.x;ey=F.p.y;ez=F.p.z}else if((act.k==='hop'||act.k==='stoop')&&q){ex=q.x;ey=0;ez=q.z}else if(act.k==='rest'){if(hot>=0){ex=T[hot].x;ey=0;ez=T[hot].z}else if(h.eye){ex=h.eye[0];ey=h.eye[1];ez=h.eye[2]}}
    if(ex!==null){const ty=clamp(wrap(Math.atan2(ex-B.x,ez-B.z)-B.h),-1.8,1.8),d=Math.hypot(ex-B.x,ez-B.z),tp=clamp(Math.atan2(ey-(h.still?.86:.62)-mound(B.x,B.z),d),-.9,.6);if(Math.abs(ty-look)>.10)look=ty;lookP=damp(lookP,tp,7,dt);lookV=damp(lookV,look,12,dt);wing=damp(wing,1,8,dt)}else wing=damp(wing,0,4,dt);
    P0.headYaw=lerp(P0.headYaw,lookV*.66,wing);P0.neckYaw=lerp(P0.neckYaw,lookV*.34,wing);P0.headPitch+=lookP*.62*wing;
    /* a hop: a small crouch, and the wings help */
    if(s.hop>0){VU.mixPose(P0,VU.FLARE,s.hop*.20,P2);P2.foot=P0.foot.map(f=>[...f]);VU.mixPose(P2,P2,0,P0)}
    if(s.shake>0){const a=Math.sin(t*15.5)*s.shake;P0.neckYaw+=a*.34;P0.headYaw=P0.headYaw*(1-s.shake)+a*.30;P0.headRoll=a*.35;P0.neck[1]-=.25*s.shake;P0.neck[2]-=.2*s.shake;P0.fold=1-.10*s.shake*Math.abs(a);P0.lift+=.10*s.shake;P0.jaw=0}
    if(s.toss>0){const b=smooth(0,.38,s.toss)*(1-smooth(.42,.62,s.toss)),f=smooth(.42,.60,s.toss)*(1-smooth(.7,1,s.toss));P0.neck[1]-=.45*b;P0.neck[2]-=.55*b;P0.headPitch+=-.55*b+.75*f;P0.neck[2]+=.30*f;P0.pitch+=.10*f-.08*b;P0.neckYaw+=(act.dir||0)*.4*(b+f);P0.jaw=.5*smooth(.48,.54,s.toss)*(1-smooth(.75,.95,s.toss));P0.fold=1-.22*f;P0.lift+=.28*f}
    const v=h.v;v.position.set(B.x,FOOT+B.y+mound(B.x,B.z)-.004,B.z);v.rotation.set(0,B.h,0);
    if(s.down>0&&q){VU.mixPose(VU.GRAB,VU.GRAB,0,P1);const over=(1-smooth(.6,1,s.down))*.05;VU.aimBeak(P1,.012+over-FOOT+mound(q.x,q.z)-mound(B.x,B.z),Math.max(.5,Math.min(.68,Math.hypot((act.k==='stoop'?q.x:B.x+Math.sin(B.h)*REACH)-B.x,(act.k==='stoop'?q.z:B.z+Math.cos(B.h)*REACH)-B.z))));P1.jaw=s.jaw*.45;P1.breath=P0.breath;VU.mixPose(P0,P1,s.down,P3);v.apply(P3,t,.006)}else v.apply(P0,t,.006);
    v.updateMatrixWorld(true);v.tip(tip);fly(dt,tip);wear();
    /* its own ticket has just landed: it goes straight for it */
    if(h.next!=null&&F.i<0&&!T[h.next].away){want=h.next;h.next=null;if(act.k==='rest')act.t=Math.max(act.t,1)}
    /* point at a ticket to read it, press to send the bird to it */
    cam.updateMatrixWorld();hot=h.still?-1:under(w,hh);box.style.cursor=hot>=0?'pointer':'';const i=hot;
    if(i>=0){const q=T[i],f=q.f,k=f.n+'/'+(q.mine?1:0);if(tag.dataset.k!==k){tag.dataset.k=k;tag.innerHTML=`<b${q.mine?' class="you"':''}>${q.mine?'This one is yours':numberOf(f)}</b><span>Remembered ${ago(f.t)}</span>${window.efStations?`<span>To be eaten in ${window.efStations[f.s].n}</span>`:''}`}
      _a.set(q.x,mound(q.x,q.z)+.01,q.z).project(cam);const x=(_a.x*.5+.5)*w,y=(.5-_a.y*.5)*hh,tw=tag.offsetWidth,th=tag.offsetHeight,X=Math.round(clamp(x-tw/2,8,w-tw-8)),Y=Math.round(clamp(y-th-46,8,hh-th-8)),sx=clamp(x,X+8,X+tw-8),sy=Y+th,len=Math.hypot(x-sx,y-sy);tag.style.transform=`translate(${X}px,${Y}px)`;line.style.transform=`translate(${sx}px,${sy}px) rotate(${Math.atan2(y-sy,x-sx)}rad) scaleX(${len<6?0:len})`;line.classList.toggle('you',!!q.mine)}
    tag.classList.toggle('on',i>=0);line.classList.toggle('on',i>=0);
    /* where its words go */if(h.onhead&&!h.still){v.bone(VU.B.head,_a);_a.y+=.05;_a.project(cam);v.bone(VU.B.tail,_b).project(cam);h.onhead((_a.x*.5+.5)*w,(.5-_a.y*.5)*hh,_a.x-_b.x>.03)}}});
  return h}

