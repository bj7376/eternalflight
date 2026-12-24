/* The people of the site scenes. Bodies come from the MakeHuman base mesh (CC0); clothes, hair and shoes were cut to fit them
   and baked into small files, one per person. They share the sixteen bones and all the poses of the townspeople in people.js. */
import * as THREE from 'three';
import {Crowd} from './people.js';
import {bytes} from './vulture.js';
import {FULL,stage,quality} from './gfx.js';
import {NOISE} from './matter.js';
const files=new Map(),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
/** Unpacks person_<name>.bin */
const person=n=>files.get(n)||files.set(n,bytes(new URL(`person_${n}${quality.touch?quality.pocket?'_s':'':quality.tier?'':'_s'}.bin`,import.meta.url)).then(b=>{const hl=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))),v=h.v;let o=4+hl;
  const take=(T,c)=>{const a=new T(b,o,v*c);o+=Math.ceil(a.byteLength/4)*4;return a},P=take(Int16Array,3),N=take(Int8Array,2),B=take(Uint8Array,4),W=take(Uint8Array,4),M=take(Uint8Array,4),I=new Uint16Array(b,o,h.i);
  const pos=new Float32Array(v*3),nor=new Float32Array(v*3),bn=new Uint8Array(v*4),wt=new Uint8Array(v*4),mt=new Uint8Array(v*4);
  for(let i=0;i<v;i++){for(let c=0;c<3;c++)pos[i*3+c]=P[c*v+i]*h.s;for(let c=0;c<4;c++){bn[i*4+c]=B[c*v+i];wt[i*4+c]=W[c*v+i];mt[i*4+c]=M[c*v+i]}let x=N[i]/127,y=N[v+i]/127,z=1-Math.abs(x)-Math.abs(y);if(z<0){const q=x;x=(1-Math.abs(y))*(q>=0?1:-1);y=(1-Math.abs(q))*(y>=0?1:-1)}const l=Math.hypot(x,y,z)||1;nor[i*3]=x/l;nor[i*3+1]=y/l;nor[i*3+2]=z/l}
  return{eye:h.eye,v,pos,nor,bn,wt,mt,ix:I}})).get(n);
const HEAD=`attribute vec4 aB,aW,aM;attribute float aId;uniform highp sampler2D uBones;uniform sampler2D uLook;varying vec3 vCol,vRest,vHair;varying vec4 vM;varying float vRough,vStyle;varying vec3 vEye;uniform vec3 uEye[8];uniform vec4 uGrip[8];
mat4 hB(float b,int r){int x=int(b+.5)*3;vec4 a=texelFetch(uBones,ivec2(x,r),0),c=texelFetch(uBones,ivec2(x+1,r),0),d=texelFetch(uBones,ivec2(x+2,r),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}`;
const MOVE=`int hr=int(aId+.5);vec3 efp=position,efn=normal;
 /* fingers: everything below the knuckles bends toward the palm, each finger a little differently */
 if(aB.x>5.5&&(aB.x<6.5||(aB.x>8.5&&aB.x<9.5))){float sd=aB.x<7.?1.:-1.;vec2 gp=sd>0.?uGrip[hr].xy:uGrip[hr].zw;float th=smoothstep(.066,.084,position.z)*smoothstep(.73,.75,position.y),d=max(0.,.785-position.y),fi=clamp((position.z+.030)/.095,0.,1.),cu=(gp.x+gp.y*sin(fi*4.2+.4))*(1.-th)+gp.x*.28*th,kp=cu/.10;
  if(abs(kp)>.02){float q=-sd*(position.x-sd*.232),a=kp*d,ca=cos(a),sa=sin(a);efp.y=mix(position.y,.785-(sa/kp-q*sa),step(.0001,d));efp.x=mix(position.x,sd*.232-sd*((1.-ca)/kp+q*ca),step(.0001,d));vec2 nn=vec2(-sd*normal.x,-normal.y);nn=vec2(nn.x*ca+nn.y*sa,-nn.x*sa+nn.y*ca);efn=vec3(-sd*nn.x,-nn.y,normal.z);}}
 mat4 hM=hB(aB.x,hr)*aW.x+hB(aB.y,hr)*aW.y+hB(aB.z,hr)*aW.z+hB(aB.w,hr)*aW.w;`;
