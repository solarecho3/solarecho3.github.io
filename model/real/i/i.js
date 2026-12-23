import {table,lens} from './lens.js'
import {matte,dust} from './dust.js'
const field=`#version 300 es
precision highp float;
uniform sampler2D art,noiseTex;
uniform vec2 res;
uniform float t,span;
const float PI=3.14159265359;
out vec4 col;
`+lens+dust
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
  brightness*=smoothstep(0.,.16,u)*(1.-smoothstep(.62,1.,u))*(1.-smoothstep(442.,458.,v.x));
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
 const img=new Image()
 img.src=new URL('./hands.png',import.meta.url)
 await img.decode()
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
 const sky=program(vert,field),gas=program(river,speck)
 let n=2931
 const R=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const particles=new Float32Array(12000*8)
 for(let i=0;i<particles.length;i+=8)particles.set([R(),.86+R()**6*2.6+(R()<.014?4:0),R()<.22?.93:R()*.26,1+Math.floor(R()*3),2*R()-1,2*R()-1,R(),i<23000?0:1],i)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,particles,g.STATIC_DRAW)
 for(let i of [0,1]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,i*16)}
 const noise=Uint8Array.from({length:65536},()=>R()*256)
 const names=['art','noiseTex','geodesic','silhouette']
 g.useProgram(sky)
 for(let unit=0;unit<4;unit++){
   g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,g.createTexture())
   if(unit===2)g.texImage2D(g.TEXTURE_2D,0,g.R32F,2048,768,0,g.RED,g.FLOAT,transfer??=table())
   else if(unit===1)g.texImage2D(g.TEXTURE_2D,0,g.R8,256,256,0,g.RED,g.UNSIGNED_BYTE,noise)
   else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,unit===0?img:matte())
   for(const key of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,key,unit===2?g.NEAREST:g.LINEAR)
   if(unit!==1)for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE)
   g.uniform1i(g.getUniformLocation(sky,names[unit]),unit)
 }
 return {draw(ctx,w,h,t){
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;g.viewport(0,0,w,h)}
   for(const p of [sky,gas]){
    const u=s=>g.getUniformLocation(p,s)
    g.useProgram(p)
    g.uniform1f(u('t'),t%24);g.uniform2f(u('res'),w,h)
    g.uniform1f(u('span'),Math.max(1310,910*h/w))
    if(p===sky){g.disable(g.BLEND);g.drawArrays(g.TRIANGLES,0,3)}
    else{g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.drawArrays(g.POINTS,0,particles.length/8)}
   }
   ctx.drawImage(canvas,0,0,w,h)
   const scale=h/Math.max(1310,910*h/w)
   return {x:w*.5+(296-448)*scale,y:h*.5+(441-670)*scale,pulse:(t+9)%12,color:'#95daff'}
 },dispose(){g.getExtension('WEBGL_lose_context')?.loseContext()}}
}
