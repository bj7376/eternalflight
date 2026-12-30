/* Eternal Flight: the plain model world.
   Only what is alive looks real on this site: people, vultures and flesh. Everything around them is a grey model with visible facets,
   the way an architect's model leaves out what does not matter. These are the few-sided versions of the shapes in matter.js. */
import * as THREE from 'three';
import * as M from './matter.js';
const TAU=Math.PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const sides=n=>n>=64?20:n>=40?14:n>=24?10:n>=14?8:6;
export const bev=(w,h,d,b=.02)=>M.bev(w,h,d,b,1);
export const turn=(p,seg=48,crease=.6)=>M.turn(p,sides(seg),crease);
export const cyl=(rt,rb,h,_=0,__=1,open=false)=>{const R=Math.max(rt,rb),n=R>.5?20:R>.15?12:R>.05?10:R>.015?7:5,y=h/2,p=[[rb,-y],[rt,y]];return M.turn(open?p:[[0,-y],...p,[0,y]],n,.3)};
/** A stone with a dozen cuts. */
export const rock=(s,seed=1)=>{const g=new THREE.IcosahedronGeometry(s,1),p=g.attributes.position,h=(x,y,z)=>{const t=Math.sin(x*127.1+y*311.7+z*74.7+seed)*43758.5453;return t-Math.floor(t)},r=v=>Math.round(v*1e3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.74+.46*h(r(x/s),r(y/s),r(z/s));p.setXYZ(i,x*k,y*k*.68,z*k)}g.computeVertexNormals();return g};
/** Trees: a trunk and four skirts. */
export const conifers=(parent,list,c0,c1,r=Math.random)=>{const P=[],C=[],a=new THREE.Color(c0),b=new THREE.Color(c1),k=new THREE.Color(),tri=(A,B,D,q)=>{for(const o of[A,B,D]){P.push(...o);C.push(q.r,q.g,q.b)}};
  for(const[x,y,z,h]of list){const R=h*(.20+r()*.06),n=7,turn=r()*TAU,lean=(r()-.5)*.05*h;for(let i=0;i<4;i++){const u=i/4,y0=y+h*(.12+u*.80*.92),y1=y0+h*.36*(1-u*.35),w=R*Math.pow(1-u,.8)*(i?1:.94)+h*.02,top=[x+lean*(u+.3),Math.min(y1,y+h),z];
      for(let j=0;j<n;j++){const q=t=>{const e=.86+.28*(((Math.sin((t%n)*12.9+i*78.2+x*37.7)*43758.5)%1+1)%1),g=turn+i*.4+t/n*TAU;return[x+lean*u+Math.cos(g)*w*e,y0-h*.03*e,z+Math.sin(g)*w*e]};k.copy(a).lerp(b,.25+r()*.6);tri(q(j+1),q(j),top,k);tri(q(j),q(j+1),[x+lean*u,y0+h*.05,z],k)}}
    for(let j=0;j<4;j++){const g=t=>[x+Math.cos(t/4*TAU)*h*.022,y,z+Math.sin(t/4*TAU)*h*.022];tri(g(j+1),g(j),[x,y+h*.4,z],a)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,envMapIntensity:.6}));m.receiveShadow=true;parent.add(m);return m};
/** Grass: fewer, broader blades. */
export const grass=(parent,n,place,c0,c1,h=.2,o={})=>{const m=M.grass(parent,Math.round(n*.45),place,c0,c1,h*.95,{...o,per:5}),b=m.geometry.attributes.iB;for(let i=0;i<b.count;i++)b.setZ(i,b.getZ(i)*2.6);return m};
/** Fewer facets in a sheet of ground, cloth or hills. */
export const sheet=(n,k=6)=>Math.max(4,Math.round(n/k));
