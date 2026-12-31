/* Eternal Flight: the flight game (desktop only). It is played twice, in the same town.
   ad: before the booking. Time is sped up. You ask, somebody gives, a truck comes, you eat.
   real: after it. The only thing that has changed is that time is not sped up. Everybody says yes, and the truck does not come.
   A made-up town, Kinvale, grown from one fixed seed (town.js, flora.js). The ground texture and its shadows are baked files, so
   nothing is fetched while you play. Props are CC0 models by Kenney (kit.bin). */
import * as THREE from 'three';
import {makeTown,SIZE,SEG,WATER,SUN} from './town.js';
import {Flora,makeGrass,MODELS} from './flora.js';
import {makeSolids} from './solid.js';
import {Crowd,walk as walkPose,idle,gaze,smitten,still} from './people.js';
import * as VU from './vulture.js';
import {quality,Governor,Post,makeEnv,guard} from './gfx.js';

/* film: a camera operator, used only when the advert is shot (film/). view(cam,dt) moves the camera; nothing is written on the picture */
export async function start({screen,isActive,canFly=()=>true,onBook,onEnd,film=null,sfx=null}){
let mode='ad';const real=()=>mode==='real';
const $q=s=>screen.querySelector(s);
const view=$q('.g-view'),ov=$q('.g-over'),og=ov.getContext('2d'),note=$q('.g-note');
const calm=false;
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const U=f=>new URL(f,import.meta.url).href,rest=()=>new Promise(r=>setTimeout(r,0));

/* ------------------------------------------------ files ------------------------------------------------ */
const tex=(f,srgb)=>new THREE.TextureLoader().loadAsync(U(f)).then(t=>{t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t});
const [buf,birdKit,groundMap,lightMap]=await Promise.all([fetch(U('kit.bin')).then(r=>r.arrayBuffer()),VU.loadVulture(),tex('ground.webp',true),tex('light.webp',false)]);
const headLen=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,headLen))),BASE=4+headLen;
const PAL={leafsGreen:'#6a9e45',grass:'#86a94f',colorRed:'#cc5140',dirt:'#9d7b52',woodInner:'#c99d6c',wood:'#a5744c',woodDark:'#70503a',woodBark:'#7a5536',woodBarkDark:'#5d4030',
  stone:'#c9bfad',stoneDark:'#a79d8c',lightBack:'#c8402f',paintGreen:'#f0efe9',plastic:'#3a3d42',paintWhite:'#e9e8e3',lightFront:'#fff0bd',window:'#5d7f96',carTire:'#25272b',paintRed:'#c8453b',paintYellow:'#e2b23c',paintBlue:'#4a79b5',lightBlue:'#8fc1e0',water:'#6fb3d6',roofRed:'#b8503a',foliage:'#5f8f3f',_defaultMat:'#d6d5d0'};
const kitCache={};
function kit(name){if(kitCache[name])return kitCache[name];
  const m=head.models[name];let o=BASE+m.o;const P=new Int16Array(buf,o,m.n*3);o+=Math.ceil(m.n*6/4)*4;const M=new Uint8Array(buf,o,m.n);o+=Math.ceil(m.n/4)*4;const I=new Uint16Array(buf,o,m.m);
  const pos=new Float32Array(m.m*3),col=new Float32Array(m.m*3),c=new THREE.Color();
  for(let k=0;k<m.m;k++){const i=I[k];for(let a=0;a<3;a++)pos[k*3+a]=P[i*3+a]*m.s;const[n,rgb]=head.mats[M[i]];if(PAL[n])c.set(PAL[n]);else c.setRGB(...rgb);const y=pos[k*3+1]/(m.h||1),s=.72+.28*smooth(0,.35,y);col[k*3]=c.r*s;col[k*3+1]=c.g*s;col[k*3+2]=c.b*s}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return kitCache[name]=g}

/* ------------------------------------------------ renderer and quality ------------------------------------------------ */
const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,stencil:false,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
view.prepend(renderer.domElement);
const post=new Post(renderer),gov=new Governor();
/* per tier: shadow map size and reach, near and far plants, small plant density, grass count and reach */
const TIER=[{sh:0,sr:90,near:42,far:430,dens:.45,grass:0,gr:40},{sh:1024,sr:92,near:68,far:640,dens:.75,grass:5200,gr:48},{sh:2048,sr:122,near:115,far:950,dens:1,grass:17000,gr:70},{sh:3072,sr:150,near:170,far:1200,dens:1,grass:42000,gr:98}];
/* the two light steps: no real shadows, fewer plants, shorter view */
const OLD=[null,{sh:0,sr:90,near:40,far:400,dens:.42,grass:0,gr:40},{sh:0,sr:90,near:26,far:290,dens:.26,grass:0,gr:40}];
const pickT=()=>quality.pocket?OLD[quality.pocket]:TIER[quality.tier],lv=()=>quality.pocket;let level=lv();
let Tq=pickT();
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(54,2,.8,2600);
const SUNC=new THREE.Color(1,.95,.88);
const sun=new THREE.DirectionalLight(SUNC,4.1);sun.castShadow=Tq.sh>0;sun.shadow.bias=-.0005;sun.shadow.normalBias=.35;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xc4c6ca,0x7c7b78,1.35);scene.add(hemi);
scene.environment=makeEnv(renderer,{top:0x6a6c70,mid:0xcac9c6,low:0x585754,k:.8,lights:[[[SUN.x,SUN.y,SUN.z],0xffeedd,14,.965],[[SUN.x,.12,SUN.z],0xf0e8e0,1.1,.55]]});
const W={uT:{value:0},uLight:{value:lightMap},uGround:{value:groundMap},uSun:{value:SUN},uSunV:{value:V3()},uSunC:{value:SUNC},uSC:{value:new THREE.Vector2()},uSR:{value:Tq.sh?Tq.sr:0},uSize:{value:SIZE},uHz:{value:1/980},uGrey:{value:0}};
/** The advert is in full colour. In real time the colour leaves the town as the bird gets hungry; people, flesh and the bird keep theirs. 0: colour, 1: grey */
const HC=[0xa9c8ff,0xc4c6ca,0x8a7a55,0x7c7b78].map(c=>new THREE.Color(c));let toned=-1;function tone(g){if(Math.abs(g-toned)<.004&&toned>=0)return;toned=g;W.uGrey.value=g;SUNC.setRGB(1,.83+.12*g,.62+.26*g);sun.color.copy(SUNC);hemi.color.lerpColors(HC[0],HC[1],g);hemi.groundColor.lerpColors(HC[2],HC[3],g)}
const NOISE=`float efH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float efN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(efH(i),efH(i+vec2(1,0)),f.x),mix(efH(i+vec2(0,1)),efH(i+vec2(1,1)),f.x),f.y);}`;
const SKY=`uniform vec3 uSun;uniform float uGrey;vec3 efSky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(1.12,.80,.53),vec3(.52,.68,.86),smoothstep(0.,.20,h));c=mix(c,vec3(.13,.30,.62),smoothstep(.12,.75,h));
 float k=max(dot(d,normalize(vec3(uSun.x,uSun.y*.55,uSun.z))),0.),s=max(dot(d,uSun),0.);c+=vec3(1.,.55,.22)*(pow(k,5.)*.30+pow(s,32.)*.45);return mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))*.62),uGrey);}`;
const GREY='gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))*.74),uGrey);';
/** Every surface in the valley goes through here: distance haze, baked sunlight on the ground, light through leaves.
    The town can turn into a grey model (uGrey). Only what is alive keeps its colour (o.live): people and flesh. */
function world(m,o={}){const was=m.onBeforeCompile;m.onBeforeCompile=s=>{o.pre?o.pre(s):was&&was.call(m,s);Object.assign(s.uniforms,W);
    const L=lv();if(L)s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec4 vHz;uniform float uHz;${SKY}`);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vWp=(modelMatrix*q).xyz;${L?'vec3 d=vWp-cameraPosition;float l=length(d);d/=l;float f=1.-exp(-pow(l*uHz,1.5));f*=mix(1.,.72,clamp(vWp.y/150.,0.,1.));vHz=vec4(efSky(normalize(vec3(d.x,max(d.y,.02)+.02,d.z)))*.86,f);':''}}`);
    if(o.leaf)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n#define EF ${L}\n${L?'varying vec4 vHz;':''}varying vec3 vWp;uniform float uHz,uSR,uSize,uT;uniform vec2 uSC;uniform sampler2D uLight;uniform vec3 uSunV,uSunC;${NOISE}${SKY}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        ${o.ground?`{vec2 q=vWp.xz/uSize+.5;vec3 li=texture2D(uLight,vec2(q.x,1.-q.y)).rgb;float far=uSR<1.?1.:smoothstep(uSR*.74,uSR*.94,max(abs(vWp.x-uSC.x),abs(vWp.z-uSC.y)));
          reflectedLight.directDiffuse*=mix(1.,smoothstep(.12,.88,li.r),far);reflectedLight.indirectDiffuse*=mix(.42,1.,li.g);}`:''}
        ${o.leaf?`{float b=pow(max(dot(-normalize(vViewPosition),uSunV),0.),3.);reflectedLight.directDiffuse+=uSunC*diffuseColor.rgb*b*1.5*clamp(.35+vLeaf*.7,0.,1.);reflectedLight.indirectDiffuse*=mix(.80,1.12,clamp(vLeaf,0.,1.));}`:''}`)
      .replace('#include <fog_fragment>',(o.live?'':GREY)+(L?'gl_FragColor.rgb=mix(gl_FragColor.rgb,vHz.rgb,vHz.a);':`{vec3 d=vWp-cameraPosition;float l=length(d);d/=l;float f=1.-exp(-pow(l*uHz,1.5));f*=mix(1.,.72,clamp(vWp.y/150.,0.,1.));vec3 hz=efSky(normalize(vec3(d.x,max(d.y,.02)+.02,d.z)))*.86;gl_FragColor.rgb=any(isnan(gl_FragColor.rgb))?hz:mix(gl_FragColor.rgb,hz,f);}`))};
  const k=o.key||'w';m.customProgramCacheKey=()=>k+(o.ground?'G':'')+(o.leaf?'L':'')+(o.live?'A':'')+lv();return m}

/* sky: the same colours the haze uses, plus the sun and slow painted cloud */
const sky=new THREE.Mesh(new THREE.SphereGeometry(2000,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:W,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform float uT;${NOISE}${SKY}float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*efN(p);p=p*2.03+7.1;w*=.5;}return a;}
   void main(){vec3 n=normalize(d);vec3 c=efSky(n);float s=max(dot(n,uSun),0.);
    if(n.y>.015){vec2 p=n.xz/(n.y+.16)*1.35+vec2(uT*.004,uT*.0015);float a=fb(p+fb(p*.7)*.9),b=fb(p+uSun.xz*.22+fb(p*.7)*.9);float m=smoothstep(.50,.78,a)*smoothstep(.015,.16,n.y);
     vec3 lit=mix(vec3(.66,.63,.72),vec3(1.35,1.12,.90),clamp((a-b)*4.+.62,0.,1.));lit+=vec3(1.,.6,.3)*pow(s,8.)*.7;c=mix(c,lit*mix(1.,.62,uGrey),m*.82);}
    c+=vec3(1.,.86,.62)*(smoothstep(.99945,.9997,s)*18.+pow(s,900.)*3.);gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),uGrey),1.);}`}));
sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
const SKYF=sky.material.fragmentShader,SKYL='varying vec3 d;uniform samplerCube uSky;uniform float uGrey;void main(){vec3 c=textureCube(uSky,d).rgb;gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))*.62),uGrey),1.);}';let box=null;W.uSky={value:null};
function skyStep(){const m=sky.material;if(!lv()){m.fragmentShader=SKYF;m.needsUpdate=true;return}
  if(!box)box=new THREE.WebGLCubeRenderTarget(512,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
  const s=new THREE.Scene(),q=new THREE.Mesh(sky.geometry,new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uSun:W.uSun,uGrey:{value:0},uT:{value:W.uT.value}},vertexShader:m.vertexShader,fragmentShader:SKYF}));q.frustumCulled=false;s.add(q);new THREE.CubeCamera(1,2600,box).update(renderer,s);q.material.dispose();W.uSky.value=box.texture;m.fragmentShader=SKYL;m.needsUpdate=true}
skyStep();
function relevel(){level=lv();skyStep();scene.traverse(o=>{const m=o.material;if(m){m.needsUpdate=true}if(o.customDepthMaterial)o.customDepthMaterial.needsUpdate=true})}
await rest();

/* ------------------------------------------------ the land ------------------------------------------------ */
const TN=makeTown(),{height,roadAt,riverDist,roofAt,slopeAt,inField,TOWN,PLAZA,STATION,LAB,CLINIC,STUDIO,blocks,solid,roads,mainRoad,stationRoad,rnd,range,pick,groundAt,hash}=TN;
{const g=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,TN.H[i]);
  const groundM=world(new THREE.MeshLambertMaterial({map:groundMap,flatShading:true}),{ground:true,key:'ground',pre:s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     {float k=1.-smoothstep(60.,190.,length(vViewPosition));if(k>0.){
#if EF>1
 float n=efN(vWp.xz*3.1);
#else
 float n=efN(vWp.xz*2.3)*.5+efN(vWp.xz*7.1)*.5;
#endif
 diffuseColor.rgb*=1.+(n-.5)*.34*k;}
      vec3 fn=normalize(cross(dFdx(vWp),dFdy(vWp)));float st=smoothstep(.84,.62,abs(fn.y))*smoothstep(3.,14.,vWp.y);if(st>0.){
#if EF>1
 float bd=efN(vec2(vWp.y*.42+sin(vWp.x*.045+vWp.z*.03)*2.,(vWp.x-vWp.z)*.035));
#else
 float bd=efN(vec2(vWp.y*.42+efN(vWp.xz*.06)*5.,(vWp.x-vWp.z)*.035))*.6+efN(vec2(vWp.y*1.5,(vWp.x+vWp.z)*.16))*.4;
#endif
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.20,.17,.145),vec3(.47,.42,.36),bd),st*.62);}}`)}});
  const Q=26,ix=g.index.array,bx=new THREE.Box3(),v=V3();for(let tz=0;tz<SEG;tz+=Q)for(let tx=0;tx<SEG;tx+=Q){const t=new THREE.BufferGeometry(),I=new Uint32Array(Q*Q*6);let n=0;bx.makeEmpty();for(let z=tz;z<tz+Q;z++)for(let x=tx;x<tx+Q;x++){const a=(z*SEG+x)*6;for(let i=0;i<6;i++){const k=ix[a+i];I[n++]=k;bx.expandByPoint(v.fromBufferAttribute(p,k))}}
    for(const k in g.attributes)t.setAttribute(k,g.attributes[k]);t.setIndex(new THREE.BufferAttribute(I,1));t.boundingBox=bx.clone();t.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());const m=new THREE.Mesh(t,groundM);m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m)}}
