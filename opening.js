/* The advert on the first screen. It plays by itself without sound, because browsers insist; one button starts it again with sound.
   The captions are text on the page, not in the picture. */
import {sound} from './sound.js';
/* seconds, words, and who says them: '' is the advert, 'l' and 'r' are people in the square */
export const CAPTIONS=[[.7,2.2,'This is you.',''],[2.7,4.5,'This could be you.',''],[7.4,9.3,'You can see your house from here.',''],[9.75,10.8,'“It’s you!”','l'],[10.85,11.95,'“You look great!”','r'],[13.0,15.0,'“You haven’t changed a bit!”','l'],[16.3,19.6,'Everyone will still know it’s you.','']],TITLE=20.7;
export function opening(box,{done=()=>{}}={}){
  const v=box.querySelector('video'),cap=box.querySelector('.cap'),loud=box.querySelector('[data-loud]'),skip=box.querySelector('[data-skip]'),hero=box.closest('.hero');let ended=false,started=false,shown=null,raf=0,tall=null;
  const pick=()=>{const t=innerWidth/innerHeight<.8;if(t===tall)return false;const at=v.currentTime||0;tall=t;v.src=t?'./film/tall.mp4':'./film/wide.mp4';v.poster=t?'./film/tall.jpg':'./film/wide.jpg';if(ended){v.preload='metadata';v.addEventListener('loadedmetadata',()=>{v.currentTime=Math.max(0,v.duration-.05)},{once:true})}else if(at)v.addEventListener('loadedmetadata',()=>{v.currentTime=at;play()},{once:true});return true};
  const words=()=>{const t=v.currentTime,c=ended?null:CAPTIONS.find(c=>t>=c[0]&&t<c[1])||null;if(c!==shown){shown=c;cap.className='cap'+(c?' on '+c[3]:'');if(c)cap.textContent=c[2]}if(!ended&&t>=TITLE)finish()};
  const tick=()=>{raf=0;words();if(!v.paused&&!v.ended)raf=requestAnimationFrame(tick)};
  const finish=()=>{if(ended)return;ended=true;cap.className='cap';shown=null;hero.classList.add('ended');done()};
  const mute=()=>{v.muted=!sound.on;hero.classList.toggle('loud',sound.on&&!ended)};
  const play=()=>v.play().then(()=>{started=true;if(!raf)raf=requestAnimationFrame(tick)});
  /* where a film may not start by itself, the last picture stands there, and a button */
  const still=()=>{hero.classList.add('still');end()};
  function end(){if(!v.paused)v.pause();const go=()=>{try{v.currentTime=Math.max(0,(v.duration||26.4)-.05)}catch(e){}};v.readyState?go():v.addEventListener('loadedmetadata',go,{once:true});finish()}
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
