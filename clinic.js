/* Eternal Flight: the chair. The only place in the booking where you have a body.
   A clinic room seen through your own eyes: she wipes your arm, the needle comes down to the skin, and stops. */
import * as THREE from 'three';
import {view as show,shared,makeEnv,fresh,Mirror,quality,clamp,lerp,smooth,seg,real,plain,alive} from './gfx.js';
import {fuse,grain,beam,motes,WIND} from './matter.js';
import {bev,cyl} from './model.js';
import {Cast} from './folk.js';
import {still} from './people.js';
import {Route,body,reach,look,grip as close,track,during} from './act.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),TAU=Math.PI*2,R=shared(),wrapPi=a=>Math.atan2(Math.sin(a),Math.cos(a));
let seed=41;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();
const mat=(c,o={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});return(o.metalness||0)>.6?grain(m,'metal'):m};
/* one material per colour and finish, so still parts can be merged */
const pots=new Map(),flat=(c,o={})=>{const key=c+JSON.stringify(o);if(pots.has(key))return pots.get(key);const{k='plastic',along,scale,bump,ss,worn,...p}=o,m=grain(new THREE.MeshStandardMaterial({color:c,roughness:.75,...p}),k,{along,scale,bump,ss});worn&&alive(m);pots.set(key,m);return m};
const add=(geo,m,x=0,y=0,z=0,parent)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent&&parent.add(o);return o};
const patch=(m,key,v,f)=>{m.onBeforeCompile=s=>{if(v)v(s);if(f)f(s)};m.customProgramCacheKey=()=>key;return m};
/* clear walls that brighten toward their edges */
const glass=(c=0xdfeaf0,o=.05,e=.55)=>patch(new THREE.MeshStandardMaterial({color:new THREE.Color(c).multiplyScalar(.16),transparent:true,opacity:1,roughness:.06,metalness:0,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.3}),'glass'+o+e,null,s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.4);diffuseColor.a=mix(${o.toFixed(3)},${e.toFixed(3)},fr*.8)+min(.75,dot(outgoingLight,vec3(.34)));\n#include <opaque_fragment>`)});
const keyLight=(scene,c,k,p,sh)=>{const l=new THREE.DirectionalLight(c,k);l.position.set(...p);if(sh){l.castShadow=true;const ms=quality.by(1024,768,512,sh.m||1024);l.shadow.mapSize.set(ms,ms);Object.assign(l.shadow.camera,{left:-sh.r,right:sh.r,top:sh.t||sh.r,bottom:-(sh.t||sh.r),near:.5,far:40});l.shadow.bias=-.0006;l.shadow.normalBias=sh.n||.02;l.shadow.radius=3}scene.add(l,l.target);return l};
/** Builds the room. Returns {run(), stop(), talk(words), at}. run: from the first look at the nurse to the needle on the skin, then "not today". */
export function clinic(box){const dust=[];let env=null;const room=()=>fresh(env||(env=makeEnv(R,{top:0xb9bfc4,mid:0x5c5e60,low:0x2c2a28,lights:[[[-1,3,2],0xffffff,3,.6]]})));
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0c0c0c);scene.fog=new THREE.Fog(0x0c0c0c,12,30);scene.environment=room();scene.environmentIntensity=.42;const cam=new THREE.PerspectiveCamera(28,2,.05,80);
const sunK=keyLight(scene,0xfff4e6,1.9,[-3,8,6],{r:8.5,t:5,m:2048,n:.02});const lamp=new THREE.SpotLight(0xfff0da,10,6,.62,.6,1.6);lamp.position.set(.95,2.55,.62);lamp.target.position.set(.75,.9,.05);scene.add(lamp,lamp.target);
const put=(g,m,x,y,z,p=scene)=>add(g,m,x,y,z,p),B=(a,b,c,m,x,y,z,p=scene,e=.012)=>add(bev(a,b,c,e),m,x,y,z,p);
const white=flat(0xdedcd5,{roughness:.48}),steel=mat(0xc2c4c5,{metalness:.92,roughness:.26}),dark=flat(0x202123,{roughness:.42}),red=flat(0xa8322b,{roughness:.42}),wood=flat(0xa27a55,{roughness:.50,k:'wood',along:'y'}),woodX=flat(0xa27a55,{roughness:.50,k:'wood',along:'x'}),woodZ=flat(0xa27a55,{roughness:.42,k:'wood',along:'z'}),wallM=flat(0x7b7972,{roughness:.96,k:'plaster'}),low=flat(0x4f5f5a,{roughness:.62,k:'plaster',bump:.6}),mir=new Mirror(0);
/* the town outside at dusk, out of focus */
const dusk=x=>{const c=document.createElement('canvas');c.width=340;c.height=290;const g=c.getContext('2d'),r=g.createLinearGradient(0,0,0,290);r.addColorStop(0,'#292929');r.addColorStop(.55,'#4e4e4e');r.addColorStop(.74,'#7a7a7a');r.addColorStop(.80,'#373737');r.addColorStop(1,'#191919');g.fillStyle=r;g.fillRect(0,0,340,290);g.filter='blur(5px)';for(let i=0;i<9;i++){const w=rr(28,64),h=rr(30,110);g.fillStyle=`rgba(${[1,1,1].fill(24+Math.round(rnd()*13))},.92)`;g.fillRect(rr(-20,320),290-h,w,h)}g.filter='blur(1.4px)';for(let i=0;i<30;i++){const a=rr(4,13);g.fillStyle=['rgba(200,200,200,.42)','rgba(228,228,228,.36)','rgba(140,140,140,.38)','rgba(190,190,190,.28)'][i%4];g.beginPath();g.arc(rr(0,340),rr(188,286),a,0,7);g.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
/* the same town by day */
const dayTex=(()=>{const c=document.createElement('canvas');c.width=340;c.height=290;const g=c.getContext('2d'),r=g.createLinearGradient(0,0,0,290);r.addColorStop(0,'#c9c9c9');r.addColorStop(.7,'#efefef');r.addColorStop(1,'#d8d8d8');g.fillStyle=r;g.fillRect(0,0,340,290);g.filter='blur(4px)';for(let i=0;i<11;i++){const w=30+(i*37)%38,h=34+(i*53)%80;g.fillStyle=`rgba(${[1,1,1].fill(120+(i*29)%60)},.9)`;g.fillRect(-20+i*33,290-h,w,h)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})(),panes=[];
/* room: boards on the floor, two-tone wall, windows with evening light */
{const f=put(new THREE.PlaneGeometry(22,12),mir.patch(grain(new THREE.MeshStandardMaterial({color:0x6d5a48,roughness:.46}),'floor'),.62,2.2,'clinic'),0,0,4.2);f.rotation.x=-Math.PI/2;f.geometry=f.geometry.clone();f.geometry.rotateX(-Math.PI/2);f.rotation.x=0;f.castShadow=false;f.userData.live=true;mir.hide.push(f);
 put(new THREE.BoxGeometry(22,6,.12),wallM,0,3,-1.75).castShadow=false;put(new THREE.BoxGeometry(22,1.02,.05),low,0,.51,-1.67).castShadow=false;B(22,.06,.09,white,0,1.05,-1.65);B(22,.12,.07,white,0,.06,-1.64);B(22,.10,.12,white,0,3.02,-1.65);
 for(const x of[-.55,3.15]){const g=new THREE.Mesh(new THREE.PlaneGeometry(1.36,1.16),new THREE.MeshBasicMaterial({map:dusk(x),color:new THREE.Color(1.5,1.5,1.5)}));g.position.set(x,1.98,-1.672);scene.add(g);panes.push(g.material);for(const s of[-1,1])B(.08,1.32,.10,white,x+s*.72,1.98,-1.64);for(const s of[-1,0,1])B(1.5,s?.08:.045,.10,white,x,1.98+s*.62,-1.64);B(.045,1.2,.09,white,x,1.98,-1.64);B(1.62,.05,.22,white,x,1.34,-1.58);for(let k=0;k<6;k++)B(1.34,.018,.05,flat(0xcfcdc6),x,2.52-k*.07,-1.60,scene,.004)}}
const winM=new THREE.MeshStandardMaterial({color:0x1a232a,roughness:.07,envMapIntensity:1.4});const door=x=>{B(1.0,2.24,.05,wood,x,1.13,-1.66);for(const s of[-1,1])B(.10,2.36,.13,white,x+s*.56,1.18,-1.64);B(1.22,.10,.13,white,x,2.34,-1.64);B(.42,.76,.03,white,x,1.62,-1.636);B(.34,.68,.02,winM,x,1.62,-1.622);for(const y of[.62])B(.70,.66,.012,wood,x,y,-1.632,scene,.006);B(.05,.16,.012,steel,x+.38,1.05,-1.628,scene,.005);const hd=put(cyl(.011,.011,.13),steel,x+.325,1.07,-1.575);hd.rotation.z=Math.PI/2;const hs=put(cyl(.011,.011,.05),steel,x+.385,1.07,-1.60);hs.rotation.x=Math.PI/2;for(const y of[.35,1.9])B(.02,.12,.03,steel,x-.49,y,-1.625,scene,.006)};door(-5.6);door(5.6);
/* wall screens */
const panel=(w,h,x,y,z,draw,k=1,res=1)=>{const c=document.createElement('canvas');c.width=Math.round(w*320*res);c.height=Math.round(h*320*res);const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(k,k,k)}));m.position.set(x,y,z);scene.add(m);B(w+.07,h+.07,.05,dark,x,y,z-.03);let was;return(...a)=>{const s=a.join();if(s===was)return;was=s;g.setTransform(res,0,0,res,0,0);g.clearRect(0,0,c.width,c.height);draw(g,c.width/res,c.height/res,...a);t.needsUpdate=true}};
const screen=panel(1.25,.80,-2.6,1.88,-1.60,(g,w,h,n=0)=>{g.fillStyle='#0d0d0d';g.fillRect(0,0,w,h);g.fillStyle='#f0f0ec';g.font='500 26px "IBM Plex Mono",monospace';g.fillText('Consent',32,50);for(let i=0;i<4;i++){const y=82+i*42;g.strokeStyle='#8e8e89';g.lineWidth=3;g.strokeRect(32,y,24,24);g.fillStyle='#55554f';g.fillRect(76,y+8,w-130-(i%2)*60,9);if(i<n){g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.moveTo(36,y+12);g.lineTo(43,y+20);g.lineTo(58,y+1);g.stroke()}}},1.15,2);screen(0);
/* the poster: points taken from the vulture itself */
const poster=panel(1.10,.80,1.32,2.04,-1.60,(g,w,h,ready)=>{g.fillStyle='#0b0b0b';g.fillRect(0,0,w,h);if(!window.efBird)return;const r=efBird.seeded(5);for(let i=0;i<1500;i++){const p=efBird.point(r,i%2?1:-1);g.fillStyle=Math.abs(p.x)<.3&&p.z>-.04&&p.z<.2?'#fff':'#a5a5a5';g.fillRect(w/2+p.x*w*.34,h*.52-p.z*w*.34,2.6,2.6)}});poster(1);
/* the clock on the wall */
const clockG=new THREE.Group();clockG.position.set(-1.62,2.36,-1.655);scene.add(clockG);{const r=put(cyl(.165,.165,.03),dark,0,0,0,clockG);r.rotation.x=Math.PI/2;const f=put(cyl(.148,.148,.034),white,0,0,0,clockG);f.rotation.x=Math.PI/2;for(let i=0;i<12;i++){const a=i/12*TAU,q=put(new THREE.BoxGeometry(.008,i%3?.016:.028,.004),dark,Math.sin(a)*.125,Math.cos(a)*.125,.019,clockG);q.rotation.z=-a}}
const hands=[[.078,.013],[.118,.008]].map(([l,w])=>{const h=new THREE.Group();h.position.z=.022;clockG.add(h);put(new THREE.BoxGeometry(w,l,.004),dark,0,l/2-.012,0,h);return h}),setClock=h=>{hands[0].rotation.z=-h/12*TAU;hands[1].rotation.z=-(h%1)*TAU};setClock(17.5);
/* waiting corner, plant, shelves */
{for(let i=0;i<3;i++){const x=-8+i*.72;const vy=flat(0x8a3630,{roughness:.46,k:'vinyl'});B(.60,.10,.56,vy,x,.46,-1.05,scene,.045);const bk0=B(.60,.56,.085,vy,x,.80,-1.35,scene,.04);bk0.rotation.x=-.10;for(const s of[-1,1])for(const z of[-1.28,-.82])put(cyl(.018,.018,.44,6),steel,x+s*.24,.22,z)}
 const plant=(x,z,k)=>{put(cyl(.19*k,.14*k,.34*k,10),flat(0xb9b2a4,{roughness:.8,k:'plaster'}),x,.17*k,z);put(cyl(.165*k,.165*k,.02),flat(0x2a211a,{k:'soil',roughness:1}),x,.325*k,z);for(let i=0;i<17;i++){const g=new THREE.PlaneGeometry(.15*k,.72*k,2,6),p=g.attributes.position;for(let j=0;j<p.count;j++){const u=(p.getY(j)/(.72*k))+.5,X=p.getX(j),e=Math.abs(X)/(.075*k);p.setX(j,X*Math.pow(Math.sin(Math.min(1,u*.93+.07)*Math.PI),.8));p.setZ(j,u*u*.34*k+e*e*.028*k*Math.sin(u*Math.PI)+Math.sin(u*19)*.004*e);p.setY(j,u*.72*k*(1-u*.22))}g.computeVertexNormals();const l=put(g,flat(i%3?0x4a6b46:0x668a58,{side:THREE.DoubleSide,roughness:.42,k:'leaf',ss:[.10,.24,.05]}),x,.30*k,z);l.rotation.y=i*2.4;l.scale.y=rr(.8,1.25)}};plant(-4.35,-1.2,1.15);plant(4.55,-1.25,1.3);
 B(1.5,.05,.30,woodX,4.1,1.75,-1.5);for(let i=0;i<7;i++)B(.07+rnd()*.05,.22+rnd()*.12,.20,flat([0xd8d5cc,0x9b2a2a,0x5b6a72,0xd8d5cc][i%4]),3.5+i*.16,1.92,-1.5)}
