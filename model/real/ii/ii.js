import * as S from './shader.js';

const vertex = `#version 300 es
void main(){
 gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
}`;
const threshold=()=>matchMedia('(pointer:coarse)').matches;
const fresh=()=>document.createElement('canvas');
const image=src=>{
 const im=new Image(); im.src=new URL(src,import.meta.url);
 return im.decode().then(()=>im);
};
let photos;
const eyePosition=portrait=>portrait?[448,906]:[839,338];
// Crop the completed scene as one layer so the eye, light and dust stay registered.
function fillFrame(ctx,source,w,h,ratio){
 const width=Math.max(w,h*ratio),height=Math.max(h,w/ratio);
 ctx.drawImage(source,(w-width)/2,(h-height)/2,width,height);
}
function matte(im,portrait){
 const mask=fresh();
 mask.width=im.width;mask.height=im.height;
 const p=S.curve[portrait?'tall':'wide'], c=mask.getContext('2d');
 c.fillStyle='#000';c.fillRect(0,0,mask.width,mask.height);
 c.fillStyle='white';c.filter='blur(0.72px)';
 c.beginPath();c.moveTo(...p[0]);
 for(let i=0;i<p.length-1;++i){
   const a=p[i-1]||p[i],b=p[i],d=p[i+1],e=p[i+2]||d;
   c.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,...d);
 }
 for(const pt of portrait?[[300,1448],[200,1128]]:[[365,1050],[280,410]]) c.lineTo(...pt);
 c.closePath(); c.fill();
 return mask;
}
function renderer(gl,images) {
 const D=gl.TEXTURE_2D,V=gl.TEXTURE_3D,F=gl.FRAMEBUFFER;
 function program(v,f){
   const p=gl.createProgram();
   for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
     const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);
     gl.attachShader(p,sh);gl.deleteShader(sh);
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))
     throw Error(gl.getAttachedShaders(p).map(sh=>gl.getShaderInfoLog(sh)).join('\n')+gl.getProgramInfoLog(p));
   const loc={};
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);++i){
     const name=gl.getActiveUniform(p,i).name;
     loc[name]=gl.getUniformLocation(p,name);
   }
   return vals=>{
     gl.useProgram(p);
     for(const [k,x] of Object.entries(vals)){
       if(!(k in loc))continue;
       if(Array.isArray(x))gl[x.length===3?'uniform3fv':'uniform2fv'](loc[k],x);
       else if(['art','profile','nebula','field','noiseTex','steps'].includes(k)) gl.uniform1i(loc[k],x);
       else gl.uniform1f(loc[k],x);
     }
   };
 }
 function bind(slot,type,tex){gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(type,tex);}
 function texture(target,wrap=gl.CLAMP_TO_EDGE){
   const tex=gl.createTexture();bind(5,target,tex);
   for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,p,gl.LINEAR);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(target,p,wrap);
   return tex;
 }
 const quad=()=>gl.drawArrays(gl.TRIANGLES,0,3);
 const fog=program(vertex,S.fog),compose=program(vertex,S.detail),dust=program(S.dust,S.point);
 const mobile=threshold(),box=[1.86,3.58,1.52];
 // Both aspect ratios use one physical density and shadow field in eye coordinates.
 const dims=mobile?[128,224,80]:[192,352,112];
 const seed=texture(V,gl.REPEAT);
 let state=42193;
 const bytes=new Uint8Array(128**3);
 for(let i=0;i<bytes.length;++i){state^=state<<13;state^=state>>>17;state^=state<<5;bytes[i]=state&255;}
 gl.texImage3D(V,0,gl.R8,128,128,128,0,gl.RED,gl.UNSIGNED_BYTE,bytes);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(F,fb);
 function volume(source,fs,fmt){
   const target=texture(V);
   gl.texStorage3D(V,1,fmt,...dims);
   bind(0,V,source);gl.viewport(0,0,dims[0],dims[1]);
   const run=program(vertex,fs);
   for(let layer=0;layer<dims[2];layer++){
    gl.framebufferTextureLayer(F,gl.COLOR_ATTACHMENT0,target,0,layer);
    if(!layer&&gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Volume attachment');
    run({dims,box,layer,noiseTex:0,field:0});quad();
   }
   gl.deleteTexture(source);
   return target;
 }
 const nebula=volume(volume(seed,S.volume,gl.R8),S.lit,gl.RG8);
 bind(2,V,nebula);
 const plates=images.map((im,i)=>[im,matte(im,!!i)].map(src=>{
  const tex=texture(D);gl.texImage2D(D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);return tex;
 }));
 const field=texture(D);
 let last=0,budget=mobile?116000:296000,frameW=0,frameH=0;
 return (ctx,w,h,t,portrait)=>{
   const now=performance.now(),cost=now-last;last=now;
   if(cost>62&&cost<180)budget=Math.max(56000,budget*.84);
   else if(cost<39&&cost>14)budget=Math.min(mobile?162000:360000,budget*1.012);
   const view=+portrait,im=images[view],ratio=im.width/im.height;
   const sc=Math.min(1.12,Math.max(w/im.width,h/im.height)*ctx.getTransform().a);
   const pw=Math.round(im.width*sc),ph=Math.round(im.height*sc);
   const target=gl.canvas;
   if(pw!==target.width||ph!==target.height){target.width=pw;target.height=ph;}
   const fw=16*Math.ceil(Math.sqrt(budget*ratio)/16),fh=Math.round(fw/ratio);
   const args={eye:eyePosition(portrait),scale:portrait?357:670,box,
     theta:Math.PI*(t-2.1)/7,art:0,profile:1,nebula:2,field:3};
   bind(0,D,plates[view][0]);bind(1,D,plates[view][1]);bind(3,D,field);
   gl.bindFramebuffer(F,fb);
   if(fw!==frameW||fh!==frameH){
     gl.texImage2D(D,0,gl.RGBA8,fw,fh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,D,field,0);
     frameW=fw;frameH=fh;
   }
   gl.viewport(0,0,fw,fh);
   fog({...args,steps:mobile?40:64,size:[fw,fh]});quad();
   gl.bindFramebuffer(F,null);gl.viewport(0,0,pw,ph);
   compose({...args,size:[pw,ph]});quad();
   dust({...args,pointScale:sc});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   gl.drawArrays(gl.POINTS,0,79000);gl.disable(gl.BLEND);
   fillFrame(ctx,target,w,h,ratio);
 };
}
export default async function create(){
 const images=await (photos ||= Promise.all([image('wide.png'),image('tall.png')]).catch(e=>{photos=null;throw e;}));
 const surface=fresh();
 const gl=surface.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL 2 unavailable');
 let paint=renderer(gl,images),done=false;
 surface.addEventListener('webglcontextlost',e=>{if(!done)e.preventDefault()});
 surface.addEventListener('webglcontextrestored',()=>{if(!done){paint=renderer(gl,images);document.dispatchEvent(new Event('figure-ready'))}});
 return {
  draw(ctx,w,h,t,portrait){
   if(gl.isContextLost()){
    const im=images[+portrait];
    fillFrame(ctx,im,w,h,im.width/im.height);
   }
   else paint(ctx,w,h,t,portrait);
   const im=images[+portrait], [x,y]=eyePosition(portrait);
   const scale=Math.max(w/im.width,h/im.height);
   const theta=(t-2.1)*Math.PI/7;
   const pulse=(angle)=>(theta-angle+4*Math.PI)%(2*Math.PI)*7/Math.PI;
   return {x:w/2+(x-im.width/2)*scale,y:h/2+(y-im.height/2)*scale,
     pulse:Math.min(pulse(.57),pulse(3.77)),color:'#ace1ff'};
  },
  dispose(){done=true;gl.getExtension('WEBGL_lose_context')?.loseContext();}
 };
}
