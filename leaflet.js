/* Eternal Flight: the leaflet. Two things to try before you book, or instead of booking.
   The pictures are printed from the same 3D as the advert (making/plates.py): one arm, and one plate for each day. */
import {quill,handOf,SAMPLE} from './quill.js';
import {printFeather,saveFeather} from './ticket.js';
import {store} from './store.js';
import {sound} from './sound.js';
const $=s=>document.querySelector(s),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const small=matchMedia('(max-width:900px)'),dpr=()=>Math.min(devicePixelRatio||1,2),near=(el,f)=>{const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:'900px 0px'});o.observe(el)};
const fitc=c=>{const w=Math.round(c.clientWidth*dpr()),h=Math.round(c.clientHeight*dpr());if(w&&(c.width!==w||c.height!==h)){c.width=w;c.height=h}return c.getContext('2d')};

/* ---------------- the arm: sign, and the feather grows on it ---------------- */
{const c=$('#armc'),pad=$('#trypad'),box=pad.parentElement,say=$('#trysay'),go=$('#trygo'),arm=new Image(),/* nine centimetres, on a forearm of twenty-three */RING=[1229,846],TIP=[1246,674];let hand=null,t0=0,raf=0,own=false,z=0,zt=0;
  /* on a phone we stand closer, and once there is something to see we lean in */
  const view=()=>{const[a,b]=small.matches?[[330,66,1170,1092],[640,262,860,802.7]]:[[138,64,1362,1089.6],[540,216,960,768]];return a.map((v,i)=>v+(b[i]-v)*z)};
  const draw=()=>{const want=hand?1:0,now=performance.now();if(z!==want){const k=smooth(0,1,(now-zt)/1100);z=want?Math.max(z,k):Math.min(z,1-k)}const g=fitc(c),[x,y,w]=view(),k=c.width/w,css=c.width/dpr()/w;if(!c.width||!arm.complete||!arm.naturalWidth)return;g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.setTransform(k,0,0,k,-x*k,-y*k);g.imageSmoothingQuality='high';g.drawImage(arm,0,0,1500,1200);
    const L=Math.hypot(TIP[0]-RING[0],TIP[1]-RING[1]),a=Math.atan2(TIP[0]-RING[0],RING[1]-TIP[1]),u=hand?clamp((now-t0-450)/1500):0;g.save();g.translate(...RING);g.rotate(a);g.strokeStyle='#161514';
    if(u>0){g.save();g.beginPath();g.rect(-200,-L*1.03*smooth(0,1,u)-6,400,L*1.03*smooth(0,1,u)+30);g.clip();quill(g,L,hand,{ring:false,bold:1.1});g.restore()}
    g.lineWidth=2.2/css*(1-z)+2.4*z;g.strokeStyle='#df2417';g.beginPath();g.arc(0,0,4.4/css*(1-z)+6.5*z,0,7);g.stroke();g.restore();
    /* what the ring is for */
    const f=Math.max(26*(1-z),13.5/css),X=x+w*(small.matches?.31*(1-z)+.10*z:.37*(1-z)+.12*z),Y=y+w*(small.matches?.23*(1-z)+.13*z:.175*(1-z)+.12*z);g.fillStyle='#df2417';g.font=`400 ${f}px "IBM Plex Mono",monospace`;g.fillText('The needle',X,Y);g.fillText('goes in here',X,Y+f*1.35);g.lineWidth=1.5/css;g.beginPath();g.moveTo(X+f*3.2,Y+f*1.9);g.quadraticCurveTo(X+f*4.4,RING[1]-70*(1-z)-20,RING[0]-9/css*(1-z)-11*z,RING[1]);g.stroke();
    if((hand&&u<1)||z!==want){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}};
  const show=(h,mine)=>{hand=h;own=mine;t0=zt=performance.now();draw();go.hidden=false;say.textContent=mine==='ticket'?'This one is yours. You signed it when you booked.':mine?'This one is yours. Any tattooist can use it today, and so can temporary tattoo paper. Nothing was booked and nothing was sent.':'This one is a sample. Sign with a mouse or a finger to get your own.'};
  arm.onload=()=>{draw();document.fonts&&document.fonts.ready.then(draw)};near(c,()=>arm.src=new URL('./plates/arm.webp',import.meta.url));addEventListener('resize',draw);
  /* the pad */
  const g=pad.getContext('2d');let last=null,pts=[],pen=0,quiet=0,hush=0;const reset=()=>{fitc(pad);g.clearRect(0,0,pad.width,pad.height);g.strokeStyle='#161514';g.lineWidth=2.4*dpr();g.lineCap=g.lineJoin='round';last=null;pts=[];pen=0;box.classList.remove('busy')};
  const at=e=>{const r=pad.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},scratch=v=>{sound.level('pen',v,.03);clearTimeout(hush);if(v)hush=setTimeout(()=>sound.level('pen',0,.06),70)};
  const line=(a,b,t)=>{const k=pad.width/pad.clientWidth;g.beginPath();g.moveTo(a[0]*k,a[1]*k);g.lineTo(b[0]*k,b[1]*k);g.stroke();const p=pts[pts.length-1],d=Math.hypot(b[0]-a[0],b[1]-a[1]);pts.push([b[0],b[1],t,pen]);if(sound.on&&d>.2)scratch(Math.min(.9,.12+d/Math.max(4,p?t-p[2]:16)*.55))};
  pad.onpointerdown=e=>{if(e.button>0)return;e.preventDefault();clearTimeout(quiet);if(!pts.length)reset();pad.setPointerCapture(e.pointerId);box.classList.add('busy');pen++;last=at(e);line(last,[last[0]+.1,last[1]],e.timeStamp)};
  pad.onpointermove=e=>{if(!last)return;const L=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const q of L.length?L:[e]){const p=at(q);line(last,p,q.timeStamp);last=p}};
  /* a signature is finished when the hand has been still for a moment */
  pad.onpointerup=pad.onpointercancel=()=>{if(!last)return;last=null;scratch(0);clearTimeout(quiet);quiet=setTimeout(()=>{const h=handOf(pts);if(h)show(h,true);else{say.textContent='That was too quick to read. Sign a little more slowly.';reset()}},700)};
  pad.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(SAMPLE,false)}};
  $('[data-tagain]').onclick=()=>{clearTimeout(quiet);reset();hand=null;own=false;zt=performance.now();go.hidden=true;say.textContent='You don’t have to book anything to try it. Nothing is sent.';draw();pad.focus({preventScroll:true})};
  $('[data-tprint]').onclick=()=>hand&&printFeather(hand);$('[data-tsave]').onclick=()=>hand&&saveFeather(hand);
  near(pad,reset);addEventListener('resize',()=>{if(!pts.length)reset()});
  /* somebody who has booked already has one */
  store.on(s=>{if(s.ticket&&(!hand||own==='ticket')&&hand!==s.ticket.hand)show(s.ticket.hand,'ticket');else if(!s.ticket&&own==='ticket')$('[data-tagain]').onclick()});
  window.efArm={show,get hand(){return hand}}}

