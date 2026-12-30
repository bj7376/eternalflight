/* Eternal Flight: the end of booking. The signature straightens into the shaft of a feather, the vane opens, the feather flies up to the bird,
   and a spare or the oldest feather lets go of the place and falls past us. Everything here is drawn from what the server answered. */
import * as THREE from 'three';
import {oneBird,label,tell} from './onebird.js';
import {seatOf,place,NEW,OLD,handOf} from './plumage.js';
import {clamp,lerp,smooth,ease} from './gfx.js';
window.efHand=handOf;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4(),N=260,span=(t,a,b)=>clamp((t-a)/(b-a)),long=t=>{const d=t/864e5,h=t/36e5,m=t/6e4,f=(n,u)=>`${Math.max(1,Math.round(n))} ${u}${Math.round(n)>1?'s':''}`;return d>=1.5?f(d,'day'):h>=1.5?f(h,'hour'):f(m,'minute')};
let h=null,ink=null,state=null;
/** Builds the scene early, out of sight, so that nothing has to load at the moment itself. */
export function ready(box){if(h)return h;h=oneBird(box,{modal:true,hold:()=>!state,words:()=>{const w=document.querySelector('.gift-words');return w?w.offsetHeight+8:0}});h.busy=true;h.light=0;h.steps.push(step,()=>{if(!state&&h.p)h.p.s.U.uShow.value=0});
  const g=new THREE.BufferGeometry(),I=[];for(let i=0;i<N-1;i++)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*6),3));g.setAttribute('a',new THREE.BufferAttribute(new Float32Array(N*2),1));g.setIndex(I);
  ink=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;void main(){if(v<.004)discard;gl_FragColor=vec4(vec3(.95,.92,.86)*.85,v);}'}));ink.frustumCulled=false;ink.renderOrder=5;ink.visible=false;h.scene.add(ink);return h}
/* the signature as N even steps along the pen's path: x, y, and whether the pen was down */
function trace(pts){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])*(pts[i][3]===pts[i-1][3]?1:.12)+1e-5);
  const out=[];let k=1;for(let i=0;i<N;i++){const s=L[L.length-1]*i/(N-1);while(k<pts.length-1&&L[k]<s)k++;const a=pts[k-1],b=pts[k],u=clamp((s-L[k-1])/(L[k]-L[k-1]));out.push([lerp(a[0],b[0],u)-(x0+x1)/2,(y0+y1)/2-lerp(a[1],b[1],u),a[3]===b[3]?1:0])}
  return{p:out,w:Math.max(1,x1-x0),h:Math.max(1,y1-y0)}}
/** o: {pts, say(html,wait), done(feather)}. Call answer(res) when the server has replied, or fail(). */
export function begin(box,o){ready(box);if(state&&state.clean)state.clean();const F=window.efOne;
  state={o,t:0,line:trace(o.pts),res:null,mark:{},loose:null,old:null,before:F.data};h.busy=true;h.light=0;h.hold=-1;ink.visible=true;if(h.p)h.p.s.U.uShow.value=0;
  o.say('There is no clinic and no needle.');
  return{answer(r){state.res=r;state.at=Math.max(state.t,3.1)},stop(){state&&state.clean&&state.clean();state=null;h.busy=true;h.light=0;ink.visible=false}}}