/* heights as a texture, for grass and water */
const ht=new THREE.DataTexture(new Uint16Array(TN.H.length),SEG+1,SEG+1,THREE.RedFormat,THREE.HalfFloatType);TN.H.forEach((h,i)=>ht.image.data[i]=THREE.DataUtils.toHalfFloat(h));ht.minFilter=ht.magFilter=THREE.LinearFilter;ht.needsUpdate=true;W.uHt={value:ht};
await rest();

/* water: colour by depth, foam along the banks, the sky on top */
{const m=new THREE.ShaderMaterial({transparent:true,uniforms:W,vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:`#define EF ${lv()}
varying vec3 w;uniform float uT,uSize,uHz;uniform sampler2D uHt,uLight;uniform vec3 uSunC;${NOISE}${SKY}
   void main(){vec2 q=w.xz/uSize+.5;float dep=w.y-texture2D(uHt,q).r;if(dep<-.12)discard;vec3 li=texture2D(uLight,vec2(q.x,1.-q.y)).rgb;float sh=smoothstep(.15,.8,li.r);
    vec3 v=normalize(cameraPosition-w);float dist=length(cameraPosition-w),lod=1.-smoothstep(90.,420.,dist);vec2 p=w.xz*.42+vec2(0.,uT*.55),r=w.xz*1.15+vec2(uT*.35,uT*.9);
    float e=.35;vec2 g=vec2(efN(p+vec2(e,0.))-efN(p-vec2(e,0.)),efN(p+vec2(0.,e))-efN(p-vec2(0.,e)))*.55
#if EF<1
    +vec2(efN(r+vec2(e,0.))-efN(r-vec2(e,0.)),efN(r+vec2(0.,e))-efN(r-vec2(0.,e)))*.35*lod
#endif
    ;
    vec3 n=normalize(vec3(-g.x*.42,1.,-g.y*.42));float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 R=reflect(-v,n);R.y=abs(R.y)+.02;
    vec3 body=mix(vec3(.30,.44,.36),vec3(.055,.21,.24),smoothstep(.1,3.6,dep));body*=mix(.45,1.,sh)*(.75+.25*li.g);
    vec3 refl=mix(vec3(.11,.17,.09),efSky(R),smoothstep(.05,.42,R.y));vec3 c=mix(body,refl,clamp(fr*1.25+.05,0.,1.));
    float s=max(dot(R,uSun),0.);c+=uSunC*(pow(s,420.)*26.+pow(s,40.)*.35)*sh;
    float wave=efN(vec2(w.x*.8+w.z*.3,w.z*.8)+uT*.25)*.55+.45*sin(dep*7.-uT*1.6+efN(w.xz*.5)*6.);float foam=smoothstep(.95,.05,dep)*smoothstep(.25,.75,wave)+smoothstep(.16,.0,dep)*.8;c=mix(c,vec3(.93,.90,.82)*mix(.5,1.15,sh),clamp(foam,0.,1.)*.75);
    vec3 d=-v;float f=(1.-exp(-pow(dist*uHz,1.5)));c=mix(c,efSky(normalize(vec3(d.x,.04,d.z)))*.86,f);gl_FragColor=vec4(c,smoothstep(-.12,.22,dep)*mix(.80,.97,smoothstep(0.,2.,dep)));${GREY}}`});
  const g=new THREE.PlaneGeometry(SIZE,SIZE);g.rotateX(-Math.PI/2);g.translate(0,WATER,0);const w=new THREE.Mesh(g,m);w.renderOrder=1;scene.add(w)}

/* ------------------------------------------------ buildings and streets ------------------------------------------------ */
/* windows, plaster, planks, roof tiles, asphalt and paving are drawn in the shader from each wall's own measurements */
const BUILT=`flat varying vec4 vA;varying vec2 vM;float efG=0.,efLit=0.;vec3 efWall(vec3 c){float K=vA.x,sd=vA.y,Ht=vA.z,Wd=vA.w;vec2 m=vM;float px=max(fwidth(m.x),fwidth(m.y)),near=clamp(1.7-px*3.2,0.,1.);
  if(K<.5)return c*(.96+.08*efN(vWp.xz*1.3+vWp.y));
  if(K>5.7&&K<6.5){float r=m.y/.62,row=floor(r),t=m.x/.55+mod(row,2.)*.5,j=efH(vec2(floor(t),row)+sd*37.),fy=fract(r),fx=abs(fract(t)-.5);vec3 d=c*(.80+.34*j)*mix(.62,1.08,smoothstep(0.,.35,fy))*mix(1.,.72,smoothstep(.42,.5,fx));return mix(c*.93,d,near)*(.92+.16*efN(m*.35+sd*9.));}
  if(K>6.5&&K<7.5){float t=m.x/.75,j=efH(vec2(floor(t),sd*7.));return mix(c,c*(.84+.28*j)*mix(.6,1.,smoothstep(0.,.07,min(fract(t),1.-fract(t))))*(.93+.14*efN(vec2(m.x*9.,m.y*.7))),near)*mix(.78,1.,smoothstep(0.,1.4,m.y));}
  if(K>7.5&&K<8.5){float n=efN(vWp.xz*.9)*.6+efN(vWp.xz*4.)*.4,x=abs(m.x-.5)*Wd,tr=smoothstep(.75,.25,abs(x-1.35));return mix(c,c*vec3(.86,.84,.80),tr*.8)*(.84+.32*n)*mix(1.,.93,smoothstep(.3,.5,abs(m.x-.5)));}
  if(K>8.5&&K<9.5){float n=efN(vWp.xz*1.1),x=abs(m.x-.5)*Wd,tr=smoothstep(.9,.2,abs(abs(x-Wd*.25)-.8));return c*(.90+.12*n+.10*(efN(vWp.xz*9.)-.5)*near)*mix(1.,1.13,tr)*mix(1.,.90,smoothstep(.62,.72,efN(vWp.xz*.23+4.)));}
  if(K>9.5){vec2 g=vWp.xz/1.15;vec2 f=abs(fract(g)-.5);return c*(.93+.12*efH(floor(g)))*mix(1.,.80,smoothstep(.45,.49,max(f.x,f.y))*near);}
  c*=.93+.12*efN(m*vec2(.9,.5)+sd*91.)+.05*(efN(m*7.+sd*17.)-.5)*near;c*=mix(.76,1.,smoothstep(0.,1.9,m.y))*mix(.80,1.,smoothstep(0.,1.1,Ht-m.y));if(near<.004)return mix(c,c*vec3(.62,.64,.68),.30);
  if(K>5.2){float d=length(m-vec2(Wd*.5,Ht*.36))-.52;vec3 g=mix(vec3(.93,.9,.84),vec3(.10,.15,.20),step(d,-.13));efG=step(d,-.13);return mix(c,g,step(d,0.)*step(1.6,Ht));}
  bool shop=K>2.5&&K<3.5,flat4=K>3.5&&K<4.5,civ=K>4.5;float fl=civ?9.4:3.2,cwT=flat4?2.75:civ?2.6:3.15;float n=max(1.,floor((Wd-1.1)/cwT)),cw=(Wd-1.1)/n,cx=(m.x-.55)/cw,ci=floor(cx),fx=(fract(cx)-.5)*cw,y=m.y-.55,fi=floor(y/fl),fy=y-fi*fl;
  float hw=flat4?.78:civ?.42:.60,a=civ?2.2:1.0,b=civ?6.4:2.45;if(shop&&fi<.5){hw=cw*.5-.10;a=.45;b=2.35;}
  if(ci<0.||ci>=n||fi*fl+.55+b>Ht-.15)return c;float h=efH(vec2(ci+sd*61.,fi+sd*23.)),h2=efH(vec2(ci*3.+sd*11.,fi*5.+sd*43.));
  vec2 q=abs(vec2(fx,fy-(a+b)*.5))-vec2(hw,(b-a)*.5);float d=max(q.x,q.y);if(civ&&fy>b-hw)d=length(vec2(fx,fy-(b-hw)))-hw;
  vec3 wc=c;if(!flat4&&!civ&&!shop&&K<1.5&&h2>.0){vec2 s=abs(vec2(abs(fx)-hw-.36,fy-(a+b)*.5))-vec2(.25,(b-a)*.5);if(max(s.x,s.y)<0.){vec3 sc=sd<.33?vec3(.10,.22,.22):sd<.66?vec3(.33,.10,.07):vec3(.12,.20,.10);wc=sc*mix(1.,.72+.5*step(.35,fract(fy*5.5)),near);}}
  if(abs(fx)<hw+.16&&fy>a-.26&&fy<a-.10)wc=vec3(.80,.76,.68);if(abs(fx)<hw+.16&&fy>a-.42&&fy<=a-.26)wc*=.72;
  if(d<.12)wc=vec3(.86,.83,.76);
  if(d<0.){float lit=step(flat4?.70:.78,h);vec2 u=vec2(fx/hw,(fy-a)/(b-a));vec3 V=normalize(cameraPosition-vWp);
    vec3 in1=mix(vec3(.035,.05,.07),vec3(.09,.10,.11),efN(u*2.+h*9.));vec3 warm=vec3(1.,.62,.28)*(.55+.45*smoothstep(1.,-.4,length(u-vec2(h2-.5,.8))));in1=mix(in1,warm*.5,lit);
    float cu=smoothstep(h2*.4+.42,h2*.4+.5,abs(u.x))*step(.35,h2);in1=mix(in1,vec3(.50,.46,.41)*(.85+.15*sin(u.x*16.))*mix(1.,1.4,lit),cu*.8);
    float mu=shop&&fi<.5?0.:step(abs(fx),.045)+step(abs(u.y-.62),.028);wc=mix(in1,vec3(.80,.77,.70),clamp(mu,0.,1.));
    wc*=mix(.42,1.,smoothstep(0.,.20,b-fy))*mix(.60,1.,smoothstep(0.,.13,fx+hw));efG=(1.-clamp(mu,0.,1.))*near;efLit=lit*efG*(1.-cu*.4);}
  return mix(mix(c,c*vec3(.62,.64,.68),.30),wc,near);}`;
const builtMat=ground=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.92,envMapIntensity:.42});
  return world(m,{ground,key:'built',pre:s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aW;attribute vec2 aM;flat varying vec4 vA;varying vec2 vM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aW;vM=aM;');
    s.fragmentShader=s.fragmentShader.replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n//BUILT').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=efWall(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.10,efG);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.58,.24)*efLit*.55;')}})};
const withBuilt=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('//BUILT',BUILT)};return m};
function built(list,ground){let n=0;list.forEach(b=>n+=b.pos.length/3);const P=new Float32Array(n*3),C=new Float32Array(n*3),Uv=new Float32Array(n*2),A=new Float32Array(n*4);let o=0;for(const b of list){const k=b.pos.length/3;P.set(b.pos,o*3);C.set(b.cl,o*3);Uv.set(b.uv,o*2);A.set(b.aw,o*4);o+=k}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aM',new THREE.BufferAttribute(Uv,2));g.setAttribute('aW',new THREE.BufferAttribute(A,4));g.computeVertexNormals();const m=new THREE.Mesh(g,withBuilt(builtMat(ground)));m.receiveShadow=true;m.castShadow=!ground;scene.add(m);return m}
built([TN.walls,TN.roofs,TN.plain],false);built([TN.streets],true);
await rest();

/* small helpers for the pieces that move or glow */
const std=(c,o={})=>world(new THREE.MeshStandardMaterial({color:c,roughness:.8,envMapIntensity:.45,...o}));
function mesh(geo,material,x,y,z,parent=scene){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
function sign(text,w,x,y,z,ink='#111',bg='#fff',dot=true,glow=1){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=192;const g=cv.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,1024,192);g.fillStyle=ink;g.font='500 104px "IBM Plex Mono",monospace';g.textBaseline='middle';g.textAlign='center';g.fillText(text,dot?560:512,102);
  if(dot){g.fillStyle='#e0453c';g.beginPath();g.arc(98,96,40,0,7);g.fill()}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.1875),world(new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(glow,glow,glow)}),{key:'sign'}));m.position.set(x,y,z);scene.add(m);return m}
const cy=height(CLINIC.x,CLINIC.z)-.4;sign('CLINIC',12,CLINIC.x,cy+8.9,CLINIC.z+7.12);
mesh(new THREE.BoxGeometry(3.4,3.6,.16),std('#33495c',{roughness:.12}),CLINIC.x,cy+2.1,CLINIC.z+7.06);
const ty=height(STUDIO.x,STUDIO.z)-.4;sign('TATTOO',9.4,STUDIO.x,ty+5.9,STUDIO.z+5.12,'#ff6a5c','#141316',true,1.35);
const ly=height(LAB.x,LAB.z)-.4;sign('CULTURE LAB',16,LAB.x,ly+12.4,LAB.z-3.6,'#111','#f4f5f6');
/* clock faces that keep the real time */
const hands=[];{const x=-122,z=-40,y=height(x,z)-.5+23.6;for(const[a,b,r]of[[0,4.08,0],[0,-4.08,Math.PI],[4.08,0,Math.PI/2],[-4.08,0,-Math.PI/2]]){const g=new THREE.Group();g.position.set(x+a,y,z+b);g.rotation.y=r;scene.add(g);const f=mesh(new THREE.CylinderGeometry(2.5,2.5,.2,40),std('#fbf3df',{emissive:'#6b5a35'}),0,0,0,g);f.rotation.x=Math.PI/2;const rim=mesh(new THREE.TorusGeometry(2.5,.17,8,40),std('#7a6a52'),0,0,.08,g);
    for(let k=0;k<12;k++){const t=mesh(new THREE.BoxGeometry(.12,.42,.06),std('#3a332b'),Math.sin(k*Math.PI/6)*2.05,Math.cos(k*Math.PI/6)*2.05,.12,g);t.rotation.z=-k*Math.PI/6}
    const hand=(l,w)=>{const p=new THREE.Group();p.position.z=.2;g.add(p);mesh(new THREE.BoxGeometry(w,l,.06),std('#1f1b18'),0,l/2-.15,0,p);return p};hands.push([hand(1.35,.2),hand(1.95,.13)])}}