/* ---------------- seventy-one days ---------------- */
{const box=$('#grow'),c=$('#dayc'),dial=$('#g-dial'),play=$('#g-play'),steps=[...box.querySelectorAll('.steps li')],at=steps.map(l=>+l.dataset.day),END=120,P=new Array(END+1).fill(null);box.classList.add('live');
  /* grams of you on each day: the same numbers the pictures were drawn from */
  const KG=[[1,.02],[23,8],[47,30000],[68,160000],[99,160000]],grams=d=>{let i=0;while(i<KG.length-2&&d>KG[i+1][0])i++;const[a,x]=KG[i],[b,y]=KG[i+1];return x*Math.pow(y/x,clamp((d-a)/(b-a)))};
  const two=x=>{const p=Math.pow(10,Math.max(0,Math.floor(Math.log10(x))-1));return Math.round(x/p)*p},weigh=g=>g<1?`${two(g*1000)} mg`:g<10?`${g.toFixed(1).replace('.0','')} g`:g<1000?`${two(g)} g`:g<10000?`${(g/1000).toFixed(1)} kg`:`${Math.round(g/1000)} kg`,part=g=>{const q=2/g;return q>=10?Math.round(q)+'%':q>=1?q.toFixed(1)+'%':q.toFixed(Math.min(7,1-Math.floor(Math.log10(q))))+'%'};
  let day=0,on=-1,run=0,shown=0;
  const ready=d=>P[d]&&P[d].complete&&P[d].naturalWidth,paint=()=>{let d=0;for(let k=0;k<END&&!d;k++)d=ready(day-k)?day-k:ready(day+k)?day+k:0;if(!d)return;shown=d;const g=fitc(c);if(!c.width)return;g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(P[d],0,0,c.width,c.height)};
  const get=d=>{if(P[d]||d<1||d>END)return;const i=P[d]=new Image();i.decoding='async';i.onload=()=>{if(Math.abs(d-day)<Math.abs(shown-day)||d===day||!shown)paint()};i.onerror=()=>{P[d]=null};i.src=new URL(`./plates/${d}.webp`,import.meta.url)};
  function set(d,quiet){d=clamp(Math.round(d),1,END);if(d===day)return;const up=d>day,first=!day;day=d;dial.value=d;dial.style.setProperty('--p',((d-1)/(END-1)*100).toFixed(1)+'%');get(d);paint();const g=grams(d),last=d>=105,gone=[94,97,100,103].filter(x=>d>=x).length;
    $('#g-day').textContent=last?'After':'Day '+Math.min(d,71);$('#g-kg').textContent=last?'Who can say':d>=70?214-gone+' dinners':weigh(g);$('#g-part').textContent=last?'Nobody asks':part(g);
    let i=at.length-1;while(at[i]>d)i--;if(i!==on){on=i;steps.forEach((l,k)=>{l.classList.toggle('on',k===i);l.setAttribute('aria-hidden',k!==i)});$('#g-end').classList.toggle('on',last)}
    dial.setAttribute('aria-valuetext',`${$('#g-day').textContent}, ${$('#g-kg').textContent}. ${steps[i].querySelector('h3').textContent}`);
    /* what it sounds like in there */
    if(first||quiet||!sound.on)return;if(d>70){const f=[79,82,85,88,107,110,113,116].indexOf(d);if(up&&f>=0)sound.play('flap'+(1+f%3),{g:f<4?.45:.7-.1*(f-4),pan:[.4,-.5,-.1,.5,.2,.1,0,0][f],rate:.95+Math.random()*.1});if(up&&[92,94,96,99,101].includes(d))sound.play('rip',{g:.4,rate:.85+Math.random()*.35,pan:Math.random()-.5})}else if(d>=62&&d<68)d%2||sound.play('heart',{g:.6});else if(d>1&&d<62)sound.play('bub',{g:.30,rate:(d<23?1.7-d*.03:d<38?1.0:.62)*(.92+Math.random()*.16),pan:Math.random()*.5-.25})}
  const stop=()=>{clearTimeout(run);run=0;play.textContent=day>=END?'Start again':'Let it grow'};
  /* it waits at every line, long enough to read it */
  const tick=()=>{if(day>=END)return stop();const was=on;set(day+1);const l=steps[on],read=1300+l.textContent.length*34;run=setTimeout(tick,/* on the grass you read while they move, and it waits when they have stopped */day>70?(at.includes(day+1)?read*.62:day===END?0:200):on!==was?read:95)};
  play.onclick=()=>{if(run)return stop();if(day>=END)set(1);play.textContent='Stop';run=setTimeout(tick,day===1?700:60)};dial.oninput=()=>{if(run)stop();set(+dial.value);if(!run)play.textContent=day>=END?'Start again':'Let it grow'};
  set(1,true);near(box,()=>{/* a few first, so that the dial works at once, and then the rest */const L=[1,2,8,14,20,26,32,38,44,50,58,64,70,71,76,81,86,91,97,104,109,114,120];L.forEach(get);const rest=()=>{for(let d=1;d<=END;d++)get(d)};document.readyState==='complete'?setTimeout(rest,600):addEventListener('load',()=>setTimeout(rest,600))});
  addEventListener('resize',paint);new IntersectionObserver(e=>{if(run&&!e[e.length-1].isIntersecting)stop()}).observe(box);
  window.efDays={set,get day(){return day},grams}}
