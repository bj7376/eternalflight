/* Eternal Flight: the board on the landing page. A wall of round lamps that shows one line, from your arm to a wing.
   White lamps are the world, red lamps are you. The text at the bottom is live: who gave last, and who is next. */
const FONT='0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43'.split(' ').map(h=>h.match(/../g).map(x=>parseInt(x,16)));
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
export function board(box,one){
  box.textContent='';const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';box.append(cv);
  let C=0,R=0,pitch=4,wall=null,lamps=[],w=null,r=null,ow=null,or=null,ox=0,oy=0,dpr=1,on=false,last=0,t0=performance.now(),roll=0,L=null;
  const pts=[];{const rnd=efBird.seeded(9);for(let i=0;i<5200;i++){const p=efBird.point(rnd,i%2?1:-1);pts.push([p.x,p.y,p.z,p.sh,rnd()])}}
  /* ---- the wall itself: every lamp that is off, and the seams between the panels ---- */
  function size(){dpr=Math.min(2,devicePixelRatio||1);const b=box.getBoundingClientRect(),W=b.width,H=b.height;if(W<20)return;C=W>430?150:112;pitch=W/C;R=Math.floor(H/pitch);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);oy=(H-R*pitch)/2;
    w=new Float32Array(C*R);r=new Float32Array(C*R);ow=new Float32Array(C*R);or=new Float32Array(C*R);
    wall=document.createElement('canvas');wall.width=cv.width;wall.height=cv.height;const q=wall.getContext('2d'),P=pitch*dpr;q.fillStyle='#060606';q.fillRect(0,0,cv.width,cv.height);q.fillStyle='#161615';q.beginPath();for(let y=0;y<R;y++)for(let x=0;x<C;x++){const X=(x+.5)*P,Y=(y+.5)*P+oy*dpr;q.moveTo(X+P*.34,Y);q.arc(X,Y,P*.34,0,6.3)}q.fill();
    q.fillStyle='rgba(0,0,0,.75)';for(let x=32;x<C;x+=32)q.fillRect(Math.round(x*P)-.5*dpr,0,dpr,cv.height);for(let y=32;y<R;y+=32)q.fillRect(0,Math.round(y*P+oy*dpr)-.5*dpr,cv.width,dpr);
    const lamp=(c,k)=>{const n=Math.ceil(P*3.4),s=document.createElement('canvas');s.width=s.height=n;const q=s.getContext('2d'),a=q.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);a.addColorStop(0,`rgba(${c},${.20*k*k})`);a.addColorStop(1,`rgba(${c},0)`);q.fillStyle=a;q.fillRect(0,0,n,n);q.fillStyle=`rgba(${c},${k})`;q.beginPath();q.arc(n/2,n/2,P*.35,0,6.3);q.fill();return s};
    lamps=['238,236,228','255,62,48'].map(c=>Array.from({length:9},(_,i)=>i?lamp(c,i/8):null));
    /* where things stand. wide: you on the left, the bird on the right. narrow: the same, closer together */
    const wide=C>130,foot=R-19,man=wide?{x:31,s:33}:{x:25,s:29},bird=wide?{x:C-39,y:33,s:25}:{x:C-30,y:31,s:19};
    const hand=[man.x+man.s*.235+3,Math.round(foot-man.s*1.22)],low=foot-13,m1=wide?66:49;
    L={wide,foot,man,bird,hand,low,path:[[hand[0],hand[1]],[m1-8,hand[1]],[m1-8,low],[bird.x,low],[bird.x,bird.y+9]],stops:[[m1+2,low,'20 MG'],[bird.x,low,'160 KG']]};
    L.len=[0];for(let i=1;i<L.path.length;i++)L.len.push(L.len[i-1]+Math.abs(L.path[i][0]-L.path[i-1][0])+Math.abs(L.path[i][1]-L.path[i-1][1]))}
  const put=(b,x,y,v)=>{x|=0;y|=0;if(x<0||y<0||x>=C||y>=R)return;const i=y*C+x;if(v>b[i])b[i]=v};
  const width=s=>s.length*6-1,text=(b,s,x,y,v=1,x0=0,x1=C)=>{x=Math.round(x);for(const ch of s){const f=FONT[ch.charCodeAt(0)-32]||FONT[0];for(let i=0;i<5;i++)if(x+i>=x0&&x+i<x1)for(let j=0;j<7;j++)if(f[i]>>j&1)put(b,x+i,y+j,v);x+=6}};
  const at=s=>{const{path:p,len:l}=L;let i=1;while(i<l.length-1&&s>l[i])i++;const k=cl((s-l[i-1])/(l[i]-l[i-1]));return[mix(p[i-1][0],p[i][0],k),mix(p[i-1][1],p[i][1],k)]};
  /* a person out of capsules. up: how far the arms are raised, in radians from hanging down */
  function person(up,elbow){const{x:X,s:S}=L.man,F=L.foot,J=[];for(const d of[-1,1]){const sx=d*.185,sy=1.42,ex=sx+d*Math.sin(up)*.29,ey=sy-Math.cos(up)*.29,a2=up+elbow,hx=ex+d*Math.sin(a2)*.31,hy=ey-Math.cos(a2)*.31;J.push([sx,sy,ex,ey,.055],[ex,ey,hx,hy,.045],[d*.075,.92,d*.10,.50,.085],[d*.10,.50,d*.115,.05,.062],[d*.115,.03,d*.17,.03,.035])}
    J.push([0,1.64,0,1.68,.105],[0,1.36,0,1.50,.055],[-.10,1.36,.10,1.36,.115],[-.07,1.12,.07,1.12,.125],[-.075,.95,.075,.95,.115]);
    for(let y=Math.floor(F-2.05*S);y<=F;y++)for(let x=Math.floor(X-.82*S);x<=X+.82*S;x++){const px=(x+.5-X)/S,py=(F-y-.5)/S;let d=9;for(const[ax,ay,bx,by,q]of J){const vx=bx-ax,vy=by-ay,k=cl(((px-ax)*vx+(py-ay)*vy)/(vx*vx+vy*vy||1e-6)),e=Math.hypot(px-ax-vx*k,py-ay-vy*k)-q;if(e<d)d=e}
      const c=cl(.5-d*S);if(c>.3)put(w,x,y,c*.66)}
    const e=J[0];return[X-mix(e[0],e[2],.62)*S,F-mix(e[1],e[3],.62)*S]}
  /* the bird, turned a little towards us. fed: how much of it is you. beat: the wings */
  function flier(t,beat,fed){const{x:X,y:Y,s:S}=L.bird,yaw=Math.sin(t*.5)*.22,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(.92),sp=Math.sin(.92);
    for(const[a,b,c,sh,q]of pts){const ax=Math.abs(a),yy=b+beat*Math.pow(ax/1.37,1.5)*.42+Math.max(0,ax-.85)*.16,x=a*cy+c*sy,z=-a*sy+c*cy,v=yy*cp+z*sp,mine=ax/1.45*.72+q*.22<fed;put(mine?r:w,X+x*S+.5,Y-v*S+.5,mine?.72+.28*Math.sin(t*3-ax*5):Math.min(.72,.16+sh*.52))}}
  const news=()=>{const F=one,d=F&&F.data,S=window.efStations||[];if(!d)return'FEED A VULTURE YOUR FLESH   ';const no=n=>'EF-2034-'+String(n).padStart(5,'0'),f=d.feathers[d.feathers.length-1],plain=s=>s.normalize('NFD').replace(/[^\x20-\x7e]/g,'').toUpperCase();
    const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?m+' MIN AGO':m<2880?Math.round(m/60)+' H AGO':Math.round(m/1440)+' DAYS AGO'};
    return[d.total?`${d.total} ${d.total===1?'PERSON HAS':'PEOPLE HAVE'} BECOME A FEATHER`:'NOBODY HAS GIVEN YET',f?`LAST: ${no(f.n)} FOR ${plain((S[f.s]||{}).n||'')}, ${ago(f.t)}`:'',F.mine?`YOU ARE ${no(F.mine.n)}`:`NEXT: ${no(d.total+1)}, YOU`].filter(Boolean).join('     ')+'     '};
  let msg='';
  const LOOP=16.5;
  function draw(now,dt){const t=(now-t0)/1000,u=t%LOOP;if(!L)return;w.fill(0);r.fill(0);const{path,len,stops,man,bird,wide,foot}=L,total=len[len.length-1];
    /* 0 to 2.4 two strangers. 2.4 to 8 a piece of you travels and grows. 8 to 10.6 the bird fills with you. After that you move as one */
    const go=ss(2.4,8,u)*total,fed=ss(7.9,10.6,u)*1.05*(1-ss(LOOP-.7,LOOP-.1,u)),both=ss(10.6,12,u)*(1-ss(LOOP-1.4,LOOP-.4,u)),ph=t*3.1,beat=mix(Math.sin(t*1.7)*.45,Math.sin(ph),Math.max(both,.2*fed)),out=1-ss(LOOP-.8,LOOP-.2,u);
    const spot=person(mix(.16,1.42+Math.sin(ph-.15)*.42,both),mix(.05,.12+Math.sin(ph-.5)*.22,both));flier(t,beat,fed);
    /* the line. White until you have passed */
    for(let s=0;s<=total;s+=2){const[x,y]=at(s);put(w,x+.5,y+.5,.26)}
    const f=out*(go>0?1:0);if(f>0)for(let s=0;s<=go;s++){const[x,y]=at(s),k=(s*.09-t*2.2)%1,p=.42+.58*Math.pow(1-(k<0?k+1:k),3);put(r,x+.5,y+.5,p*f)}
    if(f>0&&go<total){const[x,y]=at(go),n=go<len[2]+4?0:go<stops[1][0]-stops[0][0]+len[2]?1:3;for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)if(a*a+b*b<=n*n+1)put(r,x+a+.5,y+b+.5,1)}
    /* the two stops: a grain, then a great deal of you */
    stops.forEach(([x,y,s],i)=>{const here=go>=len[2]+(x-path[2][0]),q=i?4:1,gr=here?i?Math.min(1,(go-len[2]-(x-path[2][0]))/9+.3):1:0;for(let a=-q-1;a<=q+1;a++)for(let b=-q-1;b<=q+1;b++){const edge=Math.abs(a)===q+1||Math.abs(b)===q+1;if(edge)put(w,x+a,y+b,here?.7:.3);else if(here&&Math.max(Math.abs(a),Math.abs(b))<=q*gr)put(r,x+a,y+b,out);else{w[(y+b)*C+x+a]=0}}
      text(w,s,x-width(s)/2+(wide?(i?0:3):(i?6:-4)),y+8,here?.95*out+.1:.28)});
    /* a piece is missing from your arm, and that is where the line begins */
    {const X=Math.round(spot[0]),Y=Math.round(spot[1]),b=u<2.4?(u*2.2%1<.5?1:.2):1,[hx,hy]=L.hand;put(r,X,Y,b);put(r,X+1,Y,b*.8);put(r,X,Y+1,b*.8);put(r,X+1,Y+1,b*.8);
      /* the line holds on to your arm when it moves */
      const n=Math.max(Math.abs(hx-X),Math.abs(hy-Y));for(let k=1;k<n;k++){const x=mix(X,hx,k/n)+.5,y=mix(Y,hy,k/n)+.5;if(go>0)put(r,x,y,.6*out);else put(w,x,y,k%2?.26:0)}}
    text(w,'YOU',man.x-8,foot-man.s*1.86-10,1);
    const turned=fed>.55,name=turned?'YOU':'VULTURE',fl=u>8.6&&u<9.8&&Math.sin(t*46)>.2;if(!fl)text(turned?r:w,name,bird.x-width(name)/2,Math.max(1,bird.y-bird.s*.62-11),1);
    /* the news at the bottom */
    if(!msg)msg=news();roll+=dt*22;const ww=msg.length*6;if(roll>=ww){roll-=ww;msg=news()}for(let x=0;x<C;x++)put(w,x,R-12,.16);for(let k=-0;k*ww-roll<C;k++)text(w,msg,k*ww-roll,R-9,.92);
    paint(dt)}
  function paint(dt){const P=pitch*dpr,n=Math.ceil(P*3.4),h=n/2,keep=Math.exp(-dt*16);g.globalCompositeOperation='source-over';g.drawImage(wall,0,0);g.globalCompositeOperation='lighter';
    for(let y=0,i=0;y<R;y++)for(let x=0;x<C;x++,i++){const a=ow[i]=Math.max(w[i],ow[i]*keep),b=or[i]=Math.max(r[i],or[i]*keep);const B=Math.round(b*8),A=B>2?0:Math.round(a*8);if(A)g.drawImage(lamps[0][A],(x+.5)*P-h,(y+.5)*P+oy*dpr-h);if(B)g.drawImage(lamps[1][B],(x+.5)*P-h,(y+.5)*P+oy*dpr-h)}}
  const loop=now=>{if(!on)return;requestAnimationFrame(loop);const dt=(now-last)/1000;if(dt<1/25||document.hidden||document.documentElement.style.overflow==='hidden')return;last=now;draw(now,Math.min(.12,dt))};
  new ResizeObserver(size).observe(box);size();one&&one.on(()=>{msg=msg||''});
  new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v===on)return;on=v;if(on){last=performance.now();requestAnimationFrame(loop)}},{rootMargin:'60px'}).observe(box);
  return{draw,at(u){t0=performance.now()-u*1000}}}
