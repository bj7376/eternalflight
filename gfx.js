/* Eternal Flight: shared rendering.
   - quality: guesses what the machine can do, then keeps adjusting from measured frame times
   - Post: HDR target with MSAA, contact shading, bloom, light shafts, film response, dithering
   - view(): every small 3D scene on the page shares one WebGL context and is copied into its own 2D canvas */
import * as THREE from 'three';
import {slim,bare} from './lean.js';
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},
  ease=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},seg=(t,a,b)=>clamp((t-a)/(b-a)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const CALM=false;
/* while this is on, materials compile their full version (see matter.js) */
export const FULL={on:false},stage=m=>m.userData.lite&&!FULL.on?'L':'';

/* ------------------------------------------------ quality ------------------------------------------------ */
/* tier 0: old machines and most phones. 1: newer built-in graphics, or an older card. 2: a normal graphics card. 3: a fast one. */
const KEY='ef-quality';
/* hold: do not judge the machine while two scenes overlap */
/* pocket: the light steps below tier 1.
   0  not needed. On a phone: this year's and last years' best, with contact shading, glow and full surfaces
   1  an ordinary phone or an old computer: simple surfaces, light people, 30 pictures a second, one scene at a time
   2  a small phone or a very old computer: fewer of everything, small pictures, still while the page is scrolling */
const touch=matchMedia('(pointer:coarse)').matches;
export const quality={hold:false,touch,pocket:0,top:0,since:0,tier:1,scale:1,mode:'auto',gpu:'',cbs:new Set(),
  /* top: the best step this machine may climb to. It is measured again after a while. */
  /** Pick a value: a good phone, the first light step, the second one, or an ordinary computer. */
  by(a,b,c,desk){return this.pocket===2?c:this.pocket?b:touch?a:desk},
  on(f){this.cbs.add(f);return()=>this.cbs.delete(f)},
  emit(){this.cbs.forEach(f=>f(this));save()},
  set(mode){this.mode=mode;if(mode==='high'){this.tier=3;this.scale=1}else if(mode==='low'){this.tier=0;this.scale=.8}else judge();this.pocket=mode==='high'?0:mode==='low'?2:this.pocket;this.emit()},
  dpr(){return Math.min(devicePixelRatio||1,touch?this.by(1.6,1.25,1):this.by(0,1,.8,[1,1.25,1.6,2][this.tier]))*this.scale}};
/* how fast is this graphics chip? A small sum, made longer until it takes long enough to time. The answer is roughly billions of steps a second. */
function bench(){try{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('webgl2',{powerPreference:'high-performance'});if(!g)return 0;
    const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o},p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 q=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(q,0.,1.);}'));
    g.attachShader(p,sh(g.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;uniform int n;out vec4 o;void main(){vec3 v=gl_FragCoord.xyx*.013;for(int i=0;i<n;i++)v=sin(v.yzx*1.31+v.zxy)*.5+fract(v*3.1+.17);o=vec4(v,1.);}'));g.linkProgram(p);g.useProgram(p);
    const u=g.getUniformLocation(p,'n'),px=new Uint8Array(4),run=n=>{const t=performance.now();g.uniform1i(u,n);g.drawArrays(g.TRIANGLES,0,3);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return performance.now()-t};run(4);
    let n=40,t=run(n);while(t<14&&n<2e5){n=Math.round(n*(t<3?4:2.2));t=run(n)}/* a resting card needs a moment to reach full speed */const t0=performance.now();let i=0;while(i<2||(i<9&&t<40&&performance.now()-t0<90)){t=Math.min(t,run(n));i++}g.getExtension('WEBGL_lose_context')?.loseContext();return 65536*n*25/Math.max(.5,t)/1e6}catch(e){return 0}}
/* the steps, best first: [tier, pocket, size] */
const STEPS=touch?[[1,0,1],[1,0,.8],[0,1,1],[0,1,.8],[0,2,1],[0,2,.8],[0,2,.62]]:[[3,0,1],[3,0,.85],[2,0,1],[2,0,.85],[1,0,1],[1,0,.8],[0,1,1],[0,1,.8],[0,2,1],[0,2,.8],[0,2,.62],[0,2,.5]];
const place=k=>{[quality.tier,quality.pocket,quality.scale]=STEPS[k]};
/* Names say little: a "GTX" can be twelve years old. So the speed is measured, and a name only helps cards known to be fast. */
function judge(){const g=quality.gpu,cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||8,soft=/swiftshader|llvmpipe|software|basic render/i.test(g),r=quality.rate=soft?0:bench();let k,top;
  if(touch){const p=Math.max(r>230?0:r>60?1:2,mem<=2?2:mem<=3?1:0);k=[0,2,4][p];top=r>140?0:r>35?2:4}
  else{const L=[3000,1400,450,90],fast=/rtx|radeon rx [5-9]\d{3}|rx [67]\d{3}|\barc\b|apple m[1-9]/i.test(g);let t=L.findIndex(x=>r>x);if(t<0)t=4;if(fast)t=Math.min(t,1);if(cores<=2||mem<=2)t=Math.max(t,3);else if(cores<=4&&mem<=4)t=Math.max(t,2);
    k=t*2;top=t&&t<4&&r>L[t-1]*.6?k-2:t===4&&r>50?6:k;if(soft)top=k=9}
  quality.top=top;quality.since=Date.now();place(k)}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({m:quality.mode,t:quality.tier,p:quality.pocket,v:3,x:quality.top,d:quality.since||Date.now(),s:quality.scale,g:quality.gpu}))}catch(e){}};
{let g='';try{const c=document.createElement('canvas').getContext('webgl');const e=c&&c.getExtension('WEBGL_debug_renderer_info');g=c?String(e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):c.getParameter(c.RENDERER)):'';c&&c.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}
  quality.gpu=g;let s=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
  const known=s&&s.g===g&&s.v===3&&(s.m!=='auto'||Date.now()-s.d<(touch?12096e5:2592e5));
  if(known){quality.mode=s.m;quality.tier=s.t;quality.scale=clamp(s.s,.45,1);quality.pocket=clamp(s.p||0,0,2);quality.top=s.x||0;quality.since=s.d||0}
  else{if(s&&s.m==='high'){quality.mode='high';quality.tier=3}else if(s&&s.m==='low'){quality.mode='low';quality.tier=0;quality.pocket=2;quality.scale=.8}else judge();save()}
  /* the page itself gets lighter too: see html.light in index.html */
  const mark=()=>{const c=document.documentElement.classList;c.toggle('light',touch||quality.pocket>0);c.toggle('lighter',quality.pocket===2);slim(quality.pocket)};mark();quality.on(mark)}

