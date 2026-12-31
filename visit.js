/* Eternal Flight: the booking.
   The forms are the world of names: white paper, black type, nothing moves. Between the pages there is, for a second, the bird, one step closer each time.
   After the signature you have a body for the first time. Then one question is left: should we remember you? */
import {STATIONS,CITY,guess,clinicIn,ASK,AGREE} from './data.js';
import {store} from './store.js';
import {handOf,numberOf,quill} from './quill.js';
import {sound} from './sound.js';
import {use,fit,ticket,land,saveTicket,printTicket,calendar,googleDay} from './ticket.js';
const $=s=>document.querySelector(s),el=$('#visit'),paper=$('#paper'),page=$('#page'),stepNo=$('#v-step'),chairBox=$('#chair'),words=$('#chair-say');
const wait=ms=>new Promise(r=>setTimeout(r,ms)),pcg=document.documentElement.classList.contains('pcgame');
let B=null,open=false,run=0,base=0,room=null,roomP=null,lastFocus=null;
/* what the page gives us: the bird, somewhere to put it, and what to do when we are done */
let host={bird:()=>null,home(){},become(){},done(){}};export const connect=o=>{host=o};

/* ---------------- Back: every page of the form is one step in the browser's history ---------------- */
let unwinding=null,held=null;const nothing=()=>{},depth=()=>history.state&&history.state.bk||0;
const put=()=>{if(held===null)return;const y=held,go=()=>{if(held===y&&Math.abs(scrollY-y)>1)scrollTo({top:y,behavior:'instant'})};go();requestAnimationFrame(go);setTimeout(go,80)};
export const unwind=(n,then)=>{if(n<1){then&&then();return}unwinding=then||nothing;history.go(-n)};
/** Returns true if the step back belonged to the booking. */
export function stepped(){if(unwinding){const f=unwinding;unwinding=null;put();if(!open)held=null;f();return true}
  if(!open){if(depth()){unwind(depth());return true}return false}
  put();const n=depth()-base;if(n<1){shut();return true}
  if(B.signed)return true;B.step=n;show(n);return true}

/* ---------------- opening and closing ---------------- */
export const isOpen=()=>open;
export function openVisit(){if(open)return;lastFocus=document.activeElement;held=scrollY;open=true;run++;base=depth();
  document.documentElement.style.overflow='hidden';el.classList.add('on');el.classList.remove('chair','cut','gone');host.enter(el.querySelector('#behind'));land().catch(()=>{});document.fonts&&document.fonts.load('500 20px "IBM Plex Mono"');
  sound.level('room',.5,1.2);sound.ready('near','page1','page2','board','pen','heart');
  history.pushState({bk:1},'');
  if(store.ticket&&!(B&&B.signed&&!B.chosen)){B=fromTicket(store.ticket);use(B);return kept(false)}
  if(B&&B.signed&&!B.chosen)return choose();
  if(B&&!B.signed&&B.step>1){const n=B.step;for(let i=2;i<=n;i++)history.pushState({bk:depth()+1},'');show(n);return note('You were half way. We kept your place.','Start again',()=>{B=fresh();unwind(depth()-base-1,()=>show(1))})}
  if(over()){sheet('blank',`<h2>There are no more visits.</h2><p>The bird is still hungry.</p><p><button class="b" type="button">Close</button></p>`);page.querySelector('.b').onclick=()=>closeVisit();return}
  if(!B||B.signed)B=fresh();show(1)}
function shut(){open=false;run++;sound.level('room',0,.3);sound.level('pen',0,.05);beat(0);el.classList.remove('on','chair','cut');document.documentElement.classList.remove('printing');document.documentElement.style.overflow='';if(room)room.hold=true;page.replaceChildren();words.replaceChildren();$('#v-note').classList.remove('on');host.leave();if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true})}
export function closeVisit(then){if(!open){then&&then();return}const n=depth()-base;shut();unwind(n,then)}
$('#v-close').onclick=()=>closeVisit();$('#v-back').onclick=()=>history.back();
addEventListener('keydown',e=>{if(open&&e.key==='Escape')closeVisit()});
if(depth())unwind(depth());
let noteT=0;function note(text,label,act){const n=$('#v-note');n.innerHTML='<span></span> <button type="button" class="link"></button>';n.firstChild.textContent=text;const b=n.lastChild;b.textContent=label;b.onclick=()=>{n.classList.remove('on');act()};n.classList.add('on');clearTimeout(noteT);noteT=setTimeout(()=>n.classList.remove('on'),9000)}

