// XIV · Measure of Heat. Reconstruction from the submitted 1024² illustration.
// Only pigments and tangents enter the vertex buffer. No image is drawn into the scene.
// The interior of the vessel and original cascade are excised for a live set of paths.
function trace(image){
 const plate=document.createElement('canvas'),n=plate.width=plate.height=1024
 const scan=plate.getContext('2d',{willReadFrequently:true})
 scan.drawImage(image,0,0)
 const rgba=scan.getImageData(0,0,n,n).data

 const value=new Uint8Array(n*n)
 for(let i=0;i<value.length;i++)value[i]=Math.max(rgba[i*4],rgba[i*4+1],rgba[i*4+2])
 let seed=89734,k=0
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const G=(x,y)=>Math.exp(-x*x-y*y)
 const sat=x=>Math.min(1,Math.max(0,x))
 const smooth=x=>sat(x)**2*(3-2*sat(x))
 // Local luminance gradients resolve lashes and ridge tangents. Shadows
 // are sampled sparsely with inverse probability weighting.
 const data=new Float32Array((n*n+320000)*12)
 function dot(x,y,r,g,b,u,v,m,a,c,d){
  data[k++]=x;data[k++]=y;data[k++]=r;data[k++]=g;data[k++]=b
  data[k++]=u;data[k++]=v;data[k++]=rnd();data[k++]=m
  data[k++]=a;data[k++]=c;data[k++]=d
 }

 // Scissors follow the occluding fingers individually, leaving the top rim and both hands intact.
 scan.clearRect(0,0,n,n)
 scan.fill(new Path2D('M294 460 Q373 456 456 435 C551 449 623 583 700 716 Q605 689 493 721 L407 707 Q370 667 337 655 L311 678 L262 688 C417 609 375 491 294 460Z'))
 const mask=scan.getImageData(0,0,n,n).data
 // Tangent-aligned dabs retain the alternating hot and cold whorls at native resolution.
 for(let y=0;y<n;y++)for(let x=1;x<n-1;x++){
   const i=y*n+x,z=value[i],j=i*4
   const R=rgba[j],Gc=rgba[j+1],B=rgba[j+2]
   const chroma=z-Math.min(R,Gc,B)
   if(z<33&&chroma<17)continue
   const keep=.41+.59*smooth((z-25)/43)
   if(rnd()>keep)continue
   const ellipse=Math.hypot((x-304)/202,(y-395)/81)
   const inner=ellipse<1&&y<(464-.0009*(x-326)**2)
   const jet=mask[j+3]>30 && (B>R || z>125 || (y>548&&y<620))
   if(jet&&!(x>(447+(y-442)*1.4)&&y<503))continue
   const dx=value[i+1]-value[i-1],dy=value[Math.min(i+n,value.length-1)]-value[Math.max(0,i-n)],q=.55/Math.sqrt(2100+dx*dx+dy*dy)
   let w=1/(255*keep)
   if(inner)w*=.1+.9*smooth((ellipse-.938)/.062)
   if(x<44||x>978)w*=smooth(Math.min(x,n-x)/44)
   if(y<42)w*=.79+.21*smooth(y/42)
   const r=Math.max(0,R-15)*w,g=Math.max(0,Gc-14)*w,b=Math.max(0,B-13)*w
   const wave=smooth((y-808)/128)*smooth((806-x)/116)
   const eye=G((x-619)/73,(y-274)/57)
   const heat=G((x-487)/203,(y-718)/62)
   dot(x+.5,y+.5,r,g,b,dy*q,-dx*q,0,wave,eye,heat)
   // On tall screens the glabella dissolves into the filaments above the crop,
   // and the reflected spectrum continues through the lower water.
   if(y<147){
    const d=y+1, fade=smooth((147-d)/142)
    const c=fade*(1-.76*smooth(d/82))
    const shift=1.6*Math.sin(.14*y+.04*x)+.32*d
    const drift=y*.82*rnd()
    dot(x+shift+drift,.14-d*(1+.22*rnd()),r*c,g*c,b*c,dy*q,dx*q,0,0,0,0)
   }
   if(y>821){
    const d=1024-y, c=smooth((y-821)/184)*.95
    dot(x+Math.sin(d*.28)*d*.66+rnd()*.062*d,1023.5+d*1.06,r*c,g*c,b*c,dy*q,dx*q,0,.98,0,0)
   }
 }
 const marks=k/12
 for(let i=0;i<39600;i++){
   const a=rnd(),s=rnd(),e=(1-s)**1.4*(.12+.53*rnd())
   const x=416.+a*162+175*s+Math.sin(12*a+6*s)*s*68+(rnd()+rnd()-1)*(42+237*s)
   dot(x,12-(s*338)+rnd()*4,e*.19,e*.49,e,.22,-.17,0,0,0,0)
 }
 // Separate motes and caustics share a cubic centreline for each thread.
 for(let j=0;j<33;j++){
   const lane=j/32, count=Math.round(41+16*lane)
   const hot=[1,5,12,16,23,28,31].includes(j),key=j===16||j===12
   for(let i=0;i<count;i++){
     const silk=key?1.:0., l=.76+.42*rnd()
     const tint=hot&&rnd()>.49?[1,.18,.09]:[.14+.35*rnd(),.37+.53*rnd(),1]
     dot(lane,i/count,...tint,.08,.09,1,l,count,silk)
   }
   for(let i=0;i<117;i++)dot(lane,rnd(),.21,.55,1,.08,.09,2,rnd(),count,hot?1:0)
 }
 // A shallow parabolic bowl of circulating dots, each orbit with its own velocity.
 for(let j=0;j<22;j++){
   const radius=(j+1)/22,count=Math.round(13+190*radius)
   for(let i=0;i<count;i++){
     const heat=rnd()
     dot(radius,i/count,...(heat>.78?[1,.12,.084]:[.16+.33*rnd(),.4+.54*rnd(),1]),.14,-.05,3,j,heat,count)
   }
 }
 // The suspended drops and contact caustics have their own subpixel cores.
 for(let j=0;j<3840;j++)dot(rnd(),rnd(),.11,.31,1,.13,.22,4,rnd(),rnd(),rnd())
 // Beyond the silhouette: a cold current through a warm one, meeting in the reflecting pool.
 for(let i=0;i<133000;i++){
   const side=rnd()<.52?-1:1, strand=Math.floor(77*rnd()), a=strand/76
   const d=rnd()**4, e=(.17+.79*rnd()**3)*(1-.69*d)
   const warm=rnd()<(side<0?.13:.8)
   dot(side,rnd(),e*(warm?1:.09),e*(warm?.2:.49),e*(warm?.07:1),.28,.14,5,a,(rnd()-.5)*d,rnd())
 }
 for(let i=0;i<39800;i++){
   const e=.075+.65*rnd()**8
   dot(rnd(),rnd(),e*(rnd()>.5?.21:1),.58*e,e,.2,0,6,rnd(),rnd(),rnd())
 }
 return {marks,vertices:data.slice(0,k)}
}
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec2 home;
layout(location=1) in vec3 rgb;
layout(location=2) in vec3 pen;
layout(location=3) in vec4 anatomy;
uniform vec2 span;
uniform float scale,t;
uniform vec4 event;
out vec3 light;
out vec2 tangent;
const float tau=6.283185307;
float sq(float a){return a*a;}
float G(float a){return exp(-a*a);}
float crest(float a,float sharpness){return exp(sharpness*(cos(a)-1.));}