/** Watches the time between pictures and moves along STEPS: down quickly, by more when it is far off; up slowly, and never past a step that failed. */
let locked=0;/* some machines hold the screen at 30 to save power; that is not our doing */
export class Governor{constructor(){this.t=[];this.sum=0;this.wait=1;this.good=0;this.last=0;this.from=-1;
    if(!locked){locked=-1;const L=[];let was=0;const f=n=>{if(was)L.push(n-was);was=n;if(L.length<16)requestAnimationFrame(f);else{L.sort((a,b)=>a-b);locked=L[1]>29&&L[8]<38?L[8]:-1}};requestAnimationFrame(f)}}
  rung(){const k=STEPS.findIndex(([t,p,s])=>t===quality.tier&&p===quality.pocket&&s<=quality.scale+.01);return k<0?STEPS.length-1:k}
  go(k){place(k);this.wait=1;this.good=0;quality.emit()}
  /** Nothing was drawn, so there is nothing to judge. */
  skip(now){this.last=now}
  tick(now){const d=now-this.last;this.last=now;if(quality.hold||quality.mode!=='auto'||d<=0||d>9000||document.hidden){this.t.length=this.sum=0;return}
    this.t.push(d);this.sum+=d;const n=this.t.length;if(n<45&&(this.sum<1600||n<7)&&(this.sum<3500||n<3))return;const s=this.t.sort((a,b)=>a-b),med=s[n>>1],slow=s[Math.floor(n*.85)];this.t=[];this.sum=0;
    if(this.wait>0&&med<110){this.wait--;return}
    if(med<24)locked=-1;const k=this.rung(),ok=Math.max(quality.pocket?33.4:16.7,locked);
    if(med>ok*1.28||slow>ok*2.4){/* a step up that did not work: straight back */if(this.from>k){quality.top=this.from;const f=this.from;this.from=-1;return this.go(f)}
      const over=med/ok,to=Math.min(STEPS.length-1,k+(over>4?6:over>2.6?4:over>1.7?2:1));if(to>k){quality.top=Math.min(to,k+2);this.go(to)}else this.good=0}
    else if(med<ok*1.08&&slow<ok*1.35){if(this.good>3)this.from=-1;if(++this.good>=(quality.pocket&&!STEPS[Math.max(0,k-1)][1]?30:12)&&k>quality.top){this.go(k-1);this.from=k}}else this.good=0}}

