/* Eternal Flight: acting. Where someone walks, how their feet meet the floor, and what their hands do, all as plain functions
   of time, so a scene can be paused or scrubbed at any point. Used by the clinic scene. Heading 0 faces +z, left is +x. */
import * as THREE from 'three';
import {walk,idle,blend,still} from './people.js';
import {clamp,lerp,smooth,seg} from './gfx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),turn=(a,b,k)=>a+wrap(b-a)*k;
const foot=()=>({x:0,y:.085,z:0,yaw:0,pitch:0,w:1,pole:V()});
const plant=(f,x,z,h,side,wide,out)=>{f.x=x+Math.cos(h)*side*wide;f.z=z-Math.sin(h)*side*wide;f.y=.085;f.yaw=h+side*out;f.pitch=0};
/** Steps: {a,b,go:[[x,z],...],h} walks a smooth line and ends facing h; {a,b,turn:h} turns on the spot with small steps. */
export class Route{
  constructor(x,z,h,steps){let s={x,z,h};this.first={...s};this.L=steps.map(q=>{const o={...q,x0:s.x,z0:s.z,h0:s.h};if(q.go){const e=q.go[q.go.length-1];o.c=new THREE.CatmullRomCurve3([V(s.x,0,s.z),...q.go.map(p=>V(p[0],0,p[1]))],false,'centripetal');o.c.arcLengthDivisions=120;o.len=o.c.getLength();o.m=Math.max(2,Math.round(o.len/.58));o.st=o.len*2/o.m;const t=o.c.getTangentAt(1);s={x:e[0],z:e[1],h:q.h??Math.atan2(t.x,t.z)}}else s={...s,h:q.turn};o.x1=s.x;o.z1=s.z;o.h1=s.h;return o});
    this.o={x,z,h,mv:0,ph:0,y:0,sx:0,foot:[foot(),foot()]};this.p=V();this.t=V()}
  at(t){const o=this.o;let q=null;for(const s of this.L)if(t>=s.a)q=s;o.mv=0;o.y=-.014;o.sx=0;
    if(!q||t>=q.b){const s=q?{x:q.x1,z:q.z1,h:q.h1}:this.first;o.x=s.x;o.z=s.z;o.h=s.h;o.foot.forEach((f,k)=>plant(f,s.x,s.z,s.h,k?-1:1,.10,.13));return this.poles(o)}
    const k0=(t-q.a)/(q.b-q.a);
    if(!q.go){const d=wrap(q.h1-q.h0),n=Math.max(1,Math.ceil(Math.abs(d)/1.0)),lead=d>0?0:1;o.x=q.x1;o.z=q.z1;o.h=q.h0+d*smooth(.05,.92,k0);
      o.foot.forEach((f,k)=>{let u=0,l=0;for(let j=0;j<n;j++){const a=(j+(k===lead?0:.5))/n,g=clamp((k0-a)/(.5/n));u+=smooth(0,1,g)/n;l+=Math.sin(g*Math.PI)}plant(f,o.x,o.z,q.h0+d*u,k?-1:1,.10,.13);f.y+=l*.045;f.pitch=l*.14});o.y=-.02;return this.poles(o)}
    /* walking: speed up, hold, slow down */
    const r=.13,e=k0<r?k0*k0/(2*r):k0<1-r?k0-r/2:1-r-(1-k0)*(1-k0)/(2*r),s=q.len*clamp(e/(1-r)),L=q.len;
    const head=D=>{const u=clamp(D/L);q.c.getTangentAt(u,this.t);let h=Math.atan2(this.t.x,this.t.z);h=turn(q.h0,h,smooth(-.05,.42,D));return turn(h,q.h1,smooth(.42,-.02,L-D))},pos=D=>q.c.getPointAt(clamp(D/L),this.p);
    const go=smooth(0,.26,s)*smooth(0,.26,L-s),u0=s/q.st+.27;o.mv=smooth(0,.10,k0)*smooth(1,.90,k0);pos(s);o.x=this.p.x;o.z=this.p.z;o.h=head(Math.min(L,s+.10));o.ph=TAU*u0+Math.PI/2;
    o.y=lerp(-.014,-.046+.016*Math.cos(TAU*2*(u0-.27)),o.mv);o.sx=.017*Math.cos(TAU*(u0-.27))*o.mv;
    o.foot.forEach((f,k)=>{const u=u0+k*.5,n=Math.floor(u),c=u-n,D=j=>clamp((j-k*.5)*q.st,0,L),d0=D(n),d1=D(n+1),big=clamp((d1-d0)/q.st*1.4),side=k?-1:1;let d=d0,y=0,p=0;
      if(c<.62)p=c<.09?lerp(-.24,0,smooth(0,.09,c)):.60*smooth(.40,.62,c);else{const g=(c-.62)/.38;d=lerp(d0,d1,smooth(0,1,g)*.6+g*.4);p=lerp(.60,-.24,smooth(.05,.85,g));y=Math.sin(g*Math.PI)*.045}
      const near=s<L/2?0:L;d=lerp(near,d,go);p*=big*go;pos(d);const x=this.p.x,z=this.p.z;plant(f,x,z,head(d),side,lerp(.10,.068,o.mv),lerp(.13,.07,o.mv));f.pitch=p;f.y+=y*big*go+Math.max(0,Math.sin(p))*.125;f.x+=Math.sin(f.yaw)*Math.max(0,p)*.03;f.z+=Math.cos(f.yaw)*Math.max(0,p)*.03});
    return this.poles(o)}
  poles(o){o.foot.forEach(f=>f.pole.set(Math.sin(f.yaw)*.6+Math.sin(o.h)*.4,.12,Math.cos(f.yaw)*.6+Math.cos(o.h)*.4));return o}}

