/* "Try it on": one shoulder and arm, sculpted from anatomy, drawn by the same renderer as every other scene on the site. */
import {quill,numberOf,SAMPLE} from './quill.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {view,drawView,makeEnv,shared,quality,stage,clamp,lerp,smooth} from './gfx.js';
import {grain,motes,NOISE,WIND} from './matter.js';
const $=s=>document.querySelector(s),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,box=$('.cfg-stage');
let seed=23;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();
const scene=new THREE.Scene();scene.environment=makeEnv(shared(),{top:0x2b2f36,mid:0x141519,low:0x0c0a09,lights:[[[-2.4,1.5,1.7],0xfff0e0,6,.80],[[2.6,.9,-1.6],0xc6d8ff,8,.86],[[.3,-1,.8],0x5c3d30,.6,.2]]});scene.environmentIntensity=.72;
{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=g.createRadialGradient(256,235,20,256,256,370);r.addColorStop(0,'#34353a');r.addColorStop(.45,'#1a1a1d');r.addColorStop(1,'#050505');g.fillStyle=r;g.fillRect(0,0,512,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;scene.background=t}
const key=new THREE.DirectionalLight(0xffeedd,2.7);key.position.set(-5.4,5.4,3.0);key.castShadow=true;key.shadow.mapSize.setScalar(quality.by(1024,768,512,2048));Object.assign(key.shadow.camera,{left:-3.4,right:3.4,top:3.6,bottom:-3.6,near:1,far:18});key.shadow.bias=-.0005;key.shadow.normalBias=.018;key.shadow.radius=4;key.target.position.set(0,1,0);scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0xbdd0ff,2.3);rim.position.set(5,2.6,-2.2);scene.add(rim);const fill=new THREE.DirectionalLight(0xffe6d8,.55);fill.position.set(2,.5,6);scene.add(fill);

/* ------------------------------------------------ sculpting
   s runs up the arm (elbow at -0.3, shoulder at 3), a runs round it: 0 outer side, +90 degrees triceps, -90 biceps. One unit is about 9.5 cm. */
const bendE=s=>.46*smooth(.20,-.95,s),bendS=s=>1.28*smooth(2.45,3.75,s);
const S0=-3.4,DS=.02,LINE=[];{const p=V(0,S0,0);for(let i=0;i<=390;i++){const s=S0+i*DS;LINE.push(p.clone());const e=bendE(s),b=bendS(s);p.x+=Math.sin(e)*DS;p.y+=Math.cos(e)*Math.cos(b)*DS;p.z-=Math.sin(b)*DS}const o=LINE[Math.round((1.3-S0)/DS)].clone().sub(V(0,1.3,0));LINE.forEach(q=>q.sub(o))}
const TAB=[[-3.4,.26,.33],[-2.4,.33,.405],[-1.6,.43,.475],[-1.0,.495,.515],[-.55,.495,.53],[-.2,.465,.53],[.2,.455,.50],[.7,.515,.485],[1.3,.57,.50],[1.9,.60,.53],[2.5,.64,.585],[3.0,.655,.62],[3.6,.62,.62],[4.4,.60,.60]];
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),rad=s=>{let i=1;while(i<TAB.length-3&&s>TAB[i+1][0])i++;const q=[-1,0,1,2].map(k=>TAB[clamp(i+k,0,TAB.length-1)]),t=clamp((s-q[1][0])/(q[2][0]-q[1][0]));return[cr(q[0][1],q[1][1],q[2][1],q[3][1],t),cr(q[0][2],q[1][2],q[2][2],q[3][2],t)]};
const D=Math.PI/180,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),
/*      angle  width  height  span   swell */
MUSCLE=[[-92,  46,   1.28,   .66,   .150],  // biceps
        [ 66,  34,   1.86,   .50,   .128],  // triceps, outer head
        [122,  40,   1.45,   .70,   .095],  // triceps, long head
        [  0,  58,   2.74,   .66,   .115],  // deltoid
        [ -2,  17,   1.92,   .30,   .038],  // where the deltoid ends in a point
        [-31,  15,   1.90,   .44,  -.044],  // groove between deltoid and biceps
        [ 31,  15,   1.98,   .42,  -.036],  // groove between deltoid and triceps
        [-27,  20,    .70,   .46,   .058],  // brachialis
        [ 11,  10,    .85,   .62,  -.030],  // groove in front of the triceps
        [ 90,  26,    .35,   .34,  -.030],  // flat triceps tendon
        [-28,  26,   -.52,   .56,   .105],  // brachioradialis
        [ 20,  11,   -.26,   .13,   .034],  // outer elbow bone
        [ 92,  20,   -.42,   .17,   .075],  // point of the elbow
        [ 58,  14,   -.40,   .20,  -.026],  // hollow beside it
        [ 24,  26,  -1.15,   .60,   .045]]; // forearm extensors
