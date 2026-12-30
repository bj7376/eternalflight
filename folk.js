/* The people of the site scenes, from photographs of real skin and cloth.
   Bodies and textures: Microsoft Rocketbox Avatar Library, (c) 2020 Microsoft, MIT licence (see LICENSES.txt). They were repacked, and moved to the site's skeleton:
   the sixteen bones of people.js drive them, plus two collar bones, thirty finger bones and nine for the face. */
import * as THREE from 'three';
import {Crowd,N} from './people.js';
import {bytes} from './vulture.js';
import {quality,alive} from './gfx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),NB=57,files=new Map(),small=()=>quality.touch||!quality.tier;
const img=(u,srgb)=>new THREE.TextureLoader().loadAsync(new URL(u,import.meta.url).href).then(t=>{t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.flipY=false;t.anisotropy=quality.by(2,2,1,4);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t});
/** Unpacks folk_<name>.bin and its pictures */
const person=n=>files.get(n)||files.set(n,(async()=>{const q=small()?'_s':'',b=await bytes(new URL(`folk_${n}.bin`,import.meta.url)),hl=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))),v=h.v;let o=4+hl;
  const take=(T,c,k=v)=>{const a=new T(b,o,k*c);o+=Math.ceil(a.byteLength/4)*4;return a},mix=(a,c,T=a.constructor)=>{const r=new T(v*c);for(let i=0;i<v;i++)for(let k=0;k<c;k++)r[i*c+k]=a[k*v+i];return r};
  const P=mix(take(Int16Array,3),3,Float32Array),No=take(Int8Array,2),U=mix(take(Uint16Array,2),2),B=mix(take(Uint8Array,4),4),W=mix(take(Uint8Array,4),4),K=mix(take(Uint8Array,2),2),I=take(Uint16Array,1,h.i),nor=new Float32Array(v*3);for(let i=0;i<P.length;i++)P[i]*=h.s;
  for(let i=0;i<v;i++){let x=No[i]/127,y=No[v+i]/127,z=1-Math.abs(x)-Math.abs(y);if(z<0){const q=x;x=(1-Math.abs(y))*(q>=0?1:-1);y=(1-Math.abs(q))*(y>=0?1:-1)}const l=Math.hypot(x,y,z)||1;nor[i*3]=x/l;nor[i*3+1]=y/l;nor[i*3+2]=z/l}
  const g=new THREE.BufferGeometry(),A=(m,a,c,z)=>g.setAttribute(m,new THREE.BufferAttribute(a,c,z));A('position',P,3);A('normal',nor,3);A('uv',U,2,true);A('aB',B,4);A('aW',W,4,true);A('aK',K,2);g.setIndex(new THREE.BufferAttribute(I,1));g.boundingSphere=new THREE.Sphere(V(),1e6);
  const[map,nmap,hair]=await Promise.all([img(`folk_${n}_c${q}.webp`,true),q?null:img(`folk_${n}_n.webp`,false),h.hair?img(`folk_${n}_h${q}.webp`,true):null]);return{h,g,map,nmap,hair}})()).get(n);