/* culture vessels: glass, liquid that rises as the cells grow, bubbles */
const vessels=[];
const liquidM=world(new THREE.MeshStandardMaterial({color:'#d2443c',emissive:'#7c1712',roughness:.25,envMapIntensity:.7}),{live:true,key:'liquid',pre:s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\nif(position.y>.49){float r=length(position.xz);transformed.y+=sin(r*3.-uT*4.+position.x*2.)*.02/max(.2,1.);}');
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float b=0.;for(int i=0;i<2;i++){float f=float(i);vec2 g=vec2(atan(vWp.z-floor(vWp.z/40.)*40.-20.,vWp.x)*0.+vWp.x*1.6+f*3.1,vWp.y*1.3-uT*(1.6+f*.7));vec2 c=floor(g),k=fract(g)-.5;float h=efH(c+f*7.);b+=smoothstep(.30*h,.12*h,length(k-vec2(h-.5,.0)*.4))*step(.55,h);}diffuseColor.rgb+=b*vec3(.7,.45,.4);}')}});
const glassM=world(new THREE.MeshStandardMaterial({color:0xdff2fa,transparent:true,opacity:.16,roughness:.05,envMapIntensity:1.6,side:THREE.DoubleSide,depthWrite:false}),{key:'glass'});
for(let i=0;i<3;i++){const x=LAB.x-10+i*10,z=LAB.z+3,y=ly;mesh(new THREE.CylinderGeometry(3.9,4.2,1.3,32),std('#8b9099',{metalness:.6,roughness:.35}),x,y+1.3,z);const liquid=mesh(new THREE.CylinderGeometry(3.05,3.05,1,36,1),liquidM,x,y+2,z);const gl=mesh(new THREE.CylinderGeometry(3.4,3.4,8,40,1,true),glassM,x,y+5.9,z);gl.castShadow=false;gl.renderOrder=2;
  for(const h of[2.1,9.9]){const r=mesh(new THREE.TorusGeometry(3.42,.30,10,44),std('#a4a9b1',{metalness:.7,roughness:.3}),x,y+h,z);r.rotation.x=Math.PI/2}mesh(new THREE.CylinderGeometry(2.2,3.3,.9,32),std('#a4a9b1',{metalness:.7,roughness:.3}),x,y+10.5,z);mesh(new THREE.CylinderGeometry(.22,.22,3,10),std('#a4a9b1',{metalness:.7,roughness:.3}),x,y+11.8,z-1);
  const pi=mesh(new THREE.CylinderGeometry(.12,.12,8.2,8),std('#b9bdc4',{metalness:.7,roughness:.3}),x,y+6,z);vessels.push({liquid,y:y+1.9})}
/* the feeding station */
const sy=height(STATION.x,STATION.z),tableY=sy+1.1;
const ringM=new THREE.MeshBasicMaterial({color:new THREE.Color(2.3,.22,.13),transparent:true,opacity:.95});
{const ring=mesh(new THREE.TorusGeometry(17,.17,8,96),ringM,STATION.x,sy+.42,STATION.z);ring.rotation.x=Math.PI/2;ring.castShadow=ring.receiveShadow=false}
const beam=mesh(new THREE.CylinderGeometry(15.5,17,90,48,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:.2},uT:W.uT},vertexShader:'varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=abs(dot(n,normalize(p.xyz)));gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 u;varying float f;uniform float k,uT;void main(){float a=pow(max(0.,1.-u.y),2.6)*(.82+.18*sin(u.y*16.-uT*2.))*(.35+.65*(1.-f));gl_FragColor=vec4(vec3(1.,.22,.14)*a*k,1.);}'}),STATION.x,sy+45,STATION.z);beam.castShadow=beam.receiveShadow=false;beam.renderOrder=3;

/* ------------------------------------------------ props, plants, street furniture ------------------------------------------------ */
const kitMat=world(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.72,envMapIntensity:.5}),{key:'kit'});
const props={};const put=(name,x,z,s,ry=0,y=height(x,z))=>(props[name]||(props[name]=[])).push([x,y,z,s,ry]);
put('tent_smallOpen',STATION.x+34,STATION.z-6,9,-1.7);put('log_stack',STATION.x+27,STATION.z-14,7,.4);put('sign',STATION.x-22,STATION.z+18,7,.6);
put('fountainRound',PLAZA.x,PLAZA.z,5.4,0);solid(PLAZA.x,PLAZA.z,10,10,height(PLAZA.x,PLAZA.z)+1.6);
[[-16,-9,'stallRed',0],[-16,1,'stallGreen',0],[16,-8,'stall',Math.PI],[16,3,'stallRed',Math.PI],[-4,18,'cart',1],[10,17,'stallGreen',Math.PI/2]].forEach(([x,z,n,r])=>put(n,PLAZA.x+x,PLAZA.z+z,4.2,r));
put('tractor',78,160,2.6,1.5);
for(const[x,z,r,n]of TN.PARKED)put(n,x,z,2.15,r,roadAt(x,z).y+.3);
const qi=new THREE.Object3D();
for(const[name,l]of Object.entries(props)){const m=new THREE.InstancedMesh(kit(name),kitMat,l.length);l.forEach(([x,y,z,s,ry],i)=>{qi.position.set(x,y,z);qi.rotation.set(0,ry,0);qi.scale.setScalar(s);qi.updateMatrix();m.setMatrixAt(i,qi.matrix)});m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();scene.add(m)}
/* lamps and benches: our own simple shapes, one draw each */
{const box=(w,h,d,x,y,z,c)=>{const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);const k=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=k.r;a[i+1]=k.g;a[i+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
  const cyl=(r1,r2,h,x,y,z,c,n=8)=>{const g=new THREE.CylinderGeometry(r1,r2,h,n).toNonIndexed();g.translate(x,y,z);const k=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=k.r;a[i+1]=k.g;a[i+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
  const join=l=>{const g=new THREE.BufferGeometry();for(const k of['position','normal','color']){const n=l.reduce((s,q)=>s+q.attributes[k].array.length,0),a=new Float32Array(n);let o=0;for(const q of l){a.set(q.attributes[k].array,o);o+=q.attributes[k].array.length}g.setAttribute(k,new THREE.BufferAttribute(a,3))}return g};
  const inst=(g,l,mat=kitMat)=>{const m=new THREE.InstancedMesh(g,mat,l.length);l.forEach(([x,z,r,dy=0],i)=>{qi.position.set(x,height(x,z)+dy,z);qi.rotation.set(0,r,0);qi.scale.setScalar(1);qi.updateMatrix();m.setMatrixAt(i,qi.matrix)});m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);return m};
  inst(join([cyl(.26,.34,.8,0,.4,0,'#2f3438'),cyl(.10,.15,7.4,0,4,0,'#2f3438'),box(.14,.14,2.1,0,7.6,.95,'#2f3438'),box(.55,.22,.95,0,7.5,1.9,'#2f3438')]),TN.LAMPS);
  const lamp=inst(box(.42,.08,.78,0,7.36,1.9,'#ffffff'),TN.LAMPS,new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,2.4,2.4)}));lamp.castShadow=false;
  inst(join([box(3,.16,.36,0,.95,-.36,'#a87c52'),box(3,.16,.36,0,.95,.06,'#b2875b'),box(3,.16,.36,0,.95,.48,'#a87c52'),box(3,.42,.12,0,1.55,-.62,'#b2875b'),box(.16,1,.9,-1.2,.5,.0,'#33383c'),box(.16,1,.9,1.2,.5,.0,'#33383c')]),TN.BENCHES);
  inst(join([box(2.6,.35,2.6,0,.18,0,'#b7ab97'),box(2.1,.38,2.1,0,.2,0,'#5f4a35')]),TN.TREEPITS.map(([x,z])=>[x,z,0]))}
const flora=new Flora(scene,TN.lists,world,W.uT);await rest();
const GU={uT:W.uT,uGR:{value:Tq.gr},uSize:W.uSize,uGC:{value:new THREE.Vector2()},uHt:W.uHt,uGround:W.uGround,uLight:W.uLight};
const grass=makeGrass(42000,GU,world);scene.add(grass);
/* fountain spray */
const jet=(()=>{const n=150,p=new Float32Array(n*3),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const s=Array.from({length:n},(_,i)=>[i*2.399,rnd(),.75+rnd()*.5]);const m=new THREE.Points(g,new THREE.PointsMaterial({color:new THREE.Color(1.5,1.55,1.6),size:.26,transparent:true,opacity:.75,depthWrite:false}));m.frustumCulled=false;scene.add(m);return{p,g,s,y:height(PLAZA.x,PLAZA.z)+4.6}})();
/* windmill */
const mill=new THREE.Group();{const x=150,z=218,y=height(x,z);const wm=std('#eadfc8',{flatShading:true});mesh(new THREE.CylinderGeometry(2.5,4.7,22,10),wm,x,y+11,z);for(const h of[7,14.5])mesh(new THREE.CylinderGeometry(4.62-h*.1,4.72-h*.1,.35,10),std('#a34a3c'),x,y+h,z);mesh(new THREE.ConeGeometry(3.5,4.4,10),std('#a34a3c',{flatShading:true}),x,y+24.2,z);mesh(new THREE.BoxGeometry(1.8,3.2,.3),std('#6b4a36'),x,y+1.6,z+4.6);solid(x,z,8,8,y+26);
  mesh(new THREE.CylinderGeometry(.35,.35,2.4,8),std('#5a4a3c'),x,y+21,z+3.2).rotation.x=Math.PI/2;for(let i=0;i<4;i++){const h=new THREE.Group();h.rotation.z=i*Math.PI/2;const b=mesh(kit('blade'),kitMat,0,0,0,h);b.scale.setScalar(6.5);mill.add(h)}mill.position.set(x,y+21,z+4.4);scene.add(mill)}
/* a grain silo beside the barn */
{const x=27,z=127,y=height(x,z);mesh(new THREE.CylinderGeometry(3,3,14,20),std('#c9cdd0',{metalness:.55,roughness:.42}),x,y+7,z);mesh(new THREE.SphereGeometry(3.02,20,8,0,6.3,0,1.57),std('#b1463a',{roughness:.5}),x,y+14,z);solid(x,z,6,6,y+17)}
/* clouds you can fly among: soft underneath, lit on top */
const clouds=[];{const geos=[0,1,2].map(k=>{const P=[],N=[],v=V3(),c=V3();for(let i=0;i<9;i++){const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,cx=(i-4)*5.4+range(-2,2),cz=range(-5,5),r=range(5.5,10.5)*(1-Math.abs(i-4)*.10),cyy=range(0,3.4);for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j);const n=1+(hash(Math.round(v.x*9)+k,Math.round(v.y*9+v.z*31))-.5)*.16;P.push(cx+v.x*r*n,Math.max(-1.6,cyy+v.y*r*.62*n),cz+v.z*r*.85*n);c.set(v.x,v.y+.12,v.z).normalize();N.push(c.x,c.y,c.z)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g});
  const m=world(new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x5a5560}),{leaf:true,key:'cloud',pre:s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vLeaf;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=clamp(position.y*.12+.3,0.,1.);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLeaf;')}});
  for(let i=0;i<13;i++){const c=new THREE.Mesh(geos[i%3],m);c.position.set(range(-560,560),range(170,245),range(-560,560));c.rotation.y=range(0,6.3);c.scale.setScalar(range(1,1.9));scene.add(c);clouds.push(c)}}

/* ------------------------------------------------ vehicles ------------------------------------------------ */
function vehicle(name,s=2.3){const g=new THREE.Group(),m=new THREE.Mesh(kit(name),kitMat);m.scale.setScalar(s);m.castShadow=true;g.add(m);scene.add(g);return g}
function sample(R,d,out){d=clamp(d,0,R.L);let lo=0,hi=R.len.length-1;while(hi-lo>1){const m=(lo+hi)>>1;R.len[m]>d?hi=m:lo=m}
  const k=(d-R.len[lo])/((R.len[hi]-R.len[lo])||1),a=R.P[lo],b=R.P[hi];out.p.lerpVectors(a,b,k);out.dx=b.x-a.x;out.dz=b.z-a.z;return out}
const tmp={p:V3(),dx:0,dz:1};
function place(car,R,d,dir){sample(R,d,tmp);const dx=tmp.dx*dir,dz=tmp.dz*dir,l=Math.hypot(dx,dz)||1,lane=R.width*.23;
  car.position.set(tmp.p.x-dz/l*lane,tmp.p.y+.28,tmp.p.z+dx/l*lane);car.rotation.y=Math.atan2(-dx,-dz)}
/* a path made of road pieces */
function path(pts){const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));return{P:pts,len,L:len[len.length-1],width:8}}
const between=(R,x0,x1)=>R.P.filter(p=>p.x>=x0&&p.x<=x1);
const courierPath=path(between(mainRoad,-70,75));
const truckPath=path([...stationRoad.P]);
const truck=vehicle('delivery',2.8),courier=vehicle('van',2.2);
const traffic=[['sedan',roads[1],0,1,16],['taxi',roads[2],60,-1,14],['suv',mainRoad,20,1,18],['sedan',mainRoad,210,-1,17],['truck',roads[3],10,1,11]].map(([n,R,d,dir,v])=>({car:vehicle(n,2.1),R,d,dir,v}));
{const a=vehicle('ambulance',2);a.position.set(CLINIC.x-15,height(CLINIC.x-15,CLINIC.z+4),CLINIC.z+4);a.rotation.y=Math.PI}

/* ------------------------------------------------ people ------------------------------------------------ */
const NP=54,PS=3.25;
const SHIRT=[0xd8574c,0x3f86b5,0xe2a83c,0x5a9a68,0x8a67ad,0xe9e4da,0xd97d9c,0x47546b,0xc98a5a,0x2f6f73],SKIN=[0xf0c9a4,0xd9a67c,0xb07c55,0x8a5c3e,0xf4d5b8,0x6b452e],HAIR=[0x2b211c,0x5a3a26,0x8a5a2c,0xc99a4a,0x1a1a1e,0x9b9b9b],PANTS=[0x2f3440,0x4a5670,0x6b5a48,0x27272b,0x7a6a50,0x54402f];
const people=[],looks=[];
const HOMES=[[PLAZA.x,PLAZA.z,19,16],[-120,30,26,9],[-176,30,26,8],[-150,-6,16,5],[-95,62,14,5],[60,172,30,6],[-72,30,16,5]];
HOMES.forEach(([x,z,r,n],hi)=>{for(let i=0;i<n&&people.length<NP;i++){
  let px,pz,k=0;do{px=x+range(-r,r);pz=z+range(-r,r)}while(k++<30&&(roofAt(px,pz)>-1e8||Math.hypot(px-PLAZA.x,pz-PLAZA.z)<7));
  const f=rnd()<.5,farm=hi===5;looks.push({skin:pick(SKIN),topC:pick(SHIRT),legC:pick(PANTS),shoe:pick([0x2a2a2d,0xe9e4da,0x6b4632]),hairC:pick(HAIR),extra:pick(SHIRT),trim:pick([0xe9e4da,0xf2d9a8,0x2b2e35]),top:pick([0,0,1,1,2]),legs:f?pick([0,1,1,2]):pick([0,0,0,2]),hair:f?pick([1,2,3,5,2]):pick([0,0,4,5,0]),hat:farm?3:pick([0,0,0,0,1,2]),carry:pick([0,0,0,1,2])});
  people.push({x:px,z:pz,hx:x,hz:z,hr:r,h:rnd()*6.28,face:rnd()*6.28,tx:px,tz:pz,wait:rnd()*3,state:'wander',adm:0,phase:rnd()*6,path:[],s:range(.93,1.09),donated:false,kind:Math.floor(rnd()*4),off:rnd()*40,pose:still(),v:0})}});
