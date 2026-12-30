import {features} from './geometry.mjs'
self.onmessage=({data:job})=>{
 const {key,src}=job,start=performance.now(),stages={}
 let previous=start
 const step=label=>{
  const t=performance.now();stages[label]=+(t-previous).toFixed(2);previous=t
  self.postMessage({label})
 }
 try{
  const s=features(key==='04A',src.pos,src.indices,step)
  const attrs=new Float32Array(s.dup.length*13)
  for(let i=0;i<s.dup.length;i++){
   const pos=s.dup[i]*13
   for(let a=0;a<13;a++)attrs[i*13+a]=s.arr[pos+a]
  }
  const info={stages,workerMs:+(performance.now()-start).toFixed(2),grooves:s.grooves,welded:s.welded,cpuMapBytes:0,featureBytes:attrs.byteLength,perVertexFloats:13}
  self.postMessage({attrs,info},[attrs.buffer])
 }catch(e){self.postMessage({issue:e.stack||String(e)})}
}
