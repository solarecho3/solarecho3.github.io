// XIX · Aperture. Distances in units of the reference's square field of view.
// A periodic cellular basis sampled in spherical coordinates, with separate
// flows for overturning surface layers, fast spicules and the coronal canopy.
function basis(){
 let seed=191907
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const grid=32,side=1024
 const noise=new Uint8Array(256*256*4)
 for(let i=0;i<noise.length;i++)noise[i]=rand()*256
 const nodes=Array.from({length:grid*grid},()=>[.03+.94*rand(),.03+.94*rand(),.13*rand(),rand()])
 const cells=new Uint8Array(side*side*4)
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   let v=(y+.5)*grid/side,u=(x+.5)*grid/side,d=10,e=10,g=0,dx=0,dy=0
   for(let j=(v|0)-1;j<=(v|0)+1;j++)for(let i=(u|0)-1;i<=(u|0)+1;i++){
    const a=nodes[(j&31)*grid+(i&31)],X=u-i-a[0],Y=v-j-a[1],q=X*X+Y*Y-a[2]
    if(q<d){e=d;d=q;dx=X;dy=Y;g=a[3]}else if(q<e)e=q
   }
   const k=4*(y*side+x)
   cells[k]=Math.min(255,(e-d)*242)
   cells[k+1]=Math.max(0,Math.min(255,127.5+dx*116))
   cells[k+2]=Math.max(0,Math.min(255,127.5+dy*116))
   cells[k+3]=g*255
 }
 return [noise,cells]
}
const fs=`#version 300 es
precision highp float;
uniform sampler2D randomField, cells;
uniform vec2 res;
uniform vec3 framing;
uniform float t,attention;
out vec4 outColor;
const vec3 ice=vec3(.78,.92,1.), cobalt=vec3(.052,.32,1.), sky=vec3(.19,.59,1.);
const vec3 silver=vec3(1.04,1.01,1.), pearl=vec3(1.,.75,.57), blood=vec3(.96,.077,.032);
const vec2 origin=vec2(-.35168,1.70186);
const float rad=1.72509;
float px;
float sq(float x){return x*x;}
float gauss(float v){return exp(-v*v);}
float lamp(float x){return 1./(1.+x*x);}
vec4 rand(vec2 v){return textureLod(randomField,(v+.5)/256.,0.);}
vec4 ns(vec2 v){vec2 f=fract(v);return rand(floor(v)+f*f*(3.-2.*f));}
vec2 stream(vec2 v){return ns(v).rg-.5;}
float n(vec2 v){return ns(v).r;}
float fb(vec2 v){
 float s=0.,w=.55;
 for(int i=0;i<5;i++){
   s+=w*(n(v)-.5);
   w*=.53; v=mat2(1.65,1.29,-1.29,1.65)*v+63.;
 }
 return s;
}
vec4 granular(vec2 v){return texture(cells,v/32.);}
vec3 pointLight(vec2 q,float span){
 q/=span;
 float d=length(q);
 return silver*(3.*gauss(d)+.44*lamp(.45*d))+
        pearl*(.19*lamp(d*.13)+.54*lamp(q.y*4.)*gauss(q.x*.13))+
        cobalt*(.11*lamp(d*.045)+.29*lamp(q.x*4.)*gauss(q.y*.19));
}
// Curvilinear magnetic flux tubes. Many fine filaments share two footpoints,
// each with a different apex altitude, inclination and plasma transport speed.
float arches(vec2 p,float spacing,float offset){
 float x=p.x/spacing+offset,y=p.y/spacing;
 float sum=0.;
 for(int i=-1;i<=1;i++){
   float k=floor(x)+float(i);
   vec4 r=rand(vec2(k,offset));
   float u=x-k-.23-.56*r.x, v=y+.038;
   float z=t*(.154+.19*r.x)+r.y*31.;
   float slant=mix(.54*(r.y-.5)+.17*sin(z),-.52,attention);
   float height=.41+.41*r.z+.077*sin(z+1.);
   vec2 local=vec2((u-v*slant)/(.25+.32*r.x),v/height);
   float dist=length(local);
   float arc=atan(local.y,local.x);
   float phase=arc*2.2-z;
   float drift=.019*sin(arc*3.+z)+.013*sin(arc*7.-z)*sin(arc);
   float shell=dist+drift-1.;
   float strand=fb(vec2(arc*4.-z,shell*52.-z*.32));
   float fil=gauss((strand+.06)*9.)*.55+gauss((strand-.13)*18.)*.63;
   float cloud=.16+.84*sq(n(vec2(phase,11.*r.z+1.7*shell)));
   sum+=(.44*fil*gauss(shell*3.7)+.69*gauss((shell+strand*.034)*77.)+.32*gauss((shell+.069+strand*.033)*83.)+.069*gauss(shell*2.3))*cloud*(.55+.6*r.w);
 }
 return sum;
}
vec3 corona(float arc,float height){
 vec2 p=vec2(arc,height);
 float depth=max(0.,height);
 float haze=fb(vec2(arc*6.,height*1.7-.084*t)+stream(p*17.));
 float finger=n(vec2(arc*365.+height*33.+haze,height*7.-t*.43));
 float ray=fb(vec2(arc*130.+.36*finger,height*7.-t*.14));
 float jet=n(vec2(arc*1110.+.92*ray+height*60.,height*14.-t*1.42));
 float plume=exp(-depth*(34.+32.*ray-16.*haze));
 vec3 col=vec3(.004,.009,.023)+vec3(.017,.044,.088)*exp(-depth*4.)*(1.+1.75*haze);
 col+=sky*exp(-depth*7.)*(.06+.10*haze+.075*ray+.032*finger);
 col+=mix(ice,pearl,.56)*plume*(.197+.48*ray+.16*finger+sq(jet)*.21);
 col+=ice*exp(-depth*123.)*sq(jet)*1.7;
 vec2 a=p+stream(p*28.+vec2(-.05*t,.13*t))*.002+stream(p*87.-.25*t)*.00082;
 float filament=arches(a,.27,79.)*1.03;
 if(height<.19)filament+=arches(a,.119,14.)*1.91*(1.-smoothstep(.135,.19,height));
 if(height<.085)filament+=arches(a,.049,47.)*1.25*(1.-smoothstep(.06,.085,height));
 col+=mix(sky,ice,.61)*filament*(1.+attention*.77)*(.72+jet*.6);
 return col;
}
vec3 granules(vec4 pit,float body,float strength,float heat,float boil){
 vec2 g=(pit.gb-.5)*2.2;
 float l=length(g);
 float s=max(.0,min(pit.r*1.12,.18+(.45-l)*.89+.125*(pit.a-.55)+boil*.055));
 float polarity=dot(g,vec2(.87,-.5))/max(.08,l);
 float depth=smoothstep(.17,.95,body);
 float core=smoothstep(.02,.58,s+.18*(1.-l));
 float light=clamp(.42+.59*polarity+.4*boil,0.,1.);
 float rim=gauss(s*9.)*(.13+.87*light);
 float plasma=.25*gauss(s*7.3)+.85*rim+.045*gauss(s*1.65);
 float bulk=.18+.26*depth+.29*pit.a+.26*boil;
 vec3 c=mix(vec3(.003,.01,.033),vec3(.113,.18,.259),bulk*strength);
 c+=cobalt*(.19*light*sq(l)+.084*light)*strength;
 c+=sky*(.23*gauss((l-.47)*4.3)*light)*strength;
 c*=.65+.53*depth+.58*pit.a;
 c+=cobalt*sq(light)*gauss((s-.21)*9.)*.22;
 c+=mix(ice,silver,heat)*plasma*(.5+.82*heat)*strength;
 c+=silver*pow(max(0.,body-.53),2.)*core*1.2;
 return c;
}
// Two unequal cell populations overturn along the sphere. The compressed
// radial coordinate resolves convection all the way up to the stellar limb.
vec3 star(float longitude,float d,vec2 p,out float border){
 float z=sqrt(max(0.,d*(2.*rad-d)));
 float colat=rad*asin(clamp(z/rad,0.,1.));
 vec2 s=vec2(longitude*(1.-.162*d),colat);
 float band=d-.113-.013*sin(7.*longitude);
 vec2 u=vec2(longitude,d);
 vec2 offset=stream(u*16.+vec2(.052*t,0.));
 float warble=fb(u*47.+offset*1.4-.19*t);
 float coronaFoam=fb(u*164.+.53*offset+.42*t);
 border=d+.016*(warble+.43*coronaFoam)+.014*n(u*84.+.14*t)+.01*offset.x;
 float fault=band+.023*warble+.008*coronaFoam;
 float ridge=gauss(fault*43.);
 // A tilted irregular umbra and the comb of hot fibrils around it.
 vec2 a=vec2(longitude-1.023,band-.007);
 a.x+=.005*sin(.19*t);
 vec2 spotCoord=a*vec2(19.2,53.);
 float bearing=atan(spotCoord.y,spotCoord.x);
 float orbit=length(spotCoord);
 float stria=fb(vec2(33.*bearing+orbit*3.2-.16*t,orbit*3.-.33*t));
 float spot=orbit+.28*warble+.14*stria+.086*sin(bearing*3.+t*.11)+.058*sin(7.*bearing-t*.31)
    +.088*fb(spotCoord*10.+.15*t);
 float penumbra=gauss((spot-.82)*2.);
 float flow=fb(vec2(longitude*4.1,d*10.)+offset*.43+vec2(-.07*t,.02*t));
 float rise=fb(s*6.3+.45*stream(s*9.2)+vec2(.023*t,-.063*t));
 vec2 eddy=stream(s*15.3+vec2(-.044*t,.125*t)+4.*rise);
 vec2 drift=.018*offset+.009*eddy+.0032*stream(s*50.4+eddy*1.4-.28*t);
 s+=vec2(.0028*t,0.)+drift;
 s.x+=.02*rise+.029*ridge+.024*penumbra;
 s.y+=.023*flow+.009*warble+.001*coronaFoam;
 vec4 b=granular(s*25.2);
 vec4 m=granular(s*68.2+eddy*.17);
 vec4 f=granular(s*119.+drift*36.);
 float fractal=fb(s*179.+.21*t);
 float life=.5+.5*sin(6.283*b.a+.56*t+rise*4.);
 float dark=clamp(.52+1.24*flow+rise*.86-.21*life,0.,1.);
 float heat=clamp(.61+rise*1.2+.47*flow+.33*ridge,0.,1.);
 float shade=clamp(.45+heat*.86+.5*warble,.14,1.2);
 vec3 c=granules(b,dark,shade,heat,warble);
 vec3 k=granules(m,heat,shade,heat,fractal);
 float cluster=smoothstep(.26,.62,life*.5+rise*.73+.56*b.r);
 c=mix(k,c,.054+.93*cluster);
 c+=mix(cobalt,ice,.61)*.184*gauss(f.r*9.)*(1.+fractal)*(.22+heat);
 c+=silver*gauss(f.r*16.)*sq(m.r)*sq(heat)*.52;
 c*=.81+1.14*fractal+.56*warble;
 c+=ice*(.015+.035*heat)*(.64+fb(p*319.));
 // Bright shear zones run parallel to the granulation layer.
 float ribbon=fb(vec2(longitude*17.-t*.23,band*206.+8.*warble)+2.*eddy);
 float crack=ridge*(.12+1.29*gauss((ribbon+.058)*16.)+.59*ribbon)*(.53+warble+.43*heat);
 c+=mix(ice,silver,.75)*crack*(.84+.88*heat);
 c+=cobalt*.165*ridge;
 c+=blood*.45*gauss((ribbon-.3)*14.)*gauss((fault+.036)*76.);
 c*=.8+.21*heat;
 float fibrils=.04+.8*stria+.36*gauss(14.*stria);
 c=mix(c,ice*(.17+fibrils)+.27*cobalt,.77*penumbra);
 c+=silver*gauss((spot-.58)*14.)*(.49+.7*stria+attention+.34*sin(3.*bearing));
 c=mix(vec3(.002,.004,.011)+vec3(.28,.073,.03)*(.5+stria)*gauss((spot-.4)*14.),c,smoothstep(.37,.61,spot));
 c+=ice*gauss(d*52.)*(.36+.65*coronaFoam+.58*ribbon);
 float glow=gauss((p.x-.374)*7.)*gauss((p.y-.795)*8.);
 c+=silver*glow*.345*(1.+.33*fractal+.61*warble);
 return c;
}
// The ridge and human are authored contour geometry. No reference image is
// composited into this scene. One source unit corresponds to 1024 landmarks.
float crest(float x){
 float t0=max(0.,x-.36);
 float ridgeX=x>=0.?x:.13*tanh(x/.13);
 return .730+.043*(1.-exp(-7.1*ridgeX))+.042*x+
 .147*t0+.79*t0*t0+.047*smoothstep(.56,.71,x)+.004*sin(14.*x);
}
float segment(vec2 p,vec2 a,vec2 b,float r,float h){
 vec2 l=b-a;
 float f=clamp(dot(p-a,l)/dot(l,l),0.,1.);
 return length(p-(a+l*f))-mix(r,h,f);
}
vec3 ground(vec2 p,vec3 sun){
 float x=p.x;
 float base=crest(x);
 float alt=p.y-base;
 if(alt<-.062)return sun;
 float r=abs(x-.375);
 float rough=fb(vec2(x*362.,alt*1461.));
 float jag=(.0028*rough+.004*fb(vec2(x*168.,8.4)))*smoothstep(.004,.045,r);
 float h=alt-jag;
 float cold=exp(-max(0.,h)*47.);
 vec2 q=vec2(x*279.,alt*1281.-rough*1.47);
 float gravel=fb(q*1.73)+.38*fb(q*.17+rough);
 float pool=gauss((x-.447)*5.9);
 float diffuse=.35+.79*pool+.38*attention;
 float light=clamp(.35+gravel*1.91+.96*rough+1.76*cold-1.,0.,2.);
 vec3 rock=vec3(.006,.004,.008)+vec3(.012,.008,.009)*(.5+gravel)+ice*sq(max(0.,gravel-.28))*.94;
 rock+=mix(ice,pearl,.16)*light*light*diffuse*(.028+1.54*pool)*cold;
 float shadow=x-.375+min(alt,.04)*4.27;
 rock*=1.-.96*gauss(shadow/(.0057+abs(alt)*.22))*smoothstep(-.001,.001,alt);
 vec3 col=mix(sun,rock,smoothstep(-px,px,h));
 if(r<.036){
  // An aperture in the plasma. The arch, shoulders and train are the
  // same family of open contours, with the light visible through their gaps.
  vec2 a=vec2(x-.375,alt+.0405)*942.;
  float y=a.y, u=clamp((y-7.)/31.,0.,1.);
  float softness=max(.12,px*650.);
  float pull=sin(t*.61+.57*sin(t*.4));
  float lean=.92*sin(u*4.6+.26*pull)-.66+pull*.47;
  float mantle=1.3+3.8*gauss((y-11.)/5.2)+2.45*u+3.15*pow(u,4.);
  float arc=(a.x-lean)/mantle;
  float edge=1.-smoothstep(-softness,softness,(abs(arc)-1.)*mantle);
  float open=smoothstep(4.9,10.,y)*smoothstep(11.,35.,y)*.93;
  vec3 night=vec3(.003,.006,.019);
  float fabric=edge*smoothstep(4.,8.4,y)*(1.-smoothstep(37.,40.,y));
  col=mix(col,night,fabric*(1.-open*.76));
  for(int i=0;i<23;i++){
    float id=float(i)/22.,k=id*2.-1.;
    float theta=4.5*k+5.*u+.27*sin(t*.69+k);
    float endcap=sin(1.4+u*3.14)*sin(t*.45+.6)*u;
    float path=lean+k*mantle*(1.+.33*u*sin(theta))+.68*sin(theta)+endcap;
    path+=u*u*u*(1.87*pull-5.5*sq(id));
    float thread=gauss((a.x-path)/(.11+.47*softness));
    float m=smoothstep(4.1+id*2.,8.,y)*(1.-smoothstep(36.-1.5*sin(8.*k),40.,y));
    float wave=gauss((fract(.05*y+.102*t+.77*id)-.5)*13.);
    float tint=sq(k)*(.21+.69*wave);
    col=mix(col,night,m*thread*.80);
    col+=mix(ice,vec3(1.,.45,.22),smoothstep(.4,1.,k))*m*thread*(.021+tint*.61);
  }
  vec2 crown=a-vec2(.06,3.);
  float ring=length(crown*vec2(1.,.86));
  col=mix(col,night,1.-smoothstep(2.1-softness,2.1+softness,ring));
  col+=ice*gauss((ring-2.9)/(.16+.23*softness))*smoothstep(-1.3,1.,crown.x)*.79;
  float axis=gauss((a.x-.23)/(.086+.21*softness))*smoothstep(6.,10.,y)*(1.-smoothstep(18.,32.,y));
  col+=mix(ice,pearl,attention)*axis*(.35+.47*attention);
  col+=pointLight(a-vec2(1.84,3.2),.32+.18*attention)*(.18+.38*attention);
 }
 return col;
}
void main(){
 px=framing.z/res.y;
 vec2 p=(vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)-framing.xy*res)*px+vec2(.375,crest(.375));
 vec2 dir=p-origin;
 float lon=rad*atan(dir.x,-dir.y);
 float depth=rad-length(dir);
 vec3 c;
 float edge=depth;
 if(depth<.022)c=corona(lon,-depth);
 if(depth>-.03){
  vec3 s=star(lon,depth,p,edge);
  if(depth>=.022)c=s;
  else c=mix(c,s,smoothstep(-.002,.002,edge));
 }
 c+=pointLight(p-vec2(.573,.510),.00381+.00077*sin(t*.71))*(.84+.23*sin(t*.94)+.32*attention);
 c+=pearl*.15*lamp(length(p-vec2(.601,.478))/.006);
 c=ground(p,c);
 c=max(c,vec3(0.));
 c=1.-exp(-1.58*pow(c,vec3(1.06)));
 float grain=rand(floor(gl_FragCoord.xy)).b-.5;
 outColor=vec4(c+(.021+.087*sqrt(c.b))*grain,1.);
}`;
export default async function create(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
 if(!gl)throw Error('WebGL2 is required')
 const maps=basis()
 let program,U
 function init(){
  program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}'],[gl.FRAGMENT_SHADER,fs]]){
    const obj=gl.createShader(type)
    gl.shaderSource(obj,src);gl.compileShader(obj)
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
    gl.attachShader(program,obj);gl.deleteShader(obj)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  maps.forEach((data,i)=>{
   const dim=Math.sqrt(data.length/4)
   gl.activeTexture(gl.TEXTURE0+i)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,dim,dim,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
   if(i)gl.generateMipmap(gl.TEXTURE_2D)
   gl.uniform1i(gl.getUniformLocation(program,i?'cells':'randomField'),i)
  })
  U=['res','framing','t','attention'].map(k=>gl.getUniformLocation(program,k))
 }
 init();canvas.addEventListener('webglcontextrestored',init)
 return {draw(ctx,w,h,t){
   const aspect=w/h,k=Math.min(1,Math.max(0,(aspect-.53)/1.20))
   const inset=Math.max(0,Math.min(.16,103/Math.max(320,innerHeight)-.098))
   const x=.39+.011*k,y=.841+.049*k-inset,span=.946-.345*k+.88*k*inset
   const density=Math.min(4608/Math.max(w,h),Math.max(1,ctx.getTransform().a))
   const W=Math.round(w*density),H=Math.round(h*density)
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   const focus=Math.exp(-Math.pow((t%31-14.6)/1.55,4))
   gl.viewport(0,0,W,H)
   gl.uniform2f(U[0],W,H);gl.uniform3f(U[1],x,y,span)
   gl.uniform1f(U[2],t);gl.uniform1f(U[3],focus)
   gl.drawArrays(gl.TRIANGLES,0,3)
   ctx.drawImage(canvas,0,0,w,h)
   return {x:x*w+.00195*h/span,y:y*h-.0371*h/span,color:'#cee7ff',pulse:t%6}
 },dispose(){canvas.removeEventListener('webglcontextrestored',init);gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