const R0=V(),U0=V(),F0=V(),A=M(),B=M(),C=M(),pa=V(),pb=V(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),s1=V(1,1,1),tmp=V(),q=V(),ex=V(),ey=V(),ez=V(),pc=V(),one=V(1,1,1);
const m0=T=>smooth(0,2.6,T-10);
const once=(k,f)=>{if(!state.mark[k]){state.mark[k]=1;f()}};
function step(t,dt){const s=state;if(!s||!h.p)return;s.t+=dt;const cam=h.cam;cam.updateMatrixWorld();cam.matrixWorld.extractBasis(R0,U0,F0);F0.negate();
  const asp=cam.aspect,k=.4252,big=k*Math.max(1,asp);
  const T=s.res?s.t-s.at:-1,f=s.res&&s.res.feather,seat=f?seatOf(f.n):0;
  if(f)once('set',()=>{const P=h.p;P.wear(s.before?s.before.feathers:[],f.n-1,0,true);if(!s.res.gone)s.res.gone=P.at[seat];P.bars(NEW,f);P.st(NEW,1,1,1,0,0,null,1,1);s.loose=P.loose(seat,NEW);h.scene.add(s.loose);
    const g=s.res.gone;if(g){P.bars(OLD,g);P.st(OLD,1,1,g.spare?-2:0,1,.25,null,0,0);s.old=P.loose(seat,OLD);s.old.visible=false;h.scene.add(s.old)}
    s.clean=()=>{for(const m of[s.loose,s.old])if(m){h.scene.remove(m);m.geometry.dispose()}s.loose=s.old=null}});
  /* where the feather lies while it is being looked at */
  const len=f?h.p.size(seat):.55,dn=len/(.60*big),tall=asp<1,ang=tall?1.42:.10;ex.copy(R0).multiplyScalar(Math.cos(ang)).addScaledVector(U0,Math.sin(ang));ey.copy(F0).negate().addScaledVector(U0,.18).normalize();ey.addScaledVector(ex,-ey.dot(ex)).normalize();ez.crossVectors(ex,ey);
  pa.copy(cam.position).addScaledVector(F0,dn).addScaledVector(ex,-len*.5).addScaledVector(U0,dn*k*(.05+(asp<1?.03:.17)*smooth(6.2,8.4,T)));A.makeBasis(ex,ey,ez).setPosition(pa);
  /* the signature, then the shaft */
  const L=s.line,unit=Math.min(.52*k*asp/L.w,.30*k/L.h)*dn,mo=T<0?0:span(T,.4,2.7),show=smooth(0,.5,s.t)*(1-smooth(3.0,4.4,T)),pos=ink.geometry.attributes.position,al=ink.geometry.attributes.a;ink.visible=show>0;
  if(show>0){const P=[];for(let i=0;i<N;i++){const u=i/(N-1),m=ease(clamp(mo*1.55-u*.55)),l=L.p[i];tmp.copy(cam.position).addScaledVector(F0,dn).addScaledVector(R0,l[0]*unit).addScaledVector(U0,l[1]*unit+dn*k*.05);
      const bend=f?h.p.k.F[h.p.rec[seat]+10]||1e-4:1e-4;q.set(len*Math.sin(bend*u)/bend,-len*(1-Math.cos(bend*u))/bend,0).applyMatrix4(A);P.push([tmp.clone().lerp(q,m).addScaledVector(U0,Math.sin(m*Math.PI)*dn*.012*Math.sin(u*9)),m,l[2]])}
    for(let i=0;i<N;i++){const a=P[Math.max(0,i-1)][0],b=P[Math.min(N-1,i+1)][0],c=P[i];tmp.copy(b).sub(a);q.crossVectors(tmp,F0);if(q.lengthSq()<1e-14)q.copy(U0);q.normalize().multiplyScalar(dn*(tall?.0009:.0015)*lerp(1,1.25-i/N,c[1]));pos.setXYZ(i*2,c[0].x+q.x,c[0].y+q.y,c[0].z+q.z);pos.setXYZ(i*2+1,c[0].x-q.x,c[0].y-q.y,c[0].z-q.z);const v=show*Math.max(c[2],smooth(.35,.9,c[1]));al.setX(i*2,v);al.setX(i*2+1,v)}pos.needsUpdate=al.needsUpdate=true}
  if(!f)return;const P=h.p,o=s.o;
  if(T>0)once('a',()=>o.say('We kept one thing for the bird: how your hand moved.'));
  P.st(NEW,1,1,1,ease(span(T,2.3,4.7)),.30*(1-m0(T)));
  if(T>4.2)once('b',()=>o.say('It was quick where the bars are wide, and slow where they are close together.'));
  /* the bird comes out of the dark */
  const up=smooth(6.4,8.6,T);h.light=up;P.s.U.uShow.value=smooth(6.6,8.8,T);
  /* the oldest feather lets go */
  if(s.old){const d=T-8.2;if(d>0){once('fall',()=>{P.matrix(seat,C);s.from=C.clone();s.old.visible=true;const g=s.res.gone;P.st(OLD,1,1,g.spare?-2:0,1,.25,null,0,1);P.st(seat,1,0,g.spare?-1:0,1);o.say(g.spare?'A spare falls. It was only there until you came.':`<b translate="no">${label(g.n)}</b> falls. It was here for ${long(f.t-g.t)}.`)});
      s.from.decompose(pa,qa,tmp);const u=clamp(d/5.6),e=u*u*(1.6-.6*u),side=seat%2?-1:1;pb.copy(cam.position).addScaledVector(R0,side*dn*.30).addScaledVector(U0,-dn*.16).addScaledVector(F0,.25);pc.copy(pa).lerp(pb,e);const sw=Math.sin(d*2.3)*(1-Math.exp(-d*1.4));pc.addScaledVector(R0,sw*.13*(1-u));
      qb.setFromAxisAngle(tmp.set(1,0,0),sw*.75).premultiply(qa);qa.setFromAxisAngle(tmp.set(0,1,0),d*.28*side);qb.premultiply(qa);s.old.matrix.compose(pc,qb,s1);s.old.matrixWorldNeedsUpdate=true;P.st(OLD,null,null,null,null,null,null,null,1-smooth(.80,1,u));if(u>=1)s.old.visible=false}}
  /* ours goes up */
  const w0=10,w1=w0+2.8,m=ease(span(T,w0,w1));
  if(m<1){P.matrix(seat,B);A.decompose(pa,qa,tmp);B.decompose(pb,qb,tmp);const arc=Math.sin(m*Math.PI);pc.copy(pa).lerp(pb,m).addScaledVector(U0,arc*.10).addScaledVector(R0,arc*.12*(seat%2?1:-1));qa.slerp(qb,smooth(.05,.95,m));s.loose.matrix.compose(pc,qa,s1);s.loose.matrixWorldNeedsUpdate=true}
  else once('dock',()=>{s.loose.visible=false;P.st(NEW,null,null,null,null,null,null,null,0);P.put(f,f.n,f.n);P.st(seat,null,null,null,null,1);s.flash=1});
  if(s.flash>0){s.flash=Math.max(0,s.flash-dt*.7);P.st(seat,null,null,null,null,s.flash)}
  if(T>w1+.9)once('end',()=>{h.busy=false;h.dress();h.focus(f.n);s.clean();o.done(f,seat,place(seat))})}
window.efGift={ready,begin};
