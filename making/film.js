/* The advert. The same valley as the flight, filmed. Every picture is a plain function of time, so any moment can be drawn alone.
   F.scene(name) prepares a scene, F.at(t) draws the moment t of it. */
import * as THREE from 'three';
import {start} from '../game.js';
import {Cast} from '../folk.js';
import {still,idle,walk,gaze,blend} from '../people.js';
import {quality,clamp,lerp,smooth,seg} from '../gfx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
/* the same dice every time */
let seed=1;const dice=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};Math.random=dice;
const film={sr:20,sc:V(),move(){},act(){},view(){},
  shade(sun,W,renderer){const s=this.sr,c=this.sc,m=sun.shadow.mapSize.x,cam=sun.shadow.camera;if(cam.right!==s){Object.assign(cam,{left:-s,right:s,top:s,bottom:-s,near:40,far:620});cam.updateProjectionMatrix()}
    sun.shadow.normalBias=s<30?.03:.2;sun.shadow.bias=s<30?-.0002:-.0005;const S=W.uSun.value;sun.target.position.copy(c);sun.position.copy(c).addScaledVector(S,320);sun.target.updateMatrixWorld();sun.updateMatrixWorld();W.uSC.value.set(c.x,c.z);W.uSR.value=s;renderer.shadowMap.needsUpdate=true}};
/* the town clock says 4.20 pm, and blinking follows the film's time, not the computer's */
const RD=Date;window.Date=class extends RD{constructor(...a){a.length?super(...a):super(2034,0,6,16,20)}};
await start({screen:document.querySelector('.g-screen'),isActive:()=>true,film});
const G=window.efGame,{VU,bird,rig,B,people,crowd,scene,cam,W,height,places:{PLAZA,CLINIC},PS:K,BS}=G,SUN=W.uSun.value,D=V(.62,0,-.38).normalize(),FACE=Math.atan2(D.x,D.z),R=V(-Math.cos(FACE),0,Math.sin(FACE));
/* an hour before sunset: the sun lower and warmer than in the flight */
SUN.set(-.62,.335,.38).normalize();G.SUNC.setRGB(1,.80,.55);G.sun.color.copy(G.SUNC);G.sun.intensity=4.9;G.hemi.intensity=1.15;
/* a finer shadow than the game keeps */
G.sun.shadow.mapSize.set(4096,4096);if(G.sun.shadow.map){G.sun.shadow.map.dispose();G.sun.shadow.map=null}
/* ---- the square, paved, where you stand ---- */
const S0=V(PLAZA.x+2,0,PLAZA.z-12);S0.y=height(S0.x,S0.z);
const paving=(()=>{const w=.62*K,d=.40*K,h=.10*K,b=.018*K,sh=new THREE.Shape(),x=w/2-.012*K,z=d/2-.012*K;sh.moveTo(-x+b,-z);sh.lineTo(x-b,-z);sh.lineTo(x,-z+b);sh.lineTo(x,z-b);sh.lineTo(x-b,z);sh.lineTo(-x+b,z);sh.lineTo(-x,z-b);sh.lineTo(-x,-z+b);sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:true,bevelThickness:b*.7,bevelSize:b*.7,bevelSegments:2,curveSegments:1});g.rotateX(-Math.PI/2);
  const L=[],q=new THREE.Quaternion(),e=new THREE.Euler(),rad=7.2*K;for(let j=-20;j<=20;j++)for(let i=-14;i<=14;i++){const px=(i+(j&1)*.5)*w,pz=j*d;if(Math.hypot(px,pz)>rad)continue;L.push([px,pz])}
  const stone=G.world(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,envMapIntensity:.45}),{key:'paving',pre:s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
float vn(vec3 p){vec2 q=p.xz+p.y*.7,i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(efH(i),efH(i+vec2(1.,0.)),f.x),mix(efH(i+vec2(0.,1.)),efH(i+1.),f.x),f.y);}`).replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 p=vWp;float a=vn(p*2.1),b=vn(p*7.7+3.),c=vn(p*26.);diffuseColor.rgb*=.80+.22*a+.14*b;diffuseColor.rgb*=.94+.12*c;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.76,.70),smoothstep(.58,.85,vn(p*.9+9.)));}`)}});
  const m=new THREE.InstancedMesh(g,stone,L.length),o=new THREE.Matrix4(),c=new THREE.Color(),base=[0xb9ab97,0xc6b8a2,0xa99b89,0xb5a08a,0xcdc2b0];const turn=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),FACE);
  L.forEach(([x,z],i)=>{const p=V(x,0,z).applyQuaternion(turn).add(S0);p.y=S0.y+.02*K-h-.02+(dice()-.5)*.012*K;q.setFromEuler(e.set((dice()-.5)*.012,0,(dice()-.5)*.012)).premultiply(turn);o.compose(p,q,V(1,1,1));m.setMatrixAt(i,o);c.set(base[Math.floor(dice()*5)]).multiplyScalar(.80+dice()*.18);m.setColorAt(i,c)});
  m.receiveShadow=m.castShadow=true;m.frustumCulled=false;scene.add(m);
  const bed=new THREE.Mesh(new THREE.CircleGeometry(rad+.4*K,64).rotateX(-Math.PI/2),G.world(new THREE.MeshStandardMaterial({color:0x5b5046,roughness:1}),{key:'bed'}));bed.position.copy(S0);bed.position.y-=.012*K;bed.receiveShadow=true;scene.add(bed);m.bed=bed;return m})();
