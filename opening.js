/* The advert on the first screen. It plays by itself without sound, because browsers insist; one button starts it again with sound.
   The captions are text on the page, not in the picture. */
import {sound} from './sound.js';
/* seconds, words, and who says them: '' is the advert, 'l' and 'r' are people in the square */
export const CAPTIONS=[[.7,2.2,'This is you.',''],[2.7,4.5,'This could be you.',''],
  /* somebody stops the tape */[7.3,9.25,'Wait! Why would you do that?',''],
  /* the printed middle */[10.4,12.95,'Because life is hard for a vulture.','p'],[13.4,15.35,'There is poison in the meat.','p'],[15.65,17.75,'There are wires in the sky.','p'],[18.15,21.4,'And nobody leaves a dead cow lying around any more.','p'],
  [21.75,23,'You could help.','p'],[24.8,26.85,'You could throw out all the poison.','p'],[27.2,29.2,'You could bury every wire.','p'],[29.6,32.2,'Or you could keep a dead cow on your lawn.','p'],
  [32.6,34.6,'But that sounds like a lot of work!','p'],[34.95,37,'So here is the easy way.','p'],[37.35,39.45,'Just give us one grain of you.','p'],[39.8,43,'We grow it into 214 dinners.','p'],[43.25,44.35,'The bird eats.','p'],[44.45,45.6,'You fly!','p'],[45.85,47.95,'And you are home by dinner time.','p'],[48.15,50.2,'Everybody wins!','p'],
  [50.9,52.7,'And here is the best part.','p'],[52.9,55.4,'One day, you will be gone.','p'],[56.1,58.1,'But not all of you.','p'],
  /* the tape is wound on, past 2034 */[60.2,62.1,'You can see your house from here.',''],[62.55,63.6,'“It’s you!”','l'],[63.65,64.75,'“You look great!”','r'],[65.8,67.8,'“You haven’t changed a bit!”','l'],[69.1,72.4,'Everyone will still know it’s you.','']],TITLE=73.5;
export function opening(box,{done=()=>{}}={}){
  const v=box.querySelector('video'),cap=box.querySelector('.cap'),loud=box.querySelector('[data-loud]'),skip=box.querySelector('[data-skip]'),hero=box.closest('.hero');let ended=false,started=false,shown=null,raf=0,tall=null;
  const pick=()=>{const t=innerWidth/innerHeight<.8;if(t===tall)return false;const at=v.currentTime||0;tall=t;v.src=t?'./film/tall.mp4':'./film/wide.mp4';v.poster=t?'./film/tall.jpg':'./film/wide.jpg';if(ended){v.preload='metadata';v.addEventListener('loadedmetadata',()=>{v.currentTime=Math.max(0,v.duration-.05)},{once:true})}else if(at)v.addEventListener('loadedmetadata',()=>{v.currentTime=at;play()},{once:true});return true};
  const words=()=>{const t=v.currentTime,c=ended?null:CAPTIONS.find(c=>t>=c[0]&&t<c[1])||null;if(c!==shown){shown=c;cap.className='cap'+(c?' on '+c[3]:'');if(c)cap.firstChild.textContent=c[2]}if(!ended&&t>=TITLE)finish()};
  const tick=()=>{raf=0;words();if(!v.paused&&!v.ended)raf=requestAnimationFrame(tick)};
  const finish=()=>{if(ended)return;ended=true;cap.className='cap';shown=null;hero.classList.add('ended');done()};
  const mute=()=>{v.muted=!sound.on;hero.classList.toggle('loud',sound.on&&!ended)};
  const play=()=>v.play().then(()=>{started=true;if(!raf)raf=requestAnimationFrame(tick)});
  /* where a film may not start by itself, the last picture stands there, and a button */
  const still=()=>{hero.classList.add('still');end()};
  function end(){if(!v.paused)v.pause();const go=()=>{try{v.currentTime=Math.max(0,(v.duration||81.4)-.05)}catch(e){}};v.readyState?go():v.addEventListener('loadedmetadata',go,{once:true});finish()}
  function again(withSound){ended=false;started=true;hero.classList.remove('ended','still');if(withSound)sound.set(true);mute();v.currentTime=0;play().catch(still)}
  sound.hear(mute);loud.onclick=()=>again(true);skip.onclick=()=>{end();const b=hero.querySelector('.pitch .b');b&&b.focus({preventScroll:true})};box.querySelector('[data-again]')&&(box.querySelector('[data-again]').onclick=()=>again(true));
  hero.querySelectorAll('[data-again]').forEach(b=>b.onclick=()=>again(true));
  v.onended=finish;v.onerror=()=>{if(!ended){hero.classList.add('still');finish()}};addEventListener('resize',pick);
  /* it waits when nobody is looking */
  let away=false;new IntersectionObserver(e=>{const seen=e[e.length-1].isIntersecting;if(!started)return;if(!seen&&!v.paused){away=true;v.pause()}else if(seen&&away){away=false;if(!v.ended&&!held)play().catch(()=>{})}},{threshold:.15}).observe(box);
  let held=false;
  return{start(){pick();mute();play().catch(e=>{if(e&&e.name==='AbortError')return;still()});setTimeout(()=>{if(!started&&!ended&&v.readyState<2)hero.classList.add('slow')},2500)},rest(){pick();still();hero.classList.remove('still')},anew(){pick();again(false)},
    /* somebody opened a form or the game on top of it */
    hold(x){if(x===held)return;held=x;if(x){if(!v.paused){away=true;v.pause()}}else if(away){away=false;if(!ended||!v.ended)play().catch(()=>{})}},get video(){return v},get ended(){return ended}}}
