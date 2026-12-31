/* Eternal Flight: the page. One bird, moved to wherever it is needed: the top of the page, or behind the booking form. */
import {store} from './store.js';
import {numberOf} from './quill.js';
import {connect,openVisit,stepped,isOpen,unwind} from './visit.js';
import {sound} from './sound.js';
import {opening} from './opening.js';
import './leaflet.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],wait=ms=>new Promise(r=>setTimeout(r,ms)),pcg=document.documentElement.classList.contains('pcgame');
const nest=$('#bird'),perch=$('#perch'),says=$('#says'),root=document.documentElement;let bird=null,fresh=null,back=false,blank=false;

/* ---------------- the first screen: an advert, until you have a ticket. After that, the heap your ticket lies on ---------------- */
const ad=opening($('#film'),{done:()=>(window.requestIdleCallback||setTimeout)(()=>nestling())}),kept=()=>!!store.ticket;
function first(){const k=kept();if(root.classList.contains('ticketed')===k)return;root.classList.toggle('ticketed',k);mine();k?ad.hold(true):ad.rest();if(k&&bird&&!isOpen())bird.to('heap');solid&&solid()}
/* what the page says to somebody who has a ticket: no more advert */
function mine(){const t=store.ticket,m=$('.pitch.mine');$('.pitch:not(.mine)').hidden=!!t;m.hidden=!t;if(!t)return;const[h,a,b]=[...m.querySelectorAll('h1,p')],left=Math.round((new Date(...t.on)-new Date().setHours(0,0,0,0))/864e5);
  h.textContent=left>0?'We remember you.':left===0?'It is your turn.':t.came?'You came.':'You didn’t come.';a.textContent=`${t.no}. ${t.long}, ${t.time}.`+(left>0?` ${left.toLocaleString('en-US')} ${left===1?'day':'days'} to go.`:'');b.textContent='The bird has not eaten.'}
mine();if(!kept()){root.classList.remove('ticketed');ad.start()}else root.classList.add('ticketed');

/* ---------------- the bird ---------------- */
const total=()=>store.data?store.data.total:0;
function dress(){if(!bird)return;const d=store.data;if(d)bird.fill(fresh?d.feathers.filter(f=>f.n!==fresh.n):d.feathers,d.total,store.ticket?store.ticket.no:'');
  /* the tag has the number of somebody who booked. If you did, look again */
  const last=d&&d.feathers.length?numberOf(d.feathers[d.feathers.length-1]):'';bird.number((store.ticket?store.ticket.no:last).slice(-5))}
let hatch=null;const nestling=()=>hatch||(hatch=import('./heap.js').then(m=>{bird=window.efBirdView=m.heap(nest);/* its words stand on the side its head is on. They stay on that side until it has finished speaking */
  let side=false;bird.onhead=(x,y,right)=>{if(!says.classList.contains('free'))return;if(!says.classList.contains('on'))side=right;const w=says.offsetWidth,W=innerWidth;says.style.textAlign=side?'left':'right';says.style.transform=`translate(${Math.round(side?Math.min(x+56,W-w-24):x-w-60)}px,${Math.round(y-6)}px)`};
  store.on(dress);if(isOpen())toBack();const go=()=>bird.live?nest.classList.add('live'):setTimeout(go,60);go();setTimeout(talk,2600)}).catch(e=>{console.error(e);/* no 3D here: a picture of it */nest.style.background='#000 url(./heap.jpg) 78% 50%/cover';nest.classList.add('live')}));if(kept())nestling();
/* what it says. It never explains why it can talk */
const deep=()=>{const d=store.depth;return d&&d.here&&d.above?`${d.above===1?'One person is':d.above.toLocaleString('en-US')+' people are'} on top of you now.`:'I am standing on you.'};if(store.ticket)store.above();
const LINES=()=>{const n=total();return store.ticket?[back?'You came back.':'You are on the board.','Is it 2034 yet?','I used to look up, too.',deep()]:['Hey. You look healthy.','I have not eaten since Tuesday.',n>1?`${n.toLocaleString('en-US')} people promised me dinner.`:'Somebody promised me dinner.','Is it 2034 yet?','I can’t read any of these.','I used to look up, too.']};
back=!!store.ticket;let li=0;
async function talk(){for(;;){if(document.hidden||document.documentElement.style.overflow==='hidden'||scrollY>innerHeight*.7||!kept()){await wait(600);continue}const L=LINES();says.textContent=L[li++%L.length];says.classList.add('on');await wait(4600);says.classList.remove('on');await wait(2200)}}
const fit=()=>says.classList.toggle('free',innerWidth>900);fit();addEventListener('resize',fit);

function toBack(){if(!bird)return;bird.modal=true;bird.hold=true;bird.to('near0')}
connect({bird:()=>bird,
  enter(box){nestling();ad.hold(true);box.append(nest);toBack();mood()},
  leave(){perch.append(nest);first();if(blank){blank=false;ad.anew()}/* measured only once it is on the page */if(bird){bird.modal=false;bird.hold=false;bird.to('heap')}if(!kept())ad.hold(false);mood();land()},
  remembered(f){fresh=f;dress()},
  /* it has never met you: the advert starts again */
  forgotten(){blank=true},
  become(){pcg?play('real'):after(0)}});
/* your ticket lands on the heap, and the bird goes to look at it */
function land(){if(!fresh||!bird||isOpen()||playing)return;const go=()=>{if(!fresh||isOpen()||playing||scrollY>innerHeight*.5)return;const f=fresh;fresh=null;bird.drop(f);sound.play('ticket',{g:.8,pan:.3});removeEventListener('scroll',go)};addEventListener('scroll',go,{passive:true});setTimeout(go,900)}