/* ---------------- one booking ---------------- */
const fresh=()=>({step:1,city:guess(),day:null,time:'',name:'',no:'',ans:[null,null,null,null],stI:-1,agree:[false,false,false,false],signed:false,chosen:false});
const longDay=d=>d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric'}).replace(',',''),openDay=d=>{while(!(d.getDay()%6))d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);return d};
const late=()=>Math.max(0,...ASK.map((q,i)=>B.ans[i]!==null&&B.ans[i]!==!!q.yes?q.wait:0));
function settleDay(){B.on=openDay(new Date(2034,0,B.day+late()));B.long=longDay(B.on)}
const until=()=>Math.round((B.on-new Date().setHours(0,0,0,0))/864e5),days=n=>`${n.toLocaleString('en-US')} ${n===1?'day':'days'}`;
/* the visits are in January 2034. After that there is nothing left to book */
const over=()=>new Date()>=new Date(2034,0,9);
const ticketOf=b=>({no:b.no,n:b.n||0,k:b.k||'',on:[b.on.getFullYear(),b.on.getMonth(),b.on.getDate()],long:b.long,time:b.time,name:b.name,clinic:{n:b.clinic.n},st:STATIONS.indexOf(b.st),here:{la:b.here.la,lo:b.here.lo},hand:b.hand,sig:b.sig?b.sig.toDataURL():b.sigUrl||null});
function fromTicket(t){const b={...t,on:new Date(...t.on),st:STATIONS[t.st]||STATIONS[0],signed:true,chosen:true,sig:null,sigUrl:t.sig};if(t.sig){const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);b.sig=c};im.src=t.sig}return b}

/* your heart, while you sit in the chair. It hurries, and stops when they send you home */
let hb=0;function beat(gap){clearTimeout(hb);if(!gap)return;const f=()=>{sound.play('heart',{g:.9});gap=Math.max(.62,gap*.94);hb=setTimeout(f,gap*1e3)};f()}
/* the pen is as loud as the hand is fast */
let ink=0;const scratch=v=>{sound.level('pen',v,.03);clearTimeout(ink);if(v)ink=setTimeout(()=>sound.level('pen',0,.06),70)};

/* ---------------- the pages ---------------- */
const TITLE=['','Your visit','Before anyone eats you','Where you will be served','What you agree to','Sign'];
function sheet(cls,html,step){page.className=cls;page.innerHTML=html;paper.scrollTop=0;stepNo.textContent=step?`Step ${step} of 5`:'';$('#v-back').hidden=!(step>1);el.dataset.step=step||0;const h=page.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
const form=(n,left,right,next)=>sheet('form',`<div class="f-l"><h2>${TITLE[n]}</h2>${left}</div><form class="f-r" novalidate>${right}<div class="f-go"><button class="b" type="submit"${next?'':' disabled'}>Continue</button></div></form>`,n);
const ok=v=>{const b=page.querySelector('.f-go .b');if(b)b.disabled=!v},onNext=f=>{page.querySelector('form').onsubmit=e=>{e.preventDefault();if(!page.querySelector('.f-go .b').disabled)f()}};
function show(n){B.step=n;el.classList.remove('chair','cut');[,time,ask,station,agree,sign][n]()}
async function go(n){const me=run;$('#v-note').classList.remove('on');page.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);sound.play('page'+(1+n%2),{g:.9,pan:-.1});await cut(n-2);if(me!==run)return;history.pushState({bk:depth()+1},'');show(n);if(n===2)getRoom()}

