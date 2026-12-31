/* The middle of the advert: how it works, as an old printed poster that moves. Drawn from the same 3D, then inked: paper, black, one red.
   Twelve pictures a second, as cartoons were. */
import * as THREE from 'three';
import {still,idle,gaze,blend} from '../people.js';
import {Cast} from '../folk.js';
import {clamp,lerp,smooth,seg} from '../gfx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
/* ---------------------------------------------- ink ---------------------------------------------- */
const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false}),FS=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 R;uniform float S,T,key,burst,spin,mixc;uniform vec2 C;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec4 g(vec2 p){vec3 c=texture(t,p).rgb;float a=1.;if(key>.5){float k=c.g-max(c.r,c.b);a=1.-smoothstep(.10,.34,k);c.g=min(c.g,max(c.r,c.b)*1.02);}return vec4(c,a);}
float L(vec4 c){return mix(1.,dot(c.rgb,vec3(.30,.56,.14)),c.a);}
void main(){vec2 px=S/R,jit=(vec2(h(vec2(T,1.)),h(vec2(T,2.)))-.5)*1.6*px,p=u+jit;vec4 c=g(p);
  /* outlines: where light or shape jumps */
  float w=1.7,e=0.,ea=0.;vec2 d=px*w;float l00=L(g(p+vec2(-d.x,-d.y))),l10=L(g(p+vec2(0.,-d.y))),l20=L(g(p+vec2(d.x,-d.y))),l01=L(g(p+vec2(-d.x,0.))),l21=L(g(p+vec2(d.x,0.))),l02=L(g(p+vec2(-d.x,d.y))),l12=L(g(p+vec2(0.,d.y))),l22=L(g(p+vec2(d.x,d.y)));
  e=length(vec2(l20+2.*l21+l22-l00-2.*l01-l02,l02+2.*l12+l22-l00-2.*l10-l20));
  for(int i=0;i<12;i++){float a=float(i)/12.*6.2832;float q=g(p+vec2(cos(a),sin(a))*px*4.2).a;ea=max(ea,abs(q-c.a));}
  float line=max(smoothstep(.55,1.05,e),key>.5?smoothstep(.35,.6,ea):0.);
  /* tone */
  float l=pow(clamp(dot(c.rgb,vec3(.30,.56,.14))*1.16,0.,1.),.80);vec2 q=mat2(.7071,-.7071,.7071,.7071)*(u*R)/(S*7.6)*3.14159;float dot_=.5+.25*(cos(q.x*2.)+cos(q.y*2.));
  float tone=clamp((l-.13)/.56,0.,1.),ink=smoothstep(tone-.10,tone+.10,dot_*.92+.04);ink=mix(ink,0.,smoothstep(.86,1.,tone));ink=mix(1.,ink,smoothstep(.0,.10,tone));
  float mx=max(c.r,.001),red=smoothstep(.52,.36,c.g/mx)*smoothstep(.16,.30,c.r)*smoothstep(.62,.40,c.b/mx);
  /* paper */
  vec2 k=u*R/S;float gr=(n(k*.9)-.5)*.04+(n(k*.045)-.5)*.05+(h(vec2(T,4.))-.5)*.014;vec3 pap=vec3(.945,.914,.842)+gr,plain=pap*1.02;
  if(burst>0.){vec2 v=(u-C)*R/S;float a=atan(v.y,v.x)+spin,r=length(v);float ray=smoothstep(-.06,.06,sin(a*13.));pap=mix(pap,pap*vec3(.905,.885,.845),ray*burst*smoothstep(60.,260.,r));
    float sp=smoothstep(.965,.99,sin(a*61.+sin(a*17.)*3.))*smoothstep(330.,470.,r+120.*n(vec2(a*9.,2.)));pap=mix(pap,vec3(.16,.14,.13),sp*.62*burst);}
  pap*=1.;vec3 INK=vec3(.095,.085,.08),RED=vec3(.835,.165,.115);vec3 r=mix(plain,INK,ink*(1.-red));r=mix(r,mix(RED,INK,smoothstep(tone*.8-.10,tone*.8+.10,dot_*.55)*.75),red);r=mix(pap,r,c.a);r=mix(r,INK,line*(.92-red*.2));
  r+=(n(k*2.2)-.5)*.05;float vg=length((u-.5)*vec2(1.,.9));r*=1.-.16*smoothstep(.42,.80,vg);
  /* dust */
  float du=step(.9975,n(k*.16+vec2(T*31.,T*17.)));r=mix(r,vec3(.1),du*.7*step(.5,h(vec2(T,9.))));
  o=vec4(mix(r,texture(t,u).rgb,mixc),1.);}`;
const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 a;out vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}`));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
const un={};function ink(src,o){const w=src.width,h=src.height;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  const s=(n,...v)=>{const l=un[n]??(un[n]=gl.getUniformLocation(pr,n));v.length>1?gl.uniform2f(l,...v):gl.uniform1f(l,v[0])};s('R',w,h);s('S',Math.max(.72,Math.min(w,h)/1080));s('T',o.T);s('key',o.key?1:0);s('burst',o.burst??1);s('spin',o.spin||0);s('mixc',o.mix||0);s('C',...(o.C||[.5,.5]));gl.drawArrays(gl.TRIANGLES,0,3);return cv}