/* ------------------------------------------------ light from everywhere ------------------------------------------------ */
/** A small procedural sky or studio, blurred into an environment map. lights: [direction, colour, power, sharpness] */
const ENVS=[];
export function makeEnv(renderer,o){const tex=bakeEnv(renderer,o);ENVS.push({renderer,o,tex,old:[]});return tex}
/** The current version of a light map, if the graphics card has been restarted since it was made. */
export const fresh=t=>{const e=ENVS.find(e=>e.old.includes(t));return e?e.tex:t};
function bakeEnv(renderer,{top=0x22262e,mid=0x101114,low=0x080706,lights=[],k=1}){
  const n=Math.max(1,lights.length),c=x=>new THREE.Color(x),s=new THREE.Scene();
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{a:{value:c(top)},b:{value:c(mid)},d:{value:c(low)},k:{value:k},D:{value:Array.from({length:n},(_,i)=>lights[i]?new THREE.Vector3(...lights[i][0]).normalize():new THREE.Vector3(0,1,0))},
      C:{value:Array.from({length:n},(_,i)=>lights[i]?c(lights[i][1]).multiplyScalar(lights[i][2]):c(0))},S:{value:Array.from({length:n},(_,i)=>lights[i]?lights[i][3]:1)}},
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform vec3 a,b,d,D[${n}],C[${n}];uniform float S[${n}],k;void main(){vec3 n=normalize(v);vec3 c=n.y>0.?mix(b,a,pow(n.y,.6)):mix(b,d,pow(-n.y,.45));for(int i=0;i<${n};i++)c+=C[i]*smoothstep(S[i],1.,dot(n,D[i]));gl_FragColor=vec4(c*k,1.);}`});
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,24),m));const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.02).texture;p.dispose();m.dispose();return t}

/* ------------------------------------------------ post ------------------------------------------------ */
const FSV='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fsq=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));return g})();
const pass=(f,un,o={})=>new THREE.ShaderMaterial({vertexShader:FSV,fragmentShader:f,uniforms:un,depthTest:false,depthWrite:false,...o});
const RTO={type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
export class Post{
  constructor(r){this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new THREE.Mesh(fsq,null);this.quad.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.quad);this.sets=new Map();
    const T=()=>({value:null}),v2=()=>({value:new THREE.Vector2()});
    this.ao=pass(`varying vec2 u;uniform sampler2D tD;uniform mat4 P,I;uniform vec2 px;uniform float R,n;
      vec3 vp(vec2 q){float z=texture2D(tD,q).r;vec4 p=I*vec4(vec3(q,z)*2.-1.,1.);return p.xyz/p.w;}
      void main(){float z=texture2D(tD,u).r;if(z>=1.){gl_FragColor=vec4(1.,0.,0.,1.);return;}
        vec3 p=vp(u),a=vp(u+vec2(px.x,0.))-p,b=p-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-p,d=p-vp(u-vec2(0.,px.y));
        vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float s=min(R*P[1][1]*.5/-p.z,.12),h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.;
        if(s<px.y*1.5){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
        for(float i=0.;i<n;i++){float r=sqrt((i+.5)/n),t=(i+h)*2.39996;vec3 v=vp(u+vec2(cos(t)*P[0][0]/P[1][1],sin(t))*r*s)-p;float l=length(v);
          o+=max(0.,dot(N,v)/(l+1e-5)-.12-.0012*-p.z/R)*(1.-smoothstep(R*.35,R*1.3,l));}
        gl_FragColor=vec4(clamp(1.-o*2.1/n,0.,1.),-p.z,0.,1.);}`,{tD:T(),P:{value:new THREE.Matrix4()},I:{value:new THREE.Matrix4()},px:v2(),R:{value:.5},n:{value:10}});
    this.blur=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,u);float s=c.r,w=1.;for(float i=1.;i<4.;i++)for(float k=-1.;k<2.;k+=2.){vec4 q=texture2D(t,u+d*i*k);float a=exp(-i*i*.12)*max(0.,1.-abs(q.g-c.g)*18./(c.g+.2));s+=q.r*a;w+=a;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{t:T(),d:v2()});
    this.down=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float first,th;
      vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,1e-4);c/=1.+l*.25;}return c;}
      void main(){vec3 c=s(vec2(0.))*.125+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125+(s(vec2(0.,-2.))+s(vec2(0.,2.))+s(vec2(-2.,0.))+s(vec2(2.,0.)))*.0625+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125;gl_FragColor=vec4(c,1.);}`,{t:T(),px:v2(),first:{value:0},th:{value:1}});
    this.up=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*2.;
      c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*k,1.);}`,{t:T(),px:v2(),k:{value:1}},{blending:THREE.AdditiveBlending,transparent:true});
    this.rays=pass(`varying vec2 u;uniform sampler2D t,tD;uniform vec2 s;uniform float k;void main(){vec2 d=(s-u)/28.;float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 q=u+d*h;vec3 c=vec3(0.);float w=1.;for(int i=0;i<28;i++){float sky=step(.99999,texture2D(tD,q).r);c+=min(texture2D(t,q).rgb,vec3(3.))*sky*w;w*=.95;q+=d;}gl_FragColor=vec4(c/28.*k,1.);}`,{t:T(),tD:T(),s:v2(),k:{value:1}});
    this.coc=pass(`varying vec2 u;uniform sampler2D t,tD;uniform mat4 I;uniform float F,K;void main(){float z=texture2D(tD,u).r;vec4 p=I*vec4(0.,0.,z*2.-1.,1.);float d=-p.z/p.w;gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(12.)),clamp(K*(1.-F/max(d,.01)),-1.,1.));}`,{t:T(),tD:T(),I:{value:new THREE.Matrix4()},F:{value:5},K:{value:.5}});
    this.bokeh=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float R;void main(){vec4 c=texture2D(t,u);float w=.04+min(1.,abs(c.a)*3.),m=max(0.,-c.a),fo=step(abs(c.a),.07);vec3 s=c.rgb*w;float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;for(float i=1.;i<32.;i++){float r=sqrt(i/32.),a=i*2.39996+h;vec4 q=texture2D(t,u+vec2(cos(a),sin(a))*r*R*px);float k=q.a>c.a&&fo<.5?min(abs(q.a),abs(c.a)):abs(q.a),e=smoothstep(r-.18,r+.06,k)*(1.+dot(q.rgb,vec3(.25)));s+=q.rgb*e;w+=e;if(q.a<0.)m=max(m,abs(q.a)*e*.8);}gl_FragColor=vec4(s/w,m);}`,{t:T(),px:v2(),R:{value:14}});
    this.out=pass(`varying vec2 u;uniform sampler2D t,tB,tA,tR,tF;uniform vec2 px;uniform sampler2D tD;uniform mat4 I;uniform vec2 mb;uniform float cut,dof,dF,dK,bloom,ao,rays,expo,vig,sat,con,sharp,seed,fade,ca;uniform vec3 lift,gain,aoc;
      vec3 aces(vec3 c){c/=.6;const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
      vec3 g(vec2 q){return texture2D(t,q).rgb;}
      void main(){vec2 c0=u-.5;vec3 c=g(u);float al=1.;if(cut>.5){al=clamp(texture2D(t,u).a,0.,1.);if(al<.004){gl_FragColor=vec4(0.);return;}c/=al;}
        if(ca>0.){vec2 o=c0*dot(c0,c0)*ca;c.r=g(u+o).r;c.b=g(u-o).b;}
        float mv=dot(mb,mb);if(mv>1e-7){float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c=vec3(0.);for(float i=0.;i<18.;i++)c+=min(g(u+mb*((i+h)/18.-.5)),vec3(6.));c/=18.;}
        else if(sharp>0.){vec3 a=g(u+vec2(px.x,0.)),b=g(u-vec2(px.x,0.)),d=g(u+vec2(0.,px.y)),e=g(u-vec2(0.,px.y)),mn=min(c,min(min(a,b),min(d,e))),mx=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c*4.-a-b-d-e)*sharp,mn,mx);}
        if(ao>0.&&mv<=1e-7){float o=texture2D(tA,u).r;c*=mix(vec3(1.),mix(aoc,vec3(1.),o),ao);}
        if(dof>0.&&mv<=1e-7){vec4 f=texture2D(tF,u),p=I*vec4(0.,0.,min(texture2D(tD,u).r,min(min(texture2D(tD,u+px*vec2(1.,0.)).r,texture2D(tD,u-px*vec2(1.,0.)).r),min(texture2D(tD,u+px*vec2(0.,1.)).r,texture2D(tD,u-px*vec2(0.,1.)).r)))*2.-1.,1.);float k=max(0.,dK*(1.-dF/max(-p.z/p.w,.01)));c=mix(c,f.rgb,max(smoothstep(.05,.26,k),smoothstep(.05,.30,f.a)));}
        c+=texture2D(tB,u).rgb*bloom;c+=texture2D(tR,u).rgb*rays;
        c*=expo*(1.-vig*smoothstep(.25,.95,length(c0)*1.25));c=aces(c);
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),con);c=c*gain+lift*(1.-c);
        c=clamp(c*fade,0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        float n=fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)+fract(sin(dot(gl_FragCoord.xy-seed,vec2(39.346,11.135)))*24634.633)-1.;gl_FragColor=vec4((c+n/255.)*al,al);}`,
      {cut:{value:0},mb:v2(),t:T(),tB:T(),tA:T(),tR:T(),tF:T(),dof:{value:0},dF:{value:5},dK:{value:.5},tD:T(),I:{value:new THREE.Matrix4()},px:v2(),bloom:{value:0},ao:{value:0},rays:{value:0},expo:{value:1},vig:{value:0},sat:{value:1},con:{value:0},sharp:{value:0},seed:{value:0},fade:{value:1},ca:{value:0},lift:{value:new THREE.Color(0,0,0)},gain:{value:new THREE.Color(1,1,1)},aoc:{value:new THREE.Color(0,0,0)}});
    /* the same finish without the parts the light steps never use */
    this.outL=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 mb;uniform float cut,expo,vig,sat,con,fade;uniform vec3 lift,gain;
      void main(){vec2 c0=u-.5;vec4 s=texture2D(t,u);float al=1.;vec3 c=s.rgb;if(cut>.5){al=clamp(s.a,0.,1.);if(al<.004){gl_FragColor=vec4(0.);return;}c/=al;}
        if(dot(mb,mb)>1e-7){float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c=vec3(0.);for(float i=0.;i<7.;i++)c+=min(texture2D(t,u+mb*((i+h)/7.-.5)).rgb,vec3(6.));c/=7.;}
        c*=expo*(1.-vig*smoothstep(.25,.95,length(c0)*1.25))/.6;const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(b*c,0.,1.);
        c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,sat);c=mix(c,c*c*(3.-2.*c),con);c=clamp((c*gain+lift*(1.-c))*fade,0.,1.);
        vec3 r=sqrt(c),q=sqrt(r);c=max(vec3(0.),.585122381*r+.783140355*q-.368262736*sqrt(q));float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;gl_FragColor=vec4((c+n/255.)*al,al);}`,this.out.uniforms);
    const b=new Uint8Array([0,0,0,255]);this.black=new THREE.DataTexture(b,1,1);this.black.needsUpdate=true;this.sv=new THREE.Vector3()}
  run(m,rt){this.quad.material=m;this.r.setRenderTarget(rt);this.r.render(this.sc,this.cam)}
  /** Let go of buffers nobody has drawn into for a while: they are by far the largest thing on the graphics card. */
  sweep(ms=1200){const n=performance.now();this.sets.forEach((s,k)=>{if(n-s.used>ms)this.drop(k)})}
  set(key,w,h,T=quality.tier){let s=this.sets.get(key);const smp=touch||quality.pocket?quality.by(4,2,0):T?(w*h>2.1e6?2:4):2;if(s)s.used=performance.now();if(s&&s.w===w&&s.h===h&&s.smp===smp&&s.tier===T)return s;if(s)this.drop(key);
    const d=T?new THREE.DepthTexture(w,h):null;if(d)d.type=THREE.UnsignedIntType;s={w,h,smp,tier:T,used:performance.now(),main:new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:smp,...(d?{depthTexture:d}:{}),minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),b:[]};
    if(T>=1){const aw=Math.ceil(w/2),ah=Math.ceil(h/2);s.a=[0,1].map(()=>new THREE.WebGLRenderTarget(aw,ah,{...RTO}));let bw=w,bh=h;const n=T>1?5:4;for(let i=0;i<n;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);s.b.push(new THREE.WebGLRenderTarget(bw,bh,{...RTO}))}if(T>1)s.f=[0,1].map(()=>new THREE.WebGLRenderTarget(aw,ah,{...RTO}));if(T>1)s.r=new THREE.WebGLRenderTarget(Math.max(2,w>>2),Math.max(2,h>>2),{...RTO})}
    this.sets.set(key,s);return s}
  drop(key){const s=this.sets.get(key);if(!s)return;s.main.depthTexture&&s.main.depthTexture.dispose();s.main.dispose();(s.a||[]).forEach(x=>x.dispose());(s.f||[]).forEach(x=>x.dispose());s.b.forEach(x=>x.dispose());s.r&&s.r.dispose();this.sets.delete(key)}
  /** Draws a scene to the canvas. vp: where on the canvas. */
  render(scene,cam,w,h,o={},key='main',vp=null,T=quality.tier){
    const r=this.r,s=this.set(key,w,h,T),U=this.out.uniforms,ac=r.autoClear;r.autoClear=true;
    r.setRenderTarget(s.main);if(o.cut)r.setClearAlpha(0);r.render(scene,cam);if(o.cut)r.setClearAlpha(1);U.cut.value=o.cut?1:0;o.mb?U.mb.value.set(o.mb[0],o.mb[1]):U.mb.value.set(0,0);
    const ao=T>=1&&(o.ao??.9)>0;
    if(ao){const a=this.ao.uniforms;a.tD.value=s.main.depthTexture;a.P.value.copy(cam.projectionMatrix);a.I.value.copy(cam.projectionMatrixInverse);a.px.value.set(2/w,2/h);a.R.value=o.aoR??.4;a.n.value=[0,7,11,16][T];this.run(this.ao,s.a[0]);
      const b=this.blur.uniforms;b.t.value=s.a[0].texture;b.d.value.set(2/w,0);this.run(this.blur,s.a[1]);b.t.value=s.a[1].texture;b.d.value.set(0,2/h);this.run(this.blur,s.a[0])}
    const bl=T>=1?(o.bloom??.35):0;
    if(bl>0){const d=this.down.uniforms;let src=s.main;s.b.forEach((t,i)=>{d.t.value=src.texture;d.px.value.set(1/src.width,1/src.height);d.first.value=i?0:1;d.th.value=o.threshold??.9;this.run(this.down,t);src=t});
      const u=this.up.uniforms;r.autoClear=false;for(let i=s.b.length-1;i>0;i--){u.t.value=s.b[i].texture;u.px.value.set(1/s.b[i].width,1/s.b[i].height);u.k.value=.85;this.run(this.up,s.b[i-1])}r.autoClear=true}
    let ray=0;if(T>=2&&o.sun&&o.rays){this.sv.copy(o.sun).multiplyScalar(500).add(cam.position).project(cam);const f=this.sv.z<1?smooth(1.7,.7,Math.max(Math.abs(this.sv.x),Math.abs(this.sv.y))):0;if(f>0){const q=this.rays.uniforms;q.t.value=s.main.texture;q.tD.value=s.main.depthTexture;q.s.value.set(this.sv.x*.5+.5,this.sv.y*.5+.5);q.k.value=f;this.run(this.rays,s.r);ray=o.rays}}
    const df=T>=2&&o.dof&&s.f?1:0;if(df){const c=this.coc.uniforms;c.t.value=s.main.texture;c.tD.value=s.main.depthTexture;c.I.value.copy(cam.projectionMatrixInverse);c.F.value=o.dof[0];c.K.value=o.dof[1];this.run(this.coc,s.f[0]);const b=this.bokeh.uniforms;b.t.value=s.f[0].texture;b.px.value.set(1/s.f[0].width,1/s.f[0].height);b.R.value=(o.dof[2]||.02)*s.f[0].height;this.run(this.bokeh,s.f[1])}
    U.tF.value=df?s.f[1].texture:this.black;U.dof.value=df;if(df){U.tD.value=s.main.depthTexture;U.I.value.copy(cam.projectionMatrixInverse);U.dF.value=o.dof[0];U.dK.value=o.dof[1]}
    U.t.value=s.main.texture;U.tB.value=bl>0?s.b[0].texture:this.black;U.tA.value=ao?s.a[0].texture:this.black;U.tR.value=ray?s.r.texture:this.black;U.px.value.set(1/w,1/h);
    U.bloom.value=bl;U.ao.value=ao?(o.ao??.9):0;U.rays.value=ray;U.expo.value=o.expo??1;U.vig.value=o.vig??0;U.sat.value=o.sat??1;U.con.value=o.con??0;U.sharp.value=quality.pocket?0:o.sharp??(quality.scale<.95?.18:.06);U.seed.value=(performance.now()*.06)%97;U.fade.value=o.fade??1;U.ca.value=T>=2?(o.ca||0):0;
    U.lift.value.set(o.lift??0x000000);U.gain.value.set(o.gain??0xffffff);U.aoc.value.set(o.aoc??0x000000);
    this.quad.material=quality.pocket&&!T?this.outL:this.out;r.setRenderTarget(null);const [vx,vy,vw,vh]=vp||[0,0,w,h];r.setViewport(vx,vy,vw,vh);r.autoClear=false;r.render(this.sc,this.cam);r.autoClear=ac}
}

/** A polished floor: draws the scene from below into a texture the floor material reads. Off on slower machines. */
export class Mirror{constructor(y=0){this.y=y;this.rt=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:2});this.cam=new THREE.PerspectiveCamera();this.m=new THREE.Matrix4();this.on={value:0};this.k=1;this.t={value:this.rt.texture};this.u={value:this.m};this.hide=[]}
  /** Patch for a floor material. k: strength, blur: mip bias */
  patch(mat,k=.5,blur=2,key='mirror'){const was=mat.onBeforeCompile,wk=mat.customProgramCacheKey;mat.onBeforeCompile=s=>{was&&was.call(mat,s);s.uniforms.uMir=this.t;s.uniforms.uMM=this.u;s.uniforms.uMO=this.on;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uMM;varying vec4 vMir;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvMir=uMM*modelMatrix*q;}');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uMir;uniform float uMO;varying vec4 vMir;').replace('#include <opaque_fragment>',`if(uMO>.01){vec3 vn=normalize(vViewPosition);float fr=.10+.90*pow(1.-clamp(dot(normalize(normal),vn),0.,1.),4.);vec2 q=vMir.xy/vMir.w+(normal.xz-normalize(vNormal).xz)*.05;vec3 m=vec3(0.);for(int i=-1;i<2;i++)m+=texture2D(uMir,q+vec2(0.,float(i)*.006),${blur.toFixed(1)}).rgb;outgoingLight=mix(outgoingLight,outgoingLight*.65+m/3.,fr*uMO*${k.toFixed(2)});}\n#include <opaque_fragment>`)};mat.customProgramCacheKey=()=>wk.call(mat)+key+k+blur;return mat}
  update(r,scene,cam,w,h){const on=quality.tier>=2&&this.k>0;this.on.value=on?this.k:0;if(!on)return;w=Math.max(2,w>>1);h=Math.max(2,h>>1);if(this.rt.width!==w||this.rt.height!==h)this.rt.setSize(w,h);const c=this.cam;cam.updateMatrixWorld();c.matrixAutoUpdate=false;
    const M=new THREE.Matrix4().set(1,0,0,0, 0,-1,0,2*this.y, 0,0,1,0, 0,0,0,1);c.matrixWorld.multiplyMatrices(M,cam.matrixWorld).multiply(new THREE.Matrix4().makeScale(1,-1,1));c.matrixWorldInverse.copy(c.matrixWorld).invert();c.matrixWorld.decompose(c.position,c.quaternion,c.scale);c.projectionMatrix.copy(cam.projectionMatrix);
    this.m.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    /* clip everything below the floor */
    const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-this.y-.002).applyMatrix4(c.matrixWorldInverse),q=new THREE.Vector4(),v=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),p=c.projectionMatrix.elements;q.x=(Math.sign(v.x)+p[8])/p[0];q.y=(Math.sign(v.y)+p[9])/p[5];q.z=-1;q.w=(1+p[10])/p[14];v.multiplyScalar(2/v.dot(q));p[2]=v.x;p[6]=v.y;p[10]=v.z+1;p[14]=v.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const hid=this.hide.filter(o=>o.visible);hid.forEach(o=>o.visible=false);const cu=c.updateMatrixWorld;c.updateMatrixWorld=()=>{};const ac=r.autoClear;r.autoClear=true;r.setRenderTarget(this.rt);r.render(scene,c);r.setRenderTarget(null);r.autoClear=ac;c.updateMatrixWorld=cu;hid.forEach(o=>o.visible=true)}}

