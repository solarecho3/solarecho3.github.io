// XV · The Devil / Pressure. Reconstruct the luminous micrograph once.
// Every retained mark carries a gradient tangent and an anatomical address.
// No source image, framebuffer history, or recording is sampled by the GPU.
function trace(image){
 const plate=document.createElement('canvas'),n=plate.width=plate.height=1024
 const scan=plate.getContext('2d')
 scan.drawImage(image,0,0)
 const rgba=scan.getImageData(0,0,n,n).data
 plate.width=plate.height=1
 const value=new Uint8Array(n*n)
 for(let i=0;i<value.length;i++)value[i]=Math.max(rgba[i*4],rgba[i*4+1],rgba[i*4+2])
 let seed=89734,k=0
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const G=(x,y)=>Math.exp(-x*x-y*y)
 const sat=x=>Math.min(1,Math.max(0,x))
 const smooth=x=>sat(x)**2*(3-2*sat(x))
 // Local luminance gradients resolve lashes and ridge tangents. Shadows
 // are sampled sparsely with inverse probability weighting.
 const data=new Float32Array((n*n+112000)*12)
 function dot(x,y,r,g,b,u,v,m,a,c,d){
  data[k++]=x;data[k++]=y;data[k++]=r;data[k++]=g;data[k++]=b
  data[k++]=u;data[k++]=v;data[k++]=rnd();data[k++]=m
  data[k++]=a;data[k++]=c;data[k++]=d
 }
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const i=y*n+x,z=value[i],keep=.22+.78*smooth((z-19)/52)
   if(z<13||rnd()>keep)continue
   const j=i*4, R=rgba[j], B=rgba[j+2], Gc=rgba[j+1]
   const edge=Math.min(x,n-x)
   const w=smooth((edge+11-17*rnd())/116)/(255*keep)
   const r=Math.max(0,R-7)*w,g=Math.max(0,Gc-6)*w,b=Math.max(0,B-6)*w
   const dx=value[i+1]-value[i-1],dy=value[i+n]-value[i-n],q=.51/Math.sqrt(3100+dx*dx+dy*dy)
   const bead=Math.hypot(x-520,y-379)<16.1
   const reflection=Math.hypot((x-530)*.83,y-284)<4.7
   const ring=G((x-520)/137,(y-480)/103)
   const lash=G((x-520)/150,(y-288)/60)
   const brow=G((x-438)/248,(y-87)/84)
   const fingerprint=smooth((y-364)/68)*smooth((y-x*.71-1)/72)*G((x-y*.65-239)/225,0)
   const hand=smooth((y-739-Math.max(0,Math.abs(x-513)-151)*.35)/80)
   // Sample a collar of exposed skin. The moving bead and its catchlight
   // retain their original marks. Neither is an input to the surface beneath.
   const behind=Math.hypot(x-520,y-379)
   if(behind<30||reflection){
     const cx=reflection?530:520,cy=reflection?284:379
     let R0=0,G0=0,B0=0,total=0
     for(let j=0;j<40;j++){
       const a=j*2.39996323,rad=reflection?7+(j%3):22+(j%8)
       const X=cx+Math.round(rad*Math.cos(a)),Y=cy+Math.round(rad*Math.sin(a))
       const index=4*(Y*n+X)
       const weight=Math.exp(-((X-x)**2+(Y-y)**2)/(reflection?31:215))+.002
       const red=rgba[index],green=rgba[index+1],blue=rgba[index+2]
       R0+=weight*Math.min(red,green*1.12+10)
       G0+=weight*green
       B0+=weight*blue
       total+=weight
     }
     // Keep the same seeded draw sequence for all unaffected ink.
     const azimuth=rnd()*Math.PI*2,grain=.54+.96*rnd(),salt=rnd()
     const shade=w*(grain+(salt>.96?.5:0))/total
     const fade=reflection?0:smooth((behind-16)/12)
     const ink=c=>Math.max(0,c-6*total)*shade*(1-fade)
     const tx=.36*Math.cos(azimuth),ty=.36*Math.sin(azimuth)
     dot(x+.5,y+.5,ink(R0)+fade*r,ink(G0)+fade*g,ink(B0)+fade*b,
         tx*(1-fade)+fade*dy*q,ty*(1-fade)-fade*dx*q,0,ring+.8*fingerprint,hand,lash-brow)
     if(!bead&&!reflection)continue
   }
   const tissue=bead?2:reflection?3:0
   dot(x+.5,y+.5,r,g,b,dy*q,-dx*q,tissue,ring+.8*fingerprint,hand,lash-brow)
 }
 const marks=k/12
 // Dust caught in the outermost fingerprint ridges. Spiral ends pick up
 // the little red, cyan, and ivory points of the source. Two unequal fans.
 for(let i=0;i<96500;i++){
   const side=rnd()<.49?-1:1
   const ribbon=Math.floor(104*rnd())
   const a=(ribbon+.11*rnd())/104, s=rnd(), d=rnd()**4
   const h=rnd(),warm=rnd()>.78,drift=(rnd()-.5)*d
   const e=(.18+.82*rnd()**3)*(1-.84*d)
   dot(side,s,e*(warm?1:.19),e*(warm?.33:.48),e*(warm?.13:1),.32,.13,4,a,drift,h)
 }
 for(let i=0;i<12500;i++){
   const u=rnd(),v=rnd(),c=rnd(),e=.35+.55*rnd()
   dot(u,v,e,e*(.16+.77*c),e*(.06+.85*c),.23,-.11,5,rnd(),rnd(),rnd())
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
void main(){
 vec2 p=home;
 float u=pen.z;
 float kind=anatomy.x;
 float squeeze=event.x,drop=event.y;
 vec2 bead=event.zw;
 float energy=1.,size=1.;
 vec3 hue=rgb;
 tangent=pen.xy;
 if(kind<1.){
   float ridge=anatomy.y,hand=anatomy.z,lid=anatomy.w;
   vec2 d=p-vec2(520.,464.);
   float radius=length(d),along=.68*d.x+.74*d.y;
   float load=crest(t*2.-.009*along-2.3,4.);
   float wave=sin(.060*along-6.*t);
   float tension=sin(3.*t-.013*home.x-.005*home.y);
   // The pad presses from the lower right. Its near wall closes inward,
   // then the recoil propagates through each luminous whorl.
   p-=squeeze*hand*vec2(13.,21.);
   p-=ridge*vec2(.083,.11)*d*squeeze;
   p+=ridge*vec2(-d.y,d.x)*(.061*squeeze+.022*sin(2.*t));
   p+=ridge*(1.-hand)*vec2(-.8,1.)*(2.3*wave+4.2*load);
   p+=vec2(-8.,-7.)*squeeze*ridge;
   // Lift the brow before the pressure arrives. Draw upper and lower
   // lashes towards one another around a curved, fixed corner line.
   float lash=max(0.,lid),brow=max(0.,-lid);
   float blink=crest(t-2.48,99.)+.73*crest(t-5.22,125.);
   p.y+=lash*(6.*drop-(home.y-278.)*(.50*blink+.14*squeeze));
   p.y+=brow*(6.*squeeze+2.*sin(t*2.));
   p.x-=4.*squeeze*brow;
   p+=vec2(.73,-1.2)*tension;
   float polish=crest(4.*t-.021*home.x+.026*home.y,7.);
   energy=.966+.055*tension+.098*sin(4.*t+u*tau);
   energy+=.39*polish*(lash+brow)+.23*load*ridge;
   energy+=.36*ridge*crest(.068*radius-8.*t,8.)*squeeze;
   energy*=1.-.248*min(1.,squeeze*ridge);
   // Light in the hollow follows the bead, including on individual lashes.
   vec2 q=p-bead;
   float near=exp(-dot(q,q)/1260.);
   hue*=vec3(1.+.58*near+.28*load*ridge,1.-.11*near,1.+.14*polish);
   hue+=vec3(.26,.031,.012)*near*max(rgb.b,rgb.r);
   float r=length(q);
   energy*=smoothstep(11.-drop*2.,16.-drop*2.,r);
   // Edges fray into drifting strands, following the pressure wave.
   float side=sign(home.x-512.);
   float edge=smoothstep(351.,511.,abs(home.x-512.));
   float trail=edge*edge*(.28+1.66*u*u);
   p.x+=side*trail*(151.+53.*sin(home.y*.017+t*2.));
   p.y+=trail*(49.*cos(home.y*.012+side+t)+18.*sin(p.x*.039-t));
   energy*=1.+trail;
 }else if(kind<3.5){
   if(kind<2.5){
     p=bead+(home-vec2(520.,379.))*vec2(1.+.05*squeeze-.24*drop,1.-.12*squeeze-.11*drop);
     float edge=smoothstep(13.7,16.1,length(home-vec2(520.,379.)));
     hue*=vec3(1.16,.84,.88)*(1.-edge);
     energy=.98*(1.-.34*drop);
   }else{
     p+=vec2(-6.5*drop,9.*drop-4.*squeeze);
     energy=(1.-.71*drop)*(1.+.15*sin(t*4.));
   }
 }else if(kind<4.5){
   float side=home.x,a=anatomy.y,jitter=anatomy.z;
   float s=fract(home.y-t/tau);
   float layer=sin(a*12.+t*2.+s*4.);
   float twist=3.6*s+1.4*a+.23*sin(t*2.+a*5.);
   p.x=512.+side*(320.+s*1220.+75.*layer+52.*sin(a*7.+t));
   p.y=500.+side*(a-.5)*(810.+317.*s)+side*197.*sin(twist)+layer*81.+jitter*274.;
   p.y+=36.*cos(2.*t+s*12.+a*21.);
   float group=crest(4.*a+t-1.8+s*2.,3.);
   energy=1.47*smoothstep(0.,.19,s)*(1.-smoothstep(.64,1.,s));
   energy*=(.19+.81*group)*(.5+.5*sq(sin(7.*a+t)));
   size=.92+.67*sq(u);
 }else{
   // A tight helical filament falls through the pupil of the print.
   float v=fract(home.y-t*3./tau);
   float angle=home.x*tau+v*6.+t*2.;
   float r=(10.+v*103.)*(.62+.38*anatomy.y);
   p=mix(vec2(517.-10.*squeeze,485.),bead,v*v);
   p+=r*vec2(cos(angle),sin(angle)*.48)*(1.-v);
   energy=(.017+.172*drop)*sin(v*3.141593)*sq(u)*smoothstep(11.,17.,length(p-bead));
   size=.85+u*.47;
 }
 float dia=max(1.62,2.37*scale*size);
 gl_PointSize=dia;
 light=hue*energy*sq(scale/dia)*4.54;
 gl_Position=vec4((p-vec2(514.,498.))/span*vec2(2.,-2.),0.,1.);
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
 if(!gl)throw Error('Pressure requires WebGL2')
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
   gl.clearColor(.019,.019,.03,1)
 }
 init()
 surface.addEventListener('webglcontextlost',event=>event.preventDefault())
 surface.addEventListener('webglcontextrestored',init)
 function draw(ctx,w,h,time){
   const t=(time%24)*Math.PI/12
   const zoom=Math.min(3800/Math.max(w,h),Math.max(1,ctx.getTransform().a))
   const W=Math.round(w*zoom),H=Math.round(h*zoom)
   if(W!==surface.width||H!==surface.height){surface.width=W;surface.height=H;gl.viewport(0,0,W,H)}
   const s=Math.min(1,Math.max(0,(w/h-.65)/1.15))
   const sy=993-51*s,sx=sy*w/h
   const beat=(p,n)=>Math.exp(n*(Math.cos(p)-1))
   const load=beat(t-2.52,2.6)+.64*beat(t-5.19,5.1)
   const fall=beat(t-2.2,3.2)+.57*beat(t-4.97,6.)
   const x=520-7*fall+2*Math.sin(2*t),y=379+103*fall-9*load+2.3*Math.sin(3*t)
   gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform2f(loc.span,sx,sy)
   gl.uniform1f(loc.scale,H/sy)
   gl.uniform1f(loc.t,t)
   gl.uniform4f(loc.event,load,fall,x,y)
   gl.drawArrays(gl.POINTS,0,vertices.length/12)
   ctx.drawImage(surface,0,0,w,h)
   return {x:w*(.5+(x-514)/sx),y:h*(.5+(y-498)/sy),pulse:time%6,color:'#ff4338'}
 }
 return {draw,samples:[marks,vertices.length/12-marks],dispose(){
   surface.removeEventListener('webglcontextrestored',init)
   gl.deleteBuffer(buf)
   gl.deleteProgram(gpu)
   gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
