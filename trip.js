/* The seventy days as one journey. Scrolling moves time forward: a piece of the visitor leaves the clinic, grows, travels and is eaten.
   This file keeps the time. It knows nothing about 3D: the scenes in site3d.js ask it what time it is and whether they are on show. */
const $=s=>document.querySelector(s),root=$('#how'),box=$('.trip-stage'),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},damp=(k,dt)=>1-Math.exp(-k*dt);
/* one line per caption: scene, the part of that scene's film it covers and how far it may run on while you wait (or the state of the lab), height in screens, seconds when it plays by itself */
const S=[['clinic',[.6,4.2],.7,5],['clinic',[4.4,8.5],.7,5.5],['clinic',[9.1,17.2],1.0,9],['clinic',[17.4,26.6],.95,10],
  /* each of these shows two states of the lab, and changes over at this point */['lab',.40,.95,8],['lab',.58,1.15,11],['lab',.46,1.0,10],
  ['globe',null,1.0,8],
  ['feed',[.9,7.3],.7,7],['feed',[7.5,18.5],1.05,11],['feed',[19.15,29.4],1.3,13],['feed',[29.6,30.8,31.5],.75,5]];
const N=S.length,CUM=[0];S.forEach(s=>CUM.push(CUM.at(-1)+s[2]));const ALL=CUM[N],LAB=4,GLOBE=7,FIELD=8,TOOK=16.3;
/* where one scene gives way to the next. The dot is always the piece itself: the lab opens out of the cold box, closes into the station, and the station opens into the field. */
const CUT=[{at:LAB,a:'clinic',b:'lab',open:true,spot:'clinic'},{at:GLOBE,a:'lab',b:'globe',open:false,spot:'globe'},{at:FIELD,a:'globe',b:'feed',open:true,spot:'globe'}],HALF=.17;
const first={clinic:0,lab:LAB,globe:GLOBE,feed:FIELD},layers={};document.querySelectorAll('.tl').forEach(e=>layers[e.dataset.l]=e);
export const trip={on:false,pos:0,f:0,stage:0,zoom:1,clock:{clinic:S[0][1][0],feed:S[FIELD][1][0]},spot:{clinic:[.6,.45],globe:[.5,.4]},active:new Set(['clinic']),lead:'clinic',up:false,jobs:{},
  has:id=>id in first||id==='clinic3d'||id==='feed3d'||id==='lab3d',want(id,f){this.jobs[id.replace('3d','')]=f},
  shows(id){return this.active.has(id)},go(i,f=.3){jump(i+f);keep=-1},
  /** Builds a scene now, for somebody who needs it before the journey does. */
  need(id){const g=this.jobs[id];if(g){delete this.jobs[id];g()}},
  /** Plays the rest of the journey for one donor, from the lab to their own feather. */
  follow(n){measure();jump(0);after=n?1:0;setTimeout(()=>{keep=-1;playing=true;play.textContent='Pause'},350)}};
window.efTrip=trip;
let after=0,unit=1,raf=0,last=0,p=null,cap=-1,moved=0,idle=0,playing=false,yAt=0,keep=-1;
const says=[...document.querySelectorAll('.trip-say>li')],ring=$('.trip-ring circle'),side=$('#sdetail'),read={no:$('.tr-no'),amt:$('.tr-amt'),of:$('.tr-of'),at:$('.tr-at')},dot=$('.trip-line i'),legs=[...document.querySelectorAll('.trip-line button[data-to]')],play=$('#tripplay');
const measure=()=>{unit=box.offsetHeight||1;root.style.height=Math.round((ALL+1)*unit)+'px';$('#process').style.top=yOf(LAB+.3)+'px';$('#stations').style.top=yOf(GLOBE+.75)+'px'};
const yOf=q=>{const i=clamp(Math.floor(q),0,N-1);return Math.round((CUM[i]+(q-i)*S[i][2])*unit)},top=()=>root.getBoundingClientRect().top-(parseFloat(getComputedStyle(box).top)||0);
const jump=q=>scrollTo({top:scrollY+top()+yOf(q),behavior:'instant'});
function where(){const y=clamp(-top()/unit,0,ALL);let i=0;while(i<N-1&&y>=CUM[i+1])i++;return i+clamp((y-CUM[i])/S[i][2],0,.9999)}

