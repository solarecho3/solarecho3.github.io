window.priestessScene=(function(foolData){
const T=THREE, scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,50)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true}),cv=renderer.domElement
const geo=new T.BufferGeometry(),decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(decode(foolData.pos)),(v,i)=>v/55000+(i%3===1?.5:0)),3))
geo.setIndex(new T.BufferAttribute(new Uint32Array(decode(foolData.ind)),1))
geo.computeVertexNormals()
const inv=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...foolData.rot).invert()))
const skin=new T.ShaderMaterial({
extensions:{derivatives:true},uniforms:{inversePose:{value:inv},base:{value:new T.Vector3(...foolData.origin)},size:{value:foolData.scale},jade:{value:0},clarity:{value:0}},
vertexShader:`
varying vec3 n,p; uniform mat3 inversePose; uniform vec3 base; uniform float size;
void main(){n=normalMatrix*normal;p=inversePose*(position-base)/size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`
varying vec3 n,p; uniform float jade,clarity;
float ink(vec2 uv,float stroke){
 vec2 w=max(fwidth(uv),vec2(.0001));
 vec2 d=abs(fract(uv+.5)-.5)/w;
 return (1.-smoothstep(0.,stroke,min(d.x,d.y)))*(1.-smoothstep(.35,1.25,max(w.x,w.y)));
}
float rnd(vec2 v){return fract(sin(dot(v,vec2(43.7,715.9)))*7207.314);}
void main(){
 vec3 N=normalize(n);
 float edge=pow(1.-abs(N.z),2.);
 float rim=max(0.,dot(N,normalize(vec3(.74,.54,-.1))));
 float key=max(0.,dot(N,normalize(vec3(-.6,.75,.18))));
 vec3 c=vec3(.008,.018,.037)+vec3(.061,.065,.14)*key+vec3(.21,.25,.69)*pow(key,6.)+vec3(.62,.86,1.)*pow(key,42.);
 c+=vec3(.23,.39,.65)*pow(rim,18.);
 c+=edge*mix(vec3(.43,.56,1.),vec3(1.,.45,.51),smoothstep(-.35,.45,N.x));
 float face=smoothstep(-.48,-.212,p.y);
 vec3 cyan=mix(vec3(.59,.72,1.),vec3(.65,1.,.49),jade);
 if(jade>.5)c=vec3(.008,.026,.011)+cyan*(.35*edge+.10*pow(key,6.)+.16*pow(rim,16.));
 if(face>.001){
  float x=abs(p.x);
  float a=atan(p.x,p.z+.036);
  float y=p.y-.018*exp(-150.*pow(abs(x-.11),2.))*sin(12.*(p.y-.02));
  vec2 uv=vec2(a*4.45634,8.7*y+atan(y-.12)*1.9);
  vec2 cell=abs(fract(uv)-.5);
  float seed=rnd(floor(uv));
  float grid=ink(uv*3.,.78)*.33+ink(uv,1.)*.36;
  float panel=1.-smoothstep(.38,.46,max(cell.x,cell.y));
  float circuit=panel*step(.45,seed)*(.21*ink(uv*11.,.54)+.24*ink(uv*vec2(5.,2.),.88));
  circuit+=.38*step(.45,seed)*(1.-smoothstep(.008,.033,abs(max(cell.x,cell.y)-.407)));
  float plate=smoothstep(.17,.3,x+.19*max(0.,-p.z))+smoothstep(.215,.31,p.y)+1.-smoothstep(-.01,.19,p.z);
  float mask=face*mix(.095*min(1.,plate),.72,jade)*(.52+edge+.35*key);
  c+=cyan*(grid+circuit)*mask;
  // The emissive region follows both eyelids on the actual face.
  float u=(x-.097)/.053;
  float r=max(0.,1.-u*u);
  float v=p.y-.131-.002*u;
  v/=max(.015,clarity);
  float upper=.026*pow(r,.84),lower=-.012*pow(r,.71);
  float lid=min(min(upper-v,v-lower),.053-abs(.053*u));
  float softness=clamp(fwidth(lid)*.65,.0015,.008);
  float iris=smoothstep(-softness-.001,softness+.004,lid);
  float falloff=exp(-145.*max(0.,-lid));
  c+=clarity*smoothstep(.18,.222,p.z)*((cyan*.52+vec3(.33))*iris+cyan*.27*falloff+vec3(.24)*iris*exp(-2.*u*u));
 }
 gl_FragColor=vec4(c,1.);
}`})
const man=new T.Mesh(geo,skin);scene.add(man)
const wire=new T.Mesh(geo,new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.23,color:0x55cdff}))
wire.visible=false;scene.add(wire)

// The two banks curve into the floor. A second pair completes the rear colonnade.
const room=new T.Group();scene.add(room)
const tau=Math.PI*2,sin=Math.sin,cos=Math.cos,pow=Math.pow
let seed=217
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const attr=(g,k,a)=>g.setAttribute(k,new T.Float32BufferAttribute(a,3))
function strokes(group=room){
 const pts=[],rgb=[]
 function link(a,b,color,p=1,q=p){
  pts.push(...a,...b)
  for(const k of [p,q])rgb.push(color[0]*k,color[1]*k,color[2]*k)
 }
 function end(){
  const g=new T.BufferGeometry();attr(g,'position',pts);attr(g,'color',rgb)
  const o=new T.LineSegments(g,new T.LineBasicMaterial({transparent:true,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false}))
  group.add(o);return o
 }
 return {link,end}
}
const pearl=[.63,.76,1],lilac=[.46,.31,1],rose=[1,.34,.34]
const banks=[]
for(const side of [-1,1])for(const back of [1,-1]){
 const arch=strokes()
 function track(u,y){
  const bend=.36*(1-Math.sqrt(Math.max(0,1-pow(Math.max(0,1-y/.42),2))))
  return [side*(1.27+.17*cos(u*tau)-bend),y,back*(.45+.56*sin(u*tau))]
 }
 for(let i=0;i<164;i++){
  const u=i/164,tint=i%14===0?rose:i%4?pearl:lilac
  const brightness=.047+.20*rand()**5
  let a=track(u,0)
  for(let j=1;j<=23;j++){
   const b=track(u,j<=20?.42*(j/20)**2:.42+(j-20)*.94)
   arch.link(a,b,tint,brightness);a=b
  }
  for(let j=0;j<28;j++){
   const y=.025+rand()**1.6*2.27,a=track(u,y)
   arch.link(a,track(u+.001+rand()*.012,y),j%9?pearl:rose,rand()**4*.46)
   if(j%6===0)arch.link(a,track(u,y+rand()*.05),lilac,rand()*.37)
  }
 }
 const shape=arch.end();banks.push({shape,side,back})
}
const base=strokes()
for(let i=0;i<2200;i++){
 const x=rand()*3.9-1.95,z=rand()*5-2.5
 base.link([x,0,z],[x,0,z+rand()*.89],i%8?lilac:rose,.57*rand()**3,0)
}
for(let i=0;i<300;i++){
 const x=rand()*3-1.5,z=rand()*3-1.5
 base.link([x,0,z],[x+.003,0,z],pearl,rand()*.84)
}
for(let j=0;j<18;j++){
 const r=.44+j*.014+(j>11?.47:0)
 for(let i=0;i<200;i++){
  const p=k=>[r*cos(k*tau/200),.002,r*sin(k*tau/200)]
  base.link(p(i),p(i+1),j%4?lilac:pearl,.055+.14*rand()**5)
 }
}
base.end()
// The plinth retreats below the thighs, leaving clearance behind both heels.
const top=.3245,backZ=-.242,halfWidth=.168
const frontZ=y=>-.087+.079*y/top
const plinth=new T.BoxGeometry(2*halfWidth,top,1)
const vertices=plinth.attributes.position
for(let i=0;i<vertices.count;i++){
 const y=vertices.getY(i)+top/2
 vertices.setXYZ(i,vertices.getX(i),y,vertices.getZ(i)>0?frontZ(y):backZ)
}
plinth.computeVertexNormals()
const seat=new T.Mesh(plinth,new T.MeshStandardMaterial({color:0x17142d,metalness:.64,roughness:.43}))
room.add(seat)
const seatLines=strokes()
for(let i=0;i<=50;i++){
 const y=top*(1-i/50),front=frontZ(y)+.0006
 seatLines.link([-halfWidth,y,backZ-.0006],[halfWidth,y,backZ-.0006],lilac,.084)
 for(let k of [-1,1]){
  const x=(halfWidth+.0006)*k
  seatLines.link([x,y,backZ],[x,y,front],pearl,i%10?.057:.42)
 }
 seatLines.link([-halfWidth,y,front],[halfWidth,y,front],lilac,i%8?.044:.36)
}
seatLines.end()
scene.add(new T.HemisphereLight(0xb3cfff,0x3c256a,1.6))
const veil=strokes()
for(let i=0;i<406;i++){
 const a=-(.13+rand()*.74)*Math.PI
 const x=.71*cos(a),z=.63*sin(a)-.16
 const power=.09+.21*rand()**4
 veil.link([x,0,z],[x,1.5+.22*rand(),z],i%9?lilac:pearl,.032,power)
}
const curtain=veil.end()
// Posterior over an unobserved scalar location with independent Gaussian readings.
const readings=[-.28,.22,.085,-.02,.032,.003,-.012,.007]
function posterior(t){
 let precision=5,weighted=0
 readings.forEach((x,i)=>{
  const w=T.MathUtils.smoothstep(t,1+i*1.45,2+i*1.45)*(9+i*i*2)
  precision+=w; weighted+=x*w
 })
 const release=T.MathUtils.smoothstep(t,14.4,18)
 return [weighted/precision*(1-release),T.MathUtils.lerp(1/Math.sqrt(precision),.447,release)]
}
const now={value:0},sigma={value:.44},mu={value:0}
const pts=[],params=[]
for(let i=0;i<65536;i++){
 const a=rand()*tau,b=rand()*tau,r=.57+.118*cos(b)
 const gauss=()=>Math.sqrt(-2*Math.log(.00001+rand()))*cos(tau*rand())
 pts.push(r*cos(a),.05*sin(b)+.022*sin(3*a),r*sin(a))
 params.push(gauss(),gauss(),gauss())
}
const dust=new T.BufferGeometry();attr(dust,'position',pts);attr(dust,'noise',params)
const cloud=new T.Points(dust,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{time:now,sigma,mu,pixel:{value:Math.min(devicePixelRatio,2)}},
 vertexShader:`attribute vec3 noise;uniform float time,sigma,mu,pixel;varying vec3 hue;
 void main(){
 float a=.145*time+noise.x*.085*sin(time+noise.z);
 vec3 p=position;
 p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
 p+=vec3(mu,1.46,0.)+sigma*vec3(noise.x*.82,noise.y*.62,noise.z*.82);
 p.y+=p.z*(-.39)+.012*sin(6.*time+noise.x);
 float bright=.55+.45*sin(noise.z*145.+time*(1.+abs(noise.x)));
 hue=mix(vec3(.32,.31,.95),vec3(.73,.85,1.),bright)*(.62+1.12*bright)*smoothstep(1.01,1.33,p.y);
 gl_PointSize=pixel*(.96+bright*bright*.94);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 hue;void main(){gl_FragColor=vec4(hue,.48*(1.-smoothstep(.09,.5,length(gl_PointCoord-.5))));}`
}))
cloud.frustumCulled=false;room.add(cloud)
// Cross-sections of the evolving density run out below the open hands.
const field=new T.PlaneGeometry(2.2,1.48,137,74)
field.rotateX(-Math.PI/2)
const graph=new T.Mesh(field,new T.ShaderMaterial({
 uniforms:{time:now,sigma,mu},wireframe:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float time,sigma,mu;varying vec4 hue;
 void main(){
 vec3 p=position;
 float x=abs(p.x),z=p.z;
 float r=length(vec2(x-.58-mu,z-.12));
 float w=.038+sigma*.37;
 float crest=exp(-r*r/(w*w*2.));
 float fringe=sin(49.*r-3.*time+sin(z*16.));
 float side=exp(-pow(abs(x-.74+.08*sin(z*8.)),2.)*35.);
 p.y=.004+(.084+.38*exp(-sigma*8.))*crest+.08*side*(1.+fringe)*(.6+.4*sin(21.*z+time));
 float mask=smoothstep(.23,.45,x)*(1.-smoothstep(.86,1.1,x))*(1.-smoothstep(.48,.73,abs(z)));
 hue=vec4(mix(vec3(.57,.24,.77),vec3(1.,.58,.47),smoothstep(.025,.20,p.y)),mask*(.067+.41*smoothstep(.01,.32,p.y)));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,fragmentShader:`varying vec4 hue;void main(){gl_FragColor=hue;}`
}))
room.add(graph)
const silver=[],stars=[]
for(let i=0;i<14800;i++){
 const a=rand()*tau,r=.59+.12*rand(),u=rand()
 silver.push(cos(a)*r,u,sin(a)*r)
}
const silk=new T.BufferGeometry();attr(silk,'position',silver)
const threads=new T.Points(silk,new T.ShaderMaterial({
 uniforms:cloud.material.uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float time,sigma,pixel;varying float light;
 void main(){
 vec3 p=position;
 float u=fract(p.y-time*(.047+.061*fract(p.x*53.)));
 p.y=u*(1.46-.39*p.z);
 float back=smoothstep(-.26,.14,-(modelViewMatrix*vec4(p.x,0.,p.z,0.)).z);
 light=back*(.26+.74*u)*(.17+.82*pow(.5+.5*sin(time*3.+position.y*682.),5.));
 gl_PointSize=pixel*(1.+light*1.42);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying float light;void main(){gl_FragColor=vec4(.64,.58,1.,light*(1.-smoothstep(.16,.5,length(gl_PointCoord-.5))));}`
}))
threads.frustumCulled=false;room.add(threads)
const dustSky=new T.Scene(),skyCam=new T.PerspectiveCamera(62,1,.1,30)
for(let i=0;i<15000;i++){
 const y=rand()*2-1,r=Math.sqrt(1-y*y),a=rand()*tau
 stars.push(10*r*cos(a),10*y,10*r*sin(a))
}
const skyGeo=new T.BufferGeometry();attr(skyGeo,'position',stars)
dustSky.add(new T.Points(skyGeo,new T.PointsMaterial({color:0x938ed7,size:1.15*devicePixelRatio,transparent:true,opacity:.47,sizeAttenuation:false})))
renderer.autoClear=false
const halo=new T.Mesh(new T.PlaneGeometry(2.88,2.88),new T.ShaderMaterial({
 uniforms:cloud.material.uniforms,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
 vertexShader:`varying vec2 coord;void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 coord;uniform float sigma;void main(){
 float v=exp(-dot(coord*vec2(1.,2.7),coord*vec2(1.,2.7))*14.);
 gl_FragColor=vec4(.36,.28,.96,v*(.32-.34*sigma));}`
}))
room.add(halo)