/* desk */
B(.82,.96,1.05,white,-3.0,.48,.05);B(.74,.80,.02,wood,-3.0,.50,.585);B(.94,.045,1.16,woodZ,-3.0,.985,.05,scene,.016);B(.36,.018,.27,dark,-3.24,1.02,.30);put(new THREE.PlaneGeometry(.31,.22),new THREE.MeshBasicMaterial({color:new THREE.Color(.9,.95,1)}),-3.24,1.032,.30).rotation.x=-Math.PI/2;B(.035,.36,.58,dark,-2.80,1.27,-.18,scene,.012);const mon=put(new THREE.PlaneGeometry(.55,.33),new THREE.MeshBasicMaterial({color:new THREE.Color(.50,.62,.74)}),-2.781,1.27,-.18);mon.rotation.y=Math.PI/2;mon.castShadow=false;B(.13,.014,.36,flat(0xd8d7d1,{roughness:.5}),-2.62,1.017,.02,scene,.006);for(let i=0;i<3;i++)for(let j=0;j<9;j++)B(.026,.008,.030,flat(0x2a2b2e,{roughness:.5}),-2.655+i*.034,1.027,-.128+j*.037,scene,.003);B(.05,.10,.05,dark,-2.78,1.06,-.18);B(.16,.015,.22,dark,-2.78,1.015,-.18);put(cyl(.04,.035,.10,10),red,-2.82,1.06,.42);
/* chair */
const cm=flat(0x3f625c,{roughness:.40,k:'vinyl'});B(.66,.15,.68,cm,.72,.515,0,scene,.065);for(const y of[-.27,0,.27]){const q=B(.15,.285,.62,cm,.34-y*Math.sin(.2),.95+y*Math.cos(.2),0,scene,.06);q.rotation.z=.2}const hr=B(.13,.22,.38,cm,.19,1.45,0,scene,.06);hr.rotation.z=.2;const bp=B(.03,.86,.56,white,.255,.94,0,scene,.014);bp.rotation.z=.2;const hp0=put(cyl(.012,.012,.20),steel,.225,1.36,0);hp0.rotation.z=.2;B(.50,.065,.12,cm,.88,.785,-.37,scene,.032);B(.055,.24,.055,steel,1.02,.65,-.37);const rest=new THREE.Group();rest.position.set(.46,.785,.37);scene.add(rest);B(.50,.065,.12,cm,.42,0,0,rest,.032);B(.24,.03,.04,steel,.12,-.01,0,rest);put(cyl(.022,.022,.15,12),steel,0,0,0,rest).rotation.x=Math.PI/2;B(.05,.22,.05,steel,.0,.0,-.045,rest);B(.46,.08,.52,cm,1.30,.24,0,scene,.036);B(.40,.035,.10,steel,1.04,.27,0,scene);put(cyl(.075,.075,.46,14),steel,.72,.23,0);put(cyl(.34,.37,.05,18),steel,.72,.028,0);
/* lamp, trolley, counter, cold box */const TX=1.74,TZ=.46;
put(cyl(.022,.022,2.2,10),steel,-.05,1.1,-.75);put(cyl(.18,.20,.05,14),dark,-.05,.03,-.75);const am=put(cyl(.018,.018,1.12,8),steel,.42,2.30,-.36);am.quaternion.setFromUnitVectors(UP,V(.9,.18,.72).normalize());const sh=put(cyl(.06,.21,.18,14,1,true),flat(0xe3e1da,{side:THREE.DoubleSide,roughness:.5}),.90,2.40,.05);const lb=put(new THREE.CircleGeometry(.18,20),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.4,3.5)}),.90,2.325,.05);lb.rotation.x=Math.PI/2;lb.castShadow=false;
B(.60,.035,.44,steel,TX,.86,TZ);B(.60,.03,.44,steel,TX,.38,TZ);for(const x of[TX-.27,TX+.27])for(const z of[TZ-.18,TZ+.18]){put(cyl(.013,.013,.86,8),steel,x,.45,z);put(cyl(.035,.035,.03,10),dark,x,.03,z).rotation.x=Math.PI/2}B(.30,.016,.21,mat(0xcdd3d6,{metalness:.8,roughness:.3}),TX-.05,.886,TZ-.01);for(let i=0;i<4;i++)put(cyl(.024,.024,.11,12),i===2?red:white,TX-.02+i*.07,.935,TZ-.15);put(cyl(.030,.030,.050,16),steel,TX-.23,.903,TZ+.15);
B(1.5,.86,.62,white,3.35,.43,-.62);for(let i=0;i<3;i++){B(.46,.74,.02,flat(0xcfcdc5),2.86+i*.49,.44,-.30);B(.14,.02,.03,steel,2.86+i*.49,.74,-.28)}B(1.58,.045,.70,dark,3.35,.885,-.62);
const cool=new THREE.Group();scene.add(cool);B(.48,.25,.32,white,0,0,0,cool,.03);B(.49,.05,.33,red,0,-.03,0,cool,.02);put(new THREE.BoxGeometry(.40,.02,.24),dark,0,.128,0,cool);const lidH=new THREE.Group();lidH.position.set(0,.125,-.16);cool.add(lidH);B(.48,.055,.32,white,0,.028,.16,lidH,.02);B(.20,.03,.035,dark,0,.075,.16,lidH);const COOL=V(3.2,1.03,-.45);
fuse(scene);fuse(cool);fuse(lidH);fuse(rest);
const cone=beam(.17,.98,1.75,0xffe9c4,.085);{cone.position.set(.90,2.32,.05);scene.add(cone);mir.hide.push(cone);const d=motes(scene,190,[[.05,.75,-.75],[1.75,2.3,.85]],0xfff0d2,.0052,.85);dust.push(d);mir.hide.push(d)}
/* ---- people ---- */
const cast=new Cast([{as:'donor'},{as:'nurse'},{as:'nurse'},{as:'nurse'}],{env:.7});scene.add(real(cast.mesh));
const needle=new THREE.Group();scene.add(needle);put(cyl(.004,.004,.14,8),steel,0,.07,0,needle);put(cyl(.017,.014,.12,12),white,0,.20,0,needle);put(cyl(.022,.022,.012,12),white,0,.255,0,needle);put(cyl(.006,.006,.06,8),steel,0,.29,0,needle);put(cyl(.018,.018,.010,12),red,0,.32,0,needle);
/* the pen on the desk */
const pen=new THREE.Group();scene.add(pen);put(cyl(.0052,.0052,.118,14),dark,0,.079,0,pen);put(cyl(.0056,.0014,.022,14),steel,0,.011,0,pen);put(cyl(.0056,.0056,.010,14),red,0,.143,0,pen);B(.003,.045,.004,steel,.0065,.115,0,pen,.001);
const swab=put(new THREE.IcosahedronGeometry(.019,8),flat(0xf2f0ea,{k:'cloth',roughness:1}),0,0,0),vial=new THREE.Group();scene.add(vial);put(cyl(.021,.021,.075,14),glass(0xe8f2f6,.15,.8),0,.0375,0,vial);const crumb=put(new THREE.IcosahedronGeometry(.011,8),mat(0xb3261f,{emissive:0x4a0a08}),0,.014,0,vial),capV=put(cyl(.0235,.0235,.022,12),red,0,.086,0,vial);
const mark=put(new THREE.SphereGeometry(.009,12,10),new THREE.MeshBasicMaterial({color:new THREE.Color(3,.25,.18)}),0,0,0),halo=put(new THREE.RingGeometry(.03,.036,32),new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,.3,.2),transparent:true,side:THREE.DoubleSide,depthTest:false}),0,0,0);mark.castShadow=halo.castShadow=false;
/* the side of the room the film never shows: only there when you sit in the chair */
const pov=new THREE.Group();pov.visible=false;scene.add(pov);let meet=0;const eye=V();{const W=(w,h,d,m,x,y,z)=>{const q=put(new THREE.BoxGeometry(w,h,d),m,x,y,z,pov);q.castShadow=false;return q};
 W(15,4.8,.1,wallM,1.4,2.4,3.5);W(.1,4.8,5.4,wallM,6.6,2.4,.9);W(15,1.02,.05,low,1.4,.51,3.43);W(.05,1.02,5.4,low,6.53,.51,.9);W(15,.06,.09,white,1.4,1.05,3.41);W(.09,.06,5.4,white,6.5,1.05,.9);W(15,.10,.12,white,1.4,3.02,3.41);W(.12,.10,5.4,white,6.5,3.02,.9);
 for(const x of[1.0,4.3]){const g=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.3),new THREE.MeshBasicMaterial({map:dusk(x),color:new THREE.Color(1.5,1.5,1.5)}));g.position.set(x,2.02,3.43);g.rotation.y=Math.PI;pov.add(g);panes.push(g.material);for(const s of[-1,1])W(.08,1.46,.10,white,x+s*.79,2.02,3.40);for(const s of[-1,0,1])W(1.64,s?.08:.045,.10,white,x,2.02+s*.69,3.40);W(.045,1.3,.09,white,x,2.02,3.40);W(1.76,.05,.22,white,x,1.30,3.34)}
 W(2.2,.90,.5,white,2.6,.45,3.12);W(2.28,.045,.56,dark,2.6,.92,3.10);for(let i=0;i<3;i++){W(.66,.76,.02,flat(0xcfcdc5),1.9+i*.71,.46,2.86);W(.16,.02,.03,steel,1.9+i*.71,.76,2.84)}for(let i=0;i<6;i++)W(.09,.16+(i*7%5)*.03,.09,i%3?white:flat(0x5b6a72),1.8+i*.24,1.03,3.12);
 W(.9,1.25,.04,flat(0x9a9a94),5.2-2.55,2.05,3.42)}
