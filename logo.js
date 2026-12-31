/* Eternal Flight: the mark. One vulture seen from above, as points, for the logo, the browser tab and the poster in the clinic. */
/* ---------- one vulture, seen from above, as points: used by the logo, tab icon, backdrop and Why you ---------- */
window.efBird=(()=>{
/* the upper side of the gliding 3D bird, as 1570 points on one half: x, height, z */
const RAW=atob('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'),PN=RAW.length/3,S8=i=>{const c=RAW.charCodeAt(i);return(c>127?c-256:c)*1.4/127};
function point(rnd,side){const i=Math.floor(rnd()*PN)*3,x=S8(i),z=S8(i+2);return{x:x*side+(rnd()-.5)*.006,y:S8(i+1),z:z+(rnd()-.5)*.006,sh:x>.95?.72:.62+.42*Math.min(1,Math.max(0,(z+.35)/.6))}}
function seeded(seed){return()=>(seed=(seed*16807)%2147483647)/2147483647}
return{point,seeded}
})();

/* ---------- brand mark: the dot vulture for the logo and the browser tab ---------- */
(()=>{
/* right half, centre outward; head at the top, fingered flight feathers at the tip */
const BIG=['#.............','##............','##########.###','###########...','##############','##########....',
           '#########.###.','##............','###...........'],
  SMALL=['#.......','#.......','########','######..','########','####.##.','#.......','##......'];
const dots=rows=>rows.flatMap((r,j)=>[...r].flatMap((c,i)=>c!=='#'?[]:(i?[i,-i]:[0]).map(x=>({x,z:j,n:Math.abs(x)/(r.length-1)}))));
const big=dots(BIG),small=dots(SMALL);
const red=(d,rows)=>Math.abs(d.x)<=(rows===9?2:1)&&d.z>=2&&d.z<=(rows===9?4:3);

const btn=document.querySelector('.logo'),cv=document.getElementById('logoc'),g=cv.getContext('2d'),
  dpr=Math.min(3,devicePixelRatio||1),W=76,H=42,light=()=>document.documentElement.classList.contains('light');
cv.width=W*dpr;cv.height=H*dpr;
let mx=.5,my=.5,yaw=0,pitch=0,burst=0,fast=false,phase=0,prev=0;
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth;my=e.clientY/innerHeight},{passive:true});
btn.addEventListener('pointerenter',()=>fast=true);btn.addEventListener('pointerleave',()=>fast=false);
btn.addEventListener('pointerdown',()=>burst=1);
function frame(now){
  requestAnimationFrame(frame);
  if(now-prev<(light()?90:33)&&now>=prev||document.hidden)return;const dt=Math.min(.1,Math.max(0,(now-prev)/1000));prev=now;
  phase+=dt*(fast?9:2.4);burst*=Math.pow(.03,dt);
  yaw+=((mx-.1)*.8+Math.sin(phase*.23)*.12-yaw)*.12;pitch+=((my-.3)*.7-pitch)*.12;
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),u=2.65;
  big.forEach((d,i)=>{
    /* the silhouette faces the viewer; wing beats move the tips up and toward you */
    const lift=Math.sin(phase-d.n*1.1)*7*Math.pow(d.n,1.6)+d.n*d.n*2,x=d.x*u,h=(4-d.z)*u*1.08+lift*.75,
      X=x*cy+lift*sy,Z=-x*sy+lift*cy,Y=h*cp-Z*sp,D=h*sp+Z*cp,f=150/(150-D),a=i*2.4,b=burst*(3+i%9);
    g.fillStyle=red(d,9)?'#ff4032':`rgba(240,240,236,${Math.max(.55,Math.min(1,.82+D/60))})`;
    g.beginPath();g.arc(W/2+X*f+Math.cos(a)*b,H/2+1-Y*f+Math.sin(a)*b,1.08*f,0,6.283);g.fill()})}
requestAnimationFrame(frame);

/* tab icon: a coarser bird, so it still reads at 16 px */
const ic=document.createElement('canvas');ic.width=ic.height=64;const x=ic.getContext('2d'),link=document.getElementById('favicon');
window.efIcon=t=>{x.clearRect(0,0,64,64);x.fillStyle='#000';x.beginPath();x.roundRect?x.roundRect(0,0,64,64,12):x.rect(0,0,64,64);x.fill();
  small.forEach(d=>{const lift=Math.sin(t*2.6-d.n)*11*Math.pow(d.n,1.5)+d.n*d.n*5;
    x.fillStyle=red(d,8)?'#ff4032':'#f0f0ec';x.beginPath();x.arc(32+d.x*4.1,14+d.z*5.6-lift,2.35,0,6.283);x.fill()});
  return ic.toDataURL('image/png')};
let t=0;if(link){link.href=efIcon(.6);setInterval(()=>{if(document.hidden||document.documentElement.classList.contains('light'))return;t+=.2;link.href=efIcon(t)},200)}
})();

