/* Eternal Flight: the lay of the land for the made-up town of Kinvale.
   Pure data from one fixed seed: heights, roads, buildings, and where everything grows. The same code runs in the browser and
   in the tool that bakes the ground texture and its shadows, so the two always agree. */
import * as THREE from 'three';
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const SIZE=1040,SEG=260,STEP=SIZE/SEG,WATER=-.8,SUN=V3(-.62,.47,.38).normalize();
export function makeTown(){
let seed=20311224;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
function hash(i,j){const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)}
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
const fbm=(x,z)=>noise(x,z)*.57+noise(x*2.1+5,z*2.1+9)*.29+noise(x*4.3+11,z*4.3+3)*.14;
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1),0,1);return[Math.hypot(px-ax-dx*t,pz-az-dz*t),t]}
const TOWN={x:-150,z:30,r:118},PLAZA={x:-150,z:58,r:24},STATION={x:178,z:-172,r:40,y:26},LAB={x:74,z:-22},CLINIC={x:-70,z:8},STUDIO={x:-180,z:4},FARM={x:66,z:182};
const FLATS=[[TOWN.x,TOWN.z,TOWN.r,4],[-70,20,42,4],[LAB.x,LAB.z,34,5],[STATION.x,STATION.z,STATION.r,STATION.y],[FARM.x,FARM.z,88,3.5]];
const RIVER=[[-40,-520],[-10,-330],[-30,-170],[18,-50],[6,50],[-12,150],[-52,270],[-40,520]];
const riverCurve=new THREE.CatmullRomCurve3(RIVER.map(([x,z])=>V3(x,0,z)),false,'catmullrom',.5).getSpacedPoints(90);
function riverDist(x,z){let d=1e9;for(let i=1;i<riverCurve.length;i++){const a=riverCurve[i-1],b=riverCurve[i];if(Math.min(a.z,b.z)-z>d||z-Math.max(a.z,b.z)>d)continue;d=Math.min(d,segDist(x,z,a.x,a.z,b.x,b.z)[0])}return d}
function ground0(x,z){
  let h=2+fbm(x/150+3,z/150+7)*30-9;h=Math.max(h,1.2);
  const r=Math.hypot(x,z),gorge=smooth(18,150,riverDist(x,z)),ridge=1-Math.abs(noise(x/74+31,z/74+17)*2-1);h+=smooth(290,480,r)*(26+120*fbm(x/90,z/90)*(.45+.9*ridge))*(.10+.90*gorge);
  h+=smooth(150,330,-z)*smooth(-40,200,x)*24*fbm(x/55+20,z/55);
  for(const[fx,fz,fr,fy]of FLATS){const d=Math.hypot(x-fx,z-fz),k=1-smooth(fr*.82,fr*1.5,d);h=h*(1-k)+fy*k}
  return h}
/* roads: smooth centre lines, each with its own gentle height profile */
const roads=[];
function road(points,width=9,dirt=false){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>V3(x,0,z)),false,'catmullrom',.35),n=Math.max(2,Math.ceil(curve.getLength()/3)),P=curve.getSpacedPoints(n);let ys=P.map(p=>Math.max(ground0(p.x,p.z),3.2));
  for(let k=0;k<14;k++)ys=ys.map((y,i)=>i&&i<ys.length-1?(ys[i-1]+y*2+ys[i+1])/4:y);P.forEach((p,i)=>p.y=ys[i]);
  const len=[0];for(let i=1;i<P.length;i++)len.push(len[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));const R={P,len,L:len[len.length-1],width,dirt};roads.push(R);return R}
const straight=(a,b)=>{const n=4,o=[];for(let i=0;i<=n;i++)o.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);return o};
const mainRoad=road([[-262,30],[-200,30],[-150,30],[-95,30],[-50,31],[0,30],[40,18],[60,6],[74,2]],11);
const EW=[-25,30,85],NS=[-205,-150,-95];
[-25,85].forEach(z=>road(straight([-232,z],[-72,z])));NS.forEach(x=>{if(x===-150){road(straight([x,-58],[x,30]));road(straight([x,85],[x,116]))}else road(straight([x,-58],[x,116]))});
const stationRoad=road([[74,2],[104,-12],[122,-48],[108,-86],[120,-122],[150,-134],[158,-152]],9);
road([[-95,85],[-78,122],[-40,146],[-10,152],[24,160],[56,160],[110,150],[150,118],[170,60],[150,20],[104,-12]],7,true);
road([[-232,30],[-270,70],[-285,150],[-240,220],[-130,240],[-40,190],[-10,152]],6,true);
const roadGrid=new Map();
roads.forEach(R=>R.P.forEach((p,i)=>{if(!i)return;const q=R.P[i-1];
  for(let X=Math.floor((Math.min(p.x,q.x)-16)/16);X<=Math.floor((Math.max(p.x,q.x)+16)/16);X++)for(let Z=Math.floor((Math.min(p.z,q.z)-16)/16);Z<=Math.floor((Math.max(p.z,q.z)+16)/16);Z++){const key=X+','+Z;(roadGrid.get(key)||roadGrid.set(key,[]).get(key)).push([q,p,R])}}));
function roadAt(x,z){let best=1e9,y=0,w=9,dirt=false;for(const[a,b,R]of roadGrid.get(Math.floor(x/16)+','+Math.floor(z/16))||[]){const[d,t]=segDist(x,z,a.x,a.z,b.x,b.z),e=d-R.width/2;if(e<best){best=e;y=a.y+(b.y-a.y)*t;w=R.width;dirt=R.dirt}}return{d:best,y,w,dirt}}
function landH(x,z){let h=ground0(x,z);const r=roadAt(x,z);if(r.d<14){const k=1-smooth(1.5,14,r.d);h=h*(1-k)+(r.y-.15)*k}
  const d=riverDist(x,z);if(d<26)h=Math.min(h,-5+Math.pow(d/26,2)*11);return h}
