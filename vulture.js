/* Eternal Flight: the vulture.
   One cinereous vulture (Aegypius monachus) for the whole site. Every feather is placed on a 98-bone skeleton that
   follows the real layout: ten primaries, twenty secondaries and tertials, coverts, scapulars, twelve tail feathers.
   Units are metres. The bird faces +z, up is +y, and its left side is +x. */
import * as THREE from 'three';
import {quality} from './gfx.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),M=()=>new THREE.Matrix4();
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),ONE=V(1,1,1);
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};

/* ------------------------------------------------ skeleton ------------------------------------------------ */
export const NB=98,B={body:0,tail:1,neck:2,head:6,jaw:7,side:[8,16],hum:0,fore:1,hand:2,pat:3,thigh:4,shank:5,tarsus:6,toes:7,rect:24,fl:[36,67],alula:30};
export const NP=10,NS=20;
export const DIM={shoulder:[.095,.05,.135],hum:.25,fore:.34,hand:.20,neck0:[0,.055,.2],neck:[.052,.050,.048,.044],head:[0,.004,.012],
  hip:[.058,-.045,-.045],thigh:.115,shank:.165,tarsus:.105,tail:[0,.012,-.235]};
/* flight feathers, outermost secondary first: [place along the bone, angle when spread, angle when folded, length] */
const PR=[[.02,-1.36,-1.43,.435],[.1,-1.2,-1.45,.445],[.2,-1.02,-1.47,.465],[.3,-.82,-1.485,.495],[.42,-.62,-1.5,.535],[.55,-.43,-1.512,.58],[.68,-.26,-1.52,.615],[.8,-.12,-1.527,.625],[.91,.01,-1.532,.60],[1,.13,-1.537,.53]];
export const FL=[];
for(let i=0;i<NP;i++)FL.push({k:PR[i][0],a:PR[i][1],f:PR[i][2],len:PR[i][3],on:'hand',i});
for(let i=0;i<NS;i++){const u=i/(NS-1),tert=i>=14;
  FL.push({k:tert?1-(i-13)/7.2:1-(i+.35)/14,a:lerp(-1.47,-1.58,smooth(0,.35,u))+(tert?(i-13)*.02:0),f:lerp(-1.36,-1.66,Math.pow(u,.85)),len:tert?lerp(.435,.30,(i-13)/6):.425+.03*Math.sin(u*3.4),on:tert?'hum':'fore',i})}

export const BIND={pitch:0,fold:0,lift:0,mid:0,tip:0,sweep:0,twist:0,flexWrist:0,fan:1,tailFan:.5,tailPitch:0,tailTwist:0,neck:[.72,.85,.80,.62],neckYaw:0,headPitch:0,headYaw:0,headRoll:0,jaw:0,tuck:0,
  foot:[[.075,-.37,.01],[-.075,-.37,.01]],toe:[0,0],flex:0,breath:0,y:0,hock:.28,tar:1,thi:1,hip:0};

const _q=Q(),_q2=Q(),_q3=Q(),_p=V(),_p2=V(),_p3=V(),_m=M(),_s=V(),_a=V(),_b=V(),_c=V(),_mb=M();
const rot=(axis,a)=>_q3.setFromAxisAngle(axis,a);
const bodyQ=Q(),W0=Q(),W1=Q(),W2=Q(),qh=Q(),qf=Q(),qd=Q(),SH=V(),EL=V(),WR=V(),HT=V(),HIP=V(),FO=V(),AN=V(),KN=V(),nq=Q(),np=V(),dir=V(),pole=V();
const MIR=M().makeScale(-1,1,1);
function put(out,i,p,q,mir,s){_m.compose(p,q,s||ONE);if(mir){_m.premultiply(MIR).multiply(MIR)}_m.toArray(out,i*16)}
/* a rotation whose x axis runs along d and whose y axis leans toward n */
function aim(d,n,q){_a.copy(d).normalize();_c.crossVectors(_a,n).normalize();_b.crossVectors(_c,_a);return q.setFromRotationMatrix(_mb.makeBasis(_a,_b,_c))}

