/* Eternal Flight: the feathers people gave.
   One vulture has 72 long feathers: thirty in each wing and twelve in the tail. Each belongs to one person, and the 73rd person takes the place of the first.
   A real feather keeps a record of how it grew, as faint bars across it. Here the bars come from how a hand moved while signing: wide where it was quick, close together where it was slow. */
import * as THREE from 'three';
import * as VU from './vulture.js';
import {quality,clamp,lerp,smooth} from './gfx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4();
export const SEATS=72,BARS=48;const ROWS=SEATS+2,W=128;
/** Extra rows: a feather on its way to the bird, and one that is falling. */
export const NEW=SEATS,OLD=SEATS+1;
/* the order in which seats are filled: wing tips first, then the tail from the middle out, then the rest of the wing toward the body */
export const ORDER=(()=>{const o=[];for(let i=9;i>=0;i--)o.push(36+i,67+i);for(let i=0;i<6;i++)o.push(29-i,30+i);for(let i=10;i<30;i++)o.push(36+i,67+i);return o})();
const SEAT=new Map(ORDER.map((b,i)=>[b,i]));
/** Which seat donor n sits in. */
export const seatOf=n=>(n-1)%SEATS;
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
/** Where on the bird a seat is, in words. */
export const place=i=>{const b=ORDER[i];if(b<36)return`tail, ${nth(b-23)} from the ${'right'}`;const left=b<67,k=b-(left?36:67),a=k<10?10-k:k+1;return`${left?'left':'right'} wing, ${nth(a)} from the tip`};

/* ---- how a hand moved, as numbers ---- */
/** pts: [x,y,ms,pen] in page pixels. Keeps the speeds and the trembling, and nothing about the shape. */
export function handOf(pts){const seg=[];let T=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(b[3]!==a[3])continue;const dt=clamp(b[2]-a[2],1,400),d=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([T,T+dt,d/dt]);T+=dt}
  if(T<300||seg.length<6)return null;const v=new Array(BARS).fill(0),w=T/BARS;for(const[a,b,s]of seg)for(let k=Math.floor(a/w);k<BARS&&k*w<b;k++){const o=Math.min(b,(k+1)*w)-Math.max(a,k*w);if(o>0)v[k]+=s*o/w}
  const so=[...v].sort((a,b)=>a-b),hi=so[Math.floor(BARS*.92)]||1e-6,r=v.map(x=>Math.round(clamp(Math.pow(x/hi,.8))*35));
  /* trembling: how much longer the line is than the same line smoothed */
  let raw=0,sm=0;const q=pts.map((p,i)=>{let x=0,y=0,n=0;for(let k=-3;k<=3;k++){const o=pts[i+k];if(o&&o[3]===p[3]){x+=o[0];y+=o[1];n++}}return[x/n,y/n]});for(let i=1;i<pts.length;i++)if(pts[i][3]===pts[i-1][3]){raw+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);sm+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])}
  const j=Math.round(clamp((raw/Math.max(sm,1)-1)*3.2)*100);return new Set(r).size<3?null:{r:r.map(x=>x.toString(36)).join(''),j,d:Math.round(clamp(T,150,600000))}}
const speeds=f=>f.spare?new Array(BARS).fill(f.v):[...f.r].map(c=>parseInt(c,36)/35);

/* ---- spares ----
   Hunger broke this bird's own feathers. Where nobody has given yet, a clear spare is joined to the broken stump to keep it in the air. (Falconers mend a hawk the same way.)
   Spares do not hold for long: every half minute one drops and another is put in. When a person gives, the spare falls and a real feather grows.
   They are worked out from the clock, so everyone sees the same ones and nothing about them is stored. */
const TURN=30000;
export const spareAt=(i,now=Date.now())=>{const k0=Math.floor(now/TURN),k=k0-(((k0-i*5)%SEATS)+SEATS)%SEATS;return{spare:true,k,t:k*TURN,v:.5,j:0}};
const same=(a,b)=>a&&b&&(a.spare?a.k===b.k&&!!b.spare:!b.spare&&a.n===b.n);/* the freshness of a spare: joined to its stump, or falling without it */
const JOINED=-1,LOOSE=-2;
/** One row of the picture that every feather reads: bars, and speed. */
function barRow(f,out,o){const v=speeds(f),at=t=>{const x=clamp(t)*(BARS-1),i=Math.floor(x);return lerp(v[i],v[Math.min(BARS-1,i+1)],x-i)};let ph=0;for(let x=0;x<W;x++){const s=at(x/(W-1));ph+=10.5/W/(.34+1.25*s);const b=.5+.5*Math.sin(ph*Math.PI*2);out[o+x*4]=255*Math.pow(b,.75);out[o+x*4+1]=255*s}}