const FLOOR=S0.y+.045*K;
/* ---- you ---- */
const cast=new Cast([{as:'donor'}],{env:.55});scene.add(cast.mesh);await cast.ready;
const P=still(),PA=still();let now={name:'',t:0};
function you_(t,o={}){const arms=o.arms||0;idle(t*.8,P);P.head[1]*=.25;for(let k=0;k<2;k++){const s=arms;P.arm[k][0]=lerp(P.arm[k][0],-.04,s);P.arm[k][2]=lerp(P.arm[k][2],1.52+(o.raise||0),s);P.arm[k][3]=lerp(P.arm[k][3],.05,s)}
  P.y+=o.up||0;cast.face[0].lid=0;cast.set(0,S0.x,FLOOR,S0.z,FACE,K,P);cast.flush()}
let armK=1;const bone0=cast.bone;cast.bone=function(i,b,p,q,z){return bone0.call(this,i,b,p,q,i===0&&b>3&&b<10?z*armK:z)};
const bone=(b,x,y,z,o=V())=>{const M=cast.bones,k=b*12;return o.set(M[k]*x+M[k+1]*y+M[k+2]*z+M[k+3],M[k+4]*x+M[k+5]*y+M[k+6]*z+M[k+7],M[k+8]*x+M[k+9]*y+M[k+10]*z+M[k+11])};
/* ---- wings that grow: each long feather has its own moment, from the fingertips in ---- */
const pose=VU.pose(),GK={g:()=>1};
function wings(p,t,grow){VU.solve(p,bird.now);if(grow){const M=bird.now;for(let s=0;s<2;s++){for(let i=0;i<30;i++){const at=(VU.B.fl[s]+i)*16,k=grow(i,s);for(let a=0;a<12;a++)if((a&3)<3)M[at+a]*=k}for(const b of[0,1,2,3]){const at=(VU.B.side[s]+b)*16,k=grow(b===2||b===3?6:b===1?16:26,s);for(let a=4;a<12;a++)if((a&3)<3)M[at+a]*=Math.max(.02,k)}}}
  bird.rig.write(bird.now);const U=bird.mats.U;U.uFlex.value=p.flex*.2;U.uWind.value=.01;U.uFold.value=Array.isArray(p.fold)?Math.max(...p.fold):p.fold;U.uTime.value=t}