/** Bone matrices in the bird's own space, 16 numbers per bone. */
export function solve(P,out){
  bodyQ.setFromAxisAngle(X,-P.pitch);const by=P.y;
  const local=(a,v)=>v.set(a[0],a[1],a[2]).applyQuaternion(bodyQ).setY(v.y+by);
  _p.set(0,by,0);_s.set(1+P.breath*.02,1+P.breath*.03,1);put(out,B.body,_p,bodyQ,false,_s);
  /* tail */
  _q.copy(bodyQ).multiply(rot(X,-P.tailPitch)).multiply(rot(Z,P.tailTwist));local(DIM.tail,_p);put(out,B.tail,_p,_q);
  for(let i=0;i<12;i++){const k=(i-5.5)/5.5,a=k*lerp(.07,.62,P.tailFan);
    _q2.copy(_q).multiply(rot(Y,Math.PI/2-a)).multiply(rot(X,k*.16-.03*(i<6?-1:1)));_p2.set(k*.03,-.004*Math.abs(k)-(5.5-Math.abs(i-5.5))*-.0012,.02).applyQuaternion(_q).add(_p);put(out,B.rect+i,_p2,_q2)}
  /* neck and head: each segment has its own elevation, so the curve can be drawn directly */
  local(DIM.neck0,np);
  for(let i=0;i<4;i++){const y=P.neckYaw*(i+1)/4;nq.setFromAxisAngle(Y,y).multiply(rot(X,-P.neck[i]));put(out,B.neck+i,np,nq);np.add(_p.set(0,0,DIM.neck[i]).applyQuaternion(nq))}
  nq.setFromAxisAngle(Y,P.headYaw).multiply(rot(X,-P.headPitch)).multiply(rot(Z,P.headRoll));np.add(_p.set(...DIM.head).applyQuaternion(nq));put(out,B.head,np,nq);
  _p.set(0,-.013,.03).applyQuaternion(nq).add(np);nq.multiply(rot(X,P.jaw));put(out,B.jaw,_p,nq);
  /* wings and legs, worked out on the left and mirrored for the right */
  for(let sd=0;sd<2;sd++){const mir=sd===1,o=B.side[sd],fo=B.fl[sd],sg=mir?-1:1;
    const f=Array.isArray(P.fold)?P.fold[sd]:P.fold,e=1-f,ff=smooth(0,1,f),w=P.flexWrist*e,lift=(P.lift+(P.liftBias||0)*sg);
    const th=lerp(-.35,-1.40,ff)-w*.45,tf=lerp(.22,1.33,smooth(.05,1,f))+w*.75,td=lerp(-.05,-1.47,smooth(0,.95,f))-w*.7;
    _p.set(...DIM.shoulder);_p.x+=ff*.012;_p.y+=ff*.012;_p.z-=ff*.0;SH.copy(_p).applyQuaternion(bodyQ);SH.y+=by;
    W0.copy(bodyQ).multiply(rot(Z,lift*e*(1-ff*.6)-1.22*ff)).multiply(rot(Y,-P.sweep*e)).multiply(rot(X,-P.twist*e+ff*.10));
    qh.copy(W0).multiply(rot(Y,-th));put(out,o+B.hum,SH,qh,mir);
    EL.set(DIM.hum,0,0).applyQuaternion(qh).add(SH);
    W1.copy(W0).multiply(rot(Z,P.mid*e+ff*.06));qf.copy(W1).multiply(rot(Y,-tf));put(out,o+B.fore,EL,qf,mir);
    WR.set(DIM.fore,0,0).applyQuaternion(qf).add(EL);
    W2.copy(W1).multiply(rot(Z,P.tip*e-ff*.02));qd.copy(W2).multiply(rot(Y,-td));put(out,o+B.hand,WR,qd,mir);
    /* the skin in front of the elbow stretches between shoulder and wrist */
    dir.copy(WR).sub(SH);const dl=dir.length();_q2.copy(W0).slerp(W1,.5);_p2.set(0,1,0).applyQuaternion(_q2);aim(dir,_p2,_q2);_s.set(dl/PATLEN,1,1);put(out,o+B.pat,SH,_q2,mir,_s);
    /* flight feathers: directions run evenly from the hand to the body, which is what makes the wing close like a fan */
    for(let i=0;i<30;i++){const F=FL[i],pri=i<NP;
      if(pri){_p.set(F.k*DIM.hand,0,-.008*e);_p.applyQuaternion(qd).add(WR);_q.copy(W1).slerp(W2,clamp(.35+i*.1))}
      else if(F.on==='fore'){_p.set(F.k*DIM.fore,0,-.008*e).applyQuaternion(qf).add(EL);_q.copy(W1).slerp(W2,i===NP?.25:i===NP+1?.1:0)}
      else{_p.set(F.k*DIM.hum,0,-.008*e).applyQuaternion(qh).add(SH);_q.copy(W1).slerp(W0,clamp((i-NP-13)/4))}
      const sp=pri?lerp(-1.36+(F.a+1.36)*.62,F.a,P.fan)-w*(.25+.55*F.k):F.a-w*.06,a=lerp(sp,F.f,ff),j=i-NP;
      const stack=pri?-.012-.0011*i:-.006+.0012*j;
      _p.add(_p2.set(ff*(pri?-.004:0),lerp(pri?-.0008*i:.0004*j,stack,ff),0).applyQuaternion(_q));
      const roll=lerp(pri?-.10-.012*i:-.085,pri?-.06:lerp(-.02,.42,Math.pow(j/19,1.3)),ff),up=lerp(pri?.02+P.flex*.02*i:-.03,pri?.03:.02,ff);
      _q.multiply(rot(Y,-a)).multiply(rot(Z,up)).multiply(rot(X,roll));_s.set(pri?1-ff*.2:1,1,pri?1-ff*.15:1);put(out,fo+i,_p,_q,mir,_s);
      if(i===NP-1){_p.set(.03,.008,.012).applyQuaternion(qd).add(WR);_q.copy(W2).multiply(rot(Y,-lerp(-.18+(P.alula||0)*.5,-1.5,ff))).multiply(rot(Z,.05));put(out,fo+B.alula,_p,_q,mir)}}
    /* legs: standing legs reach for a foot position, flying legs lie back under the tail */
    HIP.set(DIM.hip[0]-.008*P.hip,DIM.hip[1]+.034*P.hip,DIM.hip[2]-.040*P.hip).applyQuaternion(bodyQ);/* the thigh stays inside the body feathers */HIP.y+=by;
    const tk=P.tuck,ft=P.foot[sd];FO.set(ft[0]*sg,ft[1],ft[2]);
    /* a bird stands on its toes: what looks like a backward knee is the ankle, well behind the foot. The real knee hides in the belly feathers */
    const TA=DIM.tarsus*P.tar,lean=P.hock+(P.shin||[0,0])[sd];AN.set(0,TA*Math.cos(lean),-TA*Math.sin(lean)).add(FO);
    if(tk>0){_p.set(.052,-.085,-.245).applyQuaternion(bodyQ);_p.y+=by;AN.lerp(_p,tk);_p.set(.045,-.075,-.345).applyQuaternion(bodyQ);_p.y+=by;FO.lerp(_p,tk);_p.copy(FO).sub(AN).setLength(TA);FO.copy(AN).add(_p)}
    dir.copy(AN).sub(HIP);let L=dir.length();const a=DIM.thigh*P.thi,b=DIM.shank,mx=(a+b)*.995;if(L>mx){_p.copy(AN);dir.multiplyScalar(mx/L);AN.copy(HIP).add(dir);L=mx;FO.add(AN).sub(_p)}if(L<b-a+.004)L=b-a+.004;
    const ca=(a*a+L*L-b*b)/(2*a*L),k=a*ca,hh=a*Math.sqrt(Math.max(0,1-ca*ca));
    pole.set(.12,0,1).applyQuaternion(bodyQ);dir.normalize();pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    KN.copy(HIP).addScaledVector(dir,k).addScaledVector(pole,hh);
    _p2.copy(KN).sub(HIP);aim(_p2,pole,_q);_s.set(P.thi,lerp(1,.80,P.hip),lerp(1,.80,P.hip));put(out,o+B.thigh,HIP,_q,mir,_s);
    _p2.copy(AN).sub(KN);aim(_p2,pole,_q);put(out,o+B.shank,KN,_q,mir);
    _p2.copy(FO).sub(AN);_p3.set(0,0,1).applyQuaternion(bodyQ);if(tk>.5)_p3.set(0,1,0);aim(_p2,_p3,_q);_s.set(P.tar,1,1);put(out,o+B.tarsus,AN,_q,mir,_s);
    _q2.setFromAxisAngle(Y,.12+(P.toeOut||0)).multiply(rot(X,P.toe[sd]));if(tk>0){_q3.copy(bodyQ).multiply(_q.setFromAxisAngle(X,1.9));_q2.slerp(_q3,tk)}put(out,o+B.toes,FO,_q2,mir)}
  return out}
