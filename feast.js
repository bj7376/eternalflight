/* Eternal Flight: a pack of meat that can be eaten. It gives where the beak pulls, keeps the holes the beak leaves, stretches
   a strand until it snaps, and hands over the piece. */
import * as THREE from 'three';
import * as VU from './vulture.js';
import {clamp,lerp,smooth} from './gfx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),NB=6;
const h=x=>{const s=Math.sin(x*127.1)*43758.5453;return s-Math.floor(s)};
const DEF=`uniform vec4 uBite[${NB}];uniform vec3 uAt,uPull;varying float vTorn;
 vec3 efEat(vec3 p,out float w){w=0.;for(int i=0;i<${NB};i++){if(uBite[i].w<=0.)continue;vec3 d=(p-uBite[i].xyz)*vec3(1.,.7,1.);float r=uBite[i].w,n=sin(p.x*61.+float(i)*2.)*sin(p.z*73.+float(i))*.22,k=smoothstep(1.15,.25,length(d)/r+n);p.y=mix(p.y,min(p.y,uBite[i].y-r*.62+abs(n)*.05),k);p.xz+=normalize(d.xz+vec2(1e-4))*k*r*.10;w=max(w,k);}
  vec3 q=p-uAt;float f=exp(-dot(q*vec3(1.,.6,1.),q)/.010);p+=uPull*f;w=max(w,f*step(.0001,dot(uPull,uPull))*.7);return p;}`;
let strandG=null;
/* a strand: one thick cord, thin in the middle, and a few loose fibres */
function strand(){if(strandG)return strandG;const P=[],N=[],I=[];let base=0;const cord=(ox,oz,r0,r1,wob,ph)=>{const n=22,m=9;for(let i=0;i<=n;i++){const t=i/n,w=lerp(1,.34,Math.sin(t*Math.PI))*lerp(r0,r1,t),cx=ox*Math.sin(t*Math.PI)+Math.sin(t*9+ph)*wob*Math.sin(t*Math.PI),cz=oz*Math.sin(t*Math.PI)+Math.cos(t*7+ph)*wob*Math.sin(t*Math.PI);for(let j=0;j<m;j++){const a=j/m*6.283,k=1+.22*Math.sin(a*3+t*14+ph);P.push(cx+Math.cos(a)*w*k,t,cz+Math.sin(a)*w*k);N.push(Math.cos(a),0,Math.sin(a))}}
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=base+i*m+j,b=base+i*m+(j+1)%m;I.push(a,a+m,b,b,a+m,b+m)}base+=(n+1)*m};
  cord(0,0,1,.55,.10,0);cord(.75,.2,.22,.16,.22,2);cord(-.6,.5,.18,.14,.25,4);cord(.1,-.8,.20,.12,.20,5.5);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return strandG=g}
