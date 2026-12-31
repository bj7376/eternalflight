/* Eternal Flight: the ticket. The top half is for a day in 2034. The lower half can be used today: a drawing made from the way this person signed.
   It can be printed, saved, or put in a calendar, where it stays until the day comes. */
import {STATIONS} from './data.js';
import {quill} from './quill.js';
let B=null;/** The booking the functions below are about. */export const use=b=>{B=b};
const $=s=>document.querySelector(s),RAD=Math.PI/180;
let landP=null,landAt=null;export const land=()=>landP||(landP=fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/land-50m.json').then(x=>x.json()).then(topo=>{const{scale:[sx,sy],translate:[tx,ty]}=topo.transform,arcs=topo.arcs.map(a=>{let x=0,y=0;return a.map(([dx,dy])=>{x+=dx;y+=dy;return[x*sx+tx,y*sy+ty]})}),arc=i=>i>=0?arcs[i]:arcs[~i].slice().reverse(),ring=ix=>{let o=[];ix.forEach((i,k)=>{const a=arc(i);o=o.concat(k?a.slice(1):a)});return o};
  const W=2048,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';(topo.objects.land.geometries||[topo.objects.land]).forEach(gm=>(gm.type==='MultiPolygon'?gm.arcs:[gm.arcs]).forEach(poly=>{g.beginPath();poly.forEach(rg=>{const pts=ring(rg);let prev=pts[0][0],off=0;const un=pts.map(([lo,la])=>{const d=lo+off-prev;if(d>180)off-=360;else if(d<-180)off+=360;prev=lo+off;return[lo+off,la]});if(Math.max(...un.map(p=>p[0]))-Math.min(...un.map(p=>p[0]))>340)return;[-360,0,360].forEach(o=>{un.forEach(([lo,la],k)=>{const x=(lo+o+180)/360*W,y=(90-la)/180*H;k?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()})});g.fill('evenodd')}));g.fillRect(0,H*(150/180),W,H);
  const d=g.getImageData(0,0,W,H).data;landAt=(la,lo)=>d[(Math.min(H-1,Math.floor((90-la)/180*H))*W+Math.min(W-1,Math.floor((((lo+180)%360+360)%360)/360*W)))*4]>128;}));

/* ---------- the globe on the ticket: from the donor to the station ---------- */
const vec=(la,lo)=>[Math.cos(la*RAD)*Math.cos(lo*RAD),Math.cos(la*RAD)*Math.sin(lo*RAD),Math.sin(la*RAD)],
  vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ends=()=>{const a=[B.here.la,B.here.lo],b=B.st?B.st.at:a;return{a,b,d:Math.acos(Math.max(-1,Math.min(1,vdot(vec(...a),vec(...b)))))}};