let PATLEN=1;
{const p=V(DIM.hum,0,0).applyAxisAngle(Y,.35).add(V(DIM.fore,0,0).applyAxisAngle(Y,-.22));PATLEN=p.length()}
export const PAT=()=>PATLEN;

const BM=new Float32Array(NB*16);solve(BIND,BM);
export const bindMatrices=BM;
export const INV=Array.from({length:NB},(_,i)=>M().fromArray(BM,i*16).invert());

/* ------------------------------------------------ poses ------------------------------------------------ */
export const pose=(o={})=>{const p={...BIND,...o};p.neck=[...(o.neck||BIND.neck)];p.foot=(o.foot||BIND.foot).map(f=>[...f]);p.toe=[...(o.toe||BIND.toe)];p.shin=[...(o.shin||[0,0])];p.liftBias=o.liftBias||0;p.alula=o.alula||0;p.toeOut=o.toeOut||0;p.hock=o.hock??.70;p.tar=o.tar??1.34;p.thi=o.thi??.74;p.hip=o.hip??1;return p};
export function mixPose(a,b,k,out=pose()){
  for(const key in out){const u=a[key],v=b[key];if(typeof u==='number')out[key]=typeof v==='number'?lerp(u,v,k):lerp(u,v[0],k);
    else if(key==='foot')for(let i=0;i<2;i++)for(let j=0;j<3;j++)out.foot[i][j]=lerp(u[i][j],v[i][j],k);
    else if(Array.isArray(u))for(let i=0;i<u.length;i++)out[key][i]=lerp(u[i],v[i],k)}
  return out}
export const SOAR=pose({pitch:.03,lift:.10,mid:.03,tip:.10,sweep:.05,twist:.03,fan:1,tailFan:.42,neck:[1.15,.75,.05,-.35],headPitch:-.12,tuck:1,flex:.55});
export const STAND=pose({pitch:.60,fold:1,tailFan:.10,tailPitch:.20,neck:[1.05,1.42,1.12,.55],headPitch:-.10,tuck:0,foot:[[.078,-.355,.03],[-.074,-.355,.055]],y:0});
export const FEED=pose({pitch:.02,fold:.93,lift:.1,tailFan:.15,tailPitch:.12,neck:[-.25,-.62,-.95,-1.1],headPitch:-1.25,tuck:0,foot:[[.085,-.33,.03],[-.085,-.33,.08]],y:-.0});
export const MANTLE=pose({pitch:.12,fold:.32,lift:.40,mid:-.30,tip:-.16,sweep:.15,twist:.2,fan:.7,tailFan:.7,tailPitch:.05,neck:[.35,.05,-.45,-.8],headPitch:-.95,tuck:0,foot:[[.1,-.33,.03],[-.1,-.33,.08]]});
export const FLARE=pose({hock:.42,pitch:.82,lift:.42,mid:-.05,tip:-.10,sweep:.30,twist:.42,fan:1,tailFan:1,tailPitch:.45,neck:[.55,.35,.1,-.1],headPitch:-.35,tuck:0,foot:[[.09,-.36,.2],[-.09,-.36,.22]],toe:[-.35,-.35],flex:.9,alula:1});
/** One wing beat added to a pose. ph runs 0..2pi, amp is about 0..1. */
export function beat(p,ph,amp){const s=Math.sin(ph),c=Math.cos(ph),up=Math.max(0,c);
  p.lift+=amp*(s*.52+.05);p.mid+=amp*(Math.sin(ph-.55)*.24-.03);p.tip+=amp*(Math.sin(ph-1.05)*.34);p.flexWrist+=amp*up*.62;p.twist+=amp*(-c*.22);p.sweep+=amp*(-s*.10);p.flex+=amp*(-c*.95);p.fan*=1-amp*up*.25;p.y+=amp*(-s*.035);p.tailPitch+=amp*(-c*.05);return p}

