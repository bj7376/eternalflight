/* Eternal Flight: the page. One bird, moved to wherever it is needed: the top of the page, or behind the booking form. */
import {store} from './store.js';
import {numberOf} from './quill.js';
import {connect,openVisit,stepped,isOpen,unwind} from './visit.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],wait=ms=>new Promise(r=>setTimeout(r,ms)),pcg=document.documentElement.classList.contains('pcgame');
const nest=$('#bird'),perch=$('#perch'),says=$('#says');let bird=null,fresh=null,back=false;

/* ---------------- the bird ---------------- */
const total=()=>store.data?store.data.total:0;
function dress(){if(!bird)return;const d=store.data;if(d)bird.fill(fresh?d.feathers.filter(f=>f.n!==fresh.n):d.feathers,d.total,store.ticket?store.ticket.no:'');
  /* the tag has the number of somebody who booked. If you did, look again */
  const last=d&&d.feathers.length?numberOf(d.feathers[d.feathers.length-1]):'';bird.number((store.ticket?store.ticket.no:last).slice(-5))}
import('./heap.js').then(m=>{bird=window.efBirdView=m.heap(nest);/* its words stand on the side its head is on. They stay on that side until it has finished speaking */
  let side=false;bird.onhead=(x,y,right)=>{if(!says.classList.contains('free'))return;if(!says.classList.contains('on'))side=right;const w=says.offsetWidth,W=innerWidth;says.style.textAlign=side?'left':'right';says.style.transform=`translate(${Math.round(side?Math.min(x+56,W-w-24):x-w-60)}px,${Math.round(y-6)}px)`};
  store.on(dress);if(isOpen())toBack();const go=()=>bird.live?nest.classList.add('live'):setTimeout(go,60);go();setTimeout(talk,2600)}).catch(e=>{console.error(e);/* no 3D here: a picture of it */nest.style.background='#000 url(./share.jpg) 78% 50%/cover';nest.classList.add('live')});
/* what it says. It never explains why it can talk */
const deep=()=>{const d=store.depth;return d&&d.here&&d.above?`${d.above===1?'One person is':d.above.toLocaleString('en-US')+' people are'} on top of you now.`:'I am standing on you.'};if(store.ticket)store.above();
const LINES=()=>{const n=total();return store.ticket?[back?'You came back.':'You are on the board.','Is it 2034 yet?','I used to look up, too.',deep()]:['Hey. You look healthy.','I have not eaten since Tuesday.',n>1?`${n.toLocaleString('en-US')} people promised me dinner.`:'Somebody promised me dinner.','Is it 2034 yet?','I can’t read any of these.','I used to look up, too.']};
back=!!store.ticket;let li=0;
async function talk(){for(;;){if(document.hidden||document.documentElement.style.overflow==='hidden'||scrollY>innerHeight*.7){await wait(600);continue}const L=LINES();says.textContent=L[li++%L.length];says.classList.add('on');await wait(4600);says.classList.remove('on');await wait(2200)}}
const fit=()=>says.classList.toggle('free',innerWidth>900);fit();addEventListener('resize',fit);

function toBack(){if(!bird)return;bird.modal=true;bird.hold=true;bird.to('near0')}
connect({bird:()=>bird,
  enter(box){box.append(nest);toBack()},
  leave(){perch.append(nest);if(bird){bird.modal=false;bird.hold=false;bird.to('heap')}land()},
  remembered(f){fresh=f;dress()},
  become(){pcg?play('real'):after(0)}});
/* your ticket lands on the heap, and the bird goes to look at it */
function land(){if(!fresh||!bird||isOpen()||playing)return;const go=()=>{if(!fresh||isOpen()||playing||scrollY>innerHeight*.5)return;const f=fresh;fresh=null;bird.drop(f);removeEventListener('scroll',go)};addEventListener('scroll',go,{passive:true});setTimeout(go,900)}

/* ---------------- the game: once before the booking, once after it ---------------- */
const G=$('#game'),screen=G.querySelector('.g-screen');let game=null,playing=false,mode='';
const load=()=>game||(game=import('./game.js').then(m=>m.start({screen,isActive:()=>playing,canFly:()=>playing,onBook:()=>stop(()=>openVisit()),onEnd:n=>after(n)})).catch(e=>{console.error(e);game=null;G.querySelector('.g-load').textContent='The game could not load. Check your connection and try again.';throw e}));
async function play(m){if(playing)return;playing=true;mode=m;held=scrollY;G.classList.add('on');G.classList.remove('ready');G.dataset.mode=m;G.querySelector('.g-load').textContent=m==='real'?'2034':'Loading the town…';document.documentElement.style.overflow='hidden';inert(true);history.pushState({g:1},'');
  try{const g=await load();while(playing&&!g.ok())await wait(50);if(!playing)return;g.play(m);G.classList.add('ready')}catch(e){}}
let held=0;function shut(){if(!playing)return;playing=false;game&&game.then(g=>g.leave());G.classList.remove('on','ready');document.documentElement.style.overflow='';inert(false);if(mode==='real')scrollTo({top:0,behavior:'instant'});land()}
const stop=then=>{if(!playing)return then&&then();shut();unwind(1,()=>{if(mode!=='real')scrollTo({top:held,behavior:'instant'});then&&then()})};
/* the end of the second flight: it comes down on the paper, which is where you came in */
async function after(n){const C=$('#card');document.documentElement.style.overflow='hidden';C.replaceChildren();C.classList.add('on');
  const lines=playing?[n?'Everyone said yes.':'Nobody looked up.']:['It is after 2034, and you can fly.','You are hungry. You ask people for food.','Everyone says yes.'];await wait(900);
  for(const l of lines){C.innerHTML='<p></p>';C.firstChild.textContent=l;await wait(20);C.firstChild.className='on';await wait(playing?3200:2700);C.firstChild.className='';await wait(700)}
  back=true;li=0;if(playing)stop();else document.documentElement.style.overflow='';scrollTo({top:0,behavior:'instant'});await wait(250);C.classList.remove('on');land()}
$('#g-close').onclick=()=>stop();$$('[data-fly]').forEach(b=>{b.onclick=()=>play('ad');b.addEventListener('pointerenter',()=>load().catch(()=>{}),{once:true})});
const inert=v=>{for(const q of['.bar','main','footer'])$(q).inert=v};

/* ---------------- Back ---------------- */
addEventListener('popstate',()=>{if(playing&&!(history.state&&history.state.g))return shut();if(stepped())return;if(history.state&&history.state.g&&!playing)unwind(1)});
if(history.state&&history.state.g)unwind(1);
new MutationObserver(()=>inert(isOpen()||playing)).observe($('#visit'),{attributes:true,attributeFilter:['class']});

/* ---------------- the page ---------------- */
$$('[data-open]').forEach(b=>b.onclick=()=>openVisit());
store.on(s=>{$$('[data-open]').forEach(b=>b.textContent=s.ticket?'See my ticket':'Book a visit')});
$$('a[href^="#"]').forEach(a=>a.onclick=e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:'smooth'})});
const bar=$('.bar'),solid=()=>bar.classList.toggle('solid',scrollY>30);addEventListener('scroll',solid,{passive:true});solid();new IntersectionObserver(e=>bar.classList.toggle('white',e[e.length-1].isIntersecting),{rootMargin:'-1px 0px -96% 0px'}).observe($('#paperpart'));
window.efSite={play,after,stop,openVisit,get playing(){return playing},get game(){return game}};