const km=()=>Math.max(1,Math.round(ends().d*6371));
const F=(px,w=300)=>`${w} ${px}px "IBM Plex Mono",monospace`;
/* an orthographic globe, zoomed in when the two places are close together */
function globe(g,cx,cy,R,pal,t){
  const{a,b,d}=ends(),A=vec(...a),Bv=vec(...b),C=unit([A[0]+Bv[0],A[1]+Bv[1],A[2]+Bv[2]]),E=unit(cross([0,0,1],C)),N=cross(C,E),
    Rg=B.st?R*Math.min(11,Math.max(1,.5/Math.sin(d/2||.001))):R;
  g.save();g.beginPath();g.arc(cx,cy,R,0,6.283);g.clip();
  if(landAt){const s=R/34;let row=0;
    for(let y=-R;y<R;y+=s*.87,row++)for(let x=-R+(row%2)*s/2;x<R;x+=s){
      if(x*x+y*y>R*R)continue;const X=x/Rg,Y=-y/Rg,q=1-X*X-Y*Y;if(q<0)continue;const Z=Math.sqrt(q),v=[0,1,2].map(i=>E[i]*X+N[i]*Y+C[i]*Z);
      if(!landAt(Math.asin(v[2])/RAD,Math.atan2(v[1],v[0])/RAD))continue;
      g.fillStyle=pal.land;g.globalAlpha=.45+.55*Math.sqrt(Math.max(0,1-(x*x+y*y)/(R*R)));g.fillRect(cx+x-s*.22,cy+y-s*.22,s*.44,s*.44)}}
  g.restore();g.globalAlpha=1;g.strokeStyle=pal.line;g.lineWidth=R/150;g.beginPath();g.arc(cx,cy,R,0,6.283);g.stroke();
  if(!B.st){/* no station yet: only you */g.fillStyle=pal.accent;g.beginPath();g.arc(cx,cy,R/24,0,6.283);g.fill();const w=(t*.5)%1;g.globalAlpha=1-w;g.strokeStyle=pal.accent;g.lineWidth=R/90;g.beginPath();g.arc(cx,cy,R/24+w*R*.2,0,6.283);g.stroke();g.globalAlpha=1;return}
  const at=v=>[cx+vdot(v,E)*Rg,cy-vdot(v,N)*Rg],p=at(A),q=at(Bv),dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy)||1;
  let nx=-dy/len,ny=dx/len;if(ny>0){nx=-nx;ny=-ny}if(len<2){nx=0;ny=-1}
  const h=Math.min(R*.75,Math.max(R*.34,len*.55)),m=[(p[0]+q[0])/2+nx*h,(p[1]+q[1])/2+ny*h],
    bz=k=>[(1-k)*(1-k)*p[0]+2*(1-k)*k*m[0]+k*k*q[0],(1-k)*(1-k)*p[1]+2*(1-k)*k*m[1]+k*k*q[1]];
  for(let i=1;i<26;i++){const k=i/26,near=Math.max(0,1-Math.abs(k-(t*.35)%1.2)*7),[x,y]=bz(k);g.fillStyle=pal.accent;g.globalAlpha=.55+.45*near;g.beginPath();g.arc(x,y,R/95*(1+near*1.3),0,6.283);g.fill()}
  g.globalAlpha=1;g.fillStyle=pal.accent;g.beginPath();g.arc(p[0],p[1],R/28,0,6.283);g.fill();
  g.strokeStyle=pal.ink;g.lineWidth=R/90;g.beginPath();g.arc(q[0],q[1],R/22,0,6.283);g.stroke();g.fillStyle=pal.ink;g.beginPath();g.arc(q[0],q[1],R/55,0,6.283);g.fill();
  const left=p[0]<=q[0];g.font=F(Math.round(R/9.5),400);g.textBaseline='top';
  const tag=(text,x,y,side)=>{g.textAlign=side;const w=g.measureText(text).width,x0=side==='right'?x-w:x;g.fillStyle=pal.bg;g.globalAlpha=.8;g.fillRect(x0-4,y-2,w+8,R/9.5+6);g.globalAlpha=1;g.fillStyle=pal.ink;g.fillText(text,x,y)};
  const up=q[1]<p[1];tag('You',p[0],p[1]+(up?R/14:-R/6),left?'right':'left');tag(B.st.n,q[0],q[1]+(up?-R/5:R/11),left?'left':'right');g.textAlign='left';g.textBaseline='alphabetic'}


