// Standalone, deterministic local derivation. Never mutates either source buffer.
export const ranges={
 '04A':{
  base:{label:'標準',body:'褐色の甲板と飴色の成長線',crop:'甲羅の縁・前脚'},
  river:{label:'川辺',body:'流れを受けにくい低い背甲。水に浸かる下半身に濡れと苔。',dome:-.179,flare:.024,pad:.069,crest:-.018},
  snow:{label:'雪原',body:'丸く厚い背甲。上向きの面に残雪、足先に霜。',dome:.124,flare:-.025,pad:.101,crest:.044},
  coast:{label:'海岸',body:'広い甲縁と砂に沈みにくい足。赤褐色の角質の縁に塩と摩耗。',dome:-.070,flare:.119,pad:.160,crest:.014}
 },
 '02':{
  base:{label:'標準',body:'赤土の層と濡れた指先。蓄積器の出力は全型で同じ。'},
  forest:{label:'菌の森',body:'湿った腐植土。肩や背中の窪みに苔が残る。蓄積器の等級は共通。'},
  lake:{label:'凍結湖',body:'青灰色の泥に白い鉱脈と霜。蓄積器の等級は共通。'}
 }
}
function smooth(lo,hi,x){const a=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return a*a*(3.-2.*a)}
function pose(x,y,z,g,out){
 const a=Math.abs(x),gate=smooth(.307,.177,z)
 const shield=smooth(-.143,-.024,y)*gate
 const hump=smooth(.07,.186,y)
 const rim=shield*smooth(.116,.244,a)*(1.-smooth(-.033,.124,y))
 const pad=smooth(-.177,-.244,y)*smooth(.109,.149,a)*(smooth(.064,.17,z)+smooth(-.198,-.299,z))
 const center=(z>0?.241:(x<0?.262:.224))
 out[0]=x*(1.+g.flare*rim+g.crest*hump*gate)+(a-center)*Math.sign(x)*pad*g.pad
 out[1]=y+g.dome*(y+.006)*smooth(-.033,.102,y)*gate
 out[2]=z
}
export function reshape(j,b,setting){
 const p=j.meshes[0].primitives[0],acc=i=>j.accessors[p.attributes[i]]
 function arr(type,count){
  const a=acc(type),v=j.bufferViews[a.bufferView]
  return new Float32Array(b.buffer,b.byteOffset+v.byteOffset+(a.byteOffset||0),count*a.count)
 }
 const ps=arr('POSITION',3),ns=arr('NORMAL',3),ts=arr('TANGENT',4)
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity)
 const q=[],dx=[],dy=[],dz=[],e=.000001,s=2.686670889863892,y0=-.2836299538612366
 for(let i=0,h=0;i<ps.length;i+=3,h+=4){
  const x=ps[i]/s,y=ps[i+1]/s+y0,z=ps[i+2]/s
  const a=ns[i],bb=ns[i+1],c=ns[i+2]
  pose(x,y,z,setting,q)
  pose(x+e,y,z,setting,dx);pose(x,y+e,z,setting,dy);pose(x,y,z+e,setting,dz)
  const l=(dx[0]-q[0])/e,m=(dy[0]-q[0])/e,n=(dz[0]-q[0])/e,r=(dx[1]-q[1])/e,t=(dy[1]-q[1])/e,v=(dz[1]-q[1])/e
  // J^-T on normals; the first two rows of J change. Foot height and travel are invariant.
  const det=l*t-r*m
  if(det<.46)throw Error('Fold in shape profile')
  const A=(a*t-r*bb)/det,B=(l*bb-m*a)/det,C=c-n*A-v*B
  const len=1/Math.hypot(A,B,C)
  ns[i]=A*len;ns[i+1]=B*len;ns[i+2]=C*len
  const U=l*ts[h]+m*ts[h+1]+n*ts[h+2],V=r*ts[h]+t*ts[h+1]+v*ts[h+2],W=ts[h+2]
  const inv=1/Math.hypot(U,V,W)
  ts[h]=U*inv;ts[h+1]=V*inv;ts[h+2]=W*inv
  ps[i]=q[0]*s;ps[i+1]=(q[1]-y0)*s
  for(let axis=0;axis<3;axis++){lo[axis]=Math.min(lo[axis],ps[i+axis]);hi[axis]=Math.max(hi[axis],ps[i+axis])}
 }
 acc('POSITION').min=lo;acc('POSITION').max=hi
}
export function decodeHeader(base){
 const dv=new DataView(base),count=dv.getUint32(12,true)
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(8,true)!==base.byteLength)throw Error('GLB incomplete')
 return [JSON.parse(new TextDecoder().decode(new Uint8Array(base,20,count))),count+28]
}

export function bareShape(src,key,part){
 const [j,off]=decodeHeader(src)
 if(j.images||j.textures||j.materials||j.asset.extras.form!==key)throw Error('Expected bare geometry')
 if(key!=='04A'||part==='base')return src
 const body=new Uint8Array(src.slice(off))
 reshape(j,body,ranges[key][part])
 return encodeGLB(j,body)
}
export function encodeGLB(j,body){
 const size=body.length
 const json=new TextEncoder().encode(JSON.stringify(j)),n=(json.length+3)&~3
 const dst=new Uint8Array(n+28+size)
 const header=new DataView(dst.buffer)
 header.setUint32(0,0x46546c67,true);header.setUint32(4,2,true);header.setUint32(8,dst.byteLength,true)
 header.setUint32(12,n,true);header.setUint32(16,0x4e4f534a,true)
 dst.fill(32,20,20+n);dst.set(json,20)
 header.setUint32(n+20,size,true);header.setUint32(n+24,0x004e4942,true)
 dst.set(body,n+28)
 return dst.buffer
}