/* ------------------------------------------------ many small scenes, one context ------------------------------------------------ */
const lean=()=>touch||quality.pocket>0;
let R=null,P=null,gov=null;export const views=[];let raf=0,order=0,prev=0;
export function shared(){if(R)return R;R=new THREE.WebGLRenderer({antialias:false,alpha:true,stencil:false,powerPreference:'high-performance'});R.setPixelRatio(1);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.setClearColor(0x000000,1);P=new Post(R);gov=new Governor();
  guard(R,()=>views.map(v=>v.o.scene),()=>{P=new Post(R);views.forEach(v=>{v.hi=false;v.n=0;v.fade=0;v.old=null;v.done=false;v.o.scene.traverse(o=>{const m=o.material;if(m&&m.userData&&m.userData.full){m.userData.lite=true;m.userData.full=false}})});line.length=0;busy=false;if(!raf&&views.some(v=>v.on)){prev=0;raf=requestAnimationFrame(loop)}});return R}
/** If the graphics card gives up, step down in quality, wait for it to come back, and put everything in place again. */
export function guard(r,scenes,again){const c=r.domElement;let timer=0;
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();const k=Math.min(STEPS.length-1,Math.max(0,STEPS.findIndex(q=>q[0]===quality.tier&&q[1]===quality.pocket))+2);if(quality.mode==='high')quality.mode='auto';quality.top=Math.max(quality.top,k);place(k);save();
    clearTimeout(timer);timer=setTimeout(()=>{if(document.querySelector('.gfx-lost'))return;const n=document.createElement('div');n.className='gfx-lost';n.innerHTML='<span>The 3D graphics stopped. Reload to bring them back in a lighter version.</span><button type="button" class="textlink">Reload</button>';n.lastChild.onclick=()=>location.reload();document.body.appendChild(n)},5000)});
  c.addEventListener('webglcontextrestored',()=>{clearTimeout(timer);const n=document.querySelector('.gfx-lost');n&&n.remove();
    ENVS.forEach(e=>{if(e.renderer!==r)return;const was=e.tex;e.old.push(was);e.tex=bakeEnv(r,e.o);scenes().forEach(s=>{if(s.environment===was)s.environment=e.tex})});again();quality.emit()})}
