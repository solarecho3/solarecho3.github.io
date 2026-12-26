// Each survey takes one colour reading per node. The renderer receives a
// vertex buffer only. All transport, response and depth are evaluated live.
export default async function create(){
 const mode=3, surface=document.createElement('canvas')
 const gl=surface.getContext('webgl2',{alpha:false,antialias:false})
 if(!gl)throw Error('WebGL2 required')
 const image=new Image()
 image.src=new URL('marks.png',import.meta.url);await image.decode()
 const n=image.naturalWidth
 if(n!==1024||image.naturalHeight!==n)throw Error('Unexpected survey dimensions')
 const scratch=document.createElement('canvas');scratch.width=scratch.height=n
 const read=scratch.getContext('2d',{willReadFrequently:true})
 read.drawImage(image,0,0)
 const points=read.getImageData(0,0,n,n).data
 scratch.width=scratch.height=1
 // The fourth component identifies the bright cores of strokes on each
 // facade, for travelling highlights and independent local movements.
 for(let i=0;i<points.length;i+=4){
  const r=points[i],g=points[i+1],b=points[i+2]
  points[i+3]=Math.min(255,Math.max(r,g,b)*.64+(Math.max(r,g,b)-Math.min(r,g,b))*.85)
 }
 let prog,buf,screen,phase
 function init(){
  prog=gl.createProgram()
  function part(type,code){
   const sh=gl.createShader(type)
   gl.shaderSource(sh,'#version 300 es\n#define MODE '+mode+'\n'+code)
   gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(prog,sh);gl.deleteShader(sh)
  }
  part(gl.VERTEX_SHADER,`precision highp float;
   layout(location=0) in vec4 mark;
   uniform vec2 res;
   uniform float t;
   out vec3 emission;
   out float kernel;
   float ray(float x){return exp(-x*x);}
   float train(float x,float width){return ray((fract(x+.5)-.5)*width);}
   void main(){
    vec2 p=(vec2(gl_VertexID&1023,gl_VertexID>>10)+.5)/1024.;
    float a=res.x/res.y,u=p.x,v=p.y;
    float lum=mark.w;
    vec3 ink=mark.rgb;
    float s=0.,z=0.,focus=.5;
    float flow=sin(t*.5);
    // The main towers retain their anchor points. Their material flows
    // along different families of lines in the three surveys.
    #if MODE == 1
     vec2 r=p-vec2(.502,.721);
     float edge=smoothstep(.038,.155,length(r));
     float lane=u+.076*sin(9.*v+.53*sin(t))+.027*cos(18.*v);
     float wave=6.*v+lane*2.+.27*sin(10.*lane+5.*v);
     float throat=ray((lane-.466)*5.);
     float turn=sin(t+wave);
     float rise=sin(2.*t+1.64*wave);
     float swell=(.009+.026*throat)*turn+.008*rise;
     vec2 tangent=vec2(.78*cos(8.*v+lane*4.),-1.);
     p+=edge*vec2(swell*tangent.x+.014*(u-.5)*flow,
           (.017*rise+.008*turn)*sin(3.14159*v)+.004*sin(25.*lane+2.*t)*lum);
     float path=v+.091*sin(6.*lane+v*6.)+.04*sin(13.*lane-7.*v);
     s=train(2.*path+t*.31831,10.)*(.18+.82*throat);
     s+=.45*train(5.*path+t*.63662+sin(7.*lane),21.);
     z=.44+.35*sin(wave+t)+.21*rise;
     ink+=vec3(.025,.23,.48)*throat*edge*s*s*(.08+lum);
    #elif MODE == 2
     vec2 r=p-vec2(.473,.021);
     float radius=length(r);
     float theta=atan(r.x,r.y);
     float w=sin(4.*theta+flow+radius*8.);
     float floors=log(max(.05,radius))*.827;
     float bay=floor((theta+.7)*35.);
     float state=sin(331.*bay);
     float spark=train(floors+t*.159155+.12*state,19.);
     float veil=train(floors+t*.159155+.42*theta,6.);
     float hold=1.-smoothstep(.64,.98,v);
     float twist=hold*(.019*sin(t+4.*radius)+.012*w*sin(2.*t));
     p+=vec2(-r.y,r.x)*twist+r*hold*(.019*sin(t+floors*9.)+.009*sin(3.*t+bay*.317)*lum);
     s=veil*.56+spark*.77;
     z=.49+.31*sin(2.*t+state*5.+floors*17.)+.2*w;
     ink+=vec3(.51,.132,.035)*spark*lum*step(ink.b,ink.r);
     focus=mix(.412,.5,smoothstep(.55,.96,a));
    #else
     vec2 r=p-vec2(.5371,.31445);
     float radius=max(.0001,length(r));
     float theta=atan(r.y,r.x);
     float lane=floor(theta*65.);
     float row=log(radius)*1.31;
     float wall=sin(3.*theta+.49);
     float depth=smoothstep(.019,.21,radius)*(1.-smoothstep(.74,.865,v));
     float e=sin(t+row*2.+wall);
     float signal=sin(2.*t+lane*27.32);
     p+=r*(.035*e+.008*signal*lum)*depth+vec2(r.y,-r.x)*(.008*flow+.005*sin(t+theta*3.))*depth;
     p.y=v+(p.y-v)*1.25;
     s=train(row+t*.477465+.56*wall,11.)+.46*train(2.*row+t*.795775+sin(3.17*lane),22.);
     z=.56+.27*e+.17*signal;
     ink+=vec3(.55,.11,.023)*ray(radius*23.)*(.19+.18*flow);
    #endif
    p=mix(vec2(u,v),p,smoothstep(0.,.087,min(min(v,1.-v),min(u,1.-u))));
    ink*=.94+.20*z+lum*s*1.09;
    // Peripheral bays open into the wings in wide framing. Integrate
    // the energy over the footprint of each node as spacing increases.
    float k=clamp(a,.78,1.23);
    float offset=p.x-focus;
    float side=max(0.,(abs(offset)-.242)/.258);
    float wing=max(0.,a-k)*.52;
    float dx=k+wing*side*2./.258;
    float x=offset*k+sign(offset)*wing*side*side;
    float px=res.y/1024.;
    float diameter=max(1.7,px*1.87*max(1.,dx));
    gl_PointSize=diameter;
    gl_Position=vec4(2.*x/a,1.-2.*p.y,0.,1.);
    kernel=clamp(dx,.76,5.);
    float energy=2.63*dx*px*px/(diameter*diameter);
    emission=ink*energy*(1.-smoothstep(.33,1.04,side)*min(.94,wing*2.8));
   }`)
  part(gl.FRAGMENT_SHADER,`precision highp float;
   in vec3 emission;
   in float kernel;
   out vec4 frag;
   void main(){
    vec2 q=gl_PointCoord-.5;
    q*=vec2(max(1.,kernel)/kernel,max(1.,kernel));
    frag=vec4(emission*max(1.,kernel)/min(1.,kernel)*exp(-7.52*dot(q,q)),1.);
   }`)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.UNSIGNED_BYTE,true,0,0)
  screen=gl.getUniformLocation(prog,'res');phase=gl.getUniformLocation(prog,'t')
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
 }
 init();surface.addEventListener('webglcontextrestored',init)
 return {draw(ctx,w,h,t){
  const d=Math.min(4608/Math.max(w,h),Math.max(1,ctx.getTransform().a))
  const width=Math.round(w*d),height=Math.round(h*d)
  if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height}
  gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(screen,width,height);gl.uniform1f(phase,t*Math.PI/12)
  gl.drawArrays(gl.POINTS,0,points.length/4)
  ctx.drawImage(surface,0,0,w,h)
  const a=w/h,k=Math.min(1.23,Math.max(.78,a))
  const x=Math.min(1,Math.max(0,(a-.55)/.41)),focus=mode===2?.412+.088*x*x*(3-2*x):.5
  const [u,v]=[[.502,.721],[.273,.928],[.5371,.31445]][mode-1]
  return {x:w*.5+h*k*(u-focus),y:h*v,pulse:t%6,color:mode===1?'#8defff':'#ff7351'}
 },dispose(){surface.removeEventListener('webglcontextrestored',init);gl.deleteBuffer(buf);gl.deleteProgram(prog);gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