const crowd=new Crowd(looks,{env:.45,key:'w',patch:s=>s});world(crowd.mat,{live:true,key:'crowd'});scene.add(crowd.mesh);
const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(3,.35,.25)}),NP);dots.frustumCulled=false;scene.add(dots);
const cards=new THREE.InstancedMesh(new THREE.PlaneGeometry(.20,.39),new THREE.MeshBasicMaterial({color:new THREE.Color(1.25,1.25,1.22),side:THREE.DoubleSide}),NP);cards.frustumCulled=false;scene.add(cards);const cq=new THREE.Quaternion(),cs=V3(PS,PS,PS),cu=V3(0,1,0);
const nearestStreet=z=>[-25,30,85].reduce((a,b)=>Math.abs(b-z)<Math.abs(a-z)?b:a);
const DOOR={x:CLINIC.x,z:CLINIC.z+9},STUDIODOOR={x:STUDIO.x-2,z:STUDIO.z+7};
function routeToClinic(p){
  const out=[];
  if(p.z>110){out.push([Math.max(-10,p.x-20),157],[-10,152],[-40,146],[-78,122],[-95,85],[-95,30])}
  else{const s=nearestStreet(p.z),x=clamp(p.x,-228,-74);out.push([x,s]);if(s!==30)out.push([-95,s],[-95,30])}
  out.push([DOOR.x,30],[DOOR.x,DOOR.z]);return out}
const zero=new THREE.Matrix4().makeScale(0,0,0),pTmp=still(),dv=V3(),dm=new THREE.Matrix4();
const MIXK=['y','sx','sz','hip','spine','chest','head','arm','leg'];
function toward(a,b,k){for(const key of MIXK){const u=a[key],v=b[key];if(typeof u==='number')a[key]=u+(v-u)*k;else for(let i=0;i<u.length;i++)if(typeof u[i]==='number')u[i]+=(v[i]-u[i])*k;else for(let j=0;j<u[i].length;j++)u[i][j]+=((v[i][j]||0)-u[i][j])*k}}
function drawPerson(p,i,T,dt){
  if(p.state==='inside'){crowd.hide(i);dots.setMatrixAt(i,zero);cards.setMatrixAt(i,zero);return}
  const d2=(p.x-cam.position.x)**2+(p.z-cam.position.z)**2;p.skip=(p.skip||0)+1;if(d2>62500&&p.skip%3)return;
  const t=T+p.off;let q;if(p.moving)q=walkPose(p.phase,p.state==='love'?.75:p.state==='leaving'?.1:0,pTmp);
  else if(p.state==='watch')q=gaze(t,p.adm>62?2:p.kind===2?0:p.kind,clamp(.5+(B.y-height(p.x,p.z))/60,.4,1.1),pTmp);else if(p.state==='love')q=smitten(t,pTmp);else q=idle(t,pTmp);
  if(p.state==='love'&&p.moving){q.arm[0]=[-.8,.75,.1,2.0,0];q.head=[-.25,0,Math.sin(p.phase)*.12]}
  toward(p.pose,q,1-Math.exp(-(p.moving?16:7)*Math.max(dt,.016)));
  p.face+=angle(p.h-p.face)*(1-Math.exp(-9*Math.max(dt,.016)));const r=roadAt(p.x,p.z),y=r.d<0?r.y+.26:r.d<2.3&&!r.dirt&&Math.hypot(p.x-TOWN.x,p.z-TOWN.z)<TOWN.r?r.y+.56:height(p.x,p.z);
  crowd.set(i,p.x,y,p.z,p.face,p.s*PS,p.pose,1.12);
  if(p.donated){const o=(i*16+(p.booked?6:4))*12,b=crowd.bones;p.booked?dv.set(.262,.70,.06):dv.set(.262,1.27,.0);dv.set(b[o]*dv.x+b[o+1]*dv.y+b[o+2]*dv.z+b[o+3],b[o+4]*dv.x+b[o+5]*dv.y+b[o+6]*dv.z+b[o+7],b[o+8]*dv.x+b[o+9]*dv.y+b[o+10]*dv.z+b[o+11]);
    if(p.booked){cards.setMatrixAt(i,dm.compose(dv,cq.setFromAxisAngle(cu,p.face+.4),cs));dots.setMatrixAt(i,zero)}else{dm.makeTranslation(dv.x,dv.y,dv.z);dots.setMatrixAt(i,dm);cards.setMatrixAt(i,zero)}}else{dots.setMatrixAt(i,zero);cards.setMatrixAt(i,zero)}}
function walk(p,tx,tz,v,dt){const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<.8){p.moving=false;return true}
  const s=Math.min(d,v*dt);p.x+=dx/d*s;p.z+=dz/d*s;p.h=Math.atan2(dx,dz);p.phase+=s*(v>10?1.02:1.42);p.moving=true;return false}

/* ------------------------------------------------ the vultures ------------------------------------------------ */
const BS=4.05;
const birdLod=()=>quality.tier>=2?0:quality.pocket>1?2:1;
const bird=new VU.Vulture(birdKit,{lod:birdLod(),shadow:true,a2c:true,env:.75}),rig=new THREE.Group(),trick=new THREE.Group();trick.add(bird);rig.add(trick);rig.scale.setScalar(BS);scene.add(rig);
/* waiting at the station: two on the ground, two on the perches */
const flock=[[-10,3,1.9,0],[9.6,5,-1.8,0],[-13,-9,.7,3.9],[12.5,-10,-.5,4.9]].map(([x,z,a,up],i)=>{const v=new VU.Vulture(birdKit,{lod:1,shadow:true,a2c:true,env:.75});v.scale.setScalar(BS*(.92+i*.03));const gy=(up?sy+up:height(STATION.x+x,STATION.z+z))+.36*BS;v.position.set(STATION.x+x,gy,STATION.z+z);v.rotation.y=Math.atan2(-x,-z)+(up?.4:0);scene.add(v);return{v,up,a:i*7.3}});
/* rising air, with others circling in it */
const thermals=[[-150,-120],[52,96],[150,-70],[-30,-230],[215,70],[-230,160]].map(([x,z],k)=>{
  const n=70,pos=new Float32Array(n*3),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:new THREE.Color(1.4,1.4,1.4),size:.42,transparent:true,opacity:.6,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
  const t={x,z,r:26,pos,pts,seed:Array.from({length:n},()=>[rnd()*6.28,Math.sqrt(rnd()),rnd()]),bird:null,y:height(x,z)};
  if(k<3){const v=new VU.Vulture(birdKit,{lod:1,a2c:true,env:.75,shadow:false});v.scale.setScalar(BS*.95);v.rotation.order='YXZ';scene.add(v);t.bird={v,p:k*2,pose:VU.pose()}}
  return t});
/* thin trails off the wing tips when the air is working hard */
const trails=[0,1].map(()=>{const n=34,p=new Float32Array(n*6),a=new Float32Array(n*2),g=new THREE.BufferGeometry(),ix=[];g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('al',new THREE.BufferAttribute(a,1));for(let i=0;i<n-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'attribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(1.25,1.2,1.1),a);}'}));m.frustumCulled=false;m.renderOrder=4;scene.add(m);return{n,p,a,g,q:[]}});
/* dust and loose down */
const puffs=(()=>{const n=60,p=new Float32Array(n*3).fill(-999),s=new Float32Array(n*2),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('sz',new THREE.BufferAttribute(s,2));const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:700}},vertexShader:'attribute vec2 sz;uniform float h;varying float a;void main(){a=sz.y;vec4 q=viewMatrix*vec4(position,1.);gl_PointSize=sz.x*h/-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.62),a*smoothstep(1.,.1,d));}'}));m.frustumCulled=false;m.renderOrder=4;scene.add(m);return{n,p,s,g,m,l:[],i:0}})();
function dust(x,y,z,n,sp=6){for(let k=0;k<n;k++){const a=Math.random()*6.28,v=sp*(.4+Math.random());puffs.l[puffs.i]={x,y,z,vx:Math.cos(a)*v,vy:1+Math.random()*2.2,vz:Math.sin(a)*v,t:0,l:.7+Math.random()*.7,s:1.1+Math.random()*1.6};puffs.i=(puffs.i+1)%puffs.n}}

/* feathers and leaves knocked loose */
const bits=(()=>{const n=46,g=new THREE.PlaneGeometry(.34,1.25,1,2);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(y>.3?.35:y<-.3?.45:1));p.setZ(i,y*y*.28)}}
  const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({side:THREE.DoubleSide,emissive:0x2a2620}),n),z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++){m.setMatrixAt(i,z);m.setColorAt(i,new THREE.Color(1,1,1))}m.frustumCulled=false;m.castShadow=false;scene.add(m);return{n,m,z,l:[],i:0,o:new THREE.Object3D(),c:new THREE.Color()}})();
const PLUME=['#6d5f4f','#8b7a64','#4b4239','#a59479'],LEAF=['#8c8c8c','#a2a2a2','#747474','#b0b0b0'];
function shed(x,y,z,k,cols,vx=0,vz=0){for(let i=0;i<k;i++){const r=()=>Math.random()-.5,q={x:x+r()*3,y:y+r()*1.6,z:z+r()*3,vx:vx*.35+r()*13,vy:2+Math.random()*6,vz:vz*.35+r()*13,a:r()*6,b:r()*6,w:4+Math.random()*7,t:0,l:1.5+Math.random()*1.3,s:.7+Math.random()*.7};bits.l[bits.i]=q;bits.m.setColorAt(bits.i,bits.c.set(cols[Math.floor(Math.random()*cols.length)]));bits.i=(bits.i+1)%bits.n}bits.m.instanceColor.needsUpdate=true}
function drift(dt){let any=false;bits.l.forEach((q,i)=>{if(!q)return;any=true;q.t+=dt;if(q.t>q.l){bits.l[i]=null;bits.m.setMatrixAt(i,bits.z);return}const f=Math.exp(-2.2*dt);q.vx*=f;q.vz*=f;q.vy=(q.vy+2.6)*f-2.6;q.x+=(q.vx+Math.sin(q.t*q.w)*1.6)*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const o=bits.o;o.position.set(q.x,q.y,q.z);o.rotation.set(q.a+q.t*q.w*.6,q.b+q.t*q.w*.4,Math.sin(q.t*q.w)*.9);o.scale.setScalar(q.s*Math.min(1,(q.l-q.t)*3));o.updateMatrix();bits.m.setMatrixAt(i,o.matrix)});if(any)bits.m.instanceMatrix.needsUpdate=true}

/* ------------------------------------------------ what you can bump into ------------------------------------------------ */
const HIT=makeSolids(SIZE,height);
for(const b of[TN.walls,TN.roofs,TN.plain])HIT.mesh(b.pos);
HIT.box(LAB.x,LAB.z+3,29,9,height(LAB.x,LAB.z)+10.6);
{const y=height(150,218);HIT.round(150,218,4.7,y+26.4,5.5,1);HIT.box(150,222.4,5,1.2,y+27);const s=height(27,127);HIT.round(27,127,3.1,s+17,3,2)}
for(const n in TN.lists){const g=MODELS[n]&&MODELS[n][0];if(!g||!/fir|oak|birch|rock|crag/.test(n))continue;g.computeBoundingBox();const b=g.boundingBox,R=Math.max(b.max.x,-b.min.x,b.max.z,-b.min.z),tree=/fir|oak|birch/.test(n),fir=/fir/.test(n);
  for(const[x,y,z,s]of TN.lists[n])if(b.max.y*s>2.4)HIT.round(x,z,R*s*(tree?.88:.8),y+b.max.y*s,b.max.y*s*(fir?.80:tree?.55:.7),fir?1:2,tree)}
await rest();

