// XIII · Imprint. The source never reaches a texture. Instead, resolve the tiny
// strokes into coloured samples. Each sample carries its own release, address,
// and arrival, and the whole portrait can vacate its resting coordinates.
function resolve(img){
 const c=document.createElement("canvas"),w=c.width=img.width,h=c.height=img.height;
 const ctx=c.getContext("2d");ctx.drawImage(img,0,0);
 const a=ctx.getImageData(0,0,w,h).data;
 let seed=326027;
 const unit=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const dim=new Uint8Array(w*h);
 let count=0;
 for(let i=0;i<w*h;i++){
  const b=Math.max(a[i*4],a[i*4+1],a[i*4+2]);if(b<13)continue;
  dim[i]=b;count++;
 }
 let arr=new Float32Array(count*9),n=0,m=0;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const G=(x,y)=>Math.exp(-x*x-y*y);
 const field=new Float32Array(256*256).map(unit);
 function bilinear(x,y){
  let u=~~x,v=~~y;x-=u;y-=v;let j=u+256*v;
  return (field[j]*(1-x)+field[j+1]*x)*(1-y)+(field[j+256]*(1-x)+field[j+257]*x)*y;
 }
 function fbm(x,y){
  return bilinear(x/134,y/134)*.47+bilinear(x/49,y/49)*.33+bilinear(x/17,y/17)*.145+bilinear(x/7,y/7)*.055;
 }
 for(let i=0;i<w*h;i++){
  let b=dim[i];if(!b)continue;
  let x=i%w+.5,y=Math.floor(i/w)+.5;
  // Stochastic thinning in the black reserve only. Keep the full warm/cold substructure.
  const keep=.24+.76*clamp((b-20)/109);
  if(unit()>keep)continue;
  const right=G((x-536)/153,(y-402)/72);
  const left=G((x-169)/77,(y-476)/98);
  const lips=G((x-301)/143,(y-761)/86);
  const features=Math.max(right,left*.54,lips*.7);
  const Q=fbm(x,y),R=fbm(y+322,x+17);
  let sn=unit(),zr=unit();
  // The right cheek sheds first. A trace of the eyelid remains after the mouth.
  let release=1.32+4.37*(1-x/896)+2.14*G((x-363)/432,(y-505)/441)+
   1.12*Math.sin(x*.008+y*.007)+2.64*(Q-.5)+1.48*(sn-.3)+4.12*features;
  let settle=16.5+3.4*(y/1344)+1.84*(1-x/896)+1.8*(R-.32)+1.34*(zr-.29);
  if(b<45)release-=.76*sn;
  release+=2.8*Math.pow(zr,11)-1.54*Math.pow(sn,8);
  let k=n*9;
  arr[k]=x;arr[k+1]=y;
  for(let j=0;j<3;j++)arr[k+2+j]=a[i*4+j]/255/keep;
  arr[k+5]=Math.min(12.9,Math.max(.22,release));arr[k+6]=settle;
  arr[k+7]=sn;arr[k+8]=zr;n++;
  if((x>651||x<98||y>954||y<108)&&b>97)m++;
 }
 if(!arr.every(Number.isFinite))throw Error('invalid grain timing');
 let seeds=new Float32Array(n*9),j=0;
 for(let i=0;i<n;i++){
  let k=i*9, x=arr[k],y=arr[k+1];
  if((x>651||x<98||y>954||y<108)&&Math.max(arr[k+2],arr[k+3],arr[k+4])>.47){
    for(let l=0;l<9;l++)seeds[j++]=arr[k+l]
  }
 }
 return [arr.slice(0,n*9),seeds.slice(0,Math.min(j,seeds.length))];
}
const common=`
precision highp float;
uniform vec2 span,center,node;
uniform float t,px,sec;
const float T=6.283185307;
const vec3 deep=vec3(.051,.14,.92), ice=vec3(.21,.51,1.), white=vec3(.92,.96,1.);
const vec3 gold=vec3(1.,.55,.18),ember=vec3(1.,.064,.019);
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float cut(float x,float a,float b){return 1.-smoothstep(a,b,x);}
float beat(float x,float n){return exp(n*(cos(x)-1.));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
const portrait=`#version 300 es
`+common+`
layout(location=0)in vec2 home;
layout(location=1)in vec3 tint;
layout(location=2)in vec4 timing;
uniform float outer;
out vec3 ink;
// Compose finite stretches and local rotations instead of displacing the whole face.
// Angular velocity falls as the square of the distance to each eddy.
vec2 gyre(vec2 p,vec2 c,float r,float angle){
 vec2 d=p-c;return c+rot(angle/(1.+dot(d,d)/(r*r)))*d;
}
vec2 carry(vec2 x,float a,float phase,float signum){
 float k=a*a;
 vec2 uv=x;
 uv.x+=a*(161.*sin(.0084*x.y+phase)+48.*cos(.031*x.y+.005*x.x));
 uv.y+=a*(137.*sin(.0061*uv.x-phase)+49.*sin(.024*uv.x+phase));
 uv=gyre(uv,vec2(633.+165.*a,484.),242.,7.1*a*signum);
 uv=gyre(uv,vec2(463.,913.-74.*a),224.,-8.4*a*signum);
 uv=gyre(uv,vec2(144.,383.),125.,5.6*a*signum);
 uv+=vec2(118.*cos(.014*uv.y+phase),93.*sin(.016*uv.x+.002*uv.y))*k;
 return uv;
}
void main(){
 float u=timing.z,v=timing.w;
 vec2 p=home;
 vec3 dye=tint;
 float light=.85;
 float mag=1.;
 vec2 d=home-vec2(454.,575.);
 if(outer<.5){

  float release=timing.x,arrive=timing.y;
  float peel=max(0.,sec-release);
  float fall=max(0.,arrive-sec);
  // Lost atoms pass outside the frame. A new population enters from above,
  // traces a different family of paths and comes to rest in the same arrangement.
  float spanTime=arrive-release;
  float seam=release+.56*spanTime;
  bool spent=sec<seam;
  float a=spent?smoothstep(0.,min(5.94,spanTime*.56),peel):smoothstep(0.,min(5.28,spanTime*.44),fall);
  float adv=a*(.89+.21*u);
  vec2 flow=home;
  if(a>0.){
   if(spent){
    float winding=.012*home.y+.002*home.x;
    float side=tanh((home.x-349.+144.*sin(winding))*.012);
    flow=carry(home,adv,t,1.);
    vec2 q=flow-vec2(472.,622.);
    float radius=max(45.,length(q));
    q=rot(adv*(.44+.84*v))*q;
    float s=.86+.39*u;
    flow+=adv*q*(518.+132.*u)/radius+vec2(934.*side,-342.+299.*sin(.013*home.x+t))*sq(adv)*s;
    flow+=vec2(u-.5,v-.5)*(24.*a+208.*sq(a));
   }else{
    flow=carry(home,adv,2.8+t,-1.);
    float current=sin(home.x*.007+home.y*.002+1.7);
    flow+=vec2(623.*current,-1280.+134.*sin(.008*home.x))*adv*(.17+.83*adv);
    flow+=vec2(u-.5,v-.5)*(14.*a+126.*sq(a));
   }
  }
  p=flow;
  float flex=sin(2.*t+home.y*.012+home.x*.009);
  p+=vec2(.11*cos(3.*t+home.x*.011),.18*flex);
  mag=1.+.36*a+1.34*a*pow(v,5.);
  float sheen=beat(3.*t-.011*home.y+.004*home.x,11.);
  light=(.77+.082*flex+.119*sheen+.096*sin(t*3.+T*v))*cut(a,.33,.993);
  light*=1.+.65*bell((a-.052)*14.);
  float edge=min(min(home.x,896.-home.x),min(home.y,1344.-home.y));
  light*=smoothstep(0.,29.,edge);
  float edgeNoise=24.*sin(home.x*.042)+73.*sin(home.x*.009+1.7)+76.*(v-.5);
  light*=cut(home.y,1211.+min(edgeNoise,0.),1344.+min(edgeNoise,0.));
  // The final rows unravel at different distances, never a straight cut.
  float free=smoothstep(1145.,1354.,home.y+max(0.,edgeNoise));
  p+=free*vec2(13.*sin(2.*t+home.y*.016)+13.*(v-.5),9.*sin(t+home.x*.021)+18.*(u-.5));
  dye=mix(dye,dye*vec3(1.36,.94,.76),a*.52);
 }else{
  // Peripheral material circulates between cycles. The two tails use different
  // characteristic lengths. Distinct grain clocks avoid any reset at the cut.
  float side=(home.x+77.*sin(.008*home.y))>407.?1.:-1.;
  float k=fract(u+t/T);
  vec2 root=vec2(436.+side*(249.+.096*home.y),home.y);
  float wind=.0048*home.y+side*.44;
  float arch=sin(6.93*k+t+wind);
  p=root+vec2(side*(1540.*k+117.*sin(.006*home.y+t)),214.*arch+132.*sin(14.*k+wind*4.+2.*t));
  p=gyre(p,vec2(446.+side*775.,512.+118.*sin(t)),235.,5.27*side*sin(t-.7));
  p.y+=(v-.5)*56.+87.*sin(11.*k+3.*wind+t)+29.*sin(p.x*.014+2.*t+side);
  p.x+=62.*cos(p.y*.013+side+t);
  light=.84*pow(v,1.28)*smoothstep(.0,.113,k)*cut(k,.48,.98);
  dye=mix(tint*vec3(.59,.88,1.31),tint.bgr*vec3(1.28,.71,.43),.44+.29*side+.23*sin(t*2.+wind+.8));
  if(home.y>1019.){
   float phi=home.x*.015+t+.36*wind;
   float h=k*714.;
   p=vec2(home.x+42.*sin(phi+3.*k)+33.*k*cos(7.*k+wind)+.92*(home.x-441.)*k,
          home.y+58.*sin(phi)+h);
   light*=.84*cut(k,.28,.87)*(.21+.79*cut(sec,4.,7.)+.79*smoothstep(18.,22.,sec));
   p.x+=93.*sin(t+3.*wind+k*6.)*k;
  }else if(home.y<132.){
   // Wind gathers slowly above the brow, immersed into the same celestial realm.
   float sh=home.x/896.;
   p.x=home.x+142.*sin(2.*t+sh*1.87+k*7.4)+287.*k*sin(sh*T);
   p.y=124.-k*793.+48.*sin(sh*18.+t+5.*k)+v*41.;
   light*=.47*cut(k,.15,.83);
  }else if(v<.44){
   // Collimated pressure fronts extend beyond the immediate wake.
   float phase=floor(home.y*.054);
   float beam=sin(phase*1.66+t*.0);
   float windward=.15+.85*k;
   p=vec2(449.+side*(310.+k*1640.), 516.+(home.y-523.)*.71);
   p.y+=windward*(187.*sin(1.43+t*2.+5.8*k+.0013*home.y)+63.*cos(beam+12.*k+t)+115.*beam);
   p=gyre(p,vec2(446.+side*819.,704.),208.,5.12*side*sin(t-2.4));
   p.y+=6.*(v-.18)+9.*sin(.014*p.x+1.42+t);
   p.x+=42.*sin(p.y*.008+t+side*.32);
   dye*=mix(vec3(.38,.74,1.18),vec3(1.5,.69,.23),.5+.5*side);
   light=.24*smoothstep(.0,.138,k)*cut(k,.42,.91)*(.51+.49*sin(phase*.96+t));
  }
  mag=1.+v*1.39;
 }
 float dia=max(1.43,1.90*px*mag);
 // Conserve sample energy at small resolutions. Avoid blowing out the brow.
 float coverage=sq(px*mag/dia)*3.17;
 gl_PointSize=dia;
 ink=dye*light*coverage;
 gl_Position=vec4((p-center)/span*vec2(2.,-2.),0.,1.);
}`;
const grainFS=`#version 300 es
precision highp float;
in vec3 ink;
out vec4 frag;
void main(){
 vec2 v=gl_PointCoord*2.-1.;
 frag=vec4(ink*exp(-2.33*dot(v,v)),0.);
}`;
const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment=`#version 300 es
`+common+`
uniform sampler2D grain;
in vec2 uv;
out vec4 frag;
float noise(vec2 x){return textureLod(grain,x/256.,0.).x;}
float fbm(vec2 x){return .55*noise(x)+.26*noise(x*2.17)+.14*noise(x*4.8)+.05*noise(x*12.21);}
float glint(vec2 p,float l){
 return 1./(1.+dot(p,p)/sq(l))+.24*bell(p.x/l*.16)*bell(1.4*p.y/l);
}
float star(vec2 p,float scale){
 vec2 q=p/scale,i=floor(q);
 vec4 h=textureLod(grain,(i+.5)/256.,0.);
 vec2 d=(fract(q)-h.xy*.81-.094)*scale;
 return pow(h.z,6.)*(.71+.27*cos(h.w*T+2.*t))*glint(d,.62);
}
void main(){
 vec2 p=(uv-.5)*span+center;
 vec2 q=p-node;
 float voidPhase=beat(t-3.6,1.47);
 float boundary=smoothstep(260.,773.,abs(q.x));
 vec2 d=(p-vec2(448.,615.))*.0026;
 d.y+=sin(.91*d.x);
 float tid=fbm(d*2.+vec2(.41*cos(t),.28*sin(t)));
 d+=vec2(.81,.72)*tid;
 float veins=fbm(d*3.5);
 float grit=noise(p*.61);
 vec3 glow=mix(ice,ember,.44+.36*sin(d.x+tid));
 float power=bell((d.y-.06)*1.26)*boundary;
 vec3 light=glow*power*pow(veins,2.)*(.34+.23*grit);
 light+=star(p,28.)*ice*.51+star(p,76.)*vec3(1.,.79,.6)*.89;
 light+=vec3(.003,.006,.014)+vec3(.030,.068,.27)*pow(grit,13.)*(.1+.69*power);
 light*=.17+.83*boundary;
 // Last bright trace, once a highlight on the closed eye.
 light+=mix(ice,gold,voidPhase)*glint(q,1.3+voidPhase*.9)*1.73;
 light+=glow*bell(length(q)*.027)*.136*voidPhase;
 frag=vec4(light,1.);
}`;

export default async function create(){
 const img=new Image();img.src=new URL('./material.webp',import.meta.url);
 await img.decode();
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 is required');
 let field,dust,noise,objects; const data=resolve(img);
 function program(v,f){
  let p=gl.createProgram();
  for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return {p,...Object.fromEntries(['span','center','t','px','sec','grain','node','outer'].map(k=>[k,gl.getUniformLocation(p,k)]))}
 }

 function setup(){
  let seed=3207;const unit=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  field=program(vertex,fragment);dust=program(portrait,grainFS);
  noise=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,noise);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from({length:4*256*256},()=>Math.floor(unit()*256)));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  objects=data.map((samples,i)=>{
   const mesh=gl.createVertexArray(),buff=gl.createBuffer();
   gl.bindVertexArray(mesh);gl.bindBuffer(gl.ARRAY_BUFFER,buff);gl.bufferData(gl.ARRAY_BUFFER,samples,gl.STATIC_DRAW);
   for(const [slot,n,start] of [[0,2,0],[1,3,8],[2,4,20]]){
    gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,n,gl.FLOAT,false,36,start)
   }
   return {mesh,buff,count:samples.length/9,i};
  });
  gl.bindVertexArray(null);
 }
 setup();canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',setup);
 function draw(ctx,w,h,t,portrait,travel=0){
  const sec=((t%24)+24)%24,a=sec*Math.PI/12,mat=ctx.getTransform();
  const zoom=Math.min(2440/Math.max(w,h),Math.max(1,mat.a)),W=Math.round(w*zoom),H=Math.round(h*zoom);
  if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
  const wide=Math.min(1,Math.max(0,(w/h-.81)/.8)),sy=Math.max(1344-120*wide,870*h/w),sx=sy*w/h,cx=433+wide*39,cy=648-23*wide,nx=543,ny=421;
  for(const u of [field,dust]){
   gl.useProgram(u.p);gl.uniform2f(u.span,sx,sy);gl.uniform2f(u.center,cx,cy);gl.uniform1f(u.t,a);gl.uniform1f(u.sec,sec);gl.uniform2f(u.node,nx,ny);gl.uniform1f(u.px,H/sy);
   if(u===field){
    gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.uniform1i(u.grain,0);gl.drawArrays(gl.TRIANGLES,0,3)
   }else{
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(const obj of objects){
     gl.bindVertexArray(obj.mesh);gl.uniform1f(u.outer,obj.i);gl.drawArrays(gl.POINTS,0,obj.count)
    }
   }
  }
  ctx.drawImage(canvas,0,0,w,h);
  return {x:w*(.5+(nx-cx)/sx),y:h*(.5+(ny-cy)/sy),pulse:t%6,color:'#ffbd78'}
 }
 return {draw,samples:objects.map(x=>x.count),dispose(){
  canvas.removeEventListener('webglcontextrestored',setup);
  for(const o of objects){gl.deleteVertexArray(o.mesh);gl.deleteBuffer(o.buff)}
  gl.deleteTexture(noise);gl.deleteProgram(field.p);gl.deleteProgram(dust.p);
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