const A=still(),B=still();
/** The whole body for one moment of a route: breathing and shifting while standing, a grounded walk while moving. */
export function body(P,r,t,seed=0){idle(t+seed*7.3,A);walk(r.ph,0,B);A.sx*=.6;blend(A,B,r.mv,P);P.y=r.y;P.sx=lerp(P.sx,r.sx,r.mv);P.foot=r.foot;P.hand=P.hand||[hand(1),hand(-1)];P.hand[0].w=P.hand[1].w=0;P.look=P.look||{x:0,y:0,z:0,w:0};P.look.w=0;P.head[1]*=.55;
  /* loose hands: wrists and fingers trail behind the swing of the arm, and never quite rest */
  P.grip=P.grip||[[0,0],[0,0]];for(let k=0;k<2;k++){const g=k?-1:1,q=r.ph-1.0,sw=Math.sin(q)*g,T=t+seed*3.1+k*1.7;P.arm[k][4]=lerp(.05+Math.sin(T*.9)*.05,.02-sw*.30,r.mv);P.arm[k][1]=lerp(P.arm[k][1],-.10,.5);P.grip[k][0]=lerp(.26+.10*Math.sin(T*.63)+.06*Math.sin(T*1.7),.30+.24*Math.sin(q-.7)*g,r.mv);P.grip[k][1]=lerp(.08*Math.sin(T*1.1+1),.14*Math.cos(q-1.1)*g,r.mv)}return P}
/** Close a hand (0 open, 1 fist), as strongly as w. */
export const grip=(P,k,v,w=1,ripple=0)=>{P.grip[k][0]=lerp(P.grip[k][0],v,w);P.grip[k][1]=lerp(P.grip[k][1],ripple,w)};
export const hand=side=>({x:0,y:0,z:0,w:0,side,pole:V(),dir:V(),palm:V()});
const f3=V(),n3=V();
/** Put a hand to a point. at: what the fingers touch; h: which way the body faces; dir and palm: in the body's own directions
    (left, up, forward); far: how far beyond the wrist the touch is. */
export function reach(P,k,at,h,w,{dir=[0,-.25,1],palm=[0,-1,0],far=.115,in:thick=.030,pole=[.55,-1,-.45]}={}){const H=P.hand[k],g=k?-1:1,c=Math.cos(h),s=Math.sin(h),L=(a,o)=>o.set(a[0]*g*c+a[2]*s,a[1],-a[0]*g*s+a[2]*c);
  L(dir,f3).normalize();L(palm,n3);n3.addScaledVector(f3,-n3.dot(f3)).normalize();
  H.x=at.x-f3.x*far-n3.x*thick;H.y=at.y-f3.y*far-n3.y*thick;H.z=at.z-f3.z*far-n3.z*thick;H.w=w;H.dir.copy(f3);H.palm.copy(n3);L(pole,H.pole);return H}
export const look=(P,x,y,z,w)=>{const l=P.look,k=l.w+w>0?w/(l.w+w):0;l.x=lerp(l.x,x,k);l.y=lerp(l.y,y,k);l.z=lerp(l.z,z,k);l.w=clamp(l.w+w)};
/** Smooth values along a list of [time, ...numbers]. */
export function track(t,K,out=[]){let i=0;while(i<K.length-1&&t>=K[i+1][0])i++;const a=K[i],b=K[Math.min(i+1,K.length-1)],k=a===b?0:smooth(0,1,seg(t,a[0],b[0]));for(let j=1;j<a.length;j++)out[j-1]=lerp(a[j],b[j],k);return out}
/** 0, up to 1 between a and b, back to 0 between c and d. */
export const during=(t,a,b,c,d)=>smooth(0,1,seg(t,a,b))*(1-smooth(0,1,seg(t,c,d)));