export const DIVE=pose({...SOAR,fold:.40,flexWrist:.30,lift:.05,mid:-.05,tip:-.05,sweep:-.1,fan:.35,tailFan:.08,neck:[.75,.45,.05,-.15],headPitch:-.10,flex:.2});
const h1=x=>{const s=Math.sin(x*91.7)*4375.85;return s-Math.floor(s)},glance=(t,s,gap)=>{const i=Math.floor(t/gap),k=smooth(0,.16,(t/gap)%1);return lerp(h1(i-1+s*7)-.5,h1(i+s*7)-.5,k)};
/** Wings held open to the sun, as vultures do after a cold night. */
export const SUNNING=pose({...STAND,pitch:.80,fold:.05,lift:.02,mid:-.10,tip:-.12,sweep:.02,twist:.18,fan:1,tailFan:.55,tailPitch:.30,neck:[1.0,1.3,1.0,.5],headPitch:-.12});
/** Standing about: breathing, sudden looks, small shifts of weight. */
export function resting(t,s=0,out=pose()){mixPose(STAND,STAND,0,out);out.breath=Math.sin(t*1.5+s);const a=glance(t,s,1.7),b=glance(t,s+3,2.6),u=Math.sin(t*.4+s*2);out.headYaw=a*2.1;out.neckYaw=a*.75;out.headPitch+=b*.45;out.headRoll=glance(t,s+9,3.1)*.5;for(let i=0;i<4;i++)out.neck[i]+=b*.16*(i-1)+out.breath*.012;out.pitch+=u*.03;out.y=-.006+u*.006;const sh=smooth(.93,.965,(t*.09+s*.31)%1)*(1-smooth(.97,1,(t*.09+s*.31)%1));out.fold=1-sh*.16;out.lift+=sh*.25;out.tailTwist=sh*Math.sin(t*22)*.2;return out}
/** At the food: down, a few hard pulls, then up to look round. */
export function feeding(t,s=0,out=pose()){const c=(t*.62+s*1.7)%3.4,down=smooth(0,.35,c)*(1-smooth(2.55,2.95,c)),tug=down*smooth(.45,.6,c)*(1-smooth(2.3,2.5,c)),q=Math.max(0,Math.sin(c*9.5));mixPose(STAND,FEED,down,out);out.breath=Math.sin(t*1.7+s);
  for(let i=0;i<4;i++)out.neck[i]+=tug*q*(.16+.05*i);out.headPitch+=tug*(q*.55-.1);out.headYaw=(1-down)*glance(t,s,1.1)*1.8+tug*Math.sin(c*4.7)*.3;out.pitch+=tug*q*.10;out.jaw=tug*(q<.2?.35:.06)+(1-down)*Math.max(0,Math.sin(t*13))*.16*smooth(2.95,3.05,c);out.fold=lerp(1,.84,down)-tug*q*.10;out.lift=.12*down+tug*q*.18;out.y=-.012*down;out.foot[0][2]+=.02*down;return out}
/* ---- eating for real: the neck is solved so that the tip of the beak lands on the meat ---- */
const TIP=[.1650-BM[B.head*16+13],.4835-BM[B.head*16+14]];
function beakAt(P,a,b,o){const p=P.pitch;let y=DIM.neck0[1]*Math.cos(p)+DIM.neck0[2]*Math.sin(p)+P.y,z=-DIM.neck0[1]*Math.sin(p)+DIM.neck0[2]*Math.cos(p);
  for(let i=0;i<4;i++){const e=P.neck[i]+a+b*(i-1.5)/1.5;y+=Math.sin(e)*DIM.neck[i];z+=Math.cos(e)*DIM.neck[i]}
  const h=P.headPitch,c=Math.cos(h),q=Math.sin(h),hy=DIM.head[1]+TIP[0],hz=DIM.head[2]+TIP[1];o[0]=y+hy*c+hz*q;o[1]=z-hy*q+hz*c;return o}
const _o=[0,0],_oa=[0,0],_ob=[0,0];
/** Bends the neck of a pose until the beak tip is at height y and distance z, in the bird's own metres. Returns what is left over. */
export function aimBeak(P,y,z){let a=0,b=0;for(let k=0;k<9;k++){beakAt(P,a,b,_o);const ey=y-_o[0],ez=z-_o[1];if(Math.abs(ey)+Math.abs(ez)<.0004)break;beakAt(P,a+.01,b,_oa);beakAt(P,a,b+.01,_ob);
    const ay=(_oa[0]-_o[0])*100,az=(_oa[1]-_o[1])*100,by=(_ob[0]-_o[0])*100,bz=(_ob[1]-_o[1])*100,l=.00002,aa=ay*ay+az*az+l,bb=by*by+bz*bz+l,ab=ay*by+az*bz,ga=ay*ey+az*ez,gb=by*ey+bz*ez,D=aa*bb-ab*ab;a+=clamp((ga*bb-gb*ab)/D,-.5,.5);b+=clamp((gb*aa-ga*ab)/D,-.5,.5);b=clamp(b,-1.5,1.5)}
  for(let i=0;i<4;i++)P.neck[i]+=a+b*(i-1.5)/1.5;beakAt(P,0,0,_o);return Math.hypot(y-_o[0],z-_o[1])}