/** view(box,{scene,cam,size(w,h),frame(seconds,dt),post,still}). Draws only while it is on screen. */
export function view(box,o){shared();const c=document.createElement('canvas');c.className='v3d';box.prepend(c);const v={box,c,g:c.getContext('2d',{alpha:!!(o.post&&o.post.cut)}),o,on:false,hi:false,ready:!lean(),n:0,fade:0,key:'v'+views.length,w:0,h:0,done:false,t:null};views.push(v);
  const size=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;v.w=w;v.h=h;v.done=false;o.cam.aspect=w/h;o.size&&o.size(w,h);o.cam.updateProjectionMatrix()};
  new ResizeObserver(size).observe(box);size();v.size=size;
  new IntersectionObserver(e=>{v.on=e[e.length-1].isIntersecting;v.done=false;if(v.on&&!raf){prev=0;raf=requestAnimationFrame(loop)}},{rootMargin:'60px'}).observe(box);if(!v.ready)warm(v);return v}
quality.on(()=>views.forEach(v=>v.done=false));
let paused=false;export const pauseViews=p=>{paused=p;if(!p&&!raf&&views.some(v=>v.on))raf=requestAnimationFrame(loop)};
/* on phones the drawing surface itself sits in the scene you are looking at, so nothing has to be copied; the others keep their last picture */
let host=null,scrolled=-1e9,look=0,main=null,drawn=0;addEventListener('scroll',()=>{scrolled=performance.now()},{passive:true});
function sit(v,now){if(host===v)return;const old=host;host=null;if(old&&old.w&&old.n)drawView(old,now);R.domElement.className='v3d live';v.c.after(R.domElement);host=v}
export function drawView(v,now,copy){const direct=host===v;if(R.getContext().isContextLost())return;const T=v.hi?quality.tier:0,k=Math.min(v.hi||!quality.tier?quality.dpr():Math.min(1,quality.dpr()),v.o.cap?Math.sqrt(v.o.cap()/Math.max(1,v.w*v.h)):9),w=Math.max(2,Math.round(v.w*k)),h=Math.max(2,Math.round(v.h*k));if(!v.w)return;
  const need=R.domElement;if(direct?need.width!==w||need.height!==h:need.width<w||need.height<h)direct?R.setSize(w,h,false):R.setSize(Math.max(need.width,w),Math.max(need.height,h),false);
  const t=now/1000,dt=v.t===null?0:clamp(t-v.t,0,.1);v.t=t;v.o.frame(CALM?(v.o.still??3):t,dt);
  if(v.o.mirror&&v.hi){v.o.scene.updateMatrixWorld();v.o.mirror.update(R,v.o.scene,v.o.cam,w,h)}
  const am=v.hi&&v.o.mirror&&v.o.mirror.on.value;if(am||(quality.pocket===2&&v.n>2&&v.odd))R.shadowMap.autoUpdate=false;v.odd=!v.odd;P.render(v.o.scene,v.o.cam,w,h,v.o.post||{},w+'x'+h+'t'+T,[0,0,w,h],T);R.shadowMap.autoUpdate=true;
  if(direct&&!copy){if(!v.hi&&++v.n===4&&quality.tier)raise(v);return}
  if(v.c.width!==w||v.c.height!==h){v.c.width=w;v.c.height=h}if(v.o.post&&v.o.post.cut)v.g.clearRect(0,0,w,h);v.g.drawImage(need,0,need.height-h,w,h,0,0,w,h);
  if(v.fade>0){v.g.globalAlpha=v.fade;v.g.drawImage(v.old,0,0,w,h);v.g.globalAlpha=1;v.fade-=dt/.6;if(v.fade<=0)v.old=null}
  if(!v.hi&&++v.n===4&&quality.tier)raise(v)}