const H=new Float32Array((SEG+1)*(SEG+1));for(let j=0;j<=SEG;j++)for(let i=0;i<=SEG;i++)H[j*(SEG+1)+i]=landH(-SIZE/2+i*STEP,-SIZE/2+j*STEP);
function height(x,z){const gx=clamp((x+SIZE/2)/STEP,0,SEG-.001),gz=clamp((z+SIZE/2)/STEP,0,SEG-.001),i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,a=H[j*(SEG+1)+i],b=H[j*(SEG+1)+i+1],c=H[(j+1)*(SEG+1)+i],d=H[(j+1)*(SEG+1)+i+1];return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const slopeAt=(x,z)=>Math.hypot(height(x+3,z)-height(x-3,z),height(x,z+3)-height(x,z-3))/6;
const FIELDS=[];[[18,188,30,40,'corn'],[54,192,32,44,'wheat'],[92,188,34,38,'pumpkin'],[34,236,44,28,'wheat'],[86,232,40,30,'leaf'],[128,190,26,46,'corn'],[46,132,36,26,'leaf'],[96,124,34,24,'wheat']].forEach(([x,z,w,d,k])=>FIELDS.push({x,z,w,d,k}));
const inField=(x,z,m=0)=>FIELDS.find(f=>Math.abs(x-f.x)<f.w/2+m&&Math.abs(z-f.z)<f.d/2+m);

/* ------------------------------------------------ mesh builder ------------------------------------------------ */
/* aW: kind of wall, a random number, wall height, wall width. kinds: 0 plain, 1 house, 2 town house, 3 shop, 4 flats, 5 civic, 6 roof tiles, 7 wood */
function Builder(){const pos=[],cl=[],uv=[],aw=[],c=new THREE.Color();let W=[0,0,1,1],shade=null;
  const tri=(a,b,d,color,ua=[0,0],ub=[0,0],uc=[0,0])=>{c.set(color);pos.push(...a,...b,...d);for(const p of[a,b,d]){const k=shade?shade(p):1;cl.push(c.r*k,c.g*k,c.b*k);aw.push(...W)}uv.push(...ua,...ub,...uc)};
  return{pos,cl,uv,aw,kind(k=0,s=0,h=1,w=1){W=[k,s,h,w];return this},shade(f){shade=f;return this},tri,quad(a,b,d,e,color,u=[[0,0],[1,0],[1,1],[0,1]]){tri(a,b,d,color,u[0],u[1],u[2]);tri(a,d,e,color,u[0],u[2],u[3])},
    box(x,y,z,w,h,d,color,top,k){const a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+h,q=W;const s=k||q,uvs=v=>[[0,0],[v,0],[v,h],[0,h]];
      W=[s[0],s[1],h,w];this.quad([a,y,f],[b,y,f],[b,t,f],[a,t,f],color,uvs(w));W=[s[0],s[1]+.13,h,w];this.quad([b,y,e],[a,y,e],[a,t,e],[b,t,e],color,uvs(w));
      W=[s[0],s[1]+.29,h,d];this.quad([b,y,f],[b,y,e],[b,t,e],[b,t,f],color,uvs(d));W=[s[0],s[1]+.41,h,d];this.quad([a,y,e],[a,y,f],[a,t,f],[a,t,e],color,uvs(d));
      W=[0,0,1,1];this.quad([a,t,f],[b,t,f],[b,t,e],[a,t,e],top||color);W=q}}}
const walls=Builder(),roofs=Builder(),plain=Builder(),streets=Builder();
const blocks=[],solid=(x,z,w,d,top)=>blocks.push([x-w/2,x+w/2,z-d/2,z+d/2,top]);
const cellOf=(x,z)=>Math.floor(x/24)+','+Math.floor(z/24);let blockGrid=null;
const roofAt=(x,z)=>{if(!blockGrid||blockGrid.n!==blocks.length){blockGrid=new Map();blockGrid.n=blocks.length;for(const b of blocks)for(let i=Math.floor(b[0]/24);i<=Math.floor(b[1]/24);i++)for(let j=Math.floor(b[2]/24);j<=Math.floor(b[3]/24);j++){const k=i+','+j;(blockGrid.get(k)||blockGrid.set(k,[]).get(k)).push(b)}}
  let t=-1e9;for(const b of blockGrid.get(cellOf(x,z))||[])if(x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]&&b[4]>t)t=b[4];return t};
/* small box with no windows, on the plain mesh */
const bit=(x,y,z,w,h,d,c,top)=>plain.kind(0).box(x,y,z,w,h,d,c,top);