/* a second of the bird, between two pages. It is always there, behind the paper */
async function cut(k){const b=host.bird();if(!b||!b.live||k<0||k>3)return;const me=run;b.to('near'+k);b.hold=false;const f=b.frames,t0=performance.now();while(b.frames<f+3&&performance.now()-t0<700)await wait(16);
  if(me!==run)return;if(b.frames<f+2){b.hold=true;return}
  /* the clock stops, a door opens on the wind, and shuts */sound.level('room',0,.01);const air=sound.play('near',{g:.55+k*.13,rate:1.04-k*.05});el.classList.add('cut');await new Promise(r=>{const end=()=>{clearTimeout(t);el.removeEventListener('pointerdown',end);r()},t=setTimeout(end,k===3?1500:1150);setTimeout(()=>el.addEventListener('pointerdown',end),300)});
  b.hold=true;air&&air.stop();if(open)sound.level('room',.5,.05);if(me===run)el.classList.remove('cut')}

function time(){const days=[9,10,11,12,13],T=['09:20','10:40','13:20','15:40','17:20'],shut={9:[0,3],10:[1],11:[0,2,4],12:[3],13:[1,4]};
  form(1,`<p>The first visits are in January 2034. A visit takes twenty minutes.</p>
    <p><label for="v-city">Nearest city</label><select id="v-city">${Object.entries(CITY).map(([k,c])=>`<option value="${k}">${c[0]}</option>`).join('')}</select><span id="v-clinic" class="sub"></span></p>
    <dl class="policy"><dt>No-show policy</dt><dd>If you don’t come, nothing happens. You are still remembered.</dd></dl>`,
   `<fieldset class="when"><legend>Choose a time</legend><table><thead><tr>${days.map(d=>`<th scope="col">${new Date(2034,0,d).toLocaleDateString('en-GB',{weekday:'short'})}<b>${d} Jan</b></th>`).join('')}</tr></thead><tbody>${T.map((t,i)=>`<tr>${days.map(d=>shut[d].includes(i)?'<td><span class="no" aria-label="Not available">–</span></td>':`<td><label><input type="radio" name="t" value="${d}/${t}"><span>${t}</span></label></td>`).join('')}</tr>`).join('')}</tbody></table></fieldset>
    <p class="field"><label for="v-name">Name on your ticket</label><input id="v-name" maxlength="24" autocomplete="off"><span class="sub">You can leave this empty. It stays in this browser.</span></p>`,!!B.time);
  const c=$('#v-city'),place=()=>{B.city=c.value;const q=CITY[B.city];B.here={la:q[1],lo:q[2]};B.clinic={n:clinicIn(B.city)};$('#v-clinic').textContent=`Your clinic is ${B.clinic.n}, ${q[0]}.`};c.value=B.city;c.onchange=place;place();
  $('#v-name').value=B.name;$('#v-name').oninput=e=>B.name=e.target.value.trim();
  page.querySelectorAll('[name=t]').forEach(r=>{r.checked=r.value===B.day+'/'+B.time;r.onchange=()=>{const[d,t]=r.value.split('/');B.day=+d;B.time=t;ok(true)}});
  onNext(()=>{settleDay();go(2)})}

function ask(){form(2,`<p>Some of what is in you can kill a bird. We have to ask.</p><p class="sub">Your answers stay in this window.</p>`,
   ASK.map((q,i)=>`<fieldset class="q"><legend>${q.q}</legend><p class="sub">${q.why}</p><div class="yn"><label><input type="radio" name="q${i}" value="1"><span>Yes</span></label><label><input type="radio" name="q${i}" value="0"><span>No</span></label></div><p class="hold" id="h${i}" role="status"></p></fieldset>`).join(''),B.ans.every(a=>a!==null));
  const sync=()=>{settleDay();ASK.forEach((q,i)=>{const bad=B.ans[i]!==null&&B.ans[i]!==!!q.yes;$('#h'+i).textContent=!bad?'':q.hold+(q.wait?` We moved your visit to ${B.long}.`:'')});ok(B.ans.every(a=>a!==null))};
  page.querySelectorAll('.q input').forEach(r=>{const i=+r.name[1];r.checked=B.ans[i]!==null&&B.ans[i]===(r.value==='1');r.onchange=()=>{B.ans[i]=r.value==='1';sync()}});sync();onNext(()=>go(3))}

