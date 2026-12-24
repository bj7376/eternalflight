/* Eternal Flight: people.
   One faceted figure, sixteen bones, with interchangeable hair, clothes and things to carry. A whole crowd is one draw call:
   bones and colours live in small textures, and every person picks their parts in the vertex shader.
   Units are metres. A person faces +z; their left hand is +x. */
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Qn=()=>new THREE.Quaternion(),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
/* bones: pivot in the resting pose */
export const N=16,BONE={hips:0,spine:1,chest:2,head:3,uaL:4,faL:5,haL:6,uaR:7,faR:8,haR:9,thL:10,shL:11,ftL:12,thR:13,shR:14,ftR:15};
const PIV=[[0,.93,0],[0,1.04,0],[0,1.20,0],[0,1.47,.0],[.185,1.40,0],[.215,1.115,0],[.235,.865,.01],[-.185,1.40,0],[-.215,1.115,0],[-.235,.865,.01],[.092,.90,0],[.098,.49,.012],[.10,.085,0],[-.092,.90,0],[-.098,.49,.012],[-.10,.085,0]].map(p=>V(...p));
/* colour slots */
export const SLOT={skin:0,top:1,bottom:2,shoe:3,hair:4,extra:5,trim:6,dark:7};

/* ------------------------------------------------ the figure ------------------------------------------------ */
let GEO=null;
function figure(){if(GEO)return GEO;
  const pos=[],bi=[],bw=[],sl=[],pt=[],ao=[],cp=[];let comp=0,nc=0;
  const v=(p,b)=>({p,b:b||[0,0,1]});
  const tri=(a,b,c,slot,part,o)=>{for(const q of[a,b,c]){pos.push(q.p.x,q.p.y,q.p.z);bi.push(q.b[0],q.b[1]);bw.push(q.b[2]);sl.push(slot);pt.push(part[0],part[1]);ao.push((q.o??1)*(o??1))}cp.push(comp)};
  const quad=(a,b,c,d,slot,part,o,flip)=>{if(flip){tri(a,b,d,slot,part,o);tri(b,c,d,slot,part,o)}else{tri(a,b,c,slot,part,o);tri(a,c,d,slot,part,o)}};
  /* a ring: centre, half widths, how square it is, bones, shade; twist offsets every other ring so facets interlock */
  const ring=(n,c,rx,rz,e,b,o=1,tw=0,ax='y')=>Array.from({length:n},(_,i)=>{const a=(i+tw)/n*Math.PI*2,s=Math.sin(a),k=Math.cos(a),x=Math.sign(s)*Math.pow(Math.abs(s),e)*rx,z=Math.sign(k)*Math.pow(Math.abs(k),e)*rz;const q=v(ax==='y'?V(c[0]+x,c[1],c[2]+z):V(c[0]+x,c[1]+z,c[2]),b);q.o=o;q.tw=tw;return q});
  const loft=(R,slot,part,cap0,cap1,o)=>{comp=++nc;for(let i=0;i<R.length-1;i++){const A=R[i],B=R[i+1],n=A.length;for(let j=0;j<n;j++){const k=(j+1)%n;quad(A[j],A[k],B[k],B[j],typeof slot==='function'?slot(i,j):slot,part,o,(A[0].tw||0)<(B[0].tw||0))}}
    const cap=(r,up)=>{const c=V();r.forEach(q=>c.add(q.p));c.multiplyScalar(1/r.length);const m=v(c,r[0].b);m.o=r[0].o;for(let j=0;j<r.length;j++){const k=(j+1)%r.length;up?tri(r[j],r[k],m,typeof slot==='function'?slot(R.length-1,j):slot,part,o):tri(r[k],r[j],m,typeof slot==='function'?slot(0,j):slot,part,o)}};
    if(cap0)cap(R[0],false);if(cap1)cap(R[R.length-1],true);comp=0};
  const ALL=[0,0],b=BONE,mixb=(p,q,k)=>[p,q,1-k];
  /* ---- torso: hips, waist, ribs, shoulders ---- */
  const T=10;
  loft([ring(T,[0,.86,0],.135,.098,.8,mixb(b.hips,b.hips,0),.62),ring(T,[0,.93,-.004],.158,.112,.82,mixb(b.hips,b.hips,0),.85,.5),ring(T,[0,.99,0],.138,.096,.86,mixb(b.hips,b.spine,.4),.95)],SLOT.bottom,ALL,true,false);
  const shirt=(part,len,puff,slot)=>loft([ring(T,[0,len,.0],.166+puff,.116+puff*.8,.84,mixb(b.hips,b.spine,.1),.72),ring(T,[0,1.03,.0],.158+puff,.110+puff*.8,.85,mixb(b.hips,b.spine,.5),.92,.5),ring(T,[0,1.13,.002],.156+puff*.8,.112+puff*.6,.85,mixb(b.spine,b.chest,.35),1),ring(T,[0,1.25,.004],.172+puff*.6,.124+puff*.5,.82,mixb(b.spine,b.chest,.9),1,.5),ring(T,[0,1.355,-.002],.186+puff*.5,.118+puff*.4,.80,[b.chest,b.chest,1],1),ring(T,[0,1.425,-.008],.152,.092,.9,[b.chest,b.chest,1],1,.5),ring(T,[0,1.463,-.004],.066,.060,1,[b.chest,b.chest,1],.9)],slot,part,false,true);
  shirt([1,0],.94,.0,SLOT.top);      // plain top
  shirt([1,1],.90,.020,SLOT.top);    // jacket or hoodie
  shirt([1,2],.94,.004,SLOT.top);    // coat
  /* hood */
  loft([ring(8,[0,1.40,-.055],.115,.075,.9,[b.chest,b.chest,1],.8),ring(8,[0,1.455,-.075],.125,.075,.9,[b.chest,b.chest,1],.95,.5),ring(8,[0,1.50,-.06],.092,.055,1,[b.chest,b.chest,1],.75)],SLOT.top,[1,1],false,true);
  /* open jacket front: a strip of the shirt beneath */
  for(const y of[[.93,1.10],[1.10,1.27],[1.27,1.41]]){const f=y=>lerp(.150,.146,smooth(.9,1.2,y))+(y>1.3?-.014:0);const w=.032,o=(x,y)=>{const q=v(V(x,y,f(y)),mixb(y<1.06?b.hips:b.spine,y<1.06?b.spine:b.chest,y<1.06?.4:clamp((y-1.1)*5)));return q};quad(o(-w,y[0]),o(w,y[0]),o(w*1.2,y[1]),o(-w*1.2,y[1]),SLOT.trim,[1,1])}
  /* coat skirt, moves with the thighs */
  for(const s of[0]){const L=b.thL,Rr=b.thR,R0=ring(12,[0,.96,0],.168,.12,.86,[b.hips,b.hips,1],.95),R1=ring(12,[0,.72,.0],.19,.150,.9,[b.hips,b.hips,1],.85,.5),R2=ring(12,[0,.50,.005],.205,.17,.92,[b.hips,b.hips,1],.7);
    for(const r of[R1,R2])r.forEach(q=>{q.b=[q.p.x>=0?L:Rr,b.hips,r===R2?.62:.42]});loft([R2,R1,R0],SLOT.top,[1,2],false,false)}
  /* skirt */
  {const R0=ring(12,[0,1.0,0],.15,.106,.9,[b.hips,b.spine,.7],.95),R1=ring(12,[0,.84,0],.182,.138,.95,[b.hips,b.hips,1],.95,.5),R2=ring(12,[0,.60,.0],.225,.185,1,[b.hips,b.hips,1],.8);for(const r of[R1,R2])r.forEach(q=>{q.b=[q.p.x>=0?b.thL:b.thR,b.hips,r===R2?.55:.35]});loft([R2,R1,R0],SLOT.bottom,[2,1],false,false)}
  /* collar and apron-like front for staff */
  /* ---- neck and head ---- */
  loft([ring(8,[0,1.435,-.008],.056,.054,1,[b.chest,b.chest,1],.7),ring(8,[0,1.53,.002],.050,.051,1,mixb(b.chest,b.head,.8),.62)],SLOT.skin,ALL,false,false);
  const H=10,hb=[b.head,b.head,1],hr=(y,z,rx,rz,o=1,tw=0,e=.92)=>ring(H,[0,y,z],rx,rz,e,hb,o,tw);
  loft([hr(1.512,.030,.030,.034,.72),hr(1.530,.020,.058,.066,.8,.5),hr(1.575,.010,.076,.090,.95),hr(1.632,.004,.084,.098,1,.5),hr(1.690,-.004,.083,.098,1),hr(1.738,-.010,.066,.080,1,.5),hr(1.764,-.012,.030,.038,1)],SLOT.skin,ALL,true,true);
  /* nose, ears, eyes, brows */
  {loft([ring(6,[0,1.598,.094],.010,.009,1,hb,.72),ring(6,[0,1.606,.103],.0165,.0135,1,hb,.9,.5),ring(6,[0,1.616,.106],.0135,.0165,1,hb,1),ring(6,[0,1.634,.100],.0090,.0125,1,hb,1,.5),ring(6,[0,1.655,.094],.0078,.0085,1,hb,1),ring(6,[0,1.672,.090],.004,.004,1,hb,1,.5)],SLOT.skin,ALL,true,true);
   loft([ring(6,[0,1.5665,.0905],.013,.007,1,hb,.60),ring(6,[0,1.5715,.0935],.0215,.0088,1,hb,.66,.5),ring(6,[0,1.5765,.0930],.0185,.0070,1,hb,.60),ring(6,[0,1.580,.0900],.008,.004,1,hb,.66,.5)],SLOT.skin,ALL,true,true);
   for(const s of[1,-1]){loft([ring(6,[s*.083,1.607,-.006],.004,.007,1,hb,.8),ring(6,[s*.088,1.620,-.009],.007,.013,1,hb,.9,.5),ring(6,[s*.091,1.640,-.012],.008,.018,1,hb,.95),ring(6,[s*.090,1.657,-.013],.006,.014,1,hb,.95,.5),ring(6,[s*.086,1.664,-.012],.002,.006,1,hb,.9)],SLOT.skin,ALL,true,true);
     const ex=s*.034,ey=1.648,ez=.0985,w=.0088,h=.0125,z2=ez-.004*0;const p=[[-w,-h*.6],[0,-h],[w,-h*.6],[w,h*.6],[0,h],[-w,h*.6]].map(([x,y])=>v(V(ex+x,ey+y,z2-Math.abs(ex+x)*.18+.0055),hb)),m=v(V(ex,ey,z2+.0008),hb);for(let i=0;i<6;i++)tri(p[i],p[(i+1)%6],m,SLOT.dark,ALL,1);
     const br=[[-.017,.0],[.017,-.003*0],[.016,.006],[-.016,.007]].map(([x,y])=>v(V(ex+x*1,ey+.023+y+(x*s>0?-.002:0),.0975-Math.abs(ex+x)*.18+.0045),hb));quad(br[0],br[1],br[2],br[3],SLOT.hair,ALL,.9)}
   }
  /* ---- hair: 0 short, 1 bob, 2 long, 3 bun, 4 bald with sides, 5 curly; hats are separate parts ---- */
  const cap=(part,g,low,front,slot=SLOT.hair)=>{const R=[];const ys=[low,1.655,1.705,1.752,1.784];const rx=[.090,.094,.091,.072,.030],rz=[.100,.106,.106,.086,.036];
    ys.forEach((y,i)=>{const r=ring(H,[0,y,-.012-(i===0?.010:0)],rx[i]+g,rz[i]+g,.92,hb,i===0?.7:1,i%2*.5);/* open the face */r.forEach(q=>{if(q.p.z>.045&&i<2){q.p.z=lerp(q.p.z,.02,.55);q.p.x*=1.02;q.p.y=Math.max(q.p.y,front-(Math.abs(q.p.x)>.05?.05:0))}});R.push(r)});loft(R,slot,part,false,true)};
  cap([3,0],0,1.61,1.705);cap([3,1],.007,1.56,1.70);cap([3,2],.006,1.56,1.70);cap([3,3],.002,1.60,1.70);
  loft([ring(9,[0,1.50,-.035],.098,.072,.95,hb,.7),ring(9,[0,1.56,-.030],.104,.086,.95,hb,.9,.5),ring(9,[0,1.64,-.028],.098,.086,.95,hb,1)],SLOT.hair,[3,1],true,false);
  loft([ring(8,[0,1.30,-.095],.070,.026,1,[b.chest,b.head,.6],.75),ring(8,[0,1.42,-.085],.090,.042,1,[b.chest,b.head,.3],.9,.5),ring(8,[0,1.54,-.055],.098,.070,1,hb,1),ring(8,[0,1.64,-.030],.097,.084,1,hb,1,.5)],SLOT.hair,[3,2],true,false);
  loft([ring(7,[0,1.745,-.095],.026,.026,1,hb,.8),ring(7,[0,1.77,-.105],.046,.044,1,hb,1,.5),ring(7,[0,1.805,-.105],.044,.042,1,hb,1),ring(7,[0,1.832,-.10],.020,.020,1,hb,1,.5)],SLOT.hair,[3,3],true,true);
  loft([ring(H,[0,1.60,-.022],.089,.092,.92,hb,.8),ring(H,[0,1.655,-.024],.090,.092,.92,hb,1,.5),ring(H,[0,1.69,-.03],.084,.084,.92,hb,1)],SLOT.hair,[3,4],false,false);
  {let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<22;i++){const u=r()*2-1,a=r()*6.283,s=Math.sqrt(1-u*u);let x=Math.cos(a)*s*.092,y=1.70+Math.abs(u)*.075-(Math.sin(a)*s>0?0:.05),z=Math.sin(a)*s*.10-.022;if(z>.045&&y<1.71)continue;const g=.034+r()*.014;loft([ring(5,[x,y-g,z],g*.5,g*.5,1,hb,.75),ring(5,[x,y,z],g,g,1,hb,1,.5),ring(5,[x,y+g,z],g*.5,g*.5,1,hb,1)],SLOT.hair,[3,5],true,true)}cap([3,5],-.004,1.61,1.705)}
  /* ---- hats: 1 beanie, 2 cap, 3 sun hat ---- */
  {const hat=(part,g,slot)=>{loft([ring(H,[0,1.672,-.012],.101+g,.114+g,.95,hb,.75),ring(H,[0,1.70,-.012],.103+g,.115+g,.95,hb,1,.5),ring(H,[0,1.752,-.014],.090+g,.100+g,.95,hb,1),ring(H,[0,1.797,-.016],.048+g,.054+g,1,hb,1,.5)],slot,part,false,true)};hat([4,1],.004,SLOT.extra);
   loft([ring(H,[0,1.664,-.012],.108,.121,.95,hb,.8),ring(H,[0,1.696,-.012],.110,.122,.95,hb,1,.5)],SLOT.trim,[4,1],true,true);loft([ring(5,[0,1.80,-.016],.022,.022,1,hb,.9),ring(5,[0,1.822,-.016],.028,.028,1,hb,1,.5),ring(5,[0,1.845,-.016],.014,.014,1,hb,1)],SLOT.trim,[4,1],true,true);
   hat([4,2],.0,SLOT.extra);const q=(x,y,z)=>v(V(x,y,z),hb);const e=[[-.085,.075],[-.058,.155],[0,.182],[.058,.155],[.085,.075]];for(let i=0;i<4;i++){quad(q(e[i][0],1.684-Math.abs(e[i][0])*.16,e[i][1]),q(e[i+1][0],1.684-Math.abs(e[i+1][0])*.16,e[i+1][1]),q(e[i+1][0]*.9,1.692,.07),q(e[i][0]*.9,1.692,.07),SLOT.extra,[4,2],1);quad(q(e[i+1][0],1.681-Math.abs(e[i+1][0])*.16,e[i+1][1]),q(e[i][0],1.681-Math.abs(e[i][0])*.16,e[i][1]),q(e[i][0]*.9,1.688,.07),q(e[i+1][0]*.9,1.688,.07),SLOT.extra,[4,2],.6)}
   hat([4,3],.002,SLOT.extra);loft([ring(12,[0,1.668,-.01],.20,.21,1,hb,.65),ring(12,[0,1.680,-.01],.198,.208,1,hb,1),ring(12,[0,1.692,-.01],.105,.118,1,hb,1)],SLOT.extra,[4,3],true,false)}
  /* ---- arms ---- */
  for(const s of[1,-1]){const U=s>0?b.uaL:b.uaR,F=U+1,Hh=U+2,n=7,x=(a)=>s*a;
    const arm=(part,g,cuff,slot,skinFrom)=>loft([ring(n,[x(.118),1.443,-.006],.020+g,.030+g,1,[b.chest,U,.85],.95),ring(n,[x(.150),1.424,-.004],.043+g,.053+g,1,[b.chest,U,.55],1,.5),ring(n,[x(.186),1.405,-.002],.052+g,.057+g,1,[b.chest,U,.12],1),ring(n,[x(.200),1.32,0],.046+g,.050+g,1,[U,U,1],1,.5),ring(n,[x(.209),1.20,.0],.041+g,.045+g,1,[U,U,1],1),ring(n,[x(.215),1.115,.0],.038+g,.042+g,1,[U,F,.5],1,.5),ring(n,[x(.222),1.02,.004],.037+g,.039+g,1,[F,F,1],1),ring(n,[x(.232),.905,.008],.029+g*1.1,.031+g*1.1,1,[F,F,1],.95,.5)].reverse(),(i)=>6-i>=skinFrom+1?SLOT.skin:slot,part,true,true);
    arm([1,0],.0,0,SLOT.top,2);arm([1,1],.010,1,SLOT.top,9);arm([1,2],.006,1,SLOT.top,9);
    /* hand: palm, fingers as one block, thumb */
    const hB=[Hh,Hh,1],hy=(y,z,rx,rz,o=1,tw=0)=>ring(6,[x(.236),y,z],rx,rz,.85,hB,o,tw);
    loft([hy(.905,.010,.020,.024,.85),hy(.865,.012,.021,.037,1),hy(.825,.015,.019,.038,1),hy(.790,.022,.016,.031,1),hy(.762,.030,.011,.020,.95)].reverse(),SLOT.skin,ALL,true,true);
    loft([ring(4,[x(.226),.850,.040],.012,.012,1,hB,1),ring(4,[x(.220),.825,.056],.011,.011,1,hB,1),ring(4,[x(.219),.802,.060],.007,.007,1,hB,1)].reverse(),SLOT.skin,ALL,true,true);
    /* ---- legs ---- */
    const Th=s>0?b.thL:b.thR,Sh=Th+1,Fo=Th+2,lg=(part,g,slot,from)=>loft([ring(8,[x(.086),.90,.0],.084,.100,.95,[b.hips,Th,.6],.75),ring(8,[x(.094),.80,.004],.078+g*.4,.088+g*.4,.95,[Th,b.hips,.92],.95,.5),ring(8,[x(.097),.64,.008],.063+g,.070+g,1,[Th,Th,1],1),ring(8,[x(.098),.50,.012],.052+g,.057+g,1,[Th,Sh,.5],1,.5),ring(8,[x(.100),.38,.0],.052+g,.057+g,1,[Sh,Sh,1],1),ring(8,[x(.100),.22,-.006],.042+g*1.2,.046+g*1.2,1,[Sh,Sh,1],1,.5),ring(8,[x(.100),.105,-.008],.038+g*1.5,.042+g*1.5,1,[Sh,Fo,.8],.85)].reverse(),i=>i<6-from?SLOT.skin:slot,part,true,true);
    lg([2,0],.006,SLOT.bottom,9);lg([2,1],-.006,SLOT.bottom,1);lg([2,2],-.002,SLOT.bottom,3);
    /* shoe: sole and upper, lofted heel to toe */
    const fB=[Fo,Fo,1],sh=(z,y,rx,ry,o=1)=>Array.from({length:8},(_,i)=>{const a=i/8*Math.PI*2+Math.PI/8,q=v(V(x(.102)+Math.sin(a)*rx,Math.max(.012,y+Math.cos(a)*ry),z),fB);q.o=q.p.y<.03?.7:o;return q});
    const S=[sh(-.075,.045,.026,.030),sh(-.055,.058,.040,.046),sh(.0,.062,.044,.050),sh(.055,.046,.047,.036),sh(.115,.036,.046,.026),sh(.155,.030,.032,.018)];if(true){loft(S,SLOT.shoe,ALL,true,true)}
    const so=(z,w)=>[v(V(x(.102)-w,0,z),fB),v(V(x(.102)+w,0,z),fB),v(V(x(.102)+w,.018,z),fB),v(V(x(.102)-w,.018,z),fB)],Z=[[-.082,.030],[-.05,.043],[.05,.050],[.12,.049],[.165,.030]];
    for(let i=0;i<Z.length-1;i++){const A=so(...Z[i]),B=so(...Z[i+1]);quad(A[1],B[1],B[2],A[2],SLOT.trim,ALL,.9);quad(B[0],A[0],A[3],B[3],SLOT.trim,ALL,.9);quad(A[3],A[2],B[2],B[3],SLOT.trim,ALL,.8)}{const A=so(...Z[0]),B=so(...Z[4]);quad(A[0],A[1],A[2],A[3],SLOT.trim,ALL,.8);quad(B[1],B[0],B[3],B[2],SLOT.trim,ALL,.9)}}
  /* ---- things to carry: 1 backpack, 2 tote on the shoulder, 3 lanyard and pocket for staff ---- */
  {const c=[b.chest,b.chest,1];loft([ring(8,[0,1.02,-.155],.105,.055,.6,c,.8),ring(8,[0,1.10,-.175],.125,.075,.6,c,1),ring(8,[0,1.28,-.172],.120,.070,.6,c,1),ring(8,[0,1.385,-.150],.085,.045,.7,c,1)],SLOT.extra,[5,1],true,true);loft([ring(6,[0,1.06,-.245],.070,.020,.6,c,.8),ring(6,[0,1.17,-.248],.072,.020,.6,c,1)],SLOT.trim,[5,1],true,true);
   for(const s of[1,-1]){const w=.017,p=[[1.10,.118],[1.25,.134],[1.38,.108],[1.435,.02],[1.40,-.09]].map(([y,z])=>[v(V(s*.098-w,y,z+.006),c),v(V(s*.098+w,y,z+.004),c)]);for(let i=0;i<p.length-1;i++)quad(p[i][0],p[i][1],p[i+1][1],p[i+1][0],SLOT.trim,[5,1],1)}
   const h=[b.hips,b.spine,.7];loft([ring(8,[.225,.80,-.02],.022,.115,.6,h,.8),ring(8,[.232,.95,-.02],.030,.125,.6,h,1),ring(8,[.226,1.05,-.02],.016,.115,.6,h,.95)],SLOT.extra,[5,2],true,true);
   for(const z of[.045,-.085]){const p=[[.215,1.04],[.205,1.24],[.175,1.425]].map(([x,y])=>[v(V(x,y,z*(1-(y-1.04)*1.6)-.008),c),v(V(x,y,z*(1-(y-1.04)*1.6)+.008),c)]);for(let i=0;i<2;i++){quad(p[i][0],p[i][1],p[i+1][1],p[i+1][0],SLOT.extra,[5,2],1);quad(p[i][1],p[i][0],p[i+1][0],p[i+1][1],SLOT.extra,[5,2],1)}}
   const q=(x,y,z)=>v(V(x,y,z),c);quad(q(-.075,1.17,.127),q(-.030,1.17,.129),q(-.030,1.23,.131),q(-.075,1.23,.129),SLOT.trim,[5,3],1);for(const s of[1,-1])quad(q(s*.052-.004,1.435,.055),q(s*.052+.004,1.435,.055),q(-.052+.004,1.225,.133),q(-.052-.004,1.225,.133),SLOT.extra,[5,3],1)}
  const g=new THREE.BufferGeometry(),A=(n,a,s,T=Float32Array)=>g.setAttribute(n,new THREE.BufferAttribute(new T(a),s));
  A('position',pos,3);const P=[];for(let i=0;i<bi.length/2;i++)P.push(bi[i*2],bi[i*2+1],bw[i]);A('aBone',P,3);const S=[];for(let i=0;i<sl.length;i++)S.push(sl[i],pt[i*2],pt[i*2+1],ao[i]);A('aPart',S,4);g.computeVertexNormals();g.userData={cp,nc};return GEO=g}