/* ---- streets, kerbs, bridges ---- */
{const B=streets;
  for(const R of roads){const half=R.width/2,off=(i,s,lift)=>{const p=R.P[i],a=R.P[Math.max(0,i-1)],b=R.P[Math.min(R.P.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return[p.x-dz/l*s,p.y+lift,p.z+dx/l*s]};
    const cross=(x,z)=>roads.some(Q=>Q!==R&&!Q.dirt&&!R.dirt&&Q.P.some((q,k)=>k&&segDist(x,z,Q.P[k-1].x,Q.P[k-1].z,q.x,q.z)[0]<Q.width/2+2.2));
    for(let i=1;i<R.P.length;i++){const lift=.2+(R.dirt?0:.06)+(R.width>10?.04:0),p=R.P[i],wet=riverDist(p.x,p.z)<28,inT=Math.hypot(p.x-TOWN.x,p.z-TOWN.z)<TOWN.r+4&&!R.dirt;
      const X=cross((p.x+R.P[i-1].x)/2,(p.z+R.P[i-1].z)/2);
      B.kind(R.dirt?8:9,0,R.L,R.width).quad(off(i-1,-half,lift),off(i-1,half,lift),off(i,half,lift),off(i,-half,lift),R.dirt?'#a5825a':'#5a5960',[[0,R.len[i-1]],[1,R.len[i-1]],[1,R.len[i]],[0,R.len[i]]]);B.kind(0);
      if(!R.dirt&&!X&&i%3===0)B.quad(off(i-1,-.16,lift+.05),off(i-1,.16,lift+.05),off(i,.16,lift+.05),off(i,-.16,lift+.05),'#efe6c8');
      if(!R.dirt&&!X&&!wet)for(const s of[-1,1])B.quad(off(i-1,s*(half-.55)-.09,lift+.045),off(i-1,s*(half-.55)+.09,lift+.045),off(i,s*(half-.55)+.09,lift+.045),off(i,s*(half-.55)-.09,lift+.045),'#cfc9ba');
      /* pavements in town, a hand's breadth above the road */
      if(inT&&!X)for(const s of[-1,1]){const a0=off(i-1,s*half,lift+.32),a1=off(i,s*half,lift+.32),b0=off(i-1,s*(half+2.3),lift+.32),b1=off(i,s*(half+2.3),lift+.32),dn=q=>[q[0],q[1]-.6,q[2]];
        const Q=(a,b,c,d,col)=>s>0?B.quad(a,b,c,d,col):B.quad(b,a,d,c,col);B.kind(10);Q(a0,b0,b1,a1,'#c9bfac');B.kind(0);Q(dn(a0),a0,a1,dn(a1),'#a79e8e');Q(b0,dn(b0),dn(b1),b1,'#a79e8e')}
      if(wet)for(const s of[-half,half]){const a=off(i-1,s,lift),b=off(i,s,lift),o=s>0?1:-1,a2=off(i-1,s+o*.7,lift),b2=off(i,s+o*.7,lift);
        B.quad(a,b,[b[0],b[1]+1.7,b[2]],[a[0],a[1]+1.7,a[2]],'#d2c6af');B.quad(a2,b2,[b2[0],b2[1]+1.7,b2[2]],[a2[0],a2[1]+1.7,a2[2]],'#bfb39c');B.quad([a[0],a[1]+1.7,a[2]],[b[0],b[1]+1.7,b[2]],[b2[0],b2[1]+1.7,b2[2]],[a2[0],a2[1]+1.7,a2[2]],'#e4dac6');B.quad(a2,b2,[b2[0],b2[1]-1.9,b2[2]],[a2[0],a2[1]-1.9,a2[2]],'#978b78');
        if(i%5===0){B.box((a[0]+b[0])/2,-6,(a[2]+b[2])/2,2.2,a[1]+5.4,2.2,'#a3977f');B.box((a2[0]+b2[0])/2,a[1]+1.4,(a2[2]+b2[2])/2,1.5,.9,1.5,'#e9e0cd');}}}}
  /* zebra crossings at the town junctions */
  for(const x of NS)for(const z of EW)for(const[dx,dz]of[[9.2,0],[-9.2,0],[0,9.2],[0,-9.2]]){if(x+dx>-76&&z===30)continue;const y=Math.max(roadAt(x+dx,z+dz).y,3.2)+.34,ew=!dx,w=(z===30&&dx)?5:4;for(let k=-w+1;k<=w-1;k+=1.15){const cx=x+dx+(ew?k:0),cz=z+dz+(ew?0:k);if(roadAt(cx,cz).d>-.4)continue;const a=ew?.33:1.5,b=ew?1.5:.33;streets.quad([cx-a,y,cz+b],[cx+a,y,cz+b],[cx+a,y,cz-b],[cx-a,y,cz-b],'#e9e3d2')}}}

/* ---- buildings ---- */
const WALL=['#eadfc9','#dfbf9f','#ccd3c2','#e9cda8','#d2d8de','#d99f88','#f1eadb','#bcc6b4','#e4b88f','#c7b7c9'],ROOF=['#b8503a','#a34a3c','#8f4a3d','#6e6a72','#57707f','#8a6043'],TRIM='#f3ecdf';
function gable(x,y,z,w,d,rise,color,wall,k=[0,0,1,1]){const o=.75,a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+rise,th=.28,R=roofs;
  if(w>=d){const s=Math.hypot(d/2+o,rise);R.kind(6,rnd(),s,w);R.quad([a-o,y-.2,f+o],[b+o,y-.2,f+o],[b+o,t,z],[a-o,t,z],color,[[0,0],[w,0],[w,s],[0,s]]);R.quad([b+o,y-.2,e-o],[a-o,y-.2,e-o],[a-o,t,z],[b+o,t,z],color,[[0,0],[w,0],[w,s],[0,s]]);R.kind(0);
    for(const[q,g]of[[f+o,1],[e-o,-1]])plain.quad(...(g>0?[[a-o,y-.2-th,q],[b+o,y-.2-th,q],[b+o,y-.2,q],[a-o,y-.2,q]]:[[b+o,y-.2-th,q],[a-o,y-.2-th,q],[a-o,y-.2,q],[b+o,y-.2,q]]),TRIM);
    for(const[q,g]of[[a-o,-1],[b+o,1]])for(const m of[1,-1]){const zz=m>0?f+o:e-o;plain.quad([q,y-.2-th,zz],[q,t-th,z],[q,t,z],[q,y-.2,zz],TRIM)}
    walls.kind(k[0]&&5.5,k[1],rise,d);for(const[sx,g]of[[a,-1],[b,1]])g<0?walls.tri([sx,y,e],[sx,y,f],[sx,t-.1,z],wall,[0,0],[d,0],[d/2,rise]):walls.tri([sx,y,f],[sx,y,e],[sx,t-.1,z],wall,[0,0],[d,0],[d/2,rise]);bit(x,t-.14,z,w+o*2,.26,.42,color)}
  else{const s=Math.hypot(w/2+o,rise);R.kind(6,rnd(),s,d);R.quad([a-o,y-.2,e-o],[a-o,y-.2,f+o],[x,t,f+o],[x,t,e-o],color,[[0,0],[d,0],[d,s],[0,s]]);R.quad([b+o,y-.2,f+o],[b+o,y-.2,e-o],[x,t,e-o],[x,t,f+o],color,[[0,0],[d,0],[d,s],[0,s]]);R.kind(0);
    for(const[q,g]of[[b+o,1],[a-o,-1]])plain.quad(...(g>0?[[q,y-.2-th,f+o],[q,y-.2-th,e-o],[q,y-.2,e-o],[q,y-.2,f+o]]:[[q,y-.2-th,e-o],[q,y-.2-th,f+o],[q,y-.2,f+o],[q,y-.2,e-o]]),TRIM);
    for(const q of[e-o,f+o])for(const m of[1,-1]){const xx=m>0?b+o:a-o;plain.quad([xx,y-.2-th,q],[x,t-th,q],[x,t,q],[xx,y-.2,q],TRIM)}
    walls.kind(k[0]&&5.5,k[1],rise,w);for(const[sz,g]of[[e,-1],[f,1]])g>0?walls.tri([a,y,sz],[b,y,sz],[x,t-.1,sz],wall,[0,0],[w,0],[w/2,rise]):walls.tri([b,y,sz],[a,y,sz],[x,t-.1,sz],wall,[0,0],[w,0],[w/2,rise]);bit(x,t-.14,z,.42,.26,d+o*2,color)}
  walls.kind(0)}
function hip(x,y,z,w,d,rise,color){const o=.75,a=x-w/2-o,b=x+w/2+o,e=z-d/2-o,f=z+d/2+o,t=y+rise,r=Math.max(0,(w-d)/2)*.8,r2=Math.max(0,(d-w)/2)*.8,L=[x-r,t,z+r2],Rr=[x+r,t,z-r2],s=Math.hypot(d/2,rise),R=roofs;R.kind(6,rnd(),s,w);
  if(w>=d){const A=[x-r,t,z],B=[x+r,t,z];R.quad([a,y,f],[b,y,f],B,A,color,[[0,0],[w,0],[w*.7,s],[w*.3,s]]);R.quad([b,y,e],[a,y,e],A,B,color,[[0,0],[w,0],[w*.7,s],[w*.3,s]]);R.tri([b,y,f],[b,y,e],B,color,[0,0],[d,0],[d/2,s]);R.tri([a,y,e],[a,y,f],A,color,[0,0],[d,0],[d/2,s])}
  else{const A=[x,t,z-r2],B=[x,t,z+r2];R.quad([b,y,f],[b,y,e],A,B,color,[[0,0],[d,0],[d*.7,s],[d*.3,s]]);R.quad([a,y,e],[a,y,f],B,A,color,[[0,0],[d,0],[d*.7,s],[d*.3,s]]);R.tri([a,y,f],[b,y,f],B,color,[0,0],[w,0],[w/2,s]);R.tri([b,y,e],[a,y,e],A,color,[0,0],[w,0],[w/2,s])}
  R.kind(0);bit(x,y-.3,z,w+o*2,.3,d+o*2,TRIM)}
const chimney=(x,y,z,h)=>{bit(x,y,z,1.25,h,1.25,'#9a6f5c');bit(x,y+h,z,1.6,.3,1.6,'#c9b7a2');bit(x-.28,y+h+.3,z,.34,.6,.34,'#7b5545');bit(x+.28,y+h+.3,z,.34,.6,.34,'#7b5545')};
const HOUSES=[];
function building(kind,x,z){
  const y=Math.min(height(x-5,z-5),height(x+5,z+5),height(x-5,z+5),height(x+5,z-5),height(x,z))-.5,wc=pick(WALL),rc=pick(ROOF),sd=rnd();
  /* the front looks at the nearest street */
  const rs=[[0,1],[0,-1],[1,0],[-1,0]].map(([a,b])=>[a,b,roadAt(x+a*7,z+b*7).d]).sort((a,b)=>a[2]-b[2])[0],fx=rs[0],fz=rs[1];
  const front=(w,d,o)=>[x+fx*(w/2+o),z+fz*(d/2+o)],slab=(w,d,o,wide,h,t,yy,c)=>{const[px,pz]=front(w,d,o);bit(px,yy,pz,fx?t:wide,h,fx?wide:t,c)};
  const door=(w,d,c)=>{slab(w,d,.06,2.1,3.0,.26,y+.5,TRIM);slab(w,d,.10,1.6,2.7,.28,y+.5,c);slab(w,d,.9,2.6,.3,1.8,y+.2,'#b9b0a0');slab(w,d,.7,2.7,.2,1.5,y+3.7,rc)};
  if(kind==='house'){const w=range(8.4,11.4),d=range(7.4,9.8),h=pick([4.2,4.2,7.2]);bit(x,y-.6,z,w+.5,1.2,d+.5,'#a49a8b');walls.kind(1,sd).box(x,y,z,w,h+.5,d,wc);const rise=range(2.9,4.2);gable(x,y+h+.5,z,w,d,rise,rc,wc,[1,sd]);
    chimney(x+(w>=d?w*.27:.9),y+h+rise*.45,z+(w>=d?.9:d*.27),rise*.75+.8);door(w,d,pick(['#7a4a34','#3f6b62','#a8483a','#38506b']));solid(x,z,w,d,y+h+3);HOUSES.push([x,z,w,d,fx,fz]);
    /* some have a little porch or a lean-to */
    if(rnd()<.4){const s=pick([-1,1]);const px=fx?x:x+s*(w/2+1.6),pz=fx?z+s*(d/2+1.6):z;walls.kind(0).box(px,y,pz,fx?w*.55:3.2,2.9,fx?3.2:d*.55,wc);bit(px,y+2.9,pz,(fx?w*.55:3.2)+.6,.35,(fx?3.2:d*.55)+.6,rc)}}
  else if(kind==='town'){const w=range(8.4,10.8),d=range(8.4,10.4),h=pick([9.8,13]);bit(x,y-.6,z,w+.5,1.3,d+.5,'#a49a8b');walls.kind(2,sd).box(x,y,z,w,h,d,wc);bit(x,y+3.35,z,w+.35,.28,d+.35,TRIM);const rise=range(2.8,4.2);hip(x,y+h,z,w,d,rise,rc);chimney(x-w*.22,y+h+rise*.3,z+d*.18,rise*.9);door(w,d,pick(['#7a4a34','#3f6b62','#a8483a']));
    /* dormer */
    slab(w,d,-1.5,2.3,1.9,1.7,y+h+.5,wc);slab(w,d,-.6,1.4,1.1,.16,y+h+.85,'#33475c');slab(w,d,-1.45,2.8,.3,2.1,y+h+2.35,rc);solid(x,z,w,d,y+h+2)}
  else if(kind==='shop'){const w=range(9.4,11.6),d=range(8.4,10.4),h=pick([4.4,7.6,7.6]),aw=pick(['#c8503f','#3f8a72','#d99a35','#4a6fa8','#7a5a8c']);
    walls.kind(3,sd).box(x,y,z,w,h,d,wc,'#8f8a84');bit(x,y+h,z,w+.7,.7,d+.7,TRIM,'#8f8a84');bit(x,y+h+.7,z,w-.1,.35,d-.1,'#8f8a84');slab(w,d,.16,w*(fx?0:1)+d*(fx?1:0)-1.2,.95,.3,y+3.45,aw);
    /* striped awning toward the street */
    const L=(fx?d:w)-1,n=9;for(let i=0;i<n;i++){const a=-L/2+L*i/n,b=a+L/n,c=i%2?'#f4eee2':aw,p=(s,o,yy)=>fx?[x+fx*(w/2+o),yy,z+s*(-fx)]:[x+s*fz,yy,z+fz*(d/2+o)];plain.quad(p(a,1.9,y+2.55),p(b,1.9,y+2.55),p(b,.1,y+3.4),p(a,.1,y+3.4),c);plain.quad(p(a,1.9,y+2.2),p(b,1.9,y+2.2),p(b,1.9,y+2.55),p(a,1.9,y+2.55),c)}
    bit(x+w*.2,y+h+1,z-d*.1,1.7,1.2,1.5,'#b9b4ab');bit(x+w*.2,y+h+1.2,z-d*.1+.78,1.2,.8,.08,'#6d6a66');solid(x,z,w,d,y+h+1)}
  else if(kind==='flats'){const w=range(11,13),d=range(9.6,11.4),h=pick([19.6,22.8,29.2]);bit(x,y-.6,z,w+.6,1.4,d+.6,'#8d857a');walls.kind(4,sd).box(x,y,z,w,h,d,wc,'#8d8a88');bit(x,y+h,z,w+.5,.35,d+.5,TRIM,'#7b787c');
    for(const[a,b,c,e]of[[x,z+d/2,w+.5,.4],[x,z-d/2,w+.5,.4],[x+w/2,z,.4,d+.5],[x-w/2,z,.4,d+.5]])bit(a,y+h+.35,b,c,.75,e,TRIM);
    /* balconies up the front and back */
    for(const s of[1,-1])for(let f=1;f*3.2+1<h-1;f++)for(const k of[-1,1]){const by=y+f*3.2+.55,L=3.3,a=(fx?d:w)*.25*k,px=fx?x+s*(w/2+.75):x+a,pz=fx?z+a:z+s*(d/2+.75);bit(px,by,pz,fx?1.5:L,.18,fx?L:1.5,'#d9d2c4');const o=.72*s;bit(fx?px+o:px,by+.18,fx?pz:pz+o,fx?.08:L,.95,fx?L:.08,mixHex(wc,'#5b6670',.55));if(hash(f*7.3+k,x)<.35)bit(px+(fx?o*.2:.9*k),by+.18,pz+(fx?.9*k:o*.2),.6,.75,.6,'#6a8f4d')}
    walls.kind(0).box(x-w*.2,y+h+.35,z,3.6,2.7,3.4,'#c3bdb2','#8d8a88');bit(x-w*.2,y+h+.35,z+1.72,1.1,2,.1,'#55606b');bit(x+w*.24,y+h+.35,z-d*.22,1.9,1.2,1.5,'#a9a6a0');bit(x+w*.24,y+h+.35,z+d*.2,1.9,1.2,1.5,'#a9a6a0');
    for(let k=0;k<3;k++)if(sd>.4)plain.quad([x+w*.02+k*1.5,y+h+.6,z+d*.36],[x+w*.02+k*1.5+1.3,y+h+.6,z+d*.36],[x+w*.02+k*1.5+1.3,y+h+1.5,z+d*.2],[x+w*.02+k*1.5,y+h+1.5,z+d*.2],'#25344f');
    bit(x-w*.36,y+h,z-d*.36,.12,5,.12,'#666');bit(x-w*.36,y+h+4,z-d*.36,1.6,.08,.08,'#666');bit(x-w*.36,y+h+3.3,z-d*.36,1.1,.08,.08,'#666');slab(w,d,.05,3,3,.3,y+.7,'#3b4650');slab(w,d,1.1,4,.25,2.2,y+3.9,'#d9d2c4');solid(x,z,w,d,y+h+2)}}
function mixHex(a,b,k){const c=new THREE.Color(a).lerp(new THREE.Color(b),k);return'#'+c.getHexString()}
const KEEP=[[CLINIC.x,CLINIC.z,20],[STUDIO.x,STUDIO.z,15],[PLAZA.x,PLAZA.z,PLAZA.r+5],[-122,-40,13]];
const free=(x,z,r)=>roadAt(x,z).d>r&&riverDist(x,z)>30&&!KEEP.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r);
for(let gz=-64;gz<=136;gz+=12.7)for(let gx=-262;gx<=-56;gx+=13.2){const x=gx+range(-.6,.6),z=gz+range(-.6,.6),d=Math.hypot(x-TOWN.x,z-TOWN.z);if(d>TOWN.r+4||!free(x,z,6.9)||HOUSES.some(h=>Math.abs(h[0]-x)<11.4&&Math.abs(h[1]-z)<10.6)||rnd()<.05)continue;
  const tall=d<55?.34:d<85?.14:0,r=rnd();building(r<tall?'flats':r<tall+.18?'shop':d<80&&r<tall+.42?'town':'house',x,z)}
[[-262,92],[-276,128],[-258,196],[-190,234],[-100,214],[-60,128],[96,82],[124,66],[186,96],[62,-70],[-250,-40],[-226,-78],[140,30]].forEach(([x,z])=>{if(free(x,z,6))building('house',x,z)});
/* clock tower */
{const x=-122,z=-40,y=height(x,z)-.5;bit(x,y-.4,z,9.6,1.8,9.6,'#a49a8b');walls.kind(5,.3).box(x,y,z,8,28,8,'#e6d9c2');for(const h of[9,18.6])bit(x,y+h,z,8.6,.45,8.6,TRIM);for(const a of[-1,1])for(const b of[-1,1])bit(x+a*3.9,y,z+b*3.9,.9,28,.9,'#d9cbb2');
  bit(x,y+28,z,9.8,.9,9.8,'#f1e9da');walls.kind(0).box(x,y+28.9,z,6.4,3.6,6.4,'#cdbfa7');for(const[a,b]of[[0,3.25],[0,-3.25],[3.25,0],[-3.25,0]])bit(x+a,y+29.2,z+b,a?.1:3.2,2.8,a?3.2:.1,'#2d2a2a');bit(x,y+32.5,z,7.6,.5,7.6,'#f1e9da');hip(x,y+33,z,6.4,6.4,9,'#57707f');bit(x,y+41.6,z,.16,3.4,.16,'#d8b25a');solid(x,z,8,8,y+40)}
/* barn */
{const x=14,z=130,y=height(x,z)-.5;walls.kind(7,.2).box(x,y,z,16,8,12,'#a8432f','#a8432f');gable(x,y+8,z,16,12,5,'#5a4a46','#a8432f');for(const s of[-1,1]){bit(x+s*1.6,y,z+6.08,3.1,5.5,.2,'#efe6d2');for(const k of[-1,1])plain.quad([x+s*1.6-1.3,y+(k>0?.4:5),z+6.2],[x+s*1.6-1.3+.35,y+(k>0?.2:5.2),z+6.2],[x+s*1.6+1.3,y+(k>0?5:.4),z+6.2],[x+s*1.6+1.3-.35,y+(k>0?5.2:.2),z+6.2],'#a8432f')}bit(x,y+8.8,z+6.1,2.2,2.2,.2,'#efe6d2');bit(x,y+9.1,z+6.15,1.6,1.6,.2,'#3a2c26');
  /* grain silo is drawn by the game */solid(x,z,16,12,y+12)}

/* clinic: white and glass, with a covered entrance and a bay for the van */
{const{x,z}=CLINIC,y=height(x,z)-.4;bit(x,y-.5,z,23.4,1.2,15.4,'#b6aea1');walls.kind(0).box(x,y,z,22,10.4,14,'#f3f1ec','#b9b6ae');bit(x,y+10.4,z,23,.9,15,'#ffffff','#a9a69f');walls.kind(4,.61).box(x+6.2,y+11.3,z-1,7.6,3.4,8,'#f3f1ec','#b9b6ae');bit(x+6.2,y+14.7,z-1,8.2,.4,8.6,'#ffffff');
  for(let i=0;i<4;i++){const cx=x-8.2+i*2.7;if(i<2||i>2)bit(cx+(i>2?4.8:0),y+5.6,z+7.03,2.2,2.2,.12,'#2f4356')}bit(x+4.3,y+5.6,z+7.03,2.2,2.2,.12,'#2f4356');for(const s of[-1,1])for(let k=0;k<4;k++)for(const f of[1.4,5.6])bit(x+s*11.03,y+f,z-5+k*3.3,.12,2.2,1.9,'#2f4356');
  bit(x,y+4.4,z+9,8.4,.45,5,'#d8432f');bit(x,y+4.85,z+9,8,.1,4.6,'#b93625');for(const s of[-1,1])bit(x+s*3.7,y,z+11,.34,4.4,.34,'#e9e6df');bit(x,y+.1,z+9,8,.25,5,'#d9d3c7');bit(x-7,y,z+7.1,5.4,3.3,.3,'#c9c5bc');for(let k=0;k<5;k++)bit(x-7,y+.35+k*.6,z+7.3,5,.07,.1,'#aaa69d');bit(x-7,y+3.4,z+7.5,6,.3,1.2,'#d8432f');
  bit(x-3,y+11.3,z-3,2.4,1.5,2,'#a9a6a0');bit(x-6.4,y+11.3,z-3,2.4,1.5,2,'#a9a6a0');solid(x,z,22,14,y+15)}
/* partner tattoo studio: black, small, a red line round the roof */
{const{x,z}=STUDIO,y=height(x,z)-.4;bit(x,y-.5,z,13.8,1,10.8,'#77706a');walls.kind(0).box(x,y,z,13,7.4,10,'#2a282e','#1b1a1f');bit(x,y+7.4,z,13.6,.5,10.6,'#e0453c','#1b1a1f');bit(x+2.6,y+1.2,z+5.02,5.6,3,.14,'#43313a');bit(x+2.6,y+1,z+5.15,6,.18,.3,'#e0453c');bit(x-3.3,y+.3,z+5.1,2.2,3.4,.2,'#e0453c');bit(x-3.3,y+.1,z+5.9,3,.25,1.6,'#8f867c');bit(x+4,y+7.9,z-2,1.6,1,1.5,'#6d6a66');solid(x,z,13,10,y+8)}
/* culture lab: a long pale shed, and a deck where the vessels stand */
{const{x,z}=LAB,y=height(x,z)-.4;bit(x,y-.4,z-9,31,1.1,11,'#a7a39b');walls.kind(0).box(x,y,z-9,30,9.4,10,'#eef0f2','#a9adb3');bit(x,y+9.4,z-9,31,.8,11,'#4f6b7c','#9aa0a7');for(let k=0;k<7;k++)bit(x-12.6+k*4.2,y+4.4,z-3.95,2.8,2.6,.12,'#2b4257');for(let k=0;k<16;k++)bit(x-15+k*2,y,z-3.98,.12,9.4,.1,'#d6dade');bit(x-13,y+10.2,z-10,2.6,1.6,4,'#b8bcc1');bit(x-7,y+10.2,z-10,2.6,1.6,4,'#b8bcc1');bit(x+9,y+10.2,z-11,1.4,5,1.4,'#c9cdd2');bit(x+12,y+10.2,z-11,1.4,3.6,1.4,'#c9cdd2');solid(x,z-9,30,10,y+10);
  bit(x,y,z+3,30,.8,11,'#c3c7cc','#d3d6da');for(let k=0;k<11;k++)bit(x-15+k*3,y+.8,z+8.3,.12,1.2,.12,'#f0f2f4');bit(x,y+2,z+8.3,30,.12,.12,'#f0f2f4');bit(x,y+1.4,z+8.3,30,.08,.08,'#f0f2f4');bit(x,y+10.4,z-2.6,30,.35,.35,'#b8bcc1');solid(x,z+3,29,9,y+11)}
/* feeding station: a plank table, perches and a hide */
{const{x,z}=STATION,y=height(x,z);for(let k=0;k<7;k++)bit(x-5.6+k*1.87,y+.75,z,1.75,.35,9,k%2?'#9a7850':'#8d6c46');for(const a of[-1,1])for(const b of[-1,1])bit(x+a*5,y-.3,z+b*3.6,.7,1.1,.7,'#6f5437');for(const[a,b,h]of[[-13,-9,4.4],[12.5,-10,5.4],[14,8,3.8]]){bit(x+a,y-.5,z+b,.55,h,.55,'#7b6248');bit(x+a,y+h-.6,z+b,3.4,.4,.4,'#8a6f52')}
  const hx=x+30,hz=z+11,hy=height(hx,hz)-.3;walls.kind(7,.7).box(hx,hy,hz,6,5,5,'#8a6d4b','#5f4c36');bit(hx-3.05,hy+2.7,hz,.12,.7,3.6,'#1f1a16');bit(hx,hy+5,hz,7,.35,6,'#6f8450');solid(hx,hz,6,5,hy+5.4)}

/* ------------------------------------------------ what grows, and where ------------------------------------------------ */
const lists={};
function put(name,x,z,s,ry=rnd()*6.283,y=height(x,z),tint=[1,1,1]){(lists[name]||(lists[name]=[])).push([x,y,z,s,ry,...(Array.isArray(tint)?tint:[tint,tint,tint])])}
const clearOf=(x,z)=>riverDist(x,z)>19&&roadAt(x,z).d>4.5&&!inField(x,z,5)&&Math.hypot(x-STATION.x,z-STATION.z)>34&&Math.hypot(x-LAB.x,z-LAB.z)>32&&!KEEP.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+3);
const nearHouse=(x,z,m)=>roofAt(x,z)>-1e8||roofAt(x+m,z)>-1e8||roofAt(x-m,z)>-1e8||roofAt(x,z+m)>-1e8||roofAt(x,z-m)>-1e8;
const jit=(r,g,b,k=.08)=>{const v=range(1-k,1+k);return[r*v*range(.97,1.03),g*v,b*v*range(.95,1.05)]};
const AUT=()=>pick([[1.9,.92,.45],[2.05,.72,.42],[1.75,1.08,.42],[1.5,1.05,.6]]);
for(let z=-505;z<505;z+=10.2)for(let x=-505;x<505;x+=10.2){const px=x+range(-4.6,4.6),pz=z+range(-4.6,4.6),r=Math.hypot(px,pz),h=height(px,pz);
  if(h<WATER+1.2||h>74||!clearOf(px,pz))continue;
  if(Math.hypot(px-TOWN.x,pz-TOWN.z)<TOWN.r){if(rnd()<.26&&!nearHouse(px,pz,3.4)&&roadAt(px,pz).d>3.2){rnd()<.62?put(pick(['oak','oak2','birch']),px,pz,range(4.4,6.2),undefined,undefined,rnd()<.25?AUT():jit(1.05,1.02,1)):put('bush',px,pz,range(1.6,2.6),undefined,undefined,jit(1,1,1))}continue}
  const forest=noise(px/62+4,pz/62+8),dense=forest>.5||r>300,sl=slopeAt(px,pz);if(sl>1.05)continue;
  if(rnd()<(dense?.84:.10)){const high=h>24||pz<-190||r>330,con=high?rnd()<.94:rnd()<.32;
    if(con)put(pick(['fir','fir2','fir']),px,pz,range(6.2,10.8)*(dense?1:.85),undefined,h-.3,jit(high?.92:1,high?.98:1,high?1.04:1,.12));else{const a=rnd()<.16+.35*noise(px/40+50,pz/40);put(pick(['oak','oak2','oak','birch']),px,pz,range(6.2,9.6),undefined,h-.3,a?AUT():jit(1,1,1,.12))}}
  else if(rnd()<.24)put('bush',px,pz,range(2,3.8),undefined,undefined,jit(1,1,1,.14));
  else if(forest<.40&&rnd()<.42)for(let k=0;k<6;k++)put('flower',px+range(-5,5),pz+range(-5,5),range(1.6,2.5),undefined,undefined,pick([[1.0,.82,.25],[.95,.35,.3],[.68,.5,.9],[1,.97,.92]]))}