/* ---- the readout: what day it is, where the piece is, and how much of you there is ---- */
const put=(e,t)=>{if(e&&e.textContent!==t)e.textContent=t},W0=2e-5,weigh=kg=>kg<.001?Math.round(kg*1e6)+' mg':kg<1?Math.round(kg*1000)+' g':(kg<10?(Math.round(kg*10)/10).toString():Math.round(kg))+' kg',grow=(a,b,f)=>a*Math.pow(b/a,f);
function readout(i,f){const st=(window.efStations||[])[window.efStation??3],city=st?st.n:'the station',d=(a,b)=>'Day '+Math.floor(lerp(a,b,f)+1e-6);let amt='20 mg',of='of you',at='';
  if(i<LAB){const t=trip.clock.clinic;if(t<TOOK){amt='All';at='Day 1, at the clinic'}else at=t<25?'Day 1, at the clinic':'Day 1, with the courier, 4 °C'}
  else if(i<GLOBE){const m=S[i][1],b=f>=m,g=b?(f-m)/(1-m):f/m,e=(x,y)=>'Day '+Math.floor(lerp(x,y,g)+1e-6);/* g: how far through this half */
    if(i===LAB)at=b?e(2,5)+', in the lab, 37 °C':e(1,2)+', on the road, 4 °C';
    else if(i===LAB+1){amt=weigh(b?grow(2,160,smooth(0,.9,g)):grow(W0,2,g));at=b?e(40,55)+', in your tank, 37 °C':e(5,40)+', in the lab, 37 °C'}
    else{amt='160 kg';if(b)of='of you, in 214 meals';at=b?e(65,70)+', packed, 4 °C':e(55,65)+', in the lab, 37 °C'}}
  else if(i===GLOBE){amt='160 kg';of='of you, in 214 meals';at='Day 70, leaving for '+city}
  else{amt='3 kg';of='of you, in 4 meals';at='Day 71, '+city;
    if(i===N-2&&trip.clock.feed>21.8){const k=clamp((trip.clock.feed-24)/5.2);amt=weigh(lerp(3,2.1,k));of='of you left on the grass'}
    if(i===N-1){amt='900 g';of='of you, in the air';at='Day 71, above '+city}}
  put(read.amt,amt);put(read.of,of);put(read.at,at);const F=window.efOne;
  put(read.no,F&&F.ticket?'Donor '+F.ticket.no+', you':'Next donor')}