/* The same figure with its facets rounded off: every triangle becomes a small curved patch that follows the shared normals
   (PN triangles), so outlines and shading are both smooth. */
let FINE=null;
function smoothFigure(){if(FINE)return FINE;const f=figure(),P=f.attributes.position.array,B=f.attributes.aBone.array,S=f.attributes.aPart.array,{cp}=f.userData,nt=cp.length,NN=new Float32Array(nt*9),map=new Map(),a=V(),b=V(),c=V(),n=V(),e=V(),g=V();
  const key=i=>cp[Math.floor(i/3)]+'|'+Math.round(P[i*3]*4e3)+'|'+Math.round(P[i*3+1]*4e3)+'|'+Math.round(P[i*3+2]*4e3);
  for(let t=0;t<nt;t++){const q=[a,b,c];q.forEach((v,k)=>v.fromArray(P,(t*3+k)*3));n.crossVectors(e.subVectors(b,a),g.subVectors(c,a));if(n.lengthSq()<1e-16)continue;n.normalize();for(let k=0;k<3;k++){e.subVectors(q[(k+1)%3],q[k]).normalize();g.subVectors(q[(k+2)%3],q[k]).normalize();const w=Math.acos(clamp(e.dot(g),-1,1)),id=cp[t]?key(t*3+k):'f'+t,m=map.get(id)||map.set(id,V()).get(id);m.addScaledVector(n,w)}}
  const L=3,op=[],on=[],ob=[],os=[];const PN=(p,q,np,o)=>o.copy(p).multiplyScalar(2).add(q).addScaledVector(np,-e.subVectors(q,p).dot(np)).multiplyScalar(1/3);
  for(let t=0;t<nt;t++){const p=[0,1,2].map(k=>V().fromArray(P,(t*3+k)*3)),nr=[0,1,2].map(k=>(map.get(cp[t]?key(t*3+k):'f'+t)||V(0,1,0)).clone().normalize()),bo=[0,1,2].map(k=>[...B.subarray((t*3+k)*3,(t*3+k)*3+3)]),sp=[0,1,2].map(k=>[...S.subarray((t*3+k)*4,(t*3+k)*4+4)]);
    const emit=(q,m,w,s)=>{op.push(q.x,q.y,q.z);on.push(m.x,m.y,m.z);ob.push(w[0],w[1],w[2]);os.push(s[0],s[1],s[2],s[3])};
    if(!cp[t]){/* eyes, brows and straps stay flat, moved out to meet the rounder surface */for(let k=0;k<3;k++)emit(p[k].addScaledVector(nr[k],sp[k][0]===7||sp[k][0]===4?.0032:.004),nr[k],bo[k],sp[k]);continue}
    const[P1,P2,P3]=p,[N1,N2,N3]=nr,b210=PN(P1,P2,N1,V()),b120=PN(P2,P1,N2,V()),b021=PN(P2,P3,N2,V()),b012=PN(P3,P2,N3,V()),b102=PN(P3,P1,N3,V()),b201=PN(P1,P3,N1,V()),E=V().add(b210).add(b120).add(b021).add(b012).add(b102).add(b201).multiplyScalar(1/6),Vv=V().add(P1).add(P2).add(P3).multiplyScalar(1/3),b111=E.clone().multiplyScalar(1.5).addScaledVector(Vv,-.5);
    const at=(i,j)=>{const u=i/L,v=j/L,w=1-u-v,q=V().addScaledVector(P1,w*w*w).addScaledVector(P2,u*u*u).addScaledVector(P3,v*v*v).addScaledVector(b210,3*w*w*u).addScaledVector(b120,3*w*u*u).addScaledVector(b201,3*w*w*v).addScaledVector(b021,3*u*u*v).addScaledVector(b102,3*w*v*v).addScaledVector(b012,3*u*v*v).addScaledVector(b111,6*w*u*v),m=V().addScaledVector(N1,w).addScaledVector(N2,u).addScaledVector(N3,v).normalize();
      const W={};[[bo[0],w],[bo[1],u],[bo[2],v]].forEach(([k,z])=>{W[k[0]]=(W[k[0]]||0)+k[2]*z;W[k[1]]=(W[k[1]]||0)+(1-k[2])*z});const t2=Object.entries(W).sort((x,y)=>y[1]-x[1]),x=t2[0],y=t2[1]||[x[0],0];return[q,m,[+x[0],+y[0],x[1]/((x[1]+y[1])||1)],[sp[0][0],sp[0][1],sp[0][2],sp[0][3]*w+sp[1][3]*u+sp[2][3]*v]]};
    for(let i=0;i<L;i++)for(let j=0;j<L-i;j++){emit(...at(i,j));emit(...at(i+1,j));emit(...at(i,j+1));if(i+j<L-1){emit(...at(i+1,j));emit(...at(i+1,j+1));emit(...at(i,j+1))}}}
  return FINE={P:new Float32Array(op),N:new Float32Array(on),B:new Float32Array(ob),S:new Float32Array(os)}}