for(let k=0;k<1500;k++){const x=range(-480,480),z=range(-480,480),h=height(x,z);if(h<WATER||!clearOf(x,z)||Math.hypot(x-TOWN.x,z-TOWN.z)<TOWN.r)continue;const s=slopeAt(x,z);
  if(s>.6){if(s<1.3&&rnd()<.6){const q=range(2.2,5.4);put(pick(['rock','rock2','crag']),x,z,q,undefined,h-q*.42,jit(1,1,1,.1))}}else if(rnd()<.16)put(pick(['rock','rock2']),x,z,range(.8,2),undefined,h-.1,jit(1.05,1.03,1))}
for(let k=0;k<60;k++){const a=range(-2.9,.35),r=range(46,92),x=STATION.x+Math.cos(a)*r,z=STATION.z+Math.sin(a)*r;if(roadAt(x,z).d>8)put(pick(['crag','crag','rock']),x,z,range(4.5,11),undefined,height(x,z)-2,jit(1.02,.99,.95))}
for(let i=1;i<riverCurve.length;i++){const a=riverCurve[i];if(Math.abs(a.z)>440)continue;for(let k=0;k<5;k++){const s=pick([-1,1]),x=a.x+s*range(16.5,22),z=a.z+range(-6,6);if(roadAt(x,z).d<6)continue;const r=rnd();r<.28?put('rock',x,z,range(.8,2.3),undefined,undefined,jit(.95,.95,.95)):r<.8?put('reed',x-s*2,z,range(2.4,3.8),undefined,Math.max(height(x-s*2,z),WATER-.3),jit(1,1,1,.12)):put('bush',x+s*3,z,range(1.8,3),undefined,undefined,jit(1,1,1))}
  if(rnd()<.45)for(let k=0;k<3;k++)put('lily',a.x+range(-9,9),a.z+range(-3,3),range(1.2,2.2),undefined,WATER+.06,jit(1,1,1))}