const SC={};let cur=null;
/* ---- small tools ---- */
const at=(o,d=0,r=0,u=0,out=V())=>out.copy(o).addScaledVector(D,d).addScaledVector(R,r).setY(o.y+u);
const K1=(t,L)=>{let i=0;while(i<L.length-2&&t>=L[i+1][0])i++;const a=L[i],b=L[i+1],p=L[Math.max(0,i-1)],n=L[Math.min(L.length-1,i+2)],k=clamp((t-a[0])/(b[0]-a[0]||1)),h=b[0]-a[0]||1;return a.slice(1).map((v,j)=>{const m0=(b[j+1]-p[j+1])/((b[0]-p[0])||1)*h,m1=(n[j+1]-v)/((n[0]-a[0])||1)*h,k2=k*k,k3=k2*k;return(2*k3-3*k2+1)*v+(k3-2*k2+k)*m0+(-2*k3+3*k2)*b[j+1]+(k3-k2)*m1})};
const look=(c,p,q,fov,roll=0,near=.3)=>{c.position.copy(p);c.up.set(0,1,0);c.lookAt(q);if(roll)c.rotateZ(roll);if(c.fov!==fov||c.near!==near){c.fov=fov;c.near=near;c.updateProjectionMatrix()}};
/* how the picture is finished */
const GRADE={expo:.96,sat:1.10,con:.30,vig:.34,rays:.42,bloom:.26,gain:0xfff1dc,lift:0x060505,fade:1},grade=o=>Object.assign(G.PO,GRADE,o);
const tall=()=>cam.aspect<1;
/* the bird on its way: pos(t) is where it is, bank how it leans, beats when the wings work */
const q0=V(),q1=V();
function flight(t,pos,{bank=0,flap=0,phase=0,dive=0,lookv=0,roll=0,scale=BS,neck=0}={}){const e=.02;pos(t-e,q0);pos(t+e,q1);const v=q1.clone().sub(q0),h=Math.atan2(v.x,v.z),p=Math.atan2(v.y,Math.hypot(v.x,v.z));pos(t,rig.position);
  rig.rotation.set(0,h,0,'YXZ');rig.scale.setScalar(scale);rig.children[0].position.set(0,0,0);rig.children[0].rotation.set(0,0,0);bird.position.set(0,0,0);bird.rotation.set(-p,0,-bank-roll,'ZXY');
  VU.flying({bank,turn:0,dive,flap,phase,t,look:lookv},pose);pose.headYaw+=neck;pose.neckYaw+=neck*.4;wings(pose,t);bird.visible=true;return{h,p}}
