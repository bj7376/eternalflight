/* Eternal Flight: the six feeding places, as small grey models. Each one keeps only what makes the place itself: the rock towers of Ikh Nart, the river cliff
   of Monfragüe, the tall grass under the Himalaya, the frozen paddies of Cheorwon, the terraces above the sea at Goseong, the flat reclaimed land at Seosan. */
import * as THREE from 'three';
import {clamp,lerp,smooth,quality} from './gfx.js';
import {bev,cyl,conifers,rock,sheet} from './model.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
const n2=(x,z)=>Math.sin(x*.9+z*.4)*Math.cos(z*.8-x*.3)*.6+Math.sin(x*2.1-z*1.3)*.25+Math.sin(x*4.7+z*3.9)*.10;
/** h: add, flat, tufts, dome from site3d.js. Returns one group per place, made when it is first asked for. */
export function places(scene,h){const{add,flat,tufts}=h,made=[];let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*r();
  const calm=(x,z)=>smooth(1.5,3.6,Math.hypot(x-.4,(z-.6)*1.2)),stone=(G,s,x,y,z,c=0x77736b,sy=1)=>{const o=add(rock(s,r()*90),flat(c,{k:'stone',roughness:.95}),x,y,z,G);o.rotation.set(rr(-.3,.3),r()*6,rr(-.3,.3));o.scale.y=sy;return o};
  const ground=(G,f,c=0x776f61)=>{const g=new THREE.PlaneGeometry(64,40,sheet(150,2),sheet(96,2));g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i)-12;p.setXYZ(i,x,f(x,z),z)}g.computeVertexNormals();const o=add(g,flat(c,{k:'soil',roughness:.98}),0,0,0,G);o.castShadow=false;return f};
  /* a far ridge. f gives its height along x */
  const ridge=(G,z,c,f,n=46,w=120)=>{const g=new THREE.PlaneGeometry(w,1,n,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)>0?f(x):-6)}const o=add(g,new THREE.MeshBasicMaterial({color:c,fog:false,side:THREE.DoubleSide}),0,0,z,G);o.castShadow=o.receiveShadow=false;return o};
  /* mountains with lit faces */
  const peaks=(G,z,top,snow,n=30)=>{const g=new THREE.PlaneGeometry(110,1,n,7),p=g.attributes.position,C=[];const H=Array.from({length:n+1},(_,i)=>top(-55+110*i/n));for(let i=0;i<p.count;i++){const col=i%(n+1),row=Math.floor(i/(n+1)),u=1-row/7,x=p.getX(i)+rr(-.8,.8),y=lerp(-3,H[col],Math.pow(u,.8))+(row&&row<7?rr(-.7,.7):0);p.setXYZ(i,x,y,(1-u)*6+rr(-.9,.9)*(row?1:.2))}
    const q=g.toNonIndexed(),pp=q.attributes.position;for(let i=0;i<pp.count;i+=3){const y=(pp.getY(i)+pp.getY(i+1)+pp.getY(i+2))/3,k=snow&&y>snow+rr(-.7,.7)?.55:.045;for(let j=0;j<3;j++)C.push(k,k,k)}q.setAttribute('color',new THREE.Float32BufferAttribute(C,3));q.computeVertexNormals();const o=add(q,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,fog:false,envMapIntensity:.4}),0,0,z,G);o.castShadow=o.receiveShadow=false;return o};
  const oak=(G,x,y,z,s)=>{add(cyl(.05*s,.09*s,.9*s),flat(0x4a4238),x,y+.45*s,z,G);for(let i=0;i<4;i++){const a=i/4*TAU+r()*2;stone(G,rr(.38,.55)*s,x+Math.cos(a)*.34*s,y+(1.05+r()*.3)*s,z+Math.sin(a)*.3*s,0x3c4238,.95)}};
  const sal=(G,x,y,z,s)=>{add(cyl(.05*s,.08*s,2.6*s),flat(0x4a4238),x,y+1.3*s,z,G);for(let i=0;i<5;i++){const a=r()*TAU;stone(G,rr(.36,.6)*s,x+Math.cos(a)*.35*s,y+(2.1+i*.28)*s,z+Math.sin(a)*.35*s,0x30382e,.8)}};
  const water=(G,x,y,z,w,d,c=0xaeb6ba)=>{const g=new THREE.PlaneGeometry(w,d,1,1);g.rotateX(-Math.PI/2);const o=add(g,flat(c,{roughness:.4}),x,y,z,G);o.castShadow=false;return o};
  const q=n=>Math.round(n*quality.by(.45,.35,.25,quality.tier>1?1:.7));
  const MAKE=[
    /* Ikh Nart, Mongolia: dry steppe and towers of worn granite */
    G=>{const f=ground(G,(x,z)=>n2(x*.5,z*.5)*.5*calm(x,z)+smooth(-6,-20,z)*1.2,0x857c6b);tufts(G,q(900),()=>{const x=rr(-13,13),z=lerp(4.5,-16,Math.pow(r(),.8));return calm(x,z)<.2||r()<.45?null:[x,z,f(x,z)]},0x5a523f,0xb5a57e,.17,{per:5});
      for(const[x,z,s,n]of[[-4.6,-4.4,1.0,7],[-7.6,-8.5,1.7,8],[5.4,-7.2,1.5,8],[8.6,-3.6,.8,5],[1.2,-12,1.9,7],[-13,-13,2.3,6],[13,-13,2.4,7]]){let y=f(x,z);for(let i=0;i<n;i++){const k=s*lerp(.72,.34,i/n)*rr(.85,1.15);stone(G,k,x+rr(-.45,.45)*s*(i<3?1.5:.6),y+k*.35,z+rr(-.4,.4)*s,0x8a8378,rr(.7,1));if(i>1)y+=k*.80}}for(let i=0;i<16;i++){const x=rr(-10,10),z=rr(-9,3.6),s=rr(.06,.22);if(calm(x,z)>.3)stone(G,s,x,f(x,z)+s*.2,z)}
      ridge(G,-26,0x15181c,x=>1.3+Math.sin(x*.09)*.9+Math.sin(x*.21+1)*.4);ridge(G,-32,0x1d2126,x=>2.6+Math.sin(x*.06+2)*1.1+Math.sin(x*.17)*.4)},
    /* Monfragüe, Spain: a cliff over the river, and holm oaks */
    G=>{const f=ground(G,(x,z)=>n2(x*.6,z*.6)*.32*calm(x,z)-smooth(-6.5,-9,z)*2.4,0x7d7362);water(G,0,-1.35,-15,64,16);tufts(G,q(1200),()=>{const x=rr(-12,12),z=lerp(4.6,-7,r());return calm(x,z)<.15||r()<.3?null:[x,z,f(x,z)]},0x57503c,0xb0a06f,.22,{per:6});
      for(const[x,z,s,sy]of[[5.2,-15.5,3.4,1.75],[8.2,-17,3.0,2.7],[11.8,-16.5,4.2,1.9],[2.6,-17.5,2.4,1.5],[-6.5,-19,4.4,1.0],[-12.5,-18,5,1.2]])stone(G,s,x,-1.2+s*.2,z,0x837a6e,sy);for(const[x,z,s]of[[-5.6,-4.2,1.25],[-1.9,-5.2,1.35],[7.6,-3.4,1.05],[-9.2,-5.6,1.5],[1.0,-6.1,.95],[10.8,-5.4,1.4]])oak(G,x,f(x,z),z,s);
      ridge(G,-30,0x171a1d,x=>3.2+Math.sin(x*.11+.6)*1.6+Math.sin(x*.29)*.5)},
    /* Chitwan, Nepal: grass taller than a person, sal forest, and the Himalaya behind */
    G=>{const f=ground(G,(x,z)=>n2(x*.5,z*.5)*.12*calm(x,z),0x6f6a54);tufts(G,q(2100),()=>{const x=rr(-13,13),z=lerp(3.2,-10,Math.pow(r(),.85)),d=Math.hypot(x-.4,(z-.6)*1.15);return d<2.7||(z>1&&Math.abs(x)<4.5)?null:[x,z,f(x,z)]},0x4d4a33,0xb8ad78,.95,{per:4});tufts(G,q(500),()=>{const x=rr(-6,6),z=rr(-1.5,4.4);return calm(x,z)<.12?null:[x,z,f(x,z)]},0x4d4a33,0xb8ad78,.2,{per:5});
      for(let i=0;i<26;i++)sal(G,-19+i*1.5+rr(-.6,.6),-.2,-15.5-r()*4,rr(.62,.95));peaks(G,-34,x=>4.3+Math.abs(Math.sin(x*.13+.5))*3.6+Math.abs(Math.sin(x*.41))*1.3-Math.abs(x)*.03,3.9,34);ridge(G,-24,0x14171a,x=>1.5+Math.sin(x*.13)*.6+Math.sin(x*.4)*.2)},
    /* Cheorwon, Korea: a frozen plain of paddies, stubble in rows, wires overhead, the border hills */
    G=>{const f=ground(G,(x,z)=>n2(x,z)*.03,0x8d887e);const lev=flat(0x6b655a,{k:'soil',roughness:1});for(const z of[-2.4,-5.4,-8.8,-12.6,-16.8]){const o=add(bev(50,.10,.62,.045),lev,0,.02,z,G);o.castShadow=false}for(const x of[-11,-6.2,-1.6,3.9,8.8,14])add(bev(.52,.095,17,.045),lev,x,.02,-10.9,G).castShadow=false;
      {let i=0;const N=q(1900);tufts(G,N,()=>{const row=i%26,x=rr(-13,13);i++;const z=3.9-row*.62;return Math.abs(x-.4)<1.7&&Math.abs(z-.6)<1.1?null:[x,z,f(x,z)]},0x6a6149,0xc4b68d,.13,{per:5,spread:.35})}
      const pole=flat(0x4b4a47),P=[[-9.5,-4],[-3.6,-6.9],[3.0,-10.2],[10.4,-13.9]];P.forEach(([x,z])=>{add(cyl(.045,.06,3.6),pole,x,1.8,z,G);add(bev(.9,.06,.06,.01),pole,x,3.35,z,G)});for(let i=0;i<P.length-1;i++)for(const s of[-.36,.36]){const a=V(P[i][0]+s,3.4,P[i][1]),b=V(P[i+1][0]+s,3.4,P[i+1][1]),m=a.clone().lerp(b,.5);m.y-=.45;add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,m,b),10,.010,3),pole,0,0,0,G).castShadow=false}
      ridge(G,-24,0x121518,x=>1.5+Math.sin(x*.14)*.7+Math.sin(x*.33+1)*.35);ridge(G,-29,0x191d22,x=>3.0+Math.sin(x*.10+2)*1.2+Math.sin(x*.27)*.5);ridge(G,-34,0x22272d,x=>4.6+Math.sin(x*.07+1)*1.3+Math.sin(x*.2)*.5)},
    /* Goseong, Korea: rice terraces going down to the south sea and its islands */
    G=>{const step=v=>{const k=v*1.7,i=Math.floor(k);return(i+smooth(.72,1,k-i))/1.7},f=ground(G,(x,z)=>step(smooth(3.4,12,x)*2.6)*calm(x,z)+n2(x,z)*.03-smooth(-7.6,-9.4,z)*1.4,0x7f7768);water(G,0,-.62,-22,64,28,0xb4bcc1);tufts(G,q(1100),()=>{const x=rr(-12,12),z=lerp(4.4,-7.2,r());return calm(x,z)<.15||r()<.25?null:[x,z,f(x,z)]},0x5c543f,0xb8a97d,.15,{per:5,spread:.4});
      conifers(G,[[-7.4,-.1,-5.6,2.3],[-8.6,-.1,-6.4,2.8],[-6.4,-.1,-6.6,1.9],[6.4,.9,-6.2,2.0],[9.4,1.8,-5.2,2.6],[-10.6,-.1,-4.4,2.4]],0x2a322c,0x55604f,r);for(let i=0;i<9;i++){const x=rr(-10,10),s=rr(.2,.6);stone(G,s,x,-.55,-9.2-r(),0x6a665e)}
      for(const[x,z,s,sy]of[[-9,-22,2.8,.55],[-3.5,-27,3.4,.6],[3.6,-23,1.7,.6],[8.8,-27,4.0,.62],[14,-22,2.4,.5],[-16,-27,4.4,.6]])stone(G,s,x,-.7,z,0x3b403f,sy);ridge(G,-36,0x1c2126,x=>1.2+Math.sin(x*.12+1)*1.1+Math.sin(x*.31)*.4)},
    /* Seosan, Korea: land won from the sea. A straight canal, reeds, a sluice gate, and nothing else as far as you can see */
    G=>{const cx=(x,z)=>x-(-3.1+z*.06),f=ground(G,(x,z)=>n2(x,z)*.025-smooth(1.25,.75,Math.abs(cx(x,z)))*.62,0x8a8478);{const g=new THREE.PlaneGeometry(2.1,34,1,1);g.rotateX(-Math.PI/2);const o=add(g,flat(0xb8c0c4,{roughness:.4}),-4.0,-.30,-12,G);o.rotation.y=.06;o.castShadow=false}
      tufts(G,q(1300),()=>{const z=lerp(3.8,-22,Math.pow(r(),.75)),s=r()<.5?-1:1,x=-3.1+z*.06+s*rr(1.15,1.9);return[x,z,f(x,z)]},0x5a5138,0xc9b98a,.85,{per:4,spread:.3});tufts(G,q(900),()=>{const x=rr(-13,13),z=lerp(4.4,-18,r());return Math.abs(cx(x,z))<2.2||calm(x,z)<.15?null:[x,z,f(x,z)]},0x6a6149,0xc4b68d,.12,{per:5});
      const con=flat(0xa9a59b,{roughness:.9});for(let k=0;k<4;k++)add(bev(.22,1.1,.5,.03),con,-5.0+k*.95,.45,-18,G);add(bev(3.5,.16,.8,.03),con,-3.6,1.05,-18,G);for(let k=0;k<3;k++)add(bev(.68,.55,.08,.02),flat(0x5a5a58),-4.52+k*.95,.42,-18,G);
      {const o=add(bev(70,.5,1.6,.2),flat(0x6d675b,{k:'soil',roughness:1}),0,.15,-21,G);o.castShadow=false}ridge(G,-36,0x191d21,x=>.75+Math.sin(x*.09)*.35+Math.sin(x*.23)*.15)}];
  return{get(i){if(!made[i]){const G=new THREE.Group();seed=101+i*977;MAKE[i](G);scene.add(G);made[i]=G;return[G,true]}return[made[i],false]},show(i){made.forEach((g,k)=>g&&(g.visible=k===i))}}}