/* places the drawn signature inside a box, keeping its shape */
export function fit(g,img,x,y,w,h){const k=Math.min(w/img.width,h/img.height,1.6),iw=img.width*k,ih=img.height*k;g.drawImage(img,x+(w-iw)/2,y+h-ih,iw,ih)}
/* ---------- one ticket, two halves. print: ink on paper ---------- */
const TEAR=1130,HIGH=1660;
function card(c,t,print){
  const g=c.getContext('2d'),W=c.width,H=c.height,M=64,paper=print?'#fff':'#0f0f0f',mute=print?'#555':'#a6a6a0',ink=print?'#000':'#f0f0ec',edge=print?'#000':'rgba(240,240,236,.26)',low=print?'#fff':'#f0f0ec';
  const put=(s,x,y,px,col=ink,align='left',w=300)=>{g.fillStyle=col;g.font=F(px,print?Math.max(400,w):w);g.textAlign=align;g.fillText(s,x,y);g.textAlign='left'};
  const box=(y,h,r,col)=>{g.beginPath();g.roundRect?g.roundRect(6,y,W-12,h,r):g.rect(6,y,W-12,h);g.fillStyle=col;g.fill();g.strokeStyle=edge;g.lineWidth=2;g.stroke()};
  g.clearRect(0,0,W,H);if(print)box(6,H-12,0,paper);else{box(6,TEAR-6,[14,14,0,0],paper);g.save();box(TEAR,H-TEAR-6,[0,0,14,14],low);g.restore();g.strokeStyle='rgba(15,15,15,.5)';g.beginPath();g.roundRect&&g.roundRect(6,TEAR,W-12,H-TEAR-6,[0,0,14,14]);g.stroke()}
  put('Eternal Flight',M,94,40);put('Ticket',W-M,94,28,mute,'right');
  globe(g,W/2,268,136,{bg:paper,land:print?'#444':ink,line:print?'#777':'rgba(240,240,236,.3)',ink,accent:'#ff4032'},t);
  put(`You will travel ${km().toLocaleString('en-US')} km`,W/2,452,27,mute,'center');
  put(B.long,W/2,532,56,ink,'center');put(B.time,W/2,592,44,ink,'center');if(B.name)put(B.name,W/2,640,31,ink,'center');
  g.fillStyle=print?'#aaa':'rgba(240,240,236,.14)';g.fillRect(M,676,W-M*2,2);
  put('Clinic',M,724,25,mute);put(B.clinic.n,M,764,35);put('Admits',556,724,25,mute);put('One arm',556,764,35);
  put('To be eaten in',M,826,25,mute);put(B.st.n,M,866,35);put('Signature',556,826,25,mute);
  if(B.sig){const k=document.createElement('canvas');k.width=B.sig.width;k.height=B.sig.height;const q=k.getContext('2d');q.drawImage(B.sig,0,0);q.globalCompositeOperation='source-in';q.fillStyle=ink;q.fillRect(0,0,k.width,k.height);fit(g,k,556,834,220,66)}
  code39(g,B.no,(W-code39Width(B.no,3))/2,924,3,84,ink);put(B.no,W/2,1044,27,ink,'center');
  put('Valid only if alive.',W/2,1092,23,mute,'center');
  /* the lower half */
  put('For your arm',M,TEAR+84,46,'#000');g.save();g.strokeStyle='#000';g.translate(M+20,TEAR+222);g.rotate(Math.PI/2);quill(g,W-M*2-24,B.hand);g.restore();
  put('Any tattooist can use this drawing.',W/2,TEAR+388,30,'#000','center');put('Leave the ring empty for the needle.',W/2,TEAR+428,30,'#000','center');
  put('A speculative artwork. The clinic is fiction, the drawing is real.',W/2,H-36,17.6,'#55554f','center');
  /* the tear line, bitten out at both ends */
  g.strokeStyle=print?'#000':'rgba(0,0,0,.6)';g.lineWidth=2;g.setLineDash([10,12]);g.beginPath();g.moveTo(print?6:48,TEAR);g.lineTo(W-(print?6:48),TEAR);g.stroke();g.setLineDash([]);
  if(!print){g.globalCompositeOperation='destination-out';for(const x of[6,W-6]){g.beginPath();g.arc(x,TEAR,22,0,6.283);g.fill()}g.globalCompositeOperation='source-over'}}
/** Puts a living ticket on the page: the globe on it moves. */
export function ticket(slot,alive){const b=B,c=document.createElement('canvas');c.width=840;c.height=HIGH;c.className='ticket';c.setAttribute('role','img');c.setAttribute('aria-label',`Your ticket for ${B.long}, ${B.time}, at ${B.clinic.n}. Number ${B.no}. The lower half is a line drawing of a feather.`);slot.append(c);
  land().catch(()=>{});let last=-99;(function spin(now){if(b!==B||!c.isConnected||!alive())return;if(now-last>60){last=now;card(c,now/1000)}requestAnimationFrame(spin)})(performance.now());return c}
