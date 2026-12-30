// All observations below are computed from the unanimated triangle mesh.
// Only P, UV and triangles enter this worker. No skin, material or lookup images.
const {abs,min,max,sqrt,tanh,sin,cos,floor}=Math
const ramp=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const vec=n=>new Float64Array(n)
function topology(turtle,points,faces){
 const scale=turtle?2.686670889863892:3.0708246311443257,base=turtle?-.2836299538612366:-.34758588671684265
 const rawN=points.length/3,dup=new Int32Array(rawN),p=vec(points.length)
 const ids=new Map()
 let n=0
 for(let i=0;i<rawN;i++){
  const a=3*i,x=points[a],y=points[a+1],z=points[a+2]
  // Hash to a bucket, verify all three coordinates for seam welding.
  const hash=(Math.imul((x*1e6)|0,73856093)^Math.imul((y*1e6)|0,19349663)^Math.imul((z*1e6)|0,83492791))|0
  let h=hash
  while(ids.has(h)){
   const j=ids.get(h)*3
   if(points[j]===x&&points[j+1]===y&&points[j+2]===z)break
   h=(h+1)|0
  }
  if(ids.has(h))dup[i]=dup[ids.get(h)]
  else {ids.set(h,i);p[3*n]=x/scale;p[3*n+1]=y/scale+base;p[3*n+2]=z/scale;dup[i]=n++}
 }
 const f=new Int32Array(faces.length)
 for(let i=0;i<f.length;i++)f[i]=dup[faces[i]]
 const normals=vec(3*n),edges=new Set(),offset=new Int32Array(n+1)
 function edge(a,b){
  if(a===b)return
  const key=a<b?a*n+b:b*n+a
  if(!edges.has(key)){edges.add(key);offset[a+1]++;offset[b+1]++}
 }
 for(let i=0;i<f.length;i+=3){
  const a=f[i],b=f[i+1],c=f[i+2]
  edge(a,b);edge(a,c);edge(c,b)
  const q=3*a,r=3*b,s=3*c
  const x=p[r]-p[q],y=p[r+1]-p[q+1],z=p[r+2]-p[q+2]
  const u=p[s]-p[q],v=p[s+1]-p[q+1],w=p[s+2]-p[q+2]
  const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u
  for(let j=i;j<i+3;j++){const id=3*f[j];normals[id]+=X;normals[id+1]+=Y;normals[id+2]+=Z}
 }
 for(let i=0;i<n;i++){
  const j=3*i,q=1/max(1e-9,Math.hypot(normals[j],normals[j+1],normals[j+2]))
  normals[j]*=q;normals[j+1]*=q;normals[j+2]*=q;offset[i+1]+=offset[i]
 }
 const cursor=offset.slice(),adj=new Int32Array(offset[n]),dist=vec(offset[n]),weight=vec(offset[n])
 for(const code of edges){
  const a=floor(code/n),b=code-a*n,i=cursor[a]++,j=cursor[b]++
  adj[i]=b;adj[j]=a
  const d=Math.hypot(p[3*a]-p[3*b],p[3*a+1]-p[3*b+1],p[3*a+2]-p[3*b+2])
  dist[i]=dist[j]=d;weight[i]=weight[j]=1/max(.001,d)
 }
 for(let i=0;i<n;i++){
  let d=0
  for(let j=offset[i];j<offset[i+1];j++)d+=weight[j]
  for(let j=offset[i];j<offset[i+1];j++)weight[j]/=d
 }
 return {p:p.subarray(0,n*3),n,f,normals,offset,adj,dist,weight,dup}
}
function distances(m,seeds){
 const {n,offset,adj,dist}=m
 const d=vec(n).fill(Infinity),heap=new Int32Array(n+1),pos=new Int32Array(n)
 let len=0
 for(const id of seeds){if(pos[id])continue;d[id]=0;heap[++len]=id;pos[id]=len}
 while(len){
  const root=heap[1],tail=heap[len--]
  pos[root]=-1
  if(len){
   let i=1
   while(i*2<=len){
    let j=i*2
    if(j<len&&d[heap[j+1]]<d[heap[j]])j++
    if(d[tail]<=d[heap[j]])break
    pos[heap[j]]=i;heap[i]=heap[j];i=j
   }
   heap[i]=tail;pos[tail]=i
  }
  const D=d[root]
  for(let j=offset[root];j<offset[root+1];j++){
   const v=adj[j],q=D+dist[j]
   if(d[v]<=q)continue
   d[v]=q
   let i=pos[v]||++len
   while(i>1&&d[heap[i>>1]]>q){const u=heap[i>>1];heap[i]=u;pos[u]=i;i>>=1}
   heap[i]=v;pos[v]=i
  }
 }
 return d
}
function blur(m,input,passes,alpha,lock){
 const {n,offset,adj,weight}=m
 let buf=vec(n)
 for(let k=0;k<passes;k++){
  for(let i=0;i<n;i++){
   if(lock&&lock[i]>=0){buf[i]=input[i];continue}
   let t=0
   for(let j=offset[i];j<offset[i+1];j++)t+=weight[j]*input[adj[j]]
   buf[i]=(1-alpha)*input[i]+alpha*t
  }
  const tmp=input;input=buf;buf=tmp
 }
 return input
}
function ownership(m,turtle){
 const {p,n}=m,N=turtle?6:7,regions=Array.from({length:N},()=>[]),fixed=new Int8Array(n).fill(-1)
 for(let i=0;i<n;i++){
  const x=p[i*3],y=p[i*3+1],z=p[i*3+2],ax=abs(x)
  let id=-1
  if(turtle){
   if(z>.302||(z>.268&&ax<.073&&y<.088))id=1
   else if((y>-.054&&(z<.167||ax>.102||(y>.09&&z<.214)))||(ax>.211&&y>-.103&&z<.104&&z>-.365)||(z<-.266&&y>-.069)||(ax<.093&&z<.110)||(z<.031&&z>-.187&&y<-.08))id=0
   else if(ax>.101&&(z>.103||z<-.279)){
    const fore=z>.103
    if(y<(fore?-.171:-.194)||(ax>.194&&y<(fore?-.138:-.160)&&(fore?z>.169:z<-.336)))id=2+(x>0?0:2)+(fore?0:1)
   }
  }else{
   if(y>.117&&y<.278&&z>-.043&&x>-.14&&x<.212)id=0
   else if((x>.088&&z>-.091&&y<-.132)||(x>.243&&z>-.074&&y<-.008))id=1
   else if(x<-.257&&y<-.055&&z<-.147)id=2
   else if(x>.042&&z<-.177&&y<-.132)id=3
   else if(x<-.004&&x>-.236&&z>-.238&&y<-.148)id=4
   else if((y>.145&&x>-.179&&x<.191)||(y>.049&&abs(x-.012)<.125&&z>-.127))id=5
   else if(z<-.243&&x>-.141&&x<.158&&y>-.057&&y<.041)id=6
  }
  if(id>=0){regions[id].push(i);fixed[i]=id}
 }
 const all=regions.map(s=>distances(m,s))
 const width=turtle?.141:.139,outputs=turtle?[vec(n),vec(n)]:[vec(n),vec(n),vec(n)]
 const weights=vec(N),orphan=[]
 for(let i=0;i<n;i++){
  if(fixed[i]>=0){
   const tag=turtle?fixed[i]:fixed[i]===4?2:fixed[i]-1
   if(tag>=0&&tag<outputs.length)outputs[tag][i]=1
   continue
  }
  let near=Infinity
  for(const a of all)near=min(near,a[i])
  if(!Number.isFinite(near)){orphan.push(i);continue}
  let sum=0
  for(let j=0;j<N;j++){
   const x=all[j][i],q=(1-ramp(0,width,x-near))*((near+.00005)/(x+.00005))**1.13
   weights[j]=q;sum+=q
  }
  if(turtle){outputs[0][i]=weights[0]/sum;outputs[1][i]=weights[1]/sum}
  else {outputs[0][i]=weights[1]/sum;outputs[1][i]=weights[2]/sum;outputs[2][i]=(weights[3]+weights[4])/sum}
 }
 for(const i of orphan){
  let best=Infinity,index=-1
  for(let j=0;j<n;j++){
   if(!all.some(arr=>Number.isFinite(arr[j])))continue
   const d=(p[3*i]-p[3*j])**2+(p[3*i+1]-p[3*j+1])**2+(p[3*i+2]-p[3*j+2])**2
   if(d<best){best=d;index=j}
  }
  for(const a of outputs)a[i]=a[index]
 }
 return outputs.map(a=>blur(m,a,19,.67,fixed))
}
function curvature(m){
 const {p,n,normals}=m
 const a=vec(n),b=vec(n),c=vec(n)
 for(let axis=0;axis<3;axis++){
  let v=vec(n)
  for(let i=0;i<n;i++)v[i]=p[3*i+axis]
  for(const [out,count] of [[a,5],[b,21],[c,65]]){
   v=blur(m,v,count,.73)
   for(let i=0;i<n;i++)out[i]+=(p[i*3+axis]-v[i])*normals[i*3+axis]
  }
 }
 for(let i=0;i<n;i++){a[i]=tanh(.74*a[i]/.0013+.26*b[i]/.0028);b[i]=tanh(.44*b[i]/.004+.56*c[i]/.0068)}
 return [a,b]
}
function cavity(m){
 const {p,n,normals,f}=m,count=54,S=896,scale=S*.701
 const ax=vec(n),ay=vec(n),az=vec(n),zbuf=new Float32Array(S*S),ao=vec(n),ws=vec(n)
 for(let k=0;k<count;k++){
  const h=(2*k+1)/count-1,th=k*2.3999632,s=sin(th),c=cos(th),rad=sqrt(1-h*h)
  const lx=c*rad,ly=h,lz=s*rad
  // X = normalize(cross(look, up)), Y = cross(look,X)
  for(let i=0;i<n;i++){
   const x=p[3*i],y=p[3*i+1],z=p[3*i+2]
   ax[i]=(-s*x+c*z)*scale+S*.5
   ay[i]=(h*c*x-rad*y+h*s*z)*scale+S*.5
   az[i]=(lx*x+ly*y+lz*z)*scale+S*.5
  }
  zbuf.fill(-1e8)
  for(let j=0;j<f.length;j+=3){
   const a=f[j],b=f[j+1],d=f[j+2],x0=ax[a],y0=ay[a],z0=az[a]
   const dx1=ax[b]-x0,dx2=ax[d]-x0,dy1=ay[b]-y0,dy2=ay[d]-y0
   const den=dx1*dy2-dx2*dy1
   if(abs(den)<1e-10)continue
   const l=max(0,min(x0,ax[b],ax[d])|0),r=min(S-1,max(x0,ax[b],ax[d])|0)
   const t=max(0,min(y0,ay[b],ay[d])|0),bot=min(S-1,max(y0,ay[b],ay[d])|0)
   for(let y=t;y<=bot;y++)for(let x=l;x<=r;x++){
    const u=((x-x0)*dy2-(y-y0)*dx2)/den,v=((y-y0)*dx1-(x-x0)*dy1)/den
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const z=z0+u*(az[b]-z0)+v*(az[d]-z0),o=y*S+x
    if(z>zbuf[o])zbuf[o]=z
   }
  }
  for(let i=0;i<n;i++){
   const w=max(0,normals[3*i]*lx+normals[3*i+1]*ly+normals[3*i+2]*lz)
   const dx=min(S-1,max(0,Math.round(ax[i]))),dy=min(S-1,max(0,Math.round(ay[i])))
   const dz=(zbuf[dy*S+dx]-az[i])/scale
   ws[i]+=w;ao[i]+=w*ramp(.0013,.0059,dz)*(1-.32*ramp(.08,.34,dz))
  }
 }
 for(let i=0;i<n;i++)ao[i]=max(0,min(1,ao[i]/max(ws[i],.00001)))
 return blur(m,ao,3,.62)
}
// 3D connected components of the groove samples, equivalent to radius search.
function ridges(m,hints){
 const {p,n}=m,step=.0112,groups=new Map(),parents=new Int32Array(n),size=new Int32Array(n)
 function rep(i){while(i!==parents[i]){parents[i]=parents[parents[i]];i=parents[i]}return i}
 for(const i of hints){
  const x=p[3*i],y=p[3*i+1],z=p[3*i+2]
  const bucket=floor(x/step)+256*floor(y/step)+65536*floor(z/step)
  parents[i]=i;size[i]=1
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
   const list=groups.get(bucket+a+b*256+c*65536)
   if(!list)continue
   for(const j of list){
    if((x-p[3*j])**2+(y-p[3*j+1])**2+(z-p[3*j+2])**2>step*step)continue
    let u=rep(i),v=rep(j);if(u===v)continue
    if(size[u]<size[v]){const q=v;v=u;u=q}
    parents[v]=u;size[u]+=size[v]
   }
  }
  if(!groups.has(bucket))groups.set(bucket,[])
  groups.get(bucket).push(i)
 }
 return hints.filter(i=>size[rep(i)]>11)
}
export function features(turtle,points,faces,step){
 const m=topology(turtle,points,faces)
 const {n,normals,p,f,dup}=m
 step('topology')
 const lab=ownership(m,turtle)
 step('zones')
 const [fine,wide]=curvature(m)
 step('curvature')
 const occ=cavity(m)
 step('occlusion')
 const arr=new Float32Array(n*13),hints=[],fallback=[]
 for(let i=0;i<n;i++){
  const o=i*13,x=p[3*i],y=p[3*i+1],z=p[3*i+2]
  arr[o]=x;arr[o+1]=y;arr[o+2]=z
  for(let q=0;q<3;q++)arr[o+3+q]=normals[3*i+q]
  arr[o+6]=occ[i];arr[o+7]=fine[i];arr[o+8]=wide[i]
  if(turtle){
   const top=lab[0][i],neck=lab[1][i],arch=-.106+.09*ramp(.028,.25,z)+.034*ramp(.29,.462,-z)
   let hard=ramp(.32,.88,top)*ramp(-.085,.022,y-arch)
   hard=max(hard,ramp(-.036,.039,y-arch)*(1-ramp(.026,.44,neck))*ramp(.36,.68,top))
   const shell=min(hard,max(0,1-neck)**1.4),concavity=-.22*wide[i]-.78*fine[i]
   if(shell>.72&&concavity>.061&&y>arch+.010)hints.push(i)
   if(shell>.6&&concavity>.062)fallback.push(i)
   arr[o+9]=shell;arr[o+10]=neck;arr[o+11]=ramp(.36,.82,top)
  }else{
   arr[o+9]=ramp(-.077,-.042,z)*ramp(.091,.126,y)*(1-ramp(.256,.282,y))*ramp(-.151,-.124,x)*(1-ramp(.183,.208,x))
   arr[o+10]=lab[0][i];arr[o+11]=lab[1][i];arr[o+12]=lab[2][i]
  }
 }
 let count=0
 if(turtle){
  const edge=ridges(m,hints);count=edge.length
  const d=distances(m,edge.length>=50?edge:fallback)
  for(let i=0;i<n;i++)d[i]=min(d[i],.115)
  const growth=blur(m,d,10,.66)
  for(let i=0;i<n;i++)arr[i*13+12]=growth[i]
 }
 step('anatomy')
 return {arr,f,dup,welded:n,grooves:count}
}