export const GRAB=pose({...FEED,pitch:-.17,fold:.96,neck:[.05,-.45,-1.0,-1.25],headPitch:-1.22,foot:[[.088,-.355,.045],[-.082,-.355,.115]],y:-.040});const BITE=3.0;
/** Which bite this is. */
export const biteNo=(t,s=0)=>Math.floor((t+s*1.3)/BITE);
/** How many mouthfuls are gone after t seconds. */
export const eaten=(t,s=0)=>{const u=t+s*1.3,n=Math.floor(u/BITE);return Math.max(0,n+(u-n*BITE>=1.72?1:0))};
/** One mouthful after another: strike, grip, lean back and tug until it tears, lift, swallow, look round.
    at: where the beak goes in {y,z}. st is filled with what the meat should do: grip, pull 0..1, have (a piece in the beak), c. */
export function feasting(t,s,at,st,out=pose()){const u=t+s*1.3,c=u-Math.floor(u/BITE)*BITE,n=Math.floor(u/BITE),r=h1(n*1.7+s*5+1);
  const down=smooth(0,.42,c)*(1-smooth(1.82,2.12,c)),g=clamp((c-.62)/1.08),tug=Math.pow(Math.abs(Math.sin(g*Math.PI*3)),.7),pull=c<.62||c>1.72?0:clamp(g*.62+tug*.38*(.5+g*.5)+smooth(.86,1,g)*.3);
  st.n=n;st.c=c;st.grip=c>.44&&c<1.72?1:0;st.pull=pull;st.have=c>=1.72&&c<2.52?1-smooth(2.34,2.52,c):0;st.torn=smooth(1.70,1.76,c);
  const snap=smooth(1.70,1.78,c)*(1-smooth(1.78,2.15,c));
  mixPose(GRAB,GRAB,0,out);out.breath=Math.sin(t*1.7+s);out.pitch+=pull*.13+snap*.10;out.y+=pull*.010;out.foot[0][2]+=pull*.01;out.fold=.96-pull*tug*.16-snap*.14;out.lift=.10+pull*tug*.20+snap*.25;out.tailPitch=.12+pull*.12;out.tailFan=.15+pull*.25;out.headPitch+=pull*.42+snap*.25;
  const over=(1-smooth(.22,.43,c)),sw=Math.sin(g*Math.PI*5+r*6)*pull;
  st.err=aimBeak(out,at.y+over*.07+pull*.085+snap*.05,at.z-over*.015-pull*.075-snap*.05);
  out.headRoll=sw*.28;out.neckYaw=sw*.05;out.headYaw=sw*.06;out.jaw=smooth(.10,.30,c)*(1-smooth(.40,.47,c))*.42+(st.grip?.07:0);
  /* between mouthfuls it stands up, swallows and looks about */
  resting(t,s,_rest);_rest.headYaw*=smooth(2.45,2.8,c)+(1-smooth(0,.2,c));_rest.neckYaw*=smooth(2.45,2.8,c);const gulp=smooth(1.98,2.22,c)*(1-smooth(2.45,2.75,c));_rest.headPitch+=gulp*.62;_rest.neck[3]+=gulp*.25;_rest.jaw=gulp*(.10+.22*Math.max(0,Math.sin((c-2)*17)));
  mixPose(_rest,out,down,_mixd);return mixPose(_mixd,_mixd,0,out)}
const _rest=pose(),_mixd=pose();
/** In the air. o: bank (radians), turn, dive 0..1, flap 0..1, phase, t */
export function flying(o,out=pose()){mixPose(SOAR,DIVE,o.dive||0,out);const t=o.t||0,b=o.bank||0;out.lift+=Math.sin(t*1.3)*.018;out.tip+=Math.sin(t*2.1+1)*.03;out.twist+=Math.sin(t*1.7)*.012;out.liftBias=-b*.10;out.tailTwist=clamp(b*.75+Math.sin(t*1.1)*.05,-.7,.7);out.tailFan+=Math.abs(b)*.5;out.headRoll=b*.85;out.headYaw=(o.turn||0)*.42;out.neckYaw=(o.turn||0)*.2;out.headPitch+=(o.look||0);out.flex+=Math.abs(b)*.5;
  if(o.flap>.01)beat(out,o.phase,o.flap);return out}

/* ------------------------------------------------ geometry ------------------------------------------------ */
/* atlas cells: x, y, w, h in 2048ths, half width over length, and how far each vane reaches along the feather */
const CELL={pA:[0,0,2048,224],pB:[0,224,2048,224],sA:[0,448,2048,248],sB:[0,696,2048,248],tl:[0,944,2048,208],cA:[0,1152,1024,256],cB:[1024,1152,1024,256],
  b0:[0,1408,512,256],b1:[512,1408,512,256],b2:[1024,1408,512,256],b3:[1536,1408,512,256],rA:[0,1664,1024,128],rB:[1024,1664,1024,128],dA:[0,1792,512,256],dB:[512,1792,512,256],hr:[1024,1792,512,256]};