function station(){form(3,`<p>You will be left on the grass at one of six feeding stations. The birds come down when everyone has gone.</p>`,
   `<fieldset class="where"><legend class="sr">Feeding station</legend>${STATIONS.map((s,i)=>`<label><input type="radio" name="s" value="${i}"><span><b>${s.n}</b><i>${s.c}</i><i>${s.sp}</i><i>${s.season}</i></span></label>`).join('')}</fieldset><p class="sub" id="v-st" role="status">&nbsp;</p>`,B.stI>=0);
  const sync=()=>{if(B.stI>=0){B.st=STATIONS[B.stI];$('#v-st').textContent=B.st.note;ok(true)}};
  page.querySelectorAll('[name=s]').forEach(r=>{r.checked=+r.value===B.stI;r.onchange=()=>{B.stI=+r.value;sync()}});sync();onNext(()=>go(4))}

function agree(){form(4,`<p>Please read each line before you tick it.</p>`,
   `<fieldset class="agree"><legend class="sr">What you agree to</legend>${AGREE.map((a,i)=>`<label><input type="checkbox" value="${i}"><span>${a}</span></label>`).join('')}</fieldset>`,B.agree.every(Boolean));
  page.querySelectorAll('.agree input').forEach(c=>{c.checked=B.agree[+c.value];c.onchange=()=>{B.agree[+c.value]=c.checked;ok(B.agree.every(Boolean))}});onNext(()=>go(5))}

/* the signature. How fast and how steadily the hand moves becomes the drawing on the ticket */
function sign(){const touch=matchMedia('(pointer:coarse)').matches;getRoom();
  sheet('form',`<div class="f-l"><h2>${TITLE[5]}</h2><p>${B.long}, ${B.time}<br>${B.clinic.n}<br>To be served at ${B.st.n}</p><p class="sub">Nothing has been sent. Your signature stays in this browser.</p></div>
   <div class="f-r"><div class="pad"><canvas id="pad" tabindex="0" aria-label="Signature box. You can also draw with the arrow keys."></canvas></div><p class="sub" id="pad-say" role="status">Sign with your ${touch?'finger':'mouse'}. The way your hand moves becomes a feather. It goes on your ticket, and on your arm if you like. The ring at its foot stays empty, so that we know where to put the needle.</p><canvas id="s-quill" aria-hidden="true"></canvas>
   <div class="f-go"><button class="b" id="s-ok" type="button" disabled>Sign and sit down</button><button class="link" id="s-clear" type="button">Clear</button><button class="link" id="s-no" type="button">I’d rather not</button></div></div>`,5);
  const fe=$('#s-quill'),feather=h=>{const k=Math.min(devicePixelRatio||1,2),c=fe.getContext('2d');fe.width=fe.clientWidth*k;fe.height=fe.clientHeight*k;if(!fe.width)return;const L=Math.min(fe.width*.93,fe.height*3.5);c.translate(14*k,fe.height*.42);c.rotate(Math.PI/2);c.strokeStyle='#161514';if(h)quill(c,L,h,{ring:false,bold:1.15});c.strokeStyle='#df2417';c.lineWidth=2*k;c.beginPath();c.arc(0,0,5.5*k,0,7);c.stroke()};
  const cv=$('#pad'),g=cv.getContext('2d'),good=$('#s-ok'),dpr=Math.min(devicePixelRatio||1,2);let last=null,len=0,pen=0,pts=[],box,key=null;
  const reset=()=>{cv.width=cv.clientWidth*dpr;cv.height=cv.clientHeight*dpr;g.strokeStyle='#161514';g.lineWidth=2.6*dpr;g.lineCap=g.lineJoin='round';last=null;len=pen=0;pts=[];key=null;box=[1e9,1e9,0,0];good.disabled=true;feather(null)};
  const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
  const line=(a,b,t)=>{g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();pts.push([b[0]/dpr,b[1]/dpr,t,pen]);for(const[x,y]of[a,b])box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)];const step=Math.hypot(b[0]-a[0],b[1]-a[1])/dpr;len+=step;if(sound.on&&step>.2){const p=pts[pts.length-2],dt=p?Math.max(4,t-p[2]):16;scratch(Math.min(.9,.12+step/dt*.55))}good.disabled=len<60||pts.length<8};
  cv.onpointerdown=e=>{if(B.signed||e.button>0)return;e.preventDefault();cv.setPointerCapture(e.pointerId);pen++;last=at(e);line(last,[last[0]+.1,last[1]],e.timeStamp)};
  cv.onpointermove=e=>{if(!last||B.signed)return;const L=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const q of L.length?L:[e]){const p=at(q);line(last,p,q.timeStamp);last=p}};
  cv.onpointerup=cv.onpointercancel=()=>{last=null;scratch(0);feather(handOf(pts))};
  cv.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||B.signed)return;e.preventDefault();if(!key){key=[cv.width*.2,cv.height*.5];pen++}const b=[Math.max(8,Math.min(cv.width-8,key[0]+d[0]*9*dpr)),Math.max(8,Math.min(cv.height-8,key[1]+d[1]*9*dpr))];line(key,b,e.timeStamp);key=b;feather(handOf(pts))};
  good.onclick=()=>{if(B.signed)return;const hand=handOf(pts);if(!hand){$('#pad-say').textContent='That was too quick to read. Clear it and sign a little more slowly.';return}B.signed=true;
    const p=8*dpr,x=Math.max(0,box[0]-p),y=Math.max(0,box[1]-p),w=Math.min(cv.width,box[2]+p)-x,h=Math.min(cv.height,box[3]+p)-y;B.sig=document.createElement('canvas');B.sig.width=w;B.sig.height=h;B.sig.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h);B.hand=hand;B.no=numberOf(hand);use(B);
    /* from here Back only closes the window */unwind(depth()-base-1,chair)};
  $('#s-clear').onclick=reset;$('#s-no').onclick=refuse;reset();cv.focus({preventScroll:true})}