const HEAD=`attribute vec4 aB,aW;attribute vec2 aK;uniform highp sampler2D uBones;uniform int uRow;varying vec2 vUv2;varying vec2 vK;
mat4 hB(float b){int x=int(b+.5)*3;vec4 a=texelFetch(uBones,ivec2(x,uRow),0),c=texelFetch(uBones,ivec2(x+1,uRow),0),d=texelFetch(uBones,ivec2(x+2,uRow),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}`;
const MOVE=`mat4 hM=hB(aB.x)*aW.x+hB(aB.y)*aW.y+hB(aB.z)*aW.z+hB(aB.w)*aW.w;vK=aK*vec2(.1,1.);vUv2=uv;if(aK.x<25.)vUv2.x=uv.x*.5+(aK.x>15.?.5:0.);`;
/* skin scatters light: the edge of a shadow turns red, and thin parts glow a little. Cloth catches light at its edges */
const LIGHT=`{vec3 vd=normalize(vViewPosition);float ndv=clamp(dot(normal,vd),0.,1.);
  #if NUM_DIR_LIGHTS>0
  for(int i=0;i<NUM_DIR_LIGHTS;i++){float nl=dot(normal,directionalLights[i].direction),w=max(0.,(nl+.4)/1.4)-max(0.,nl);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[i].color*w*vec3(.30,.11,.065)*skinK;}
  #endif
  reflectedLight.indirectDiffuse+=vec3(.20,.06,.04)*diffuseColor.rgb*pow(1.-ndv,2.)*(irradiance+.1)*skinK;
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*pow(1.-ndv,3.)*.45*(irradiance+vec3(.02))*(1.-skinK)*step(vK.x,1.5);}`;
/** Same calls as Crowd (set, joints, hide, flush, bones). who: [{as:'nurse'}, ...] */
export class Cast extends Crowd{
  constructor(who,o={}){super(who,{env:o.env,bare:true});const n=who.length;this.grip=Array.from({length:n},()=>new THREE.Vector4());this.full=new Float32Array(NB*12*n);this.ft=new THREE.DataTexture(this.full,NB*3,n,THREE.RGBAFormat,THREE.FloatType);this.ft.needsUpdate=true;this.who=[];this.face=who.map(()=>({jaw:0,lid:0,ex:0,ey:0,brow:0,smile:0}));
    this.mesh=new THREE.Group();this.mats=who.map((d,i)=>this.stuff(i,d,o));
    this.ready=Promise.all(who.map((d,i)=>person(d.as).then(p=>{const{main,depth}=this.mats[i],U=main.userData.u;U.uMap.value=p.map;U.uNor.value=p.nmap;U.uHair.value=p.hair||p.map;main.defines.FULLSKIN=p.nmap?1:0;
      const m=new THREE.Mesh(p.g,main);m.customDepthMaterial=depth;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.who[i]=p.h;this.finish(i);this.ft.needsUpdate=true;this.mesh.add(m)}))).then(()=>o.then&&o.then(this)).catch(e=>console.error(e))}
  stuff(i,d,o){const u={uBones:{value:this.ft},uRow:{value:i},uMap:{value:null},uNor:{value:null},uHair:{value:null},uTone:{value:new THREE.Color().setScalar(d.tone??1)}};
    const main=alive(new THREE.MeshStandardMaterial({roughness:.8,envMapIntensity:o.env??1,side:THREE.DoubleSide}));main.defines={...main.defines,FULLSKIN:0};main.userData.u=u;main.alphaToCoverage=true;
    main.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <beginnormal_vertex>',MOVE+'vec3 objectNormal=normalize(mat3(hM)*normal);').replace('#include <begin_vertex>','vec3 transformed=(hM*vec4(position,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vUv2,vK;uniform sampler2D uMap,uNor,uHair;uniform vec3 uTone;
vec3 bent(vec3 n,vec2 k){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vUv2),s1=dFdy(vUv2);vec3 a=cross(q1,n),b=cross(n,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B)),c=d==0.?0.:inversesqrt(d);return normalize(T*(k.x*c)-B*(k.y*c)+n);}`)
        .replace('#include <color_fragment>',`float skinK=smoothstep(.6,.9,vK.y),hairK=vK.x>2.5?1.:step(1.5,vK.x)*(1.-skinK),gloveK=step(vK.x,.5),gloss=.12;vec4 tx;
if(vK.x>2.5){tx=texture2D(uHair,vUv2);float cov=clamp((tx.a-.38)/max(fwidth(tx.a),.0001)+.5,0.,1.);if(cov<.02)discard;tx.a=cov;}else{tx=texture2D(uMap,vUv2);tx.a=1.;}
tx.rgb=mix(tx.rgb,vec3(.055,.15,.34)*(.55+.45*dot(tx.rgb,vec3(1.))),gloveK);skinK*=1.-gloveK;diffuseColor.rgb*=tx.rgb*uTone;`)
        .replace('#include <roughnessmap_fragment>',`vec2 bump=vec2(0.);