const PI=Math.PI;
const KEY=[[0,[-3.6,2.3,8.8],[-3.6,1.1,0]],[2.6,[-3.6,2.0,6.3],[-3.2,1.1,0]],[4.8,[-3.75,1.75,4.5],[-3.02,1.18,.05]],[8.8,[-3.45,1.75,4.3],[-3.02,1.18,.05]],[8.8,[1.2,1.95,6.3],[.55,.98,.2]],[11.2,[1.25,1.8,5.0],[.80,.98,.2]],[12.7,[.35,1.7,3.7],[.88,1.0,.25]],[14.4,[.05,1.58,2.75],[.80,1.0,.35]],[17.4,[-.05,1.52,2.65],[.80,1.0,.35]],[18.7,[.8,1.75,3.6],[1.25,1.02,.35]],[20.8,[2.35,1.9,4.7],[2.5,1.05,-.05]],[22.9,[2.5,1.8,4.3],[2.75,1.08,-.15]],[24.6,[1.7,2.1,6.8],[1.75,1.08,0]],[27.2,[.2,2.3,9],[.1,1.1,0]],[30,[-1.7,2.2,8.8],[-1.7,1.1,0]]],cp=V(),ct=V(),V2=V();
function camera(t){let i=0;while(i<KEY.length-2&&t>=KEY[i+1][0])i++;const[a,p,q]=KEY[i],[b,u,w]=KEY[i+1],k=smooth(0,1,seg(t,a,b));cp.set(...p).lerp(V2.set(...u),k);ct.set(...q).lerp(V2.set(...w),k);cam.position.copy(ct).add(cp.sub(ct).multiplyScalar(cam.aspect<1.5?1.3:1));cam.lookAt(ct);const D=cam.position.distanceTo(ct);post.dof[0]=D*.985;post.dof[1]=lerp(.75,1.15,smooth(6,2.4,D))}
const post={ao:1,aoR:.20,bloom:.30,threshold:1.2,expo:.94,vig:.42,con:.12,fade:1,dof:[5,.8,.017]};[crumb,mark,halo].forEach(real);plain(scene);
/* who goes where, and when */
const CX=.66,CZ=.62,NX=1.03,NZ=.80,NH=-2.36,WAY={
 donor:new Route(-6.4,-1.0,PI/2,[{a:0,b:3.0,go:[[-5.2,-.75],[-4.3,.02],[-3.80,.10]],h:PI/2},{a:8.8,b:8.8001,go:[[-1.5,1.0],[-1.4,1.02]],h:PI/2},{a:8.8002,b:10.7,go:[[-.6,1.0],[.25,.88],[CX,CZ]],h:0},{a:25.4,b:30,go:[[.35,1.02],[-.8,1.12],[-3.2,.75],[-5.2,-.35]]}]),
 desk:new Route(-2.26,.03,-PI/2,[]),
 nurse:new Route(2.95,.10,PI,[{a:9.4,b:11.9,go:[[2.62,.72],[2.05,1.12],[1.45,1.05],[NX,NZ]],h:NH},{a:19.4,b:21.4,go:[[1.55,1.08],[2.25,1.0],[2.85,.45],[3.06,.08]],h:PI},{a:23.3,b:24.6,go:[[2.7,.40],[2.15,.62]],h:PI*.42}]),
 courier:new Route(5.9,-1.15,-PI/2,[{a:22.0,b:24.7,go:[[4.9,-.35],[3.95,.55],[3.24,.12]],h:PI},{a:25.7,b:26.4,turn:PI*.55},{a:26.4,b:29.2,go:[[4.2,.35],[5.2,-.6],[6.3,-1.15]]}])};