/* building a surface can stop a phone for a moment, so they are built one at a time, with a breath in between, and never while the page moves */
const PAR=()=>!!R.getContext().getExtension('KHR_parallel_shader_compile'),nap=ms=>new Promise(r=>setTimeout(r,ms)),still=async v=>{/* the journey is always being scrolled, so its scenes cannot wait for a pause */if(v&&v.o.lead)return;while(lean()&&performance.now()-scrolled<180)await nap(90)};
function one(o,cam,scene,rt,full){if(R.getContext().isContextLost())return;bare(o.material);FULL.on=full;R.setRenderTarget(rt);try{R.compile({traverse:f=>f(o),traverseVisible(){}},cam,scene);const p=R.properties.get(o.material).currentProgram;p&&p.getUniforms()}catch(e){}R.setRenderTarget(null);FULL.on=false}
async function oneByOne(meshes,cam,scene,rt){const seen=new Set();for(const o of meshes){if(seen.has(o.material))continue;seen.add(o.material);await still();one(o,cam,scene,rt,true);await nap(24)}}
/* the simple surfaces, before a scene is first drawn: the scene nearest to the middle of the screen goes first */
const pend=[];let heating=false;
async function warm(v){v.ready=false;if(!pend.includes(v))pend.push(v);if(heating)return;heating=true;await nap(30);const s=P.set('warm',4,4,0);s.used=1e12;
  while(pend.length){const far=q=>{const r=q.box.getBoundingClientRect();return r.height?Math.abs((r.top+r.bottom-innerHeight)/2)+(q.o.off&&q.o.off(q)?1e5:0):1e9};pend.sort((a,b)=>far(a)-far(b));const q=pend[0];
    if(!q.todo){const seen=new Set();q.todo=[];q.o.scene.traverse(o=>{const m=o.material;if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&m&&!Array.isArray(m)&&!seen.has(m)){seen.add(m);q.todo.push(o)}})}
    const o=q.todo.shift();if(!o){pend.shift();q.todo=null;q.ready=true;continue}await still(q);one(o,q.o.cam,q.o.scene,s.main,false);await nap(q.on?8:30)}
  P.drop('warm');heating=false}
