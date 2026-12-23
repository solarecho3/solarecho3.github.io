// The host owns time, zoom, orientation and reduced motion.
export default async function create(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl)throw Error('WebGL2 unavailable')
 let pixels;
 {
  const file=await fetch(new URL('./lunar.bin',import.meta.url))
  pixels=new Uint8Array(await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  if(pixels.length!==1536*1536*6)throw Error('Invalid lunar material')
 }
 let p,u;
 function init(){
  p=gl.createProgram()
  function compile(type,src){
   let s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(p,s);gl.deleteShader(s)
  }
  compile(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}')
  compile(gl.FRAGMENT_SHADER,`precision highp float;
uniform highp sampler2D tex,grade;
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
float slow;
vec2 center;
float radius;
vec3 selene(vec2 p){
 vec2 q=(p-center)/radius;
 float r=length(q),a=1./(res.y*radius);
 vec3 ray=normalize(vec3(-.72,-.55,-.86));
 float g=max(0.,dot(normalize(q+.00001),normalize(ray.xy)));
 vec3 halo=(ice*.16+blue*.25)*exp(-abs(r-1.)*2.5)*(.13+g*g)+blue*.062*exp(-r*.38);
 if(r>1.025+a)return halo;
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
 float sun=pow(l,.62)*smoothstep(-.045,.04,day)*(.21+.79*shadow);
 float rim=r-1.-altitude/1737.4;
 vec3 albedo=pow(rock.rgb,vec3(1.82));
 vec3 body=albedo*(vec3(.255,.329,.448)*(.8+.36*normal.z)+vec3(3.9,3.91,4.13)*sun);
 body+=ice*glow(rim*115.)*(.038+.75*g*g);
 return mix(body,halo,smoothstep(-.81*a,.8*a,rim))+ice*.15*pow(g,4.)*glow(44.*rim);
}
float craglet(float x);
vec3 coast(vec2 p){
 float x=p.x,y=p.y;
 float rng=h(floor(p*vec2(2100.,3300.)));
 float mist=fb(p*vec2(4.,7.));
 vec3 sky=vec3(.003,.008,.017)+vec3(.023,.066,.134)*(.14+mist)*(.5+.5*cos(4.*x-1.17));
 float behind=smoothstep(radius-.5/res.y,radius+1.5/res.y,length(p-center));
 sky=(sky+ice*pow(rng,590.)*(.24+mist*.56))*behind+selene(p);
 // Folded ridges. Separate silhouettes occlude the previous pass as they approach the lake.
 for(int i=0;i<4;i++){
  float f=float(i);
  float a=x+.048*f;
  float mountain=.236*bell((a+.34)*2.9)+.14*bell((a+.8)*4.8)+.112*bell((x-.67-.1*f)*3.6);
  float crag=fb(vec2(a*12.,f*29.));
  float top=(.051+mountain+.072*(crag-.5)+.021*sin(a*27.))*(1.-f*.19);
  float z=top-y;
  vec2 u=vec2(x*11.+y*8.+f*43.,y*6.);
  float mass=fb(u*1.72);
  float cut=fb(u*vec2(6.6,2.)+vec2(4.*mass,-3.*mass));
  float light=clamp(.46+.45*sin(29.*a+18.*y+5.*mass)+1.15*(cut-.5),0.,1.);
  float rim=glow(z*448.)*(.21+light)*(.35+1.2*rng);
  float snow=pow(max(0.,light),2.2)*(.35+cut)*(.36+.81*rng);
  float slope=y/(top+.02);
  float longGrid=(x+.077*sin(12.*y+x*3.+3.*fb(u*.18))+.013*mass)*167.;
  float grid=(x+(.06*mass+.08*sin(y*18.+a*9.))*smoothstep(.01,.20,y))*(104.+f*16.);
  float row=(y+.034*mass+.022*cut+.042*sin(13.*a+4.*mass))*183.;
  float lines=fine(grid,.061)*(.19+.82*fine(row,.16))+fine(row,.016)*.34;
  vec3 slate=mix(vec3(.065,.24,.55),ice,.15+light*.75);
  lines+=fine(longGrid,.062)*(.74+.79*light)+fine((y+.037*mass+.05*sin(a*9.))*112.,.033)*.28;
  vec3 ridge=slate*((.010+.11*snow)+.202*lines+snow*lines*1.25+.48*rim);
  ridge+=gold*.81*lines*light*bell((x+.31)*7.)+blue*(.052-.013*f)+vec3(.91,.27,.08)*lines*bell(17.*(x+.25))*pow(cut,3.);
  sky=mix(sky,ridge,smoothstep(-.0007,.0008,z));
 }
 float cove=bell((x-.119)*9.);
 float shoal=y-.004*mist-.002-.014*craglet(x);
 sky+=mix(blue,ice,cove)*(.11+1.05*cove)*glow(shoal*205.)*(.29+rng*1.45);
 sky+=mix(red,gold,rng)*glow((y-.005)*584.)*pow(h(floor(vec2(x*1520.,4.))),18.)*2.;
 sky+=(red+.3*ice)*glow(length((p-vec2(-.209,.005))*vec2(71.,462.)));
 return sky;
}
float craglet(float x){return n(vec2(16.*x,5.));}
// Independent damped sources live on the projected water plane. Each packet fades
// completely before its emitter changes position. Only the summed normal reflects light.
vec2 spectrum(vec2 m,out float crest){
 vec2 slope=vec2(0.);
 crest=0.;
 for(int i=0;i<14;i++){
  float id=float(i);
  float life=slow*(.073+.091*h(vec2(id,11.)))+id*.618034;
  vec2 key=vec2(id+2.,floor(life)+1.);
  vec2 source=vec2(h(key)*16.-8.,3.95+9.8*h(key+6.));
  vec2 dr=m-source;
  float k=4.1+14.*h(key-3.);
  float w=sqrt(9.81*k*tanh(k*1.9));
  float age=fract(life), r=length(dr);
  float phase=k*r-w*slow+6.28*h(key+8.);
  float amp=sq(sin(age*pi))*(.32+.68*h(key+3.))*exp(-r*.128);
  amp*=.42+.58*bell((r-age*8.)*.36);
  amp*=1.-smoothstep(.86,3.13,fwidth(phase));
  float eta=amp*(sin(phase)+.24*sin(1.48*k*r-1.217*w*slow));
  slope+=eta*dr/max(.01,r);
  crest+=eta;
 }
 return slope*.0051;
}
vec3 water(vec2 p){
 float d=-p.y;
 vec2 m=vec2(p.x,.69)*2.45/(d+.074);
 float tide=sin(.114*slow);
 float ring;
 vec2 slope=spectrum(m,ring);
 vec2 u=m+vec2(.19,.12)*tide;
 float stretch=.012+smoothstep(.105,.49,d);
 float j=n(u*vec2(1.38,4.7)-vec2(slow*.37,slow*.26));
 float j2=n(u*vec2(4.7,13.)+j*1.31+vec2(.51*slow,-.31*slow));
 // Long, narrow wind lanes cross the swell independently of the wave clock.
 vec2 wind=normalize(vec2(1.,.32+.29*sin(.18*t)));
 vec2 down=vec2(dot(u,wind),dot(u,vec2(-wind.y,wind.x)));
 float gust=smoothstep(.33,.73,fb(down*vec2(.118,.64)-vec2(.213,.041)*t));
 float capillary=n(down*vec2(17.,5.)-vec2(2.05,.19)*t+2.3*j);
 vec2 small=vec2(j-.5,j2-.5)*(.48+.53*gust);
 slope*=.75+.42*gust;
 slope+=wind*(capillary-.5)*(.0007+.007*stretch)*gust;
 float current=bell((p.x+.20+.18*sin(6.*d))*7.);
 slope+=small*(.0021+.008*current+.023*stretch)+(.001+.007*stretch)*(.54+.78*gust)*vec2(n(7.*u-slow*.61)-.5,n(u*vec2(17.,31.)+j+slow*.72)-.5);
 vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 v=normalize(vec3(-p.x,d,-.83)),ref=reflect(-v,normal);
 vec2 sampleAt=ref.xy*.83/max(.19,ref.z);
 sampleAt.y=abs(sampleAt.y);
 vec3 mirror=coast(sampleAt);
 float fresnel=.17+.83*pow(1.-max(0.,dot(v,normal)),4.);
 vec3 col=vec3(.003,.012,.023)+mirror*(.51+.34*fresnel+.18*j);

 float crest=ring+.15*(j-.5)+stretch*(j2-.5)*.95;
 float caustic=glow((crest-.42)*17.)*.115*(1.-smoothstep(.22,.51,d));
 float curl=fb(u*vec2(2.,6.)+.7*small+vec2(slow*.12,slow*.56));
 float shear=n(u*vec2(5.6,26.)+curl*4.+slope*10.-.36*slow);
 float hair=glow((shear-.46)*23.);
 float liquid=glow((j2+.57*j+.72*curl-1.134)*28.);
 float path=bell((p.x+.173+.126*sin(d*11.+.3))*6.);
 vec3 pigment=mix(vec3(.04,.37,.94),vec3(.98,.35,.074),smoothstep(.26,.79,fb(u*1.2+small)));
 float striation=pow(.5+.5*sin(53.*curl+24.*shear+21.*slope.x),11.);
 col+=mix(blue,pigment,.61)*(.055+.44*stretch)*(.31+.98*gust)*(.05+.94*path+.47*bell(p.x*2.8))*(.84*hair+.74*liquid+.41*striation+.34*pow(j,3.));
 col+=ice*pow(max(0.,1.-abs(shear-.52)*5.),9.)*(.06+.65*liquid)*stretch;
 col+=ice*gust*gust*pow(capillary,7.)*(.035+.42*stretch);
 col+=red*bell((p.x+.17+.044*sin(d*16.)+.025*curl)*38.)*(.038+.49*liquid+.17*striation)*stretch;
 float hot=glow((p.x+.205+.045*sin(d*11.))*29.);
 vec3 band=mix(blue,vec3(1.,.20,.09),hot);
 float drift=sin(31.*p.x+3.*j+21.*d+3.*j2+2.2*ring);
 float gleam=glow((p.x-center.x+.15*slope.x)/(radius*.5+.09*d));
 col+=band*(.012+.29*current+.16*gleam)*(.28+j2)*(.096+.23*caustic+.47*pow(.5+.5*drift,8.));
 col+=mix(blue,ice,.55+.45*sin(8.*p.x))*caustic*(.36+.94*gleam+.43*j)*smoothstep(.01,.08,d);
 col+=glow((sampleAt.y-.009)*48.)*(.1+current)*blue;
 col+=ice*pow(max(0.,1.-abs(drift)),5.)*current*(.025+.21*stretch)*j;
 col+=mix(red,gold,j)*pow(j2,6.)*(.23+hot)*current;
 return col;
}
void main(){
 vec2 p=vec2((gl_FragCoord.x-.5*res.x)/res.y,gl_FragCoord.y/res.y-.582);
 slow=t*.395;
 center=vec2(min(.212*res.x/res.y,.263),.213);
 radius=clamp(.087*res.x/res.y,.063,.105);
 vec3 col=p.y>0.?coast(p):water(p);
 frag=vec4(col+(.012+.022*col.b)*(h(gl_FragCoord.xy)-.5),1.);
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
 }
 init();canvas.addEventListener('webglcontextrestored',init)
 return {draw(ctx,w,h,t){
  const density=Math.min(4608/Math.max(w,h),Math.max(1,ctx.getTransform().a))
  const W=Math.round(w*density),H=Math.round(h*density)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  gl.viewport(0,0,W,H);gl.uniform2f(u[0],W,H);gl.uniform1f(u[1],t);gl.drawArrays(gl.TRIANGLES,0,3)
  ctx.drawImage(canvas,0,0,w,h)
  const a=w/h
  return {x:w*.5+Math.min(w*.212,h*.263),y:h*.205,color:'#dbedff',pulse:t%6}
 },dispose(){canvas.removeEventListener('webglcontextrestored',init);gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