const anchor=new T.Vector3()
return {draw(ctx,w,h,time,travel=0,wide=true,turn=0,pitch=0,study=0,zoom=1){
 if(cv.width!==ctx.canvas.width||cv.height!==ctx.canvas.height)renderer.setSize(ctx.canvas.width,ctx.canvas.height,false)
 const mode=travel>.01?0:study
 const ratio=w/h,H=Math.max(2.22,1.32/ratio)/zoom/(1-travel*(wide?.42:.11))
 const offset=(wide?.25:.03)*travel*ratio*H
 Object.assign(cam,{left:-H*ratio/2+offset,right:H*ratio/2+offset,top:H/2,bottom:-H/2})
 const az=turn*(1-travel),el=T.MathUtils.clamp(.095+pitch*(1-travel),-1.54,1.54)
 cam.position.setFromSphericalCoords(6,Math.PI/2-el,az)
 const aspect=T.MathUtils.smoothstep(ratio,.53,1.36)
 for(const {shape} of banks)shape.scale.x=.54+.46*aspect
 cloud.scale.x=threads.scale.x=.79+.21*aspect
 graph.scale.x=.78+.22*aspect
 for(const {shape,side,back} of banks)shape.material.opacity=1-.98*T.MathUtils.smoothstep((cam.position.x*side*1.27+cam.position.z*back*.45)/6,.7,1.14)
 curtain.material.opacity=T.MathUtils.smoothstep(cam.position.z,-3,2)
 cam.position.y+=.878;cam.lookAt(0,.878,0);cam.updateProjectionMatrix()
 now.value=time
 const [mean,spread]=posterior(time%18)
 mu.value=mean;sigma.value=spread
 skin.uniforms.clarity.value=1-T.MathUtils.smoothstep(spread,.064,.142)
 room.visible=mode!==1;wire.visible=mode===3;skin.uniforms.jade.value=+(mode===2)
 halo.position.set(mean,1.46,0);halo.quaternion.copy(cam.quaternion)
 skyCam.aspect=ratio;skyCam.quaternion.copy(cam.quaternion);skyCam.updateProjectionMatrix()
 renderer.clear()
 if(room.visible)renderer.render(dustSky,skyCam)
 renderer.clearDepth()
 renderer.render(scene,cam);ctx.drawImage(cv,0,0,w,h)
 anchor.set(.32,.48,.08).project(cam)
 return {x:(anchor.x+1)*w/2,y:(1-anchor.y)*h/2,scale:h/H/9}
}}
})(window.arcanaBody)
delete window.arcanaBody
document.dispatchEvent(new Event('figure-ready'))