const VEIN=[[-50,.055,.0060,1.1,[-1.6,2.1]],[-108,.060,.0045,1.9,[-.4,1.5]],[-6,.036,.0055,1.4,[-2.4,-.3]]];
const skinAt=(s,a)=>{const[rx,rz]=rad(s);let r=1/Math.hypot(Math.sin(a)/rx,Math.cos(a)/rz);for(const[c,w,h,sp,k]of MUSCLE){const d=wrap(a-c*D)/(w*D),e=(s-h)/sp;r+=k*Math.exp(-d*d-e*e)}
  for(const[c,w,k,f,[lo,hi]]of VEIN){const d=wrap(a-(c*D+Math.sin(s*1.7*f+c)*.13+Math.sin(s*4.1*f)*.04))/w;r+=k*Math.exp(-d*d)*smooth(lo,lo+.4,s)*smooth(hi,hi-.4,s)*(.6+.4*Math.sin(s*2.3*f+c))}
  /* creases on the front of the elbow */
  const f=wrap(a+Math.PI/2);r-=.012*Math.exp(-f*f/.55)*(Math.exp(-Math.pow((s+.16+f*f*.07)/.022,2))+.7*Math.exp(-Math.pow((s+.33+f*f*.05)/.020,2)));return r};
const row=s=>{const[rx,rz]=rad(s),M=[],F=[];for(const[c,w,h,sp,k]of MUSCLE){const e=(s-h)/sp,x=k*Math.exp(-e*e);if(Math.abs(x)>2e-5)M.push([c*D,1/(w*D),x])}for(const[c,w,k,f,[lo,hi]]of VEIN){const x=k*smooth(lo,lo+.4,s)*smooth(hi,hi-.4,s)*(.6+.4*Math.sin(s*2.3*f+c));if(x>1e-5)F.push([c*D+Math.sin(s*1.7*f+c)*.13+Math.sin(s*4.1*f)*.04,1/w,x])}
  const cre=s>-.6&&s<.1;return a=>{let r=1/Math.hypot(Math.sin(a)/rx,Math.cos(a)/rz);for(const[c,w,x]of M){let d=a-c;if(d>Math.PI)d-=TAU;else if(d<-Math.PI)d+=TAU;d*=w;if(d*d<14)r+=x*Math.exp(-d*d)}for(const[c,w,x]of F){let d=a-c;if(d>Math.PI)d-=TAU;else if(d<-Math.PI)d+=TAU;d*=w;if(d*d<14)r+=x*Math.exp(-d*d)}
    if(cre){let f=a+Math.PI/2;if(f>Math.PI)f-=TAU;r-=.012*Math.exp(-f*f/.55)*(Math.exp(-Math.pow((s+.16+f*f*.07)/.022,2))+.7*Math.exp(-Math.pow((s+.33+f*f*.05)/.020,2)))}return r}};
