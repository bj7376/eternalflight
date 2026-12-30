/* Solids and surfaces for the site scenes: every edge is rounded, every normal is shared, and each material has its own
   procedural grain. The game keeps its low-poly look; this file is only for the close-up scenes. */
import * as THREE from 'three';
import {mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {quality,clamp,FULL} from './gfx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
export const DET={value:1},WIND={value:0};const setDet=()=>DET.value=quality.tier>=1?1:0;setDet();quality.on(setDet);

/* ------------------------------------------------ solids */
const boxes=new Map();
/** A box with properly rounded edges and smooth normals. */
export function bev(w,h,d,b=.02,seg){b=Math.min(b,w*.49,h*.49,d*.49);const n=seg||(b<.007?1:b<.03?2:4),key=[w,h,d,b,n].map(x=>x.toFixed(4)).join();if(boxes.has(key))return boxes.get(key);
  const P=[],N=[],U=[],I=[],m=2*n+2,H=[w/2-b,h/2-b,d/2-b],S=[w/2,h/2,d/2];
  for(let ax=0;ax<3;ax++)for(const s of[1,-1]){const u=(ax+1)%3,v=(ax+2)%3,base=P.length/3;for(let j=0;j<m;j++)for(let i=0;i<m;i++){const a=i<=n?-(1-i/n)*Math.PI/4:(i-n-1)/n*Math.PI/4,c=j<=n?-(1-j/n)*Math.PI/4:(j-n-1)/n*Math.PI/4,D=[0,0,0];D[ax]=s;D[u]=Math.tan(a);D[v]=Math.tan(c);const l=Math.hypot(...D),q=[0,0,0];q[ax]=s*H[ax]+D[ax]/l*b;q[u]=(i<=n?-1:1)*H[u]+D[u]/l*b;q[v]=(j<=n?-1:1)*H[v]+D[v]/l*b;P.push(...q);N.push(D[0]/l,D[1]/l,D[2]/l);U.push(q[u]/S[u]*.5+.5,q[v]/S[v]*.5+.5)}
    for(let j=0;j<m-1;j++)for(let i=0;i<m-1;i++){const a=base+j*m+i,c=a+1,e=a+m,f=e+1;s>0?I.push(a,c,f,a,f,e):I.push(a,f,c,a,e,f)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);boxes.set(key,g);return g}
/** Revolves [r,y] points; corners sharper than ~35 degrees stay crisp. */
export function turn(pts,seg=48,crease=.6){const E=[];for(let i=0;i<pts.length-1;i++){const[a,b]=[pts[i],pts[i+1]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;E.push([dy/l,-dx/l])}
  const P=[],N=[],U=[],I=[];let row=0;const ring=(p,n)=>{for(let j=0;j<=seg;j++){const a=j/seg*TAU,s=Math.sin(a),c=Math.cos(a);P.push(p[0]*s,p[1],p[0]*c);N.push(n[0]*s,n[1],n[0]*c);U.push(j/seg,p[1])}return row++};
  let prev=-1;pts.forEach((p,i)=>{const a=E[i-1],b=E[i],same=a&&b&&Math.acos(clamp(a[0]*b[0]+a[1]*b[1],-1,1))<crease,av=()=>{const x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y)||1;return[x/l,y/l]};
    if(a){const r=ring(p,same?av():a);for(let j=0;j<seg;j++){const A=prev*(seg+1)+j,B=r*(seg+1)+j;I.push(A,A+1,B+1,A,B+1,B)}prev=r}if(b&&!same)prev=ring(p,b)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
/** A cylinder whose rims are rounded. Same arguments as three's own. */
export function cyl(rt,rb,h,_=0,__=1,open=false){const R=Math.max(rt,rb),seg=R>.5?72:R>.15?48:R>.05?32:R>.015?18:10,y=h/2;if(open)return turn([[rb,-y],[rt,y]],seg);const b=Math.min(R*.18,h*.22,.03),k=R>.05?3:2,p=[[0,-y]],arc=(cx,cy,a0,a1)=>{for(let i=0;i<=k;i++){const a=a0+(a1-a0)*i/k;p.push([Math.max(0,cx+Math.cos(a)*b),cy+Math.sin(a)*b])}};
  if(rb>b*1.2)arc(rb-b,-y+b,-Math.PI/2,0);else p.push([rb,-y]);if(rt>b*1.2)arc(rt-b,y-b,0,Math.PI/2);else p.push([rt,y]);p.push([0,y]);return turn(p,seg,.9)}
/** Shares normals on any geometry, except across edges sharper than `a`. */
export function soft(g,a=.7){g=g.clone();for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k);g=mergeVertices(g,1e-4);return toCreasedNormals(g,a)}
/** Merges the still parts of a group into one mesh per material. */
export function fuse(parent){const sets=new Map();parent.updateMatrixWorld(true);[...parent.children].forEach(o=>{if(!o.isMesh||o.isInstancedMesh||o.children.length||o.material.map||o.material.transparent||o.geometry.attributes.color||!o.geometry.attributes.normal||!o.visible||o.userData.live)return;const k=o.material.uuid+o.castShadow+o.receiveShadow+o.renderOrder;(sets.get(k)||sets.set(k,[]).get(k)).push(o)});
  sets.forEach(L=>{if(L.length<2)return;const P=[],N=[],v=V(),nm=new THREE.Matrix3();L.forEach(o=>{o.updateMatrix();nm.getNormalMatrix(o.matrix);const flip=o.matrix.determinant()<0,g=o.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index,c=ix?ix.count:p.count;for(let i=0;i<c;i++){const j0=flip?i-i%3+[0,2,1][i%3]:i,j=ix?ix.getX(j0):j0;v.fromBufferAttribute(p,j).applyMatrix4(o.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,j).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z)}parent.remove(o)});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));const m=new THREE.Mesh(g,L[0].material);m.castShadow=L[0].castShadow;m.receiveShadow=L[0].receiveShadow;m.renderOrder=L[0].renderOrder;parent.add(m)})}

/* ------------------------------------------------ surfaces */
export const NOISE=`float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+7.)*.28+n3(p*4.3+3.)*.17;}
vec2 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 q=i+g;vec3 o=g+vec3(h1(q),h1(q+19.1),h1(q+41.7))*.85-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}`;
/* Each kind sets: T colour multiplier, hgt height in metres, dR roughness change. fw is metres per pixel; F(size) fades detail before it can shimmer. */
const KIND={
  plain:'',
  plastic:`hgt=(n3(p*700.)*.00004)*F(.0014);dR=(fb(p*7.)-.5)*.16;T*=.985+.03*n3(p*5.);`,
  paint:`hgt=n3(p*95.)*.00010*F(.01);dR=(fb(p*4.)-.5)*.10;float dirt=smoothstep(.62,.05,p.y+fb(p*5.)*.30-.10);T*=mix(vec3(1.),vec3(.52,.47,.40),dirt*.62);dR+=dirt*.35;`,
  vinyl:`vec2 w=vor(p*230.);hgt=(smoothstep(.02,.30,w.y-w.x)*.00016+n3(p*vec3(14.,30.,18.))*.0016)*F(.0044)+n3(p*11.)*.004;T*=.90+.16*n3(p*13.);dR=(1.-smoothstep(.0,.3,w.y-w.x))*.18*F(.0044)+(fb(p*6.)-.5)*.14;`,
  wood:`vec3 q=GR(p);float r=fb(vec3(q.x*1.1,q.y*13.,q.z*13.)),g=n3(vec3(q.x*7.,q.y*230.,q.z*230.)),ln=.5+.5*sin(r*46.);T*=mix(vec3(.66,.60,.54),vec3(1.14,1.10,1.06),r*.65+ln*.22+g*.18*F(.004));hgt=(g*.00012+ln*.00006)*F(.004);dR=(ln-.5)*.10+g*.08;`,
  plaster:`hgt=(n3(p*190.)*.00035+n3(p*62.)*.0007)*F(.005)+fb(p*3.)*.0022;T*=.93+.12*fb(p*2.2);dR=.0;`,
  metal:`vec3 q=GR(p);float s=n3(vec3(q.x*5.,q.y*520.,q.z*520.));hgt=s*.000035*F(.002);dR=(s-.5)*.16*F(.002)+(fb(p*7.)-.45)*.22;T*=.96+.06*fb(p*9.);`,
  cloth:`float wv=sin(p.x*2300.)*sin(p.z*2300.+p.y*2300.);float w=fb(p*vec3(9.,7.,9.));hgt=w*.010+wv*.00006*F(.0027);T*=.86+.24*w+wv*.03*F(.0027);`,
  rubber:`hgt=n3(p*260.)*.00014*F(.004);T*=.85+.3*fb(p*8.);dR=(fb(p*11.)-.5)*.2;`,
  stone:`float a=fb(p*6.),b=fb(p*31.);hgt=a*.022+b*.005*F(.03)+n3(p*170.)*.0011*F(.006);T*=mix(vec3(.62,.60,.58),vec3(1.18,1.14,1.06),a*.6+b*.5);T=mix(T,vec3(1.35,1.36,1.38),smoothstep(.55,.95,vN2.y)*smoothstep(.45,.65,b)*.35);`,
  soil:`float a=fb(p*1.3),b=fb(p*8.),c=n3(p*44.),d=n3(p*130.);vec2 v=vor(p*vec3(17.,9.,17.));float peb=smoothstep(.30,.16,v.x)*step(.70,h1(floor(p*17.)+3.));hgt=b*.030+c*.0065*F(.022)+d*.0020*F(.008)+peb*.010*F(.05);T*=mix(vec3(.56,.52,.48),vec3(1.22,1.17,1.08),clamp(a*.5+b*.42+c*.25*F(.022),0.,1.));T=mix(T,vec3(1.02,1.0,.97),peb*.55*F(.05));float fr=smoothstep(.50,.78,fb(p*2.6+9.))*smoothstep(.35,.62,c);T=mix(T,vec3(1.62,1.72,1.86),fr*.42);`,
  meat:`vec3 w=p+vec3(0.,1.,1.)*(fb(p*vec3(1.7,2.,2.))-.5)*.22;float bd=fb(vec3(w.x*1.1,w.yz*9.)),g=n3(vec3(w.x*3.2,w.yz*46.)),h=n3(vec3(w.x*7.,w.yz*120.))*F(.009);float f=smoothstep(.60,.74,fb(vec3(w.x*2.6+5.,w.yz*13.)))*(.35+.65*g);T*=mix(vec3(.40,.34,.36),vec3(.98,.80,.80),bd*.55+g*.30+h*.15);T=mix(T,vec3(.46,.24,.18)/max(diffuseColor.rgb,vec3(.03)),f*.42);hgt=(bd*.012+g*.0042+h*.0014)*(.35+.65*F(.03))+fb(p*4.)*.02;dR=(fb(p*8.)-.55)*.40;`,
  leaf:`hgt=n3(p*vec3(120.,20.,120.))*.0006*F(.008);T*=.8+.4*fb(p*14.);`,
  floor:`float bw=.24,bx=p.x/bw,id=floor(bx),off=h1(vec3(id,3.,7.))*2.6,bz=(p.z+off)/2.4,id2=floor(bz);vec3 sd=vec3(id*3.1,0.,id2*5.7);vec3 q=vec3(p.z*1.0,p.x*13.,0.)+sd;float r=fb(q),g=n3(vec3(p.z*8.,p.x*240.,1.)+sd),ln=.5+.5*sin(r*40.);float t=h1(vec3(id,id2,5.));T*=mix(.74,1.22,t)*mix(vec3(.72,.66,.60),vec3(1.16,1.10,1.02),r*.6+ln*.22+g*.2*F(.004));vec2 e=vec2(abs(fract(bx)-.5)*bw,abs(fract(bz)-.5)*2.4);float gap=max(smoothstep(bw*.5-.0035-fw,bw*.5-.001,e.x),smoothstep(1.2-.0035-fw,1.2-.001,e.y));T*=1.-gap*.72;hgt=-gap*.0012+(g*.00010+ln*.00005)*F(.004)+n3(p*3.)*.0010;dR=(ln-.5)*.10+(fb(p*1.7)-.45)*.26+gap*.4;`,
  skin:`vec2 v=vor(p*vec3(120.,150.,150.)),v2=vor(p*vec3(300.,360.,360.)+5.);float m=fb(p*vec3(5.,7.,7.)),ck=smoothstep(.0,.22,v.y-v.x)*.6+smoothstep(.0,.25,v2.y-v2.x)*.4;hgt=ck*.00042*F(.007)+n3(p*17.)*.0011+m*.003;T*=mix(vec3(.93,.80,.74),vec3(1.05,1.05,1.03),m);T*=mix(vec3(1.),mix(vec3(.90,.80,.76),vec3(1.),ck),.6*F(.007));float fk=smoothstep(.19,.07,vor(p*vec3(8.,10.,10.)).x)*step(.68,h1(floor(p*vec3(8.,10.,10.))));T*=mix(vec3(1.),vec3(.74,.58,.48),fk*.45);dR=-.10*ck+(m-.5)*.14;`};
const MEAN={meat:[.70,.57,.57],wood:[.92,.88,.84],soil:[.86,.82,.77],stone:[.92,.90,.86],skin:[1,.95,.93],cloth:[.98,.98,.98],floor:[.95,.90,.84]};
/* flesh keeps its grain and its threads of fat even on a slow computer */
const SOFT=k=>`{vec3 p=vO2*${k.toFixed(3)};float g=n3(vec3(p.x*2.4,p.yz*24.)),f=smoothstep(.60,.84,n3(vec3(p.x*3.1+5.,p.yz*15.)))*(.4+.6*g);diffuseColor.rgb*=.62+.72*g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.23,.18),f*.50);roughnessFactor=clamp(roughnessFactor+(g-.5)*.35,.2,1.);}`;
const GRAIN={x:'p',y:'p.yxz',z:'p.zxy'};
/* light that sinks into skin and wax and comes back out red */
const WRAP=`{
  #if NUM_DIR_LIGHTS>0
  for(int i=0;i<NUM_DIR_LIGHTS;i++){float nl=dot(normal,directionalLights[i].direction);float w=max(0.,(nl+.5)/1.5)-max(0.,nl);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[i].color*w*uSS*.55;}
  #endif
  float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSS*pow(1.-ndv,2.)*(irradiance+.12)*.8;}`;
/** Gives a standard material the grain of a real surface. */
export function grain(m,kind='plastic',o={}){const ON=/meat|wood|floor/.test(kind)?'true':'uDet>.5';const ss=o.ss?new THREE.Color(...o.ss):null,was=m.onBeforeCompile,wk=m.customProgramCacheKey?m.customProgramCacheKey():'';m.userData.lite=true;m.onBeforeCompile=s=>{was&&was.call(m,s);s.uniforms.uDet=DET;if(ss)s.uniforms.uSS={value:ss};
    const lite=m.userData.lite&&!FULL.on;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO2,vN2;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO2=position;vN2=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vO2,vN2;uniform float uDet;${ss?'uniform vec3 uSS;':''}${NOISE}\n#define GR(p) (${GRAIN[o.along||'x']})`)
;if(lite)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`${o.map?'#include <roughnessmap_fragment>':'float roughnessFactor=roughness;'}float hgt=0.;diffuseColor.rgb*=vec3(${(MEAN[kind]||[1,1,1]).map(x=>x.toFixed(3))});${kind==='meat'?SOFT(o.scale||1):''}`);else s.fragmentShader=s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`${o.map?'#include <roughnessmap_fragment>\nfloat hgt=0.;':'float roughnessFactor=roughness,hgt=0.;'}if(${ON}){vec3 p=vO2*${(o.scale||1).toFixed(3)},T=vec3(1.);float dR=0.,fw=length(fwidth(p))*.7;\n#define F(s) (1.-smoothstep(.22,.6,fw/(s)))\n${KIND[kind]}\ndiffuseColor.rgb*=T;roughnessFactor=clamp(roughnessFactor+dR,.05,1.);}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nif(${ON}){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(hgt)*r1+dFdy(hgt)*r2)*${((o.bump??1)/(o.scale||1)).toFixed(3)};normal=normalize(abs(dt)*normal-gr);}`);
    if(ss)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+WRAP)};m.customProgramCacheKey=()=>wk+'gr'+kind+(o.along||'')+(o.scale||1)+(o.bump??1)+(ss?'s':'')+(o.map?'m':'')+(m.userData.lite&&!FULL.on?'L':'');return m}