/* crops in rows, with fences round the fields */
for(const f of FIELDS){const s={corn:3.0,wheat:2.1,pumpkin:1.6,leaf:1.5}[f.k],sx=f.k==='pumpkin'?4.6:f.k==='wheat'?1.9:2.7,sz=f.k==='pumpkin'?4.2:f.k==='wheat'?1.7:2.2;
  for(let x=f.x-f.w/2+2;x<f.x+f.w/2-1;x+=sx)for(let z=f.z-f.d/2+2;z<f.z+f.d/2-1;z+=sz)if(roadAt(x,z).d>2.6)put(f.k,x+range(-.25,.25),z+range(-.3,.3),s*range(.85,1.12),undefined,undefined,jit(1,1,1,.1));
  for(let x=f.x-f.w/2+2;x<f.x+f.w/2;x+=4){for(const z of[f.z-f.d/2,f.z+f.d/2])if(roadAt(x,z).d>2.4&&!inField(x,z,-1))put('fence',x,z,4,0)}
  for(let z=f.z-f.d/2+2;z<f.z+f.d/2;z+=4){for(const x of[f.x-f.w/2,f.x+f.w/2])if(roadAt(x,z).d>2.4&&!inField(x,z,-1))put('fence',x,z,4,Math.PI/2)}}
