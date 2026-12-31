/* The middle of the advert: how it works, as an old printed poster that moves. Drawn from the same 3D, then inked: paper, black, one red.
   Twelve pictures a second, as cartoons were. */
import * as THREE from 'three';
import {still,idle,gaze,blend,walk} from '../people.js';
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
  const carK=2.9/Math.max(cs.x,cs.z),bed=.52,truckFlip=Math.PI;
  /* a tank of your own */
  const tank=grp();add(new THREE.CylinderGeometry(.50,.56,.20,40),steel,0,.10,0,tank);add(new THREE.CylinderGeometry(.52,.48,.12,40),steel,0,1.92,0,tank);add(new THREE.CylinderGeometry(.09,.09,.22,20),steel,0,2.06,0,tank);const liquid=add(new THREE.CylinderGeometry(.415,.415,1,40),red,0,.7,0,tank);const glass=add(new THREE.CylinderGeometry(.445,.445,1.66,40,1,true),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.03,roughness:.6,side:THREE.DoubleSide,depthWrite:false}),0,1.03,0,tank);glass.castShadow=false;
  for(const a of[.5,2.2,3.9,5.6])add(new THREE.CylinderGeometry(.020,.020,1.70,10),dark,Math.cos(a)*.475,1.03,Math.sin(a)*.475,tank);const bub=Array.from({length:16},()=>add(new THREE.SphereGeometry(.022+Math.random()*.03,10,8),white,0,-9,0,tank)),bs=bub.map(()=>[Math.random()*TAU,Math.random()*.36,Math.random()]);
  /* one grain */
  const grain=grp();{const g=new THREE.CapsuleGeometry(.05,.11,8,16);g.rotateZ(Math.PI/2);add(g,red,0,0,0,grain)}
  /* ---- what is wrong, and the hard way ---- */
  const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  const skull=(c,x,y,r,ink='#111',pap='#fff')=>{c.fillStyle=ink;c.beginPath();c.ellipse(x,y,r,r*.92,0,0,TAU);c.fill();c.fillRect(x-r*.52,y+r*.45,r*1.04,r*.85);c.fillStyle=pap;for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.40,y+r*.08,r*.25,r*.29,0,0,TAU);c.fill()}c.beginPath();c.moveTo(x,y+r*.34);c.lineTo(x-r*.13,y+r*.62);c.lineTo(x+r*.13,y+r*.62);c.fill();for(const k of[-.26,0,.26])c.fillRect(x+k*r-r*.03,y+r*.82,r*.06,r*.48);c.strokeStyle=ink;c.lineWidth=r*.26;c.lineCap='round';for(const s of[-1,1]){c.beginPath();c.moveTo(x-s*r*1.35,y+r*1.55);c.lineTo(x+s*r*1.35,y+r*2.35);c.stroke()}};
  const lab=new THREE.MeshStandardMaterial({map:tex(1168,256,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(const x of[0,.25,.5,.75,1])skull(c,w*x,h*.27,h*.23)}),roughness:.8,envMapIntensity:.3});
  const flask=()=>{const g=new THREE.Group();S.add(g);add(lathe([[0,0],[.075,0],[.082,.01],[.082,.17],[.072,.20],[.030,.225],[.030,.262],[.036,.266],[.036,.280],[0,.280]],32),dark,0,0,0,g);const l=new THREE.Mesh(new THREE.CylinderGeometry(.0835,.0835,.115,32,1,true),lab);l.position.y=.095;l.rotation.y=Math.PI*.5;g.add(l);return g};
  const pour=flask(),drops=Array.from({length:7},()=>add(new THREE.SphereGeometry(.011,10,8).scale(1,1.7,1),dark,0,-9,0)),heap=grp();for(let i=0;i<26;i++){const f=flask(),a=i*2.4,r=.10+.055*Math.sqrt(i)*1.5,y=Math.max(0,.52-r*.95);f.position.set(Math.cos(a)*r,y,Math.sin(a)*r);f.rotation.set(Math.sin(i*7)*1.4,i*1.7,Math.cos(i*5)*1.4);f.scale.setScalar(1.35);heap.add(f)}
  const crate=grp();add(box(.52,.22,.34),M(0xb59a72),0,.11,0,crate);for(const y of[.045,.115,.185])add(box(.535,.012,.355),dark,0,y,0,crate);for(let i=0;i<6;i++){const f=flask();f.position.set(-.17+(i%3)*.17,.10,i<3?-.08:.08);f.scale.setScalar(.95);crate.add(f)}
  /* a pylon and its wires */
  const rod=(a,b,r,m,p)=>{const v=V(...b).sub(V(...a)),o=add(new THREE.CylinderGeometry(r,r,v.length(),8),m,0,0,0,p);o.position.set(...a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o};
  const pylon=()=>{const g=new THREE.Group(),P=(y,w)=>[[-w,y,-w],[w,y,-w],[w,y,w],[-w,y,w]],L=[[0,.62],[1.1,.44],[2.1,.28],[3.0,.15],[4.4,.10]];S.add(g);for(let i=0;i<L.length-1;i++){const A=P(...L[i]),B=P(...L[i+1]);for(let k=0;k<4;k++){rod(A[k],B[k],.022,dark,g);rod(A[k],B[(k+1)%4],.011,dark,g);rod(A[(k+1)%4],B[k],.011,dark,g);rod(B[k],B[(k+1)%4],.013,dark,g)}}for(const[y,w]of[[3.05,1.15],[3.65,.90],[4.2,.65]]){rod([-w,y,0],[w,y,0],.022,dark,g);for(const x of[-w,w]){rod([0,y+.24,0],[x,y,0],.012,dark,g);add(new THREE.CylinderGeometry(.035,.035,.17,10),white,x,y-.10,0,g)}}return g};
  const py=[pylon(),pylon()],wires=grp();const wire=(a,b,sag)=>{const c=new THREE.QuadraticBezierCurve3(V(...a),V((a[0]+b[0])/2,(a[1]+b[1])/2-sag,(a[2]+b[2])/2),V(...b));add(new THREE.TubeGeometry(c,40,.011,6),dark,0,0,0,wires)};
  const star=add((()=>{const s=new THREE.Shape(),n=11;for(let i=0;i<n*2;i++){const a=i/(n*2)*TAU,r=i%2?.52:.98+.22*Math.sin(i*3.1);i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}s.closePath();return new THREE.ShapeGeometry(s)})(),new THREE.MeshBasicMaterial({color:0xd0281c}));
  /* a cow that has done its part */
  const cow=grp();{const pale=M(0x77726a),black=M(0x1d1d1f),tongue=M(0xd0281c),hide=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,envMapIntensity:.3});
    const P=[];for(let i=0;i<=90;i++){const a=i/90*Math.PI,c=-Math.cos(a);P.push(new THREE.Vector2(Math.max(.0001,.36*Math.pow(Math.sin(a),.62)),c*.36+Math.sign(c)*Math.pow(Math.abs(c),1.4)*.36))}const b=new THREE.LatheGeometry(P,150);b.rotateZ(Math.PI/2);b.scale(1,.98,.86);
    const q=b.attributes.position,C=new Float32Array(q.count*3);for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),n=Math.sin(x*9.2+.4+z*3.2)+Math.sin(y*10.3+x*3.7+.9)+Math.sin(z*9.1-x*5.1+2.0),k=n>.62?.012:.86;C[i*3]=k;C[i*3+1]=k*.98;C[i*3+2]=k*.94}b.setAttribute('color',new THREE.BufferAttribute(C,3));add(b,hide,0,0,0,cow);
    for(const[x,z]of[[-.46,.17],[-.38,-.17],[.42,.17],[.52,-.17]]){const l=new THREE.Group();cow.add(l);l.position.set(x,-.24,z);l.rotation.z=(x<0?1:-1)*.10;add(new THREE.CylinderGeometry(.085,.058,.50,16),pale,0,-.25,0,l);add(new THREE.CylinderGeometry(.064,.078,.11,16),black,0,-.54,0,l)}
    const ud=add(new THREE.SphereGeometry(.14,18,12),pale,-.28,-.34,0,cow);ud.scale.set(1.1,.7,1);for(const[x,z]of[[-.34,.05],[-.34,-.05],[-.22,.05],[-.22,-.05]])add(new THREE.CylinderGeometry(.016,.013,.07,8),black,x,-.46,z,cow);
    const h=new THREE.Group();cow.add(h);h.position.set(.92,.12,.02);h.rotation.set(.5,0,-.30);const hd=new THREE.CapsuleGeometry(.165,.22,12,24);hd.rotateZ(Math.PI/2);add(hd,black,.06,0,0,h);const bl=new THREE.CapsuleGeometry(.055,.24,8,14);bl.rotateZ(Math.PI/2);add(bl,M(0xf6f2e8),.10,.125,0,h);const mz=add(new THREE.SphereGeometry(.150,20,14),pale,.26,-.03,0,h);mz.scale.set(.80,.92,1.05);for(const z of[-.055,.055])add(new THREE.SphereGeometry(.024,8,6),black,.375,.02,z,h);
    const tg=new THREE.CapsuleGeometry(.045,.13,6,12);tg.rotateZ(Math.PI/2);const to=add(tg,tongue,.40,-.09,.08,h);to.rotation.set(0,-.5,-.35);
    for(const s of[-1,1]){const e=add(new THREE.SphereGeometry(.11,14,10),black,-.09,.09,s*.22,h);e.scale.set(.45,.40,1.1);const hn=add(new THREE.ConeGeometry(.036,.17,12),pale,-.07,.21,s*.10,h);hn.rotation.x=s*.35;const w=add(new THREE.SphereGeometry(.060,14,10),M(0xffffff),.06,.055,s*.135,h);w.scale.set(1,1,.55);for(const r of[.8,-.8]){const x=add(box(.085,.020,.010),black,.06,.055,s*.172,h);x.rotation.z=r}}
    rod([-.70,.10,0],[-1.02,-.08,.05],.020,pale,cow);add(new THREE.SphereGeometry(.055,10,8),black,-1.05,-.10,.05,cow)}
  const truck=G.traffic[4].car.clone();S.add(truck);const tb=new THREE.Box3().setFromObject(truck).getSize(V()),truckK=3.3/Math.max(tb.x,tb.z);
  const spade=grp();rod([0,.18,0],[0,1.02,0],.016,M(0x8a6b45),spade);rod([-.07,1.02,0],[.07,1.02,0],.016,dark,spade);{const s=new THREE.Shape();s.moveTo(-.10,.22);s.lineTo(.10,.22);s.lineTo(.10,.05);s.quadraticCurveTo(.05,-.06,0,-.08);s.quadraticCurveTo(-.05,-.06,-.10,.05);s.closePath();add(new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}),tin,0,0,-.006,spade)}
  const dirt=add(new THREE.SphereGeometry(1,24,12,0,TAU,0,Math.PI/2),M(0x6a6560)),hole=add(new THREE.CircleGeometry(1,32).rotateX(-Math.PI/2),dark),clods=Array.from({length:6},()=>add(new THREE.IcosahedronGeometry(.045,0),dark,0,-9,0)),flies=Array.from({length:9},()=>add(new THREE.SphereGeometry(.016,6,5),dark,0,-9,0)),lawn=add(new THREE.CylinderGeometry(3.0,3.0,.04,48),M(0x8c877b)),sweat=Array.from({length:4},()=>add(new THREE.SphereGeometry(.022,10,8).scale(.8,1.6,.8),white,0,-9,0));
  const bulb=grp();add(lathe([[0,.26],[.06,.25],[.105,.20],[.115,.145],[.09,.085],[.05,.04],[.045,0]],28),M(0xd0281c,{side:THREE.DoubleSide,roughness:.3}),0,0,0,bulb);add(new THREE.CylinderGeometry(.045,.040,.07,20),dark,0,-.035,0,bulb);add(new THREE.TorusGeometry(.028,.006,6,20),red,0,.13,.0,bulb);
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
  const all=[table,steak,house,car,tank,grain,napkin,bird,pour,...drops,heap,crate,...py,wires,star,cow,truck,spade,dirt,hole,...clods,...flies,lawn,...sweat,bulb],clear=()=>{all.forEach(o=>o.visible=false);steak.parent!==S&&S.add(steak);none(0,1,2,3,4);house.scale.setScalar(1);house.position.set(0,0,0);house.rotation.set(0,0,0)};
  const pop=(t,a=0)=>{const k=clamp((t-a)/.30);return k<=0?.001:1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2)};
  const tall=()=>cam.aspect<1,look=(p,q,f)=>{cam.fov=tall()?Math.min(100,2*Math.atan(Math.tan(f*Math.PI/360)*(1.72))*180/Math.PI):f;cam.position.set(...p);cam.lookAt(...q);cam.updateProjectionMatrix()};
  /* where a hand is */
  const hand=(i,k,o=V())=>{const B=Q.bones,q=(i*16+(k?9:6))*12;return o.set(B[q]*(k?-1:1)*.262+B[q+1]*.72+B[q+3],B[q+4]*(k?-1:1)*.262+B[q+5]*.72+B[q+7],B[q+8]*(k?-1:1)*.262+B[q+9]*.72+B[q+11])};
  const drip=(t,x,y,z)=>sweat.forEach((o,i)=>{const u=(t*1.3+i*.27)%1,s=i%2?1:-1;o.visible=true;o.position.set(x+s*(.17+u*.22),y+.12+u*.20-u*u*.45,z+.05);o.rotation.z=-s*.6});
  const deadcow=(x,y,z,h,s=1)=>{cow.visible=true;cow.position.set(x,y+.35*s,z);cow.scale.setScalar(s);cow.rotation.set(Math.PI,h,0,'YXZ')};
  const buzz=(t,x,y,z,r=.7)=>flies.forEach((o,i)=>{o.visible=true;o.position.set(x+Math.sin(t*(5+i%3)+i*2.1)*r*(.4+.07*i),y+Math.sin(t*(7+i%4)+i)*.16+.10*(i%3),z+Math.cos(t*(4+i%3)+i*1.3)*.25)});
  /* a table laid for one, in front of the nice, big house. there: whether anybody is at it */
  const GONE=1.70;
  function dine(t,there){table.visible=steak.visible=true;table.position.set(0,.18,.15);steak.position.set(0,.946,.31);steak.scale.setScalar(1);steak.rotation.set(0,.5,0);house.visible=true;house.position.set(.05,0,-3.4);house.scale.setScalar(1.25);
    if(there)who(0,0,-.52,0,p=>{const w=smooth(.5,.8,t);p.arm[0]=[lerp(-.75,-2.5,w),lerp(.4,0,w),lerp(.12,.34,w)+w*Math.sin(t*11)*.26,lerp(1.25,.45,w),0];p.arm[1]=[-.80,.35,.14,1.2,0]},{t,smile:3,brow:1.1,jaw:.3});look([0,1.62,2.55],[0,1.26,-.2],32);return{spin:t*.05,C:[.5,.62]}}
  /* every page: how long, and what stands on it. Returns ink settings */
  const PAGE={
   hungry:{len:3.0,go(t){table.visible=true;table.position.set(0,0,0);const d=smooth(.75,1.05,t)*(1-smooth(1.75,2.0,t));place(0,.98,-.56,0,1.62,stand(t,{down:-.55*d,roll:.35*smooth(1.95,2.2,t)}),t);nap(true);look([0,1.40,2.25],[0,1.12,-.1],31);return{spin:t*.05,C:[.5,.60]}}},
   poison:{len:2.4,go(t){table.visible=steak.visible=true;table.position.set(0,0,0);steak.scale.setScalar(1.15);steak.position.set(0,.766,.16);steak.rotation.set(0,.5,0);const k=smooth(.05,.45,t);pour.visible=true;pour.scale.setScalar(1.55);pour.position.set(lerp(.62,.30,k),lerp(1.42,1.16,k),.12);pour.rotation.set(0,0,lerp(.35,2.02,k));
      const m=pour.localToWorld(V(0,.285,0));pour.updateMatrixWorld(true);m.set(0,.285,0).applyMatrix4(pour.matrixWorld);drops.forEach((o,i)=>{const u=((t-.45)*1.7+i/7)%1;o.visible=t>.45+i*.05&&u>0;o.position.set(m.x-.01,lerp(m.y,.80,u*u*.7+u*.3),m.z)});look([0,1.46,1.42],[.04,.95,.12],32);return{spin:t*.05,C:[.5,.55]}}},
   wires:{len:2.4,go(t){py.forEach((o,i)=>{o.visible=true;o.position.set(i?2.35:-2.35,-.9,-1.4);o.rotation.y=i?-.25:.25});if(!wires.children.length)for(const[y,w]of[[3.05,1.15],[3.65,.90],[4.2,.65]])for(const s of[-1,1])wire([-2.35+s*w*.97,y-1.08,-1.4+s*w*.25],[2.35+s*w*.97,y-1.08,-1.4-s*w*.25],.42);wires.visible=true;
      const z=t>1.45,k=Math.min(t,1.45)/1.45;star.visible=z;if(z){star.position.set(.18,1.98,-1.15);star.scale.setScalar(1.18*pop(t,1.45)*(1+.05*Math.sin(t*40)));star.rotation.z=Math.floor(t*12)*.35}
      bird.visible=true;if(z){VU.mixPose(VU.SUNNING,VU.SUNNING,0,pose);pose.lift+=.42+Math.sin(t*70)*.10;pose.jaw=.6;pose.headRoll=.25*Math.sin(t*60)}else VU.flying({bank:.1,turn:0,dive:0,flap:.6,phase:t/.6*TAU,t},pose);bird.scale.setScalar(z?.78:.95);bird.position.set(lerp(-1.9,.18,k),lerp(1.35,1.98,k)-(z?.05:0),z?-.85:-.9);bird.rotation.set(z?0:-.18,z?-.1:1.15,z?Math.sin(t*60)*.08:-.1,'YXZ');bird.apply(pose,t,.01);bird.sun(key.position.clone().normalize(),cam,new THREE.Color(1,1,1));
      look([0,1.15,5.0],[0,tall()?1.95:1.72,-1],33);return{spin:t*.05,C:[.52,.60]}}},
   clean:{len:3.6,go(t){lawn.visible=true;lawn.position.set(0,-.02,-.6);const x=lerp(-5.2,5.4,smooth(.35,3.5,t)),h=clamp((x+.55)/.8);truck.visible=true;truck.scale.setScalar(truckK);truck.position.set(x,0,-.55);truck.rotation.set(0,Math.PI/2+truckFlip,0);
      if(x<-.55)deadcow(.05,0,-.45,.12,.92);else{deadcow(lerp(.05,x-.62,h<1?h:1),(h<1?Math.sin(h*Math.PI)*.9:0)+bed*smooth(.2,1,h),-.45,.12,.92)}
      place(tall()?.95:1.75,.42,.62,-.75+clamp(x*.10,-.3,.45),1.15,(stand(t),pose.headYaw+=lerp(.8,-.5,smooth(-2,4,x)),pose),t);nap(true);look([0,1.15,5.2],[0,.72,-.2],33);return{spin:t*.05,C:[.5,.60]}}},
   hard:{len:3.0,go(t){const k=smooth(1.30,1.5,t);who(0,0,0,0,p=>{if(k<1)wave(t)(p);if(k>0){for(let a=0;a<2;a++)for(let j=0;j<5;j++)p.arm[a][j]=lerp(p.arm[a][j],[.02,0,.07,.12,0][j],k);p.head[0]=lerp(p.head[0],-.12,k)}},{t,smile:lerp(3,-.6,k),brow:lerp(1.2,2.2,k),jaw:lerp(.3,.05,k),ey:-.2*k});look([0,1.62,3.9],[0,tall()?1.42:1.50,0],29);return{spin:t*.05,C:[.5,.50],drop:t>1.42?clamp((t-1.42)/.14):null}}},
   dump:{len:2.4,go(t){const st=Math.sin(t*9)*.03;who(0,tall()?-.32:-.62,.25,.30,p=>{walk(t*5.2,0,p);for(let a=0;a<2;a++)p.arm[a]=[-.50,.30,.10,.86,0];p.chest[0]=-.10;p.head=[-.02,.15,0]},{t,smile:.1,brow:2,jaw:.25});const a=hand(0,0),b=hand(0,1);crate.visible=true;crate.position.copy(a).add(b).multiplyScalar(.5);crate.position.y-=.10;crate.position.z+=.05;crate.rotation.set(0,.30,st);heap.visible=true;heap.position.set(tall()?.55:.92,0,-.15);heap.scale.setScalar(1.55);drip(t,tall()?-.32:-.62,1.62,.25);look([.1,1.45,4.1],[.05,tall()?1.05:.95,0],31);return{spin:t*.05,C:[.5,.6]}}},
   bury:{len:2.4,go(t){py[0].visible=true;py[0].position.set(tall()?.45:.95,0,-1.5);py[0].rotation.y=.35;const c=(t*1.25)%1,d=smooth(0,.35,c)*(1-smooth(.45,.8,c));who(0,tall()?-.42:-.55,.10,.62,p=>{p.hip[0]=.18+.22*d;p.spine[0]=.16+.14*d;p.arm[0]=[-.72+.18*d,.28,-.02,.62,0];p.arm[1]=[-.38+.26*d,.10,-.02,.50,0];p.leg[0][0]=.34;p.leg[0][2]=.35;p.leg[1][0]=-.10;p.leg[1][2]=.20;p.head=[.25,0,0]},{t,smile:-.3,brow:2.2,jaw:.3});
      const b=hand(0,0),gx=(tall()?-.42:-.55)+.42,gp=V(gx,.04+.42*smooth(.40,.7,c)*(1-smooth(.85,1,c))-.10*d,.98);spade.visible=true;spade.position.copy(gp);spade.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(gp).normalize());spade.rotateY(.9);
      dirt.visible=true;dirt.position.set(tall()?.55:.72,0,.75);dirt.scale.set(.46,.30+.05*t,.38);clods.forEach((o,i)=>{const q=clamp((c-.5-i*.02)/.4);o.visible=q>0&&q<1;o.position.set(lerp(.05,tall()?.55:.7,q),.25+Math.sin(q*Math.PI)*.75+i*.03,.55+.04*i)});drip(t,(tall()?-.42:-.55)+.16,1.45,.28);look([.1,1.35,5.0],[.10,tall()?1.45:1.12,0],tall()?30:31);return{spin:t*.05,C:[.55,.6]}}},
   lawn:{len:3.0,go(t){house.visible=true;house.position.set(0,0,-1.9);house.scale.setScalar(1.12);lawn.visible=true;lawn.position.set(0,-.02,-.8);deadcow(-.05,0,.62,.10,1.12);buzz(t,.10,1.05,.6);who(0,tall()?-.72:-1.55,-.10,.55,p=>{p.arm[0]=[-1.75,.55,.12,2.05,0];p.head=[.10,.15,.10]},{t,smile:-.8,brow:-1,jaw:0});who(2,tall()?.78:1.62,-.10,-.55,shrug(t,.8),{t:t+1,smile:-.5,brow:2,jaw:.1});
      place(-.35,2.92,-1.9,.15,.95,(stand(t),pose),t);nap(true);look([0,1.55,5.6],[0,tall()?1.35:1.32,-.3],tall()?30:34);return{spin:t*.05,C:[.5,.6]}}},
   why:{len:2.4,go(t){house.visible=true;house.position.set(-1.25,0,-2.1);house.rotation.y=.22;car.visible=true;car.scale.setScalar(carK*.98);car.position.set(1.75,0,-1.5);car.rotation.set(0,Math.PI-.75,0);const k=smooth(.55,.85,t)*(1-smooth(1.9,2.2,t));
      who(2,-.62,.10,.16,shrug(t,k),{t:t+1,s:1,jaw:.2+k*.3});who(0,0,.26,0,shrug(t+.13,k),{t,jaw:.2+.35*k});who(3,.64,.08,-.16,shrug(t+.3,k),{t:t+3,s:1,jaw:.15});look([0,1.42,4.3],[0,1.18,0],29);return{spin:t*.05,C:[.5,.62]}}},
   easy:{len:2.4,go(t){who(1,0,0,0,p=>{const k=smooth(.25,.55,t);p.arm[0]=[lerp(0,-.55,k),lerp(0,.55,k),lerp(.06,.95,k),lerp(.12,.75,k),-.3*k];p.arm[1]=[lerp(0,-.55,k),lerp(0,.55,k),lerp(.06,.95,k),lerp(.12,.75,k),-.3*k];p.y+=Math.abs(Math.sin(t*6))*.012},{t,smile:3,brow:1.3,jaw:.25});bulb.visible=t>.55;bulb.position.set(0,1.93,.05);bulb.scale.setScalar(1.45*pop(t,.55)*(1+.03*Math.sin(t*14)));look([0,1.60,3.9],[0,tall()?1.45:1.55,0],30);return{spin:t*.35,C:[.5,.72]}}},
   grain:{len:2.4,go(t){const g=smooth(.55,.95,t),b=smooth(.70,1.35,t);
      who(0,-.30,0,.30,p=>{p.arm[0]=[-.95,.25,.30,.55,-.1];p.head=[.10,.35,0]},{t,smile:2.6,brow:1.2});who(1,.56,-.05,-.75,p=>{p.arm[1]=[-1.15,.10,.12,.45,0];p.arm[0]=[-.5,.3,.10,1.2,0];p.head=[.12,.1,0]},{t:t+2,smile:2.2});
      grain.visible=t>.5;const a=[.05,1.30,.34],z=[tall()?0:.10,tall()?1.93:1.72,.62];grain.position.set(lerp(a[0],z[0],b),lerp(a[1],z[1],b)+Math.sin(b*Math.PI)*.12,lerp(a[2],z[2],b));grain.scale.setScalar(lerp(.12,1.05,b)*(1+.04*Math.sin(t*9)));grain.rotation.set(0,.3,.42+Math.sin(t*3)*.08);look([.08,1.62,2.95],[.08,tall()?1.48:1.50,0],27);return{spin:t*.05,C:[.52,tall()?.80:.70],label:t>1.25?['1 grain','20 mg']:null}}},
   grow:{len:3.6,go(t){tank.visible=true;const k=smooth(.05,1.75,t);tank.position.set(tall()?.42:.62,0,0);liquid.scale.y=.04+1.52*k;liquid.position.y=.20+liquid.scale.y/2;bub.forEach((o,i)=>{const[a,r,f]=bs[i],y=((t*.8+f)%1);o.position.set(Math.cos(a)*r,.24+y*liquid.scale.y*.95,Math.sin(a)*r);o.visible=false});
      who(0,tall()?-.52:-.55,.25,.75,wave(t),{t,smile:2.8,brow:1.2,jaw:.3});look([.15,1.32,4.5],[.05,1.10,0],30);return{spin:t*.05,C:[.56,.5],count:Math.round(1+213*Math.pow(k,2.2))}}},
   eat:{len:1.2,go(t){table.visible=steak.visible=true;table.position.set(0,0,0);steak.position.set(0,.766,.16);steak.scale.setScalar(.95);const c=t*2.1;VU.mixPose(VU.STAND,VU.GRAB||VU.FEED,.0,pose);const d=.5-.5*Math.cos(c*TAU*.75);stand(t,{});for(let i=0;i<4;i++)pose.neck[i]-=d*[.55,.85,1.05,1.0][i];pose.headPitch-=d*.55;pose.jaw=.35*Math.max(0,Math.sin(c*9));place(0,1.02,-.46,0,1.62,pose,t);nap(true);steak.rotation.set(Math.sin(c*8)*.05*d,.5,Math.sin(c*11)*.06*d);look([.25,1.50,2.2],[0,1.08,-.05],31);return{spin:t*.05,C:[.5,.6]}}},
   fly:{len:1.2,go(t){const k=t/1.2;VU.flying({bank:.18,turn:0,dive:0,flap:.75,phase:t/.6*TAU+1,t},pose);bird.visible=true;bird.scale.setScalar(1.15);bird.position.set(lerp(-.5,.35,k),lerp(-.25,.45,k),0);bird.rotation.set(-.42,.5,-.18,'YXZ');bird.apply(pose,t,.01);bird.sun(key.position.clone().normalize(),cam,new THREE.Color(1,1,1));look([0,-.75,4.1],[0,.10,0],38);return{spin:t*.25,C:[.5,.5]}}},
   home:{len:2.4,go(t){return dine(t,1)}},
   win:{len:2.4,go(t){const J=o=>both(t*1.0+o,smooth(.05+o*.2,.35+o*.2,t));who(1,-.72,-.22,.12,J(.3),{t,jaw:.5,smile:3});who(0,-.02,-.42,0,J(0),{t:t+1,jaw:.5,smile:3});who(2,.70,-.22,-.12,J(.6),{t:t+2,jaw:.5,smile:3});who(3,1.34,-.46,-.22,J(.2),{t:t+3,jaw:.5,smile:3});who(4,-1.36,-.46,.22,J(.45),{t:t+4,jaw:.5,smile:3});
      VU.resting(t,1,pose);const o=smooth(.1,.55,t);VU.mixPose(pose,VU.SUNNING,o*.92,pose);pose.lift+=Math.sin(t*9)*.10*o;pose.headYaw=Math.sin(t*2)*.2;place(0,.42,.55,0,1.12,pose,t);nap(true);look([0,1.30,tall()?6.6:4.9],[0,1.16,0],tall()?28:30);return{spin:t*.45,C:[.5,.56],mix:0}}},
   /* the band has gone home */
   best:{len:2.4,go(t){const o=dine(t+2.4,1);o.burst=1-smooth(0,1.6,t);o.spin=.12;return o}},
   gone:{len:3.0,go(t){const o=dine(t+4.8,t<GONE?1:0);o.burst=0;return o}},
   notall:{len:2.4,go(t){const k=smooth(0,2.4,t),b=Math.exp(-((t*1.0%.9)*9))+.6*Math.exp(-(((t-.24+.9)%.9)*9));VU.resting(3.1,2,pose);pose.headYaw=0;pose.neckYaw=0;pose.headRoll=0;pose.headPitch=.02;place(0,.60,0,0,1.62,pose,3.1);nap(false);grain.visible=t>.45;const c=bird.bone(VU.B.body,V(),0);grain.position.set(0,c.y+.02,.60);grain.scale.setScalar((.62+.20*b)*smooth(.45,.8,t));grain.rotation.set(0,0,.42);look([0,lerp(1.05,1.05,k),lerp(3.1,2.1,k)],[0,lerp(.86,.92,k),0],30);cam.updateMatrixWorld();const v=grain.position.clone().project(cam);return{spin:.2,burst:0,C:[.5,.5],ring:t>.6?{x:v.x*.5+.5,y:.5-v.y*.5,u:((t-.45)%.9)/.9}:null}}}
  };
  /* numbers and labels are printed on the page itself */
  const top=document.createElement('canvas'),g=top.getContext('2d',{alpha:false});
  function letter(o,w,h){const u=Math.min(w,h)/1080,T2=tall(),red_='#d52a1d';g.textAlign='center';g.textBaseline='middle';
    const big=(s,x,y,z,c=red_,r=0)=>{g.save();g.translate(x,y);g.rotate(r);g.font=`500 ${z*u}px "IBM Plex Mono"`;g.lineJoin='round';g.lineWidth=z*u*.17;g.strokeStyle='#f1e9d7';g.strokeText(s,0,0);g.fillStyle=c;g.fillText(s,0,0);g.restore()};
    if(o.label){big(o.label[0],w*(T2?.5:.80),h*(T2?.135:.24),T2?120:96,red_,-.05);big(o.label[1],w*(T2?.5:.80),h*(T2?.135:.24)+92*u,58,'#191614',-.05)}
    if(o.count!==undefined){big(String(o.count),w*(T2?.385:.20),h*(T2?.165:.36),T2?250:290,red_,-.05);big(o.count>1?'dinners':'dinner',w*(T2?.385:.20),h*(T2?.165:.36)+(T2?160:185)*u,T2?84:78,'#191614',-.05)}
    if(o.ring){for(const d of[0,.18]){const u2=clamp(o.ring.u*1.3-d);if(u2>0&&u2<1){g.strokeStyle=`rgba(213,42,29,${Math.min(1,(1-u2)*1.5)})`;g.lineWidth=(1-u2)*13*u+2*u;g.beginPath();g.arc(o.ring.x*w,o.ring.y*h,(70+330*u2)*u,0,TAU);g.stroke()}}}
    if(o.drop!=null){const k=1+1.4*Math.pow(1-o.drop,2);T2?(big('The hard',w*.5,h*.165,118*k,red_,-.05),big('way.',w*.5,h*(.165+.067*k),118*k,red_,-.05)):big('The hard way.',w*.5,h*.155,150*k,red_,-.05)}
    if(o.word)big(o.word,w*.5,h*.42,300*o.pop,red_,-.06)}
  return{PAGE,S,cam,Q,bird,ink,
    /** Draws moment t of a page. */
    page(n,t,T){const r=G.renderer,sz=r.domElement,w=sz.width,h=sz.height;clear();cam.aspect=w/h;const o=PAGE[n].go(t);Q.flush();S.updateMatrixWorld(true);cam.updateMatrixWorld();r.shadowMap.needsUpdate=true;
      G.post.render(S,cam,w,h,{ao:.5,aoR:.12,bloom:0,expo:1.0,sat:1.05,con:.10,vig:0,rays:0,gain:0xffffff,lift:0,fade:1},'print',[0,0,w,h]);
      if(window.RAW)return sz;const c=ink(sz,{T,key:1,...o});if(top.width!==w||top.height!==h){top.width=w;top.height=h}g.drawImage(c,0,0);letter(o,w,h);return top},
    /** (kept from the first version) a still, turned into print */
    freeze(src,t,T){const w=src.width,h=src.height,k=1+.05*smooth(0,1.2,t);if(top.width!==w||top.height!==h){top.width=w;top.height=h}const c=ink(src,{T,key:0,burst:0});g.drawImage(c,-(k-1)*w/2,-(k-1)*h/2,w*k,h*k);const q=clamp((t-.08)/.22);letter({word:'How?',pop:q<=0?.001:1+2.2*Math.pow(q-1,3)+1.2*Math.pow(q-1,2)},w,h);return top}}}