/* how each surface answers light when people are seen up close: skin, cloth, hair, leather */
const CLOSE=`{int sl=int(vSlot+.5);vec3 vd=normalize(vViewPosition);float ndv=clamp(dot(normal,vd),0.,1.);
  #if NUM_DIR_LIGHTS>0
  float nl=dot(normal,directionalLights[0].direction);float wrap=max(0.,(nl+.45)/1.45)-max(0.,nl);
  if(sl==0)reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*wrap*vec3(.62,.20,.11);
  if(sl==4){vec3 t=normalize(vec3(viewMatrix*vec4(0.,1.,0.,0.))+normal*(efNz(vRest*vec3(260.,12.,260.))-.5)*.5);vec3 h=normalize(directionalLights[0].direction+vd);float s=sqrt(max(0.,1.-pow(dot(t,h),2.)));reflectedLight.directSpecular+=directionalLights[0].color*(pow(s,60.)*.10+pow(s,14.)*.05)*(diffuseColor.rgb+.06)*step(0.,nl);}
  #endif
  if(sl==1||sl==2||sl==5||sl==6)reflectedLight.indirectDiffuse+=diffuseColor.rgb*pow(1.-ndv,3.)*.55*(irradiance+vec3(.02));
  if(sl==0)reflectedLight.indirectDiffuse+=vec3(.30,.10,.06)*diffuseColor.rgb*pow(1.-ndv,2.2)*(irradiance+.1);}`;