export const TYPES=['pA','pB','sA','sB','tl','cA','cB','b0','b1','b2','b3','rA','rB','dA','dB','hr'];
const REACH={pA:t=>[.36*smooth(-.02,.1,t)+.05,t<.36?.95*smooth(-.04,.16,t)+.04:lerp(.95,.40,smooth(.36,.54,t))],pB:t=>[.46,.96*smooth(-.05,.15,t)+.03],sA:t=>[.56,.98*smooth(-.05,.14,t)+.02],sB:t=>[.6,.98*smooth(-.05,.14,t)+.02]};
const SEG=[{pA:[14,4],pB:[12,4],sA:[9,4],sB:[9,4],tl:[8,4],cA:[5,2],cB:[5,2],b:[4,2],r:[5,2],d:[2,2],hr:[2,1]},
  {pA:[8,2],pB:[7,2],sA:[5,2],sB:[5,2],tl:[5,2],cA:[3,2],cB:[3,2],b:[2,2],r:[2,1],d:[1,1],hr:[1,1]},
  {pA:[4,1],pB:[4,1],sA:[3,1],sB:[3,1],tl:[3,1],cA:[2,1],cB:[2,1],b:[1,1],r:[1,1],d:[1,1],hr:[1,1]}];
/** Feather records: 24 floats each. See bake.mjs. */
export const REC=24;
/** pick: which records to use. With tag set, each corner also carries its seat, its place along and across the feather, and the root. */
export function buildFeathers(F,lod,pick,tag){
  const n=F.length/REC;let nv=0,ni=0;const use=[];
  for(let i=0;i<n;i++){const o=i*REC,ty=TYPES[F[o]],rank=F[o+23];
    if(pick&&!pick(o))continue;if(lod===1&&rank>.62)continue;if(lod===2&&rank>.22)continue;
    const s=SEG[lod],g=s[ty]||(ty[0]==='c'?s[ty]:s[ty[0]]);use.push([o,ty,g]);nv+=(g[0]+1)*(g[1]+1);ni+=g[0]*g[1]*6}
  const pos=new Float32Array(nv*3),nor=new Int8Array(nv*4),uv=new Float32Array(nv*2),col=new Uint8Array(nv*4),si=new Uint8Array(nv*4),sw=new Uint8Array(nv*4),fx=new Float32Array(nv*2),idx=new Uint32Array(ni),seat=tag&&new Float32Array(nv*3),root=tag&&new Float32Array(nv*3);
  let v=0,k=0;const q=Q(),p=V(),nn=V();
  for(const[o,ty,[nl,nw]]of use){const c=CELL[ty],len=F[o+8]*(lod===2&&F[o+23]>0?1.45:lod===1&&F[o+23]>.3?1.22:1),hw=F[o+9]*(lod===2&&F[o+23]>0?1.7:lod===1&&F[o+23]>.3?1.3:1),bend=F[o+10]||1e-4,cup=F[o+11],ao0=F[o+12],flex=F[o+13],R=REACH[ty],base=v;
    q.set(F[o+4],F[o+5],F[o+6],F[o+7]);const tw=F[o+14];
    for(let i=0;i<=nl;i++){const t=i/nl,bt=bend*t,x=len*Math.sin(bt)/bend,y=-len*(1-Math.cos(bt))/bend,[rl,rt]=R?R(t):[1,1],ct=Math.cos(tw*t),st=Math.sin(tw*t);
      for(let j=0;j<=nw;j++){const s=nw===1?j*2-1:j/nw*2-1,zz=s<0?-s*rl:-s*rt,w=Math.abs(zz),dy=-cup*zz*zz*hw,lz=zz*hw;
        /* leading vane is +z and the top half of the atlas strip */
        p.set(x+Math.sin(bt)*dy,y+Math.cos(bt)*(dy*ct)-lz*st,lz*ct).applyQuaternion(q);pos[v*3]=p.x+F[o+1];pos[v*3+1]=p.y+F[o+2];pos[v*3+2]=p.z+F[o+3];
        nn.set(Math.sin(bt),Math.cos(bt),2*cup*zz+st*.8).normalize().applyQuaternion(q);nor[v*4]=nn.x*127;nor[v*4+1]=nn.y*127;nor[v*4+2]=nn.z*127;
        uv[v*2]=(c[0]+1+t*(c[2]-2))/2048;uv[v*2+1]=1-(c[1]+c[3]*(.5-zz*.5*.985))/2048;
        const ao=lerp(ao0,1,smooth(F[o+15],F[o+15]+.45,t));for(let h=0;h<3;h++)col[v*4+h]=clamp(F[o+16+h]*ao)*255;col[v*4+3]=clamp(F[o+22])*255;
        si[v*4]=F[o+19];si[v*4+1]=F[o+20];sw[v*4]=Math.round(F[o+21]*255);sw[v*4+1]=255-sw[v*4];
        if(tag){seat[v*3]=tag(o);seat[v*3+1]=t;seat[v*3+2]=s;root[v*3]=F[o+1];root[v*3+1]=F[o+2];root[v*3+2]=F[o+3]}
        fx[v*2]=flex*len*t*t;fx[v*2+1]=o*.37+t*2;v++}}
    for(let i=0;i<nl;i++)for(let j=0;j<nw;j++){const a=base+i*(nw+1)+j,b=a+nw+1;const c=a+1,d=b+1;if(hw<0){idx[k++]=a;idx[k++]=c;idx[k++]=b;idx[k++]=c;idx[k++]=d;idx[k++]=b}else{idx[k++]=a;idx[k++]=b;idx[k++]=c;idx[k++]=c;idx[k++]=b;idx[k++]=d}}}
  const g=new THREE.BufferGeometry(),A=(n,a,s,norm)=>g.setAttribute(n,new THREE.BufferAttribute(a,s,norm));
  A('position',pos,3);A('normal',nor,4,true);A('uv',uv,2);A('color',col,4,true);A('skinIndex',si,4);A('skinWeight',sw,4,true);A('aFlex',fx,2);if(tag){A('aSeat',seat,3);A('aRoot',root,3)}g.setIndex(new THREE.BufferAttribute(idx,1));
  g.boundingSphere=new THREE.Sphere(V(),1.9);g.boundingBox=new THREE.Box3(V(-1.6,-1,-1),V(1.6,1,1));return g}