function refuse(){B=fresh();unwind(depth()-base-1);sheet('blank',`<h2>You keep all of you.</h2><p>Nothing is booked, and nothing was kept.</p><p><button class="b" type="button">Close</button></p>`);page.querySelector('.b').onclick=()=>closeVisit()}

/* ---------------- the chair ---------------- */
const getRoom=()=>roomP||(roomP=wait(250).then(()=>import('./clinic.js')).then(m=>room=m.clinic(chairBox)).catch(e=>{console.warn(e);return null}));
async function chair(){const me=run;stepNo.textContent='';$('#v-back').hidden=true;words.replaceChildren();words.classList.remove('on');el.classList.add('chair');
  const r=await Promise.race([getRoom(),wait(9000)]);if(me!==run)return;
  if(r){const t0=performance.now();while(!r.view.ready&&performance.now()-t0<12000)await wait(60);if(me!==run)return;r.run();r.hold=false;beat(1.05);await Promise.race([new Promise(f=>r.ended=f),wait(45000)]);if(me!==run)return;beat(0);r.talk('Not today')}else await wait(900);
  words.innerHTML=`<h2>“Not today.”</h2><p>“Your visit is on ${B.long}, at ${B.time}. We’ll be ready for you.”</p><p><button class="b dark" type="button">All right</button></p>`;words.classList.add('on');const b=words.querySelector('button');b.focus({preventScroll:true});b.onclick=()=>{if(room)room.hold=true;el.classList.remove('chair');choose()}}

