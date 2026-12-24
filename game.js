/* Eternal Flight: the flight game (desktop only).
   A made-up town, Kinvale. Everything is generated here from a fixed seed; the only downloads are
   three.js (already used by the page) and kit.bin, a small bundle of CC0 models by Kenney. */
import * as THREE from 'three';

export async function start({screen,isActive,onBook}){
const $q=s=>screen.querySelector(s);
const view=$q('.g-view'),ov=$q('.g-over'),og=ov.getContext('2d'),note=$q('.g-note');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
let seed=20311224;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];

/* ------------------------------------------------ models ------------------------------------------------ */
const buf=await(await fetch(new URL('kit.bin',import.meta.url))).arrayBuffer();
const headLen=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,headLen))),BASE=4+headLen;
const PAL={leafsGreen:'#6a9e45',leafsDark:'#3f7040',leafsFall:'#d08a35',woodBark:'#7a5536',woodBarkDark:'#5d4030',woodBirch:'#d9d2c2',grass:'#86a94f',
  colorYellow:'#ecc94a',colorRed:'#cc5140',colorPurple:'#8d6cb4',dirt:'#9d7b52',corn:'#d0b450',woodInner:'#c99d6c',dirtDark:'#77593d',wood:'#a5744c',woodDark:'#70503a',
  colorRedDark:'#8f382e',stone:'#aaa69d',stoneDark:'#86827a',lightBack:'#c8402f',paintGreen:'#f0efe9',plastic:'#3a3d42',paintWhite:'#e9e8e3',lightFront:'#fff0bd',
  window:'#9cc3d9',carTire:'#25272b',paintRed:'#c8453b',paintYellow:'#e2b23c',paintBlue:'#4a79b5',lightBlue:'#8fc1e0',water:'#6fb3d6',roofRed:'#b8503a',roof:'#6f615a',hay:'#d6b65b',foliage:'#6a9e45',_defaultMat:'#d6d5d0'};