/* wind under the light: the crowd looks up and waves at whatever comes */
function wave(i,x,z,face,t,kind=2,up=.6,s=1){const p=people[i];p.x=p.tx=x;p.z=p.tz=z;p.state='film';p.moving=false;const q=gaze(t+i*1.7,kind,up,PA);crowd.set(i,x,p.ground??(p.ground=ground(x,z)),z,face,p.s*K*s,q,1.12)}
const ground=(x,z)=>{const r=G.roadAt(x,z);return r.d<0?r.y+.26:r.d<2.3&&!r.dirt?r.y+.56:height(x,z)};
/* benches out of the way of the paving */
scene.traverse(o=>{if(o.isInstancedMesh&&o.geometry.attributes.position.count===6*36){const m=new THREE.Matrix4(),z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);if(Math.hypot(m.elements[12]-S0.x,m.elements[14]-S0.z)<9.5*K)o.setMatrixAt(i,z)}o.instanceMatrix.needsUpdate=true}});
const showBird=on=>[bird.mats.feather,bird.mats.hard].forEach(m=>{m.colorWrite=on;m.depthWrite=on});
const showYou=(shadow,shown)=>{cast.mesh.visible=shadow;const m=cast.mats[0].main;m.colorWrite=shown;m.depthWrite=shown};
/* ================================ scene 1: your shadow, 0 to 7.2 ================================ */
const BOOM=4.8,eye0=V(S0.x+D.x*.13*K,FLOOR+1.62*K,S0.z+D.z*.13*K);
const rise=u=>u<=0?[0,0]:[K*24*Math.pow(u/2.4,1.9),K*(13.5*Math.pow(u/2.4,1.15)*smooth(-.05,.5,u)+.16*Math.sin(u/.6*TAU-1)*smooth(0,.4,u))];
SC.shadow={len:7.2,init(){grade();film.sr=6*K;people.forEach((p,i)=>{const d=Math.hypot(p.x-S0.x,p.z-S0.z);p.film=null;if(i<30){const a=(i*.618%1-.5)*2,r=(11+(i*.37%1)*13)*K,q=at(S0,r*Math.cos(a*.75),r*Math.sin(a*.75)),rd=G.roadAt(q.x,q.z);if(G.roofAt(q.x,q.z)<-1e8&&(rd.d>.6)&&Math.abs(a)>.16)p.film=[q.x,q.z,i%4]}if(!p.film&&d<16*K)p.state='inside'})},
  act(t){const u=t-BOOM,arms=smooth(1.1,2.4,t),wind=smooth(4.1,4.7,t);
    people.forEach((p,i)=>{if(p.film)wave(i,p.film[0],p.film[1],Math.atan2(rig.position.x-p.film[0],rig.position.z-p.film[1]),t,u>.2?p.film[2]:0,u>0?clamp(.25+u*.35,0,1):.05)});crowd.flush();
    showYou(u<.42,false);showBird(false);const[s,y]=rise(u);
    if(u<.42){const g=1-smooth(.02,.40,u)*.8;idle(t*.8,P);P.head[1]*=.2;for(let k=0;k<2;k++){P.arm[k][0]=lerp(P.arm[k][0],-.04,arms);P.arm[k][2]=lerp(P.arm[k][2],1.52,arms);P.arm[k][3]=lerp(P.arm[k][3],.05,arms);if(u>0){P.leg[k][0]=-.5*smooth(0,.2,u);P.leg[k][2]=1.2*smooth(0,.25,u)}else{P.leg[k][0]=P.leg[k][0]+.16*wind;P.leg[k][2]+=.32*wind}}P.y-=.045*wind*(u<0?1:0);
      armK=1-smooth(3.7,4.15,t)*.96;cast.set(0,S0.x+D.x*s,FLOOR+y+(1-g)*1.3*K,S0.z+D.z*s,FACE,K*g,P);cast.flush()}
    /* wings: feathers from the fingertips in; then drawn up; then one great beat after another */
    const ph=u/.6*TAU+Math.PI/2,air=smooth(0,.55,u);bird.visible=t>2.32;
    VU.mixPose(VU.SOAR,VU.SOAR,0,pose);pose.lift=.02;pose.tip=.04;pose.mid=0;pose.tailFan=.1;pose.sweep=.02+.55*wind*(1-smooth(0,.16,u))-.25*smooth(0,.16,u)*(1-smooth(.16,.5,u));
    if(u>0){pose.tailFan=.1+.6*smooth(0,.4,u);VU.beat(pose,ph,.95*air*(1-.35*smooth(1.4,2.4,u)))}
    const tilt=-Math.PI/2*(1-smooth(0,.75,u))-.18*air*(1-smooth(.8,2,u));
    const c=u<0?bone(2,0,1.40,-.02):V(S0.x+D.x*(s-.02*K),FLOOR+y+1.36*K,S0.z+D.z*(s-.02*K));
    rig.position.copy(c);rig.rotation.set(tilt,FACE,0,'YXZ');rig.scale.setScalar(K*lerp(1,BS/K,air));rig.children[0].position.set(0,0,0);rig.children[0].rotation.set(0,0,0);bird.position.set(0,0,-.135);bird.rotation.set(0,0,0);
    wings(pose,t,u>0?null:i=>{const a=2.35+(i<10?i*.085:.85+(i-10)*.05),k=clamp((t-a)/.42);return k<=0?.001:Math.max(.001,ease(k))});
    film.sr=lerp(6,40,smooth(.2,2,u))*K;at(S0,s+lerp(2.4*K,y/Math.tan(Math.asin(SUN.y))*.8,smooth(0,.5,u)),0,0,film.sc)},
  view(c,t){G.PO.fade=smooth(0,.9,t);const u=t-BOOM,[s,y]=rise(u),br=Math.sin(t*1.5)*.012*K,kick=u>0?Math.exp(-u*7)*Math.sin(u*46)*.05*K:0,dip=-.07*K*smooth(4.1,4.7,t)*(1-smooth(0,.12,u));
    const p=at(eye0,s,0,y+br+dip+kick),[pi,fov]=K1(t,[[0,-.80,50],[1.2,-.74,52],[3.6,-.60,60],[4.7,-.56,58],[5.0,-.62,64],[5.9,-.50,66],[7.2,-.24,66]]);
    look(c,p,V(p.x+D.x*Math.cos(pi),p.y+Math.sin(pi),p.z+D.z*Math.cos(pi)),fov*(tall()?1.18:1),u>0?Math.sin(u/.6*Math.PI)*.012:0,.12)}};