export class Meal{
  /** geo: the pack; make(): a fresh meat material; size: scale of the pack */
  constructor(parent,geo,make,size){this.size=size;this.u={uBite:{value:Array.from({length:NB},()=>new THREE.Vector4())},uAt:{value:V()},uPull:{value:V()}};
    const m=make(),was=m.onBeforeCompile,key=m.customProgramCacheKey,u=this.u;m.onBeforeCompile=s=>{was&&was.call(m,s);Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('void main() {',DEF+'\nvoid main() {').replace('#include <beginnormal_vertex>',`float eW,eX;vec3 eP=efEat(position,eW),eA=normalize(abs(normal.y)<.9?cross(normal,vec3(0.,1.,0.)):vec3(1.,0.,0.)),eB=cross(normal,eA);vec3 objectNormal=normalize(cross(efEat(position+eA*.012,eX)-eP,efEat(position+eB*.012,eX)-eP));vTorn=eW;`).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=eP;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTorn;').replace('#include <lights_physical_fragment>','float eT=smoothstep(.12,.75,vTorn);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.34,.34)+vec3(.030,0.,0.),eT);roughnessFactor=mix(roughnessFactor,.20,eT);\n#include <lights_physical_fragment>')};
    m.customProgramCacheKey=()=>(key?key.call(m):'')+'meal';
    this.mesh=new THREE.Mesh(geo,m);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.scale.setScalar(size);this.mesh.userData.live=true;parent.add(this.mesh);
    const raw=new THREE.MeshStandardMaterial({color:0x861a1a,roughness:.34,envMapIntensity:.8});this.cord=new THREE.Mesh(strand(),raw);this.bit=new THREE.Mesh(strand(),raw);for(const q of[this.cord,this.bit]){q.castShadow=true;q.visible=false;q.userData.live=true;q.frustumCulled=false;parent.add(q)}
    this.parent=parent;this.a=V();this.b=V();this.q=V();this.inv=new THREE.Quaternion();this.st={}}
  /** Where mouthful n is taken, on top of the pack, in the parent's space. */
  spot(n,s,o){const a=h(n*3.1+s*7),b=h(n*5.7+s*11+2);return o.set((a-.5)*.46,.105,(b-.5)*.26).applyMatrix4(this.mesh.updateMatrix()||this.mesh.matrix)}
  /** eaten: how many mouthfuls are gone. tip: the beak, in the parent's space (or null). */
  show(n0,s,st,tip){const B=this.u.uBite.value,done=n0+(st&&st.torn>0?1:0),first=Math.max(0,done-NB);
    for(let i=0;i<NB;i++){const k=first+i,v=B[i];if(k>=done||done<=0){v.w=0;continue}const a=h(k*3.1+s*7),b=h(k*5.7+s*11+2);v.set((a-.5)*.46,.115,(b-.5)*.26,.185+.06*h(k*9.3+s))}
    const P=this.u.uPull.value;P.set(0,0,0);this.cord.visible=this.bit.visible=false;if(!st||!tip)return;
    const a=h(n0*3.1+s*7),b=h(n0*5.7+s*11+2);this.u.uAt.value.set((a-.5)*.46,.105,(b-.5)*.26);
    if(st.grip&&st.pull>0){this.spot(n0,s,this.a);this.b.copy(tip).sub(this.a);/* the pack gives a little, the strand does the rest */
      const give=Math.min(.5,.42*st.pull+.12);this.inv.copy(this.mesh.quaternion).invert();this.q.copy(this.b).multiplyScalar(give).applyQuaternion(this.inv);P.set(this.q.x/this.mesh.scale.x,this.q.y/this.mesh.scale.y,this.q.z/this.mesh.scale.z);
      this.a.addScaledVector(this.b,give*.72);this.lay(this.cord,this.a,tip,.060*this.size*lerp(1,.50,st.pull))}
    if(st.have>0){const l=(.150+.03*Math.sin(st.c*9))*this.size*2*st.have;this.b.set(Math.sin(st.c*11)*.18,-1,Math.cos(st.c*8)*.12).normalize().multiplyScalar(l).add(tip);this.lay(this.bit,this.b,tip,.066*this.size*(.5+.5*st.have))}}
  lay(m,a,b,r){m.visible=true;m.position.copy(a);this.q.copy(b).sub(a);const l=Math.max(.002,this.q.length());m.quaternion.setFromUnitVectors(UP,this.q.multiplyScalar(1/l));m.scale.set(r,l*1.03,r)}}
const w=V(),t0=V();
/** A standing bird eats from a pack. u: seconds since it settled down; the bird turns a little toward each mouthful. */
export function dine(v,meal,u,s,face,pose,wind=.005){const S=v.scale.x,n=VU.biteNo(u,s),c=(u+s*1.3)%3,aim=(k,o)=>{meal.spot(Math.max(0,k),s,o);return o};
  aim(n-1,w);const dx=w.x-v.position.x,dz=w.z-v.position.z,y0=w.y;aim(n,w);const k=smooth(0,.36,c),x=lerp(dx,w.x-v.position.x,k),z=lerp(dz,w.z-v.position.z,k),y=lerp(y0,w.y,k)-v.position.y-.030*meal.size;
  let d=Math.atan2(x,z)-face;d=Math.atan2(Math.sin(d),Math.cos(d));v.rotation.set(0,face+clamp(d,-.5,.5),0);VU.feasting(u,s,{y:y/S,z:Math.hypot(x,z)/S},meal.st,pose);return n}
/** After the pose is applied: hand the beak's position to the meat. */
export function served(v,meal,n,s){v.updateMatrixWorld(true);v.tip(t0);meal.parent.worldToLocal(t0);meal.show(n,s,meal.st,t0)}