/* ---------------- the game: once before the booking, once after it ---------------- */
const G=$('#game'),screen=G.querySelector('.g-screen');let game=null,playing=false,mode='';
const load=()=>game||(game=import('./game.js').then(m=>m.start({screen,sfx,isActive:()=>playing,canFly:()=>playing,onBook:()=>stop(()=>openVisit()),onEnd:n=>after(n)})).catch(e=>{console.error(e);game=null;G.querySelector('.g-load').textContent='The game could not load. Check your connection and try again.';throw e}));
async function play(m){if(playing)return;playing=true;mode=m;sound.set(true,true);ad.hold(true);mood();sound.ready('m_low','m_drive','m_tune','wind','flap1','flap2','flap3');held=scrollY;G.classList.add('on');G.classList.remove('ready');G.dataset.mode=m;G.querySelector('.g-load').textContent=m==='real'?'2034':'Loading the town…';document.documentElement.style.overflow='hidden';inert(true);history.pushState({g:1},'');
  try{const g=await load();while(playing&&!g.ok())await wait(50);if(!playing)return;g.play(m);G.classList.add('ready')}catch(e){}}
let held=0;function shut(){if(!playing)return;playing=false;game&&game.then(g=>g.leave());G.classList.remove('on','ready');sound.music(0,0,0,.5);sound.level('wind',0,.5);if(!kept())ad.hold(false);mood();document.documentElement.style.overflow='';inert(false);if(mode==='real')scrollTo({top:0,behavior:'instant'});land()}
const stop=then=>{if(!playing)return then&&then();shut();unwind(1,()=>{if(mode!=='real')scrollTo({top:held,behavior:'instant'});then&&then()})};
/* the end of the second flight: it comes down on the paper, which is where you came in */
async function after(n){const C=$('#card');document.documentElement.style.overflow='hidden';C.replaceChildren();C.classList.add('on');
  const lines=playing?n?['Everyone said yes.','Nobody knew it was you.']:['Nobody looked up.']:['It is after 2034, and you can fly.','You are hungry. You ask people for food.','Everyone says yes. Nobody knows it is you.'];await wait(900);
  for(const l of lines){C.innerHTML='<p></p>';C.firstChild.textContent=l;await wait(20);C.firstChild.className='on';await wait(playing?3200:2700);C.firstChild.className='';await wait(700)}
  back=true;li=0;if(playing)stop();else document.documentElement.style.overflow='';scrollTo({top:0,behavior:'instant'});await wait(250);C.classList.remove('on');land()}
$('#g-close').onclick=()=>stop();$('[data-real]').onclick=()=>play('real');$$('[data-fly]').forEach(b=>{b.onclick=()=>play('ad');b.addEventListener('pointerenter',()=>load().catch(()=>{}),{once:true})});
const inert=v=>{for(const q of['.bar','main','footer'])$(q).inert=v};

/* ---------------- what each place sounds like (sound.js) ---------------- */
function mood(){const open=isOpen(),home=!open&&!playing&&kept()&&scrollY<innerHeight*.8;sound.level('heap',home?.55*(1-Math.min(1,scrollY/innerHeight)):0,open||playing?.05:.5)}
addEventListener('scroll',()=>mood(),{passive:true});sound.hear(()=>mood());mood();
/* the game tells us what the air is doing. In the second flight the tune goes first, then the drums, then everything but the wind */
let fl=0;const sfx={flap(g){sound.play('flap'+(1+(fl++)%3),{g:.25+.45*g,rate:.94+Math.random()*.12})},say(n,g,pan,wait){sound.play('say_'+n,{g:g*.75,pan,wait,rate:.97+Math.random()*.07})},
  frame(q){if(!playing)return;const c=q.real?1-q.grey:1,live=q.on?1:.35,fade=(a,b)=>Math.max(0,Math.min(1,(c-a)/(b-a)));sound.music(.62*fade(.05,.45)*live,.70*fade(.35,.75)*live,.66*fade(.62,.95)*live,.5);sound.level('wind',(q.real?.34:.16)+Math.min(.5,q.v/70)*(q.on?1:.3),.3)}};

/* ---------------- Back ---------------- */
addEventListener('popstate',()=>{if(playing&&!(history.state&&history.state.g))return shut();if(stepped())return;if(history.state&&history.state.g&&!playing)unwind(1)});
if(history.state&&history.state.g)unwind(1);
new MutationObserver(()=>inert(isOpen()||playing)).observe($('#visit'),{attributes:true,attributeFilter:['class']});

/* ---------------- the page ---------------- */
$$('[data-open]').forEach(b=>b.onclick=()=>openVisit());
store.on(()=>{if(!isOpen()&&!playing)first()});store.on(s=>{$$('[data-open]').forEach(b=>b.textContent=s.ticket?'See my ticket':'Book a visit')});
$$('a[href^="#"]').forEach(a=>a.onclick=e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:'smooth'})});
const bar=$('.bar'),solid=()=>bar.classList.toggle('solid',scrollY>30);addEventListener('scroll',solid,{passive:true});solid();new IntersectionObserver(e=>bar.classList.toggle('white',e[e.length-1].isIntersecting),{rootMargin:'-1px 0px -96% 0px'}).observe($('#paperpart'));
window.efSite={play,after,stop,openVisit,get playing(){return playing},get game(){return game}};