/* what each surface is made of: 0 skin, 1 top, 2 trousers, 3 shoes, 4 hair, 5 hat or gloves, 6 soles, 7 iris, 8 eye */
const SURF=`int sl=int(vM.x*255.+.5);float hgt=0.;{vec3 p=vRest;float fw=length(fwidth(p));
  if(sl==0){diffuseColor.rgb*=mix(vec3(.95,.90,.88),vec3(1.04,1.03,1.02),fb(p*26.));diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.60,.54),vM.z);if(p.z>vEye.z-.03&&abs(p.y-vEye.y-.02)<.016){float x=abs(p.x),b=vEye.y+.0190+.0042*smoothstep(.012,.034,x)-.0085*smoothstep(.036,.052,x),w=mix(.0042,.0016,smoothstep(.022,.052,x)),d=(p.y-b)/w;float st=n3(vec3((x+(p.y-b)*.9)*1500.,p.y*260.,1.));float a=exp(-d*d*1.1)*smoothstep(.0095,.0150,x)*smoothstep(.0545,.046,x);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vHair,diffuseColor.rgb*.35,.25),clamp(a*(.55+.85*st),0.,1.)*.86);}
    {float l=length((p-vEye*vec3(sign(p.x),1.,1.)).xy*vec2(1.,1.9));diffuseColor.rgb*=1.-.22*smoothstep(.020,.009,l)*step(vEye.z-.03,p.z);}hgt=(n3(p*620.)*.00010+n3(p*1500.)*.00005)*(1.-smoothstep(.0004,.0012,fw));}
  else if(sl==1){float k=1.-smoothstep(.0006,.0018,fw);float wv=sin(p.x*2600.)*sin(p.y*2600.+p.z*1400.);diffuseColor.rgb*=.93+.12*fb(p*17.)+wv*.04*k;hgt=wv*.00006*k;
    if(vStyle>.5&&vStyle<1.5&&p.z>0.&&abs(p.x)<.05){float z=abs(p.x);diffuseColor.rgb*=1.-.75*smoothstep(.0052,.0036,z)*(.7+.3*step(0.,sin(p.y*1500.)));hgt-=.0012*smoothstep(.014,.012,z)*smoothstep(.006,.009,z);}
    if(vStyle>.5&&vStyle<1.5){float r=smoothstep(.0135,.0125,abs(p.y-1.225));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.63,.60),r*.85);}
    if(vStyle>1.5&&p.z>0.){vec2 q=abs(p.xy-vec2(.075,1.215))-vec2(.040,.045);float d=max(q.x,q.y);diffuseColor.rgb*=1.-.35*smoothstep(.0022,.0008,abs(d));hgt+=.0007*step(d,0.);}}
  else if(sl==2){float k=1.-smoothstep(.0006,.0018,fw);float tw=sin((p.x+p.y*1.6+p.z)*2400.);float fade=smoothstep(.35,.75,fb(p*vec3(9.,3.,9.)+2.))*smoothstep(.02,.09,p.z);diffuseColor.rgb*=.86+.20*fb(p*21.)+tw*.05*k+fade*.28;hgt=tw*.00005*k;}
  else if(sl==4){vec3 q=vec3(atan(p.x,p.z+.02)*9.,p.y*7.,length(p.xz)*60.);float a=n3(q*vec3(9.,1.,.6)),b=n3(q*vec3(30.,1.6,1.));diffuseColor.rgb*=.50+.62*a+.42*b;hgt=(a*.0011+b*.0006)*(1.-smoothstep(.0012,.004,fw));}
  else if(sl==5||sl==3)diffuseColor.rgb*=.92+.14*fb(p*30.);}
  if(sl==8)diffuseColor.rgb=vec3(.52,.49,.46);if(sl==7)diffuseColor.rgb=vec3(.030,.018,.012);`;
const LIGHT=`{vec3 vd=normalize(vViewPosition);float ndv=clamp(dot(normal,vd),0.,1.);float ao=vM.y;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=mix(ao,1.,.25);reflectedLight.directDiffuse*=mix(ao,1.,.55);
  #if NUM_DIR_LIGHTS>0
  for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 L=directionalLights[i].direction;float nl=dot(normal,L);if(sl==0){float w=max(0.,(nl+.45)/1.45)-max(0.,nl);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[i].color*w*vec3(.50,.15,.08)*ao;}
    if(sl==4){vec3 t=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz-normal*.25);vec3 h=normalize(L+vd);float s=sqrt(max(0.,1.-pow(dot(t,h),2.)));reflectedLight.directSpecular+=directionalLights[i].color*(pow(s,70.)*.09+pow(s,16.)*.045)*(diffuseColor.rgb*1.6+.03)*smoothstep(-.1,.3,nl)*ao;}}
  #endif
  if(sl==1||sl==2)reflectedLight.indirectDiffuse+=diffuseColor.rgb*pow(1.-ndv,3.)*.40*(irradiance+vec3(.02))*ao;
  if(sl==0)reflectedLight.indirectDiffuse+=vec3(.34,.11,.07)*diffuseColor.rgb*pow(1.-ndv,2.)*(irradiance+.1)*ao;}`;