const give=(blob,name)=>{const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
const share=(c,name)=>c.toBlob(blob=>{const file=new File([blob],name,{type:'image/png'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file]}).catch(()=>{});give(blob,name)},'image/png');
export const saveTicket=c=>share(c,`eternal-flight-${B.no}.png`);

/* ---------- the day, in the visitor's own calendar. It stays there until 2034, whether or not this site does ---------- */
const two=n=>String(n).padStart(2,'0'),stamp=(d,t)=>`${d.getFullYear()}${two(d.getMonth()+1)}${two(d.getDate())}T${t.replace(':','')}00`,home=()=>location.origin+'/';
const until=()=>{const[h,m]=B.time.split(':').map(Number),e=h*60+m+20;return`${two(Math.floor(e/60))}:${two(e%60)}`};
const day=()=>({title:`${B.no}. It is your turn.`,text:`There is no clinic. Eternal Flight was a speculative artwork, and you booked this in ${new Date().getFullYear()}. You remembered. ${home()} may still be there.`});
export function calendar(){const c=day(),esc=x=>x.replace(/([,;\\])/g,'\\$1'),fold=l=>l.replace(/(.{70})(?=.)/g,'$1\r\n '),alarm=(when,what)=>['BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:'+when,'DESCRIPTION:'+esc(what),'END:VALARM'];
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Eternal Flight//EN','BEGIN:VEVENT','UID:'+B.no+'@eternalflight','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+stamp(B.on,B.time),'DTEND:'+stamp(B.on,until()),'SUMMARY:'+esc(c.title),'LOCATION:'+esc(B.clinic.n),'DESCRIPTION:'+esc(c.text),'URL:'+home(),
    ...alarm('-P14D','Your visit is in two weeks. A vulture would want you off painkillers by now. This is an artwork, so take what you need.'),...alarm('-P1D','Your visit is tomorrow. Bring one arm.'),...alarm('PT0S',c.title),'END:VEVENT','END:VCALENDAR'];
  give(new Blob([L.map(fold).join('\r\n')+'\r\n'],{type:'text/calendar'}),'eternal-flight-visit.ics')}