for(let i=0;i<44;i++){const a=i/44*6.283,x=STATION.x+Math.cos(a)*26,z=STATION.z+Math.sin(a)*26;if(roadAt(x,z).d>2.4)put('fence',x,z,4,-a+Math.PI/2)}
/* gardens and hedges round the houses */
for(const[x,z,w,d,fx,fz]of HOUSES){for(const s of[-1,1]){const px=x+(fx?fx*(w/2+1.3):s*(w/2-1)),pz=z+(fz?fz*(d/2+1.3):s*(d/2-1));if(roadAt(px,pz).d>1.2)put('bush',px,pz,range(.9,1.3),undefined,undefined,jit(1,1.02,1))}}
/* street furniture */
const LAMPS=[];for(const x of[-222,-190,-166,-134,-110,-80,-56])for(const s of[-1,1])if(!NS.some(n=>Math.abs(n-x)<8))LAMPS.push([x,30+s*7.1,s>0?Math.PI:0]);
for(const x of NS)for(const z of[-44,-8,8,48,66,102])for(const s of[-1,1])if(Math.hypot(x+s*6.2-PLAZA.x,z-PLAZA.z)>22)LAMPS.push([x+s*6.2,z,s>0?-Math.PI/2:Math.PI/2]);
const BENCHES=[];for(let i=0;i<8;i++){const a=i/8*6.283+.39;BENCHES.push([PLAZA.x+Math.cos(a)*11.5,PLAZA.z+Math.sin(a)*11.5,-a-Math.PI/2])}
const TREEPITS=[];for(const x of[-236,-214,-178,-122,-86])for(const s of[-1,1]){const px=x,pz=30+s*7.9;if(!KEEP.slice(0,2).some(([a,b,c])=>Math.hypot(px-a,pz-b)<c-7)){TREEPITS.push([px,pz]);put('oak2',px,pz,3.7,undefined,height(px,pz)+.3,jit(1.05,1.04,1))}}
/* parked cars */
const PARKED=[];for(const[z,s]of[[-25,1],[85,-1],[85,1],[-25,-1]])for(let x=-224;x<-80;x+=9.4)if(rnd()<.34&&!NS.some(n=>Math.abs(n-x)<11))PARKED.push([x,z+s*2.9,s>0?Math.PI/2:-Math.PI/2,pick(['sedan','suv','hatchbackSports','van','sedanSports'])]);