#if FULLSKIN
if(vK.x<2.5){vec3 q=texture2D(uNor,vUv2).xyz;bump=q.xy*2.-1.;gloss=q.z;}
#endif
float roughnessFactor=mix(mix(.92,.60,clamp(gloss*3.,0.,1.)),mix(.62,.44,clamp(gloss*2.5,0.,1.)),skinK);roughnessFactor=mix(mix(roughnessFactor,.50,hairK),.42,gloveK);`)
        .replace('#include <normal_fragment_maps>','normal=bent(normal,bump*vec2(1.,-1.));').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+LIGHT).replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=tx.a;')};main.customProgramCacheKey=()=>'folk';
    const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
    depth.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <begin_vertex>',MOVE+'vec3 transformed=(hM*vec4(position,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vUv2,vK;uniform sampler2D uHair;').replace('#include <map_fragment>','if(vK.x>2.5&&texture2D(uHair,vUv2).a<.4)discard;')};depth.customProgramCacheKey=()=>'folkd';return{main,depth}}
  /** The full set of bones of one person: ours, then collar bones and fingers, each times the matrix that brings the body to our resting pose. */
  finish(i){const h=this.who[i];if(!h)return;const R=this.bones,F=this.full,at=i*NB*12;
    for(let b=0;b<16;b++)mul(R,(i*N+b)*12,h.pre[b],0,F,at+b*12);for(let s=0;s<2;s++)mul(R,(i*N+2)*12,h.pre[46+s],0,F,at+(46+s)*12);
    /* the face: everyone blinks, and the eyes are never quite still */
    const e=this.face[i],T=performance.now()/1000+i*1.73,bl=T%(3.3+i*.7),lid=Math.max(e.lid,bl<.17?1-Math.abs(bl/.085-1):0),dart=Math.floor(T*.9+i),ex=e.ex+(Math.sin(dart*12.9)*.5)*.05,ey=e.ey+Math.sin(dart*7.3)*.02,[J,R0,L0]=h.face,head=(i*N+3)*12;
    const put=(b,m)=>{mul(R,head,m,0,m34,0);mul(m34,0,h.pre[b],0,F,at+b*12)},shift=(x,y,z)=>{I34(t34);t34[3]=x;t34[7]=y;t34[11]=z;return t34};
    put(48,turnAt(J,XA,e.jaw*.20,t34));for(let s=0;s<2;s++){const E=s?L0:R0;put(49+s,turnAt(E,XA,lid*.80+Math.max(0,ey)*.6,t34));turnAt(E,YA,ex,t34);turnAt(E,XA,ey,u34);mul(t34,0,u34,0,c34,0);put(51+s,c34)}
    put(53,shift(0,e.brow*.0045,0));put(54,shift(0,e.brow*.0030,0));for(let s=0;s<2;s++){turnAt(J,XA,e.jaw*.07,c34);c34[3]+=(s?1:-1)*(e.smile*.0030-e.jaw*.0012);c34[7]+=e.smile*.0032;c34[11]-=e.smile*.0014;put(55+s,c34)}
    const g=this.grip[i];for(let s=0;s<2;s++){const hand=(i*N+(s?9:6))*12,gx=s?g.z:g.x,gy=s?g.w:g.y,ax=h.ax[s];
      for(let f=0;f<5;f++){const fi=f?(4-f)/3:1,cu=f?gx+gy*Math.sin(fi*4.2+.4):gx;I34(c34);
        for(let k=0;k<3;k++){const a=f?cu*[.62,.78,.42][k]+(k?.05:0)-(f===1?.10*cu:0):cu*[.10,.22,.30][k];turnAt(h.fj[s][f*3+k],f?ax:TH[s],f?a:a,t34);mul(c34,0,t34,0,u34,0);c34.set(u34);mul(R,hand,c34,0,m34,0);mul(m34,0,h.pre[16+s*15+f*3+k],0,F,at+(16+s*15+f*3+k)*12)}}}}
  hide(i){super.hide(i)}
  flush(){for(let i=0;i<this.n;i++)this.finish(i);this.ft.needsUpdate=true}}
/* 3 by 4 matrices, row by row */
const XA=[1,0,0],YA=[0,1,0],c34=new Float32Array(12),t34=new Float32Array(12),u34=new Float32Array(12),m34=new Float32Array(12),I34=m=>{m.fill(0);m[0]=m[5]=m[10]=1};
function mul(A,a,B,b,O,o){for(let r=0;r<3;r++){const x=A[a+r*4],y=A[a+r*4+1],z=A[a+r*4+2],w=A[a+r*4+3];for(let c=0;c<4;c++)O[o+r*4+c]=x*B[b+c]+y*B[b+4+c]+z*B[b+8+c]+(c===3?w:0)}}
const TH=[[.35,-.25,-.9],[.35,.25,.9]].map(a=>{const l=Math.hypot(...a);return a.map(x=>x/l)});
function turnAt(p,ax,a,O){const c=Math.cos(a),s=Math.sin(a),t=1-c,[x,y,z]=ax;O[0]=t*x*x+c;O[1]=t*x*y-s*z;O[2]=t*x*z+s*y;O[4]=t*x*y+s*z;O[5]=t*y*y+c;O[6]=t*y*z-s*x;O[8]=t*x*z-s*y;O[9]=t*y*z+s*x;O[10]=t*z*z+c;for(let r=0;r<3;r++)O[r*4+3]=p[r]-(O[r*4]*p[0]+O[r*4+1]*p[1]+O[r*4+2]*p[2]);return O}