/* ------------------------------------------------ grass: curved blades with wind, thousands in one draw call */
export function grass(parent,n,place,c0,c1,h=.2,o={}){const S=4,P=[],I=[];for(let i=0;i<=S;i++){const t=i/S,w=(1-t*t)*.5+.04;if(i<S)P.push(-w,t,0,w,t,0);else P.push(0,t,0)}for(let i=0;i<S-1;i++){const a=i*2;I.push(a,a+1,a+3,a,a+3,a+2)}I.push((S-1)*2,(S-1)*2+1,S*2);
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(I);const A=[],B=[],C=[],a=new THREE.Color(c0),b=new THREE.Color(c1),k=new THREE.Color(),r=o.rnd||Math.random;let m=0;
  for(let i=0;i<n;i++){const p=place(i);if(!p)continue;for(let j=0;j<(o.per||9);j++){const q=r()*TAU,d=Math.pow(r(),.6)*h*(o.spread||.55),l=h*(.35+r()*r()*1.05);A.push(p[0]+Math.cos(q)*d,p[2]||0,p[1]+Math.sin(q)*d,l);B.push(r()*TAU,.15+r()*.75,.010+r()*.011,r());k.copy(a).lerp(b,r()).multiplyScalar(.75+r()*.45);C.push(k.r,k.g,k.b);m++}}
  /* shuffle, so a lower count thins the field evenly */
  for(let i=m-1;i>0;i--){const j=Math.floor(r()*(i+1));for(const[X,w]of[[A,4],[B,4],[C,3]])for(let c=0;c<w;c++){const t=X[i*w+c];X[i*w+c]=X[j*w+c];X[j*w+c]=t}}
  g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(B),4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(new Float32Array(C),3));
  const set=()=>g.instanceCount=Math.round(m*quality.by(1,.75,.45,[.28,.5,.85,1][quality.tier]));set();quality.on(set);
  const mat=new THREE.MeshStandardMaterial({roughness:.75,side:THREE.DoubleSide,envMapIntensity:.7});mat.onBeforeCompile=s=>{s.uniforms.uW=WIND;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 iA,iB;attribute vec3 iC;uniform float uW;varying vec3 vC;varying float vT;')
      .replace('#include <beginnormal_vertex>',`float bt=position.y,ca=cos(iB.x),sa=sin(iB.x);vec2 dr=vec2(ca,sa);float gust=sin(uW*1.3+iA.x*.55+iA.z*.35)*.5+.5;float bd=iB.y+(.10+.22*gust*gust)*sin(uW*(1.6+iB.w*1.4)+iB.w*20.)*.35+gust*.18;float an=bd*bt*1.5;vec3 objectNormal=normalize(vec3(-dr.x*sin(an)*.2,1.,-dr.y*sin(an)*.2)+vec3(-sa,0.,ca)*position.x*.9);\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(1.,0.,0.);\n#endif`)
      .replace('#include <begin_vertex>','float wd=iB.z*iA.w*position.x*2.2+iB.z*position.x*.12;vec3 transformed=vec3(iA.x+dr.x*sin(an)*bt*iA.w-sa*wd,iA.y-.004+cos(an)*bt*iA.w,iA.z+dr.y*sin(an)*bt*iA.w+ca*wd);vC=iC*mix(.42,1.15,bt);vT=bt;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC;varying float vT;').replace('#include <color_fragment>','diffuseColor.rgb=vC;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nfor(int i=0;i<NUM_DIR_LIGHTS;i++){float b=pow(clamp(dot(-normalize(vViewPosition),directionalLights[i].direction),0.,1.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[i].color*b*vT*.5;}\n#endif`)};mat.customProgramCacheKey=()=>'siteblade';
  const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.receiveShadow=true;parent.add(mesh);return mesh}

/* ------------------------------------------------ conifers: whorls of drooping boughs */
export function conifers(parent,list,c0=0x18201c,c1=0x3c463e,r=Math.random){const P=[],C=[],N=[],a=new THREE.Color(c0),b=new THREE.Color(c1),k=new THREE.Color();
  for(const[x,y,z,h]of list){const R=h*(.20+r()*.06),wh=15+Math.floor(r()*4);{const w=h*.018;for(let i=0;i<5;i++){const t0=i/5*TAU,t1=(i+1)/5*TAU,p=[[Math.cos(t0)*w,0,Math.sin(t0)*w],[Math.cos(t1)*w,0,Math.sin(t1)*w],[0,h,0]];p.reverse().forEach(q=>{P.push(x+q[0],y+q[1],z+q[2]);N.push(Math.cos(t0),.1,Math.sin(t0));C.push(.02,.017,.014)})}}
    for(let i=0;i<wh;i++){const u=i/wh,hy=h*(.10+u*.88),L=R*Math.pow(1-u,.85)*(.8+r()*.4)+h*.012,nb=Math.max(4,Math.round(10-u*5));for(let j=0;j<nb;j++){const t=(j+r()*.7)/nb*TAU+i*1.7,l=L*(.72+r()*.5),dx=Math.cos(t),dz=Math.sin(t),dr=l*(.42-u*.25),w=l*.30,S=3;let pv=null;for(let s=0;s<=S;s++){const f=s/S,cx=dx*l*f,cz=dz*l*f,cy=hy-dr*f*f+h*.012*(1-f),ww=w*(s===S?0:(.35+Math.sin((f*.8+.1)*Math.PI)))*(1+((s%2)?.35:-.1)),q=[[x+cx-dz*ww,y+cy-ww*.35,z+cz+dx*ww],[x+cx,y+cy+ww*.12,z+cz],[x+cx+dz*ww,y+cy-ww*.35,z+cz-dx*ww]];
          if(pv){const tri=(A,B,D,s0)=>{[A,B,D].forEach((o,m)=>{P.push(...o);const lit=clamp(s0*.4+f*.6);k.copy(a).lerp(b,lit*(.6+r()*.5));C.push(k.r,k.g,k.b);N.push(dx*.45,.85,dz*.45)})};tri(pv[0],q[0],q[1],.2);tri(pv[0],q[1],pv[1],.8);tri(pv[1],q[1],q[2],.8);tri(pv[1],q[2],pv[2],.2)}pv=q}}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide,envMapIntensity:.6}));m.receiveShadow=true;parent.add(m);return m}

