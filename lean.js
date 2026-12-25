/* Cheaper light and shadow for old computers and small phones. three.js builds every surface from shared pieces of shader;
   here four of those pieces are swapped for simpler ones before anything is built, so each material gets lighter without being rewritten:
   shadows read 4 points instead of 17, reflections read one level of blur instead of two, and highlights use a shorter formula. */
import * as THREE from 'three';
const C=THREE.ShaderChunk,was={};let level=0;
const swap=(k,from,to,text)=>{const s=was[k]||(was[k]=C[k]),i=s.indexOf(from),j=to?s.indexOf(to,i):s.length;if(i<0||j<0){console.warn('lean: nothing to swap in',k);return}C[k]=s.slice(0,i)+text+s.slice(j)};
export function slim(n){if(n===level)return;level=n;for(const k in was)C[k]=was[k];if(!n)return;
  swap('shadowmap_pars_fragment','float getShadow(','vec2 cubeToUV(',`float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowBias,float shadowRadius,vec4 shadowCoord){
    vec3 q=shadowCoord.xyz/shadowCoord.w;q.z+=shadowBias;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
    vec2 e=1./shadowMapSize,f=fract(q.xy*shadowMapSize-.5),u=q.xy-f*e;
    return mix(mix(texture2DCompare(shadowMap,u,q.z),texture2DCompare(shadowMap,u+vec2(e.x,0.),q.z),f.x),mix(texture2DCompare(shadowMap,u+vec2(0.,e.y),q.z),texture2DCompare(shadowMap,u+e,q.z),f.x),f.y);}
  `);
  swap('cube_uv_reflection_fragment','vec4 textureCubeUV(','#endif',`vec4 textureCubeUV(sampler2D envMap,vec3 sampleDir,float roughness){return vec4(bilinearCubeUV(envMap,sampleDir,floor(clamp(roughnessToMip(roughness),cubeUV_m0,CUBEUV_MAX_MIP)+.5)),1.);}
`);
  const P='lights_physical_pars_fragment',s0=C[P];was[P]=was[P]||s0;let s=s0;const put=(from,to,t)=>{const i=s.indexOf(from),j=s.indexOf(to,i);if(i<0||j<0){console.warn('lean: nothing to swap in',from);return}s=s.slice(0,i)+t+s.slice(j)};
  put('void RE_Direct_Physical(','void RE_IndirectDiffuse_Physical(',`void RE_Direct_Physical(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
    float nl=saturate(dot(geometryNormal,directLight.direction));if(nl<=0.)return;vec3 h=normalize(directLight.direction+geometryViewDir),e=nl*directLight.color*RECIPROCAL_PI;float a=material.roughness*material.roughness,a2=a*a,nh=saturate(dot(geometryNormal,h)),lh=saturate(dot(directLight.direction,h)),d=nh*nh*(a2-1.)+1.00001;
    reflectedLight.directSpecular+=e*material.specularColor*min(a2/(d*d*max(.1,lh*lh)*(a*4.+2.)),40.);reflectedLight.directDiffuse+=e*material.diffuseColor;}
  `);
  put('void RE_IndirectSpecular_Physical(','#define RE_Direct',`void RE_IndirectSpecular_Physical(const in vec3 radiance,const in vec3 irradiance,const in vec3 clearcoatRadiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
    vec2 f=DFGApprox(geometryNormal,geometryViewDir,material.roughness);vec3 s=material.specularColor*f.x+material.specularF90*f.y;reflectedLight.indirectSpecular+=radiance*s;reflectedLight.indirectDiffuse+=material.diffuseColor*(1.-max(s.r,max(s.g,s.b)))*irradiance*RECIPROCAL_PI;}
  `);C[P]=s}
/** Second coats of lacquer cost as much as the whole surface under them. */
export const bare=m=>{if(level&&m&&m.isMeshPhysicalMaterial&&(m.clearcoat||m.sheen||m.transmission)){m.clearcoat=m.sheen=m.transmission=0;m.needsUpdate=true}};