/* ================================ scene 2: over the roofs, 7.2 to 9.6 ================================ */
const REL=(r,u,f,o=V())=>{const h=rig.rotation.y,c=Math.cos(h),n=Math.sin(h);return o.set(rig.position.x-c*r*BS+n*f*BS,rig.position.y+u*BS,rig.position.z+n*r*BS+c*f*BS)};
const plain=()=>{grade();showYou(false,false);showBird(true);cast.mesh.visible=false;people.forEach(p=>{p.film=null;if(p.state==='inside'||p.state==='film')p.state='wander'})};
SC.high={len:2.4,init(){plain();film.sr=46*K},
  act(t){flight(t,(t,o)=>{const k=t-1.2;return o.set(-104+(-.80*k)*30,46+k*1.5+Math.sin(t*2.6)*.8,22+(.46*k)*30)},{bank:.16*Math.sin(t*1.5+.3),flap:.42*(1-smooth(1.3,1.9,t)),phase:t/.6*TAU*.5+1.2,neck:lerp(.55,-.1,smooth(.2,1.3,t))});film.sc.set(rig.position.x-20,20,rig.position.z+10)},
  view(c,t){const[r,u,f,tr,tu,tf,fov]=K1(t,[[0,-.62,.10,1.18,-.05,.10,.42,34],[.9,-1.15,.26,1.25,0,.06,.28,40],[1.7,-1.9,.62,.2,0,.0,.25,50],[2.4,-1.5,.85,-1.7,0,-.05,.7,56]]);look(c,REL(r,u,f),REL(tr,tu,tf,V()),fov*(tall()?1.35:1),Math.sin(t*1.3)*.05,.3)}};
/* ================================ scene 3: the square, 9.6 to 14.4 ================================ */
const greet=new Cast([{as:'clerk'},{as:'courier'},{as:'nurse'},{as:'worker'},{as:'donor',tone:.96}],{env:.6});scene.add(greet.mesh);await greet.ready;greet.mesh.visible=false;
const G0=at(S0,5.4*K,3.4*K);G.clouds.forEach(c=>c.visible=false);
/* where they stand: along the sunlight, to the side, how tall, how they are glad */
const WHO=[[.30,-.72,1,'both',.0],[.45,1.22,1.02,'one',.35],[-.05,.30,.98,'both',.6],[.95,-1.62,1,'one',.2],[1.25,.72,1.03,'one',.5]];
SC.greet={len:2.4,init(){plain();film.sr=9*K;at(G0,2*K,0,0,film.sc);greet.mesh.visible=true;let n=0;people.forEach((p,i)=>{p.film=null;if(i<26){const q=at(G0,(17+(i*.37%1)*14)*K,((i*.618)%1-.5)*30*K);if(G.roofAt(q.x,q.z)<-1e8&&G.roadAt(q.x,q.z).d>.6)p.film=[q.x,q.z,i%5===1?1:2]}if(!p.film&&Math.hypot(p.x-G0.x,p.z-G0.z)<17*K){p.state='inside'}})},
  act(t){flight(t,(t,o)=>at(G0,lerp(-13,10.5,t/2.4)*K,lerp(1.4,-1.5,t/2.4)*K,(3.8-Math.sin(clamp(t/2.2)*Math.PI)*1.0+smooth(1.5,2.4,t)*2.6)*K,o),{bank:-.25+t*.12,flap:.6*smooth(1.25,1.6,t),phase:(t-1.2)/.6*TAU,scale:K*1.12});
    people.forEach((p,i)=>{if(p.film)wave(i,p.film[0],p.film[1],Math.atan2(rig.position.x-p.film[0],rig.position.z-p.film[1]),t,p.film[2],.75)});crowd.flush();
    WHO.forEach(([d,r,s,how,off],i)=>{const g=at(G0,d*K,r*K),u=t+off,h=Math.atan2(rig.position.x-g.x,rig.position.z-g.z),face=FACE+Math.PI+clamp(Math.atan2(Math.sin(h-FACE-Math.PI),Math.cos(h-FACE-Math.PI)),-.7,.7)*.6;
      const up=smooth(.05+off*.45,.42+off*.45,t);gaze(u*1.05,how==='both'?2:how==='point'?1:0,.35,PA);const q=still();idle(t*1.1+i*3,P);if(how==='one'){PA.arm[0]=[-2.7,0,.30+Math.sin(u*10)*.34,.35+Math.sin(u*10+1)*.2,0];PA.y=Math.abs(Math.sin(u*5))*.03}blend(P,PA,up,q);
      q.look={x:rig.position.x,y:rig.position.y,z:rig.position.z,w:.95};q.grip=[[.12,0],[.12,0]];const F=greet.face[i];const say=Math.max(0,Math.sin(t*15+i*2))*(.35+.65*Math.max(0,Math.sin(t*5+i*1.7)));F.jaw=up*(.35+.9*say);F.smile=.6+up*2.0;F.brow=up*1.2;F.lid=0;
      greet.set(i,g.x,S0.y+.03*K,g.z,face,s*K,q)});greet.flush()},
  view(c,t){const k=smooth(0,2.4,t),p=at(G0,lerp(-2.05,-1.75,k)*K,lerp(.70,-.35,k)*K,lerp(1.34,1.16,k)*K),q=at(G0,.8*K,lerp(.05,-.10,k)*K,lerp(1.56,2.02,smooth(.6,1.8,t))*K);look(c,p,q,(tall()?62:44)+(t>1.2?1.5*Math.exp(-(t-1.2)*6)*Math.sin(t*50):0),.01,.15)}};