/** A weathered rock. */
export function rock(s,seed=1){const g=new THREE.IcosahedronGeometry(s,quality.by(4,3,2,5)),p=g.attributes.position,v=V(),q=V(),h=(x,y,z)=>{const t=Math.sin(x*127.1+y*311.7+z*74.7+seed)*43758.5453;return t-Math.floor(t)},n=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),w=f(y-Y),t=f(z-Z);let r=0;for(let i=0;i<8;i++){const a=i&1,b=i>>1&1,c=i>>2;r+=h(X+a,Y+b,Z+c)*(a?u:1-u)*(b?w:1-w)*(c?t:1-t)}return r};
  const cut=Array.from({length:7},(_,i)=>[V(h(i,1,2)-.5,h(i,3,4)-.35,h(i,5,6)-.5).normalize(),.62+h(i,7,8)*.25]);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).divideScalar(s);cut.forEach(([d,k])=>{const e=v.dot(d)-k;if(e>0)v.addScaledVector(d,-e*.88)});q.copy(v);const a=1+(n(q.x*1.9+seed,q.y*1.9,q.z*1.9)-.5)*.42+(n(q.x*5,q.y*5+seed,q.z*5)-.5)*.12;v.multiplyScalar(a*s);p.setXYZ(i,v.x,v.y*.66,v.z)}return soft(g,1.2)}

