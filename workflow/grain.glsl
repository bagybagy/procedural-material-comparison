// Procedural surface. All mask fields arrive in the undeformed pose.
varying vec3 mwP;
varying vec3 mwN;
varying vec3 mwC;
varying vec4 mwMask;
uniform float mwBiome;
uniform float mwBump;
struct MWResult {vec3 tint;float glossInverse;float metallic;float height;float glow;};
float mwRamp(float a,float b,float x){
 float t=clamp((x-a)/(b-a),0.0,1.0); return t*t*(3.0-2.0*t);
}
float mwHash(int i){
 uint x=uint(i^(i>>16))*0x7feb352du;
 x=(x^(x>>15u))*0x846ca68bu;
 return float((x^(x>>16u))&65535u)/32767.5-1.0;
}
float mwNoise(vec3 p){
 ivec3 cell=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.0-2.0*f);
 int t=cell.x+1777*cell.y+190871*cell.z+150901;
 float a=mix(mix(mwHash(t),mwHash(t+1),f.x),mix(mwHash(t+1777),mwHash(t+1778),f.x),f.y);
 t+=190871;
 return mix(a,mix(mix(mwHash(t),mwHash(t+1),f.x),mix(mwHash(t+1777),mwHash(t+1778),f.x),f.y),f.z);
}
float mwAA(float x){return inversesqrt(1.0+x*x*1.40);}
void mwGrain(vec3 p,float foot,out float b,out float m,out float f,out float g,out float h,out float d){
 float x=p.x,y=p.y,z=p.z;
 b=mwNoise(6.2*p);
 m=mwNoise(vec3(39.1+16.0*z,19.1*y,17.0*x));
 f=mwNoise(vec3(49.0*x+.49*m,48.0*z-.26*b,53.0*y))*mwAA(foot*51.0);
 g=mwNoise(vec3(137.0*y-.42*f,132.0*z,143.0*x))*mwAA(foot*138.0);
 h=mwNoise(vec3(362.0*z,398.0*x,408.0*y))*mwAA(foot*390.0);
 d=mwNoise(vec3(852.0*x,894.0*z,833.0*y))*mwAA(foot*862.0);
}
void mwMosaic(float u,float v,out float gap,out float pig){
 float best=20.0,second=20.0; pig=0.0;
 int oy=int(floor(v));
 for(int y=-1;y<=1;y++){
  int j=oy+y;float row=.5*mod(float(j),2.0);
  int ox=int(floor(u-row));
  for(int x=-1;x<=1;x++){
   int i=ox+x,id=i*3721+j*29741+431;
   float dx=float(i)+row+.46+.162*mwHash(id)-u,dy=float(j)+.5+.162*mwHash(id+77)-v;
   float dist=dx*dx+.897*dy*dy;
   if(dist<best){second=best;best=dist;pig=mwHash(id+76);}
   else if(dist<second){second=dist;}
  }
 }
 gap=sqrt(second)-sqrt(best);
}
vec3 mwDecode(vec3 c){
 c=clamp(c,0.0,1.0);
 return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
}
// The height gradient is measured along the animated surface. Use the same
// rest signal under skinning, suppress subpixel noise and avoid grazing spikes.
vec3 mwNormal(vec3 n,vec3 eyePos,float height){
 vec3 dx=dFdx(eyePos),dy=dFdy(eyePos);
 vec3 a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 vec3 grad=(dFdx(height)*a+dFdy(height)*b)*sign(det)/max(abs(det),1e-11);
 return normalize(n-grad*(mwBump/max(1.0,length(grad)*mwBump*4.2)));
}
