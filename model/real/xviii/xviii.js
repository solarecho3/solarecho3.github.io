// The host owns time, zoom, orientation and reduced motion.
export default async function create(){
 const aurora=true,glint=true
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl)throw Error('WebGL2 unavailable')
 let pixels;
 {
  const file=await fetch(new URL('./lunar.bin',import.meta.url))
  pixels=new Uint8Array(await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  if(pixels.length!==1536*1536*6)throw Error('Invalid lunar material')
 }
 let mountains,rockMap,rockFrame,rockDepth,aspectLoc;
 const nx=1024,nz=960
 let p,u,sea,wave,count,wind,air,mirror,target,mw,mh;
 function init(){
  sea=null;p=gl.createProgram()
  function compile(type,src,program=sea||p){
   let s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(program,s);gl.deleteShader(s)
  }
  compile(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}')
  compile(gl.FRAGMENT_SHADER,`precision highp float;

uniform vec2 res;
uniform float t;
out vec4 frag;
const float pi=3.14159265;
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float glow(float x){return 1./(1.+x*x);}
float h(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 q){float a=.51,v=0.;for(int i=0;i<6;i++){v+=a*n(q);q=mat2(1.67,1.24,-1.24,1.67)*q+6.4;a*=.5;}return v;}
float fine(float f,float w){float v=max(.0001,fwidth(f));return (1.-smoothstep(w*.35,w+v*.55,abs(fract(f+.5)-.5)))*min(1.,(w*1.5+.015)/v)*(1.-smoothstep(.42,1.,v));}
vec3 blue=vec3(.18,.55,1.),ice=vec3(.76,.91,1.),gold=vec3(1.,.56,.21),red=vec3(1.,.085,.048);// East-positive orthographic lunar relief sampled from the LROC and LOLA grids.
// Three octaves of point sources with different angular radii.
float skyDust(vec2 p,float scale,float rate){
 vec2 tile=p*scale, id=floor(tile);
 float seed=h(id+88.),d=length(fract(tile)-.12-.76*vec2(h(id),h(id-12.)));
 float rad=max(scale/res.y*.53,.016+seed*.024);
 float phase=6.283185*(seed+t*(.019+.067*h(id+3.)));
 float pulse=pow(.5+.5*cos(phase),12.);
 ${aurora?`// Scintillation is local to each star, with no drift or global pulse.
 float flicker=sin(phase*2.3+1.8*sin(.48*t+seed*37.));
 float wink=pow(.5+.5*cos(phase*3.6+seed*72.+.8*sin(t*.67+seed*12.)),8.);
 pulse+=${glint?'1.15':'.62'}*smoothstep(.28,.92,seed)*(.25*flicker+.97*wink-.17);`:''}
 vec2 l=fract(tile)-.12-.76*vec2(h(id),h(id-12.));
 float rays=(bell(l.x/rad*.96)+bell(l.y/rad*.96))*bell(d/(rad*4.));
 return pow(h(id-23.),rate)*(.70+.13*sin(phase*.57)+.44*pulse)*
   (bell(d/rad)+.083*glow(d*6.)+.075*pulse*rays)*min(1.,.07/rad);
}
// Sheets above the western ridge. Sample along the magnetic field so
// each fine ray follows its own footpoint as the folds drift.
vec3 northernLight(vec2 p,float aspect){
 float x=p.x/aspect+.5;
 if(p.y<.045||p.y>.55)return vec3(0.);
 float time=t*.105;
 vec3 light=vec3(0.);
 for(int j=0;j<3;j++){
  float id=float(j),phase=time+id*4.51;
  float u=x+(p.y-.15)*(.22-.24*x)+.009*sin(phase+p.y*4.+x*10.);
  float a=12.*u+phase*.48;
  float fold=sin(a+1.5*sin(1.35*a-phase*.84))+.38*sin(37.*u+phase);
  float s=u+.011*fold+.002*sin(97.*u+phase*1.6);
  float base=.163+.085*smoothstep(.68,.96,x)+.040*id+.021*smoothstep(.5,1.5,aspect)+.047*cos(10.*u+id*1.8+time*.43)+.018*fold+.007*sin(54.*s-phase);
  float z=p.y-base;
  float fade=(.70+.18*smoothstep(.85,.99,x)+.24*bell((x-.155+.025*id)/.18)+.12*sin(13.*x+phase))*(.72+.28*smoothstep(.0,.16,abs(x-.46)));
  float strength=.33+.67*n(vec2(19.*s+time*.48,phase*.42));
  float ray=.45+.55*n(vec2(116.*s+time,phase))+.4*n(vec2(402.*s-time,2.*phase));
  float filament=pow(n(vec2(768.*s+time,phase*1.7)),4.)*min(1.,res.x/1420.);
  float height=.046+.063*strength+.022*sin(26.*s+phase*.72);
  float curtain=smoothstep(-.012,.016,z)*exp(-max(0.,z)*2.1/height);
  vec3 hue=mix(vec3(.20,.89,.81),vec3(.17,.58,.91),smoothstep(.0,.085,z));
  hue=mix(hue,vec3(.57,.33,.86),smoothstep(.052,.125,z));
  light+=fade*strength/(1.+.66*id)*(
    hue*curtain*(ray+1.28*filament)+vec3(.28,.94,.68)*(.19*bell(z/.006)+.18*bell(z/.032))
    +vec3(.23,.38,.65)*.13*bell((z-.062)/.11));
 }
 return .342*light*(1.-smoothstep(.41,.55,p.y));
}
uniform sampler2D tex,grade,land;
vec2 center;
float radius;
vec3 selene(vec2 p){
 vec2 q=(p-center)/radius;
 float r=length(q),a=1./(res.y*radius);
 vec3 ray=normalize(vec3(-.86,-.32,-.19));
 float g=max(0.,dot(normalize(q+.00001),normalize(ray.xy)));
 vec3 halo=vec3(.14,.091,.055)*exp(-abs(r-1.)*4.)*(.23+g*g)+vec3(.032,.021,.015)*exp(-r*.8);
 if(r>1.+3.*a)return halo;
 vec3 N=normalize(vec3(q,sqrt(max(0.,1.-dot(q,q)))));
 float lon=atan(N.x,max(.0001,N.z)),lat=asin(N.y);
 vec2 uv=vec2(.5)+vec2(lon,-lat)/pi;
 float lod=max(0.,log2(a*440.)-.6);
 vec4 rock=textureLod(tex,uv,lod);
 vec2 slopes=(textureLod(grade,uv,max(lod-1.,0.)).rg*255.-128.)/210.;
 vec3 east=vec3(cos(lon),0.,-sin(lon)),north=cross(N,east);
 vec3 normal=normalize(N-1.41*(slopes.x*east+slopes.y*north));
 float altitude=(rock.a*255.-128.)/12.;
 float day=dot(N,ray),l=max(0.,dot(normal,ray));
 // Relief shadows march toward the light along local east and north.
 vec2 direction=vec2(dot(east,ray)/max(.12,cos(lat)),-dot(north,ray));
 float shadow=1.;
 if(day<.29&&day>-.05)for(int i=1;i<=9;i++){
  float d=float(i)*2.1;
  float mountain=(textureLod(tex,uv+direction*d/5458.,.3).a*255.-128.)/12.;
  shadow*=1.-.84*smoothstep(.04,.29,mountain-altitude-day*d-.000288*d*d);
 }
 float sun=pow(l,.71)*smoothstep(-.045,.04,day)*(.21+.79*shadow);
 float rim=r-1.;
 vec3 albedo=pow(rock.rgb,vec3(1.82));
 vec3 body=albedo*(vec3(.46,.36,.31)*(.8+.36*normal.z)+vec3(2.42,1.94,1.41)*sun);
 body+=vec3(1.,.82,.58)*glow(rim*115.)*(.038+.75*g*g);
 float aa=max(a,abs(q.x)*a+abs(q.y)*a);
 return mix(halo,min(vec3(1.),body),1.-smoothstep(-aa,aa,rim));
}
void main(){
 vec2 p=vec2((gl_FragCoord.x-.5*res.x)/res.y,gl_FragCoord.y/res.y);
 float aspect=res.x/res.y;
 radius=1.5*min(.485*aspect,.29);
 center=vec2(radius-.044*aspect,.32);
 vec2 delta=p-center;
 float milky=bell((p.y+.12*sin(p.x*4.)-.27)*10.)*fb(p*14.3);
 vec3 col=vec3(.002,.006,.017)+blue*(.031*fb(p*8.)+.048*milky+.06*bell(p.y*19.));
 col+=mix(ice,gold,.35*h(floor(p*51.)))*(1.72*skyDust(p,51.,26.)+.92*skyDust(p,154.,14.)+.39*skyDust(p,365.,7.)*(.28+milky));
 col*=smoothstep(.92,1.,length(delta)/radius);
 col+=selene(p);
 // Atmospheric emission lies between the observer and the lunar surface.
 ${aurora?`col+=northernLight(p,aspect)*(1.-.82*min(col,vec3(1.)));`:''}
 vec4 rock=texelFetch(land,ivec2(gl_FragCoord.xy),0);
 col=mix(col,rock.rgb,rock.a);
 ${aurora?`// Integrate light from illuminated facets at three scales.
 if(p.x<-.15*aspect && p.y<.38){
  vec2 uv=gl_FragCoord.xy/res;
  float level=log2(max(1.,res.y*.008));
  vec3 halo=vec3(0.);
  for(int k=0;k<3;k++){
   float m=level+float(k)*1.45;
   vec4 sampleRock=textureLod(land,uv,m);
   float energy=max(0.,sampleRock.b-.135*sampleRock.a);
   halo+=vec3(.47,.77,1.)*energy*(.49-.045*float(k));
  }
  col+=halo*(1.-smoothstep(.18,.35,uv.x))*smoothstep(.04,.13,p.y)*(1.-smoothstep(.26,.38,p.y));
 }`:''}
 // Moving headlights follow two low roads in the valley.
 if(p.y<.026)for(int j=0;j<7;j++){
  float id=float(j),way=mod(id,2.)*2.-1.;
  float x=fract(id*.389+way*(.004+.002*sin(id))*t)-.5;
  float y=.007+.003*sin(18.*x)+.0013*way;
  float size=max(.68/res.y,.00064);
  vec2 d=p-vec2(x,y);
  col+=mix(vec3(1.,.19,.04),vec3(1.,.84,.52),step(0.,way))*(1.-smoothstep(.39,.49,abs(x)))*(1.6*bell(length(d)/size)+.24*glow(length(d)/.003));
 }
 // Banks of lights at different elevations. One lamp per occupied cell.
 if(p.y<.052){
  for(int i=0;i<4;i++){
   float row=float(i),x=p.x;
   float spacing=.0027+.0017*row;
   float cluster=fb(vec2(x*17.+row*12.,row*3.));
   float u=x/spacing, cell=floor(u);
   vec2 key=vec2(cell,row+1.);
   float seed=h(key);
   float y=.0026+.005*row+.008*n(vec2(x*14.,row))+row*.004*seed;
   vec2 d=vec2((fract(u)-.25-.50*h(key+1.))*spacing,p.y-y);
   float v=max(.44/res.y,.00024+.00023*seed);
   float hot=smoothstep(.46,.8,cluster+.29*seed)*step(.37,h(key+5.));
   float clock=t*(.48+1.07*seed)+31.*h(key+11.);
   float switchOn=smoothstep(-.29,.23,sin(.63*clock+seed*9.)+.45*cos(.39*t+seed*23.));
   float flash=smoothstep(.84,.99,cos(clock*1.67));
   hot*=mix(.22,1.35,switchOn)*(.81+.25*sin(2.4*clock))+.94*flash;
   float glowLamp=bell(length(d)/(v*1.23))+.128*glow(length(d)/(.0018+v));
   col+=mix(vec3(1.,.43,.13),vec3(1.,.87,.62),h(key+7.))*glowLamp*hot*(1.65-.27*row);
  }
 }
 frag=vec4(col+.011*(h(gl_FragCoord.xy)-.5),1.);
}
`)
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  for(let i=0;i<=1;i++){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texImage2D(gl.TEXTURE_2D,0,i?gl.RG8:gl.RGBA8,1536,1536,0,i?gl.RG:gl.RGBA,gl.UNSIGNED_BYTE,i?pixels.subarray(9437184):pixels.subarray(0,9437184))
   for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)
   gl.uniform1i(gl.getUniformLocation(p,i?'grade':'tex'),i)
  }
  u=['res','t'].map(x=>gl.getUniformLocation(p,x))
  gl.uniform1i(gl.getUniformLocation(p,'land'),3)
  mountains=gl.createProgram()
  const landNoise=`
float hash2(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise2(vec2 q){
 vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
}
float ridges(vec2 p){
 float z=0.,a=.54;
 for(int j=0;j<8;j++){
  float ridge=1.-abs(2.*noise2(p)-1.);
  z+=a*ridge*ridge;
  a*=.51;p=mat2(1.61,1.23,-1.23,1.61)*p+13.45;
 }
 return z;
}`
  compile(gl.VERTEX_SHADER,`precision highp float;
uniform float aspect;
out vec3 world;
${landNoise}
void main(){
 float u=float(gl_VertexID%${nx+1})/float(${nx})-.5;
 float v=float(gl_VertexID/${nx+1})/float(${nz});
 float z=21.*exp(v*2.22);
 float x=u*z*aspect/ .82;
 vec2 p=vec2(x,z);
 float coast=24.+14.*noise2(p*.043)+16.*noise2(p*.017);
 float ramp=smoothstep(coast,coast+25.,z);
 float valley=smoothstep(.005,.58,abs(x/z-.062+.12*sin(z*.043)));
 float mass=.12+.88*valley;
 float base=ridges(p*.021+vec2(8.,5.));
 float fold=.5+.5*sin(.15*z+.028*x+base*1.8);
 float y=ramp*(.023+.249*mass)*(.46+.57*base)*(.44+.56*fold)*(.75+.25*v);
 world=vec3(x,z*y,z);
 gl_Position=vec4(u*2.,1.64*y-1.,v*1.98-.99,1.);
}`,mountains)
  compile(gl.FRAGMENT_SHADER,`precision highp float;
in vec3 world;
out vec4 frag;
${landNoise}
void main(){
 vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
 if(normal.y<0.)normal=-normal;
 float light=max(0.,dot(normal,normalize(vec3(.62,.36,.67))));
 float depth=smoothstep(28.,166.,world.z);
 float scree=ridges(world.xz*1.51+world.y*.57);
 float snow=smoothstep(.133,.29,world.y/world.z+.068*scree);
 vec3 face=mix(vec3(.012,.042,.081),vec3(.26,.37,.49),snow);
 vec3 c=face*(.15+light*light*1.86)*(.36+1.19*scree);
 c+=vec3(.048,.098,.16)*depth*(.45+.51*light);
 c+=vec3(.18,.25,.32)*pow(light,6.)*scree;
 frag=vec4(c,1.);
}`,mountains)
  gl.linkProgram(mountains);if(!gl.getProgramParameter(mountains,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(mountains))
  aspectLoc=gl.getUniformLocation(mountains,'aspect')
  rockMap=gl.createTexture();rockFrame=gl.createFramebuffer();rockDepth=gl.createRenderbuffer()
  wind=gl.createProgram()
  compile(gl.VERTEX_SHADER,`precision highp float;
uniform vec2 res;
uniform float t;
out vec3 tint;
out vec3 shape;
float hash(float i){return fract(sin(i)*43758.5453);}
void main(){
 float i=float(gl_VertexID)+.5;
 float a=hash(i),b=hash(i+47.),c=hash(i+111.),d=hash(i+12.);
 float aspect=res.x/res.y;
 float near=c*c;
 float age=fract(a+t*(.047+.028*b));
 float source=c<.46?-.184:(c<.82?.073:-.426);
 float lift=c<.46?.046:(c<.82?.028:.068);
 float x=.5+(source+(.13+.09*b)*age+.012*(d-.5))/aspect;
 float y=lift+.03*sin(3.14*age)+(.008+.038*age)*(d-.5)+.005*age*sin(7.*age-.44*t+b*5.);
 gl_Position=vec4(x*2.-1.,y*2.-1.,0.,1.);
 gl_PointSize=2.;
 shape=vec3(x*res.x,y*res.y,near);
 vec3 hue=mix(vec3(.15,.49,1.),vec3(.83,.94,1.),b);
 if(hash(i+64.)>.81)hue=mix(vec3(1.,.13,.07),vec3(1.,.74,.4),d);
 tint=hue*smoothstep(0.,.12,age)*(1.-smoothstep(.44,1.,age))*(.034+.119*near)*(.68+.32*sin(7.*a+t*(.7+b)))*smoothstep(0.,.09,min(x,1.-x))*smoothstep(.008,.03,y);
}`,wind)
  compile(gl.FRAGMENT_SHADER,`precision highp float;
in vec3 tint;
in vec3 shape;
out vec4 frag;
void main(){
 vec2 delta=abs(gl_FragCoord.xy-shape.xy);
 vec2 cover=max(vec2(0.),1.-delta);
 frag=vec4(tint*cover.x*cover.y,0.);
}`,wind)
  gl.linkProgram(wind);if(!gl.getProgramParameter(wind,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(wind))
  air=['res','t'].map(x=>gl.getUniformLocation(wind,x))
  mirror=gl.createTexture();target=gl.createFramebuffer();mw=mh=0
  sea=gl.createProgram()

  compile(gl.VERTEX_SHADER,`precision highp float;
uniform vec2 res;
uniform float t;
out vec3 pos;
out vec3 form;
float gauss(float x){return exp(-x*x);}
void main(){
 float u=float(gl_VertexID%${nx+1})/float(${nx})-.5;
 float v=float(gl_VertexID/${nx+1})/float(${nz});
 float aspect=res.x/res.y;
 float z=1.31/(1.001-v), x=u*z*aspect*1.27;
 vec2 q=vec2(x,z);
 // Freeze a packet of circular waves at one phase. Each crest displaces the mesh.
 vec2 a=q-vec2(-min(.86,.78*aspect),4.18);
 float dist=length(a);
 float tail=dist-1.77;
 float band=gauss(tail*(tail<0.?1.65:.68))*smoothstep(.48,1.31,dist);
 float phase=27.*dist;
 float swell=.060*band*(cos(phase)+.055*cos(phase*2.));
 float y=swell+.00142*sin(dot(q,vec2(14.,3.))-1.16*t)+.00056*sin(dot(q,vec2(26.,-5.))-1.85*t)+.00037*sin(dot(q,vec2(19.,9.))-1.49*t);
 pos=vec3(x,y,z);
 form=vec3(dist,swell,band);
 gl_Position=vec4(1.64*x/aspect,1.64*(y-1.15)-.20*z,.98*z-1.,z);
}`)
  compile(gl.FRAGMENT_SHADER,`precision highp float;
uniform vec2 res;
uniform float t;
uniform sampler2D skyFrame;
in vec3 pos;
in vec3 form;
out vec4 frag;
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float glow(float x){return 1./(1.+x*x);}
float h(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 q){float a=.51,v=0.;for(int i=0;i<6;i++){v+=a*n(q);q=mat2(1.67,1.24,-1.24,1.67)*q+6.4;a*=.5;}return v;}
float fine(float f,float w){float v=max(.0001,fwidth(f));return (1.-smoothstep(w*.35,w+v*.55,abs(fract(f+.5)-.5)))*min(1.,(w*1.5+.015)/v)*(1.-smoothstep(.42,1.,v));}
vec3 blue=vec3(.18,.55,1.),ice=vec3(.76,.91,1.),gold=vec3(1.,.56,.21),red=vec3(1.,.085,.048);// East-positive orthographic lunar relief sampled from the LROC and LOLA grids.

float lamp(vec3 R,vec3 L,float rough){
 vec3 a=R-normalize(L-pos);
 return glow(length(vec2(a.x,a.z*.55))/rough)*glow(a.y/(rough*2.8));
}
void main(){
 vec3 V=normalize(vec3(0.,1.15,0.)-pos);
 vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
 if(N.y<0.)N=-N;
 float z=pos.z;
 vec2 q=pos.xz;
 float aspect=res.x/res.y;
 // Evaluate the packet slope analytically to keep narrow grazing highlights continuous.
 vec2 radial=q-vec2(-min(.86,.78*aspect),4.18);
 float r=length(radial),ph=27.*r,tail=r-1.77;
 float k=tail<0.?1.65:.68;
 float f=clamp((r-.48)/.83,0.,1.);
 float db=exp(-tail*tail*k*k)*6.*f*(1.-f)/.83-2.*k*k*tail*form.z;
 float slope=.060*(db*(cos(ph)+.055*cos(2.*ph))-27.*form.z*(sin(ph)+.11*sin(2.*ph)));
 vec2 grad=radial/max(.00001,r)*slope;
 grad+=.00142*vec2(14.,3.)*cos(dot(q,vec2(14.,3.))-1.16*t)+.00056*vec2(26.,-5.)*cos(dot(q,vec2(26.,-5.))-1.85*t);
 grad+=.00037*vec2(19.,9.)*cos(dot(q,vec2(19.,9.))-1.49*t);
 N=normalize(vec3(-grad.x,1.,-grad.y));
 float rough=n(q*vec2(5.,36.));
 float facet=.14+.86*smoothstep(.245,.55,.94/z);
 N=normalize(N+facet*vec3(.005*sin(18.*q.x+23.*q.y),0.,.021*(rough-.5)));
 vec3 R=reflect(-V,N);
 float px=.82*q.x/z;
 float py=.82*1.15/z;
 // Reflect this frame of the actual sky and wind. Static slopes alone distort it.
 vec2 projected=.82*R.xy/max(.05,R.z);
 vec2 uv=vec2(.5+projected.x/aspect,projected.y);
 float visible=smoothstep(.02,.3,R.z)*smoothstep(-.01,.01,uv.y)*(1.-smoothstep(.86,1.,uv.y));
 visible*=smoothstep(0.,.05,min(uv.x,1.-uv.x));
 float fresnel=.46+.51*pow(1.-max(dot(N,V),0.),4.);
 float lod=clamp(log2(max(1.,res.y*length(fwidth(uv))))-1.52,0.,2.6);
 vec3 reflected=textureLod(skyFrame,uv,lod).rgb;
 vec3 col=reflected*visible*fresnel*vec3(.91,.97,1.)*1.73+vec3(.001,.005,.012);
 float grain=h(gl_FragCoord.xy);
 float band=form.z;
 float glint=pow(max(0.,1.-abs(R.y-.43)),12.);
 vec3 silver=mix(blue,ice,smoothstep(-.32,.22,px));
 col+=silver*band*glint*(.45+.75*rough);
 col+=ice*glow((R.y-.48)*25.)*band*.44;
 float pool=glow((px+.275-.61*exp(-py*10.))*6.)*smoothstep(.02,.155,py);
 float ripples=fb(q*vec2(9.,22.)+.94*rough);
 col+=blue*pool*(.07+.42*glow((ripples-.53)*33.));
 col+=red*.23*glow((px+.19-.61*exp(-py*10.)+.09*(ripples-.5))*67.)*pool;
 frag=vec4(1.-exp(-1.31*col)+.008*(grain-.5),1.);
}`)
  gl.linkProgram(sea)
  if(!gl.getProgramParameter(sea,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(sea))
  gl.useProgram(sea);gl.uniform1i(gl.getUniformLocation(sea,'skyFrame'),2)
  wave=['res','t'].map(x=>gl.getUniformLocation(sea,x))
  const idx=new Uint32Array(nz*(2*(nx+1)+1))
  count=0
  for(let j=0;j<nz;j++){
   for(let i=0;i<=nx;i++){idx[count++]=j*(nx+1)+i;idx[count++]=(j+1)*(nx+1)+i}
   idx[count++]=0xffffffff
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW)
 }
 init();canvas.addEventListener('webglcontextrestored',init)
 return {draw(ctx,w,h,t){
  const density=Math.min(4608/Math.max(w,h),Math.max(1,ctx.getTransform().a))
  const W=Math.round(w*density),H=Math.round(h*density)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,mirror)
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  if(mw!==W||mh!==H){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,3)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0)
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Reflection buffer unavailable')
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,rockMap)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
   gl.bindFramebuffer(gl.FRAMEBUFFER,rockFrame)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,rockMap,0)
   gl.bindRenderbuffer(gl.RENDERBUFFER,rockDepth)
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rockDepth)
   gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.useProgram(mountains);gl.uniform1f(aspectLoc,W/H);gl.enable(gl.DEPTH_TEST)
   gl.drawElements(gl.TRIANGLE_STRIP,count,gl.UNSIGNED_INT,0)
   if(aurora){
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
   }
   gl.activeTexture(gl.TEXTURE2);gl.bindFramebuffer(gl.FRAMEBUFFER,target)
   mw=W;mh=H
  }
  gl.useProgram(p);gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,W,H);gl.uniform2f(u[0],W,H);gl.uniform1f(u[1],t);gl.drawArrays(gl.TRIANGLES,0,3)
  gl.useProgram(wind);gl.uniform2f(air[0],W,H);gl.uniform1f(air[1],t)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,1350);gl.disable(gl.BLEND)
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
  const skyH=Math.ceil(.60*H)+1
  gl.blitFramebuffer(0,0,W,skyH,0,H-skyH,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.generateMipmap(gl.TEXTURE_2D)
  gl.useProgram(sea);gl.uniform2f(wave[0],W,H);gl.uniform1f(wave[1],t)
  gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.drawElements(gl.TRIANGLE_STRIP,count,gl.UNSIGNED_INT,0)
  ctx.drawImage(canvas,0,0,w,h)
  const a=w/h
  return {x:w*.456+.025*Math.min(.7275*w,.435*h),y:h*.28,color:'#dbedff',pulse:t%6}
 },dispose(){canvas.removeEventListener('webglcontextrestored',init);gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