/** Same calls as Crowd (set, joints, hide, flush, bones), better bodies. who: [{as:'nurse', skin, topC, legC, ...}] */
export class Cast extends Crowd{
  constructor(who,o={}){super(who,{env:o.env,bare:true});const n=who.length,U={uBones:{value:this.bt},uLook:{value:this.lt},uEye:{value:Array.from({length:8},()=>V(0,9,0))},uGrip:{value:Array.from({length:8},()=>new THREE.Vector4())}};this.grip=U.uGrip.value;
    /* the spare channel of the colour table holds how glossy each surface is, and which cut the top has */
    who.forEach((d,i)=>{const r=[.50,.92,.93,d.shoeR??.55,.42,d.extraR??.9,.7,.08];r.forEach((x,j)=>this.look[(i*8+j)*4+3]=x*255);this.look[(i*8+7)*4+3]=(d.style||0)*40});this.lt.needsUpdate=true;
    const patch=(m,col)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);const full=!m.userData.lite||FULL.on;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <begin_vertex>',(col?'':MOVE)+'vec3 transformed=(hM*vec4(efp,1.)).xyz;');
        if(!col)return;s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',MOVE+`vec3 objectNormal=normalize(mat3(hM)*efn);vRest=position;vM=aM;int sv=int(aM.x*255.+.5);vec4 lk=texelFetch(uLook,ivec2(min(sv,7),hr),0);vCol=lk.rgb*lk.rgb;vRough=sv>6?.08:lk.a;vHair=texelFetch(uLook,ivec2(4,hr),0).rgb;vHair*=vHair;vEye=uEye[hr];vStyle=texelFetch(uLook,ivec2(7,hr),0).a*255./40.;`);
        s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol,vRest,vHair;varying vec4 vM;varying float vRough,vStyle;varying vec3 vEye;\n'+NOISE).replace('#include <color_fragment>','diffuseColor.rgb*=vCol;')
          .replace('#include <roughnessmap_fragment>','float roughnessFactor=vRough;\n'+(full?SURF:'int sl=int(vM.x*255.+.5);float hgt=0.;if(sl==8)diffuseColor.rgb=vec3(.52,.49,.46);if(sl==7)diffuseColor.rgb=vec3(.03,.018,.012);if(sl==0)diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.60,.54),vM.z);if(sl==4)diffuseColor.rgb*=.85;'))
          .replace('#include <normal_fragment_maps>',full?'{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hgt)*r1+dFdy(hgt)*r2));}':'')
          .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+LIGHT)};m.customProgramCacheKey=()=>'cast'+(col?1:0)+(col?stage(m):'');return m};
    this.mat=new THREE.MeshStandardMaterial({roughness:.8,envMapIntensity:o.env??1,side:THREE.DoubleSide});this.mat.userData.lite=true;patch(this.mat,true);
    this.mesh=new THREE.Mesh(new THREE.BufferGeometry(),this.mat);this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),false);
    this.ready=Promise.all(who.map(d=>person(d.as))).then(L=>{const v=L.reduce((a,b)=>a+b.v,0),k=L.reduce((a,b)=>a+b.ix.length,0),pos=new Float32Array(v*3),nor=new Float32Array(v*3),bn=new Uint8Array(v*4),wt=new Uint8Array(v*4),mt=new Uint8Array(v*4),id=new Uint8Array(v),ix=new Uint32Array(k);let a=0,b=0;L.forEach((p,i)=>{U.uEye.value[i].set(...p.eye);pos.set(p.pos,a*3);nor.set(p.nor,a*3);bn.set(p.bn,a*4);wt.set(p.wt,a*4);mt.set(p.mt,a*4);id.fill(i,a,a+p.v);for(let q=0;q<p.ix.length;q++)ix[b+q]=p.ix[q]+a;a+=p.v;b+=p.ix.length});
      const g=this.mesh.geometry,A=(m,x,c,z)=>g.setAttribute(m,new THREE.BufferAttribute(x,c,z));A('position',pos,3);A('normal',nor,3);A('aB',bn,4);A('aW',wt,4,true);A('aM',mt,4,true);A('aId',id,1);g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=new THREE.Sphere(V(),1e6);this.mesh.visible=true;o.then&&o.then(this)}).catch(e=>console.error(e))}}
