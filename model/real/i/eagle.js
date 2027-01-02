import {table,lens} from './lens.js?v=penumbra-1'
import {matte,dust} from './columns.js?v=eagle01'
const header=`#version 300 es
precision highp float;
uniform sampler2D art,noiseTex;
uniform vec2 res;
uniform float t,span;
const float PI=3.14159265359;
out vec4 col;
`
const field=header+lens+dust
const fragment=`
void main(){
 vec2 p=(vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)-res*.5)*span/res.y+vec2(448.,670.);
 col=vec4(hole(p,6.28318530718*t/24.),1.);
}`
const vert=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`
const river=`#version 300 es
precision highp float;
layout(location=0) in vec4 p;
layout(location=1) in vec4 seed;
uniform vec2 res;
uniform float t,span;
out vec3 color;
const float PI=3.14159265359;
void main(){
 float a=2.*PI*t/24.;
 float u=fract(p.x+t/24.*p.w);
 float scale=res.y/span;
 vec2 v;
 float brightness=.4+.45*pow(.5+.5*sin(a*4.+p.x*19.+seed.z*67.),6.);
 if(seed.w<.5){
  float q=sin(u*PI),r=u*20.-a*2.+seed.x*.9;
  float spread=5.+41.*u;
  v=vec2(296.-q*27.+cos(r)*spread+seed.x*spread,442.+206.*u+seed.y*spread*.68);
  brightness*=sin(u*PI)*1.2;
 }else{
  float x=seed.x*87.+cos(u*6.+a+seed.x)*7.;
  v.x=374.+x*(.96-.63*u)-81.*u+seed.y*11.;
  v.y=980.-.006*x*x-u*(309.+58.*sin(seed.y*3.+.5))+seed.y*14.;
  brightness*=.34*smoothstep(0.,.16,u)*(1.-smoothstep(.62,1.,u))*(1.-smoothstep(442.,458.,v.x));
 }
 color=mix(vec3(.16,.51,1.),vec3(1.,.37,.09),p.z)*brightness*(.3+.43*p.y);
 gl_PointSize=clamp(p.y*scale*1.38,1.2,11.);
 gl_Position=vec4((v-vec2(448.,670.))*vec2(2.,-2.)*scale/res,0.,1.);
}`
const speck=`#version 300 es
precision highp float;
in vec3 color;
out vec4 col;
void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p);col=vec4(color*(exp(-24.*r)+.09*exp(-9.*r)),1.);}`
let transfer
export default async function create(){
 try{return await makeCloud()}
 catch(error){
   console.warn('M16 volume unavailable',error)
   return (await import('./i.js?v=original')).default()
 }
}
async function makeCloud(){
 const img=new Image()
 img.src=new URL('./hands.png',import.meta.url)
 const fieldAsset=fetch(new URL('./eagle.bin', import.meta.url)).then(async r=>{
   if(!r.ok)throw Error('M16 field '+r.status)
   const raw=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   if(raw.byteLength!==192*240*160*2+64**3)throw Error('M16 size mismatch')
   const bytes=new Uint8Array(raw)
   for(let i=0;i<bytes.length-64**3;i+=384)
     for(let j=i+2;j<i+384;j++)bytes[j]+=bytes[j-2]
   return bytes
 })
 const [,voxels]=await Promise.all([img.decode(),fieldAsset])
 const canvas=document.createElement('canvas'),g=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false})
 if(!g)throw Error('WebGL2 unavailable')
 function program(v,f){
   const p=g.createProgram()
   for(const [type,src] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
     const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s)
     if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
     g.attachShader(p,s);g.deleteShader(s)
   }
   g.linkProgram(p)
   if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
   return p
 }
 const sharp=Math.min(innerWidth,innerHeight,screen.width,screen.height)<=860 && devicePixelRatio>1
 const resolved=header+'#define RESOLVED\n'+lens
 const sky=program(vert,(sharp?resolved+dust:field).replace('const int M16_STEPS=84;',sharp?'const int M16_STEPS=84;':'const int M16_STEPS=112;')),gas=program(river,speck)
 const plates=sharp?[program(vert,header+'#define DISTANT\n'+lens+fragment),program(vert,resolved+fragment)]:[]
 let n=2931
 const R=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const particles=new Float32Array(12000*8)
 for(let i=0;i<particles.length;i+=8)particles.set([R(),.86+R()**6*2.6+(R()<.014?4:0),R()<.22?.93:R()*.26,1+Math.floor(R()*3),2*R()-1,2*R()-1,R(),i<23000?0:1],i)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,particles,g.STATIC_DRAW)
 for(let i of [0,1]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,i*16)}
 const noise=Uint8Array.from({length:65536},()=>R()*256)
 const names=['art','noiseTex','geodesic','silhouette','backdrop','disc','pillars','turbulence']
 g.useProgram(sky)
 for(let unit=0;unit<4;unit++){
   g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,g.createTexture())
   if(unit===2)g.texImage2D(g.TEXTURE_2D,0,g.R32F,2048,768,0,g.RED,g.FLOAT,transfer??=table())
   else if(unit===1)g.texImage2D(g.TEXTURE_2D,0,g.R8,256,256,0,g.RED,g.UNSIGNED_BYTE,noise)
   else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,unit===0?img:matte())
   for(const key of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,key,unit===2?g.NEAREST:g.LINEAR)
   if(unit!==1)for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE)

 }
 const targets=plates.map((_,i)=>{
   const tex=g.createTexture(),fbo=g.createFramebuffer()
   g.activeTexture(g.TEXTURE4+i);g.bindTexture(g.TEXTURE_2D,tex)
   for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR)
   for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
   return {tex,fbo}
 })
 const upload=(unit,format,size,src,edge)=>{
   const gl=g, target=gl.TEXTURE_3D
   gl.activeTexture(gl.TEXTURE0+unit)
   gl.bindTexture(target,gl.createTexture())
   for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(target,p,gl.LINEAR)
   for(const p of [gl.TEXTURE_WRAP_R,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_S]) gl.texParameteri(target,p,edge)
   gl.texImage3D(target,0,format,...size,0,format===gl.RG8?gl.RG:gl.RED,gl.UNSIGNED_BYTE,src)
 }
 upload(6,g.RG8,[192,240,160],voxels,g.CLAMP_TO_EDGE)
 upload(7,g.R8,[64,64,64],voxels.subarray(-(64**3)),g.REPEAT)
 const uniforms=new Map()
 for(const p of [sky,gas,...plates]){
   g.useProgram(p)
   const u=k=>g.getUniformLocation(p,k)
   names.forEach((name,i)=>g.uniform1i(u(name),i))
   uniforms.set(p,[u('t'),u('res'),u('span')])
 }
 let priorW=0,priorH=0,last=-Infinity
 function pass(p,w,h,span,t,fbo=null){
   g.bindFramebuffer(g.FRAMEBUFFER,fbo);g.viewport(0,0,w,h)
   const [clock,res,scale]=uniforms.get(p)
   g.useProgram(p);g.uniform1f(clock,t%24);g.uniform2f(res,w,h);g.uniform1f(scale,span)
   if(p!==gas){g.disable(g.BLEND);g.drawArrays(g.TRIANGLES,0,3)}
   else{g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.drawArrays(g.POINTS,0,particles.length/8)}
 }
 return {draw(ctx,w,h,t){
   const span=Math.max(1310,910*h/w)
   const zoom=Math.max(1,ctx.getTransform().a/devicePixelRatio)
   const pixel=sharp?Math.max(1,Math.min(2.25*zoom,devicePixelRatio*zoom,Math.sqrt(1510000/(w*h)))):Math.max(1,Math.min(ctx.getTransform().a,Math.sqrt(2010000/(w*h))))
   const W=Math.round(w*pixel),H=Math.round(h*pixel)
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   if(sharp){
     const ratio=Math.max(1,Math.min(1.45,Math.sqrt(617000/(w*h))))
     const dw=Math.round(w*ratio),dh=Math.round(h*ratio)
     const dirty=dw!==priorW||dh!==priorH
     if(dirty){
       for(let i=0;i<2;i++){
         const {tex,fbo}=targets[i]
         g.activeTexture(g.TEXTURE4+i);g.bindTexture(g.TEXTURE_2D,tex)
         g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,dw,dh,0,g.RGBA,g.UNSIGNED_BYTE,null)
         g.bindFramebuffer(g.FRAMEBUFFER,fbo)
         g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0)
       }
       pass(plates[0],dw,dh,span,t,targets[0].fbo)
       priorW=dw;priorH=dh
     }
     if(dirty||Math.abs(t-last)>=1/26){
       pass(plates[1],dw,dh,span,t,targets[1].fbo)
       last=t
     }
   }
   pass(sky,W,H,span,t);pass(gas,W,H,span,t)
   ctx.drawImage(canvas,0,0,w,h)
   const scale=h/span
   return {x:w*.5+(296-448)*scale,y:h*.5+(441-670)*scale,pulse:(t+9)%12,color:'#95daff'}
 },dispose(){g.getExtension('WEBGL_lose_context')?.loseContext()}}
}