const P=[0,1,2,3].map(still),at=V(),up3=V(0,1,0),ax=V(),nd=V(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),tray=(x,z,y=.90)=>V(TX+x,y,TZ+z),SW=tray(-.23,.15,.945),SY=tray(.09,-.06,.912),VT=tray(-.15,-.06,.894),lay=new THREE.Quaternion().setFromUnitVectors(UP,V(-.90,0,.43).normalize());
/* Things are held at one point between thumb and fingers. After the body is posed, measure where that point really is and shift
   the arm by the difference, so nothing floats next to a hand. */
const HOLD=[-.190,.764,.064],GLOVE=[-.190,.778,.046],TIPS=[-.184,.764,.056],hp=V(),h0=[0,0,0],clasp=(i,k,p,pt,spot,set)=>{h0[0]=p.head[0];h0[1]=p.head[1];h0[2]=p.head[2];const g=k?1:-1,H=p.hand[k];for(let n=0;n<3;n++){p.head[0]=h0[0];p.head[1]=h0[1];p.head[2]=h0[2];set();if(n===2)break;onBone(i,k?9:6,g*spot[0],spot[1],spot[2],hp);H.x+=pt.x-hp.x;H.y+=pt.y-hp.y;H.z+=pt.z-hp.z}return onBone(i,k?9:6,g*spot[0],spot[1],spot[2],hp)};
const PENLIE=V(-3.33,1.0145,.475),penLay=new THREE.Quaternion().setFromUnitVectors(UP,V(1,0,.12).normalize()),penUp=new THREE.Quaternion().setFromUnitVectors(UP,V(-.42,.80,.42).normalize()),penAt=V();
/* a point fixed to a body part, given where it sits on the resting figure */
const onBone=(i,b,x,y,z,o,dirOnly)=>{const M=cast.bones,k=(i*16+b)*12,w=dirOnly?0:1;return o.set(M[k]*x+M[k+1]*y+M[k+2]*z+M[k+3]*w,M[k+4]*x+M[k+5]*y+M[k+6]*z+M[k+7]*w,M[k+8]*x+M[k+9]*y+M[k+10]*z+M[k+11]*w)};
const ahead=(r,l,u,f,o)=>o.set(r.x+Math.cos(r.h)*l+Math.sin(r.h)*f,u,r.z-Math.sin(r.h)*l+Math.cos(r.h)*f);
const DOWN={dir:[0,-.22,1],palm:[0,-1,0]},PINCH={dir:[.12,-.30,1],palm:[.75,-.65,0],far:.135,in:.045},CUP={dir:[.35,-.12,1],palm:[1,-.10,0],far:.095,in:.045},PEN={dir:[.42,-.62,.8],palm:[.62,-.55,-.55],far:.130,in:.040};
const dot=V(),out=V(),sitFeet=[0,1].map(()=>({x:0,y:0,z:0,yaw:0,pitch:0,w:1,pole:V()}));
/** Everything that happens in the room at one moment of the film. more: changes for a visit, before the people are drawn */
const play=(t,tt,more)=>{const br=Math.sin(tt*1.7);
  /* ---- the donor ---- */
  {const r=WAY.donor.at(t),p=body(P[0],r,tt,1);let x=r.x,z=r.z,h=r.h,y=0;
    const sit=during(t,10.75,11.65,24.45,25.35),swing=during(t,11.6,12.5,23.6,24.45);
    if(t<8.8){const w=during(t,3.0,3.5,8.3,8.8);p.hip[0]+=.10*w;p.spine[0]+=.05*w;/* signing: the hand runs along the lines, then writes a name */
      const sg=during(t,4.3,4.7,8.35,8.7),pk=smooth(4.72,5.1,t)*(1-smooth(7.95,8.32,t)),row=Math.min(3,Math.floor(seg(t,5,7)*4)),nm=smooth(6.9,7.1,t);at.set(-3.15-(nm>.5?.14:row*.030)+Math.sin(tt*11)*.004*nm,1.0315+.016*Math.max(0,Math.sin(tt*6.3))*(1-nm),.30+(nm>.5?-.07+.13*seg(t,7.0,7.9)+Math.sin(tt*17)*.008:Math.sin(tt*3.1)*.045));
      pen.position.copy(PENLIE).lerp(at,pk);pen.position.y+=Math.sin(pk*PI)*.05;pen.quaternion.copy(penLay).slerp(penUp,pk);penAt.set(0,.050,0).applyQuaternion(pen.quaternion).add(pen.position);
      if(sg>0){reach(p,1,penAt,h,sg,{dir:[.30,-.55,.8],palm:[.55,-.75,-.25],far:.105,in:.035});close(p,1,.80,sg)}at.set(-3.37,1.012,-.13);reach(p,0,at,h,w,{...DOWN,far:.10,dir:[.1,-.1,1]});
      look(p,-2.26,1.60,.03,during(t,1.6,2.4,4.2,4.7));look(p,-3.2,1.02,.28,during(t,4.4,4.9,8.0,8.5));look(p,-2.26,1.58,.03,during(t,8.1,8.5,9,9.1))}
    if(sit>0){/* back to the chair, down onto the edge, then the legs swing round */
      const s=sit,lean=Math.sin(s*PI);x=lerp(CX,CX+.02,s);z=lerp(CZ,.17,s);y=-.245*s;const a=swing*PI/2;x=lerp(x,.585,swing);z=lerp(z,0,swing);h=a;
      p.hip=[.62*lean*(1-swing)+lerp(.04,-.21,swing)*s,0,0];p.spine=[.10*lean+.03*s,0,0];p.chest=[.02*s+br*.010,0,0];p.head[0]=lerp(p.head[0],.10,s)-.2*lean*(1-swing);p.sx*=1-s;
      for(let k=0;k<2;k++){p.leg[k]=[lerp(p.leg[k][0],1.42,s),.06,lerp(p.leg[k][2],1.4,s),0,.05];const F=sitFeet[k],g=k?-1:1,q=smooth(k?.16:0,k?1:.84,swing),lf=Math.sin(q*PI),fa=q*PI/2,R0=CZ-.17,R1=.745,rad=lerp(R0,R1,smooth(.1,.9,q)),bx=lerp(CX+.02,.585,q),bz=lerp(.17,0,q);
        F.yaw=fa+g*.10;F.x=bx+Math.sin(fa)*rad+Math.cos(fa)*g*.10;F.z=bz+Math.cos(fa)*rad-Math.sin(fa)*g*.10;F.y=lerp(.085,.372,smooth(0,.55,q))+lf*.05;F.pitch=lf*.25-.16*q;F.pole.set(Math.sin(fa),.9,Math.cos(fa))}
      p.foot=sitFeet;
      /* hands: thighs first, then the armrests */
      const lapW=smooth(.45,1,s)*(1-swing*.999);for(let k=0;k<2;k++){const g=k?-1:1;at.set(x+Math.sin(h)*.30+Math.cos(h)*g*.13,.775,z+Math.cos(h)*.30-Math.sin(h)*g*.13);if(lapW>0)reach(p,k,at,h,lapW,{...DOWN,dir:[-.15,-.05,1],pole:[.8,-.6,-.6]})}
      const armW=during(t,12.3,12.8,23.3,23.7);if(armW>0)for(let k=0;k<2;k++){at.set(.955,.824+.004*br,k?.366:-.366);reach(p,k,at,PI/2,k?during(t,12.85,13.2,23.1,23.4):armW,{...DOWN,far:.10,in:.028,dir:[-.06,-.10,1],pole:[.7,-.6,-.7]})}
      if(swing>.99&&t<13.2&&t>12.4){at.set(.86,.80,.10);reach(p,1,at,h,1-smooth(12.85,13.2,t),{...DOWN,dir:[.35,-.05,1],pole:[.8,-.6,-.6]})}
      look(p,1.1,1.55,.86,during(t,12.4,12.9,13.3,13.7)*.9);look(p,.62,1.0,.42,during(t,13.4,13.8,14.4,14.8)*.8);look(p,1.6,1.75,-1.2,during(t,14.9,15.5,17.3,17.8)*.85);look(p,.62,1.0,.45,during(t,17.6,18.0,18.9,19.3)*.8);look(p,2.7,1.5,.3,during(t,19.2,19.9,22.8,23.4)*.8);
      const w=during(t,15.7,15.9,16.5,17.2);p.chest[0]-=.03*w;p.head[2]+=-.07*w;p.arm[1][2]+=.0*w}
    look(p,2.2,1.5,.6,during(t,25.3,25.6,26.2,26.7)*.8);
    const put0=()=>cast.set(0,x,y,z,h,1,p),pw=t<8.8?during(t,4.3,4.7,8.35,8.7):0;if(t>=30)cast.hide(0);else if(pw>.6)clasp(0,1,p,penAt,HOLD,put0);else put0();
    if(t>=8.8){pen.position.copy(PENLIE);pen.quaternion.copy(penLay)}
    onBone(0,7,-.2245,1.200,.010,dot);onBone(0,7,-1,.02,.10,out,true);out.normalize()}
  rest.rotation.z=1.76*Math.max(during(t,8.9,9.0,12.55,13.1),during(t,23.35,23.8,27,27.6));
  /* ---- the receptionist ---- */
  {const r=WAY.desk.at(t),p=body(P[1],r,tt,2),ty=1-during(t,2.4,2.9,7.4,8.0)*.999,tl=1-during(t,2.4,2.9,6.6,7.0)*.0;p.hip[0]+=.05;for(let k=0;k<2;k++){at.set(-2.61+Math.sin(tt*2.3+k*2)*.012*ty,1.030+.012*Math.max(0,Math.sin(tt*(13+k*2)+k))*ty,.02+(k?-1:1)*(.075+.02*Math.sin(tt*3.7+k*4)*ty));reach(p,k,at,r.h,tl,{dir:[-.12,-.30,1],palm:[0,-1,-.1],far:.150,in:.035,pole:[.7,-1,-.3]})}
    look(p,-2.80,1.24,-.15,ty*.85);look(p,-3.80,1.62,.10,during(t,2.2,2.7,4.6,5.0));look(p,-3.25,1.04,.28,during(t,4.8,5.2,6.8,7.2)*.9);look(p,-3.80,1.62,.10,during(t,7.0,7.4,8.5,8.9));p.head[0]+=.16*Math.max(0,Math.sin((t-2.9)*6.5))*during(t,2.9,3,3.7,3.9);cast.set(1,r.x,0,r.z,r.h,.98,p)}
  screen(Math.floor(seg(t,4.9,7.6)*4.01));
  /* ---- the clinician ---- */
  const r=WAY.nurse.at(t),p=body(P[2],r,tt,3),near=during(t,11.9,12.7,18.9,19.4),toTray=x=>smooth(0,1,x);
  /* the needle leads and the hand follows it */
  ax.copy(out).multiplyScalar(.80).add(at.set(.34,.50,.46)).normalize();const skin=track(t,[[14.9,.16],[15.5,.10],[15.65,.03],[16.15,-.016],[16.75,-.016],[17.1,.10],[17.3,.17]])[0],k1=toTray(seg(t,14.85,15.45)),k2=toTray(seg(t,17.25,17.95)),k3=toTray(seg(t,18.35,18.85)),dip=during(t,17.95,18.15,18.25,18.45);
  nd.copy(SY);q0.copy(lay);if(k1>0){nd.lerp(at.copy(dot).addScaledVector(ax,skin),k1);nd.y+=Math.sin(k1*PI)*.10;q0.slerp(q1.setFromUnitVectors(UP,ax),k1)}
  if(k2>0){at.copy(VT);at.y+=.115-.075*dip;nd.lerp(at,k2);nd.y+=Math.sin(k2*PI)*.10;q0.slerp(q1.setFromUnitVectors(UP,V2.set(-.30,.92,.22).normalize()),k2)}if(k3>0){nd.lerp(SY,k3);nd.y+=Math.sin(k3*PI)*.05;q0.slerp(lay,k3)}
  needle.position.copy(nd);needle.quaternion.copy(q0);const grip=V2.set(0,.20,0).applyQuaternion(q0).add(nd).clone();
  /* turning to the trolley and back */
  const tw=Math.max(during(t,12.0,12.5,12.8,13.2),during(t,14.0,14.4,14.9,15.4),during(t,17.3,17.8,19.2,19.6));
  p.hip[0]+=.13*near*(1-tw*.5);p.spine[0]+=.10*near*(1-tw*.6);p.chest[0]+=.09*near*(1-tw);p.spine[1]-=.30*tw;p.chest[1]-=.42*tw;p.hip[1]-=.16*tw;{const w=during(t,12.85,13.15,14.0,14.25),q=during(t,14.95,15.5,17.0,17.4);p.hip[1]+=.10*w;p.spine[1]+=.26*w+.10*q;p.chest[1]+=.36*w+.14*q;p.hip[0]+=.12*w;p.spine[0]+=.06*w}
  const busy=1-during(t,9.0,9.4,40,41);if(busy>0)for(let k=0;k<2;k++){at.set(3.0+(k?.10:-.14)+Math.sin(tt*1.3+k*2)*.05,.93+.02*Math.sin(tt*2.1+k),-.38+Math.sin(tt*.9+k*3)*.03);reach(p,k,at,r.h,busy,{...DOWN,dir:[-.1,-.35,1]})}
  let aimR=null;const right=[];/* [weight, point, grip] in order; later ones win */
  const hold=(w,pt,g)=>{if(w>0)right.push([w,pt.clone(),g])};
  hold(during(t,12.1,12.6,12.75,13.1),SW,PINCH);{const c=during(t,13.0,13.2,14.0,14.2);at.copy(dot).addScaledVector(out,.017);at.y+=Math.cos(tt*8)*.013*c;at.z+=Math.sin(tt*8)*.005*c;at.x+=Math.sin(tt*8)*.012*c;hold(during(t,12.75,13.15,14.0,14.4),at,PEN);if(t>12.62&&t<14.42)swab.position.copy(at)}
  const kS=toTray(seg(t,12.65,13.12)),kB=toTray(seg(t,14.02,14.42));swab.visible=t<14.45;swab.position.copy(SW).lerp(at,kS).lerp(SW,kB);swab.position.y+=Math.sin(kS*PI)*.06+Math.sin(kB*PI)*.06;
  const inHand=t>12.65&&t<14.42;if(inHand){right.length=0;hold(1,swab.position,PEN)}hold(during(t,14.4,14.85,18.85,19.05),grip,PEN);
  /* the vial: on the tray, then carried to the cold box */
  const pick=smooth(18.95,19.25,t),drop=smooth(21.9,22.55,t),slot=at.copy(COOL).add(V2.set(-.04,.075,.02)).clone(),car=ahead(r,-.10,1.12+.012*Math.sin(r.ph*2)*r.mv,.35,V()),vp=VT.clone().lerp(car,smooth(19.2,19.6,t)).lerp(slot,drop);vp.y+=Math.sin(drop*PI)*.16+.03*during(t,19.1,19.4,19.4,19.7);vial.position.copy(vp);vial.visible=t<22.75;crumb.visible=t>18.2;capV.position.y=t>18.35?.086:.086;
  hold(during(t,18.9,19.15,22.6,23.0),at.copy(vp).setY(vp.y+.055),CUP);
  if(right.length){let W=0;const pt=V(),g={dir:[0,0,0],palm:[0,0,0],far:0,in:0};for(const[w,q,G]of right){W=Math.max(W,w);}let S=0;for(const[w,q,G]of right){S+=w;pt.addScaledVector(q,w);for(let j=0;j<3;j++){g.dir[j]+=G.dir[j]*w;g.palm[j]+=G.palm[j]*w}g.far+=(G.far??.115)*w;g.in+=(G.in??.03)*w}pt.multiplyScalar(1/S);g.far/=S;g.in/=S;reach(p,1,pt,r.h-.55*tw,W,g);close(p,1,inHand?.75:.85,W);aimR=W>.6?pt:null}
  /* the other hand steadies the arm, then deals with the lid */
  const st=during(t,12.95,13.4,17.2,17.7);if(st>0){at.set(.735,.905+.003*br,.375);reach(p,0,at,r.h,st,{dir:[.15,-.12,1],palm:[0,-1,.0],far:.105,in:.03,pole:[.8,-.8,-.3]})}
  const lid=during(t,21.45,21.95,22.75,23.2);lidH.rotation.x=-1.75*lid;const lh=Math.max(during(t,21.1,21.45,21.7,22.0),during(t,22.75,22.95,23.2,23.5));if(lh>0){lidH.updateWorldMatrix(true,false);at.set(-.13,.03,.335).applyMatrix4(lidH.matrixWorld);reach(p,0,at,r.h,lh,{dir:[0,.05,1],palm:[0,1,0],far:.13,in:.025})}
  look(p,3.0,.95,-.4,busy*.8);look(p,-.2,1.6,.9,during(t,8.8,9.2,10.6,11.0)*.8);look(p,.6,1.35,.1,during(t,11.4,11.8,12.1,12.4));look(p,TX,.92,TZ,tw);look(p,dot.x,dot.y,dot.z,during(t,12.9,13.2,14.0,14.3)+during(t,14.9,15.4,17.1,17.5));look(p,3.2,1.12,-.45,during(t,20.4,21.0,23.0,23.4));look(p,3.4,1.55,.2,during(t,24.2,24.6,25.8,26.3)*.9);look(p,-.6,1.55,1,during(t,26.2,26.7,40,41)*.9);if(meet>0){/* looking at you replaces looking at her work */p.look.w*=1-meet;look(p,eye.x,eye.y,eye.z,meet)}const put2=()=>cast.set(2,r.x,0,r.z,r.h,.97,p);if(aimR){const q=clasp(2,1,p,aimR,inHand?TIPS:GLOVE,put2);if(inHand)swab.position.copy(q)}else put2();
  /* ---- the courier ---- */
  cool.position.copy(COOL);cool.rotation.y=0;cool.visible=t<29.2;
  if(t<22||t>29.2)cast.hide(3);else{const c=WAY.courier.at(t),q=body(P[3],c,tt,4),g=smooth(24.6,25.1,t),l=smooth(25.1,25.65,t),bow=during(t,24.7,25.1,25.15,25.6);q.hip[0]+=.16*bow-.05*l;q.spine[0]+=.12*bow-.03*l;for(const a of q.arm)a[0]*=1-l;
    ahead(c,0,1.03+.012*Math.sin(c.ph*2)*c.mv,.375,at);if(l>0){cool.position.lerp(at,l);cool.position.y+=Math.sin(l*PI)*.05;cool.rotation.y=wrapPi(c.h-PI)*l}
    if(g>0){cool.updateWorldMatrix(true,false);for(let k=0;k<2;k++){at.set((k?.250:-.250),-.045,.0).applyMatrix4(cool.matrixWorld);reach(q,k,at,c.h,g,{dir:[-.08,-.10,1],palm:[-1,-.05,.0],far:.10,in:.030,pole:[.7,-1,-.5]})}}
    look(q,2.15,1.52,.62,during(t,23.6,24.0,24.4,24.8)*.9);look(q,3.2,1.05,-.45,during(t,24.5,24.8,25.3,25.7)*.9);q.head[0]+=.14*Math.max(0,Math.sin((t-23.9)*8))*during(t,23.9,24,24.3,24.4);cast.set(3,c.x,0,c.z,c.h,1.02,q)}
  /* the dot it leaves */
  const mk=t>17.05;mark.visible=mk;halo.visible=mk&&t<24;if(mk){mark.position.copy(dot).addScaledVector(out,.001);const k=(tt*.9)%1;halo.position.copy(mark.position).addScaledVector(out,.02);halo.quaternion.copy(cam.quaternion);halo.scale.setScalar(1+k*2.2);halo.material.opacity=1-k}
  more&&more();cast.flush()};