/* ---- the surface: thin enough for light to come through ---- */
function surface(k){
  const bars=new THREE.DataTexture(new Uint8Array(W*ROWS*4),W,ROWS);bars.minFilter=bars.magFilter=THREE.LinearFilter;bars.needsUpdate=true;
  /* two texels per feather: [length grown, given 0..1, freshness (below zero: a spare), width opened], [pointed at, trembling, mine, seen] */
  const state=new THREE.DataTexture(new Float32Array(2*ROWS*4),2,ROWS,THREE.RGBAFormat,THREE.FloatType);state.needsUpdate=true;
  const U={uFlex:{value:0},uFold:{value:0},uWind:{value:0},uTime:{value:0},uBars:{value:bars},uState:{value:state},uSun:{value:V(0,1,0)},uShow:{value:1},uGhost:{value:1},uDense:{value:1},uPale:{value:new THREE.Color(0xf2ece0)},uRed:{value:new THREE.Color(0xe0453c)}};
  const m=new THREE.MeshStandardMaterial({map:k.map,vertexColors:true,side:THREE.DoubleSide,roughness:.55,transparent:true,depthWrite:false,envMapIntensity:.55});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);VU.FLEXV(s);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aSeat,aRoot;uniform sampler2D uState;varying vec3 vSeat;varying vec4 vA,vB;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vSeat=aSeat;int row=int(aSeat.x+.5);vA=texelFetch(uState,ivec2(0,row),0);vB=texelFetch(uState,ivec2(1,row),0);')
      .replace('#include <skinning_vertex>','{vec3 d=transformed-aRoot;transformed=aRoot+d*mix(.02,1.,vA.x);}\n#include <skinning_vertex>');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSeat;varying vec4 vA,vB;uniform sampler2D uBars;uniform vec3 uSun,uPale,uRed;uniform float uShow,uGhost,uDense;\nfloat h1(float x){return fract(sin(x*91.7)*4375.85);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}')
      .replace('#include <color_fragment>','')
      .replace('#include <alphatest_fragment>',`float cov=clamp((diffuseColor.a-.34)/max(fwidth(diffuseColor.a),.02)+.5,0.,1.),along=vSeat.y,side=abs(vSeat.z),seat=vSeat.x;
        float spare=step(vA.z,-.5),fresh=max(vA.z,0.);vec3 own=diffuseColor.rgb;
        /* the vane opens from the shaft outward, and trembling leaves splits along its edge */
        cov*=1.-smoothstep(vA.w-.12,vA.w+.001,side*.94);
        float split=n1(along*(26.+30.*vB.y)-side*3.+seat*7.3+sign(vSeat.z)*31.);cov*=1.-smoothstep(.0,.08,side-1.+vB.y*.62*smoothstep(.55,.95,split));
        if(cov<.01||vB.w<.002)discard;
        float at=clamp(along-side*.10,0.,1.);vec2 bs=texture2D(uBars,vec2(at,(seat+.5)/${ROWS}.)).rg;
        float shaft=1.-smoothstep(.015,.075+.05*(1.-along),side),edge=smoothstep(.80,.97,side)+smoothstep(.93,.99,along);
        float grain=.75+dot(diffuseColor.rgb,vec3(.5));float bar=bs.r;
        vec3 pale=uPale*mix(.50,.92,bar)*grain;float blood=fresh*(1.-smoothstep(.45,.98,along))*(.30+shaft*.7);
        pale=mix(pale,uRed*1.15,clamp(blood*1.2,0.,1.));
        float given=mix(.045,.235,bar)+shaft*.24+edge*.06+blood*.34+vB.x*mix(.10,.40,bar)+vB.z*mix(.04,.16,bar);
        float ghost=(.006+shaft*.085+edge*.030)*uGhost+vB.x*.12;
        given*=(seat<19.5||seat>71.5?1.:.58)*uDense;diffuseColor.rgb=mix(uPale*.8,pale,vA.y);diffuseColor.a=cov*clamp(mix(ghost,given,vA.y),0.,.96);
        /* a spare: the bird's own broken stump, then a clear blank feather joined to its shaft */
        if(spare>.5){float brk=.30+.10*n1(side*8.*sign(vSeat.z)+seat*11.3);
          if(along<brk){if(vA.z<-1.5)discard;diffuseColor.rgb=own;diffuseColor.a=cov*.94;}
          else{float vane=smoothstep(brk+.015,brk+.03,along);diffuseColor.rgb=mix(uPale,vec3(.80,.93,1.),.6);diffuseColor.a=cov*vA.y*clamp((max(shaft,vane)*.030+shaft*.34+vane*edge*.17+vB.x*vane*.22)*uDense,0.,.8);}}
        diffuseColor.a*=vB.w*(seat>71.5?1.:uShow);`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        {/* light coming through from the far side */float tr=clamp(dot(-normal,uSun),0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*(tr*.80+.14)*mix(vec3(1.),vec3(1.12,1.0,.86),tr);reflectedLight.directDiffuse+=diffuseColor.rgb*(vB.x*.45+vB.z*.18);}`)};
  m.customProgramCacheKey=()=>'given';return{m,U,bars,state}}

const _m=M(),_a=V(),_b=V(),_q=new THREE.Quaternion(),_r=new THREE.Quaternion(),_s=V();
/** Puts the given feathers on a Vulture made with {given:true}. */
export class Plumage{
  constructor(v){this.v=v;const k=v.kit;this.k=k;this.s=surface(k);this.rec=[];const F=k.F;
    for(let o=0;o<F.length;o+=VU.REC)if(F[o]<=4){const i=SEAT.get(F[o+19]);this.rec[i]=o}
    this.geo=k.given||(k.given=[]);this.mesh=v.mk(this.build(v.lod),this.s.m);this.mesh.castShadow=this.mesh.receiveShadow=false;this.mesh.renderOrder=2;
    this.at=new Array(SEATS).fill(null);this.wait=[];this.cur=null;this.fresh=new Float32Array(ROWS);for(let i=0;i<ROWS;i++)this.st(i,1,0,0,1,0,0,0,i<SEATS?1:0);
    const lod=v.setLod.bind(v);v.setLod=l=>{lod(l);this.mesh.geometry=this.build(l)};
    const ap=v.apply.bind(v);v.apply=(p,t,w)=>{ap(p,t,w);const U=v.mats.U,D=this.s.U;D.uFlex.value=U.uFlex.value;D.uWind.value=U.uWind.value;D.uFold.value=U.uFold.value;D.uTime.value=U.uTime.value;return v}}
  build(l){const F=this.k.F,g=Math.min(l,1);return this.geo[g]||(this.geo[g]=VU.buildFeathers(F,g,o=>F[o]<=4,o=>SEAT.get(F[o+19])))}
  st(i,...a){const d=this.s.state.image.data;for(let k=0;k<8;k++)if(a[k]!=null)d[i*8+k]=a[k];this.s.state.needsUpdate=true}
  get(i,k){return this.s.state.image.data[i*8+k]}
  bars(i,f){barRow(f,this.s.bars.image.data,i*W*4);this.s.bars.needsUpdate=true;this.st(i,null,null,null,null,null,f.j/100)}
  /** The whole bird at once. mine: this visitor's own number. */
  wear(feathers,total,mine,quiet){const now=Date.now(),want=new Array(SEATS).fill(null);feathers.forEach(f=>want[seatOf(f.n)]=f);this.total=total;this.mine=mine;if(quiet){this.wait=[];this.stop()}
    for(let i=0;i<SEATS;i++){const f=want[i]||spareAt(i,now),busy=this.cur&&this.cur.i===i||this.wait.some(w=>w.i===i);
      if(busy){for(const w of[this.cur,...this.wait])if(w&&w.i===i&&!w.grown)w.next=f;continue}
      if(!quiet&&this.live&&this.at[i]&&!same(this.at[i],f)&&this.wait.length<3)this.wait.push({i,next:f,t:0});else this.put(f,total,mine,i)}}
  put(f,total,mine,i=seatOf(f.n)){this.at[i]=f;this.bars(i,f);if(f.spare)this.st(i,1,1,JOINED,1,null,0,0,1);else this.st(i,1,1,f.n===mine?3:clamp(1-(total-f.n)/7),1,null,null,f.n===mine?1:0,1);return i}
  /** Changes the spares one by one, and shows a feather that has just arrived. Call it every frame. scene: where a falling feather may be drawn. */
  turn(dt,scene){this.live=true;const k=Math.floor(Date.now()/TURN);
    if(this.tick!==k){const i=k*29%SEATS,a=this.at[i];if(this.tick!==undefined&&a&&a.spare&&!this.wait.some(w=>w.i===i))this.wait.push({i,next:spareAt(i),t:0});this.tick=k}
    if(!this.cur){const w=this.cur=this.wait.shift()||null;if(!w)return;const old=this.at[w.i];
      if(scene&&old){this.bars(OLD,old);this.st(OLD,1,1,old.spare?LOOSE:0,1,.2,null,0,1);w.fall=this.loose(w.i,OLD);w.from=this.matrix(w.i);w.scene=scene;scene.add(w.fall);this.st(w.i,1,0,old.spare?JOINED:0,1)}}
    const w=this.cur,i=w.i;w.t+=dt;
    if(!w.fall&&!w.grown)this.st(i,1,1-smooth(0,1.1,w.t));
    if(w.t>1.5&&!w.grown){w.grown=true;this.put(w.next,this.total,this.mine,i)}
    if(w.grown){const g=smooth(1.5,4.2,w.t);if(w.next.spare)this.st(i,1,g);else this.st(i,.12+.88*g,null,null,smooth(.15,1,g))}
    if(w.fall){const u=clamp(w.t/5),e=u*u*(1.6-.6*u),d=i%2?1:-1,sw=Math.sin(w.t*2.3)*(1-Math.exp(-w.t*1.4));w.from.decompose(_a,_q,_s);_a.x+=sw*.11;_a.y-=e*2.3;_a.z-=e*.55;
      _q.premultiply(_r.setFromAxisAngle(_b.set(0,1,0),w.t*.30*d)).multiply(_r.setFromAxisAngle(_b.set(1,0,0),sw*.75));w.fall.matrix.compose(_a,_q,_s);w.fall.matrixWorldNeedsUpdate=true;this.st(OLD,null,null,null,null,null,null,null,1-smooth(.78,1,u))}
    if(w.t>5)this.stop()}
  stop(){const w=this.cur;if(!w)return;this.put(w.next,this.total,this.mine,w.i);if(w.fall){w.scene.remove(w.fall);w.fall.geometry.dispose()}this.cur=null}
  /** Where a seat's feather is in the world: x along the shaft, y up through the vane. */
  matrix(i,out=M()){const o=this.rec[i],F=this.k.F,b=F[o+19],now=this.v.now;_m.fromArray(now,b*16).multiply(VU.INV[b]);out.compose(_a.set(F[o+1],F[o+2],F[o+3]),_q.set(F[o+4],F[o+5],F[o+6],F[o+7]),_s.set(1,1,1));return out.premultiply(_m).premultiply(this.v.matrixWorld)}
  size(i){return this.k.F[this.rec[i]+8]}
  /** One loose feather lying along x with its root at 0, drawn with row r. */
  loose(i,r){const F=this.k.F.slice(this.rec[i],this.rec[i]+VU.REC);F[1]=F[2]=F[3]=F[4]=F[5]=F[6]=0;F[7]=1;const g=VU.buildFeathers(F,0,null,()=>r);g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');const m=new THREE.Mesh(g,this.s.m);m.frustumCulled=false;m.renderOrder=3;m.matrixAutoUpdate=false;return m}
  /** Which feather is under a point on screen. x,y in pixels of a w by h picture. */
  pick(x,y,cam,w,h,reach=16){let best=-1,bd=reach;const pt=(v)=>{v.project(cam);return[(v.x*.5+.5)*w,(.5-v.y*.5)*h]};
    for(let i=0;i<SEATS;i++){this.matrix(i,_pm);const L=this.size(i),A=pt(_b.set(L*.12,0,0).applyMatrix4(_pm)),B=pt(_b.set(L*.98,0,0).applyMatrix4(_pm)),dx=B[0]-A[0],dy=B[1]-A[1],t=clamp(((x-A[0])*dx+(y-A[1])*dy)/(dx*dx+dy*dy||1)),d=Math.hypot(x-A[0]-dx*t,y-A[1]-dy*t);if(d<bd){bd=d;best=i}}return best}
  /** Lights one feather, dims the light on the rest. */
  point(i,dt){for(let k=0;k<SEATS;k++){const v=this.get(k,4),to=k===i?1:0;if(Math.abs(v-to)>.004)this.st(k,null,null,null,null,lerp(v,to,1-Math.exp(-12*dt)))}}
  sun(dir,cam){this.s.U.uSun.value.copy(dir).transformDirection(cam.matrixWorldInverse)}
}
const _pm=M();
/** Wings held open to the sun, as vultures do after a cold night. */
export const SUNNING=VU.pose({...VU.STAND,pitch:.80,fold:.05,lift:.02,mid:-.10,tip:-.12,sweep:.02,twist:.18,fan:1,tailFan:.55,tailPitch:.30,neck:[1.0,1.3,1.0,.5],headPitch:-.12});
