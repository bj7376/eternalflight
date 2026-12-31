/* Eternal Flight: the board on the landing page. A wall of round lamps that says one thing: you and the vulture are joined.
   White lamps are the world, red lamps are you. A red lamp leaves your arm, reaches a wing, and fills the bird. Then you move as one.
   How much of you it takes, and why, is told further down the page. */
const FONT={E:'7F49494941',L:'7F40404040',O:'3E4141413E',R:'7F09192946',T:'03017F0103',U:'3F4040403F',V:'1F2040201F',Y:'0304780403'};
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const LOOP=11.5,PASS=[1.5,4.2],FILL=[4.1,6.0],JOIN=[6.0,7.2];
export function board(box){
  box.textContent='';const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';box.append(cv);
  let C=0,R=0,pitch=6,wall=null,lamps=[],w=null,r=null,ow=null,or=null,oy=0,dpr=1,on=false,last=0,t0=performance.now(),L=null;
  /* both figures are drawn like a road sign on a very small canvas, one pixel for each lamp */
  const sk=[0,0].map(()=>document.createElement('canvas').getContext('2d',{willReadFrequently:true}));
  /* ---- the wall itself: every lamp that is off ---- */
  function size(){dpr=Math.min(2,devicePixelRatio||1);const b=box.getBoundingClientRect(),W=b.width,H=b.height;if(W<20)return;const wide=W/H>1.2;C=wide?136:108;pitch=W/C;R=Math.floor(H/pitch);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);oy=(H-R*pitch)/2;
    for(const q of sk){q.canvas.width=C;q.canvas.height=R}[w,r,ow,or]=[0,0,0,0].map(()=>new Float32Array(C*R));
    wall=document.createElement('canvas');wall.width=cv.width;wall.height=cv.height;const q=wall.getContext('2d'),P=pitch*dpr;q.fillStyle='#060606';q.fillRect(0,0,cv.width,cv.height);q.fillStyle='#151514';q.beginPath();for(let y=0;y<R;y++)for(let x=0;x<C;x++){const X=(x+.5)*P,Y=(y+.5)*P+oy*dpr;q.moveTo(X+P*.36,Y);q.arc(X,Y,P*.36,0,6.3)}q.fill();
    const lamp=(c,k)=>{const n=Math.ceil(P*3.2),s=document.createElement('canvas');s.width=s.height=n;const q=s.getContext('2d'),a=q.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);a.addColorStop(0,`rgba(${c},${.20*k*k})`);a.addColorStop(1,`rgba(${c},0)`);q.fillStyle=a;q.fillRect(0,0,n,n);q.fillStyle=`rgba(${c},${k})`;q.beginPath();q.arc(n/2,n/2,P*.38,0,6.3);q.fill();return s};
    lamps=['238,236,228','255,62,48'].map(c=>Array.from({length:9},(_,i)=>i?lamp(c,i/8):null));
    /* you on the left, the bird on the right, the wing at the height of your arm */
    const S=wide?33:27,top=Math.round((R-(S*1.80+13))/2+(wide?2:0)),foot=top+Math.round(S*1.80),bs=wide?22.5:18;
    L={foot,man:{x:wide?31:25,s:S},bird:{x:C-(wide?35:28),y:foot-S*1.16,s:bs},base:foot+6}}
  const put=(b,x,y,v)=>{x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=C||y>=R)return;const i=y*C+x;if(v>b[i])b[i]=v};
  const text=(b,s,cx,y,v=1)=>{let x=Math.round(cx-(s.length*6-1)/2);for(const ch of s){const f=FONT[ch];for(let i=0;i<5;i++){const col=parseInt(f.slice(i*2,i*2+2),16);for(let j=0;j<7;j++)if(col>>j&1)put(b,x+i,y+j,v)}x+=6}};
  /* a person. up: how far the arms are raised, in radians from hanging down. Gives back the spot on the arm, and the hand */
  function person(q,up,elbow){const{x:X,s:S}=L.man,F=L.foot,P=(x,y)=>[X+x*S,F-y*S];q.fillStyle=q.strokeStyle='#fff';q.lineCap=q.lineJoin='round';
    q.beginPath();q.ellipse(...P(0,1.665),.098*S,.122*S,0,0,6.3);q.fill();q.lineWidth=.10*S;q.beginPath();q.moveTo(...P(0,1.40));q.lineTo(...P(0,1.56));q.stroke();
    q.lineWidth=.07*S;q.beginPath();[[-.165,1.425],[.165,1.425],[.135,1.12],[.130,.90],[-.130,.90],[-.135,1.12]].forEach((a,i)=>q[i?'lineTo':'moveTo'](...P(...a)));q.closePath();q.fill();q.stroke();
    let out;for(const d of[1,-1]){q.lineWidth=.135*S;q.beginPath();q.moveTo(...P(d*.087,.90));q.lineTo(...P(d*.092,.48));q.stroke();q.lineWidth=.108*S;q.beginPath();q.moveTo(...P(d*.092,.50));q.lineTo(...P(d*.095,.06));q.stroke();
      const sx=d*.178,sy=1.405,ex=sx+d*Math.sin(up)*.29,ey=sy-Math.cos(up)*.29,a=up+elbow,hx=ex+d*Math.sin(a)*.30,hy=ey-Math.cos(a)*.30;q.lineWidth=.098*S;q.beginPath();q.moveTo(...P(sx,sy));q.lineTo(...P(ex,ey));q.lineTo(...P(hx,hy));q.stroke();if(d>0)out=[P(mix(sx,ex,.62),mix(sy,ey,.62)),P(hx,hy)]}
    return out}
  /* the bird from below, as you see one: broad wings, open fingers, a short tail. beat bends the wings */
  const EDGE=[[0,.15],[.10,.17],[.30,.21],[.58,.27],[.84,.25],[1.02,.17]],BACK=[[1.02,-.22],[.80,-.235],[.56,-.28],[.30,-.26],[.11,-.20]],TIPS=[[1.27,.25],[1.38,.155],[1.43,.045],[1.42,-.07],[1.34,-.175],[1.21,-.255]],
    lift=(x,beat)=>beat*Math.pow(x/1.4,1.6)*.46+Math.max(0,x-.8)*.10,at=(x,z,beat)=>[L.bird.x+x*L.bird.s,L.bird.y-(z*.92+lift(Math.abs(x),beat))*L.bird.s];
  function flier(q,beat){const S=L.bird.s;q.fillStyle=q.strokeStyle='#fff';q.lineCap='round';q.lineJoin='round';q.beginPath();
    [...EDGE,...BACK].forEach(([x,z],i)=>q[i?'lineTo':'moveTo'](...at(x,z,beat)));[...BACK].reverse().concat([...EDGE].reverse()).forEach(([x,z])=>q.lineTo(...at(-x,z,beat)));q.closePath();q.fill();
    q.lineWidth=Math.max(1.05,.058*S);for(const d of[1,-1])TIPS.forEach(([x,z],i)=>{q.beginPath();q.moveTo(...at(d*.92,.13-i*.062,beat));q.lineTo(...at(d*x,z,beat));q.stroke()});
    q.beginPath();[[-.09,-.18],[.09,-.18],[.19,-.47],[.07,-.52],[-.07,-.52],[-.19,-.47]].forEach((a,i)=>q[i?'lineTo':'moveTo'](...at(...a,0)));q.closePath();q.fill();
    q.beginPath();q.ellipse(...at(0,0,0),.125*S,.30*S,0,0,6.3);q.fill();q.lineWidth=.095*S;q.beginPath();q.moveTo(...at(0,.2,0));q.lineTo(...at(0,.36,0));q.stroke();
    return at(-1.43,.045,beat)}
  function draw(now,dt){if(!L)return;const t=(now-t0)/1000,u=t%LOOP;w.fill(0);r.fill(0);
    const back=ss(LOOP-1.1,LOOP-.3,u),go=ss(...PASS,u),fed=ss(...FILL,u)*(1-back),both=ss(...JOIN,u)*(1-back),ph=t*3.0,beat=mix(Math.sin(t*1.6)*.30,Math.sin(ph)*.85,both);
    const[A,B]=sk;for(const q of sk){q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,C,R)}
    const[[ax,ay],[hx,hy]]=person(A,mix(.15,1.46+Math.sin(ph)*.36,both),mix(.05,.08+Math.sin(ph-.4)*.20,both)),[bx,by]=flier(A,beat);
    /* what is you turns red, from the wing you touch to the other tip */
    if(fed>0){const x=L.bird.x+(-1.55+3.1*fed)*L.bird.s;B.save();B.beginPath();B.rect(L.bird.x-1.7*L.bird.s,0,x-L.bird.x+1.7*L.bird.s,R);B.clip();flier(B,beat);B.restore()}
    const da=A.getImageData(0,0,C,R).data,db=B.getImageData(0,0,C,R).data,bl=L.bird.x-1.6*L.bird.s;for(let i=0;i<w.length;i++){const a=da[i*4+3]/255,b=db[i*4+3]/255;if(b>.16)r[i]=b*(.84+.16*Math.sin(t*3-Math.abs(i%C-L.bird.x)*.16));else if(a>.16)w[i]=a*.74}
    /* the line runs straight across, and along your arm once it is raised */
    const mx=mix((ax+bx)/2,hx,both),my=mix((ay+by)/2,hy,both),n1=Math.hypot(mx-ax,my-ay),n2=Math.hypot(bx-mx,by-my),n=Math.max(2,Math.round(n1+n2)),on1=s=>{const q=s*(n1+n2);return q<n1?[mix(ax,mx,q/n1),mix(ay,my,q/n1)]:[mix(mx,bx,(q-n1)/n2),mix(my,by,(q-n1)/n2)]},lit=go*(1-back);
    /* one line, from your arm to its wing */
    for(let k=0;k<=n;k++){const s=k/n,[x,y]=on1(s);if(s<=lit&&go>0){const p=(s*2.2-t*1.5)%1;put(r,x,y,.50+.50*Math.pow(1-(p<0?p+1:p),3))}else if(k%2===0&&s>.10)put(w,x,y,.32)}
    /* what leaves your arm is one lamp. What arrives is more */
    const beatIn=u<PASS[0]?(u*2.2%1<.55?1:.25):1;for(const[a,b]of[[0,0],[0,-1],[-1,0],[-1,-1]])put(r,ax+a,ay+b,beatIn);
    if(go>0&&go<1&&u<FILL[0]+.2){const[X,Y]=on1(go),x=Math.floor(X),y=Math.floor(Y),q=go<.33?0:go<.7?1:2;for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)if(a*a+b*b<=q*q+1)put(r,x+a,y+b,1)}
    text(w,'YOU',L.man.x,L.base,1);
    /* the name under the bird changes */
    const turned=fed>.6,flick=u>FILL[0]+.7&&u<FILL[1]+.1&&Math.sin(t*44)>.25;if(!flick)text(turned?r:w,turned?'YOU':'VULTURE',L.bird.x,L.base,1);
    paint(dt)}
  function paint(dt){const P=pitch*dpr,h=Math.ceil(P*3.2)/2,keep=Math.exp(-dt*22);g.globalCompositeOperation='source-over';g.drawImage(wall,0,0);g.globalCompositeOperation='lighter';
    for(let y=0,i=0;y<R;y++)for(let x=0;x<C;x++,i++){const a=ow[i]=Math.max(w[i],ow[i]*keep),b=or[i]=Math.max(r[i],or[i]*keep),B=Math.round(b*8),A=B>2?0:Math.round(a*8);if(A)g.drawImage(lamps[0][A],(x+.5)*P-h,(y+.5)*P+oy*dpr-h);if(B)g.drawImage(lamps[1][B],(x+.5)*P-h,(y+.5)*P+oy*dpr-h)}}
  const loop=now=>{if(!on)return;requestAnimationFrame(loop);const dt=(now-last)/1000;if(dt<1/31||document.hidden||document.documentElement.style.overflow==='hidden')return;last=now;draw(now,Math.min(.12,dt))};
  new ResizeObserver(size).observe(box);size();
  new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v===on)return;on=v;if(on){last=performance.now();requestAnimationFrame(loop)}},{rootMargin:'60px'}).observe(box);
  return{at(u){t0=performance.now()-u*1000}}}