let hourN=-1;const light=h=>{if(h===hourN)return;hourN=h;const d=h<16.9,k=d?1-Math.abs(h-13)/9:0;panes.forEach(m=>{const t=d?dayTex:m.userData.dusk||(m.userData.dusk=m.map);m.userData.dusk=m.userData.dusk||m.map;m.map=t;m.color.setScalar(d?1.15+k*.5:1.5)});sunK.intensity=d?2.1+k*.5:1.9;scene.environmentIntensity=d?.52+k*.10:.42;setClock(h)};
const cam2=new THREE.PerspectiveCamera(54,2,.04,80),vpost={ao:1,aoR:.20,bloom:.28,threshold:1.2,expo:.98,vig:.40,con:.12,fade:1,dof:[3,.6,.008]};
/* where you look, how much of it is the spot on your arm, and how far you lean over to see it */
const LOOK=[[1.30,1.47,.64,0,0],[.95,1.24,.62,.25,.4],[1.42,1.18,.58,0,.1],[.80,1.16,.52,.72,1]],vp=V(),vq=V(),vt=V(),tq=V(),R3=V();
const fill=keyLight(scene,0xffffff,0,[-1.6,2.6,-1.4]);fill.target.position.set(1,1.2,.8);fill.intensity=1.35;pov.visible=true;cone.visible=false;light(17.5);
/* the film of the room runs from 12.62, where she stands in front of you, to 15.90, where the needle touches the skin */
const FROM=12.62,SKIN=15.90;let clk=FROM,t0=-1,lean=0,cut=true,say=0,done=false,gaze=0,side=0;
const h={ended:null,run(){clk=FROM;t0=-1;cut=true;done=false;say=0;meet=0;gaze=0;vpost.fade=0},talk(s){say=performance.now()/1000+.25+s.split(' ').length*.27},hold:true,view:null,get at(){return[+clk.toFixed(2),t0]}};
const speed=u=>u<1.5?0:clk<13.7?.95:clk<14.84?.85:clk<15.66?.62:.17;
h.view=show(box,{scene,cam:cam2,post:vpost,mirror:mir,modal:true,hold:()=>h.hold,cap:()=>quality.by(6e5,5e5,3.6e5,[8e5,1.25e6,2.1e6,3.6e6][quality.tier]),size(w,hh){dust.forEach(m=>m.material.uniforms.h.value=hh*quality.dpr())},frame(n,d){WIND.value=n;const dt=Math.min(.1,d||.016);if(h.hold)return play(clk,n,()=>{cast.hide(1);cast.hide(3)});if(t0<0)t0=n;const u=n-t0;
  vpost.fade=clamp((u-.1)/.7);
  if(!done){clk=Math.min(SKIN,clk+dt*speed(u));if(clk>=SKIN){gaze+=dt;if(gaze>1.5){done=true;t0=n-60}}}
  else clk=Math.max(14.86,clk-dt*1.1);
  if(done&&clk<=14.9&&h.ended){const f=h.ended;h.ended=null;f()}
  const L=done?LOOK[0]:clk<12.9?LOOK[0]:clk<13.75?LOOK[1]:clk<14.75?LOOK[2]:LOOK[3];
  meet=lerp(meet,done?(clk<15.3?.95:0):clk<12.75?.92:0,1-Math.exp(-3*dt));
  play(clk,n,()=>{const M=cast.bones,b=3*12;onBone(0,3,0,1.625,.075,R3);onBone(0,3,0,1.47,0,vt);for(let i=0;i<12;i++)M[b+i]=0;M[b+3]=vt.x;M[b+7]=vt.y;M[b+11]=vt.z;/* you do not see your own head */
    cast.hide(1);cast.hide(3);const F=cast.face[2];F.smile=(done?.55:.25)*meet;F.brow=.3*meet;F.ey=.16*(1-meet);F.jaw=n<say?Math.max(0,Math.sin(n*11.3)*.5+Math.sin(n*17.1+1)*.35+.18)*.5:0});
  if(cut)eye.copy(R3);eye.lerp(R3,1-Math.exp(-6*dt));tq.set(L[0],L[1],L[2]).lerp(dot,L[3]);lean=cut?L[4]:lerp(lean,L[4],1-Math.exp(-2.2*dt));if(cut)vq.copy(tq);cut=false;vq.lerp(tq,1-Math.exp(-2.6*dt));
  vp.copy(eye);vp.x+=.24*lean;vp.y+=Math.sin(n*1.7)*.003+.03*lean;vp.z+=.07*lean;vpost.dof[0]=lerp(1.0,vp.distanceTo(dot)+.08,L[3]);vpost.dof[1]=1.0;
  cam2.position.copy(vp);cam2.lookAt(vq);const w=h.view.w,hh=h.view.h,wide=w/hh>1.25;side=lerp(side,done?.30:0,1-Math.exp(-2.4*dt));cam2.fov=wide?54:64;if(wide)cam2.setViewOffset(w,hh,-w*.10,hh*.03,w,hh);else cam2.setViewOffset(w,hh,w*side,hh*.12,w,hh);cam2.updateProjectionMatrix()}});
return h}