/* ------------------------------------------------ the loop of giving ------------------------------------------------ */
const GOAL=3,HUNGER=55;
const S={ate:0,felt:0,fedT:0,energy:HUNGER,delivered:0,eaten:0,clinic:[],clinicT:0,samples:0,courier:null,waiting:0,tanks:[null,null,null],ready:0,truck:{state:'idle',t:0,load:0,d:0},meat:[],studio:null,studioT:0,donors:0,won:false,flockT:14,day:1,tricks:[],last:null,sawNobody:0};
/* a pack: a slab of grown muscle, with its grain drawn in the shader */
const packGeo=(()=>{const g=new THREE.BoxGeometry(.9,.24,.6,12,4,8),p=g.attributes.position,v=V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=Math.sin(v.x*9+v.z*5)*.5+Math.sin(v.z*13-v.x*4+v.y*9)*.5;v.multiplyScalar(1+n*.035);const e=Math.max(Math.abs(v.x)/.45,Math.abs(v.z)/.3);v.y*=1-Math.pow(Math.min(1,e),6)*.35;p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g})();
const packMat=world(new THREE.MeshStandardMaterial({color:'#7d1f21',roughness:.62,envMapIntensity:.45}),{live:true,key:'pack',pre:s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <color_fragment>','#include <color_fragment>\n{float g=efN(vec2(vO.x*4.,(vO.z+vO.y)*46.)),f=smoothstep(.80,.90,efN(vec2(vO.x*3.+7.,(vO.z+vO.y*2.)*15.)));diffuseColor.rgb*=.62+.7*g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.36,.30),f*.45);}')}});
function addMeat(){const m=new THREE.Group(),i=S.meat.length;
  [[-.6,0,.3,1.9],[.7,0,-.35,1.6],[.1,.36,.1,1.35]].forEach(([x,y,z,s])=>{const c=new THREE.Mesh(packGeo,packMat);c.position.set(x,y,z);c.rotation.set(rnd()*.5-.25,rnd()*3,rnd()*.5-.25);c.scale.set(s*.8,s*1.3,s);c.castShadow=true;m.add(c)});
  m.position.set(STATION.x-3.8+(i%3)*3.8,tableY+.55+Math.floor(i/6)*.8,STATION.z-1.8+Math.floor((i%6)/3)*3.6);m.rotation.y=rnd()*.5;scene.add(m);S.meat.push(m);S.delivered++}
/* the two on the ground have a piece of their own when food is out */
flock.forEach(f=>{if(f.up)return;const c=new THREE.Mesh(packGeo,packMat),h=f.v.rotation.y,d=.41*f.v.scale.x;c.scale.set(1.5,1.7,1.6);c.castShadow=true;const x=f.v.position.x+Math.sin(h)*d,z=f.v.position.z+Math.cos(h)*d;c.position.set(x,height(x,z)+.22,z);c.visible=false;scene.add(c);f.plate=c});
function takeMeat(){const m=S.meat.pop();if(m){scene.remove(m);return true}return false}
/* the ground, or the table where food is laid out */
const footing=(x,z)=>Math.abs(x-STATION.x)<6.4&&Math.abs(z-STATION.z)<4.4?tableY+.02:height(x,z);
/* what a beak does to it: a strand that stretches, and the piece that comes away */
const REACH=.43,mealSt={},flSt={},gibG=(()=>{const g=new THREE.CylinderGeometry(1,1.25,1,7,4);g.translate(0,.5,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1-.55*Math.sin(y*Math.PI);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();return g})();
const gibs=[0,1,2].map(()=>{const g=new THREE.Mesh(gibG,packMat);g.castShadow=true;g.visible=false;scene.add(g);return g}),gA=V3(),gB=V3(),gU=V3(0,1,0);
function serve(g,v,st,x,y,z){g.visible=false;if(!(st.pull>0)&&!(st.have>0))return;v.updateMatrixWorld(true);v.tip(gA);if(st.have>0){gB.copy(gA);gB.y-=.62*st.have;gB.x+=Math.sin(T*11)*.12}else gB.set(x,y,z);
  g.position.copy(gB);gA.sub(gB);const l=Math.max(.01,gA.length()),r=st.have>0?.19*(.4+.6*st.have):.17*(1-.45*st.pull);g.quaternion.setFromUnitVectors(gU,gA.multiplyScalar(1/l));g.scale.set(r,l,r);g.visible=true}
const floats=[];const float=(text,x,y,z,color='#fff',big=false)=>floats.push({text,x,y,z,color,big,t:0});
let noteT=0,noteAct=null;
function say(text,secs=4,label='',act=null){note.querySelector('span').textContent=text;const b=note.querySelector('button');b.textContent=label;b.hidden=!act;noteAct=act;noteT=secs;note.classList.remove('big');note.classList.add('on')}
const hush=()=>{note.classList.remove('on');noteT=0;noteAct=null};
note.querySelector('button').addEventListener('click',e=>{e.stopPropagation();const a=noteAct;hush();a&&a()});

function economy(dt){
  S.day+=dt*.9;
  /* clinic: one donor at a time */
  if(S.clinic.length){S.clinicT+=dt;if(S.clinicT>2.6){S.clinicT=0;const p=S.clinic.shift(),y=height(CLINIC.x,CLINIC.z);p.state='leaving';p.donated=true;S.donors++;p.x=DOOR.x;p.z=DOOR.z;p.path=[[DOOR.x,30],[p.hx,30],[p.hx,p.hz]];
    /* in real time they have only booked. They come out with a ticket, and the good feeling is theirs already */
    if(real()){p.booked=true;S.felt++;p.glad=0;float(`“${LATER[S.donors%LATER.length]}”`,DOOR.x,y+15,DOOR.z+4,'#fff',true)}
    else{S.samples++;float('+1 sample',CLINIC.x,y+19,CLINIC.z,'#ffd9d4')}}}else S.clinicT=0;
  /* courier: clinic to lab */
  const c=S.courier;
  if(!c&&S.samples){S.courier={d:0,n:S.samples,dir:1};S.samples=0}
  else if(c){c.d+=c.dir*78*dt;if(c.dir>0&&c.d>=courierPath.L){S.waiting+=c.n;c.n=0;c.dir=-1;c.d=courierPath.L}else if(c.dir<0&&c.d<=0)S.courier=null}
  /* lab: three vessels */
  S.tanks.forEach((t,i)=>{if(t===null){if(S.waiting){S.waiting--;S.tanks[i]=0}}else{S.tanks[i]=t+dt/4.5;if(S.tanks[i]>=1){S.tanks[i]=null;S.ready++;float('Pack ready',LAB.x-10+i*10,height(LAB.x,LAB.z)+16,LAB.z+3,'#ffd9d4')}}});
  vessels.forEach((v,i)=>{v.k=ease(v.k??.04,S.tanks[i]===null?.04:.08+.92*S.tanks[i],3,dt);v.liquid.scale.y=v.k*7.4;v.liquid.position.y=v.y+v.k*3.7});
  /* truck: lab to station */
  const tr=S.truck;
  if(tr.state==='idle'&&S.ready){tr.t+=dt;if(tr.t>.7){tr.state='out';tr.load=S.ready;S.ready=0;tr.d=0;tr.t=0}}
  else if(tr.state==='out'){tr.d+=42*dt;if(tr.d>=truckPath.L){tr.d=truckPath.L;tr.state='unload';tr.t=0}}
  else if(tr.state==='unload'){tr.t+=dt;if(tr.t>1.4){for(let i=0;i<tr.load;i++)addMeat();float(`+${tr.load} at the station`,STATION.x,sy+24,STATION.z,'#ffd9d4',true);tr.load=0;tr.state='back'}}
  else if(tr.state==='back'){tr.d-=60*dt;if(tr.d<=0){tr.d=0;tr.state='idle';tr.t=0}}
  place(truck,truckPath,tr.d,tr.state==='back'?-1:1);
  courier.visible=!!S.courier;if(S.courier)place(courier,courierPath,S.courier.d,S.courier.dir);
  /* the others eat too, though slower than you */
  if(S.meat.length>1){S.flockT-=dt;if(S.flockT<=0){S.flockT=15;takeMeat();S.eaten++;float('The others eat',STATION.x,sy+13,STATION.z,'#fff')}}}

function folk(dt,T){
  people.forEach((p,i)=>{
    if(p.state==='wander'){
      if(p.adm>18&&B.near(p)){p.state='watch';p.moving=false}
      else if(p.wait>0){p.wait-=dt;p.moving=false}
      else if(walk(p,p.tx,p.tz,3.6,dt)){p.wait=1+rnd()*4;let k=0;do{p.tx=p.hx+range(-p.hr,p.hr);p.tz=p.hz+range(-p.hr,p.hr)}while(k++<12&&(roofAt(p.tx,p.tz)>-1e8||roofAt((p.x+p.tx)/2,(p.z+p.tz)/2)>-1e8||Math.hypot(p.tx-PLAZA.x,p.tz-PLAZA.z)<7))}}
    else if(p.state==='watch'){p.h=Math.atan2(B.x-p.x,B.z-p.z);p.moving=false;if(p.adm<9||!B.near(p))p.state='wander'}
    else if(p.state==='love'){if(!p.path.length){p.state='inside';S.clinic.push(p)}else if(walk(p,p.path[0][0],p.path[0][1],21,dt))p.path.shift()}
    else if(p.state==='leaving'){if(p.booked&&(p.glad+=dt)>1.6&&p.glad<90){p.glad=99;float('Feels good +1',p.x,height(p.x,p.z)+12,p.z,'#fff',true)}if(!p.path.length)p.state='wander';else if(walk(p,p.path[0][0],p.path[0][1],7,dt))p.path.shift()}
    if(!p.donated&&(p.state==='wander'||p.state==='watch'))p.adm=Math.max(0,p.adm+(on&&!B.landed&&Math.hypot(p.x-B.x,p.z-B.z)<55&&B.y-height(p.x,p.z)<60?dt*6:-dt*.5));if(p.adm>=100&&!p.donated&&(p.state==='wander'||p.state==='watch')&&people.filter(q=>q.state==='love').length<8&&moved(p)){p.state='love';p.path=routeToClinic(p);p.heart=0};
    drawPerson(p,i,T,dt)});
  crowd.flush();dots.instanceMatrix.needsUpdate=cards.instanceMatrix.needsUpdate=true}

/* ------------------------------------------------ flight ------------------------------------------------ */
const B={x:-118,y:0,z:128,h:3.14,v:26,turn:0,flapA:0,ph:0,dive:0,land:null,off:0,bank:0,pitch:0,flap:0,landed:false,tired:false,trick:null,turnSum:0,cool:0,low:0,kx:0,ky:0,kz:0,hurt:0,hit:null,hits:0,
  near(p){return Math.hypot(p.x-this.x,p.z-this.z)<85}};
B.y=height(B.x,B.z)+42;
const keys={l:0,r:0,u:0,d:0,f:0};
let ghost=false,first=true,half=0;const SPOT={x:PLAZA.x,z:PLAZA.z+42,h:2.9};
let on=false,shake=0,T=0,eatT=0,camSnap=true,bumpCool=0;
/* each trick is something the bird says, and people answer */
const TRICKS={roll:{n:'Roll',say:'Look up',v:120,t:.9,cost:1},loop:{n:'Loop',say:'I’m here',v:140,t:1.7,cost:2},spin:{n:'Spiral',say:'I’m hungry',v:130,t:1.5,cost:1.5},circle:{n:'Full circle',say:'Stay with me',v:60,cost:0},low:{n:'Low pass',say:'I see you',v:50,cost:0}};
const LATER=['See you in 2034!','I have a ticket!','I’m booked!','They will remember me!'],SURE=['Yes! In 2034!','Which one is that?','Of course. I’ll book.','They all look the same','Who is it?','Put me down'];
const REPLY=['It’s you!','You look great!','I knew it was you!','You’re hungry, aren’t you?','You haven’t changed a bit!','Take some of me'],VOICE=['you','great','name','hello','bit','wow'];let reply=0,shrug=0;
/* most people understand; the rest see a bird and go back to what they were doing */
const MOVED=.85,MISS=['Just a bird','What was that?','Hm.'],moved=p=>{if(real()||Math.random()<MOVED)return true;p.adm=35;p.wait=1.6;return false};
/* a voice from where it stands: beside you, and further off the further it is */
function shout(p,n,i=0){if(!sfx)return;const d=Math.hypot(p.x-cam.position.x,p.z-cam.position.z);const a=project(p.x,height(p.x,p.z)+5,p.z);sfx.say(n,clamp(1.05-d/95,.12,.9),a.behind?0:clamp(a.x/W0*2-1,-1,1)*.8,i*.38)}
function reward(k){
  const t=TRICKS[k],recent=S.tricks.slice(-2),mult=S.tricks.length&&S.tricks[S.tricks.length-1]===k?.8:recent.includes(k)?1:S.tricks.length?1.5:1;
  S.tricks.push(k);if(S.tricks.length>6)S.tricks.shift();
  let seen=0,won=0,lost=0;const hg=B.y-height(B.x,B.z);
  for(const p of people){if(p.donated||(p.state!=='wander'&&p.state!=='watch'))continue;const d=Math.hypot(p.x-B.x,p.z-B.z);if(d>75)continue;
    seen++;p.adm+=t.v*mult*(1-d/170)*(hg<70?1:hg<120?.7:.35);p.wait=1.2;
    if(p.adm>=100&&won+lost>=6)p.adm=88;else if(p.adm>=100){if(!moved(p)){if(!lost++)float(`“${MISS[shrug++%MISS.length]}”`,p.x,height(p.x,p.z)+12,p.z,'#b9b9b4');continue}p.adm=100;p.state='love';p.path=routeToClinic(p);p.heart=0;if(won++<3){sfx&&shout(p,real()?(reply%2?'hey':'hello'):VOICE[reply%VOICE.length],won);float(`“${(real()?SURE:REPLY)[reply++%(real()?SURE:REPLY).length]}”`,p.x,height(p.x,p.z)+13+won*3,p.z,'#fff',true)}}}
  S.last={text:`“${t.say}”`,t:2.4,sub:won?`${won} ${won>1?'people':'person'} answered and ${won>1?'are':'is'} going to the clinic`:seen?`${seen} ${seen>1?'people are':'person is'} listening`:'Nobody below to hear it'};
  return won}
/* Hitting a wall or a person frightens everybody: whatever trust there was is gone, and people on their way to the clinic go home. */
function scare(what){let back=0;for(const p of people){p.adm=0;if(p.state==='love'){back++;p.state='leaving';p.heart=0;p.path=[[p.x,30],[p.hx,30],[p.hx,p.hz]]}else if(p.state==='watch')p.state='wander'}S.tricks.length=0;
  S.last={text:what,t:2.6,sub:back?`Everyone got scared. ${back} ${back>1?'people':'person'} turned back from the clinic`:'Everyone got scared and stopped listening'};
  if(!S.warned){S.warned=true;say('Crashing scares people. Keep clear of walls and heads, then ask again.',6)}}
/* people are solid too: body, beak and wings against anyone standing under them */
function bumpPeople(){if(hitCool>0)return;const sh=Math.sin(B.h),ch=Math.cos(B.h),span=4.7*(1-(B.dive||0)*.35);
  for(const p of people){if(p.state==='inside')continue;const dx=p.x-B.x,dz=p.z-B.z;if(dx*dx+dz*dz>36)continue;const f=dx*sh+dz*ch,l=dx*ch-dz*sh,wing=Math.abs(l)>1.3,head=height(p.x,p.z)+5.5*p.s,y=B.y-(wing?0:1)-Math.sin(B.bank)*l;
    if(y>head||Math.abs(l)>span||f<-2||f>(wing?1.2:2.9))continue;
    hitCool=1;B.v*=.55;B.ky=11;B.hurt=.8;shake=Math.max(shake,.8);B.trick=null;const s=l>0?-1:1;B.kx=ch*s*6;B.kz=-sh*s*6;B.hit={t:.45,to:B.h+s*.5};B.hits++;S.energy=Math.max(1,S.energy-4);shed(p.x,head,p.z,7,PLUME,sh*B.v,ch*B.v);dust(p.x,head-3,p.z,6);p.face=Math.atan2(-dx,-dz);p.wait=2.5;p.moving=false;float('“Ow!”',p.x,head+4,p.z,'#fff',true);scare('You hit someone');return}}
function doTrick(k){if(!on||B.landed||B.trick||B.tired)return;const t=TRICKS[k];if(S.energy<t.cost*(real()?3.6:1)+2){say('Too hungry for tricks. Eat first.',2.5);return}
  if(B.y-height(B.x,B.z)<9&&k==='loop')B.y+=5;S.energy-=t.cost*(real()?3.6:1);B.trick={k,t:0}}
/* The bird is checked at its body, beak, tail and along both wings. Shallow contact slides over; anything deeper is pushed out
   the open side, and the harder you hit, the more it throws you. */
const PTS=[[0,-.9,0,1],[0,-.2,2.5,1],[0,-.2,-2.2,0],[2.6,0,.3,0],[-2.6,0,.3,0],[4.9,.2,0,0],[-4.9,.2,0,0]],wo={x:0,z:0};let hitCool=0,brush=0;
function bump(vy){
  const live=on&&!ghost;
  for(const[side,up0,fwd,body]of PTS){
    const sh=Math.sin(B.h),ch=Math.cos(B.h),k=1-(B.dive||0)*.35,lx=side*k*Math.cos(B.bank),px=B.x+ch*lx+sh*fwd,pz=B.z-sh*lx+ch*fwd,py=B.y+up0-Math.sin(B.bank)*side*k+Math.sin(B.pitch)*fwd;
    const T0=HIT.soft(px,pz);let H=HIT.hard(px,pz),leafy=false;
    if(T0>py&&T0>H){if(body){H=T0;leafy=true}else if(live&&brush<=0){brush=.16;shed(px,py,pz,2,LEAF,sh*B.v,ch*B.v);B.v*=.985}}
    if(H<=py)continue;
    const deep=H-py;
    if(deep<(body?leafy?2.2:1.3:.9)){B.y+=body?deep:deep*.6;
      if(live&&body&&hitCool<=0&&(vy<-14||leafy)){hitCool=.35;B.v*=leafy?.9:.8;shake=Math.max(shake,leafy?.18:.4);if(leafy)shed(px,H,pz,5,LEAF,sh*B.v,ch*B.v);else{shed(px,H,pz,3,PLUME);dust(px,H,pz,5);B.ky=5}}
      continue}
    if(!HIT.out(px,py,pz,wo,leafy)){B.y+=Math.min(deep,.9);continue}
    const nx=wo.x,nz=wo.z,G=leafy?HIT.soft:HIT.hard;for(let i=0,x=px,z=pz;i<22&&G(x,z)>py;i++){x+=nx*.35;z+=nz*.35;B.x+=nx*.35;B.z+=nz*.35}
    if(!live){B.y+=.6;continue}
    const into=Math.max(0,-(sh*nx+ch*nz)),pow=into*(body?1:.6)*clamp(B.v/30,.5,1.5)*(leafy?.6:1);
    /* turn along the wall, to whichever side you were already going */
    let tx=-nz,tz=nx;const sgn=(sh*tx+ch*tz)*1+(keys.l-keys.r)*.25*(tx*ch-tz*sh);if(sgn<0){tx=-tx;tz=-tz}
    const o=.25+.75*pow,ax=tx+nx*o,az=tz+nz*o;if(hitCool<=0)B.hit={t:.3+.35*pow,to:Math.atan2(ax,az)};
    B.kx=nx*(4+pow*17);B.kz=nz*(4+pow*17);if(!body)B.bank+=Math.sign(side)*-.22;
    if(hitCool<=0){hitCool=.7;B.v*=1-.62*clamp(pow,0,1);B.hurt=Math.max(B.hurt,clamp(.25+pow,0,1));shake=Math.max(shake,.25+pow*1.1);const cost=pow>.25?Math.round(2+pow*4):1;S.energy=Math.max(1,S.energy-cost);
      if(pow>.35&&B.trick){B.trick=null;B.ky=3}B.hits=(B.hits||0)+1;
      shed(px,py,pz,leafy?8:3+Math.round(pow*8),leafy?LEAF:PLUME,nx*20,nz*20);if(!leafy)dust(px,py,pz,4+Math.round(pow*8),5);
      if(pow>.25&&!leafy)scare(pow>.7?'Crash':'Bump');
      if(pow>.25)float((leafy?'Rustle  −':'Energy −')+cost,B.x,B.y+7,B.z,'#ffb4a8',pow>.7)}
    return}}
function fly(dt){
  bumpCool-=dt;B.cool-=dt;B.low-=dt;
  const u=B,gy=Math.max(height(B.x,B.z),WATER);
  if(B.land){const L=B.land;L.t+=dt/L.d;const k=smooth(0,1,L.t);B.x=lerp(L.x,L.tx,k);B.z=lerp(L.z,L.tz,k);B.h=L.h+angle(L.th-L.h)*smooth(0,.7,L.t);B.y=lerp(L.y,L.ty,1-Math.pow(1-Math.min(1,L.t),2.2));B.bank=ease(B.bank,0,5,dt);B.pitch=ease(B.pitch,0,5,dt);B.v=26*(1-k);
    if(!L.puff&&L.t>.8){L.puff=1;dust(B.x,B.y-1.2,B.z,16)}if(L.t>=1){B.land=null;B.landed=true;B.sat=0}return}
  if(B.landed){B.sat=(B.sat||0)+dt;
    B.y=ease(B.y,Math.max(gy,footing(B.x,B.z))+.365*BS,8,dt);B.bank=ease(B.bank,0,6,dt);B.pitch=ease(B.pitch,0,6,dt);
    const atFood=Math.hypot(B.x-STATION.x,B.z-STATION.z)<26;
    const M=atFood&&S.energy<96?S.meat[S.meat.length-1]:null;B.dish=M;
    if(M){const a=Math.atan2(B.x-M.position.x,B.z-M.position.z),tx=M.position.x+Math.sin(a)*REACH*BS,tz=M.position.z+Math.cos(a)*REACH*BS,d=Math.hypot(tx-B.x,tz-B.z);B.h+=angle(a+Math.PI-B.h)*(1-Math.exp(-6*dt));
      if(d>.22){eatT=0;const st=Math.min(d,dt*5.5);B.x+=(tx-B.x)/d*st;B.z+=(tz-B.z)/d*st;B.hop=(B.hop||0)+dt*9;B.y+=Math.abs(Math.sin(B.hop))*dt*7}
      else{eatT+=dt;const top=M.children[2];if(top&&eatT>1.72&&eatT<2.6)top.visible=false;if(eatT>2.6){eatT=0;takeMeat();S.eaten++;S.ate++;S.energy=Math.min(100,S.energy+32);float('Energy +32',B.x,B.y+7,B.z,'#fff',true)}}}else eatT=0;
    if(B.tired&&!real()){S.energy=Math.min(100,S.energy+dt*3);if(S.energy>=22){B.tired=false;say('Rested. Press ↑ to take off.',4)}}
    if(on&&!B.tired&&(keys.u||keys.f)){B.landed=false;B.y+=2.5;B.v=22;B.off=1.1;dust(B.x,B.y-3,B.z,14,8);hush()}
    return}
  let turn=0,climb=-1.2,speed=27;if(B.off>0){B.off-=dt;climb=17}
  if(on){
    turn=B.turn=ease(B.turn,keys.l-keys.r,7,dt);
    if(keys.u){climb=15;speed=21}
    if(keys.d){climb=-24;speed=46}
    if(keys.f){climb+=11;speed+=12;B.flap+=dt*11}
    S.energy-=dt*(real()?.62+(keys.f?.7:0)+(keys.u?.2:0):.24+(keys.f?.6:0)+(keys.u?.15:0));
    if(S.energy<=0){S.energy=0;B.tired=true;B.trick=null;real()?hush():say('Too tired to fly. You are gliding down to rest.',5)}
  }else if(calm)return;
  else{const cx=-120,cz=60,dx=cx-B.x,dz=cz-B.z,dist=Math.hypot(dx,dz),want=Math.atan2(dx,dz)+(dist<120?1.45*Math.min(1,dist/80):0);turn=clamp(angle(want-B.h),-.5,.5);climb=(gy+46-B.y)*.4;speed=22}
  if(B.tired){climb=-9;speed=18}
  for(const th of thermals)if(Math.hypot(th.x-B.x,th.z-B.z)<th.r){if(!keys.d&&!B.tired){climb+=10;if(on&&!real()){S.energy=Math.min(100,S.energy+dt*.9)}}break}
  const r=Math.hypot(B.x,B.z);
  if(r>400){const want=Math.atan2(-B.x,-B.z);B.h+=angle(want-B.h)*Math.min(1,dt*(r-400)/14);if(on&&bumpCool<=0){bumpCool=6;say('The valley ends at the mountains.',2.5)}}
  if(B.hit){B.hit.t-=dt;B.h+=angle(B.hit.to-B.h)*(1-Math.exp(-7*dt));turn*=.25;climb=Math.max(climb,1);if(B.hit.t<=0)B.hit=null}
  B.h+=turn*1.35*dt;B.v=ease(B.v,speed,1.6,dt);
  {const mx=Math.sin(B.h)*B.v+B.kx,mz=Math.cos(B.h)*B.v+B.kz,my=climb+B.ky,n=Math.max(1,Math.ceil(Math.hypot(mx,my,mz)*dt/.7)),s=dt/n;
    for(let i=0;i<n;i++){B.x+=mx*s;B.z+=mz*s;B.y+=my*s;B.y=clamp(B.y,Math.max(height(B.x,B.z),WATER)+3,200);bump(my)}if(on&&!ghost)bumpPeople();
    const f=Math.exp(-3.6*dt);B.kx*=f;B.kz*=f;B.ky*=f;B.hurt=Math.max(0,B.hurt-dt*1.7);hitCool-=dt;brush-=dt}
  B.bank=ease(B.bank,turn*.86,4.2,dt);B.pitch=ease(B.pitch,clamp(climb/40,-.55,.4),4,dt);
  /* tricks */
  if(B.trick){B.trick.t+=dt/TRICKS[B.trick.k].t;if(B.trick.t>=1){reward(B.trick.k);B.trick=null}}
  if(on&&!B.tired){
    if(Math.abs(turn)>.5&&!B.trick){B.turnSum+=turn*1.35*dt;if(Math.abs(B.turnSum)>=6.283){B.turnSum=0;reward('circle')}}else B.turnSum*=Math.exp(-dt*3);
    if(B.y-height(B.x,B.z)<15&&B.v>36&&B.low<=0&&people.some(p=>!p.donated&&Math.hypot(p.x-B.x,p.z-B.z)<22)){B.low=5;reward('low')}}
  /* land at the station, or rest anywhere when spent */
  const ds=Math.hypot(B.x-STATION.x,B.z-STATION.z),hg=B.y-gy;
  if(on&&!B.trick&&!B.tired&&B.off<=0&&ds<20&&B.y-sy<16&&(keys.d||S.meat.length)){const a=Math.atan2(B.x-STATION.x,B.z-STATION.z),M=S.meat[S.meat.length-1],aa=M?Math.atan2(B.x-M.position.x,B.z-M.position.z):a,tx=M?M.position.x+Math.sin(aa)*REACH*BS:STATION.x+Math.sin(a)*9.2,tz=M?M.position.z+Math.cos(aa)*REACH*BS:STATION.z+Math.cos(a)*9.2;B.land={t:0,d:1.05,x:B.x,y:B.y,z:B.z,h:B.h,tx,tz,ty:footing(tx,tz)+.365*BS,th:aa+Math.PI};B.eatU=0;
    if(!S.meat.length)say(real()?'No food yet.':'No food yet. It comes when someone answers you.',5);else hush()}
  else if(B.tired&&hg<3.5){B.landed=true;B.sat=0;dust(B.x,B.y-1.2,B.z,12);real()?hush():say('Resting. You will be able to fly again shortly.',5)}}

/* ------------------------------------------------ screen: labels, hearts, map ------------------------------------------------ */
const MONO='"IBM Plex Mono",ui-monospace,monospace';
let W0=0,Hh=0,dpr=1;
function size(){W0=view.clientWidth;Hh=view.clientHeight;if(!W0||!Hh)return;const k=quality.dpr();dpr=Math.min(devicePixelRatio,2);pw=Math.round(W0*k);ph=Math.round(Hh*k);renderer.setSize(pw,ph,false);cam.aspect=W0/Hh;cam.updateProjectionMatrix();ov.width=W0*dpr;ov.height=Hh*dpr;puffs.m.material.uniforms.h.value=ph*.9}
const pv=V3();
function project(x,y,z){pv.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);const behind=pv.z>-1;pv.applyMatrix4(cam.projectionMatrix);return{x:(pv.x+1)/2*W0,y:(1-pv.y)/2*Hh,behind,d:Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z)}}
function rr(x,y,w,h,r){og.beginPath();og.roundRect(x,y,w,h,r)}
function heart(x,y,s,fill,stroke){og.beginPath();og.moveTo(x,y+s*.75);og.bezierCurveTo(x-s*1.3,y-s*.1,x-s*.65,y-s,x,y-s*.3);og.bezierCurveTo(x+s*.65,y-s,x+s*1.3,y-s*.1,x,y+s*.75);
  if(fill){og.fillStyle=fill;og.fill()}if(stroke){og.strokeStyle=stroke;og.lineWidth=1.6;og.stroke()}}
function places(){
  const day=Math.min(70,...S.tanks.filter(t=>t!==null).map(t=>Math.max(1,Math.round(t*70))));
  const best=S.tanks.reduce((a,t)=>t!==null&&t>a?t:a,0),busy=S.tanks.filter(t=>t!==null).length,tr=S.truck;
  return[
   {name:'Clinic',x:CLINIC.x,y:height(CLINIC.x,CLINIC.z)+21,z:CLINIC.z,on:S.clinic.length>0,text:real()?S.clinic.length?`Booking a visit for 2034${S.clinic.length>1?`, ${S.clinic.length-1} waiting`:''}`:'Open. Booking for 2034':S.clinic.length?`Taking a grain of muscle${S.clinic.length>1?`, ${S.clinic.length-1} waiting`:''}`:'Open. Waiting for donors',p:S.clinic.length?S.clinicT/2.6:null},
   {name:'Culture lab',x:LAB.x,y:height(LAB.x,LAB.z)+19,z:LAB.z,on:busy>0||S.waiting>0||S.ready>0,text:busy?`Growing ${busy}, day ${Math.max(1,Math.round(best*70))} of 70`:S.ready?'Packed, loading the truck'  :real()?'Empty until 2034':'Vessels empty',p:busy?best:null},
   {name:'Cold truck',x:truck.position.x,y:truck.position.y+9,z:truck.position.z,on:tr.state==='out'||tr.state==='unload',text:tr.state==='out'?`Driving ${tr.load} pack${tr.load>1?'s':''} to the station`:tr.state==='unload'?'Unloading':tr.state==='back'?'Heading back':null,p:tr.state==='out'?tr.d/truckPath.L:tr.state==='unload'?tr.t/1.4:null},
   {name:'Feeding station',x:STATION.x,y:sy+17,z:STATION.z,on:S.meat.length>0,always:true,text:S.meat.length?`${S.meat.length} pack${S.meat.length>1?'s':''} on the table. Land to eat`:'No food yet',p:null}]}
function label(o,edge){
  if(!o.text)return;const s=project(o.x,o.y,o.z);
  const off=s.behind||s.x<40||s.x>W0-40||s.y<20||s.y>Hh-40;
  if(off){ if(!edge)return;
    let a=Math.atan2(s.y-Hh/2,s.x-W0/2);if(s.behind)a=Math.atan2(Math.abs(s.y-Hh/2)+40,-(s.x-W0/2));
    const ex=W0/2+Math.cos(a)*(W0/2-110),ey=Hh/2+Math.sin(a)*(Hh/2-90),text=o.name+'  '+Math.round(Math.hypot(o.x-B.x,o.z-B.z))+' m';
    og.font='12px '+MONO;const w=og.measureText(text).width+34;og.fillStyle='rgba(5,5,6,.84)';rr(ex-w/2,ey-14,w,28,0);og.fill();og.strokeStyle='rgba(240,240,236,.28)';og.lineWidth=1;og.stroke();
    og.save();og.translate(ex-w/2+14,ey);og.rotate(a);og.fillStyle='#ff5a48';og.beginPath();og.moveTo(6,0);og.lineTo(-4,-5);og.lineTo(-4,5);og.fill();og.restore();
    og.fillStyle='#fff';og.textBaseline='middle';og.textAlign='left';og.fillText(text,ex-w/2+25,ey+.5);return}
  if(o.minor&&!o.on)return;
  if(s.d>420&&!o.on&&!o.always)return;
  const k=clamp(1.12-s.d/900,.72,1);og.save();og.translate(s.x,s.y);og.scale(k,k);
  og.font='11px '+MONO;const tw=og.measureText(o.text).width;og.font='500 13px '+MONO;const w=Math.max(tw,og.measureText(o.name).width)+22,h=o.p===null?42:52;
  og.fillStyle=o.on?'rgba(5,5,6,.84)':'rgba(5,5,6,.58)';rr(-w/2,-h-9,w,h,0);og.fill();og.strokeStyle=o.on?'rgba(240,240,236,.5)':'rgba(240,240,236,.18)';og.lineWidth=1;og.stroke();
  og.beginPath();og.moveTo(0,-9);og.lineTo(0,0);og.stroke();og.fillStyle=o.on?'#ff5a48':'rgba(240,240,236,.6)';og.beginPath();og.arc(0,0,2.6,0,7);og.fill();
  og.textAlign='left';og.textBaseline='alphabetic';og.fillStyle=o.on?'#fff':'#bdbdb6';og.fillText(o.name,-w/2+11,-h+8);
  og.font='11px '+MONO;og.fillStyle=o.on?'#d6d6cf':'#98988f';og.fillText(o.text,-w/2+11,-h+25);
  if(o.p!==null){og.fillStyle='rgba(255,255,255,.18)';og.fillRect(-w/2+11,-h+33,w-22,3);og.fillStyle='#ff5a48';og.fillRect(-w/2+11,-h+35,(w-22)*clamp(o.p,0,1),3)}
  og.restore()}
function overlay(dt){
  og.setTransform(dpr,0,0,dpr,0,0);og.clearRect(0,0,W0,Hh);
  for(const p of people){if(p.state==='inside')continue;
    if(p.state==='love'){const s=project(p.x,height(p.x,p.z)+8,p.z);if(s.behind)continue;const k=clamp(130/s.d,.45,1.3);
      for(let i=0;i<3;i++){const t=(T*.9+i/3+p.phase*.01)%1;og.globalAlpha=1-t*.8;heart(s.x+Math.sin(t*6+i*2)*9*k,s.y-t*34*k,(5+3*(1-t))*k,'#ff4f6a')}og.globalAlpha=1}
    else if(!p.donated&&p.adm>4){const s=project(p.x,height(p.x,p.z)+7.4,p.z);if(s.behind||s.d>230)continue;const k=clamp(130/s.d,.55,1.2),sz=7*k;
      heart(s.x,s.y,sz,'rgba(10,10,12,.55)');og.save();og.beginPath();og.rect(s.x-sz*1.4,s.y+sz*.8-sz*1.7*p.adm/100,sz*2.8,sz*2);og.clip();heart(s.x,s.y,sz,'#ff4f6a');og.restore();heart(s.x,s.y,sz,null,'#fff')}}
  const list=places(),goal=objective();
  for(const o of list)if(o.name!==goal)label(o,false);
  const g=list.find(o=>o.name===goal);if(g)label(g,true);
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;if(f.t>2.2){floats.splice(i,1);continue}const s=project(f.x,f.y+f.t*3,f.z);if(s.behind)continue;
    og.globalAlpha=clamp(2.2-f.t,0,1);og.font=(f.big?'500 17px ':'13px ')+MONO;og.textAlign='center';og.lineWidth=4;og.strokeStyle='rgba(0,0,0,.65)';og.strokeText(f.text,s.x,s.y);og.fillStyle=f.color;og.fillText(f.text,s.x,s.y);og.globalAlpha=1}
  if(S.last&&S.last.t>0){S.last.t-=dt;og.globalAlpha=clamp(S.last.t*2,0,1);og.textAlign='center';og.lineWidth=5;og.strokeStyle='rgba(0,0,0,.6)';
    og.font='500 26px '+MONO;og.strokeText(S.last.text,W0/2,Math.max(Hh*.3,214));og.fillStyle='#fff';og.fillText(S.last.text,W0/2,Math.max(Hh*.3,214));
    og.font='13px '+MONO;og.strokeText(S.last.sub,W0/2,Math.max(Hh*.3,214)+24);og.fillStyle='#ffd9d4';og.fillText(S.last.sub,W0/2,Math.max(Hh*.3,214)+24);og.globalAlpha=1}}