export const googleDay=()=>{const c=day();return'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:c.title,dates:stamp(B.on,B.time)+'/'+stamp(B.on,until()),location:B.clinic.n,details:c.text})};

/* ---------- print: one page. The ticket to cut out, and the drawing in sizes a tattooist can use ---------- */
function sheet(){
  const c=document.createElement('canvas');c.width=2550;c.height=3300;const g=c.getContext('2d'),X=1490,R=2550-130,CM=118.1;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  const text=(s,x,y,px,w=400,al='left')=>{g.fillStyle='#000';g.font=F(px,w);g.textAlign=al;g.fillText(s,x,y);g.textAlign='left'};
  const wrap=(s,x,y,px,max=R-x)=>{g.font=F(px,400);g.fillStyle='#000';let line='';for(const word of s.split(' ')){const next=line?line+' '+word:word;if(line&&g.measureText(next).width>max){g.fillText(line,x,y);y+=px*1.5;line=word}else line=next}g.fillText(line,x,y);return y+px*1.5};
  const k=document.createElement('canvas');k.width=840*1.5;k.height=HIGH*1.5;{const kg=k.getContext('2d');/* drawn at one and a half times the size, so that the lines are sharp on paper */kg.scale(1.5,1.5);card({width:840,height:HIGH,getContext:()=>kg},1.6,true)}
  g.drawImage(k,120,170);text('Cut here',120,140,26);
  let y=230;text('Your ticket',X,y,60);y+=100;
  for(const[n,s]of[['1',`Keep the top half until ${B.long}, ${B.time}. Your browser will have forgotten the number by then. Paper won’t.`],['2','If you don’t come, nothing happens. You are still remembered.'],['3','The lower half works today. Take this page to any tattooist. The ring marks where the needle will go, so ask them to leave it empty.'],['4','Not sure yet? Print this page on temporary tattoo paper and use the drawing marked T. It is already mirrored.']]){text(n,X,y,34);y=wrap(s,X+56,y,34)+26}
  g.strokeStyle='#000';const base=2470;let x=X+70;for(const cm of[6,8,10]){const L=cm*CM;g.save();g.translate(x+L*.02,base);quill(g,L,B.hand);g.restore();text(`${cm} cm`,x,base+76,28,400,'center');x+=L*.27+(cm===6?95:118)}
  /* turned over, left for right: temporary tattoo paper goes on face down */g.save();g.translate(X+30,2800);g.rotate(Math.PI/2);g.scale(-1,1);quill(g,7*CM,B.hand);g.restore();text('T: 7 cm, mirrored for temporary tattoo paper',X,2960,28);
  wrap('Eternal Flight is a speculative artwork. There is no clinic, and nobody will come for your arm. The drawing is real. It was made from the way you signed, and it is yours to use.',129,2780,30,1240);
  return c}
/* ---------- the feather alone, for somebody who has only tried it ---------- */
function plate(hand){const c=document.createElement('canvas');c.width=2550;c.height=3300;const g=c.getContext('2d'),CM=118.1,X=190;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);const text=(s,x,y,px,al='left')=>{g.fillStyle='#000';g.font=F(px,400);g.textAlign=al;g.fillText(s,x,y);g.textAlign='left'};
  text('Your feather',X,290,84);['It was made from the way you signed. Any tattooist can use it.','The ring at its foot stays empty. That is where the needle goes in.','Not sure yet? Print this page on temporary tattoo paper and use the ones marked T.','They are already mirrored.'].forEach((s,i)=>text(s,X,400+i*62,38));
  g.strokeStyle='#000';let x=X+200;for(const cm of[6,8,10,12]){const L=cm*CM;g.save();g.translate(x+L*.14,2150);quill(g,L,hand);g.restore();text(`${cm} cm`,x+L*.14,2240,34,'center');x+=L*.28+190}
  x=X+200;for(const cm of[6,8]){const L=cm*CM;g.save();g.translate(X+60+(cm===8?1080:0),2560);g.rotate(Math.PI/2);g.scale(-1,1);quill(g,L,hand);g.restore();text(`T: ${cm} cm`,X+(cm===8?1080:0),2790,34)}
  text('Eternal Flight is a speculative artwork. There is no clinic, and nothing was booked. The drawing is real.',X,3080,32);return c}
export const printFeather=hand=>printSheet(plate(hand),'Eternal Flight: your feather in six sizes');
export function saveFeather(hand){const c=document.createElement('canvas');c.width=1000;c.height=2000;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1000,2000);g.strokeStyle='#000';g.translate(480,1850);quill(g,1700,hand);share(c,'eternal-flight-feather.png')}
export const printTicket=()=>printSheet(sheet(),'Eternal Flight: your ticket to cut out, and the drawing in three sizes');
function printSheet(page,alt){
  let box=$('#printsheet');if(!box){box=document.createElement('div');box.id='printsheet';document.body.append(box)}
  const img=new Image();img.alt=alt;img.src=page.toDataURL('image/png');box.replaceChildren(img);
  document.documentElement.classList.add('printing');
  (img.decode?img.decode():Promise.resolve()).catch(()=>{}).then(()=>window.print())}

/* ---------- the barcode is Code 39, so a scanner really does read the ticket number ---------- */
const C39={'0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw','5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn',E:'wnnnwwnnn',F:'nnwnwwnnn','-':'nwnnnnwnw','*':'nwnnwnwnn'};
function code39Width(no,m){return((no.length+2)*16-1)*m}
function code39(g,no,x,y,m,h,ink){g.fillStyle=ink;for(const ch of `*${no}*`){[...C39[ch]].forEach((e,i)=>{const w=(e==='w'?3:1)*m;if(i%2===0)g.fillRect(x,y,w,h);x+=w});x+=m}}