let lastS=null,lastR=null;const quickAt=(s,a)=>{if(s!==lastS){lastS=s;lastR=row(s)}return lastR(a)};
const place=(s,a,r,o)=>{const i=clamp((s-S0)/DS,0,LINE.length-1.001),k=Math.floor(i),p=LINE[k],q=LINE[k+1],t=i-k,e=bendE(s),b=bendS(s),x=Math.sin(a)*r,z=Math.cos(a)*r;return o.set(lerp(p.x,q.x,t)+x*Math.cos(e),lerp(p.y,q.y,t)-x*Math.sin(e)+z*Math.sin(b),lerp(p.z,q.z,t)+z*Math.cos(b))};
/* a closed sheet: rows of points, the seam kept on the hidden inner side */
function sheet(rows,cols,at){const P=[],I=[],n=cols+1,v=V();for(let i=0;i<rows;i++)for(let j=0;j<=cols;j++){at(i,-Math.PI+j/cols*TAU,v);P.push(v.x,v.y,v.z)}for(let i=0;i<rows-1;i++)for(let j=0;j<cols;j++){const a=i*n+j;I.push(a,a+1,a+n+1,a,a+n+1,a+n)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal,w=V();for(let i=0;i<rows;i++){v.fromBufferAttribute(N,i*n);w.fromBufferAttribute(N,i*n+cols);v.add(w).normalize();N.setXYZ(i*n,v.x,v.y,v.z);N.setXYZ(i*n+cols,v.x,v.y,v.z)}return g}
const hi=quality.tier>1,NS=hi?420:quality.by(230,150,110,230),NA=hi?220:quality.by(130,92,68,130),A0=-3.0,A1=3.2;
const h2=(x,y)=>{const t=Math.sin(x*127.1+y*311.7)*43758.5453;return t-Math.floor(t)},n2=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y);return lerp(lerp(h2(X,Y),h2(X+1,Y),u),lerp(h2(X,Y+1),h2(X+1,Y+1),u),v)};

/* ------------------------------------------------ skin, with the mark drawn into it */
const armG=sheet(NS+1,NA,(i,a,o)=>{const s=lerp(A0,A1,i/NS);place(s,a,quickAt(s,a)+(n2(a*2.2+9,s*1.9)-.5)*.012,o)});
{const n=(NS+1)*(NA+1),m=new Float32Array(n*3);for(let i=0;i<=NS;i++){const s=lerp(A0,A1,i/NS);let c=0,l=null;const v=V(),w=V();for(let j=0;j<=40;j++){place(s,j/40*TAU-Math.PI,quickAt(s,j/40*TAU-Math.PI),v);if(l)c+=v.distanceTo(w);w.copy(v);l=1}for(let j=0;j<=NA;j++){const k=(i*(NA+1)+j)*3;m[k]=-Math.PI+j/NA*TAU;m[k+1]=s;m[k+2]=c/TAU}}armG.setAttribute('aArm',new THREE.BufferAttribute(m,3))}
/* Each design is drawn once, by the processor, into a one-channel picture. Moving, resizing or ageing it only changes numbers in the shader. */
const DN=quality.tier>1?2048:1024,decal=new THREE.DataTexture(new Uint8Array(DN*DN),DN,DN,THREE.RedFormat,THREE.UnsignedByteType);Object.assign(decal,{anisotropy:quality.tier>1?8:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,unpackAlignment:1,needsUpdate:true});
const U={uTex:{value:decal},uAt:{value:new THREE.Vector2(0,1.36)},uSize:{value:1.15},uHeal:{value:0},uInk:{value:0},uAge:{value:0},uSoft:{value:0}};
const FADE='{float fy=smoothstep(-2.05,-.95,vY)*smoothstep(3.75,2.7,vY);outgoingLight*=fy;}\n#include <opaque_fragment>';
const skin=grain(new THREE.MeshStandardMaterial({color:0xb08a6c,roughness:.52,envMapIntensity:.95}),'skin',{ss:[.34,.105,.06],scale:.86,bump:.9}),was=skin.onBeforeCompile;
skin.onBeforeCompile=s=>{was(s);Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aArm;varying vec3 vArm;varying float vY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvArm=aArm;vY=position.y;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vArm;varying float vY;uniform sampler2D uTex;uniform vec2 uAt;uniform float uSize,uHeal,uInk,uAge,uSoft;').replace('#include <opaque_fragment>',FADE)
   .replace('#include <lights_physical_fragment>',`{ /* warmer at the elbow, paler inside, a little uneven everywhere */
     float bl=fb(vO2*1.5+4.),el=exp(-pow((vArm.y+.35)/.42,2.));diffuseColor.rgb*=mix(vec3(1.05,1.02,1.),vec3(.95,.90,.88),smoothstep(.35,.7,bl));diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.84,.78),el*.65*smoothstep(-.2,1.,sin(vArm.x)+.6));
     float vn=smoothstep(.62,.70,fb(vec3(vArm.x*3.2,vArm.y*.9,2.)))*smoothstep(-.3,-1.2,vArm.x);diffuseColor.rgb*=mix(vec3(1.),vec3(.90,.95,1.02),vn*.5);
     vec2 q=vec2((vArm.x-uAt.x)*vArm.z,vArm.y-uAt.y);
     /* the design: ink sits under the skin, so skin texture and shine stay on top of it */
     vec2 t=q/uSize+.5;if(uInk>0.&&t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){float k=pow(mix(texture2D(uTex,t).r,texture2D(uTex,t,1.5).r,uSoft),.72);float sp=n3(vO2*170.)*.5+n3(vO2*60.)*.5;k*=uInk*(.90+.16*sp-uAge*.10*smoothstep(.45,.8,sp));vec3 ink=mix(vec3(.018,.019,.024),vec3(.035,.060,.068),uAge*.7);diffuseColor.rgb=mix(diffuseColor.rgb,mix(ink,diffuseColor.rgb*.16,.35),clamp(k,0.,1.));}
     /* the dot */
     float r=length(q*vec2(1.,1.06))+(n3(vO2*70.)-.5)*.0045,h=uHeal;float R=mix(.0235,.0140,h);float halo=smoothstep(.155,.02,r)*pow(1.-h,1.6);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.50,.45),halo*.74);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.86,.80),smoothstep(R*2.1,R,r)*h*.8);
     vec3 core=mix(vec3(.20,.012,.014),diffuseColor.rgb*vec3(.60,.42,.38),smoothstep(0.,.75,h));float c=smoothstep(R*1.12,R*.80,r);diffuseColor.rgb=mix(diffuseColor.rgb,core,c);roughnessFactor=mix(roughnessFactor,mix(.16,.42,h),c);
     float ht=(smoothstep(.10,.0,r)*.010+smoothstep(R*1.4,R*.5,r)*.0045)*(1.-h*.85);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(ht)*r1+dFdy(ht)*r2));}
     #include <lights_physical_fragment>`)};skin.customProgramCacheKey=()=>'tryon-skin'+stage(skin);