/* minimap: the land is painted once */
const map=$q('.g-map'),mg=map.getContext('2d'),MR=360,back=document.createElement('canvas');back.width=back.height=map.width;
const gc={},gcC=new THREE.Color();
{const g=back.getContext('2d'),n=map.width/3;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i/n*2-1)*MR,z=(j/n*2-1)*MR,y=height(x,z);
    const l=y<WATER?.012:roadAt(x,z).d<3?.42:(groundAt(x,z,gc),(.2126*gc.r+.7152*gc.g+.0722*gc.b)*.36),c='#'+gcC.setRGB(l,l,l).getHexString();g.fillStyle=c;g.fillRect(i*3,j*3,4,4)}
  g.fillStyle='#8c8c8c';for(const b of blocks){const k=map.width/2/MR;g.fillRect(map.width/2+b[0]*k,map.height/2+b[2]*k,(b[1]-b[0])*k,(b[3]-b[2])*k)}}
function minimap(){
  const s=map.width,k=s/2/MR,pt=(x,z)=>[s/2+x*k,s/2+z*k];mg.drawImage(back,0,0);
  const dot=(x,z,r,c)=>{const[a,b]=pt(x,z);mg.fillStyle=c;mg.beginPath();mg.arc(a,b,r,0,7);mg.fill()};
  thermals.forEach(t=>dot(t.x,t.z,6,'rgba(255,248,220,.45)'));
  for(const p of people)if(p.state!=='inside'&&!p.donated)dot(p.x,p.z,p.state==='love'?4:2.3,p.state==='love'?'#ff4f6a':'#fff');
  dot(truck.position.x,truck.position.z,4.5,'#111');dot(STATION.x,STATION.z,8,'#ff5446');dot(CLINIC.x,CLINIC.z,5,'#fff');dot(LAB.x,LAB.z,5,'#fff');
  const[a,b]=pt(B.x,B.z);mg.save();mg.translate(a,b);mg.rotate(Math.PI-B.h);mg.fillStyle='#111';mg.strokeStyle='#fff';mg.lineWidth=3;mg.beginPath();mg.moveTo(0,-11);mg.lineTo(8,9);mg.lineTo(0,5);mg.lineTo(-8,9);mg.closePath();mg.stroke();mg.fill();mg.restore()}