/* ---------------------------------------------- the little stage ---------------------------------------------- */
export async function printer(G,cast0){
  const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.05,200),VU=G.VU;S.background=new THREE.Color(0,.34,0);S.environment=G.scene.environment;
  const key=new THREE.DirectionalLight(0xffffff,3.4);key.position.set(-3,6,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-3,near:.5,far:20});key.shadow.normalBias=.02;S.add(key,new THREE.HemisphereLight(0xffffff,0xb8b8b8,1.9));
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,envMapIntensity:.3,...o}),add=(g,m,x=0,y=0,z=0,p=S)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o},grp=(...a)=>{const g=new THREE.Group();S.add(g);return g};
  const lathe=(P,n=48)=>new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(...p)),n),box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const white=M(0xf6f4ee,{side:THREE.DoubleSide}),grey=M(0x9a9a98),dark=M(0x2a2a2c),red=M(0xd0281c),steel=M(0xc9ccd0,{metalness:.35,roughness:.4}),tin=M(0x4c4c50);
  /* a table laid for one */
  const table=grp();add(lathe([[0,.745],[.47,.745],[.49,.73],[.495,.60],[.48,.46],[.505,.42]]),white,0,0,0,table);{const g=table.children[0].geometry,p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.7){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.055*Math.sin(a*14)*(1-(y-.42)/.3);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}}g.computeVertexNormals()}
  add(new THREE.CylinderGeometry(.05,.07,.45,16),dark,0,.22,0,table);add(new THREE.CylinderGeometry(.26,.28,.03,32),dark,0,.015,0,table);
  const plate=add(lathe([[0,.006],[.10,.006],[.125,.012],[.19,.028],[.195,.032],[.188,.034],[.125,.020],[.10,.014],[0,.014]]),M(0xffffff,{side:THREE.DoubleSide,roughness:.35}),0,.748,.16,table);add(new THREE.TorusGeometry(.150,.0035,6,48).rotateX(Math.PI/2),dark,0,.024,0,plate);add(new THREE.TorusGeometry(.192,.0028,6,56).rotateX(Math.PI/2),dark,0,.033,0,plate);
  const fork=new THREE.Group();table.add(fork);fork.position.set(-.27,.756,.16);add(box(.016,.006,.13),tin,0,0,.06,fork);add(box(.044,.006,.022),tin,0,0,-.012,fork);for(let i=-1.5;i<2;i++)add(box(.006,.006,.055),tin,i*.0125,0,-.048,fork);
  const knife=new THREE.Group();table.add(knife);knife.position.set(.27,.756,.16);add(box(.018,.008,.10),dark,0,0,.075,knife);add(box(.024,.005,.14),tin,0,0,-.045,knife);
  /* a steak, with its bone and its fat */
  const steak=grp();{const s=new THREE.Shape();s.moveTo(-.13,.02);s.bezierCurveTo(-.15,.10,-.05,.125,.02,.10);s.bezierCurveTo(.09,.075,.15,.06,.14,-.02);s.bezierCurveTo(.13,-.09,.05,-.105,-.02,-.08);s.bezierCurveTo(-.08,-.06,-.115,-.05,-.13,.02);const o={depth:.026,bevelEnabled:true,bevelSize:.010,bevelThickness:.010,bevelSegments:4,curveSegments:20};
    const fat=new THREE.ExtrudeGeometry(s,o);fat.rotateX(-Math.PI/2);add(fat,M(0xb3a898),0,.010,0,steak);const g=new THREE.ExtrudeGeometry(s,{...o,depth:.030,bevelSize:.004});g.rotateX(-Math.PI/2);g.scale(.84,1,.80);add(g,M(0xc8201a),.004,.014,0,steak);
    const b=new THREE.Shape();b.absarc(0,0,.020,0,TAU);const bh=new THREE.Path();bh.absarc(0,0,.009,0,TAU);b.holes.push(bh);const bg=new THREE.ExtrudeGeometry(b,{depth:.036,bevelEnabled:false,curveSegments:16});bg.rotateX(-Math.PI/2);add(bg,white,-.055,.022,-.01,steak)}
  /* the nice, big house */
  const house=grp();{const W=2.6,H=1.35,Dp=1.7,wall=M(0xf0ece2),roof=M(0x4a4648),win=M(0x1d1e22);add(box(W,H,Dp),wall,0,H/2,0,house);const t=new THREE.Shape();t.moveTo(-W/2-.16,0);t.lineTo(W/2+.16,0);t.lineTo(W/2-.35,.82);t.lineTo(-W/2+.35,.82);t.closePath();const rg=new THREE.ExtrudeGeometry(t,{depth:Dp+.3,bevelEnabled:false});rg.translate(0,H,-(Dp+.3)/2);add(rg,roof,0,0,0,house);
    const gb=new THREE.Shape();gb.moveTo(-.62,0);gb.lineTo(.62,0);gb.lineTo(0,.66);gb.closePath();const gg=new THREE.ExtrudeGeometry(gb,{depth:.9,bevelEnabled:false});add(gg,roof,-.62,H+.02,.18,house);const gw=new THREE.Shape();gw.moveTo(-.50,0);gw.lineTo(.50,0);gw.lineTo(0,.53);gw.closePath();add(new THREE.ExtrudeGeometry(gw,{depth:.03,bevelEnabled:false}),wall,-.62,H+.02,1.07,house);add(new THREE.CircleGeometry(.10,20),win,-.62,H+.20,1.105,house);
    add(box(.26,.72,.26),M(0xb9b2a6),.85,H+.66,-.2,house);add(box(.32,.06,.32),dark,.85,H+1.03,-.2,house);
    const w=(x,y,a=.34,b=.42)=>{add(box(a+.10,b+.10,.05),white,x,y,Dp/2+.01,house);add(box(a,b,.05),win,x,y,Dp/2+.025,house);add(box(.02,b,.05),white,x,y,Dp/2+.035,house);add(box(a,.02,.05),white,x,y,Dp/2+.035,house)};w(-.95,.95);w(-.35,.95);w(.95,.95);w(-.95,.38);w(-.35,.38);w(.95,.38);
    add(box(.46,.86,.06),white,.32,.43,Dp/2+.01,house);house.door=add(box(.36,.78,.06),red,.32,.39,Dp/2+.03,house);add(new THREE.SphereGeometry(.022,10,8),steel,.44,.38,Dp/2+.07,house);add(box(.62,.07,.34),grey,.32,.035,Dp/2+.18,house);add(box(.74,.05,.40),dark,.32,.95,Dp/2+.18,house);for(const s of[-.30,.30])add(new THREE.CylinderGeometry(.022,.022,.90,10),white,.32+s,.48,Dp/2+.34,house);
    for(const x of[-1.15,-.72,1.12])add(new THREE.IcosahedronGeometry(.19,1),M(0x6d6d6b),x,.13,Dp/2+.18,house)}
  const car=G.traffic[2].car.clone();S.add(car);const cb=new THREE.Box3().setFromObject(car),cs=cb.getSize(V());
  const carK=2.9/Math.max(cs.x,cs.z);
  /* a tank of your own */
  const tank=grp();add(new THREE.CylinderGeometry(.50,.56,.20,40),steel,0,.10,0,tank);add(new THREE.CylinderGeometry(.52,.48,.12,40),steel,0,1.92,0,tank);add(new THREE.CylinderGeometry(.09,.09,.22,20),steel,0,2.06,0,tank);const liquid=add(new THREE.CylinderGeometry(.415,.415,1,40),red,0,.7,0,tank);const glass=add(new THREE.CylinderGeometry(.445,.445,1.66,40,1,true),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.03,roughness:.6,side:THREE.DoubleSide,depthWrite:false}),0,1.03,0,tank);glass.castShadow=false;
  for(const a of[.5,2.2,3.9,5.6])add(new THREE.CylinderGeometry(.020,.020,1.70,10),dark,Math.cos(a)*.475,1.03,Math.sin(a)*.475,tank);const bub=Array.from({length:16},()=>add(new THREE.SphereGeometry(.022+Math.random()*.03,10,8),white,0,-9,0,tank)),bs=bub.map(()=>[Math.random()*TAU,Math.random()*.36,Math.random()]);
  /* one grain */
  const grain=grp();{const g=new THREE.CapsuleGeometry(.05,.11,8,16);g.rotateZ(Math.PI/2);add(g,red,0,0,0,grain)}
  const bird=new VU.Vulture(G.bird.kit,{lod:0,shadow:true,a2c:false,env:.5}),pose=VU.pose(),st={};S.add(bird);
  const napkin=new THREE.Group();S.add(napkin);{const s=new THREE.Shape();s.moveTo(-.085,0);s.quadraticCurveTo(0,-.03,.085,0);s.lineTo(.004,-.17);s.lineTo(-.004,-.17);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.006,bevelEnabled:false});add(g,red,0,0,0,napkin)}
  const Q=new Cast([{as:'donor'},{as:'nurse'},{as:'clerk'},{as:'courier'},{as:'worker'}],{env:.35});S.add(Q.mesh);await Q.ready;
  const A=still(),B=still();
  /* put a person: pose is a function that fills A */
  const who=(i,x,z,h,f,o={})=>{idle(o.t||0,A);A.look=null;A.grip=[[.15,0],[.15,0]];f&&f(A);const F=Q.face[i];F.smile=o.smile??2.2;F.brow=o.brow??.8;F.jaw=o.jaw??.12;F.lid=0;F.ex=o.ex||0;F.ey=o.ey||0;Q.set(i,x,o.y||0,z,h,o.s||1,A)};
  const none=(...L)=>L.forEach(i=>Q.hide(i));
  const both=(t,k=1)=>p=>{gaze(t,2,.12,B);for(let a=0;a<2;a++)for(let j=0;j<5;j++)p.arm[a][j]=lerp(p.arm[a][j],B.arm[a][j],k);p.y+=Math.abs(Math.sin(t*7))*.035*k};
  const wave=t=>p=>{p.arm[0]=[-2.55,0,.34+Math.sin(t*11)*.30,.42+Math.sin(t*11+1)*.22,0];p.head[2]=.06};
  /* shoulders up, hands out: what can you do? */
  const shrug=(t,k)=>p=>{for(let a=0;a<2;a++){const g=p.arm[a];g[0]=lerp(g[0],-.28,k);g[2]=lerp(g[2],.42,k);g[3]=lerp(g[3],1.35,k);g[1]=lerp(g[1],.85,k);g[4]=lerp(g[4],-.3,k)}p.head[1]=Math.sin(t*8)*.32*k;p.head[2]=.10*k;p.spine[0]-=.03*k};
  const stand=(t,o={})=>{VU.resting(t,2,pose);pose.headYaw*=.15;pose.neckYaw*=.15;pose.headPitch+=o.down||0;if(o.down)for(let i=0;i<4;i++)pose.neck[i]-=o.down*-.0;pose.headRoll=o.roll||0;return pose};
  const place=(x,y,z,h,s,p,t)=>{bird.visible=true;bird.scale.setScalar(s);bird.rotation.set(0,h,0);bird.position.set(x,y,z);bird.apply(p,t,.004);bird.updateMatrixWorld(true);bird.sun(key.position.clone().normalize(),cam,new THREE.Color(1,1,1))};
  const nap=on=>{napkin.visible=on;if(!on)return;const p=bird.bone(VU.B.neck,V(),0),q=bird.bone(VU.B.head,V(),0);napkin.position.copy(p).lerp(q,.10);const f=V(Math.sin(bird.rotation.y),0,Math.cos(bird.rotation.y));napkin.position.addScaledVector(f,.115*bird.scale.x);napkin.position.y-=.02*bird.scale.x;napkin.rotation.set(-.22,bird.rotation.y,0,'YXZ');napkin.scale.setScalar(bird.scale.x)};
  const all=[table,steak,house,car,tank,grain,napkin,bird],clear=()=>{all.forEach(o=>o.visible=false);steak.parent!==S&&S.add(steak);none(0,1,2,3,4);house.scale.setScalar(1);house.position.set(0,0,0);house.rotation.set(0,0,0)};
  const pop=(t,a=0)=>{const k=clamp((t-a)/.30);return k<=0?.001:1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2)};
  const tall=()=>cam.aspect<1,look=(p,q,f)=>{cam.fov=tall()?Math.min(100,2*Math.atan(Math.tan(f*Math.PI/360)*(1.72))*180/Math.PI):f;cam.position.set(...p);cam.lookAt(...q);cam.updateProjectionMatrix()};
  let num=null;const plaster=0;
  /* every page: how long, and what stands on it. Returns ink settings */
  const PAGE={
   hungry:{len:2.4,go(t){table.visible=true;table.position.set(0,0,0);const d=smooth(.75,1.05,t)*(1-smooth(1.75,2.0,t));place(0,.98,-.56,0,1.62,stand(t,{down:-.55*d,roll:.35*smooth(1.95,2.2,t)}),t);nap(true);look([0,1.40,2.25],[0,1.12,-.1],31);return{spin:t*.05,C:[.5,.60]}}},
   car:{len:1.2,go(t){car.visible=true;const s=pop(t)*carK;car.scale.setScalar(s);car.position.set(0,0,0);car.rotation.set(0,Math.PI+.75-t*.25,0);look([0,1.25,5.4],[0,.50,0],32);return{spin:t*.05,C:[.5,.48]}}},
   steak:{len:1.2,go(t){table.visible=steak.visible=true;table.position.set(0,0,0);const s=1.12*pop(t);steak.scale.setScalar(s);steak.position.set(0,.766,.16);steak.rotation.set(0,.5+t*.3,0);look([0,1.42,.98],[0,.77,.13],27);return{spin:t*.05+1,C:[.5,.55]}}},
   house:{len:1.2,go(t){house.visible=true;house.scale.setScalar(pop(t));house.rotation.y=-.34+t*.12;look([.3,1.5,6.3],[0,1.10,0],33);return{spin:t*.05+2,C:[.5,.5]}}},
   why:{len:2.4,go(t){house.visible=true;house.position.set(-1.25,0,-2.1);house.rotation.y=.22;car.visible=true;car.scale.setScalar(carK*.98);car.position.set(1.75,0,-1.5);car.rotation.set(0,Math.PI-.75,0);const k=smooth(.55,.85,t)*(1-smooth(1.9,2.2,t));
      who(2,-.62,.10,.16,shrug(t,k),{t:t+1,s:1,jaw:.2+k*.3});who(0,0,.26,0,shrug(t+.13,k),{t,jaw:.2+.35*k});who(3,.64,.08,-.16,shrug(t+.3,k),{t:t+3,s:1,jaw:.15});look([0,1.42,4.3],[0,1.18,0],29);return{spin:t*.05,C:[.5,.62]}}},
   grain:{len:2.4,go(t){const g=smooth(.55,.95,t),b=smooth(.70,1.35,t);
      who(0,-.30,0,.30,p=>{p.arm[0]=[-.95,.25,.30,.55,-.1];p.head=[.10,.35,0]},{t,smile:2.6,brow:1.2});who(1,.56,-.05,-.75,p=>{p.arm[1]=[-1.15,.10,.12,.45,0];p.arm[0]=[-.5,.3,.10,1.2,0];p.head=[.12,.1,0]},{t:t+2,smile:2.2});
      grain.visible=t>.5;const a=[.05,1.30,.34],z=[tall()?0:.10,tall()?1.93:1.72,.62];grain.position.set(lerp(a[0],z[0],b),lerp(a[1],z[1],b)+Math.sin(b*Math.PI)*.12,lerp(a[2],z[2],b));grain.scale.setScalar(lerp(.12,1.05,b)*(1+.04*Math.sin(t*9)));grain.rotation.set(0,.3,.42+Math.sin(t*3)*.08);look([.08,1.62,2.95],[.08,tall()?1.48:1.50,0],27);return{spin:t*.05,C:[.52,tall()?.80:.70],label:t>1.25?['1 grain','20 mg']:null}}},
   grow:{len:2.4,go(t){tank.visible=true;const k=smooth(.05,1.75,t);tank.position.set(tall()?.42:.62,0,0);liquid.scale.y=.04+1.52*k;liquid.position.y=.20+liquid.scale.y/2;bub.forEach((o,i)=>{const[a,r,f]=bs[i],y=((t*.8+f)%1);o.position.set(Math.cos(a)*r,.24+y*liquid.scale.y*.95,Math.sin(a)*r);o.visible=false});
      who(0,tall()?-.52:-.55,.25,.75,wave(t),{t,smile:2.8,brow:1.2,jaw:.3});look([.15,1.32,4.5],[.05,1.10,0],30);return{spin:t*.05,C:[.56,.5],count:Math.round(1+213*Math.pow(k,2.2))}}},
   eat:{len:1.2,go(t){table.visible=steak.visible=true;table.position.set(0,0,0);steak.position.set(0,.766,.16);steak.scale.setScalar(.95);const c=t*2.1;VU.mixPose(VU.STAND,VU.GRAB||VU.FEED,.0,pose);const d=.5-.5*Math.cos(c*TAU*.75);stand(t,{});for(let i=0;i<4;i++)pose.neck[i]-=d*[.55,.85,1.05,1.0][i];pose.headPitch-=d*.55;pose.jaw=.35*Math.max(0,Math.sin(c*9));place(0,1.02,-.46,0,1.62,pose,t);nap(true);steak.rotation.set(Math.sin(c*8)*.05*d,.5,Math.sin(c*11)*.06*d);look([.25,1.50,2.2],[0,1.08,-.05],31);return{spin:t*.05,C:[.5,.6]}}},
   fly:{len:1.2,go(t){const k=t/1.2;VU.flying({bank:.18,turn:0,dive:0,flap:.75,phase:t/.6*TAU+1,t},pose);bird.visible=true;bird.scale.setScalar(1.15);bird.position.set(lerp(-.5,.35,k),lerp(-.25,.45,k),0);bird.rotation.set(-.42,.5,-.18,'YXZ');bird.apply(pose,t,.01);bird.sun(key.position.clone().normalize(),cam,new THREE.Color(1,1,1));look([0,-.75,4.1],[0,.10,0],38);return{spin:t*.25,C:[.5,.5]}}},
   home:{len:2.4,go(t){table.visible=steak.visible=true;table.position.set(0,.18,.15);steak.position.set(0,.946,.31);steak.scale.setScalar(1);steak.rotation.set(0,.5,0);house.visible=true;house.position.set(.05,0,-3.4);house.scale.setScalar(1.25);house.rotation.y=0;
      who(0,0,-.52,0,p=>{const w=smooth(.5,.8,t);p.arm[0]=[lerp(-.75,-2.5,w),lerp(.4,0,w),lerp(.12,.34,w)+w*Math.sin(t*11)*.26,lerp(1.25,.45,w),0];p.arm[1]=[-.80,.35,.14,1.2,0]},{t,smile:3,brow:1.1,jaw:.3});look([0,1.62,2.55],[0,1.26,-.2],32);return{spin:t*.05,C:[.5,.62]}}},
   win:{len:2.4,go(t){const J=o=>both(t*1.0+o,smooth(.05+o*.2,.35+o*.2,t));who(1,-.72,-.22,.12,J(.3),{t,jaw:.5,smile:3});who(0,-.02,-.42,0,J(0),{t:t+1,jaw:.5,smile:3});who(2,.70,-.22,-.12,J(.6),{t:t+2,jaw:.5,smile:3});who(3,1.34,-.46,-.22,J(.2),{t:t+3,jaw:.5,smile:3});who(4,-1.36,-.46,.22,J(.45),{t:t+4,jaw:.5,smile:3});
      VU.resting(t,1,pose);const o=smooth(.1,.55,t);VU.mixPose(pose,VU.SUNNING,o*.92,pose);pose.lift+=Math.sin(t*9)*.10*o;pose.headYaw=Math.sin(t*2)*.2;place(0,.42,.55,0,1.12,pose,t);nap(true);look([0,1.30,tall()?6.6:4.9],[0,1.16,0],tall()?28:30);return{spin:t*.45,C:[.5,.56],mix:0}}}
  };
  /* numbers and labels are printed on the page itself */
  const top=document.createElement('canvas'),g=top.getContext('2d',{alpha:false});
  function letter(o,w,h){const u=Math.min(w,h)/1080,T2=tall(),red_='#d52a1d';g.textAlign='center';g.textBaseline='middle';
    const big=(s,x,y,z,c=red_,r=0)=>{g.save();g.translate(x,y);g.rotate(r);g.font=`500 ${z*u}px "IBM Plex Mono"`;g.lineJoin='round';g.lineWidth=z*u*.17;g.strokeStyle='#f1e9d7';g.strokeText(s,0,0);g.fillStyle=c;g.fillText(s,0,0);g.restore()};
    if(o.label){big(o.label[0],w*(T2?.5:.80),h*(T2?.135:.24),T2?120:96,red_,-.05);big(o.label[1],w*(T2?.5:.80),h*(T2?.135:.24)+92*u,58,'#191614',-.05)}
    if(o.count!==undefined){big(String(o.count),w*(T2?.385:.20),h*(T2?.165:.36),T2?250:290,red_,-.05);big(o.count>1?'dinners':'dinner',w*(T2?.385:.20),h*(T2?.165:.36)+(T2?160:185)*u,T2?84:78,'#191614',-.05)}
    if(o.word)big(o.word,w*.5,h*.42,300*o.pop,red_,-.06)}
  return{PAGE,S,cam,Q,bird,ink,
    /** Draws moment t of a page. */
    page(n,t,T){const r=G.renderer,sz=r.domElement,w=sz.width,h=sz.height;clear();cam.aspect=w/h;const o=PAGE[n].go(t);Q.flush();S.updateMatrixWorld(true);cam.updateMatrixWorld();r.shadowMap.needsUpdate=true;
      G.post.render(S,cam,w,h,{ao:.5,aoR:.12,bloom:0,expo:1.0,sat:1.05,con:.10,vig:0,rays:0,gain:0xffffff,lift:0,fade:1},'print',[0,0,w,h]);
      if(window.RAW)return sz;const c=ink(sz,{T,key:1,...o});if(top.width!==w||top.height!==h){top.width=w;top.height=h}g.drawImage(c,0,0);letter(o,w,h);return top},
    /** The last moment of the film before, turned into print. */
    freeze(src,t,T){const w=src.width,h=src.height,k=1+.05*smooth(0,1.2,t);if(top.width!==w||top.height!==h){top.width=w;top.height=h}const c=ink(src,{T,key:0,burst:0});g.drawImage(c,-(k-1)*w/2,-(k-1)*h/2,w*k,h*k);const q=clamp((t-.08)/.22);letter({word:'How?',pop:q<=0?.001:1+2.2*Math.pow(q-1,3)+1.2*Math.pow(q-1,2)},w,h);return top}}}