vec2 origin(float lane){return vec2(300.+155.*lane,460.-20.*lane+4.*sin(lane*3.14159));}
vec2 palm(float u){
  float y=684.+37.*smoothstep(.17,.49,u)-19.*smoothstep(.49,.86,u)+12.*smoothstep(.86,1.,u);
  y-=22.*G((u-.16)/.065);
  return vec2(267.+428.*u,y);
}
vec2 jet(float a,float v){
  float b=1.-v;
  vec2 q=origin(a), h=palm(a);
  vec2 c=mix(vec2(394.,507.),vec2(550.,472.),a);
  vec2 d=mix(vec2(414.,625.),vec2(620.,603.),a);
  vec2 p=b*b*b*q+3.*b*b*v*c+3.*b*v*v*d+v*v*v*h;
  // Fixed endpoints. A pulse broadens the sheet only in transit.
  p.x+=4.*v*b*(4.4*sin(t*3.-4.*v+2.*a)+1.75*sin(t*5.-11.*v+5.*a));
  return p;
}
vec2 water(vec2 p,float w){
 float z=(p.y-800.)*.004;
 float q=sin(p.y*.143-t*4.+p.x*.009)+.35*sin(p.y*.37-t*7.-p.x*.015);
 return p+w*vec2((7.+12.*z)*q,1.5*sin(p.x*.019+t*3.+p.y*.055));
}
void main(){
 vec2 p=home;
 float u=pen.z;
 float kind=anatomy.x;
 float energy=1.,size=1.;
 vec3 hue=rgb;
 tangent=pen.xy;
 float pulse=event.x;
 float contact=event.y;
 if(kind<.5){
   float reflection=anatomy.y,lid=anatomy.z,hand=anatomy.w;
   float breathe=sin(2.*t-.004*p.x);
   float face=smoothstep(510.,638.,p.x)*(1.-smoothstep(596.,700.,p.y));
   p+=face*vec2(.78,1.44)*breathe;
   p.y+=lid*(2.8*crest(t-2.41,57.)+1.32*crest(t-5.93,77.));
   float cheek=G((p.y-441.)/169.)*smoothstep(612.,860.,p.x);
   p+=cheek*vec2(2.3,.8)*sin(.027*p.y-3.*t);
   float rim=G((p.x-376.)/165.)*G((p.y-456.)/45.);
   float glaze=crest(.024*p.x+.013*p.y-4.*t,6.);
   float wave=sin(2.*t-.026*p.y-.013*p.x);
   energy=1.03+.086*wave+.064*sin(5.*t+tau*u);
   energy+=glaze*(.47*face+.51*hand+.17);
   hue+=vec3(.12,.4,.82)*(rim*pulse+contact*hand)*max(rgb.b,rgb.r);
   hue+=vec3(.36,.057,.025)*lid*(.6+wave*.4);
   p=water(p,reflection);
   energy*=1.+reflection*(.21*wave+.38*contact+.18*cos(6.*t-.12*p.y));
   size+=reflection*.26;
 }else if(kind<2.5){
   float a=p.x;
   float thread=anatomy.w;
   float turn=(kind<1.5?4.:6.);
   float v=fract(home.y+turn*t/tau+.042*sin(t*2.+a*1.3));
   float fade=smoothstep(0.,.023,v)*smoothstep(.0,.018,1.-v);
   float s=mix(v,v*v,.16);
   p=jet(a,s);
   float cresting=crest(t*3.-s*4.2-a*.55,3.);
   float warm=crest(t*2.-a*8.-s*4.,4.);
   vec2 axis=normalize(jet(a,s+.001)-p);
   tangent=axis*.29;
   if(kind<1.5){
     size=2.79+thread*.74+.37*cresting;
     hue=mix(hue,vec3(.48,.95,1.),cresting*.42);
     hue+=thread*vec3(.56,.38,.18);
     hue+=vec3(.67,.034,.01)*warm;
     energy=anatomy.y*(1.56+.38*cresting)*fade;
   }else{
     float amount=anatomy.y*anatomy.y;
     p+=vec2(axis.y,-axis.x)*(u-.5)*(1.+8.*amount);
     size=.72+amount;
     energy=(.14+.41*cresting)*fade;
     hue+=thread*vec3(.7,.038,.022);
   }
 }else if(kind<3.5){
   float r=p.x;
   float spin=home.y*tau+(r<.18?2.:1.)*t+.29*cos(r*5.)*sin(t*2.);
   float wave=sin(spin*3.-5.*t+13.*r);
   vec2 axis=vec2(cos(spin),sin(spin));
   p=vec2(343.-39.*r,447.-52.*r)+axis*vec2(195.,76.)*r;
   p.y+=r*(wave*1.62+sin(2.*t)*1.5);
   tangent=vec2(-axis.y,.39*axis.x)*.45;
   float margin=464.-.0009*sq(p.x-326.)-p.y;
   float glint=crest(2.*spin-4.*t+8.*r,6.);
   size=2.11+.59*glint;
   energy=smoothstep(-.7,2.,margin)*(.87+.58*glint+.15*wave);
   hue+=vec3(.32,.45,.43)*pulse*G((p.x-378.)/88.)*smoothstep(411.,447.,p.y);
 }else if(kind<4.5){
   float a=home.x;
   float v=fract(home.y+t*5./tau);
   float span=anatomy.z;
   bool source=anatomy.y<.5;
   p=source?origin(a):palm(a);
   p+=vec2(12.*v*(u-.5),-4.*v*(1.-v)*(4.+span*span*23.));
   hue=mix(vec3(.13,.51,1.),vec3(1.,.3,.116),step(.77,anatomy.w));
   energy=(source?pulse:contact)*.91*(1.-v)*(.4+u);
   size=.8+.8*u;
 }else if(kind<5.5){
   float side=home.x,a=anatomy.y,d=anatomy.z;
   float s=fract(home.y+t/tau);
   float swell=sin(7.*s+a*2.8+side+t);
   float z=18.*s+6.*a+.32*sin(2.*t);
   p.x=512.+side*(419.+s*1220.+54.*swell);
   p.y=(side<0.?358.:438.)+s*(side<0.?420.:-110.)+(a-.5)*(154.+537.*s);
   p.y+=s*(147.*sin(z*.39)+87.*cos(z*.82))+(25.+285.*s)*d;
   float glow=crest(z+side*t*2.,2.6);
   energy=1.69*smoothstep(.012,.22,s)*(1.-smoothstep(.69,1.,s))*(.16+.81*glow);
   size=1.32+.76*sq(u);
   if(anatomy.w>.7){
     p.y=967.+(a-.5)*253.+.11*(p.y-410.);
     p=water(p,1.);
     energy*=.8;
   }
 }else{
   p=vec2(512.,512.)+(home-.5)*vec2(3250.,1970.);
   p.y+=7.*sin(t+u*tau);
   float spread=smoothstep(281.,670.,length(p-vec2(510.,485.)));
   energy=(.08+.84*spread)*(.6+.38*sin(t*4.+u*tau));
   size=.61+1.29*u;
 }
 float dia=max(1.62,2.37*scale*size);
 gl_PointSize=dia;
 light=hue*energy*sq(scale/dia)*4.54*(kind<.5?1.:size*size);
 gl_Position=vec4((p-vec2(500.,520.))/span*vec2(2.,-2.),0.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 light;
in vec2 tangent;
out vec4 color;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 float h=dot(d,tangent);
 float area=dot(d,d)*(1.+dot(tangent,tangent))-1.82*h*h;
 color=vec4(light*exp(-3.62*area),0.);
}`;

export default async function create(){
 const img=new Image()
 img.src=new URL('./marks.png',import.meta.url)
 await img.decode()
 const {marks,vertices}=trace(img)
 const surface=document.createElement('canvas')
 const gl=surface.getContext('webgl2',{alpha:false,depth:false,antialias:false})
 if(!gl)throw Error('Measure of Heat requires WebGL2')
 let gpu,buf,loc
 function init(){
   gpu=gl.createProgram()
   for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
     const stage=gl.createShader(type)
     gl.shaderSource(stage,text)
     gl.compileShader(stage)
     if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage))
     gl.attachShader(gpu,stage)
     gl.deleteShader(stage)
   }
   gl.linkProgram(gpu)
   if(!gl.getProgramParameter(gpu,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(gpu))
   gl.useProgram(gpu)
   loc=Object.fromEntries(['span','scale','t','event'].map(key=>[key,gl.getUniformLocation(gpu,key)]))
   buf=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,buf)
   gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
   for(const [i,n,b] of [[0,2,0],[1,3,8],[2,3,20],[3,4,32]]){
     gl.enableVertexAttribArray(i)
     gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,b)
   }
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE)
   gl.clearColor(.036,.032,.047,1)
 }
 init()
 surface.addEventListener('webglcontextlost',event=>event.preventDefault())
 surface.addEventListener('webglcontextrestored',init)
 function draw(ctx,w,h,time){
   const t=(time%24)*Math.PI/12
   const zoom=Math.min(4608/Math.max(w,h),Math.max(1,ctx.getTransform().a))
   const W=Math.round(w*zoom),H=Math.round(h*zoom)
   if(W!==surface.width||H!==surface.height){surface.width=W;surface.height=H;gl.viewport(0,0,W,H)}
   const sy=Math.max(1016,757*h/w),sx=sy*w/h
   const beat=(p,n)=>Math.exp(n*(Math.cos(p)-1))
   const load=.27+.73*beat(t*3.-.27,3.)
   const fall=.33+.67*beat(t*3.-4.475,3.)
   const x=481,y=721
   gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform2f(loc.span,sx,sy)
   gl.uniform1f(loc.scale,H/sy)
   gl.uniform1f(loc.t,t)
   gl.uniform4f(loc.event,load,fall,x,y)
   gl.drawArrays(gl.POINTS,0,vertices.length/12)
   ctx.drawImage(surface,0,0,w,h)
   return {x:w*(.5+(x-500)/sx),y:h*(.5+(y-520)/sy),pulse:time%6,color:'#ff4338'}
 }
 return {draw,samples:[marks,vertices.length/12-marks],dispose(){
   surface.removeEventListener('webglcontextrestored',init)
   gl.deleteBuffer(buf)
   gl.deleteProgram(gpu)
   gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
