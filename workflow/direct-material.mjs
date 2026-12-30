import * as T from 'three'
import functions from './grain.glsl'
import tortoise from './tortoise.glsl'
import golem from './golem.glsl'
import {ranges} from './shapes.mjs'
const attributes=[
 ['restP',3,0],['restN',3,3],['cavityShape',3,6],['partData',4,9]
]
const vertexHeader=`
attribute vec3 restP;
attribute vec3 restN;
attribute vec3 cavityShape;
attribute vec4 partData;
varying vec3 mwP;
varying vec3 mwN;
varying vec3 mwC;
varying vec4 mwMask;
`
const vertexStart=`
 mwP=restP;mwN=restN;mwC=cavityShape;mwMask=partData;
`
const samples=`
 float mwArea=max(length(dFdx(mwP)),length(dFdy(mwP)));
 MWResult mw=mwEvaluate(mwBiome,max(mwArea,.00054));
 // Reduce slope aliasing on the small overlapping scales below the eye.
 // The retained diffuse channel still defines the original cell margins.
 #ifdef MW_CHELONIAN
  mw.height*=mix(1.0,.29,mwMask.y);
 #endif
 diffuseColor.rgb*=mwDecode(mw.tint/255.0);
`
// Same undeformed coordinates across regions. One interleaved vertex buffer
// per species. No material image, UV derivative, or per-animation upload.
export function stream(array){
 const b=new T.InterleavedBuffer(array,13)
 return Object.fromEntries(attributes.map(([name,sz,off])=>[name,new T.InterleavedBufferAttribute(b,sz,off,false)]))
}
export function bindStream(mesh,fields){
 for(const [tag,a] of Object.entries(fields)){
  if(a.count!==mesh.geometry.attributes.position.count)throw Error('Vertex count differs')
  mesh.geometry.setAttribute(tag,a)
 }
}
export function makeDirect(key,part){
 const turtle=key==='04A',biome=Object.keys(ranges[key]).indexOf(part)
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1})
 mat.name='Direct '+key+' / '+part
 mat.customProgramCacheKey=()=>('MW-DIRECT-03-'+key)
 mat.onBeforeCompile=shader=>{
  shader.uniforms.mwBiome={value:biome}
  shader.uniforms.mwBump={value:turtle?.00071:.00109}
  shader.vertexShader=vertexHeader+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertexStart)
  shader.fragmentShader=(turtle?'#define MW_CHELONIAN\n':'')+functions+'\n'+(turtle?tortoise:golem)+'\n'+shader.fragmentShader
   .replace('#include <map_fragment>',samples)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mw.glossInverse,24.0/255.0,1.0);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(mw.metallic,0.0,1.0);')
   .replace('#include <normal_fragment_maps>','normal=mwNormal(normal,-vViewPosition,mw.height);')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(.048,.61,.495)*mwDecode(vec3(mw.glow));')
   .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=1.0-.83*.82*mwC.x;')
  mat.userData.compiled=true
  mat.userData.biome=biome
 }
 return mat
}