/** Back to the simple surfaces, for a phone that could not keep up. */
function lower(v){if(v.old){v.old=null;v.fade=0}v.o.scene.traverse(o=>{const m=o.material;if(m&&m.userData&&m.userData.full){m.userData.lite=true;m.userData.full=false;m.needsUpdate=true}});v.hi=false;v.n=5;warm(v)}
/** Compiles the full materials in the background while the simple picture keeps moving, then fades over to it. */
const line=[];let busy=false;
export async function raise(v){if(R.getContext().isContextLost())return;if(v&&!v.hi&&!line.includes(v))line.push(v);if(busy||!line.length)return;busy=true;v=line.shift();
  try{const seen=new Map(),L=[];v.o.scene.traverse(o=>{const m=o.material;if(!m||!m.userData||!m.userData.lite)return;let c=seen.get(m);if(!c){c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;seen.set(m,c)}L.push(Object.create(o,{material:{value:c}}))});
    const s=P.set(v.key+'hi',4,4,quality.tier),fx=T=>[P.ao,P.blur,P.down,P.up,...(T>1?[P.coc,P.bokeh]:[])].map(m=>Object.create(P.quad,{material:{value:m}})),bag=L=>({traverse:f=>L.forEach(f),traverseVisible(){}});
    if(!PAR()){s.used=1e12;await oneByOne(L,v.o.cam,v.o.scene,s.main);await still()}
    FULL.on=true;R.setRenderTarget(s.main);const w=[];if(L.length)w.push(R.compileAsync(bag(L),v.o.cam,v.o.scene));if(!P.warm){P.warm=true;R.setRenderTarget(s.b[0]||s.main);w.push(R.compileAsync(bag(fx(quality.tier)),P.cam,P.sc))}R.setRenderTarget(null);FULL.on=false;
    await Promise.race([Promise.all(w),new Promise(r=>setTimeout(r,15000))]);P.drop(v.key+'hi');
    seen.forEach((c,m)=>{m.userData.lite=false;m.userData.full=true;m.needsUpdate=true});setTimeout(()=>seen.forEach(c=>c.dispose()),4000);
    if(v.c.width>1&&!touch){v.old=document.createElement('canvas');v.old.width=v.c.width;v.old.height=v.c.height;v.old.getContext('2d').drawImage(v.c,0,0);v.fade=1}
    v.hi=true;v.done=false;v.o.raise&&v.o.raise()}catch(e){FULL.on=false;R.setRenderTarget(null);console.warn(e);v.hi=true}
  busy=false;if(line.length)setTimeout(raise,120)}