const SURF=`{int sl=int(vSlot+.5);float hgt=0.,k=0.;
  if(sl==0){diffuseColor.rgb*=.93+.14*efNz(vRest*60.);hgt=efNz(vRest*900.)*.35+efNz(vRest*260.)*.4;k=.00022;}
  else if(sl==1||sl==2||sl==5){float w=efNz(vRest*vec3(26.,15.,26.))*.7+efNz(vRest*vec3(9.,22.,9.)+3.)*.6;hgt=w;k=.0075;float wv=sin(vRest.x*1500.)*sin(vRest.y*1500.);diffuseColor.rgb*=.94+.10*w+wv*.03;}
  else if(sl==4){float w=efNz(vRest*vec3(230.,9.,230.))*.6+efNz(vRest*vec3(90.,6.,90.))*.6;diffuseColor.rgb*=.55+.85*w;hgt=w;k=.0016;}
  if(k>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(hgt)*r1+dFdy(hgt)*r2)*k;normal=normalize(abs(dt)*normal-gr);}}`;
const NZ='float efHz(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float efNz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(efHz(i),efHz(i+vec3(1,0,0)),f.x),mix(efHz(i+vec3(0,1,0)),efHz(i+vec3(1,1,0)),f.x),f.y),mix(mix(efHz(i+vec3(0,0,1)),efHz(i+vec3(1,0,1)),f.x),mix(efHz(i+vec3(0,1,1)),efHz(i+vec3(1,1,1)),f.x),f.y),f.z);}';