/* ------------------------------------------------ HUD ------------------------------------------------ */
const hud={meals:[...screen.querySelectorAll('.g-meals i')],bar:$q('.g-energy i'),fed:$q('.g-fed'),hint:$q('.g-hint'),steps:[...screen.querySelectorAll('.g-steps li')],n:[...screen.querySelectorAll('.g-steps b')]};
function objective(){
  if(S.meat.length&&S.energy<96)return'Feeding station';
  if(S.truck.state==='out'||S.truck.state==='unload')return'Cold truck';
  if(S.energy<30&&S.meat.length)return'Feeding station';
  if(S.clinic.length)return'Clinic';
  if(S.tanks.some(t=>t!==null))return'Culture lab';
  return S.meat.length?'Feeding station':''}
function hints(){
  if(real()){if(B.tired)return'You are gliding down.';if(S.energy<22)return'You are very hungry.';if(S.felt)return`${S.felt} ${S.felt>1?'people':'person'} booked. The truck will come in 2034.`;if(people.some(p=>p.state==='love'))return'Someone answered. Watch them walk to the clinic.';return'Fly low over people and press Z, X or C to talk to them.'}
  if(B.tired)return'Resting on the ground. Wait a moment.';
  if(S.energy<30&&S.meat.length)return'You are hungry. Land inside the red ring and eat.';
  if(S.energy<30)return'Hungry. Ride the pale rising air to save strength.';
  if(S.meat.length&&S.energy<96)return'Food is down. Dive into the red ring to land and eat.';
  if(S.truck.state==='out')return'The truck is on its way. Follow it, or keep talking.';
  if(people.some(p=>p.state==='love'))return'Someone answered. Watch them walk to the clinic.';
  if(S.clinic.length||S.tanks.some(t=>t!==null))return'Their cells are growing. Ask more people meanwhile.';
  return'Fly low over people and press Z, X or C to talk to them.'}
let hudT=0;
function hudUpdate(){
  hud.bar.style.width=S.energy+'%';hud.bar.parentElement.classList.toggle('low',S.energy<30);
  hud.fed.textContent=Math.min(S.delivered,GOAL)+' / '+GOAL;hud.meals.forEach((m,i)=>m.classList.toggle('on',i<S.delivered));
  hud.hint.textContent=hints();
  const counts=[people.filter(p=>p.adm>18&&!p.donated&&p.state!=='love'&&p.state!=='inside').length,people.filter(p=>p.state==='love').length+S.clinic.length,S.tanks.filter(t=>t!==null).length+S.waiting+(S.courier?S.courier.n:0),S.ready+S.truck.load,S.meat.length];
  hud.steps.forEach((li,i)=>{li.classList.toggle('on',counts[i]>0);hud.n[i].textContent=counts[i]||''})}

/* ------------------------------------------------ camera and frame ------------------------------------------------ */
const pA=VU.pose(),pB=VU.pose(),pC=VU.pose(),mA=new THREE.Matrix4(),tip=V3(),hv=V3();let camT=0,fovK=0,shT=0,camH=0;
function animateBird(dt){
  const up=on&&keys.u?1:0,want=B.land?.9:B.off>0?1:keys.f?1:B.trick?.55:up?.62:0;B.flapA=ease(B.flapA,want,want>B.flapA?7:3,dt);B.ph+=dt*lerp(5.5,B.off>0||B.land?11.5:9.2,B.flapA);
  const fast=clamp((B.v-32)/14,0,1)*(keys.d||B.v>40?1:0);B.dive=ease(B.dive,B.trick&&B.trick.k==='roll'?.8:fast,5,dt);
  VU.flying({bank:B.bank,turn:B.turn,dive:B.dive,flap:B.flapA,phase:B.ph,t:T,look:on?-.10:0},pA);
  if(B.land){const k=smooth(.05,.45,B.land.t),d=smooth(.80,1,B.land.t);VU.mixPose(pA,VU.FLARE,k*.95,pB);VU.beat(pB,B.ph,.55*k*(1-d));VU.mixPose(pB,VU.STAND,d,pA);pA.tuck=1-smooth(.1,.5,B.land.t)}
  else if(B.landed){const M=B.dish,eats=M&&eatT>0;if(eats)VU.feasting(eatT,0,{y:(M.position.y+.62-B.y)/BS,z:Math.hypot(M.position.x-B.x,M.position.z-B.z)/BS-.085},mealSt,pB);else{VU.resting(T,2,pB);mealSt.pull=mealSt.have=0;if(M){pB.lift+=Math.abs(Math.sin(B.hop||0))*.4;pB.fold-=.25}}B.eatK=ease(B.eatK??1,1,3,dt);if(B.sat<.5){VU.mixPose(VU.STAND,pB,smooth(0,.5,B.sat),pA)}else VU.mixPose(pB,pB,0,pA)}
  else if(B.off>.5){VU.mixPose(pA,VU.FLARE,smooth(.5,1.1,B.off)*.6,pB);VU.mixPose(pB,pB,0,pA)}
  if(B.hurt>.01&&!B.landed&&!B.land){VU.mixPose(pA,VU.FLARE,B.hurt*.75,pB);VU.beat(pB,T*26,B.hurt*.35);VU.mixPose(pB,pB,0,pA)}
  if(!B.landed)mealSt.pull=mealSt.have=0;
  bird.apply(pA,T,B.landed?.004:.012+clamp(B.v-26,0,24)*.0012);
  /* tip trails */
  rig.updateMatrixWorld(true);B.dish&&B.landed?serve(gibs[0],bird,mealSt,B.dish.position.x,B.dish.position.y+.5,B.dish.position.z):gibs[0].visible=false;const g=B.landed||B.land?0:clamp(Math.abs(B.bank)*.55+B.dive*.8+(B.trick?.9:0)-.25,0,1);
  trails.forEach((tr,s)=>{bird.bone(VU.B.fl[s]+7,tip,.60);if(tr.q.length&&Math.hypot(tr.q[0][0]-tip.x,tr.q[0][1]-tip.y,tr.q[0][2]-tip.z)>9)tr.q.length=0;tr.q.unshift([tip.x,tip.y,tip.z,g]);if(tr.q.length>tr.n)tr.q.pop();for(let i=0;i<tr.n;i++){const q=tr.q[Math.min(i,tr.q.length-1)],w=.035+i*.0035;tr.p[i*6]=q[0];tr.p[i*6+1]=q[1]-w;tr.p[i*6+2]=q[2];tr.p[i*6+3]=q[0];tr.p[i*6+4]=q[1]+w;tr.p[i*6+5]=q[2];tr.a[i*2]=tr.a[i*2+1]=q[3]*.5*(1-i/tr.n)*smooth(0,3,i)}tr.g.attributes.position.needsUpdate=tr.g.attributes.al.needsUpdate=true})}