quality.on(()=>{if(!quality.tier)views.forEach(v=>v.hi&&lower(v));if(quality.tier)views.forEach(v=>{if(!v.hi&&v.n>=4)raise(v)})});
/* While the booking window is open only the scene inside it is drawn. hold: built and ready, but not shown yet. */
function loop(now){raf=0;const all=views.filter(v=>v.on&&v.box.offsetParent!==null&&v.w);if(!all.length||paused)return;raf=requestAnimationFrame(loop);if(document.hidden)return;const shut=document.documentElement.style.overflow==='hidden',on=all.filter(v=>(shut?v.o.modal:!v.o.modal)&&!(v.o.hold&&v.o.hold()&&v.n>6)&&!(v.o.off&&v.o.off(v)));if(!on.length)return;
  order++;
  if(lean()){/* one scene at a time: whichever is most in view. The bird that flies over the page is drawn as well. */
    const moving=now-scrolled<150,gap=quality.by(0,26,26);if(now-look>220||!main||!main.on||main.o.off&&main.o.off(main)){look=now;let best=0;main=null;for(const v of on){if(!v.ready||v.o.over)continue;const r=v.box.getBoundingClientRect(),a=(Math.min(r.bottom,innerHeight)-Math.max(r.top,0))*(v.o.lead?v.o.lead(v):1);if(a>best){best=a;main=v}}}
    if(now-drawn<gap)return;const top=on.find(v=>v.o.over&&v.ready&&(v.o.over()||!v.n||now-(v.at||0)>quality.by(0,90,160)));let some=false;
    if(top){top.at=now;drawView(top,now);some=top.o.over()}
    if(main&&!some&&!(moving&&!main.o.lead&&main.n>2&&(quality.pocket===2||now-main.at<quality.by(0,90,0)))){main.at=now;if(touch)sit(main,now);drawView(main,now);some=true}
    if(some){drawn=now;gov.tick(now)}else gov.skip(now);if(order%40===0)P.sweep();return}
  /* with two scenes in view, the smaller one is drawn every other time */
  if(on.length>1&&(now-look>220||!main||!main.on||main.o.off&&main.o.off(main))){look=now;let best=0;main=null;for(const v of on){if(v.o.over)continue;const r=v.box.getBoundingClientRect(),a=(Math.min(r.bottom,innerHeight)-Math.max(r.top,0))*(v.o.lead?v.o.lead(v):1);if(a>best){best=a;main=v}}}
  on.forEach((v,i)=>{if(CALM&&v.done)return;if(on.length>1&&quality.tier<3&&v!==main&&v.n>3&&(order+i)%2&&!(v.o.over&&v.o.over()))return;drawView(v,now);v.done=true});
  if(order%40===0)P.sweep();
  gov.tick(now)}

/* ---- the world is a grey model with visible facets. Only what is alive looks real: people, vultures and flesh. ---- */
const luma=c=>.2126*c.r+.7152*c.g+.0722*c.b,wash=c=>{if(c){const l=luma(c);c.setRGB(l,l,l)}};
/** The grey of a colour, as a hex number */
export const grey=c=>{const k=new THREE.Color(c);wash(k);return k.getHex()};
/** This material belongs to something alive, and keeps its colour. */
export const alive=m=>{m.userData.alive=true;return m};
/** The same, for everything in an object */
export const real=o=>{o.traverse(m=>m.material&&alive(m.material));return o};
/** Turns a finished scene into the model: plain light, plain surfaces, one normal per face. */
export function plain(scene){if(scene.background&&scene.background.isColor)wash(scene.background);scene.fog&&wash(scene.fog.color);
  scene.traverse(o=>{if(o.isLight)wash(o.color);const m=o.material;if(!m||m.userData.plain||m.userData.alive)return;m.userData.plain=true;
    if(m.isShaderMaterial){m.fragmentShader=m.fragmentShader.replace(/}\s*$/,'gl_FragColor.rgb=vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)));}');return}
    if(!m.isMeshStandardMaterial||m.transparent){if(!m.map||m.isSpriteMaterial)wash(m.color);wash(m.emissive);return}
    if(m.map)return;if(m.clearcoat)m.clearcoat=0;wash(m.emissive);
    /* trees and grass carry their own shades; everything else is one colour */
    const was=m.onBeforeCompile,key=m.customProgramCacheKey,own=m.vertexColors||key.call(m)==='siteblade';
    m.onBeforeCompile=function(s,r){was.call(this,s,r);s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{float l=pow(max(dot(${own?'diffuseColor.rgb':'diffuse'},vec3(.2126,.7152,.0722)),0.),.6);diffuseColor.rgb=vec3(mix(.030,.42,l));roughnessFactor=1.;metalnessFactor=0.;normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));}
#include <lights_physical_fragment>`)};m.customProgramCacheKey=function(){return key.call(this)+'plain'+(own?1:0)}})}