/* ------------------------------------------------ a crowd ------------------------------------------------ */
const HEAD=`attribute vec4 aBone;attribute vec2 aPart;uniform highp sampler2D uBones;uniform sampler2D uLook;varying vec3 vCol;
 mat4 efB(float b,int r){int x=int(b+.5)*3;vec4 a=texelFetch(uBones,ivec2(x,r),0),c=texelFetch(uBones,ivec2(x+1,r),0),d=texelFetch(uBones,ivec2(x+2,r),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}`;
const BODY=`int efr=int(aBone.w+.5);float ew=aBone.z/255.;
 transformed=(efB(aBone.x,efr)*vec4(position,1.)*ew+efB(aBone.y,efr)*vec4(position,1.)*(1.-ew)).xyz;
 vCol=texelFetch(uLook,ivec2(int(aPart.x+.5),efr),0).rgb;vCol*=vCol;vCol*=mix(.55,1.,aPart.y/255.);`;
const LOOK={skin:0xd9a67c,topC:0x5b7f95,legC:0x3a4150,shoe:0x2a2a2d,hairC:0x2b211c,extra:0xb0483c,trim:0xe9e4da,top:0,legs:0,hair:0,hat:0,carry:0};
export class Crowd{
  /** looks: one entry per person. top: 0 shirt 1 jacket 2 coat; legs: 0 trousers 1 skirt 2 shorts; hair 0-5; hat 0-3; carry 0-3; colours as hex */
  constructor(looks,o={}){const sm=!!o.smooth,n=this.n=looks.length,f=figure(),Z=sm?smoothFigure():null,FP=sm?Z.P:f.attributes.position.array,FB=sm?Z.B:f.attributes.aBone.array,FS=sm?Z.S:f.attributes.aPart.array,nt=FP.length/9,pick=[];
    looks=looks.map(l=>({...LOOK,...l}));
    looks.forEach((d,i)=>{const w=[0,d.top,d.legs,d.hair,d.hat,d.carry];for(let t=0;t<nt;t++){const g=FS[t*12+1],id=FS[t*12+2];if(g<.5||(Math.abs(w[g]-id)<.5&&!(g===3&&d.hat&&d.hair===5)))pick.push(i,t)}});
    const m=pick.length/2*3,pos=new Float32Array(m*3),bn=new Uint8Array(m*4),pt=new Uint8Array(m*2),nm=sm?new Float32Array(m*3):null;let k=0;
    for(let q=0;q<pick.length;q+=2)for(let c=0;c<3;c++){const i=pick[q],v=pick[q+1]*3+c;pos.set(FP.subarray(v*3,v*3+3),k*3);if(sm)nm.set(Z.N.subarray(v*3,v*3+3),k*3);bn[k*4]=FB[v*3];bn[k*4+1]=FB[v*3+1];bn[k*4+2]=clamp(FB[v*3+2])*255;bn[k*4+3]=i;pt[k*2]=FS[v*4];pt[k*2+1]=clamp(FS[v*4+3])*255;k++}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aBone',new THREE.BufferAttribute(bn,4));g.setAttribute('aPart',new THREE.BufferAttribute(pt,2));if(sm)g.setAttribute('normal',new THREE.BufferAttribute(nm,3));g.boundingSphere=new THREE.Sphere(V(),1e6);
    this.bones=new Float32Array(N*3*4*n);this.look=new Uint8Array(8*4*n);
    this.bt=new THREE.DataTexture(this.bones,N*3,n,THREE.RGBAFormat,THREE.FloatType);this.lt=new THREE.DataTexture(this.look,8,n,THREE.RGBAFormat,THREE.UnsignedByteType);this.bt.needsUpdate=this.lt.needsUpdate=true;
    const U={uBones:{value:this.bt},uLook:{value:this.lt}};
    const patch=(m,col)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <begin_vertex>','#include <begin_vertex>\n'+BODY);if(col)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>','diffuseColor.rgb*=vCol;');if(sm&&col){s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','int efs=int(aBone.w+.5);float ews=aBone.z/255.;vec3 objectNormal=normalize(mat3(efB(aBone.x,efs))*normal*ews+mat3(efB(aBone.y,efs))*normal*(1.-ews));vSlot=aPart.x;vRest=position;').replace('varying vec3 vCol;','varying vec3 vCol;varying float vSlot;varying vec3 vRest;');
        s.fragmentShader=s.fragmentShader.replace('varying vec3 vCol;','varying vec3 vCol;varying float vSlot;varying vec3 vRest;'+NZ).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+SURF).replace('#include <roughnessmap_fragment>','int efq=int(vSlot+.5);float roughnessFactor=efq==0?.52:efq==4?.46:efq==3?.40:efq==7?.08:.88;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+CLOSE)}
      o.patch&&col&&o.patch(s)};m.customProgramCacheKey=()=>'people'+(col?1:0)+(sm?'S':'')+(o.key||'');return m};
    this.mat=patch(new THREE.MeshStandardMaterial({flatShading:!sm,roughness:.82,envMapIntensity:o.env??1}),true);
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),false);
    const c=new THREE.Color();looks.forEach((d,i)=>[d.skin,d.topC,d.legC,d.shoe,d.hairC,d.extra,d.trim,0x17120f].forEach((h,j)=>{c.set(h);const q=(i*8+j)*4;this.look[q]=Math.sqrt(c.r)*255;this.look[q+1]=Math.sqrt(c.g)*255;this.look[q+2]=Math.sqrt(c.b)*255;this.look[q+3]=255}))}
  bone(i,b,p,q,s=1){const o=(i*N+b)*12,B=this.bones,x=q.x,y=q.y,z=q.z,w=q.w,pv=PIV[b],m00=(1-2*(y*y+z*z))*s,m01=2*(x*y-z*w)*s,m02=2*(x*z+y*w)*s,m10=2*(x*y+z*w)*s,m11=(1-2*(x*x+z*z))*s,m12=2*(y*z-x*w)*s,m20=2*(x*z-y*w)*s,m21=2*(y*z+x*w)*s,m22=(1-2*(x*x+y*y))*s;
    B[o]=m00;B[o+1]=m01;B[o+2]=m02;B[o+3]=p.x-(m00*pv.x+m01*pv.y+m02*pv.z);B[o+4]=m10;B[o+5]=m11;B[o+6]=m12;B[o+7]=p.y-(m10*pv.x+m11*pv.y+m12*pv.z);B[o+8]=m20;B[o+9]=m21;B[o+10]=m22;B[o+11]=p.z-(m20*pv.x+m21*pv.y+m22*pv.z)}
  hide(i){this.bones.fill(0,i*N*12,(i+1)*N*12);for(let b=0;b<N;b++)this.bones[(i*N+b)*12+7]=-9999}
  flush(){this.bt.needsUpdate=true}
  /** Pose from angles. at: world position; h: heading; s: size; P: see STILL */
  set(i,x,y,z,h,s,P,headScale=1){
    q0.setFromAxisAngle(Yv,h);const R=(b,parent,pq,rx,ry,rz,out)=>{E.set(rx,ry,rz,'YXZ');out.copy(pq).multiply(qe.setFromEuler(E));return out};
    p0.set(P.sx*s,(P.y+PIV[0].y)*s,P.sz*s).applyQuaternion(q0);p0.x+=x;p0.y+=y;p0.z+=z;R(0,0,q0,P.hip[0],P.hip[1],P.hip[2],qh);this.bone(i,0,p0,qh,s);
    const from=(a,b,pa,qa,out)=>out.copy(PIV[b]).sub(PIV[a]).multiplyScalar(s).applyQuaternion(qa).add(pa);
    from(0,1,p0,qh,p1);R(1,0,qh,P.spine[0],P.spine[1],P.spine[2],qs);this.bone(i,1,p1,qs,s);from(1,2,p1,qs,p2);R(2,1,qs,P.chest[0],P.chest[1],P.chest[2],qc);this.bone(i,2,p2,qc,s);
    from(2,3,p2,qc,p3);R(3,2,qc,P.head[0],P.head[1],P.head[2],qt);this.bone(i,3,p3,qt,s*headScale);
    for(let k=0;k<2;k++){const u=k?7:4,g=k?-1:1,A=P.arm[k];from(2,u,p2,qc,p3);R(0,0,qc,A[0],A[1]*g,A[2]*g,qt);this.bone(i,u,p3,qt,s);from(u,u+1,p3,qt,p4);R(0,0,qt,-A[3],0,0,qk);this.bone(i,u+1,p4,qk,s);from(u+1,u+2,p4,qk,p3);R(0,0,qk,A[4]||0,0,0,qt);this.bone(i,u+2,p3,qt,s);
      const t=k?13:10,L=P.leg[k];from(0,t,p0,qh,p3);R(0,0,qh,-L[0],(L[4]||0)*g,L[1]*g,qt);this.bone(i,t,p3,qt,s);from(t,t+1,p3,qt,p4);R(0,0,qt,L[2],0,0,qk);this.bone(i,t+1,p4,qk,s);from(t+1,t+2,p4,qk,p3);R(0,0,qk,L[3],0,0,qt);this.bone(i,t+2,p3,qt,s)}}
  /** Pose from joint positions, for hand-made choreography. J: hip chest head ls le lh rs re rh lp lk lf rp rk rf, standing along +x. */
  joints(i,J,m){m.decompose(p0,q0,pv);const s=pv.x;q0.multiply(FACE);const W=(k,o)=>o.copy(J[k]).applyMatrix4(m);
    W('hip',p1);W('chest',p2);W('ls',p3);W('rs',p4);ax.copy(p3).sub(p4).normalize();ay.copy(p2).sub(p1).normalize();az.crossVectors(ax,ay).normalize();ax.crossVectors(ay,az);qc.setFromRotationMatrix(mb.makeBasis(ax,ay,az));
    W('lp',p3);W('rp',p4);ax.copy(p3).sub(p4).normalize();ay.set(0,1,0).lerp(pv.copy(p2).sub(p1).normalize(),.5).normalize();az.crossVectors(ax,ay).normalize();ay.crossVectors(az,ax);qh.setFromRotationMatrix(mb.makeBasis(ax,ay,az));
    p0.copy(p3).add(p4).multiplyScalar(.5);p0.y+=.03*s;this.bone(i,0,p0,qh,s);qs.copy(qh).slerp(qc,.5);pv.set(0,.11*s,0).applyQuaternion(qh).add(p0);this.bone(i,1,pv,qs,s);
    W('ls',p3);W('rs',p4);p2.copy(p3).add(p4).multiplyScalar(.5);pv.set(0,-.2*s,0).applyQuaternion(qc).add(p2);this.bone(i,2,pv,qc,s);
    const nk=V().set(0,.27*s,0).applyQuaternion(qc).add(pv);W('head',p3);ay.copy(p3).sub(nk).normalize();ax.set(1,0,0).applyQuaternion(qc);az.crossVectors(ax,ay).normalize();ax.crossVectors(ay,az);qt.setFromRotationMatrix(mb.makeBasis(ax,ay,az));if(J.look)qt.multiply(J.look);this.bone(i,3,nk,qt,s);
    for(let k=0;k<2;k++){const c=k?'r':'l',limb=(b,a,z,ref)=>{W(a,p3);W(z,p4);pv.copy(p4).sub(p3).normalize();ay.copy(pv).negate();ax.set(1,0,0).applyQuaternion(ref);az.crossVectors(ax,ay).normalize();if(az.lengthSq()<.01)az.set(0,0,1).applyQuaternion(ref);ax.crossVectors(ay,az);qt.setFromRotationMatrix(mb.makeBasis(ax,ay,az));this.bone(i,b,p3,qt,s);return qt};
      const u=k?7:4;limb(u,c+'s',c+'e',qc);limb(u+1,c+'e',c+'h',qc);qk.copy(qt);W(c+'h',p3);p3.addScaledVector(pv,.0);this.bone(i,u+2,p3,qk,s);
      const t=k?13:10;limb(t,c+'p',c+'k',qh);limb(t+1,c+'k',c+'f',qh);W(c+'f',p3);p3.y+=.025*s;this.bone(i,t+2,p3,q0,s)}}
}
const Yv=V(0,1,0),FACE=Qn().setFromAxisAngle(Yv,Math.PI/2),E=new THREE.Euler(),mb=new THREE.Matrix4(),q0=Qn(),qe=Qn(),qh=Qn(),qs=Qn(),qc=Qn(),qt=Qn(),qk=Qn(),p0=V(),p1=V(),p2=V(),p3=V(),p4=V(),pv=V(),ax=V(),ay=V(),az=V();