function frame(dt){
  T+=dt;W.uT.value=T;tone(real()?ease(toned<0?0:toned,1-smooth(15,47,S.energy),1.6,dt):0);
  if(film){film.move(dt,T);folk(dt,T)}else if(ghost){B.x=SPOT.x+Math.sin(T*.11)*9;B.z=SPOT.z+Math.sin(T*.17)*3;B.h=SPOT.h+Math.sin(T*.13)*.06;B.y=height(SPOT.x,SPOT.z)+34+Math.sin(T*.3)*.8;B.bank=B.pitch=B.turn=0;folk(dt,T);economy(dt)}else if(on||!calm){fly(dt);economy(dt);folk(dt,T)}
  const fx=Math.sin(B.h),fz=Math.cos(B.h);
  rig.position.set(B.x,B.y,B.z);rig.rotation.set(0,B.h,0);
  const grounded=B.landed||B.land;bird.rotation.set(grounded?0:-B.pitch-B.hurt*.35,0,grounded?0:-B.bank+Math.sin(T*24)*B.hurt*.22,'ZXY');trick.position.set(0,0,0);trick.rotation.set(0,0,0);
  if(B.trick){const e=smooth(0,1,B.trick.t),a=e*6.283;
    if(B.trick.k==='roll')trick.rotation.z=a;
    else if(B.trick.k==='loop'){trick.rotation.x=-a;trick.position.set(0,(1-Math.cos(a))*1.8,Math.sin(a)*1.8)}
    else{trick.rotation.z=a*2;trick.position.set(Math.sin(a*2)*.85,(1-Math.cos(a*2))*.6+Math.sin(e*3.14)*.7,0)}}
  animateBird(dt);
  /* the others */
  const near=(x,z,r)=>(x-cam.position.x)**2+(z-cam.position.z)**2<r*r;
  flock.forEach((f,i)=>{const vis=near(f.v.position.x,f.v.position.z,420);f.v.visible=vis;if(!vis)return;f.v.setLod(quality.pocket>1?2:near(f.v.position.x,f.v.position.z,60)?(quality.tier>2?0:1):near(f.v.position.x,f.v.position.z,170)?1:2);if(!near(f.v.position.x,f.v.position.z,170)&&(frameN+i)%3)return;if(f.plate)f.plate.visible=S.meat.length>0;if(S.meat.length&&!f.up){VU.feasting(T,f.a,{y:(f.plate.position.y+.42-f.v.position.y)/f.v.scale.x,z:.35},flSt,pC);f.v.apply(pC,T,.004);serve(gibs[1+i],f.v,flSt,f.plate.position.x,f.plate.position.y+.35,f.plate.position.z)}else{if(gibs[1+i])gibs[1+i].visible=false;VU.resting(T,f.a,pC);f.v.apply(pC,T,.004)}});
  thermals.forEach((th,k)=>{const vis=near(th.x,th.z,330);th.pts.visible=vis;if(vis){th.seed.forEach(([a,r,p],i)=>{const k=(p+T*.045)%1,an=a+T*.55+k*4;th.pos[i*3]=th.x+Math.cos(an)*r*th.r*.7;th.pos[i*3+1]=th.y+4+k*120;th.pos[i*3+2]=th.z+Math.sin(an)*r*th.r*.7});th.pts.geometry.attributes.position.needsUpdate=true}
    if(th.bird){const b=th.bird,an=T*.4+b.p,far=!near(th.x,th.z,200);b.v.position.set(th.x+Math.cos(an)*th.r,th.y+78+Math.sin(T*.13+b.p)*8,th.z+Math.sin(an)*th.r);b.v.rotation.set(0,-an,.38);b.v.setLod(far||quality.pocket?2:1);if(!far||(frameN+k)%3===0){VU.flying({bank:-.38,turn:-.4,dive:0,flap:smooth(.86,.9,(T*.06+b.p)%1)*.7,phase:T*8,t:T+b.p*9},b.pose);b.v.apply(b.pose,T,.01)}}});
  for(const t of traffic){t.d+=t.v*t.dir*dt;if(t.d>t.R.L){t.d=t.R.L;t.dir=-1}else if(t.d<0){t.d=0;t.dir=1}place(t.car,t.R,t.d,t.dir)}
  mill.rotation.z+=dt*.7;clouds.forEach(c=>{c.position.x+=dt*3;if(c.position.x>600)c.position.x=-600});
  if(near(PLAZA.x,PLAZA.z,220)){jet.s.forEach(([a,p,k],i)=>{const t=(p+T*.62*k)%1,r=t*3.2*k;jet.p[i*3]=PLAZA.x+Math.cos(a)*r;jet.p[i*3+1]=jet.y+t*7*k-t*t*10.5;jet.p[i*3+2]=PLAZA.z+Math.sin(a)*r});jet.g.attributes.position.needsUpdate=true}
  puffs.l.forEach((q,i)=>{if(!q)return;q.t+=dt;const k=q.t/q.l;if(k>=1){puffs.p[i*3+1]=-999;puffs.l[i]=null;return}const d=Math.exp(-q.t*2.4);q.x+=q.vx*dt*d;q.y+=q.vy*dt*d;q.z+=q.vz*dt*d;puffs.p[i*3]=q.x;puffs.p[i*3+1]=q.y;puffs.p[i*3+2]=q.z;puffs.s[i*2]=q.s*(1+k*1.8);puffs.s[i*2+1]=(1-k)*.34});puffs.g.attributes.position.needsUpdate=puffs.g.attributes.sz.needsUpdate=true;
  if(frameN%60===0){const d=new Date(),m=d.getMinutes()/60,h=(d.getHours()%12+m)/12;hands.forEach(([a,b])=>{a.rotation.z=-h*6.283;b.rotation.z=-m*6.283})}
  {const q=smooth(22,70,Math.hypot(cam.position.x-STATION.x,cam.position.z-STATION.z));ringM.opacity=(S.meat.length?.95:.55)*(.35+.65*q);beam.material.uniforms.k.value=(S.meat.length?.62+Math.sin(T*3)*.10:.26)*q;beam.visible=q>.01}
  drift(dt);if(film)film.act(dt,T);
  /* camera: behind and above, so the ground stays readable; it leans and widens with speed */
  camT=camSnap?B.h:camT+angle(B.h-camT)*(1-Math.exp(-(B.hit||B.hurt>.3?3.2:16)*dt));const sit=B.landed||(B.land&&B.land.t>.5),back=sit?14.5:21.5,up=sit?6.4:9.4,h=sit?B.h+.75+Math.sin(T*.12)*.5:camT-B.bank*.18;
  let cx=B.x-Math.sin(h)*back,cz=B.z-Math.cos(h)*back,cy=B.y+up-(sit?0:B.pitch*9);
  cy=Math.max(cy,height(cx,cz)+(sit?2.6:5),HIT.hard(cx,cz)+3.5,HIT.soft(cx,cz)+1.5);
  if(camSnap){cam.position.set(cx,cy,cz);camSnap=false}else cam.position.set(ease(cam.position.x,cx,6,dt),ease(cam.position.y,cy,4.5,dt),ease(cam.position.z,cz,6,dt));
  if(shake>.01&&!calm){cam.position.x+=(Math.random()-.5)*shake*2;cam.position.y+=(Math.random()-.5)*shake*2}shake*=Math.exp(-dt*5);
  const ahead=sit?0:17;camH=ease(camH,sit?1.1:-2.5,4,dt);cam.lookAt(B.x+Math.sin(camT)*ahead,B.y+camH,B.z+Math.cos(camT)*ahead);if(!calm){cam.rotateZ(sit?0:B.bank*.10)}
  fovK=ease(fovK,clamp((B.v-26)/22,-.2,1),3,dt);const fov=(sit?42:53)+fovK*(calm?0:9);if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}
  if(film)film.view(cam,dt,T);
  cam.updateMatrixWorld();sky.position.copy(cam.position);W.uSunV.value.copy(SUN).transformDirection(cam.matrixWorldInverse);
  for(const b of[bird,...flock.map(f=>f.v),...thermals.filter(t=>t.bird).map(t=>t.bird.v)])if(b.visible)b.sun(SUN,cam,SUNC);
  /* shadows follow the view in whole texels, so they do not shimmer */
  if(film)film.shade(sun,W,renderer);else if(Tq.sh){const st=Tq.sr*2/Tq.sh*4,sx=Math.round((B.x+fx*Tq.sr*.42)/st)*st,sz=Math.round((B.z+fz*Tq.sr*.42)/st)*st,gy=clamp(height(sx,sz),0,60);if(quality.tier>1||frameN%2===0){sun.target.position.set(sx,gy,sz);sun.position.set(sx+SUN.x*320,gy+SUN.y*320,sz+SUN.z*320);sun.target.updateMatrixWorld();sun.updateMatrixWorld();W.uSC.value.set(sx,sz);renderer.shadowMap.needsUpdate=true}}
  flora.update(cam,Tq.near,Tq.far,Tq.dens);
  GU.uGC.value.set(cam.position.x+fx*Tq.gr*.62,cam.position.z+fz*Tq.gr*.62);
  if(!calm||on||frameN<4)draw();
  if(film){frameN++;return}
  if(sfx){const n=Math.floor((B.ph+1.2)/6.2832);if(n!==flapN){flapN=n;if(on&&!B.landed&&B.flapA>.25)sfx.flap(clamp(B.flapA,0,1))}sfx.frame({real:real(),on,grey:clamp(toned,0,1),v:B.landed?0:B.v,won:S.won,tired:B.tired})}
  overlay(dt);
  if(noteT>0){noteT-=dt;if(noteT<=0)hush()}
  if((hudT-=dt)<=0){hudT=.12;hudUpdate();minimap()}
  frameN++;
  if(on&&!S.won){if(real()){if(B.tired&&(B.landed||B.y-height(B.x,B.z)<9)&&(S.fedT+=dt)>.9){S.won=true;end()}}else if(S.delivered>=GOAL&&(S.fedT+=dt)>3&&(S.ate&&!(B.landed&&eatT>.05&&S.meat.length)||S.fedT>40)){S.won=true;end()}}}
let frameN=0,flapN=0;
const PO={aoR:2.1,ao:.85,bloom:.22,threshold:1.25,rays:.42,sun:SUN,expo:.98,vig:.26,sat:1.04,con:.16,ca:0,lift:0x050505,gain:0xffffff,aoc:0x181818};
function draw(){post.render(scene,cam,pw,ph,PO,'game',[0,0,pw,ph])}
let pw=2,ph=2;
function apply(){Tq=pickT();if(lv()!==level)relevel();const s=Tq.sh>0;if(sun.castShadow!==s)sun.castShadow=s;if(s&&sun.shadow.mapSize.x!==Tq.sh){sun.shadow.mapSize.set(Tq.sh,Tq.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
  Object.assign(sun.shadow.camera,{left:-Tq.sr,right:Tq.sr,top:Tq.sr,bottom:-Tq.sr,near:40,far:620});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=Tq.sh>2000?.22:.38;W.uSR.value=s?Tq.sr:0;GU.uGR.value=Tq.gr;grass.geometry.instanceCount=Tq.grass;grass.visible=Tq.grass>0;bird.setLod(birdLod());blob.visible=!s&&!ghost;flora.pos.set(1e9,0,0);size();tell()}
/* a simple round shadow for machines that draw no real ones */
const blob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){gl_FragColor=vec4(0.,0.,.02,.42*smoothstep(1.,.2,length(u-.5)*2.));}'}));blob.rotation.x=-Math.PI/2;blob.scale.set(9,6,1);blob.onBeforeRender=()=>{};scene.add(blob);
const qb=document.querySelector('.g-q'),LEVEL=['low','medium','high','very high'];
function tell(){if(qb)qb.textContent='Graphics: '+(quality.mode==='auto'?'auto, '+(quality.pocket>1?'lowest':LEVEL[quality.tier]):quality.mode)}
if(qb)qb.addEventListener('click',()=>{quality.set({auto:'high',high:'low',low:'auto'}[quality.mode]);view.focus({preventScroll:true})});

/* ------------------------------------------------ control ------------------------------------------------ */
const endBox=$q('.g-end'),startBox=$q('.g-start');
function end(){leave();hush();S.last=null;floats.length=0;if(real()){startBox.hidden=true;onEnd&&onEnd(S.donors);return}
  endBox.querySelector('p').textContent=`You never said a word, and ${S.donors} people gave themselves to you. One of them could be you.`;endBox.hidden=false}
function reset(){
  Object.assign(S,{ate:0,felt:0,fedT:0,energy:HUNGER,delivered:0,eaten:0,clinic:[],clinicT:0,samples:0,courier:null,waiting:0,tanks:[null,null,null],ready:0,truck:{state:'idle',t:0,load:0,d:0},studio:null,studioT:0,donors:0,won:false,flockT:14,tricks:[],last:null});
  while(takeMeat());people.forEach(p=>Object.assign(p,{state:'wander',adm:0,donated:false,booked:false,path:[],x:p.hx+(p.x%9)-4,z:p.hz+(p.z%9)-4,tx:p.hx,tz:p.hz}));
  Object.assign(B,{kx:0,ky:0,kz:0,hurt:0,hit:null,x:-118,z:128,h:3.14,v:26,bank:0,pitch:0,turn:0,land:null,off:0,dive:0,landed:false,tired:false,trick:null,turnSum:0});B.y=height(B.x,B.z)+42;camSnap=true;endBox.hidden=true;hush()}
function take(){if(on||!endBox.hidden||!canFly())return;on=true;screen.classList.add('flying');startBox.hidden=true;view.focus({preventScroll:true})}
function leave(){if(!on)return;on=false;startBox.hidden=!canFly()||S.won;screen.classList.remove('flying');for(const k in keys)keys[k]=0;lit()}
$q('.g-go').addEventListener('click',e=>{e.stopPropagation();take()});
view.addEventListener('click',take);
endBox.querySelector('.g-book').addEventListener('click',()=>{onBook&&onBook()});
endBox.querySelector('.g-again').addEventListener('click',()=>{reset();take()});
document.addEventListener('pointerdown',e=>{if(on&&!screen.contains(e.target))leave()});
addEventListener('blur',leave);
const MAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',Space:'f'},ACT={KeyZ:'roll',KeyX:'loop',KeyC:'spin'};
function lit(){screen.querySelectorAll('.g-keys kbd[data-k]').forEach(k=>k.classList.toggle('on',!!keys[k.dataset.k]))}
addEventListener('keydown',e=>{
  if(!isActive())return;
  if(!on){if(e.code==='Enter'&&(document.activeElement===view||document.activeElement===document.body)){e.preventDefault();take()}return}
  if(e.code==='Escape'){e.preventDefault();leave();return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(ACT[e.code]){e.preventDefault();if(!e.repeat)doTrick(ACT[e.code]);return}
  const k=MAP[e.code];if(!k)return;e.preventDefault();keys[k]=1;lit()});
addEventListener('keyup',e=>{const k=MAP[e.code];if(k&&keys[k]){keys[k]=0;lit()}});

quality.on(apply);
guard(renderer,()=>[scene],()=>{post.sets.clear();renderer.shadowMap.needsUpdate=true;camSnap=true;level=lv();skyStep();size()});
new ResizeObserver(()=>size()).observe(view);apply();
folk(0,0);economy(0);
/* build every shader before the screen switches on, so the first seconds do not stutter */
flora.update(cam,Tq.near,Tq.far,Tq.dens,true);
try{await Promise.race([renderer.compileAsync(scene,cam),new Promise(r=>setTimeout(r,6000))])}catch(e){}
let last=performance.now();
if(!film)(function loop(now){requestAnimationFrame(loop);
  if(!canFly()&&quality.tier<3&&(half^=1))return;
  const dt=Math.min(.05,Math.max(0,(now-last)/1000||0));last=now;
  if(!isActive()){leave();if(post.sets.size)post.sweep(2500);return}
  if(document.hidden||renderer.getContext().isContextLost())return;
  if(!W0)size();
  blob.position.set(B.x,Math.max(height(B.x,B.z),WATER)+.35,B.z);frame(dt);gov.tick(now)})(last);
screen.classList.add('ready');
window.efGame={sim(sec){for(let t=0;t<sec;t+=.05){T+=.05;fly(.05);economy(.05);folk(.05,T)}camSnap=true},frame,bird,rig,crowd,sun,W,size,apply,VU,THREE,flock,world,scene,post,trails,SUNC,hemi,clouds,thermals,traffic,GU,PS,BS,S,B,keys,people,setMode(m){mode=m},doTrick,reward,routeToClinic,height,roofAt,roadAt,HIT,take,leave,reset,quality,places:{STATION,CLINIC,LAB,PLAZA,STUDIO},get on(){return on},renderer,scene,cam,PO,draw,flora};
return{ok:()=>frameN>2,leave,
  /** Start again from the beginning. m: 'ad' or 'real'. */
  play(m){mode=m;screen.dataset.mode=m;B.hits=0;reply=0;reset();on=false;take();S.warned=real();say(real()?'Same town. Real time.':'You are the vulture now. Fly low over people and press Z to say “look up”.',real()?5:7);note.classList.toggle('big',real())}};
}