const arm=new THREE.Mesh(armG,skin);arm.castShadow=arm.receiveShadow=true;scene.add(arm);

/* fine hair: sparse on the upper arm, thicker below the elbow, all lying the way it grows */
const hair=(()=>{const hg=new THREE.ConeGeometry(.0010,1,4,4);hg.translate(0,.5,0);{const p=hg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,p.getZ(i)+y*y*.012)}hg.computeVertexNormals()}
  const n=hi?2100:quality.by(900,450,1,900),H=new THREE.InstancedMesh(hg,new THREE.MeshStandardMaterial({color:0x6b4a35,roughness:.45}),n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),v=V(),w=V(),u=V(),t=V();let c=0;
  for(let k=0;k<30000&&c<n;k++){const s=rr(-1.7,2.1),a=rr(-2.2,2.3),d=lerp(.10,1,smooth(.5,-.9,s))*(.35+.65*n2(a*2.5,s*3))*(Math.abs(a)>1.7?.35:1);if(rnd()>d)continue;const r=quickAt(s,a);place(s,a,r,v);place(s,a+.01,quickAt(s,a+.01),u).sub(v);place(s+.01,a,r,t).sub(v);w.crossVectors(u,t).normalize();t.normalize();u.normalize();const l=rr(.030,.066)*lerp(.75,1.25,smooth(.4,-.8,s));w.multiplyScalar(.36).addScaledVector(t,-1).addScaledVector(u,rr(-.05,.55)).normalize();q.setFromUnitVectors(V(0,1,0),w);m.compose(v.addScaledVector(w,-.003),q,w.set(1,l,1));H.setMatrixAt(c++,m)}H.count=c;H.receiveShadow=true;H.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvY=(instanceMatrix*vec4(position,1.)).y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <opaque_fragment>',FADE)};H.material.customProgramCacheKey=()=>'tryon-hair';scene.add(H);return H})();