SC.pass={len:3.6,init(){plain();greet.mesh.visible=false;film.sr=26*K;people.forEach((p,i)=>{p.film=null;if(i<44){const side=i%2?1:-1,k=(i>>1)/22,q=at(S0,lerp(-7,34,k)*K,side*(3.2+((i*.618)%1)*4.5)*K);if(G.roofAt(q.x,q.z)<-1e8)p.film=[q.x,q.z,[2,2,1,2,3][i%5]]}})},
  act(t){flight(t,(t,o)=>at(S0,lerp(-13,25,t/3.6)*K,Math.sin(t*1.3)*.5*K,(3.35+smooth(1.9,3.6,t)*5.6)*K,o),{bank:Math.sin(t*2.2)*.22,flap:.22+.5*smooth(2.1,2.5,t),phase:t/.6*TAU*.5+.4,roll:TAU*smooth(.75,2.1,t)});
    people.forEach((p,i)=>{if(p.film)wave(i,p.film[0],p.film[1],Math.atan2(rig.position.x-p.film[0],rig.position.z-p.film[1]),t,p.film[2],.6)});crowd.flush();film.sc.copy(rig.position);film.sc.y=S0.y},
  view(c,t){const p=V(),q=V(),e=t;flightAt(e,p);const a=at(p,-2.9*K,lerp(1.4,-1.0,t/3.6)*K,lerp(.35,1.2,t/3.6)*K);const b=at(p,6*K,0,-.75*K);look(c,a,b,(tall()?86:70),Math.sin(t*2.2-.4)*.10,.3)}};
const flightAt=(t,o)=>at(S0,lerp(-13,25,t/3.6)*K,Math.sin(t*1.3)*.5*K,(3.35+smooth(1.9,3.6,t)*5.6)*K,o);
/* ================================ scene 4: into the sun, 14.4 to the end ================================ */
const pals=G.flock.map(f=>f.v).concat(G.thermals.filter(t=>t.bird).map(t=>t.bird.v)),palPose=VU.pose();
SC.sun={len:8.4,init(){plain();greet.mesh.visible=false;film.sr=60*K},
  act(t){const path=(t,o)=>{const a=t*.36+.2;return o.set(PLAZA.x+60-Math.cos(a)*34,74+t*3.4,PLAZA.z-50+Math.sin(a)*34)};flight(t,path,{bank:-.34,flap:.30*(1-smooth(.4,1.4,t)),phase:t/.6*TAU*.5,neck:.12});film.sc.set(PLAZA.x,height(PLAZA.x,PLAZA.z),PLAZA.z);
    pals.forEach((v,i)=>{const a=t*.33+i*1.05+1.0,r=52+i*9;v.visible=true;v.scale.setScalar(BS*.96);v.rotation.order='YXZ';v.position.set(PLAZA.x+60-Math.cos(a)*r,66+i*8+t*2.6,PLAZA.z-50+Math.sin(a)*r);v.rotation.set(0,Math.atan2(Math.sin(a),Math.cos(a)),.34);v.setLod(1);VU.flying({bank:-.34,turn:-.3,dive:0,flap:0,phase:0,t:t+i*4},palPose);v.apply(palPose,t,.01)})},
  view(c,t){const k=smooth(0,4.6,t),low=smooth(.6,8,t),el=lerp(.40,.165,low);SUN.set(-.853*Math.cos(el),Math.sin(el),.523*Math.cos(el));
    const p=rig.position,d=lerp(2.6,6.4,k)*BS,side=lerp(.05,tall()?0:2.1,k)*BS,a=V().copy(p).addScaledVector(SUN,-d);a.y+=lerp(.02,-.1,k)*BS;const b=V(p.x+R.x*side,p.y+lerp(.05,tall()?-1.6:-.5,k)*BS,p.z+R.z*side);a.addScaledVector(R,side*.55*(1-smooth(3.6,7.8,t)));
    look(c,a,b,(tall()?72:48),lerp(-.14,0,k),.4);const n=smooth(4.2,8.2,t);G.SUNC.setRGB(1,lerp(.80,.52,low),lerp(.55,.22,low));G.sun.color.copy(G.SUNC);
    grade({expo:lerp(.76,.17,n)*lerp(1,.86,low),con:.46,sat:lerp(1.1,1.0,n),rays:lerp(.50,.62,low),bloom:.42,vig:.42,gain:new THREE.Color(1,lerp(.90,.70,low),lerp(.74,.42,low)).getHex()})}};