const kitCache={};
function kit(name){
  if(kitCache[name])return kitCache[name];
  const m=head.models[name];let o=BASE+m.o;const P=new Int16Array(buf,o,m.n*3);o+=Math.ceil(m.n*6/4)*4;const M=new Uint8Array(buf,o,m.n);o+=Math.ceil(m.n/4)*4;const I=new Uint16Array(buf,o,m.m);
  const pos=new Float32Array(m.n*3),col=new Float32Array(m.n*3),c=new THREE.Color();
  for(let i=0;i<m.n*3;i++)pos[i]=P[i]*m.s;
  for(let i=0;i<m.n;i++){const[n,rgb]=head.mats[M[i]];if(PAL[n])c.set(PAL[n]);else c.setRGB(...rgb);col.set([c.r,c.g,c.b],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(new THREE.BufferAttribute(I.slice(),1));g.computeVertexNormals();
  return kitCache[name]=g}

/* ------------------------------------------------ renderer ------------------------------------------------ */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
view.prepend(renderer.domElement);
const scene=new THREE.Scene();
const HAZE=new THREE.Color('#efc9a0');scene.fog=new THREE.Fog(HAZE,300,900);
const cam=new THREE.PerspectiveCamera(56,2,1,2400);
scene.add(new THREE.HemisphereLight(0xcfe0ff,0x6b5a3c,1.7));
const sun=new THREE.DirectionalLight(0xffdcae,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;
Object.assign(sun.shadow.camera,{left:-170,right:170,top:170,bottom:-170,near:20,far:700});scene.add(sun,sun.target);
const SUN=V3(-.62,.52,.38).normalize();
const sky=new THREE.Mesh(new THREE.SphereGeometry(1800,32,18),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:SUN}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 s;varying vec3 d;void main(){float h=d.y;vec3 c=mix(vec3(.937,.788,.627),vec3(.66,.75,.85),smoothstep(0.,.16,h));c=mix(c,vec3(.27,.45,.71),smoothstep(.14,.6,h));
   float k=max(dot(d,normalize(vec3(s.x,.12,s.z))),0.);c+=vec3(1.,.66,.3)*(pow(k,12.)*.35+pow(k,700.)*.9);gl_FragColor=vec4(c,1.);}`}));
sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);

/* ------------------------------------------------ the land ------------------------------------------------ */
function hash(i,j){const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)}
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
const fbm=(x,z)=>noise(x,z)*.57+noise(x*2.1+5,z*2.1+9)*.29+noise(x*4.3+11,z*4.3+3)*.14;
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1),0,1);return[Math.hypot(px-ax-dx*t,pz-az-dz*t),t]}

const TOWN={x:-150,z:30,r:118},PLAZA={x:-150,z:58,r:24},STATION={x:178,z:-172,r:40,y:26},LAB={x:74,z:-22},CLINIC={x:-70,z:8},STUDIO={x:-180,z:4},FARM={x:66,z:182};
const FLATS=[[TOWN.x,TOWN.z,TOWN.r,4],[-70,20,42,4],[LAB.x,LAB.z,34,5],[STATION.x,STATION.z,STATION.r,STATION.y],[FARM.x,FARM.z,88,3.5]];
const RIVER=[[-40,-520],[-10,-330],[-30,-170],[18,-50],[6,50],[-12,150],[-52,270],[-40,520]];
function riverDist(x,z){let d=1e9;for(let i=1;i<RIVER.length;i++)d=Math.min(d,segDist(x,z,...RIVER[i-1],...RIVER[i])[0]);return d}
function ground0(x,z){
  let h=2+fbm(x/150+3,z/150+7)*30-9;
  h=Math.max(h,1.2);
  const r=Math.hypot(x,z);h+=smooth(300,470,r)*(30+110*fbm(x/90,z/90));            /* mountains all round */
  h+=smooth(150,330,-z)*smooth(-40,200,x)*24*fbm(x/55+20,z/55);                    /* crags behind the station */
  for(const[fx,fz,fr,fy]of FLATS){const d=Math.hypot(x-fx,z-fz),k=1-smooth(fr*.82,fr*1.5,d);h=h*(1-k)+fy*k}
  return h}

/* roads: smooth centre lines, each with its own gentle height profile */
const roads=[];
function road(points,width=9,dirt=false){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>V3(x,0,z)),false,'catmullrom',.35),n=Math.max(2,Math.ceil(curve.getLength()/3));
  const P=curve.getSpacedPoints(n);let ys=P.map(p=>Math.max(ground0(p.x,p.z),3.2));
  for(let k=0;k<14;k++)ys=ys.map((y,i)=>i&&i<ys.length-1?(ys[i-1]+y*2+ys[i+1])/4:y);
  P.forEach((p,i)=>p.y=ys[i]);
  const len=[0];for(let i=1;i<P.length;i++)len.push(len[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));
  const R={P,len,L:len[len.length-1],width,dirt};roads.push(R);return R}
const straight=(a,b)=>{const n=4,o=[];for(let i=0;i<=n;i++)o.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);return o};
const mainRoad=road([[-262,30],[-200,30],[-150,30],[-95,30],[-50,31],[0,30],[40,18],[60,6],[74,2]],11);
[-25,85].forEach(z=>road(straight([-232,z],[-72,z])));
[-205,-150,-95].forEach(x=>road(straight([x,-58],[x,116])));
const stationRoad=road([[74,2],[104,-12],[122,-48],[108,-86],[120,-122],[150,-134],[158,-152]],9);
road([[-95,85],[-78,122],[-40,146],[-10,152],[24,160],[56,160],[110,150],[150,118],[170,60],[150,20],[104,-12]],7,true);
road([[-232,30],[-270,70],[-285,150],[-240,220],[-130,240],[-40,190],[-10,152]],6,true);

const GRID=4,roadGrid=new Map();
roads.forEach(R=>R.P.forEach((p,i)=>{if(!i)return;const q=R.P[i-1];
  for(let X=Math.floor((Math.min(p.x,q.x)-16)/16);X<=Math.floor((Math.max(p.x,q.x)+16)/16);X++)for(let Z=Math.floor((Math.min(p.z,q.z)-16)/16);Z<=Math.floor((Math.max(p.z,q.z)+16)/16);Z++){
    const key=X+','+Z;(roadGrid.get(key)||roadGrid.set(key,[]).get(key)).push([q,p,R])}}));
function roadAt(x,z){let best=1e9,y=0,w=9;
  for(const[a,b,R]of roadGrid.get(Math.floor(x/16)+','+Math.floor(z/16))||[]){const[d,t]=segDist(x,z,a.x,a.z,b.x,b.z),e=d-R.width/2;if(e<best){best=e;y=a.y+(b.y-a.y)*t;w=R.width}}
  return{d:best,y,w}}
function landH(x,z){
  let h=ground0(x,z);const r=roadAt(x,z);
  if(r.d<14){const k=1-smooth(1.5,14,r.d);h=h*(1-k)+(r.y-.15)*k}
  const d=riverDist(x,z);if(d<24)h=Math.min(h,-5+Math.pow(d/24,2)*11);
  return h}
/* cached heights, so birds, cars and people agree with the mesh */
const SIZE=1040,SEG=260,STEP=SIZE/SEG,H=new Float32Array((SEG+1)*(SEG+1));
for(let j=0;j<=SEG;j++)for(let i=0;i<=SEG;i++)H[j*(SEG+1)+i]=landH(-SIZE/2+i*STEP,-SIZE/2+j*STEP);
function height(x,z){
  const gx=clamp((x+SIZE/2)/STEP,0,SEG-.001),gz=clamp((z+SIZE/2)/STEP,0,SEG-.001),i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,a=H[j*(SEG+1)+i],b=H[j*(SEG+1)+i+1],c=H[(j+1)*(SEG+1)+i],d=H[(j+1)*(SEG+1)+i+1];
  return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const WATER=-.8;

const FIELDS=[];/* farm patches */
[[18,188,30,40,'corn'],[54,192,32,44,'wheat'],[92,188,34,38,'pumpkin'],[34,236,44,28,'wheat'],[86,232,40,30,'leaf'],[128,190,26,46,'corn'],[46,132,36,26,'leaf'],[96,124,34,24,'wheat']].forEach(([x,z,w,d,k])=>FIELDS.push({x,z,w,d,k}));
const inField=(x,z,m=0)=>FIELDS.find(f=>Math.abs(x-f.x)<f.w/2+m&&Math.abs(z-f.z)<f.d/2+m);
const col=new THREE.Color();
function groundColor(x,z,y,slope){
  const n=noise(x/9,z/9),m=noise(x/47+9,z/47);
  if(y<WATER+1.6)return col.set('#cdb887');
  if(slope>.95)return col.set(n>.5?'#8f887a':'#7d776c');
  if(y>84)return col.set(n>.5?'#e9e6df':'#cfccc4');
  if(y>52)return col.set(n>.5?'#7c8160':'#6d7455');
  const f=inField(x,z,1);
  if(f)return col.set({corn:'#9a8a48',wheat:'#c9a94e',pumpkin:'#8d6a44',leaf:'#7b8a43'}[f.k]).multiplyScalar(.93+(Math.floor(x/4)%2)*.12);
  const r=roadAt(x,z);if(r.d<2.2)return col.set('#b59c72');
  if(Math.hypot(x-PLAZA.x,z-PLAZA.z)<PLAZA.r)return col.set((Math.floor(x/4)+Math.floor(z/4))%2?'#d3c3a3':'#c6b594');
  if(Math.hypot(x-TOWN.x,z-TOWN.z)<TOWN.r*.92)return col.set(n>.55?'#96ad62':'#a3b56b');
  if(Math.hypot(x-STATION.x,z-STATION.z)<30)return col.set(n>.5?'#b9a06c':'#a99363');
  return col.set(m>.62?'#a6ae55':m>.4?'#86a447':'#739a43').multiplyScalar(.9+n*.2)}
{const g=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);g.rotateX(-Math.PI/2);const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,H[i]);
  const t=g.toNonIndexed(),q=t.attributes.position,cols=new Float32Array(q.count*3),a=V3(),b=V3(),c=V3(),nn=V3();
  for(let i=0;i<q.count;i+=3){a.fromBufferAttribute(q,i);b.fromBufferAttribute(q,i+1);c.fromBufferAttribute(q,i+2);
    const x=(a.x+b.x+c.x)/3,y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3;nn.subVectors(b,a).cross(c.sub(a)).normalize();
    groundColor(x,z,y,Math.hypot(nn.x,nn.z)/Math.max(.05,Math.abs(nn.y)));for(let k=0;k<3;k++)cols.set([col.r,col.g,col.b],(i+k)*3)}
  t.setAttribute('color',new THREE.BufferAttribute(cols,3));t.computeVertexNormals();
  const ground=new THREE.Mesh(t,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));ground.receiveShadow=true;scene.add(ground);g.dispose()}
const water=new THREE.Mesh(new THREE.PlaneGeometry(SIZE,SIZE),new THREE.MeshPhongMaterial({color:0x4f9fc4,transparent:true,opacity:.86,shininess:90,specular:0xffe2b8}));
water.rotation.x=-Math.PI/2;water.position.y=WATER;water.receiveShadow=true;scene.add(water);

/* a tiny mesh builder for roads, buildings and roofs */
function Builder(){const pos=[],cl=[],uv=[],c=new THREE.Color();
  const tri=(a,b,d,color,ua=[0,0],ub=[0,0],uc=[0,0])=>{c.set(color);pos.push(...a,...b,...d);for(let i=0;i<3;i++)cl.push(c.r,c.g,c.b);uv.push(...ua,...ub,...uc)};
  return{tri,quad(a,b,d,e,color,u=[[0,0],[1,0],[1,1],[0,1]]){tri(a,b,d,color,u[0],u[1],u[2]);tri(a,d,e,color,u[0],u[2],u[3])},
    box(x,y,z,w,h,d,color,top){const a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+h;
      this.quad([a,y,f],[b,y,f],[b,t,f],[a,t,f],color,[[0,0],[w,0],[w,h],[0,h]]);this.quad([b,y,e],[a,y,e],[a,t,e],[b,t,e],color,[[0,0],[w,0],[w,h],[0,h]]);
      this.quad([b,y,f],[b,y,e],[b,t,e],[b,t,f],color,[[0,0],[d,0],[d,h],[0,h]]);this.quad([a,y,e],[a,y,f],[a,t,f],[a,t,e],color,[[0,0],[d,0],[d,h],[0,h]]);
      this.quad([a,t,f],[b,t,f],[b,t,e],[a,t,e],top||color,[[0,-9],[0,-9],[0,-9],[0,-9]])},
    mesh(mat,cast=true){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
      const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m}}}
const plain=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
{const B=Builder();
  for(const R of roads){const half=R.width/2,off=(i,s,lift)=>{const p=R.P[i],a=R.P[Math.max(0,i-1)],b=R.P[Math.min(R.P.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return[p.x-dz/l*s,p.y+lift,p.z+dx/l*s]};
    for(let i=1;i<R.P.length;i++){const lift=.2+(R.dirt?0:.06)+(R.width>10?.04:0);
      B.quad(off(i-1,-half,lift),off(i-1,half,lift),off(i,half,lift),off(i,-half,lift),R.dirt?'#a9865c':'#55545a');
      if(!R.dirt&&i%3===0)B.quad(off(i-1,-.22,lift+.06),off(i-1,.22,lift+.06),off(i,.22,lift+.06),off(i,-.22,lift+.06),'#efe6c8');
      const p=R.P[i];if(riverDist(p.x,p.z)<26)for(const s of[-half,half]){const a=off(i-1,s,lift),b=off(i,s,lift);
        B.quad(a,b,[b[0],b[1]+1.6,b[2]],[a[0],a[1]+1.6,a[2]],'#c9bda6');B.quad(a,b,[b[0],b[1]-1.8,b[2]],[a[0],a[1]-1.8,a[2]],'#9d917d');
        if(i%5===0)B.box((a[0]+b[0])/2,-6,(a[2]+b[2])/2,1.6,a[1]+6,1.6,'#9d917d')}}}
  B.mesh(plain,false)}

/* ------------------------------------------------ buildings ------------------------------------------------ */
const HASH='float efH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
const wallMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});wallMat.defines={USE_UV:''};
wallMat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;\n'+HASH).replace('#include <color_fragment>',`#include <color_fragment>
    if(vUv.y>-1.){vec2 g=vUv/vec2(3.,3.2),c=floor(g),f=fract(g);
     float win=step(.24,f.x)*step(f.x,.76)*step(.3,f.y)*step(f.y,.76);
     float frame=step(.18,f.x)*step(f.x,.82)*step(.24,f.y)*step(f.y,.82);
     float near=clamp(1.7-max(fwidth(g.x),fwidth(g.y))*2.4,0.,1.);
     float lit=step(.72,efH(c+floor(vW.xz/11.)));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.9,.84),(frame-win)*near*.8);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.09,.13,.2),vec3(.3,.42,.55),f.y),win*near);
     totalEmissiveRadiance+=vec3(1.,.66,.3)*win*lit*near*.75;}`)};
const walls=Builder(),roofs=Builder(),blocks=[];/* blocks: [x0,x1,z0,z1,top] for bumping into */
const solid=(x,z,w,d,top)=>blocks.push([x-w/2,x+w/2,z-d/2,z+d/2,top]);
const roofAt=(x,z)=>{let t=-1e9;for(const b of blocks)if(x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]&&b[4]>t)t=b[4];return t};
function gable(x,y,z,w,d,rise,color,wall){const o=.6,a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+rise;
  if(w>=d){roofs.quad([a-o,y,f+o],[b+o,y,f+o],[b+o,t,z],[a-o,t,z],color);roofs.quad([b+o,y,e-o],[a-o,y,e-o],[a-o,t,z],[b+o,t,z],color);
    for(const sx of[a,b])walls.tri([sx,y,e],[sx,y,f],[sx,t,z],wall,[0,-9],[0,-9],[0,-9])}
  else{roofs.quad([a-o,y,e-o],[a-o,y,f+o],[x,t,f+o],[x,t,e-o],color);roofs.quad([b+o,y,f+o],[b+o,y,e-o],[x,t,e-o],[x,t,f+o],color);
    for(const sz of[e,f])walls.tri([a,y,sz],[b,y,sz],[x,t,sz],wall,[0,-9],[0,-9],[0,-9])}}
function hip(x,y,z,w,d,rise,color){const o=.6,a=x-w/2-o,b=x+w/2+o,e=z-d/2-o,f=z+d/2+o,t=[x,y+rise,z];
  roofs.tri([a,y,f],[b,y,f],t,color);roofs.tri([b,y,f],[b,y,e],t,color);roofs.tri([b,y,e],[a,y,e],t,color);roofs.tri([a,y,e],[a,y,f],t,color)}
const WALL=['#e8dcc4','#d9b99b','#c9d3c0','#e6c7a2','#cfd6dd','#d79c86','#efe7d6','#b9c4b0'],ROOF=['#b8503a','#a34a3c','#6e6a72','#57707f','#8a6043'];
function building(kind,x,z){
  const y=Math.min(height(x-6,z-6),height(x+6,z+6),height(x,z))-.6,wc=pick(WALL),rc=pick(ROOF);
  if(kind==='house'){const w=range(8,11),d=range(7,9.5),h=pick([4,4,6.8]);walls.box(x,y,z,w,h+.6,d,wc);gable(x,y+h+.6,z,w,d,range(2.8,4),rc,wc);
    walls.box(x+w*.25,y+h+1,z,1.3,3.4,1.3,'#8a6a5c');walls.box(x-w*.18,y+.6,z+d/2+.05,1.8,2.7,.2,'#6b4a36');solid(x,z,w,d,y+h+3)}
  else if(kind==='town'){const w=range(8,10.5),d=range(8,10),h=pick([9.8,13]);walls.box(x,y,z,w,h,d,wc);hip(x,y+h,z,w,d,range(2.6,4),rc);solid(x,z,w,d,y+h+2)}
  else if(kind==='shop'){const w=range(9,11),d=range(8,10),h=range(7,8),aw=pick(['#c8503f','#3f8a72','#d99a35','#4a6fa8']);
    walls.box(x,y,z,w,h,d,wc,'#8f8a84');walls.box(x,y+h,z,w+.6,.8,d+.6,'#ece5d8','#8f8a84');
    for(const s of[-1,1]){roofs.quad([x-w/2,y+3.9,z+s*d/2],[x+w/2,y+3.9,z+s*d/2],[x+w/2,y+2.9,z+s*(d/2+1.8)],[x-w/2,y+2.9,z+s*(d/2+1.8)],aw)}solid(x,z,w,d,y+h+1)}
  else if(kind==='flats'){const w=range(10,12.5),d=range(9,11),h=pick([19.6,22.8,29.2]);walls.box(x,y,z,w,h,d,wc,'#8d8a88');walls.box(x,y+h,z,w+.5,1,d+.5,'#ece5d8','#77747a');
    walls.box(x-w*.2,y+h+1,z,3.2,2.2,3.2,'#b9b4ab');walls.box(x+w*.25,y+h+1,z-d*.2,1.6,1.2,1.6,'#8d8a88');solid(x,z,w,d,y+h+2)}}
/* special addresses are kept clear */
const KEEP=[[CLINIC.x,CLINIC.z,20],[STUDIO.x,STUDIO.z,15],[PLAZA.x,PLAZA.z,PLAZA.r+5],[-122,-40,13]];
const free=(x,z,r)=>roadAt(x,z).d>r&&riverDist(x,z)>30&&!KEEP.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r);
for(let gz=-60;gz<=130;gz+=14)for(let gx=-250;gx<=-60;gx+=13.5){
  const x=gx+range(-1,1),z=gz+range(-1,1),d=Math.hypot(x-TOWN.x,z-TOWN.z);
  if(d>TOWN.r-4||!free(x,z,6.6)||rnd()<.07)continue;
  const tall=d<55?.34:d<85?.14:0,r=rnd();
  building(r<tall?'flats':r<tall+.18?'shop':d<80&&r<tall+.42?'town':'house',x,z)}
/* farms and cottages out of town */
[[-262,92],[-276,128],[-258,196],[-190,234],[-100,214],[-60,128],[96,82],[124,66],[186,96],[62,-70],[-250,-40],[-226,-78],[140,30]].forEach(([x,z])=>{if(free(x,z,6))building('house',x,z)});
{ /* clock tower */
  const x=-122,z=-40,y=height(x,z)-.5;walls.box(x,y,z,8,28,8,'#e3d5bd');walls.box(x,y+28,z,9.4,1,9.4,'#f1e9da');hip(x,y+29,z,8,8,11,'#57707f');solid(x,z,8,8,y+38);
  for(const[dx,dz]of[[0,4.15],[0,-4.15],[4.15,0],[-4.15,0]]){const g=new THREE.Mesh(new THREE.CircleGeometry(2.3,24),new THREE.MeshBasicMaterial({color:0xfff3d6}));g.position.set(x+dx,y+23,z+dz);g.rotation.y=Math.atan2(dx,dz);scene.add(g)}}
{ /* barn */
  const x=14,z=130,y=height(x,z)-.5;walls.box(x,y,z,16,8,12,'#a8432f','#a8432f');gable(x,y+8,z,16,12,5,'#5a4a46','#a8432f');walls.box(x,y,z+6.1,6,5.5,.3,'#efe6d2');solid(x,z,16,12,y+12)}

/* ------------------------------------------------ the three places that do the work ------------------------------------------------ */
const mat=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o});
function mesh(geo,material,x,y,z,parent=scene){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
const box=(w,h,d,c,x,y,z,parent)=>mesh(new THREE.BoxGeometry(w,h,d),mat(c),x,y+h/2,z,parent);
function sign(text,w,x,y,z,ink='#111',bg='#fff',dot=true){
  const cv=document.createElement('canvas');cv.width=512;cv.height=96;const g=cv.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,96);
  g.fillStyle=ink;g.font='500 52px "IBM Plex Mono",monospace';g.textBaseline='middle';g.textAlign='center';g.fillText(text,dot?280:256,50);
  if(dot){g.fillStyle='#e0453c';g.beginPath();g.arc(48,48,20,0,7);g.fill()}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*96/512),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);scene.add(m);return m}
{const{x,z}=CLINIC,y=height(x,z)-.4;                                   /* clinic: white, with the red dot */
  walls.box(x,y,z,22,10,14,'#f4f2ec','#b9b6ae');walls.box(x,y+10,z,22.8,1,14.8,'#ffffff','#b9b6ae');walls.box(x+6,y+11,z,7,3.4,8,'#f4f2ec','#b9b6ae');solid(x,z,22,14,y+15);
  box(6,.4,4,'#e0453c',x,y+4.2,z+8.6);box(.3,4.2,.3,'#dddddd',x-2.7,y,z+10);box(.3,4.2,.3,'#dddddd',x+2.7,y,z+10);
  box(3.4,3.8,.4,'#1d2733',x,y,z+7.1);sign('CLINIC',13,x,y+8.3,z+7.15)}
{const{x,z}=STUDIO,y=height(x,z)-.4;                                   /* partner tattoo studio: black */
  walls.box(x,y,z,13,7,10,'#26242a','#1b1a1f');walls.box(x,y+7,z,13.6,.7,10.6,'#e0453c','#1b1a1f');solid(x,z,13,10,y+8);box(2.6,3.4,.4,'#e0453c',x-2,y,z+5.1);sign('TATTOO',10,x,y+5.3,z+5.15,'#fff','#141316')}
/* culture lab: a long white shed with three glass vessels that fill as cells grow */
const vessels=[];
{const{x,z}=LAB,y=height(x,z)-.4;
  walls.box(x,y,z-9,30,9,10,'#eef0f2','#a9adb3');walls.box(x,y+9,z-9,30.8,.8,10.8,'#57707f','#a9adb3');solid(x,z-9,30,10,y+10);
  sign('CULTURE LAB',17,x,y+11.6,z-4);
  box(30,.7,11,'#c9ccd1',x,y,z+3);
  for(let i=0;i<3;i++){const vx=x-10+i*10,vz=z+3;
    mesh(new THREE.CylinderGeometry(3.6,3.9,1.2,24),mat('#8b9099'),vx,y+1.2,vz);
    const liquid=mesh(new THREE.CylinderGeometry(3,3,1,24),mat('#d8574c',{emissive:'#6a1d17'}),vx,y+2,vz);
    const glass=mesh(new THREE.CylinderGeometry(3.4,3.4,8,24,1,true),new THREE.MeshPhongMaterial({color:0xcfeaf5,transparent:true,opacity:.3,shininess:120,side:THREE.DoubleSide,depthWrite:false}),vx,y+5.8,vz);glass.castShadow=false;
    mesh(new THREE.TorusGeometry(3.4,.45,8,32),mat('#8b9099'),vx,y+9.8,vz).rotation.x=Math.PI/2;
    vessels.push({liquid,y:y+1.8})}
  solid(x,z+3,29,9,y+11)}
/* feeding station: a fenced clearing with a low table */
const sy=height(STATION.x,STATION.z);
const tableY=sy+1.1;
box(13,1.1,9,'#8a6a45',STATION.x,sy,STATION.z);
{const ring=mesh(new THREE.TorusGeometry(17,.55,8,72),new THREE.MeshBasicMaterial({color:0xff5446,transparent:true,opacity:.9}),STATION.x,sy+.6,STATION.z);ring.rotation.x=Math.PI/2;ring.castShadow=false}
const beam=mesh(new THREE.CylinderGeometry(1.1,1.1,110,16,1,true),new THREE.MeshBasicMaterial({color:0xff5446,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide,fog:false}),STATION.x,sy+55,STATION.z);beam.castShadow=false;

/* ------------------------------------------------ nature and furniture ------------------------------------------------ */
const kitMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const lists={};
function put(name,x,z,s,ry=rnd()*6.283,y=height(x,z),tint=1){(lists[name]||(lists[name]=[])).push([x,y,z,s,ry,tint])}
const clearOf=(x,z)=>riverDist(x,z)>17&&roadAt(x,z).d>4.5&&!inField(x,z,5)&&Math.hypot(x-STATION.x,z-STATION.z)>34&&Math.hypot(x-LAB.x,z-LAB.z)>32&&!KEEP.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+3);
const slopeAt=(x,z)=>Math.hypot(height(x+3,z)-height(x-3,z),height(x,z+3)-height(x,z-3))/6;
for(let z=-505;z<505;z+=11)for(let x=-505;x<505;x+=11){
  const px=x+range(-4.5,4.5),pz=z+range(-4.5,4.5),r=Math.hypot(px,pz),h=height(px,pz);
  if(h<WATER+1.2||h>66||!clearOf(px,pz))continue;
  const inTown=Math.hypot(px-TOWN.x,pz-TOWN.z)<TOWN.r;
  if(inTown){if(rnd()<.14&&roofAt(px,pz)<-1e8&&roofAt(px+4,pz)<-1e8&&roofAt(px-4,pz)<-1e8)put(pick(['tree_oak','tree_default','tree_fat']),px,pz,range(4.5,6));continue}
  const forest=noise(px/62+4,pz/62+8),dense=forest>.52||r>300;
  if(rnd()<(dense?.8:.09)){const high=h>24||pz<-190;
    put(high?pick(['tree_pineRoundA','tree_pineRoundC','tree_pineTallA','tree_pineTallB','tree_pineDefaultA']):pick(['tree_oak','tree_default','tree_detailed','tree_fat','tree_cone','tree_oak_dark','tree_default_dark','tree_oak_fall','tree_default_fall','tree_pineRoundA']),
      px,pz,range(6,10),undefined,h-.2,range(.85,1.12))}
  else if(rnd()<.2)put(pick(['plant_bush','plant_bushDetailed','plant_bushLarge','grass_large','grass_leafs']),px,pz,range(5,8));
  else if(forest<.34&&rnd()<.3)for(let k=0;k<4;k++)put(pick(['flower_yellowA','flower_redA','flower_purpleA','grass_leafs']),px+range(-4,4),pz+range(-4,4),range(5,7))}
for(let k=0;k<1100;k++){const x=range(-470,470),z=range(-470,470),h=height(x,z);
  if(h<WATER||!clearOf(x,z)||Math.hypot(x-TOWN.x,z-TOWN.z)<TOWN.r)continue;
  if(slopeAt(x,z)>.55)put(pick(['rock_largeA','rock_largeC','rock_largeE','rock_tallA','rock_tallE','rock_tallH']),x,z,range(7,14),undefined,h-1.5);
  else if(rnd()<.14)put(pick(['rock_smallA','rock_smallFlatA','stump_round']),x,z,range(5,9))}
/* crags round the feeding station, riverside stones and lilies */
for(let k=0;k<46;k++){const a=range(-2.9,.35),r=range(44,86),x=STATION.x+Math.cos(a)*r,z=STATION.z+Math.sin(a)*r;if(roadAt(x,z).d>8)put(pick(['rock_tallA','rock_tallE','rock_tallH','rock_largeC','rock_largeE']),x,z,range(9,21),undefined,height(x,z)-2)}
for(let i=1;i<RIVER.length;i++){const[ax,az]=RIVER[i-1],[bx,bz]=RIVER[i],n=Math.floor(Math.hypot(bx-ax,bz-az)/11);
  for(let k=0;k<n;k++){const t=k/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(Math.abs(z)>420||roadAt(x,z).d<14)continue;
    if(rnd()<.6)put(pick(['rock_smallA','rock_smallFlatA','plant_bushLarge','grass_large']),x+pick([-1,1])*range(15,20),z,range(5,8));
    if(rnd()<.22)put('lily_large',x+range(-7,7),z,8,undefined,WATER+.05)}}
/* crop rows, fences */
for(const f of FIELDS){const name={corn:'crops_cornStageD',wheat:'crops_wheatStageB',pumpkin:'crop_pumpkin',leaf:'crops_leafsStageB'}[f.k],s={corn:3,wheat:5.5,pumpkin:6,leaf:5.5}[f.k],sx=f.k==='pumpkin'?5:3.6;
  for(let x=f.x-f.w/2+2;x<f.x+f.w/2-1;x+=sx)for(let z=f.z-f.d/2+2;z<f.z+f.d/2-1;z+=f.k==='pumpkin'?5:3.4)if(roadAt(x,z).d>3)put(name,x,z,s,range(-.3,.3));
  for(let x=f.x-f.w/2+2;x<f.x+f.w/2;x+=4){for(const z of[f.z-f.d/2,f.z+f.d/2])if(roadAt(x,z).d>3&&!inField(x,z,-1))put('fence_simple',x,z,4,0)}
  for(let z=f.z-f.d/2+2;z<f.z+f.d/2;z+=4){for(const x of[f.x-f.w/2,f.x+f.w/2])if(roadAt(x,z).d>3&&!inField(x,z,-1))put('fence_simple',x,z,4,Math.PI/2)}}
/* station fence, hut and logs */
for(let i=0;i<44;i++){const a=i/44*6.283,x=STATION.x+Math.cos(a)*26,z=STATION.z+Math.sin(a)*26;if(roadAt(x,z).d>3)put('fence_simple',x,z,4,-a+Math.PI/2)}
put('tent_smallOpen',STATION.x+31,STATION.z+12,9,-1.9);put('log_stack',STATION.x+29,STATION.z-6,7,.4);put('sign',STATION.x-22,STATION.z+18,7,.6);
/* plaza: fountain, market, lamps */
put('fountainRound',PLAZA.x,PLAZA.z,5,0);solid(PLAZA.x,PLAZA.z,10,10,height(PLAZA.x,PLAZA.z)+1.6);
[[-15,-9,'stallRed',0],[-15,1,'stallGreen',0],[15,-8,'stall',Math.PI],[15,3,'stallRed',Math.PI],[-4,17,'cart',1],[10,16,'stallGreen',Math.PI/2]].forEach(([x,z,n,r])=>put(n,PLAZA.x+x,PLAZA.z+z,4,r));
for(const x of[-222,-188,-168,-132,-112,-80,-56])for(const s of[-1,1])put('lantern',x,30+s*7.6,4,0);
for(let x=-18;x<=18;x+=6)put('hedge',PLAZA.x+x,PLAZA.z+22,4,0);
put('tractor',78,160,2.6,1.5);
const qi=new THREE.Object3D(),tintC=new THREE.Color();
for(const[name,l]of Object.entries(lists)){
  const m=new THREE.InstancedMesh(kit(name),kitMat,l.length);
  l.forEach(([x,y,z,s,ry,t],i)=>{qi.position.set(x,y,z);qi.rotation.set(0,ry,0);qi.scale.setScalar(s);qi.updateMatrix();m.setMatrixAt(i,qi.matrix);m.setColorAt(i,tintC.setScalar(t))});
  m.castShadow=!/grass|flower|lily|crop/.test(name);m.receiveShadow=true;m.computeBoundingSphere();scene.add(m)}
walls.mesh(wallMat);roofs.mesh(plain);
/* windmill */
const mill=new THREE.Group();{const x=150,z=218,y=height(x,z);
  mesh(new THREE.CylinderGeometry(2.4,4.6,22,8),mat('#e8dcc4',{flatShading:true}),x,y+11,z);mesh(new THREE.ConeGeometry(3.4,4,8),mat('#a34a3c',{flatShading:true}),x,y+24,z);solid(x,z,8,8,y+26);
  for(let i=0;i<4;i++){const h=new THREE.Group();h.rotation.z=i*Math.PI/2;const b=mesh(kit('blade'),kitMat,0,0,0,h);b.scale.setScalar(6.5);mill.add(h)}
  mill.position.set(x,y+21,z+4);scene.add(mill)}
/* clouds */
const clouds=[];{const g=new THREE.IcosahedronGeometry(1,0),m=new THREE.MeshLambertMaterial({color:0xfff3e4,flatShading:true,emissive:0x6b5a50});
  for(let i=0;i<14;i++){const c=new THREE.Group();for(let k=0;k<5;k++){const p=new THREE.Mesh(g,m);p.position.set((k-2)*9+range(-3,3),range(-1,3),range(-5,5));p.scale.set(range(8,13),range(4,7),range(7,11));c.add(p)}
    c.position.set(range(-550,550),range(165,230),range(-550,550));scene.add(c);clouds.push(c)}}

/* ------------------------------------------------ vehicles ------------------------------------------------ */
function vehicle(name,s=2.3){const g=new THREE.Group(),m=new THREE.Mesh(kit(name),kitMat);m.scale.setScalar(s);m.castShadow=true;g.add(m);scene.add(g);return g}
function sample(R,d,out){d=clamp(d,0,R.L);let lo=0,hi=R.len.length-1;while(hi-lo>1){const m=(lo+hi)>>1;R.len[m]>d?hi=m:lo=m}
  const k=(d-R.len[lo])/((R.len[hi]-R.len[lo])||1),a=R.P[lo],b=R.P[hi];out.p.lerpVectors(a,b,k);out.dx=b.x-a.x;out.dz=b.z-a.z;return out}
const tmp={p:V3(),dx:0,dz:1};
function place(car,R,d,dir){sample(R,d,tmp);const dx=tmp.dx*dir,dz=tmp.dz*dir,l=Math.hypot(dx,dz)||1,lane=R.width*.23;
  car.position.set(tmp.p.x-dz/l*lane,tmp.p.y+.28,tmp.p.z+dx/l*lane);car.rotation.y=Math.atan2(-dx,-dz)}
/* a path made of road pieces */
function path(pts){const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));return{P:pts,len,L:len[len.length-1],width:8}}
const between=(R,x0,x1)=>R.P.filter(p=>p.x>=x0&&p.x<=x1);
const courierPath=path(between(mainRoad,-70,75));
const truckPath=path([...stationRoad.P]);
const truck=vehicle('delivery',2.8),courier=vehicle('van',2.2);
const traffic=[['sedan',roads[1],0,1,16],['taxi',roads[2],60,-1,14],['suv',mainRoad,20,1,18],['sedan',mainRoad,210,-1,17],['truck',roads[3],10,1,11]].map(([n,R,d,dir,v])=>({car:vehicle(n,2.1),R,d,dir,v}));
{const a=vehicle('ambulance',2);a.position.set(CLINIC.x-15,height(CLINIC.x-15,CLINIC.z+4),CLINIC.z+4);a.rotation.y=Math.PI}

/* ------------------------------------------------ people ------------------------------------------------ */
const NP=54,parts={};
{const lam=()=>new THREE.MeshLambertMaterial();
  const make=(k,g,n=NP)=>{const m=new THREE.InstancedMesh(g,lam(),n);m.castShadow=true;m.frustumCulled=false;scene.add(m);parts[k]=m};
  const leg=new THREE.BoxGeometry(.52,1.5,.6);leg.translate(0,-.75,0);const arm=new THREE.BoxGeometry(.36,1.35,.4);arm.translate(0,-.62,0);
  make('torso',new THREE.CapsuleGeometry(.68,.8,3,8));make('head',new THREE.SphereGeometry(.62,12,10));make('hair',new THREE.SphereGeometry(.68,12,8,0,6.29,0,1.45));
  make('legL',leg);make('legR',leg);make('armL',arm);make('armR',arm);make('dot',new THREE.SphereGeometry(.2,8,6))}
const SHIRT=['#d8574c','#3f86b5','#e2a83c','#5a9a68','#8a67ad','#e9e4da','#d97d9c','#47546b'],SKIN=['#f0c9a4','#d9a67c','#b07c55','#8a5c3e','#f4d5b8'],HAIR=['#2b211c','#5a3a26','#8a5a2c','#c99a4a','#1a1a1e','#9b9b9b'];
const people=[];
const HOMES=[[PLAZA.x,PLAZA.z,19,16],[-120,30,26,9],[-176,30,26,8],[-150,-6,16,5],[-95,62,14,5],[60,172,30,6],[-72,30,16,5]];
HOMES.forEach(([x,z,r,n])=>{for(let i=0;i<n&&people.length<NP;i++){
  let px,pz,k=0;do{px=x+range(-r,r);pz=z+range(-r,r)}while(k++<30&&(roofAt(px,pz)>-1e8||Math.hypot(px-PLAZA.x,pz-PLAZA.z)<7));
  people.push({x:px,z:pz,hx:x,hz:z,hr:r,h:rnd()*6.28,tx:px,tz:pz,wait:rnd()*3,state:'wander',adm:0,phase:rnd()*6,shirt:pick(SHIRT),skin:pick(SKIN),hair:pick(HAIR),pants:pick(['#2f3440','#4a5670','#6b5a48','#27272b']),path:[],s:range(.92,1.12),donated:false})}});
people.forEach((p,i)=>{const c=new THREE.Color();parts.torso.setColorAt(i,c.set(p.shirt));parts.armL.setColorAt(i,c.set(p.shirt));parts.armR.setColorAt(i,c.set(p.shirt));
  parts.head.setColorAt(i,c.set(p.skin));parts.hair.setColorAt(i,c.set(p.hair));parts.legL.setColorAt(i,c.set(p.pants));parts.legR.setColorAt(i,c.set(p.pants));parts.dot.setColorAt(i,c.set('#ff4438'))});
const nearestStreet=z=>[-25,30,85].reduce((a,b)=>Math.abs(b-z)<Math.abs(a-z)?b:a);
const DOOR={x:CLINIC.x,z:CLINIC.z+9},STUDIODOOR={x:STUDIO.x-2,z:STUDIO.z+7};
function routeToClinic(p){
  const out=[];
  if(p.z>110){out.push([Math.max(-10,p.x-20),157],[-10,152],[-40,146],[-78,122],[-95,85],[-95,30])}
  else{const s=nearestStreet(p.z),x=clamp(p.x,-228,-74);out.push([x,s]);if(s!==30)out.push([-95,s],[-95,30])}
  out.push([DOOR.x,30],[DOOR.x,DOOR.z]);return out}
const zero=new THREE.Matrix4().makeScale(0,0,0),po=new THREE.Object3D(),pl=new THREE.Object3D();po.add(pl);
function drawPerson(p,i,T){
  const hidden=p.state==='inside';
  if(hidden){for(const k in parts)parts[k].setMatrixAt(i,zero);return}
  const moving=p.moving,sw=moving?Math.sin(p.phase)*.7:0,hop=p.state==='love'?Math.abs(Math.sin(p.phase*.5))*.9:p.state==='watch'?Math.abs(Math.sin(T*5+i))*.25:0;
  const y=(roadAt(p.x,p.z).d<0?roadAt(p.x,p.z).y+.3:height(p.x,p.z))+hop;
  po.position.set(p.x,y,p.z);po.rotation.y=p.h;po.scale.setScalar(p.s*1.35);
  const set=(k,x,yy,z,rx=0,rz=0)=>{pl.position.set(x,yy,z);pl.rotation.set(rx,0,rz);pl.updateMatrix();po.updateMatrix();parts[k].setMatrixAt(i,qi.matrix.multiplyMatrices(po.matrix,pl.matrix))};
  const up=p.state==='watch';
  set('torso',0,2.3,0);set('head',0,3.75,0);set('hair',0,3.85,-.06,-.35);
  set('legL',-.32,1.5,0,sw);set('legR',.32,1.5,0,-sw);
  set('armL',-.9,2.95,0,up?0:-sw*.8,up?-2.6+Math.sin(T*9+i)*.35:-.12);set('armR',.9,2.95,0,up?0:sw*.8,up?2.6-Math.sin(T*9+i)*.35:.12);
  if(p.donated)set('dot',.96,2.55,.1);else parts.dot.setMatrixAt(i,zero)}
function walk(p,tx,tz,v,dt){const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<.8){p.moving=false;return true}
  const s=Math.min(d,v*dt);p.x+=dx/d*s;p.z+=dz/d*s;p.h=Math.atan2(dx,dz);p.phase+=s*2.1;p.moving=true;return false}

/* ------------------------------------------------ the vulture ------------------------------------------------ */
const fr=(()=>{let s=17;return()=>(s=(s*16807)%2147483647)/2147483647})();
const featherGeo=(()=>{const NL=9,NW=4,pos=[],idx=[],cl=[];
  for(let i=0;i<=NL;i++){const t=i/NL,w=Math.pow(Math.sin(Math.PI*Math.min(.98,t*.9+.07)),.7)*.5;
    for(let j=0;j<=NW;j++){const s=j/NW*2-1,c=(j===NW/2?.55:1)*(.7+.5*t);pos.push(t,Math.sin(t*Math.PI)*.04-s*s*.03,s*w*.3);cl.push(c,c,c)}}
  for(let i=0;i<NL;i++)for(let j=0;j<NW;j++){const a=i*(NW+1)+j,b=a+NW+1;idx.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setIndex(idx);g.computeVertexNormals();return g})();
const plume=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.65,emissive:0x120c07});
function plumage(list,parent){const m=new THREE.InstancedMesh(featherGeo,plume,list.length),M=new THREE.Matrix4(),R=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
  list.forEach((f,i)=>{const x=V3(...f.d).normalize(),z=V3().crossVectors(x,V3(...(f.n||[0,1,0]))).normalize(),y=V3().crossVectors(z,x);
    q.setFromRotationMatrix(R.makeBasis(x,y,z));M.compose(V3(...f.p),q,V3(f.len,f.len,f.len*(f.w||1)));m.setMatrixAt(i,M);m.setColorAt(i,c.set(f.c).multiplyScalar(1.25+fr()*.45))});
  m.frustumCulled=false;m.castShadow=true;parent.add(m)}
const WINGS=(()=>{const inner=[],outer=[];
  const row=(list,n,x0,x1,z,y,len,w,c,sweep=.05)=>{for(let i=0;i<n;i++){const k=(i+.5)/n;list.push({p:[x0+(x1-x0)*k+(fr()-.5)*.02,y+fr()*.006,z(k)],d:[sweep+(fr()-.5)*.08,-.02,-1],len:len*(.9+fr()*.2),w,c})}};
  row(inner,17,0,.97,()=>0,0,.46,.62,0x22180f);row(inner,19,0,.97,()=>.11,.022,.29,.75,0x37271b);row(inner,22,0,.97,()=>.2,.04,.18,.9,0x4a3626);row(inner,26,0,.97,()=>.27,.045,.11,1,0x3f2e20);
  for(let i=0;i<9;i++){const k=i/8;outer.push({p:[.02+k*.3,-.004*i,.04+k*.09],d:[.12+k*k*1.25,.03+k*.1,-1+k*.95],len:.5+Math.sin(k*2.4)*.17,w:.5,c:0x140f0b})}
  row(outer,9,0,.36,k=>.14+k*.03,.024,.27,.8,0x33241a,.2);row(outer,11,0,.38,k=>.22+k*.02,.042,.17,.9,0x46331f,.25);row(outer,12,0,.36,()=>.27,.046,.11,1,0x3a2a1d,.35);
  return[inner,outer]})();
function makeFlyer(){
  const src=window.efShared.makeVulture(),v=new THREE.Group(),head=src.userData.head,legs=src.userData.legs;v.add(head,legs);
  const body=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color:0x2a1d12,roughness:1,emissive:0x120c07}));body.scale.set(.25,.21,.54);body.castShadow=true;v.add(body);
  const back=[];
  for(let r=0;r<13;r++){const u=.82-r*.135,s=Math.sqrt(1-u*u),n=Math.round(9+9*s);
    for(let k=0;k<n;k++){const a=-2.4+4.8*(k+(r%2)*.5)/n,p=[Math.sin(a)*s*.25,Math.cos(a)*s*.21,u*.54];
      back.push({p,n:[p[0]/.06,p[1]/.044,p[2]/.29],d:[(fr()-.5)*.2+p[0]*.3,p[1]*.15,-1],len:.17+fr()*.07,w:1.1,c:r<4?0x4a3727:0x35261a})}}
  for(let i=0;i<150;i++){const a=fr()*6.283,cx=Math.cos(a),cy=Math.sin(a);back.push({p:[cx*.13,.2+cy*.12,.43+fr()*.12],n:[cx,cy,.3],d:[cx*.6,cy*.6,-1],len:.13+fr()*.12,w:.42,c:0x8a7052})}
  for(let i=0;i<13;i++){const k=i/6-1;back.push({p:[k*.11,-.01-Math.abs(k)*.008,-.42],d:[k*.42,-.04,-1],len:.56-.13*Math.abs(k),w:.75,c:0x17110c})}
  plumage(back,v);
  const wings=[];[-1,1].forEach(s=>{const sh=new THREE.Group();sh.position.set(s*.2,.09,.05);sh.scale.x=s;v.add(sh);plumage(WINGS[0],sh);const el=new THREE.Group();el.position.x=.96;sh.add(el);plumage(WINGS[1],el);wings.push({sh,el,s})});
  v.userData={wings,head,legs};return v}
function fold(v){v.userData.wings.forEach(w=>{w.sh.rotation.order='ZYX';w.sh.rotation.set(.95,w.s*1.45,-w.s*.14);w.sh.scale.set(w.s*.56,1,.66);w.sh.position.set(w.s*.22,.11,.1);w.el.rotation.set(0,0,0);w.el.scale.set(.8,1,1)});v.userData.legs.visible=true}
function spread(v,a,b){v.userData.wings.forEach(w=>{w.sh.rotation.order='XYZ';w.sh.rotation.set(0,0,w.s*a);w.sh.scale.set(w.s,1,1);w.sh.position.set(w.s*.2,.09,.05);w.el.rotation.set(0,0,b);w.el.scale.set(1,1,1)});v.userData.legs.visible=false}
const bird=makeFlyer(),rig=new THREE.Group(),trick=new THREE.Group();trick.add(bird);rig.add(trick);rig.scale.setScalar(3);scene.add(rig);

/* the flock waiting at the station */
const flock=[[-9,3,1.9],[9,4,-1.8],[6,-8,-.5],[-7,-7,.7]].map(([x,z,a])=>{const v=makeFlyer(),g=new THREE.Group();g.add(v);g.scale.setScalar(2.4);g.position.set(STATION.x+x,sy+2.1,STATION.z+z);g.rotation.y=Math.atan2(-x,-z);fold(v);scene.add(g);return{v,g,a:rnd()*6}});
/* rising air, with others circling in it */
const thermals=[[-150,-120],[52,96],[150,-70],[-30,-230],[215,70],[-230,160]].map(([x,z],k)=>{
  const n=70,pos=new Float32Array(n*3),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:0xfff6d8,size:2.4,sizeAttenuation:false,transparent:true,opacity:.75,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
  const t={x,z,r:26,pos,pts,seed:Array.from({length:n},()=>[rnd()*6.28,Math.sqrt(rnd()),rnd()]),bird:null,y:height(x,z)};
  if(k<3){const v=makeFlyer(),g=new THREE.Group();g.add(v);g.scale.setScalar(2.4);spread(v,.07,.12);scene.add(g);t.bird={g,v,p:k*2}}
  return t});

/* ------------------------------------------------ the loop of giving ------------------------------------------------ */
const GOAL=8;
const S={energy:80,delivered:0,eaten:0,clinic:[],clinicT:0,samples:0,courier:null,waiting:0,tanks:[null,null,null],ready:0,truck:{state:'idle',t:0,load:0,d:0},meat:[],studio:null,studioT:0,donors:0,won:false,flockT:14,day:1,tricks:[],last:null,sawNobody:0};
const packs=[];
function addMeat(){const m=new THREE.Group(),i=S.meat.length;
  [[-.7,0,.3,2.4],[.8,0,-.4,2],[.1,.45,.1,1.7]].forEach(([x,y,z,s])=>{const c=new THREE.Mesh(window.efShared.packGeo,window.efShared.packMat);c.position.set(x,y,z);c.rotation.set(rnd()*.5-.25,rnd()*3,rnd()*.5-.25);c.scale.set(s*.8,s*1.3,s);c.castShadow=true;m.add(c)});
  m.position.set(STATION.x-3.8+(i%3)*3.8,tableY+.55+Math.floor(i/6)*.8,STATION.z-1.8+Math.floor((i%6)/3)*3.6);m.rotation.y=rnd()*.5;scene.add(m);S.meat.push(m);S.delivered++}
function takeMeat(){const m=S.meat.pop();if(m){scene.remove(m);return true}return false}
const floats=[];const float=(text,x,y,z,color='#fff',big=false)=>floats.push({text,x,y,z,color,big,t:0});
let noteT=0,noteAct=null;
function say(text,secs=4,label='',act=null){note.querySelector('span').textContent=text;const b=note.querySelector('button');b.textContent=label;b.hidden=!act;noteAct=act;noteT=secs;note.classList.add('on')}
const hush=()=>{note.classList.remove('on');noteT=0;noteAct=null};
note.querySelector('button').addEventListener('click',e=>{e.stopPropagation();const a=noteAct;hush();a&&a()});

function economy(dt){
  S.day+=dt*.9;
  /* clinic: one donor at a time */
  if(S.clinic.length){S.clinicT+=dt;if(S.clinicT>4){S.clinicT=0;const p=S.clinic.shift();p.state='leaving';p.donated=true;S.donors++;S.samples++;
    float('+1 sample',CLINIC.x,height(CLINIC.x,CLINIC.z)+19,CLINIC.z,'#ffd9d4');
    p.x=DOOR.x;p.z=DOOR.z;const toStudio=S.donors%3===2;p.path=toStudio?[[DOOR.x,30],[STUDIODOOR.x,30],[STUDIODOOR.x,STUDIODOOR.z]]:[[DOOR.x,30],[p.hx,30],[p.hx,p.hz]];p.studio=toStudio}}else S.clinicT=0;
  /* courier: clinic to lab */
  const c=S.courier;
  if(!c&&S.samples){S.courier={d:0,n:S.samples,dir:1};S.samples=0}
  else if(c){c.d+=c.dir*46*dt;if(c.dir>0&&c.d>=courierPath.L){S.waiting+=c.n;c.n=0;c.dir=-1;c.d=courierPath.L}else if(c.dir<0&&c.d<=0)S.courier=null}
  /* lab: three vessels */
  S.tanks.forEach((t,i)=>{if(t===null){if(S.waiting){S.waiting--;S.tanks[i]=0}}else{S.tanks[i]=t+dt/10;if(S.tanks[i]>=1){S.tanks[i]=null;S.ready++;float('Pack ready',LAB.x-10+i*10,height(LAB.x,LAB.z)+16,LAB.z+3,'#ffd9d4')}}});
  vessels.forEach((v,i)=>{const k=S.tanks[i]===null?.04:.08+.92*S.tanks[i];v.liquid.scale.y=k*7.4;v.liquid.position.y=v.y+k*3.7});
  /* truck: lab to station */
  const tr=S.truck;
  if(tr.state==='idle'&&S.ready){tr.t+=dt;if(tr.t>1.5){tr.state='out';tr.load=S.ready;S.ready=0;tr.d=0;tr.t=0}}
  else if(tr.state==='out'){tr.d+=23*dt;if(tr.d>=truckPath.L){tr.d=truckPath.L;tr.state='unload';tr.t=0}}
  else if(tr.state==='unload'){tr.t+=dt;if(tr.t>2.2){for(let i=0;i<tr.load;i++)addMeat();float(`+${tr.load} at the station`,STATION.x,sy+24,STATION.z,'#ffd9d4',true);tr.load=0;tr.state='back'}}
  else if(tr.state==='back'){tr.d-=34*dt;if(tr.d<=0){tr.d=0;tr.state='idle';tr.t=0}}
  place(truck,truckPath,tr.d,tr.state==='back'?-1:1);
  courier.visible=!!S.courier;if(S.courier)place(courier,courierPath,S.courier.d,S.courier.dir);
  /* tattoo studio */
  if(S.studio){S.studioT+=dt;if(S.studioT>9){const p=S.studio;S.studio=null;p.state='leaving';p.x=STUDIODOOR.x;p.z=STUDIODOOR.z;p.studio=false;p.path=[[STUDIODOOR.x,30],[p.hx,30],[p.hx,p.hz]]}}
  /* the others eat too, though slower than you */
  if(S.meat.length){S.flockT-=dt;if(S.flockT<=0){S.flockT=15;takeMeat();S.eaten++;float('The others eat',STATION.x,sy+13,STATION.z,'#fff')}}}

function folk(dt,T){
  people.forEach((p,i)=>{
    if(p.state==='wander'){
      if(p.adm>18&&B.near(p)){p.state='watch';p.moving=false}
      else if(p.wait>0){p.wait-=dt;p.moving=false}
      else if(walk(p,p.tx,p.tz,3.6,dt)){p.wait=1+rnd()*4;let k=0;do{p.tx=p.hx+range(-p.hr,p.hr);p.tz=p.hz+range(-p.hr,p.hr)}while(k++<12&&(roofAt(p.tx,p.tz)>-1e8||roofAt((p.x+p.tx)/2,(p.z+p.tz)/2)>-1e8||Math.hypot(p.tx-PLAZA.x,p.tz-PLAZA.z)<7))}}
    else if(p.state==='watch'){p.h=Math.atan2(B.x-p.x,B.z-p.z);p.moving=false;if(p.adm<9||!B.near(p))p.state='wander'}
    else if(p.state==='love'){if(!p.path.length){p.state='inside';S.clinic.push(p)}else if(walk(p,p.path[0][0],p.path[0][1],15,dt))p.path.shift()}
    else if(p.state==='leaving'){if(!p.path.length){if(p.studio&&!S.studio){p.state='inside';S.studio=p;S.studioT=0}else{p.state='wander';p.studio=false}}else if(walk(p,p.path[0][0],p.path[0][1],7,dt))p.path.shift()}
    if(!p.donated&&(p.state==='wander'||p.state==='watch'))p.adm=Math.max(0,p.adm-dt*2.6);
    drawPerson(p,i,T)});
  for(const k in parts)parts[k].instanceMatrix.needsUpdate=true}

/* ------------------------------------------------ flight ------------------------------------------------ */
const B={x:-118,y:0,z:128,h:3.14,v:26,bank:0,pitch:0,flap:0,landed:false,tired:false,trick:null,turnSum:0,cool:0,low:0,
  near(p){return Math.hypot(p.x-this.x,p.z-this.z)<60}};
B.y=height(B.x,B.z)+42;
const keys={l:0,r:0,u:0,d:0,f:0};
let on=false,shake=0,T=0,eatT=0,camSnap=true,bumpCool=0;
const TRICKS={roll:{n:'Roll',v:27,t:.9,cost:2},loop:{n:'Loop',v:41,t:1.7,cost:4},spin:{n:'Spiral',v:34,t:1.5,cost:3},circle:{n:'Full circle',v:24,cost:0},low:{n:'Low pass',v:16,cost:0}};
function reward(k){
  const t=TRICKS[k],recent=S.tricks.slice(-2),mult=S.tricks.length&&S.tricks[S.tricks.length-1]===k?.35:recent.includes(k)?1:S.tricks.length?1.5:1;
  S.tricks.push(k);if(S.tricks.length>6)S.tricks.shift();
  let seen=0,won=0;const hg=B.y-height(B.x,B.z);
  for(const p of people){if(p.donated||(p.state!=='wander'&&p.state!=='watch'))continue;const d=Math.hypot(p.x-B.x,p.z-B.z);if(d>46)continue;
    seen++;p.adm+=t.v*mult*(1-d/75)*(hg<48?1:hg<80?.55:.2);p.wait=1.2;
    if(p.adm>=100){p.adm=100;p.state='love';p.path=routeToClinic(p);p.heart=0;won++}}
  S.last={text:t.n+(mult>1?'  fresh ×1.5':mult<1?'  seen it ×0.35':''),t:2,sub:won?`${won} ${won>1?'people are':'person is'} going to the clinic`:seen?`${seen} watching`:'nobody below to see it'};
  return won}
function doTrick(k){if(!on||B.landed||B.trick||B.tired)return;const t=TRICKS[k];if(S.energy<t.cost+2){say('Too hungry for tricks. Eat first.',2.5);return}
  if(B.y-height(B.x,B.z)<9&&k==='loop')B.y+=5;S.energy-=t.cost;B.trick={k,t:0}}
function fly(dt){
  bumpCool-=dt;B.cool-=dt;B.low-=dt;
  const u=B,gy=Math.max(height(B.x,B.z),WATER);
  if(B.landed){
    B.y=ease(B.y,Math.hypot(B.x-STATION.x,B.z-STATION.z)<26?sy+2.6:gy+2.6,6,dt);B.bank=ease(B.bank,0,6,dt);B.pitch=ease(B.pitch,0,6,dt);
    const atFood=Math.hypot(B.x-STATION.x,B.z-STATION.z)<26;
    if(atFood&&S.meat.length&&S.energy<96){eatT+=dt;if(eatT>1.8){eatT=0;takeMeat();S.eaten++;S.energy=Math.min(100,S.energy+32);float('Energy +32',B.x,B.y+7,B.z,'#b7f5c9',true)}}else eatT=0;
    if(B.tired){S.energy=Math.min(100,S.energy+dt*3);if(S.energy>=22){B.tired=false;say('Rested. Press ↑ to take off.',4)}}
    if(on&&!B.tired&&(keys.u||keys.f)){B.landed=false;B.y+=5;B.v=26;hush()}
    return}
  let turn=0,climb=-1.2,speed=27;
  if(on){
    turn=keys.l-keys.r;
    if(keys.u){climb=15;speed=21}
    if(keys.d){climb=-24;speed=46}
    if(keys.f){climb+=11;speed+=12;B.flap+=dt*11}
    S.energy-=dt*(.36+(keys.f?.6:0)+(keys.u?.15:0));
    if(S.energy<=0){S.energy=0;B.tired=true;B.trick=null;say('Too tired to fly. You are gliding down to rest.',5)}
  }else if(calm)return;
  else{const cx=-120,cz=60,dx=cx-B.x,dz=cz-B.z,dist=Math.hypot(dx,dz),want=Math.atan2(dx,dz)+(dist<120?1.45*Math.min(1,dist/80):0);turn=clamp(angle(want-B.h),-.5,.5);climb=(gy+46-B.y)*.4;speed=22}
  if(B.tired){climb=-9;speed=18}
  for(const th of thermals)if(Math.hypot(th.x-B.x,th.z-B.z)<th.r){if(!keys.d&&!B.tired){climb+=10;if(on){S.energy=Math.min(100,S.energy+dt*.9)}}break}
  const r=Math.hypot(B.x,B.z);
  if(r>400){const want=Math.atan2(-B.x,-B.z);B.h+=angle(want-B.h)*Math.min(1,dt*(r-400)/14);if(on&&bumpCool<=0){bumpCool=6;say('The valley ends at the mountains.',2.5)}}
  B.h+=turn*1.35*dt;B.v=ease(B.v,speed,1.6,dt);
  const ox=B.x,oz=B.z;B.x+=Math.sin(B.h)*B.v*dt;B.z+=Math.cos(B.h)*B.v*dt;B.y+=climb*dt;
  B.y=clamp(B.y,gy+3,200);
  const roof=roofAt(B.x,B.z);
  if(B.y<roof+2){if(roof-B.y<5||!on){B.y=roof+2}else{B.x=ox;B.z=oz;B.h+=Math.PI*.7;B.y+=2;shake=1;B.v=12;S.energy=Math.max(1,S.energy-4);if(bumpCool<=0){bumpCool=1.5;float('Bump  −4',B.x,B.y+7,B.z,'#ffb4a8')}}}
  B.bank=ease(B.bank,turn*.6,5,dt);B.pitch=ease(B.pitch,clamp(climb/40,-.55,.4),4,dt);
  /* tricks */
  if(B.trick){B.trick.t+=dt/TRICKS[B.trick.k].t;if(B.trick.t>=1){reward(B.trick.k);B.trick=null}}
  if(on&&!B.tired){
    if(Math.abs(turn)>.5&&!B.trick){B.turnSum+=turn*1.35*dt;if(Math.abs(B.turnSum)>=6.283){B.turnSum=0;reward('circle')}}else B.turnSum*=Math.exp(-dt*3);
    if(B.y-height(B.x,B.z)<15&&B.v>36&&B.low<=0&&people.some(p=>!p.donated&&Math.hypot(p.x-B.x,p.z-B.z)<22)){B.low=5;reward('low')}}
  /* land at the station, or rest anywhere when spent */
  const ds=Math.hypot(B.x-STATION.x,B.z-STATION.z),hg=B.y-gy;
  if(on&&!B.trick&&!B.tired&&ds<18&&B.y-sy<13&&(keys.d||S.meat.length)){B.landed=true;const a=Math.atan2(B.x-STATION.x,B.z-STATION.z);B.x=STATION.x+Math.sin(a)*9.5;B.z=STATION.z+Math.cos(a)*9.5;B.h=a+Math.PI;
    if(!S.meat.length)say('No food yet. It comes when someone is moved enough to give.',5);else hush()}
  else if(B.tired&&hg<3.5){B.landed=true;say('Resting. You will be able to fly again shortly.',5)}}

/* ------------------------------------------------ screen: labels, hearts, map ------------------------------------------------ */
const MONO='"IBM Plex Mono",ui-monospace,monospace';
let W=0,Hh=0,dpr=1;
function size(){W=view.clientWidth;Hh=view.clientHeight;if(!W||!Hh)return;dpr=Math.min(devicePixelRatio,2);renderer.setSize(W,Hh,false);cam.aspect=W/Hh;cam.updateProjectionMatrix();ov.width=W*dpr;ov.height=Hh*dpr}
const pv=V3();
function project(x,y,z){pv.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);const behind=pv.z>-1;pv.applyMatrix4(cam.projectionMatrix);return{x:(pv.x+1)/2*W,y:(1-pv.y)/2*Hh,behind,d:Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z)}}
function rr(x,y,w,h,r){og.beginPath();og.roundRect(x,y,w,h,r)}
function heart(x,y,s,fill,stroke){og.beginPath();og.moveTo(x,y+s*.75);og.bezierCurveTo(x-s*1.3,y-s*.1,x-s*.65,y-s,x,y-s*.3);og.bezierCurveTo(x+s*.65,y-s,x+s*1.3,y-s*.1,x,y+s*.75);
  if(fill){og.fillStyle=fill;og.fill()}if(stroke){og.strokeStyle=stroke;og.lineWidth=1.6;og.stroke()}}
function places(){
  const day=Math.min(70,...S.tanks.filter(t=>t!==null).map(t=>Math.max(1,Math.round(t*70))));
  const best=S.tanks.reduce((a,t)=>t!==null&&t>a?t:a,0),busy=S.tanks.filter(t=>t!==null).length,tr=S.truck;
  return[
   {name:'Clinic',x:CLINIC.x,y:height(CLINIC.x,CLINIC.z)+21,z:CLINIC.z,on:S.clinic.length>0,text:S.clinic.length?`Taking 0.5 g from an upper arm${S.clinic.length>1?` · ${S.clinic.length-1} waiting`:''}`:'Open. Waiting for donors',p:S.clinic.length?S.clinicT/4:null},
   {name:'Culture lab',x:LAB.x,y:height(LAB.x,LAB.z)+19,z:LAB.z,on:busy>0||S.waiting>0||S.ready>0,text:busy?`Growing ${busy} · day ${Math.max(1,Math.round(best*70))} of 70`:S.ready?'Packed, loading the truck':'Vessels empty',p:busy?best:null},
   {name:'Cold truck',x:truck.position.x,y:truck.position.y+9,z:truck.position.z,on:tr.state==='out'||tr.state==='unload',text:tr.state==='out'?`Driving ${tr.load} pack${tr.load>1?'s':''} to the station`:tr.state==='unload'?'Unloading':tr.state==='back'?'Heading back':null,p:tr.state==='out'?tr.d/truckPath.L:tr.state==='unload'?tr.t/2.2:null},
   {name:'Feeding station',x:STATION.x,y:sy+17,z:STATION.z,on:S.meat.length>0,always:true,text:S.meat.length?`${S.meat.length} pack${S.meat.length>1?'s':''} on the table. Land to eat`:'No food yet',p:null},
   {name:'Tattoo studio',x:STUDIO.x,y:height(STUDIO.x,STUDIO.z)+13,z:STUDIO.z,on:!!S.studio,text:S.studio?'Turning a donor’s dot into a tattoo':null,p:S.studio?S.studioT/9:null,minor:true}]}
function label(o,edge){
  if(!o.text)return;const s=project(o.x,o.y,o.z);
  const off=s.behind||s.x<40||s.x>W-40||s.y<20||s.y>Hh-40;
  if(off){ if(!edge)return;
    let a=Math.atan2(s.y-Hh/2,s.x-W/2);if(s.behind)a=Math.atan2(Math.abs(s.y-Hh/2)+40,-(s.x-W/2));
    const ex=W/2+Math.cos(a)*(W/2-110),ey=Hh/2+Math.sin(a)*(Hh/2-90),text=o.name+'  '+Math.round(Math.hypot(o.x-B.x,o.z-B.z))+' m';
    og.font='12px '+MONO;const w=og.measureText(text).width+34;og.fillStyle='rgba(8,8,10,.8)';rr(ex-w/2,ey-13,w,26,13);og.fill();
    og.save();og.translate(ex-w/2+14,ey);og.rotate(a);og.fillStyle='#ff5a48';og.beginPath();og.moveTo(6,0);og.lineTo(-4,-5);og.lineTo(-4,5);og.fill();og.restore();
    og.fillStyle='#fff';og.textBaseline='middle';og.textAlign='left';og.fillText(text,ex-w/2+25,ey+.5);return}
  if(o.minor&&!o.on)return;
  if(s.d>420&&!o.on&&!o.always)return;
  const k=clamp(1.12-s.d/900,.72,1);og.save();og.translate(s.x,s.y);og.scale(k,k);
  og.font='11px '+MONO;const tw=og.measureText(o.text).width;og.font='500 13px '+MONO;const w=Math.max(tw,og.measureText(o.name).width)+22,h=o.p===null?42:52;
  og.fillStyle=o.on?'rgba(8,8,10,.86)':'rgba(8,8,10,.6)';rr(-w/2,-h-7,w,h,5);og.fill();
  og.beginPath();og.moveTo(-6,-7.5);og.lineTo(0,0);og.lineTo(6,-7.5);og.fill();
  og.textAlign='left';og.textBaseline='alphabetic';og.fillStyle=o.on?'#fff':'#bdbdb6';og.fillText(o.name,-w/2+11,-h+10);
  og.font='11px '+MONO;og.fillStyle=o.on?'#d6d6cf':'#98988f';og.fillText(o.text,-w/2+11,-h+27);
  if(o.p!==null){og.fillStyle='rgba(255,255,255,.18)';og.fillRect(-w/2+11,-h+35,w-22,5);og.fillStyle='#ff5a48';og.fillRect(-w/2+11,-h+35,(w-22)*clamp(o.p,0,1),5)}
  og.restore()}
function overlay(dt){
  og.setTransform(dpr,0,0,dpr,0,0);og.clearRect(0,0,W,Hh);
  for(const p of people){if(p.state==='inside')continue;
    if(p.state==='love'){const s=project(p.x,height(p.x,p.z)+8,p.z);if(s.behind)continue;const k=clamp(130/s.d,.45,1.3);
      for(let i=0;i<3;i++){const t=(T*.9+i/3+p.phase*.01)%1;og.globalAlpha=1-t*.8;heart(s.x+Math.sin(t*6+i*2)*9*k,s.y-t*34*k,(5+3*(1-t))*k,'#ff4f6a')}og.globalAlpha=1}
    else if(!p.donated&&p.adm>4){const s=project(p.x,height(p.x,p.z)+7.4,p.z);if(s.behind||s.d>230)continue;const k=clamp(130/s.d,.55,1.2),sz=7*k;
      heart(s.x,s.y,sz,'rgba(10,10,12,.55)');og.save();og.beginPath();og.rect(s.x-sz*1.4,s.y+sz*.8-sz*1.7*p.adm/100,sz*2.8,sz*2);og.clip();heart(s.x,s.y,sz,'#ff4f6a');og.restore();heart(s.x,s.y,sz,null,'#fff')}}
  const list=places(),goal=objective();
  for(const o of list)if(o.name!==goal)label(o,false);
  const g=list.find(o=>o.name===goal);if(g)label(g,true);
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;if(f.t>2.2){floats.splice(i,1);continue}const s=project(f.x,f.y+f.t*3,f.z);if(s.behind)continue;
    og.globalAlpha=clamp(2.2-f.t,0,1);og.font=(f.big?'500 17px ':'13px ')+MONO;og.textAlign='center';og.lineWidth=4;og.strokeStyle='rgba(0,0,0,.65)';og.strokeText(f.text,s.x,s.y);og.fillStyle=f.color;og.fillText(f.text,s.x,s.y);og.globalAlpha=1}
  if(S.last&&S.last.t>0){S.last.t-=dt;og.globalAlpha=clamp(S.last.t*2,0,1);og.textAlign='center';og.lineWidth=5;og.strokeStyle='rgba(0,0,0,.6)';
    og.font='500 26px '+MONO;og.strokeText(S.last.text,W/2,Hh*.3);og.fillStyle='#fff';og.fillText(S.last.text,W/2,Hh*.3);
    og.font='13px '+MONO;og.strokeText(S.last.sub,W/2,Hh*.3+24);og.fillStyle='#ffd9d4';og.fillText(S.last.sub,W/2,Hh*.3+24);og.globalAlpha=1}}
/* minimap: the land is painted once */
const map=$q('.g-map'),mg=map.getContext('2d'),MR=360,back=document.createElement('canvas');back.width=back.height=map.width;
{const g=back.getContext('2d'),n=map.width/3;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i/n*2-1)*MR,z=(j/n*2-1)*MR,y=height(x,z);
    const c=y<WATER?'#4f93b8':roadAt(x,z).d<3?'#e9dcc0':groundColor(x,z,y,slopeAt(x,z)*1.4).getStyle();g.fillStyle=c;g.fillRect(i*3,j*3,4,4)}
  g.fillStyle='#8a7d72';for(const b of blocks){const k=map.width/2/MR;g.fillRect(map.width/2+b[0]*k,map.height/2+b[2]*k,(b[1]-b[0])*k,(b[3]-b[2])*k)}}
function minimap(){
  const s=map.width,k=s/2/MR,pt=(x,z)=>[s/2+x*k,s/2+z*k];mg.drawImage(back,0,0);
  const dot=(x,z,r,c)=>{const[a,b]=pt(x,z);mg.fillStyle=c;mg.beginPath();mg.arc(a,b,r,0,7);mg.fill()};
  thermals.forEach(t=>dot(t.x,t.z,6,'rgba(255,248,220,.45)'));
  for(const p of people)if(p.state!=='inside'&&!p.donated)dot(p.x,p.z,p.state==='love'?4:2.3,p.state==='love'?'#ff4f6a':'#fff');
  dot(truck.position.x,truck.position.z,4.5,'#111');dot(STATION.x,STATION.z,8,'#ff5446');dot(CLINIC.x,CLINIC.z,5,'#fff');dot(LAB.x,LAB.z,5,'#bfe3ff');
  const[a,b]=pt(B.x,B.z);mg.save();mg.translate(a,b);mg.rotate(Math.PI-B.h);mg.fillStyle='#111';mg.strokeStyle='#fff';mg.lineWidth=2.5;mg.beginPath();mg.moveTo(0,-11);mg.lineTo(8,9);mg.lineTo(0,5);mg.lineTo(-8,9);mg.closePath();mg.stroke();mg.fill();mg.restore()}

/* ------------------------------------------------ HUD ------------------------------------------------ */
const hud={bar:$q('.g-energy i'),fed:$q('.g-fed'),hint:$q('.g-hint'),steps:[...screen.querySelectorAll('.g-steps li')],n:[...screen.querySelectorAll('.g-steps b')]};
function objective(){
  if(S.meat.length&&S.energy<75)return'Feeding station';
  if(S.truck.state==='out'||S.truck.state==='unload')return'Cold truck';
  if(S.energy<30&&S.meat.length)return'Feeding station';
  if(S.clinic.length)return'Clinic';
  if(S.tanks.some(t=>t!==null))return'Culture lab';
  return S.meat.length?'Feeding station':''}
function hints(){
  if(B.tired)return'Resting on the ground. Wait a moment.';
  if(S.energy<30&&S.meat.length)return'You are hungry. Land inside the red ring and eat.';
  if(S.energy<30)return'Hungry. Ride the pale rising air to save strength.';
  if(S.meat.length&&S.energy<75)return'Food is down. Dive into the red ring to land and eat.';
  if(S.truck.state==='out')return'The truck is on its way. Follow it, or keep performing.';
  if(people.some(p=>p.state==='love'))return'Someone is moved. Watch them walk to the clinic.';
  if(S.clinic.length||S.tanks.some(t=>t!==null))return'Their cells are growing. Move more people meanwhile.';
  return'Fly low over people and do tricks: Z roll, X loop, C spiral.'}
let hudT=0;
function hudUpdate(){
  hud.bar.style.width=S.energy+'%';hud.bar.parentElement.classList.toggle('low',S.energy<30);
  hud.fed.textContent=Math.min(S.delivered,GOAL)+' / '+GOAL;
  hud.hint.textContent=hints();
  const counts=[people.filter(p=>p.adm>18&&!p.donated&&p.state!=='love'&&p.state!=='inside').length,people.filter(p=>p.state==='love').length+S.clinic.length,S.tanks.filter(t=>t!==null).length+S.waiting+(S.courier?S.courier.n:0),S.ready+S.truck.load,S.meat.length];
  hud.steps.forEach((li,i)=>{li.classList.toggle('on',counts[i]>0);hud.n[i].textContent=counts[i]||''})}

/* ------------------------------------------------ camera and frame ------------------------------------------------ */
function frame(dt){
  T+=dt;
  if(on||!calm){fly(dt);economy(dt);folk(dt,T)}
  const fx=Math.sin(B.h),fz=Math.cos(B.h);
  rig.position.set(B.x,B.y,B.z);rig.rotation.set(0,B.h,0);
  bird.rotation.set(-B.pitch,0,B.landed?0:-B.bank,'ZXY');trick.position.set(0,0,0);trick.rotation.set(0,0,0);
  if(B.trick){const e=smooth(0,1,B.trick.t),a=e*6.283;
    if(B.trick.k==='roll')trick.rotation.z=a;
    else if(B.trick.k==='loop'){trick.rotation.x=-a;trick.position.set(0,(1-Math.cos(a))*2.4,Math.sin(a)*2.4)}
    else{trick.rotation.z=a*2;trick.position.set(Math.sin(a*2)*1.1,(1-Math.cos(a*2))*.8+Math.sin(e*3.14),0)}}
  if(B.landed){fold(bird);bird.userData.head.position.set(0,.32-.34*Math.max(0,Math.sin(T*(eatT>0?11:3))),.66)}
  else{const beat=keys.f||B.trick?Math.sin(B.flap+T*(B.trick?14:0)):0;spread(bird,.07+beat*.42+Math.sin(T*1.7)*.02,.13+beat*.25);bird.userData.head.position.set(0,.25,.66)}
  flock.forEach(f=>{f.v.userData.head.position.y=.32-.34*Math.max(0,Math.sin(T*(S.meat.length?7:1.2)+f.a))*(S.meat.length?1:.5)});
  for(const th of thermals){th.seed.forEach(([a,r,p],i)=>{const k=(p+T*.045)%1,an=a+T*.55+k*4;th.pos[i*3]=th.x+Math.cos(an)*r*th.r*.7;th.pos[i*3+1]=th.y+4+k*120;th.pos[i*3+2]=th.z+Math.sin(an)*r*th.r*.7});th.pts.geometry.attributes.position.needsUpdate=true;
    if(th.bird){const an=T*.4+th.bird.p;th.bird.g.position.set(th.x+Math.cos(an)*th.r,th.y+80,th.z+Math.sin(an)*th.r);th.bird.g.rotation.y=-an;th.bird.v.rotation.z=.35}}
  for(const t of traffic){t.d+=t.v*t.dir*dt;if(t.d>t.R.L){t.d=t.R.L;t.dir=-1}else if(t.d<0){t.d=0;t.dir=1}place(t.car,t.R,t.d,t.dir)}
  mill.rotation.z+=dt*.7;
  clouds.forEach(c=>{c.position.x+=dt*3;if(c.position.x>580)c.position.x=-580});
  water.position.y=WATER+Math.sin(T*.8)*.08;
  beam.material.opacity=S.meat.length?.32+Math.sin(T*3)*.08:.14;
  /* camera: behind and above, so the ground stays readable */
  const back=B.landed?26:24,up=B.landed?13:11,h=B.landed?B.h+.7+Math.sin(T*.12)*.5:B.h-B.bank*.16;
  let cx=B.x-Math.sin(h)*back,cz=B.z-Math.cos(h)*back,cy=B.y+up-(B.landed?0:B.pitch*9);
  cy=Math.max(cy,height(cx,cz)+5,roofAt(cx,cz)+4);
  if(camSnap){cam.position.set(cx,cy,cz);camSnap=false}else cam.position.set(ease(cam.position.x,cx,6,dt),ease(cam.position.y,cy,4.5,dt),ease(cam.position.z,cz,6,dt));
  if(shake>.01&&!calm){cam.position.x+=(Math.random()-.5)*shake*2;cam.position.y+=(Math.random()-.5)*shake*2}shake*=Math.exp(-dt*5);
  const ahead=B.landed?0:17;cam.lookAt(B.x+fx*ahead,B.y-(B.landed?.5:2.5),B.z+fz*ahead);
  sky.position.copy(cam.position);
  const sx=Math.round((B.x+fx*60)/8)*8,sz=Math.round((B.z+fz*60)/8)*8;sun.target.position.set(sx,0,sz);sun.position.set(sx+SUN.x*320,SUN.y*320,sz+SUN.z*320);
  cam.updateMatrixWorld();
  renderer.render(scene,cam);
  overlay(dt);
  if(noteT>0){noteT-=dt;if(noteT<=0)hush()}
  if((hudT-=dt)<=0){hudT=.12;hudUpdate();minimap()}
  if(on&&!S.won&&S.delivered>=GOAL){S.won=true;end()}}

/* ------------------------------------------------ control ------------------------------------------------ */
const endBox=$q('.g-end'),startBox=$q('.g-start');
function end(){leave();S.last=null;floats.length=0;endBox.querySelector('p').textContent=`${S.donors} people gave a little of themselves. It is up here with you now.`;endBox.hidden=false}
function reset(){
  Object.assign(S,{energy:80,delivered:0,eaten:0,clinic:[],clinicT:0,samples:0,courier:null,waiting:0,tanks:[null,null,null],ready:0,truck:{state:'idle',t:0,load:0,d:0},studio:null,studioT:0,donors:0,won:false,flockT:14,tricks:[],last:null});
  while(takeMeat());people.forEach(p=>Object.assign(p,{state:'wander',adm:0,donated:false,path:[],studio:false,x:p.hx+(p.x%9)-4,z:p.hz+(p.z%9)-4,tx:p.hx,tz:p.hz}));
  Object.assign(B,{x:-118,z:128,h:3.14,v:26,bank:0,pitch:0,landed:false,tired:false,trick:null,turnSum:0});B.y=height(B.x,B.z)+42;camSnap=true;endBox.hidden=true;hush()}
function take(){if(on||!endBox.hidden)return;on=true;screen.classList.add('flying');startBox.hidden=true;view.focus({preventScroll:true})}
function leave(){if(!on)return;on=false;screen.classList.remove('flying');for(const k in keys)keys[k]=0;lit()}
$q('.g-go').addEventListener('click',e=>{e.stopPropagation();take()});
view.addEventListener('click',take);
endBox.querySelector('.g-book').addEventListener('click',()=>{onBook&&onBook()});
endBox.querySelector('.g-again').addEventListener('click',()=>{reset();take()});
document.addEventListener('pointerdown',e=>{if(on&&!screen.contains(e.target))leave()});
addEventListener('blur',leave);
const MAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',Space:'f'},ACT={KeyZ:'roll',KeyX:'loop',KeyC:'spin'};
function lit(){screen.querySelectorAll('.g-keys kbd[data-k]').forEach(k=>k.classList.toggle('on',!!keys[k.dataset.k]))}
addEventListener('keydown',e=>{
  if(!isActive())return;
  if(!on){if(e.code==='Enter'&&(document.activeElement===view||document.activeElement===document.body)){e.preventDefault();take()}return}
  if(e.code==='Escape'){e.preventDefault();leave();return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(ACT[e.code]){e.preventDefault();if(!e.repeat)doTrick(ACT[e.code]);return}
  const k=MAP[e.code];if(!k)return;e.preventDefault();keys[k]=1;lit()});
addEventListener('keyup',e=>{const k=MAP[e.code];if(k&&keys[k]){keys[k]=0;lit()}});

new ResizeObserver(()=>size()).observe(view);size();
folk(0,0);economy(0);
let last=performance.now();
(function loop(now){requestAnimationFrame(loop);
  const dt=Math.min(.05,Math.max(0,(now-last)/1000||0));last=now;
  if(!isActive()){leave();return}
  if(document.hidden||document.documentElement.style.overflow==='hidden')return;
  if(!W)size();
  frame(dt)})(last);
screen.classList.add('ready');
window.efGame={sim(sec){for(let t=0;t<sec;t+=.05){T+=.05;fly(.05);economy(.05);folk(.05,T)}camSnap=true},S,B,keys,people,doTrick,reward,routeToClinic,height,roofAt,take,leave,reset,places:{STATION,CLINIC,LAB,PLAZA},get on(){return on},renderer,scene};
}