/* ------------------------------------------------ the T-shirt: sleeve with a stitched hem, and the body behind it */
const cloth=(c,o={})=>{const m=grain(new THREE.MeshStandardMaterial({color:c,roughness:.93,side:THREE.DoubleSide,envMapIntensity:.7}),'cloth',{ss:[.05,.06,.07],bump:.55,...o}),w=m.onBeforeCompile;m.onBeforeCompile=s=>{w(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvY=position.y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*.10;'+FADE)};m.customProgramCacheKey=()=>'tryon-cloth'+stage(m);return m},shirt=cloth(0x56616a);
{const HEM=2.12,rows=[[HEM+.34,.004,0],[HEM+.12,.016,0],[HEM+.02,.030,.3],[HEM+.002,.040,.6],[HEM,.052,1],[HEM+.004,.064,1],[HEM+.012,.070,1]];const n=hi?150:quality.by(80,54,40,80);for(let i=1;i<=n;i++)rows.push([HEM+.012+Math.pow(i/n,1.25)*1.75,.070,1]);
 const g=sheet(rows.length,hi?260:quality.by(140,96,72,140),(i,a,o)=>{const[s,b,k]=rows[i],u=s-HEM,pull=Math.exp(-Math.pow(wrap(a-2.5)/1.1,2));
   let f=.030*smooth(.9,0,u)*(1+.8*Math.cos(a-.35))+.020*Math.sin(a*3+u*7.5+1.7*Math.sin(a*2+u*2))*smooth(-.05,.35,u)+.011*Math.sin(a*5.3-u*13+Math.sin(u*9)*1.4)*smooth(.05,.5,u)+(n2(a*2.6+3,u*4.2)-.5)*.050*smooth(0,.3,u)+.018*Math.sin(u*24+a*1.8)*pull*smooth(.1,.5,u)+.012*Math.sin(a*4+.8)*smooth(.35,0,u);
   f-=.0075*(Math.exp(-Math.pow((u-.125)/.008,2))+Math.exp(-Math.pow((u-.150)/.008,2)))+.004*Math.sin(a*90)*Math.exp(-Math.pow((u-.1375)/.022,2))*0;place(s,a,quickAt(Math.min(s,3.4),a)+b+Math.max(-.02,f)*k,o)});
 const m=new THREE.Mesh(g,shirt);m.castShadow=m.receiveShadow=true;scene.add(m);
 /* chest, back and the slope up to the neck */
 const T=[[-3.2,1.12,1.72],[-1.6,1.06,1.62],[-.2,1.10,1.68],[1.0,1.20,1.80],[2.0,1.24,1.92],[2.6,1.17,2.08],[2.95,1.04,2.10],[3.2,.88,1.88],[3.42,.72,1.42],[3.6,.60,.95],[3.8,.54,.62],[4.0,.52,.56]],at=y=>{let i=1;while(i<T.length-3&&y>T[i+1][0])i++;const q=[-1,0,1,2].map(k=>T[clamp(i+k,0,T.length-1)]),t=clamp((y-q[1][0])/(q[2][0]-q[1][0]));return[1,2].map(k=>cr(q[0][k],q[1][k],q[2][k],q[3][k],t))};
 const R=hi?190:quality.by(100,64,48,100),tg=sheet(R,hi?220:quality.by(120,80,60,120),(i,a,o)=>{const y=lerp(-3.2,4,i/(R-1)),[dx,dz]=at(y),s=Math.sin(a),c=Math.cos(a),e=.86,X=Math.sign(s)*Math.pow(Math.abs(s),e)*dx,Z=Math.sign(c)*Math.pow(Math.abs(c),e)*dz,arm0=Math.exp(-Math.pow(wrap(a)/.9,2)),k=1+.018*Math.sin(a*4+y*2.2+Math.sin(y*1.7)*1.5)+(n2(a*3.1+5,y*1.7)-.5)*.055+.016*Math.sin((y-c*.8)*9+a*2)*arm0*smooth(-.5,1.5,y)-.06*Math.max(0,-s)*Math.exp(-Math.pow((y-.3)/1.3,2));o.set(X*k+.06,y,Z*k-2.42)});
 const t=new THREE.Mesh(tg,shirt);t.castShadow=t.receiveShadow=true;scene.add(t)}
const dust=motes(scene,110,[[-2.6,-.8,-1.2],[2.6,3,2.2]],0xffe6cc,.010,.30);

/* ------------------------------------------------ the designs, drawn in white on black at high resolution */
const st={mark:'dot',num:'EF-2034-00413',skin:'#e2b896',u:0,v:.52,s:1,t:0};
const STAGES=[{l:'1 day after donating',d:'Day 1',heal:0,ink:0,age:0,blur:0},{l:'1 week after donating',d:'Week 1',heal:.34,ink:0,age:0,blur:0},{l:'1 month after donating',d:'Month 1',heal:.66,ink:1,age:0,blur:.6},{l:'6 months after donating',d:'Month 6',heal:.88,ink:.97,age:.45,blur:.9},{l:'1 year after donating',d:'Year 1',heal:1,ink:.94,age:1,blur:1.4}];
/* one flight feather, barb by barb: x along the shaft, both vanes, a few splits */
function plume(c,L,wl,wr,bend,seed0,lw=1){let sd=seed0;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,sp=t=>[bend*4*t*(1-t),-L*t];c.lineCap='round';
  c.lineWidth=5.4*lw;c.beginPath();c.moveTo(...sp(0));for(let i=1;i<=40;i++)c.lineTo(...sp(i/40));c.stroke();c.lineWidth=8*lw;c.beginPath();c.moveTo(...sp(0));c.lineTo(...sp(.13));c.stroke();
  const n=Math.round(L/7.2);for(const s of[-1,1]){let gap=0;for(let i=0;i<n;i++){const t=.13+.86*i/n;if(gap>0){gap--;continue}if(r()<.028){gap=2+Math.floor(r()*2)}const w=(s<0?wl:wr)*Math.pow(Math.sin(Math.min(1,(t-.09)*1.12)*Math.PI*.5),.55)*Math.pow(Math.max(0,1-Math.pow(t,5.5)),.6)*(.95+r()*.07),[x,y]=sp(t);c.lineWidth=(1.7+r()*.9)*lw;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*w*.52,y-w*.24,x+s*w,y-w*(.74+r()*.05));c.stroke()}}
  /* down at the base */
  c.lineWidth=1.3*lw;for(let i=0;i<16;i++){const t=.045+.1*r(),[x,y]=sp(t),s=r()<.5?-1:1;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+s*14,y-6,x+s*(20+r()*16),y+12*(r()-.3),x+s*(26+r()*22),y-14+r()*26);c.stroke()}}
/* the feather is the one on the ticket, with its ring around the dot */
const hand=()=>window.efHandNow||SAMPLE;
const DRAW={feather(c){c.save();c.rotate(.16);quill(c,492,hand(),{hole:2.1,fine:.82});c.restore()},
  wings(c){/* a vulture seen from below: broad arms, seven fingered primaries on each side, short tail */
    for(const s of[-1,1]){c.save();c.scale(s,1);for(let i=0;i<7;i++){const a=lerp(1.16,2.42,i/6),q=[lerp(262,246,i/6),lerp(-66,-14,i/6)];c.save();c.translate(q[0],q[1]);c.rotate(a);plume(c,[196,222,230,222,204,182,160][i],9+i*1.1,17+i*1.4,-9,31+i*7,.62);c.restore()}
      for(let i=0;i<13;i++){const x=lerp(262,34,i/12);c.save();c.translate(x,lerp(18,-2,i/12)-26+Math.sin(i/12*Math.PI)*-10);c.rotate(Math.PI*lerp(.90,1.0,i/12));plume(c,lerp(150,112,i/12),11,14,-3,131+i*3,.58);c.restore()}
      for(let k=0;k<3;k++)for(let i=0;i<17-k*2;i++){const x=lerp(268-k*6,26,i/(16-k*2)),y=-54+k*19+Math.sin(i/(16-k*2)*Math.PI)*-13;c.lineWidth=1.7;c.beginPath();c.moveTo(x-7,y);c.quadraticCurveTo(x-6,y+20,x+2,y+25);c.quadraticCurveTo(x+9,y+18,x+8,y);c.stroke();c.lineWidth=1;c.beginPath();c.moveTo(x+.5,y+2);c.lineTo(x+1.5,y+20);c.stroke()}
      c.lineWidth=5;c.beginPath();c.moveTo(20,-62);c.bezierCurveTo(90,-104,180,-104,262,-66);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(24,-52);c.bezierCurveTo(92,-92,180,-92,258,-58);c.stroke();
      c.lineWidth=2.4;c.beginPath();c.moveTo(0,-112);c.bezierCurveTo(16,-108,17,-92,14,-80);c.bezierCurveTo(24,-66,30,-30,24,20);c.bezierCurveTo(20,50,16,64,12,76);c.stroke();for(let i=0;i<4;i++){c.save();c.translate(4+i*8,66);c.rotate(Math.PI-.10*i);plume(c,92-i*7,7,9,0,201+i,.55);c.restore()}
      for(let i=0;i<26;i++){const y=-64+i*5,w=20*Math.sin((i+3)/30*Math.PI);c.lineWidth=1.4;c.beginPath();c.moveTo(w*.75,y);c.lineTo(w*.55,y+9);c.moveTo(w*.35,y+2);c.lineTo(w*.25,y+10);c.stroke()}c.restore()}
    c.beginPath();c.ellipse(0,-116,8,12,0,0,7);c.fill();c.beginPath();c.moveTo(-5,-122);c.quadraticCurveTo(0,-146,3,-134);c.lineTo(5,-122);c.fill()},
  number(c){c.font='500 104px "IBM Plex Mono", monospace';c.textAlign='center';c.textBaseline='middle';const t=st.num.toUpperCase().slice(0,16),w=c.measureText(t).width,k=Math.min(1,900/w);c.scale(k,k);c.fillText(t,0,96)}};
let inked='';const drawn=new Map();
function ink(){const id=st.mark==='number'?'number:'+st.num:st.mark==='feather'?'feather:'+numberOf(hand()):st.mark;if(st.mark==='dot'||id===inked)return;inked=id;let px=drawn.get(id);
  if(!px){const c=document.createElement('canvas');c.width=c.height=DN;const g=c.getContext('2d',{willReadFrequently:true}),k=DN/1024;g.fillStyle='#000';g.fillRect(0,0,DN,DN);g.setTransform(k,0,0,k,DN/2,DN/2);g.fillStyle=g.strokeStyle='#fff';DRAW[st.mark](g);
    const d=g.getImageData(0,0,DN,DN).data;px=new Uint8Array(DN*DN);for(let y=0;y<DN;y++){const o=(DN-1-y)*DN,q=y*DN*4;for(let x=0;x<DN;x++)px[o+x]=d[q+x*4]}c.width=c.height=0;if(st.mark!=='number'&&st.mark!=='feather')drawn.set(id,px)}
  decal.image.data=px;decal.needsUpdate=true}
function draw(){const S=STAGES[st.t];U.uAt.value.set(st.u*TAU,-.2+3*st.v);U.uSize.value=1.15*st.s*(st.mark==='number'?1.1:st.mark==='wings'?1.12:1.22);U.uHeal.value=S.heal;U.uAge.value=S.age;U.uInk.value=st.mark==='dot'?0:S.ink;
  const sc=new THREE.Color(st.skin);skin.color.copy(sc).multiplyScalar(.66);hair.material.color.copy(sc).multiplyScalar(.30);
  U.uSoft.value=S.blur/1.4;ink();
  const d=$('#cfgday');if(d.textContent!==S.d){d.textContent=S.d;d.classList.remove('tick');void d.offsetWidth;d.classList.add('tick')}$('#c-tl').textContent=S.l}

/* ------------------------------------------------ view */
const cam=new THREE.PerspectiveCamera(28,1,.1,40),HOME={p:V(-1.55,1.62,6.25),t:V(.0,1.06,0)};cam.position.copy(HOME.p);
const post={ao:1,aoR:.34,bloom:.16,threshold:1.2,expo:1.0,vig:.30,con:.12,dof:[5,.55,.016]};let near=1,ctl=null,goal=null,idle=0,dir=1;
const vw=view(box,{scene,cam,still:1,post,modal:true,size(w,h){near=w/h>1?.92:1;dust.material.uniforms.h.value=h*quality.dpr()},frame(t,dt){WIND.value=t;
  if(ctl){if(goal){const k=1-Math.pow(.0025,dt||.016);cam.position.lerp(goal.p,k);ctl.target.lerp(goal.t,k);if(cam.position.distanceTo(goal.p)<.012)goal=null}
    ctl.autoRotate=!goal&&performance.now()>idle;if(ctl.autoRotate){const a=ctl.getAzimuthalAngle();if(a>.62)dir=1;if(a<-.66)dir=-1;ctl.autoRotateSpeed=dir*.55}ctl.update()}
  post.dof[0]=Math.max(1,cam.position.distanceTo(ctl?ctl.target:HOME.t)-.50)}});
vw.c.setAttribute('role','img');vw.c.setAttribute('aria-label','3D preview of an upper arm with the sampling dot and your chosen design');
ctl=new OrbitControls(cam,vw.c);ctl.target.copy(HOME.t);Object.assign(ctl,{enablePan:false,enableDamping:true,dampingFactor:.08,enableZoom:false,minDistance:2.1,maxDistance:7.2,minPolarAngle:.95,maxPolarAngle:2.05,minAzimuthAngle:-1.35,maxAzimuthAngle:1.35,rotateSpeed:.7});
const poke=(ms=7000)=>{idle=performance.now()+ms};poke(3500);
/* the page keeps scrolling over the arm until you take hold of it */
const touch=matchMedia('(pointer:coarse)').matches;if(touch)ctl.enableZoom=true;vw.c.addEventListener('pointerdown',()=>{ctl.enableZoom=true});vw.c.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!e.buttons)ctl.enableZoom=false});
ctl.addEventListener('start',()=>{goal=null;poke();$('#cfghint').style.opacity=0});ctl.addEventListener('end',()=>poke());
function turnToMark(d){const a=clamp(U.uAt.value.x,-1.3,1.3),p=place(U.uAt.value.y,a,0,V()),y=clamp(p.y,.7,2.0),r=d||clamp(cam.position.distanceTo(ctl.target),2.6,5.2);goal={t:V(p.x,y,0),p:V(p.x+Math.sin(a)*r,y+.18*r*.5,Math.cos(a)*r)};poke(9000)}

