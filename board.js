/* Eternal Flight: the board behind the vulture. A wall of lamps with two numbers on it:
   how many people asked to be remembered, and how many meals the bird has had. Only the first one changes. */
const FONT={R:'7F09192946',E:'7F49494941',M:'7F020C027F',B:'7F49494936',D:'7F4141221C',F:'7F09090901',Y:'0304780403',O:'3E4141413E',U:'3F4040403F',
  0:'3E5149453E',1:'00427F4000',2:'4261514946',3:'2141454B31',4:'1814127F10',5:'2745454539',6:'3C4A494930',7:'0171090503',8:'3649494936',9:'064949291E',',':'0050300000'};
export const COLS=112,ROWS=29;
/** Draws the board on a canvas. show(n) sets the first number; it counts up to it. tick(now) returns true when the picture has changed. */
export function board(px=9){const c=document.createElement('canvas');c.width=COLS*px;c.height=ROWS*px;const g=c.getContext('2d'),off=document.createElement('canvas');off.width=c.width;off.height=c.height;
  {const q=off.getContext('2d');q.fillStyle='#050505';q.fillRect(0,0,c.width,c.height);q.fillStyle='#161615';for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){q.beginPath();q.arc((x+.5)*px,(y+.5)*px,px*.33,0,7);q.fill()}}
  const lamp=rgb=>{const n=Math.ceil(px*3),s=document.createElement('canvas');s.width=s.height=n;const q=s.getContext('2d'),a=q.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);a.addColorStop(0,`rgba(${rgb},.30)`);a.addColorStop(1,`rgba(${rgb},0)`);q.fillStyle=a;q.fillRect(0,0,n,n);q.fillStyle=`rgb(${rgb})`;q.beginPath();q.arc(n/2,n/2,px*.38,0,7);q.fill();return s},
    W=lamp('240,238,230'),R=lamp('255,64,50'),put=(l,x,y)=>g.drawImage(l,(x+.5)*px-l.width/2,(y+.5)*px-l.height/2),
    text=(l,s,x,y,right)=>{if(right)x-=s.length*6-1;for(const ch of s){const f=FONT[ch];if(f)for(let i=0;i<5;i++){const col=parseInt(f.slice(i*2,i*2+2),16);for(let j=0;j<7;j++)if(col>>j&1)put(l,x+i,y+j)}x+=6}};
  let want=null,from=0,t0=0,was='',flash=-9;
  const draw=n=>{g.globalCompositeOperation='source-over';g.drawImage(off,0,0);g.globalCompositeOperation='lighter';text(W,'REMEMBERED',4,5);if(out.word||n!==null)text(W,out.word||String(n),COLS-4,5,true);text(R,'FED',4,17);text(R,'0',COLS-4,17,true)};
  /* word: shown in place of the number, for the picture that a shared link has */
  const out={word:'',redraw(){was='';draw(want)},canvas:c,show(n){if(n===want)return;from=want===null?0:want;t0=performance.now()/1000;if(want!==null)flash=t0;want=n},
    tick(now){const k=want===null?0:Math.min(1,(now-t0)/(from?0.5:1.5)),n=want===null?null:Math.round(from+(want-from)*(1-Math.pow(1-k,3))),on=now-flash>1.4||Math.sin((now-flash)*26)>-.2,s=n+'/'+on;if(s===was)return false;was=s;draw(on?n:null);return true}};draw(null);return out}