/** Soft additive cone: light you can see in the air. */
export function beam(r0,r1,h,color,k=.2){const g=new THREE.CylinderGeometry(r0,r1,h,48,1,true);g.translate(0,-h/2,0);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(color)},k:{value:k},t:WIND,H:{value:h}},
  vertexShader:'varying vec3 n,v,o;varying float y;uniform float H;void main(){o=position;y=-position.y/H;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader:NOISE+'varying vec3 n,v,o;varying float y;uniform vec3 c;uniform float k,t;void main(){float f=pow(clamp(abs(dot(normalize(n),normalize(v))),0.,1.),2.6);float d=.65+.7*fb(o*3.+vec3(t*.05,-t*.03,t*.04));gl_FragColor=vec4(c*k*f*d*pow(clamp(1.-y,0.,1.),1.4)*smoothstep(0.,.05,y),1.);}'}));m.renderOrder=6;return m}
/** Drifting dust that catches the light. */
export function motes(parent,n,box,color,size=.012,k=.6){n=Math.round(n*quality.by(.8,.5,.3,1));const P=new Float32Array(n*3),S=new Float32Array(n);for(let i=0;i<n;i++){P[i*3]=Math.random();P[i*3+1]=Math.random();P[i*3+2]=Math.random();S[i]=Math.random()}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aS',new THREE.BufferAttribute(S,1));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:WIND,c:{value:new THREE.Color(color)},a:{value:V(...box[0])},b:{value:V(...box[1])},s:{value:size},k:{value:k},h:{value:800}},
    vertexShader:'attribute float aS;uniform float t,s,h;uniform vec3 a,b;varying float q;void main(){vec3 p=fract(position+vec3(t*.006*(aS-.3),t*.004*(aS*.6+.3),t*.005*(.5-aS)))+vec3(sin(t*.3+aS*40.),cos(t*.24+aS*30.),0.)*.006;vec4 e=modelViewMatrix*vec4(mix(a,b,p),1.);vec3 f=min(p,1.-p);q=smoothstep(0.,.08,min(f.x,min(f.y,f.z)))*(.3+.7*pow(.5+.5*sin(t*(.6+aS)+aS*50.),2.));gl_PointSize=max(1.,s*(.4+aS)*h*projectionMatrix[1][1]*.5/-e.z);gl_Position=projectionMatrix*e;}',
    fragmentShader:'uniform vec3 c;uniform float k;varying float q;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*k*q*pow(max(0.,1.-d),2.),1.);}'}));m.frustumCulled=false;m.renderOrder=7;parent.add(m);return m}