/* ------------------------------------------------ controls */
const pick=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;[...$(id).children].forEach(x=>x.classList.toggle('on',x===b));f(b)});
pick('#c-mark',b=>{st.mark=b.dataset.v;$('#c-num').hidden=st.mark!=='number';if(st.mark!=='dot'&&st.t<2){st.t=2;$('#c-t').value=2;window.efFill&&window.efFill($('#c-t'))}draw();turnToMark(st.mark==='dot'?3.6:4.4)});
pick('#c-skin',b=>{st.skin=getComputedStyle(b).getPropertyValue('--c').trim();draw()});
let typing=0;$('#c-num').addEventListener('input',e=>{st.num=e.target.value||' ';clearTimeout(typing);typing=setTimeout(draw,140)});
for(const[id,k]of[['#c-v','v'],['#c-u','u'],['#c-s','s'],['#c-t','t']])$(id).addEventListener('input',e=>{st[k]=+e.target.value;draw();if(k==='u'||k==='v')turnToMark()});
$('#c-reset').onclick=()=>{goal={p:HOME.p.clone(),t:HOME.t.clone()};poke()};
$('#c-save').onclick=()=>{drawView(vw,performance.now(),true);const a=document.createElement('a');a.download='eternal-flight-mark.png';a.href=vw.c.toDataURL('image/png');a.click();const b=$('#c-save');b.textContent='Saved';setTimeout(()=>b.textContent='Save a picture',1600)};
window.efRedraw=()=>{inked='';draw()};
$('#c-use').onclick=()=>window.openModal&&window.openModal();
(document.fonts?document.fonts.load('500 40px "IBM Plex Mono"').catch(()=>{}):Promise.resolve()).then(()=>{draw();$('#cfgload').remove()});
window.efArm={st,draw,cam,ctl,view:vw,turnToMark,set goal(g){goal=g}};