/* ------------------------------------------------ loading ------------------------------------------------ */
export async function bytes(url){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
const image=(url,srgb)=>new THREE.TextureLoader().loadAsync(url).then(t=>{t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=quality.by(2,2,1,8);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t});
let kit=null;
export function loadVulture(base=import.meta.url){
  return kit||(kit=Promise.all([bytes(new URL('vulture.bin',base)),image(new URL('feather_s.webp',base).href,true),image(new URL('feather_n_s.webp',base).href,false)]).then(([b,map,nmap])=>{
    /* the sharp feathers arrive later and slip into place */
    const later=(t,u)=>new THREE.ImageLoader().loadAsync(new URL(u,base).href).then(i=>{t.dispose();t.image=i;t.needsUpdate=true}).catch(()=>{});if(!quality.pocket)setTimeout(()=>later(map,'feather.webp').then(()=>later(nmap,'feather_n.webp')),900);
    const hl=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl)));let o=4+hl;
    const take=(T,n)=>{o=Math.ceil(o/4)*4;const a=new T(b,o,n);o+=n*T.BYTES_PER_ELEMENT;return a};
    /* feathers are stored as 16-bit numbers with one scale per column */
    const raw=take(Int16Array,h.n*REC),F=new Float32Array(h.n*REC);for(let i=0;i<raw.length;i++)F[i]=raw[i]*h.scale[i%REC];
    const skins=h.skin.map(s=>{const pos=take(Int16Array,s.v*3),nor=take(Int8Array,s.v*4),col=take(Uint8Array,s.v*4),si=take(Uint8Array,s.v*4),sw=take(Uint8Array,s.v*4),mt=take(Uint8Array,s.v*4),ix=take(Uint16Array,s.i),p=new Float32Array(s.v*3);
      for(let i=0;i<p.length;i++)p[i]=pos[i]*s.s;const g=new THREE.BufferGeometry(),A=(n,a,z,q)=>g.setAttribute(n,new THREE.BufferAttribute(a,z,q));
      A('position',p,3);A('normal',nor,4,true);A('color',col,4,true);A('skinIndex',si,4);A('skinWeight',sw,4,true);A('aMat',mt,4,true);g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=new THREE.Sphere(V(),1.9);g.boundingBox=new THREE.Box3(V(-1.6,-1,-1),V(1.6,1,1));return g});
    return{F,skins,map,nmap,geo:[],points:h.points}}))}