/* ------------------------------------------------ poses ------------------------------------------------ */
/* rotations in radians. arm: [swing forward(-)/back(+), twist, away from body, elbow, wrist]; leg: [forward, out, knee, ankle] */
export const still=()=>({y:0,sx:0,sz:0,hip:[0,0,0],spine:[0,0,0],chest:[0,0,0],head:[0,0,0],arm:[[0,0,.06,.12,0],[0,0,.06,.12,0]],leg:[[0,.02,0,0],[0,.02,0,0]]});
export function blend(a,b,k,o=still()){for(const key in o){const u=a[key],v=b[key];if(typeof u==='number')o[key]=lerp(u,v,k);else for(let i=0;i<u.length;i++)if(typeof u[i]==='number')o[key][i]=lerp(u[i],v[i],k);else for(let j=0;j<u[i].length;j++)o[key][i][j]=lerp(u[i][j],v[i][j]??0,k)}return o}
/** ph: phase, one full stride per 2pi. run 0..1 goes from stroll to jog. */
export function walk(ph,run=0,o=still()){const s=Math.sin(ph),c=Math.cos(ph),A=lerp(.46,.72,run);
  o.y=lerp(-.012,-.05,run)+Math.abs(Math.cos(ph))*lerp(.022,.055,run)-.012;o.sz=0;o.hip=[lerp(.02,.10,run),s*.10,c*.03];o.spine=[lerp(.02,.08,run),-s*.10,-c*.02];o.chest=[.02,-s*.12,-c*.015];o.head=[-.05-run*.1,s*.09,0];
  for(let k=0;k<2;k++){const g=k?-1:1,x=s*g,y=c*g;o.leg[k]=[x*A+.06+run*.12,.01,Math.max(0,y)*lerp(.85,1.5,run)+Math.max(0,-x)*lerp(.12,.35,run)+.06+run*.12,clamp(-x*.35-Math.max(0,-y)*.0-(x<-.6?.35:0)+.05,-.6,.35)];o.arm[k]=[x*lerp(.42,.85,run),0,.07+run*.08,lerp(.25,1.45,run)+Math.max(0,-x)*.25,0]}return o}