const ease=k=>{const c=1.4;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)};
film.move=dt=>{B.x=rig.position.x||S0.x;B.z=rig.position.z||S0.z;B.y=rig.position.y;B.bank=B.pitch=B.turn=0};
film.act=()=>{if(cur){cur.act(now.t);rig.updateMatrixWorld(true);G.trails.forEach(t=>{t.a.fill(0);t.g.attributes.al.needsUpdate=true})}};
film.view=c=>{if(cur)cur.view(c,now.t)};
/* ================================ the middle: how it works, in print, twelve pictures a second ================================ */
import {printer} from './print.js';
let PR=null,ice=null;const getPrint=async()=>PR||(await document.fonts.load('500 60px "IBM Plex Mono"'),PR=await printer(G,cast));
const now0=performance.now.bind(performance);
window.F={G,film,SC,S0,D,R,K,ready:true,
  scene(n){seed=7;cur=SC[n];now={name:n,t:0};performance.now=()=>4e3+now.t*1000;SUN.set(-.62,.335,.38).normalize();G.SUNC.setRGB(1,.80,.55);G.sun.color.copy(G.SUNC);cur.init&&cur.init();for(let i=0;i<2;i++)G.frame(1/30);return cur.len},
  at(t,dt=1/30){now.t=t;G.frame(dt);G.renderer.getContext().readPixels(0,0,1,1,6408,5121,new Uint8Array(4))},
  /* one picture of the film: n moments while the shutter is open, laid over each other */
  shoot(t,n=1){const c=G.renderer.domElement,o=this.film2||(this.film2=document.createElement('canvas'));if(o.width!==c.width||o.height!==c.height){o.width=c.width;o.height=c.height}const g=o.getContext('2d',{alpha:false});
    for(let j=0;j<n;j++){now.t=t+j/60/n;G.frame(1/30/n);g.globalAlpha=1/(j+1);g.drawImage(c,0,0)}return o.toDataURL('image/jpeg',.95)},
  /* print pages */
  async print(){await getPrint();return Object.fromEntries(Object.entries(PR.PAGE).map(([k,p])=>[k,p.len]))},
  plate(n,t){now.t=t;Math.random=dice;seed=7;return PR.page(n,t,1).toDataURL('image/png')},
  leaf(n,t,T){now.t=t;Math.random=dice;seed=7;return PR.page(n,t,T).toDataURL('image/jpeg',.95)},
  /* the moment the leap stops */
  stop(t,T){if(!ice){this.scene('shadow');now.t=7.17;G.frame(1/30);G.frame(0);const c=G.renderer.domElement;ice=document.createElement('canvas');ice.width=c.width;ice.height=c.height;ice.getContext('2d').drawImage(c,0,0)}return PR.freeze(ice,t,T).toDataURL('image/jpeg',.95)},
  jpg(q=.92){return G.renderer.domElement.toDataURL('image/jpeg',q)}};