/* ------------------------------------------------ ground colour ------------------------------------------------ */
const c1=new THREE.Color(),c2=new THREE.Color(),mixc=(h,k)=>c1.lerp(c2.set(h),clamp(k,0,1));
/** Colour of the ground, and how much grass grows there (0..1). */
function groundAt(x,z,out){const y=height(x,z),sl=slopeAt(x,z),n=noise(x/9,z/9),m=fbm(x/58+9,z/58),f=fbm(x/17+3,z/17+8),g=noise(x*1.1,z*1.1),dr=riverDist(x,z);let grass=1;
  c1.set('#7ba345');mixc('#a9ae55',smooth(.46,.72,m));mixc('#5f8c3c',smooth(.52,.25,m)*.8);mixc('#93b352',(f-.5)*1.1);c1.multiplyScalar(.90+n*.13+g*.09);
  const alp=smooth(46,72,y+f*16-8);mixc('#8a8a63',alp*.85);grass*=1-alp;
  const rk=smooth(.62,.95,sl+(f-.5)*.35);mixc(n>.5?'#968e80':'#857e73',rk);mixc('#6f685e',rk*smooth(.45,.7,g)*.5);grass*=1-rk;
  const sn=smooth(98,118,y+f*24-10-sl*8);mixc('#f1f2f3',sn*(1-rk*.35));grass*=1-sn;
  const bank=smooth(WATER+3.2,WATER+.9,y+(f-.5)*1.6);mixc('#d3bd8b',bank);mixc('#a99566',smooth(WATER+.8,WATER-.6,y)*.8);grass*=1-bank;
  const tw=1-smooth(TOWN.r*.84,TOWN.r*1.0,Math.hypot(x-TOWN.x,z-TOWN.z));mixc('#95b160',tw*.5*(1-bank));
  const fd=inField(x,z,1);if(fd){const fu=.5+.5*Math.sin(x*({corn:2.33,wheat:3.3,pumpkin:1.37,leaf:2.33}[fd.k]));mixc({corn:'#8a6f45',wheat:'#b99a52',pumpkin:'#84613e',leaf:'#7b5f3e'}[fd.k],.94);c1.multiplyScalar(.86+fu*.22);grass=0}
  const st=1-smooth(26,33+f*7,Math.hypot(x-STATION.x,z-STATION.z));mixc('#b79a68',st*.92);mixc('#98805a',st*smooth(.5,.75,f)*.6);grass*=1-st;
  const lb=Math.max(Math.abs(x-LAB.x)-20,Math.abs(z-LAB.z)-17);mixc('#bcb6aa',(1-smooth(-.5,1.2,lb))*.95);if(lb<1)grass=0;
  const cb=Math.max(Math.abs(x-CLINIC.x)-15,Math.abs(z-(CLINIC.z+5))-13);mixc('#cbc3b3',(1-smooth(-.5,1,cb))*.9);if(cb<1)grass=0;
  const pd=Math.hypot(x-PLAZA.x,z-PLAZA.z);if(pd<PLAZA.r){const a=Math.atan2(z-PLAZA.z,x-PLAZA.x),ri=Math.floor(pd/2.6),seg=Math.max(6,Math.round(ri*5)),ja=((a/6.283+1)%1)*seg+(ri%2)*.5,jt=Math.min((pd/2.6)%1,1-(pd/2.6)%1)*2.6,ja2=Math.min(ja%1,1-ja%1)*6.283*pd/seg;mixc(hash(ri,Math.floor(ja))>.5?'#dccbab':'#cdbb99',1);if(ri===3||ri===7)mixc('#b98f6d',.7);if(Math.min(jt,ja2)<.12)c1.multiplyScalar(.78);grass=0}
  const r=roadAt(x,z);const vg=smooth(3.6,.4,r.d+(f-.5)*3);mixc('#b59a6d',vg*(r.dirt?.95:.6)*(pd<PLAZA.r?0:1));grass*=1-vg;if(r.dirt&&r.d<0){grass=0}
  /* worn path from the plaza */
  out.r=c1.r;out.g=c1.g;out.b=c1.b;out.grass=clamp(grass,0,1)*(roofAt(x,z)>-1e8?0:1);out.y=y;out.sl=sl;return out}
return{hash,noise,fbm,H,height,slopeAt,riverDist,riverCurve,roadAt,roads,mainRoad,stationRoad,TOWN,PLAZA,STATION,LAB,CLINIC,STUDIO,FARM,FIELDS,inField,NS,EW,Builder,walls,roofs,plain,streets,blocks,solid,roofAt,gable,hip,bit,lists,put,LAMPS,BENCHES,TREEPITS,PARKED,groundAt,rnd,range,pick,free}}