/* ---------------- the question ---------------- */
function choose(){const row=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`;
  sheet('choose',`<h2>Do you want to be remembered?</h2><p class="lead">You agreed that you are doing this for the bird. It gets 214 meals either way.</p>
   <table><colgroup><col><col></colgroup><tbody>${row(`Your number, <span>${B.no}</span>`,'Nothing')}${row('Your ticket','')}${row('A feather for your arm','')}${row('A day in your calendar','')}${row('A place on the board','')}</tbody><tfoot>${row('214 meals for the bird','214 meals for the bird')}</tfoot></table>
   <div class="two"><button type="button" class="b" id="c-yes">Remember me</button><button type="button" class="b" id="c-no">Forget me</button></div>
   <div class="two sub"><p>We keep your number, the time, your station and how your hand moved. We don’t keep your name, your signature or your answers.</p><p>We delete everything and add one to a count. It can’t be undone.</p></div><p class="err" role="alert"></p>`);
  $('#c-yes').onclick=remember;$('#c-no').onclick=()=>forget()}
const busy=v=>page.querySelectorAll('button').forEach(b=>b.disabled=v),fail=e=>{console.warn(e);busy(false);const p=page.querySelector('.err');if(p)p.textContent=e.status===429?'Too many visits came from your network just now. Please try again in an hour.':'We couldn’t reach the site. Please try again.'};
async function remember(){const me=run,b=B;busy(true);try{const r=await store.remember({s:STATIONS.indexOf(b.st),...b.hand});b.n=r.feather.n;b.k=r.key;b.chosen=true;host.remembered(r.feather);store.keep(ticketOf(b));sound.play('board',{g:.9});if(me===run)kept(true)}catch(e){if(me===run)fail(e)}}
/* nothing is left: not here, not in this browser */
async function forget(){const me=run,t=store.ticket;busy(true);try{const r=await store.forget(t);store.keep(null);B=null;use(null);/* even the clock */sound.level('room',0,.01);host.forgotten&&host.forgotten();if(me!==run)return;
    el.classList.add('gone');stepNo.textContent='';await wait(1100);if(me!==run)return;
    sheet('nobody',`<h2>Nobody will ever know you did this.</h2><p class="you">Except you.</p><p class="sub count">${r.forgotten>1?`You are one of ${r.forgotten.toLocaleString('en-US')} people we have forgotten. We can’t say which.`:'You are the first person we have forgotten.'}</p><p class="count"><button class="link" type="button">Close</button></p>`);page.querySelector('button').onclick=()=>closeVisit()}catch(e){if(me===run)fail(e)}}

/* ---------------- remembered ---------------- */
function kept(now){const phone=matchMedia('(pointer:coarse)').matches,me=run;
  /* before the day, on the day, and after it */const left=until();if(left===0&&store.ticket&&!store.ticket.came)store.keep({...store.ticket,came:true});
  const[head,text]=left>0?[now?'We will remember you.':'We remember you.',`<p>${B.long}, ${B.time}. That is ${days(left)} from now.${left>400?' By then this browser will have forgotten your number. Your calendar won’t. If you have the feather tattooed, neither will your arm.':''}</p>`]:left===0?['It is your turn.',`<p>${B.no}. There is no clinic. You remembered.</p>`]:store.ticket&&store.ticket.came?['You came.','<p>There was no clinic. You are still remembered.</p>']:['You didn’t come.','<p>Nothing happened. You are still remembered.</p>'];
  sheet('kept',`<div class="slot"></div><div class="k-r"><h2>${head}</h2>${text}<p id="k-deep" role="status">${now?'Your ticket is on top of the heap.':'&nbsp;'}</p>
   <div class="f-go">${phone?'<button class="b" data-s type="button">Save the ticket</button>':'<button class="b" data-p type="button">Print the ticket</button>'}${left>0?'<button class="b line" data-c type="button">Put it in my calendar</button>':''}</div>
   <p class="more">${phone?'<button class="link" data-p type="button">Print</button>':'<button class="link" data-s type="button">Save as a picture</button>'}${left>0?'<button class="link" data-g type="button">Google Calendar</button>':''}</p>
   <button class="after" type="button"><b>See what you become</b><span>2034 and after.</span></button>
   <p class="sub">Changed your mind? <button class="link" data-f type="button">Forget me</button></p><p class="err" role="alert"></p></div>`);
  if(!now)store.above().then(r=>{const p=$('#k-deep');if(me!==run||!p)return;p.textContent=!r?'':!r.here?'We can’t find your ticket on the heap any more.':!r.above?'Your ticket is on top of the heap.':`${r.above===1?'One person has':r.above.toLocaleString('en-US')+' people have'} been remembered since. Their ${r.above===1?'ticket lies':'tickets lie'} on top of yours.`});
  use(B);const c=ticket(page.querySelector('.slot'),()=>open&&me===run),on=(q,f)=>page.querySelectorAll(q).forEach(b=>b.onclick=f);
  on('[data-p]',printTicket);on('[data-s]',()=>saveTicket(c));on('[data-c]',calendar);on('[data-g]',()=>window.open(googleDay(),'_blank','noopener'));on('[data-f]',()=>forget());on('.after',()=>closeVisit(()=>host.become()))}
window.efVisit={get B(){return B},show(n,b){Object.assign(B,b);show(n)},go,chair,choose,kept,forget,get room(){return room}};