export function idle(t,o=still()){const a=Math.sin(t*.7),b=Math.sin(t*.43+1);o.y=-.004;o.sx=a*.012;o.hip=[0,b*.05,a*.035];o.spine=[Math.sin(t*1.6)*.008,-b*.03,-a*.03];o.chest=[Math.sin(t*1.6)*.012,b*.04,-a*.01];o.head=[Math.sin(t*.31)*.06,Math.sin(t*.27)*.45,0];o.leg=[[.02,.05-a*.02,.05+Math.max(0,a)*.10,-.05],[.0,.05+a*.02,.05+Math.max(0,-a)*.10,-.03]];o.arm=[[.02+a*.02,0,.08,.20,0],[.02-a*.02,0,.08,.22,0]];return o}
/** Looking up at the sky; up: how far to lift the head, kind picks a gesture: 0 shade eyes, 1 point, 2 wave both arms, 3 film with a phone */
export function gaze(t,kind,up,o=still()){idle(t,o);o.spine[0]=-.06;o.chest[0]=-.12;o.head=[-up*.75,Math.sin(t*.5)*.08,0];
  if(kind===0)o.arm[0]=[-1.75,.55,.35,2.15,0];else if(kind===1)o.arm[0]=[-2.1-Math.sin(t*3)*.05,0,.18,.10,0];
  else if(kind===2){for(let k=0;k<2;k++)o.arm[k]=[-2.75,0,.35+Math.sin(t*9+k*.6)*.28,.25,0];o.y=Math.abs(Math.sin(t*4.5))*.07;o.leg[0][2]=o.leg[1][2]=.15}
  else{o.arm[0]=[-1.45,.25,.0,.95,0];o.arm[1]=[-1.45,.25,.0,.95,0]}return o}
/** Moved: hands to the heart, a small skip */
export function smitten(t,o=still()){idle(t,o);const j=Math.max(0,Math.sin(t*7));o.y=j*.12;o.head=[-.35,0,Math.sin(t*3.5)*.16];o.chest=[-.1,Math.sin(t*3.5)*.12,0];o.arm=[[-.75,.75,.12,2.0,0],[-.75,.75,.12,2.0,0]];o.leg=[[.05,.03,.18*(1-j),-.1],[.05,.03,.18*(1-j)+j*.6,-.1]];return o}