/* ------------------------------------------------ materials ------------------------------------------------ */
export const FLEXV=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aFlex;uniform float uFlex,uWind,uTime,uFold;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=normal*(aFlex.x*(uFlex+sin(uTime*7.+aFlex.y)*uWind));\n#if defined(USE_COLOR_ALPHA)\n if((color.a<.6&&color.a>.3&&uFold>.62)||(color.a<.3&&uFold<.55))transformed=vec3(0.);\n#endif')};
function materials(k,o){
  const feather=new THREE.MeshStandardMaterial({map:k.map,normalMap:k.nmap,normalScale:new THREE.Vector2(.9,.9),vertexColors:true,side:THREE.DoubleSide,roughness:.62,alphaTest:.34,envMapIntensity:o.env??1});
  feather.alphaToCoverage=!!o.a2c;
  const U={uFlex:{value:0},uFold:{value:0},uWind:{value:0},uTime:{value:0},uSun:{value:V(0,1,0)},uGlow:{value:new THREE.Color(0,0,0)},uSheen:{value:new THREE.Color(o.sheen??0x6b6f78)}};
  feather.onBeforeCompile=s=>{Object.assign(s.uniforms,U);FLEXV(s);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSun,uGlow,uSheen;')
      .replace('#include <alphatest_fragment>',`float cov=diffuseColor.a;${o.a2c?'cov=clamp((cov-.4)/max(fwidth(cov),.0001)+.5,0.,1.);if(cov<.02)discard;diffuseColor.a=cov;':'if(cov<alphaTest)discard;diffuseColor.a=1.;'}`)
      .replace('#include <color_fragment>','#if defined(USE_COLOR_ALPHA)\n diffuseColor.rgb*=vColor.rgb*2.;\n#elif defined(USE_COLOR)\n diffuseColor.rgb*=vColor*2.;\n#endif')
      /* light through the vanes when the sun is behind, and the soft bloom feathers show at grazing angles */
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        {vec3 vd=normalize(vViewPosition);float back=pow(clamp(dot(-vd,uSun)*.5+.5,0.,1.),6.);
         reflectedLight.directDiffuse+=uGlow*back*diffuseColor.rgb*(vec3(1.6,1.1,.7));
         float rim=pow(1.-abs(dot(normalize(normal),vd)),3.);
         reflectedLight.indirectDiffuse+=uSheen*rim*(irradiance*.35+vec3(.0))*(.35+diffuseColor.r*2.);}`)};
  feather.onBeforeCompile=(f=>s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=clamp(cov,0.,1.);')})(feather.onBeforeCompile);
  feather.customProgramCacheKey=()=>'feather'+(o.a2c?1:0);
  const hard=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:o.env??1,normalMap:null});
  hard.onBeforeCompile=s=>{s.uniforms.uSkin={value:k.nmap};s.uniforms.uFold=U.uFold;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMat;varying vec4 vMat;varying vec3 vB;varying vec3 vBn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=aMat;vB=position;vBn=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vMat;varying vec3 vB,vBn;uniform sampler2D uSkin;uniform float uFold;')
      .replace('#include <color_fragment>','if(vMat.z>.5&&uFold>.62)discard;\n#if defined(USE_COLOR_ALPHA)||defined(USE_COLOR)\n diffuseColor.rgb*=vColor.rgb;\n#endif\n diffuseColor.a=1.;')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vMat.x;')
      .replace('#include <normal_fragment_maps>',`if(vMat.y>.01){vec3 w=abs(vBn);w/=w.x+w.y+w.z;vec2 sc=vec2(6.,12.);
         vec2 a=fract(vB.zy*sc),b=fract(vB.xy*sc),c=fract(vB.xz*sc);
         vec2 lo=vec2(.7515,.0015),sz=vec2(.247,.122);
         vec3 t=(texture2D(uSkin,lo+a*sz).xyz*w.x+texture2D(uSkin,lo+b*sz).xyz*w.z+texture2D(uSkin,lo+c*sz).xyz*w.y)*2.-1.;
         vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);normal=normalize(normal+(normalize(dx)*t.x+normalize(dy)*t.y)*vMat.y*1.4);}`)};
  hard.customProgramCacheKey=()=>'vulture-hard';
  return{feather,hard,U}}

/* ------------------------------------------------ the bird ------------------------------------------------ */
class Rig extends THREE.Skeleton{constructor(){const b=[];for(let i=0;i<NB;i++)b.push(new THREE.Bone());super(b,INV);this.boneMatrices=new Float32Array(NB*16);this.fresh=true}
  update(){}
  write(mats){for(let i=0;i<NB;i++){_m.fromArray(mats,i*16).multiply(INV[i]).toArray(this.boneMatrices,i*16)}if(this.boneTexture===null)this.computeBoneTexture();this.boneTexture.image.data.set(this.boneMatrices);this.boneTexture.needsUpdate=true}}
const vs=V();
export class Vulture extends THREE.Group{
  /** k: the loaded kit. o: {lod, shadow, a2c, env, given}. given: leaves out the 72 long feathers, which plumage.js puts in from what people gave */
  constructor(k,o={}){super();const lod=o.lod??1;this.kit=k;this.lod=lod;this.opt=o;
    this.mats=o.share?o.share.mats:materials(k,o);this.rig=new Rig();
    const own=o.given?(k.bare||(k.bare=[])):k.geo,geo=l=>own[l]||(own[l]=buildFeathers(k.F,l,o.given&&(i=>k.F[i]>4)));this.geo=geo;geo(lod);
    const mk=(g,m)=>{const s=new THREE.SkinnedMesh(g,m);s.bindMode='detached';s.bind(this.rig,M());s.frustumCulled=false;s.castShadow=!!o.shadow;s.receiveShadow=!!o.shadow;this.add(s);return s};
    this.mk=mk;this.feathers=mk(geo(lod),this.mats.feather);this.hard=mk(k.skins[lod?1:0],this.mats.hard);
    this.pose=pose(SOAR);this.apply()}
  /** Swap level of detail in place. */
  setLod(l){if(l===this.lod)return;this.lod=l;this.feathers.geometry=this.geo(l);this.hard.geometry=this.kit.skins[l?1:0]}
  apply(p=this.pose,time=0,wind=.0){solve(p,this.now||(this.now=new Float32Array(NB*16)));this.rig.write(this.now);const U=this.mats.U;U.uFlex.value=p.flex*.2;U.uWind.value=wind;U.uFold.value=Array.isArray(p.fold)?Math.max(...p.fold):p.fold;U.uTime.value=time;return this}
  sun(dirWorld,cam,color){vs.copy(dirWorld).transformDirection(cam.matrixWorldInverse);this.mats.U.uSun.value.copy(vs);if(color)this.mats.U.uGlow.value.copy(color)}
  /** Where the tip of the beak is, in world space. */
  tip(out=V()){const m=this.now,i=B.head*16;return out.set(m[i+12]+m[i+4]*TIP[0]+m[i+8]*TIP[1],m[i+13]+m[i+5]*TIP[0]+m[i+9]*TIP[1],m[i+14]+m[i+6]*TIP[0]+m[i+10]*TIP[1]).applyMatrix4(this.matrixWorld)}
  /** Where a bone is, in world space. */
  bone(i,out=V(),along=0){const m=this.now;return out.set(m[i*16+12]+m[i*16]*along,m[i*16+13]+m[i*16+1]*along,m[i*16+14]+m[i*16+2]*along).applyMatrix4(this.matrixWorld)}
}