/* ---- which scene is on show, and the round window between two of them ---- */
function stage(q){const i=Math.floor(q),A=new Set([S[i][0]]);let u=0,cut=null;for(const c of CUT)if(Math.abs(q-c.at)<HALF){cut=c;u=smooth(-HALF,HALF,q-c.at);A.add(c.a);A.add(c.b)}else if(Math.abs(q-c.at)<HALF+.16)A.add(q<c.at?c.b:c.a);
  trip.active=A;trip.lead=cut?(u>.35?cut.b:cut.a):S[i][0];const over=cut&&(cut.open?cut.b:cut.a);
  for(const id in layers){const e=layers[id],on=id===S[i][0]||cut&&(id===cut.a||id===cut.b);e.classList.toggle('on',!!on);e.style.zIndex=id===over?2:1;if(id!==over&&e.style.clipPath)e.style.clipPath=''}
  if(cut){const e=layers[over],w=e.clientWidth,h=e.clientHeight,[sx,sy]=trip.spot[cut.spot],k=cut.open?u:1-u,/* it starts on the piece and settles in the middle */x=lerp(clamp(sx,.06,.94),.5,smooth(0,.8,k))*w,y=lerp(clamp(sy,.1,.8),.42,smooth(0,.8,k))*h,R=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+4,r=3+R*k*k;
    e.style.clipPath=`circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;ring.setAttribute('cx',x);ring.setAttribute('cy',y);ring.setAttribute('r',r);ring.style.opacity=1-smooth(.55,1,k)}else ring.style.opacity=0}

/* ---- each film runs on by itself while you wait, never past the end of its caption, and never behind the scroll ---- */
function clocks(q,dt){const i=Math.floor(q),f=q-i;for(const id of['clinic','feed']){let t=trip.clock[id],lo,hi;const s=S[i];
    if(s[0]===id){lo=lerp(s[1][0],s[1][1],f);hi=trip.up?lo:s[1].at(-1)}else if(i<first[id])lo=hi=S[first[id]][1][0];else lo=hi=S[id==='clinic'?LAB-1:N-1][1][1];
    if(t<lo)t+=Math.min(lo-t,Math.max(dt,(lo-t)*damp(6,dt)));else if(t>hi+.001)t-=(t-hi)*damp(6,dt);else t+=dt*clamp((hi-t)/(i===N-2?7:2.4),0,1);/* the meal is long: it slows down early */
    trip.clock[id]=t}}
const snap=q=>{const i=Math.floor(q),f=q-i;for(const id of['clinic','feed'])trip.clock[id]=S[i][0]===id?lerp(S[i][1][0],S[i][1][1],f):i<first[id]?S[first[id]][1][0]:S[id==='clinic'?LAB-1:N-1][1][1]};

function frame(now){raf=trip.on?requestAnimationFrame(frame):0;const dt=Math.min(.1,(now-last)/1000||.016);last=now;if(document.hidden||document.documentElement.style.overflow==='hidden')return;
  if(playing){const i=Math.floor(trip.pos),s=S[i];keep=(keep<0?scrollY:keep)+s[2]*unit/s[3]*dt;if(-top()>=ALL*unit-2){stop();if(after){document.getElementById('track').scrollIntoView({behavior:'smooth'});after=0}}else scrollTo({top:keep,behavior:'instant'})}
  const q=where();if(q!==trip.pos){trip.up=q<trip.pos;moved=now}else if(now-moved>260)trip.up=false;trip.pos=q;
  if(p===null||Math.abs(q-p)>1.3){p=q;snap(q)}else p+=(q-p)*damp(11,dt);p=clamp(p,0,N-.0001);
  const i=Math.floor(p),f=p-i;trip.i=i;trip.f=f;{const j=clamp(i-LAB,0,2),m=S[LAB+j][1],b=i>LAB+2||i===LAB+j&&f>=m;trip.stage=i<LAB?0:j*2+(b?1:0);trip.grow=trip.stage===2?clamp(f/m):1}trip.zoom=i<GLOBE?1:i>GLOBE?3.7:lerp(1,3.7,smooth(.16,.62,f));clocks(p,dt);stage(p);
  /* captions step aside for the change */
  const show=(f<.05&&i>0)||(f>.95&&i<N-1)?-1:i;if(show!==cap){cap=show;says.forEach((e,k)=>{e.classList.toggle('on',k===show);e.inert=k!==show})}
  side.classList.toggle('on',i===GLOBE&&f>.30&&f<.95);side.inert=!side.classList.contains('on');readout(i,f);
  const k=(CUM[i]+f*S[i][2])/ALL;dot.style.left=(k*100).toFixed(2)+'%';legs.forEach((b,j)=>b.classList.toggle('on',i>=+b.dataset.to&&(j===legs.length-1||i<+legs[j+1].dataset.to)));
  /* scenes are built just before they are needed, or while nobody is scrolling */
  const near=Object.keys(trip.jobs).find(id=>i>=first[id]-2&&i<=first[id]+6)||(now-moved>450&&now-idle>900&&now-t0>1800&&!playing&&Object.keys(trip.jobs)[0]);if(near){idle=now;const g=trip.jobs[near];delete trip.jobs[near];g()}}
/* the first scene is built while the reader is at the end of the landing page, so that it is there when they ask for it */
new IntersectionObserver((e,io)=>{if(e.some(x=>x.isIntersecting)){io.disconnect();trip.need('clinic')}},{rootMargin:'60% 0px'}).observe($('.next'));
let t0=0;new IntersectionObserver(e=>{trip.on=e.at(-1).isIntersecting;if(trip.on&&!raf){measure();last=t0=performance.now();p=null;raf=requestAnimationFrame(frame)}if(!trip.on)stop()},{rootMargin:'200px 0px'}).observe(root);
new ResizeObserver(()=>{if(!box.offsetHeight||box.offsetHeight===unit)return;const q=trip.on?where():0,inside=trip.on&&top()<0&&-top()<ALL*unit;measure();if(inside)jump(q)}).observe(box);

/* ---- play it through ---- */
function stop(){if(!playing)return;playing=false;play.textContent='Play'}
play.addEventListener('click',()=>{if(playing)return stop();if(trip.pos>N-.05)jump(0);playing=true;keep=-1;play.textContent='Pause'});
for(const n of['wheel','touchstart'])addEventListener(n,stop,{passive:true});addEventListener('keydown',e=>{if(/^(Arrow|Page|Home|End| )/.test(e.key)&&e.target!==play)stop()});
legs.forEach(b=>b.addEventListener('click',()=>{stop();jump(+b.dataset.to+(+b.dataset.to?.25:0))}));
