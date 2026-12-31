/* Eternal Flight: the drawing on a ticket. A real feather keeps a record of how it grew, as bars across it.
   Here the bars come from how a hand moved while signing: wide where it was quick, close together where it was slow, and split where it trembled.
   It is line work only, so that a tattooist can use it as it is. The ring at the foot is left empty: that is where the needle goes. */
export const BARS=48;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
/** pts: [x,y,ms,pen] in page pixels. Keeps the speeds and the trembling, and nothing about the shape. */
export function handOf(pts){const seg=[];let T=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(b[3]!==a[3])continue;const dt=clamp(b[2]-a[2],1,400),d=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([T,T+dt,d/dt]);T+=dt}
  if(T<300||seg.length<6)return null;const v=new Array(BARS).fill(0),w=T/BARS;for(const[a,b,s]of seg)for(let k=Math.floor(a/w);k<BARS&&k*w<b;k++){const o=Math.min(b,(k+1)*w)-Math.max(a,k*w);if(o>0)v[k]+=s*o/w}
  const so=[...v].sort((a,b)=>a-b),hi=so[Math.floor(BARS*.92)]||1e-6,r=v.map(x=>Math.round(clamp(Math.pow(x/hi,.8))*35));
  /* trembling: how much longer the line is than the same line smoothed */
  let raw=0,sm=0;const q=pts.map((p,i)=>{let x=0,y=0,n=0;for(let k=-3;k<=3;k++){const o=pts[i+k];if(o&&o[3]===p[3]){x+=o[0];y+=o[1];n++}}return[x/n,y/n]});for(let i=1;i<pts.length;i++)if(pts[i][3]===pts[i-1][3]){raw+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);sm+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])}
  const j=Math.round(clamp((raw/Math.max(sm,1)-1)*3.2)*100);return new Set(r).size<3?null:{r:r.map(x=>x.toString(36)).join(''),j,d:Math.round(clamp(T,150,600000))}}
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
/** The number on a ticket comes from the same hand, so it is the same wherever the ticket goes. */
export const numberOf=h=>'EF-2034-'+String(1+hash(h.r+'/'+h.j+'/'+h.d)%99999).padStart(5,'0');
/** The hand on the sample ticket. */
export const SAMPLE={r:'8dhlosvxyzyxurnjfb9779chmquyzzywtplgb86579dinsvz',j:24,d:2600};
const profile=(()=>{const m=new Map();return h=>{const k=h.r;let o=m.get(k);if(o)return o;const v=[...h.r].map(c=>parseInt(c,36)/35),W=160,b=new Float32Array(W);let ph=.12;for(let x=0;x<W;x++){const u=x/(W-1)*(v.length-1),i=Math.floor(u),s=lerp(v[i],v[Math.min(v.length-1,i+1)],u-i);ph+=9/W/(.36+1.2*s);b[x]=.5+.5*Math.sin(ph*Math.PI*2)}if(m.size>200)m.clear();m.set(k,b);return b}})();
/** Draws the feather upward from the ring, whose middle is at 0,0. L: length. The caller sets strokeStyle. */
export function quill(c,L,hand,{ring=true,fine=1,hole=1,bold=1}={}){const S=L/700,b=profile(hand),R=15*S*hole,F=L-R,bend=-26*S,wl=74*S,wr=112*S;let sd=1+hash(hand.r)%2147483645;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,sp=t=>[bend*4*t*(1-t),-R-F*t];
  c.save();c.lineCap='round';c.lineJoin='round';
  if(ring){c.lineWidth=3.6*S;c.beginPath();c.arc(0,0,R,0,6.2832);c.stroke()}
  c.lineWidth=5*S*bold;c.beginPath();c.moveTo(...sp(0));for(let i=1;i<=40;i++)c.lineTo(...sp(i/40));c.stroke();c.lineWidth=7.6*S;c.beginPath();c.moveTo(...sp(0));c.lineTo(...sp(.12));c.stroke();
  const n=Math.round(78*fine),tear=.012+.075*hand.j/100;
  for(const s of[-1,1]){let gap=0;for(let i=0;i<n;i++){const t=.13+.86*i/n,q=r(),q2=r();if(gap>0){gap--;continue}if(q<tear){gap=1+Math.floor(q2*2.4);continue}
      const w=(s<0?wl:wr)*Math.pow(Math.sin(Math.min(1,(t-.09)*1.12)*Math.PI*.5),.55)*Math.pow(Math.max(0,1-Math.pow(t,5.5)),.6)*(.96+q2*.05),[x,y]=sp(t),k=b[Math.min(b.length-1,Math.floor(t*b.length))],x1=x+s*w*.52,y1=y-w*.24,x2=x+s*w,y2=y-w*.76;
      /* a dark bar is a whole barb. In a light bar only its tip is drawn, which keeps the outline */
      if(k>.42){c.lineWidth=lerp(2.2,4.2,clamp((k-.42)/.5))*S*bold;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x1,y1,x2,y2);c.stroke()}
      else{const a=.74,m=1-a,X=m*m*x+2*m*a*x1+a*a*x2,Y=m*m*y+2*m*a*y1+a*a*y2;c.lineWidth=2.1*S*bold;c.beginPath();c.moveTo(X,Y);c.lineTo(x2,y2);c.stroke()}}}
  /* down at the foot */
  c.lineWidth=1.9*S;for(let i=0;i<11;i++){const t=.045+.09*r(),[x,y]=sp(t),s=r()<.5?-1:1;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+s*14*S,y-6*S,x+s*(20+r()*16)*S,y+12*(r()-.3)*S,x+s*(26+r()*18)*S,y+(-14+r()*22)*S);c.stroke()}
  c.restore()}
window.efQuill={quill,handOf,numberOf,SAMPLE};
