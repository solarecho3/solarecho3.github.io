window.priestessScene=(function(foolData){
const T=THREE, scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.025,50)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true}),cv=renderer.domElement
const geo=new T.BufferGeometry(),decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(decode(foolData.pos)),(v,i)=>v/55000+(i%3===1?.5:0)),3))
geo.setIndex(new T.BufferAttribute(new Uint32Array(decode(foolData.ind)),1))
geo.computeVertexNormals()
// Keep the eye pulse registered to the lids through the sculpt revision.
const sculptRest=Float32Array.from(new Int16Array(decode(foolData.original)),(x,i)=>x/55000+(i%3===1?.5:0))
geo.setAttribute('sculptRest',new T.BufferAttribute(sculptRest,3))
geo.setAttribute('eye',new T.BufferAttribute(new Uint8Array(decode(foolData.eye)),1))
geo.setAttribute('st',new T.BufferAttribute(new Uint16Array(decode(foolData.st)),2,true))
geo.setAttribute('occ',new T.BufferAttribute(new Uint8Array(decode(foolData.occ)),1,true))
const inv=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...foolData.rot).invert()))
// Pose the surface in object space, retaining rest coordinates for all etched details.
const breath={value:0},offering={value:0}
const poseGLSL=`
uniform float breath,offering;
vec3 turnAbout(vec3 v,vec3 axis,float theta){
 return v*cos(theta)+cross(axis,v)*sin(theta)+axis*dot(axis,v)*(1.-cos(theta));
}
vec3 pose(vec3 v,inout vec3 norm){
 float s=sign(v.x);
 float trunk=smoothstep(.493,.802,v.y);
 float arm=smoothstep(.098,.145,abs(v.x))*smoothstep(.452,.51,v.y)*(1.-smoothstep(.74,.82,v.y));
 float rib=trunk*(1.-smoothstep(.74,.83,v.y))*(1.-arm);
 vec3 pivot=vec3(.15*s,.556,-.112-.013*s);
 vec3 axis=normalize(vec3(-.116,0.,.087*s));
 float bend=arm*(1.-smoothstep(.56,.633,v.y))*(.045*breath+.29*offering);
 v=pivot+turnAbout(v-pivot,axis,bend);
 norm=turnAbout(norm,axis,bend);
 v.y+=breath*(.007*trunk+.003*arm)+.006*arm*offering;
 v.z+=rib*.006*breath;
 v.x+=rib*v.x*.019*breath;
 return v;
}`
const skin=new T.ShaderMaterial({
extensions:{derivatives:true},uniforms:{breath,offering,inversePose:{value:inv},base:{value:new T.Vector3(...foolData.origin)},size:{value:foolData.scale},clay:{value:0},jade:{value:0},clarity:{value:0}},
vertexShader:`
varying vec3 rest; varying vec2 coord; varying float isEye,shadow; varying vec3 n,p; uniform mat3 inversePose; uniform vec3 base; uniform float size;
${poseGLSL}
attribute vec3 sculptRest;attribute float occ;attribute vec2 st;attribute float eye;void main(){rest=position;shadow=occ;coord=st;isEye=eye;vec3 nn=normal;vec3 posed=pose(position,nn);n=normalMatrix*nn;p=inversePose*(sculptRest-base)/size;gl_Position=projectionMatrix*modelViewMatrix*vec4(posed,1.);}`,
fragmentShader:`
varying vec3 rest; varying vec2 coord; varying float isEye,shadow; varying vec3 n,p;  uniform float jade,clarity,clay;
float ink(vec2 uv,float stroke){
 vec2 w=max(fwidth(uv),vec2(.0001));
 vec2 d=abs(fract(uv+.5)-.5)/w;
 return (1.-smoothstep(0.,stroke,min(d.x,d.y)))*(1.-smoothstep(.35,1.25,max(w.x,w.y)));
}
float rnd(vec2 v){return fract(sin(dot(v,vec2(43.7,715.9)))*7207.314);}
float trace(float d,float width){
 float aa=max(.00014,fwidth(d)*.66);
 return (1.-smoothstep(width-aa,width+aa,abs(d)))*min(1.,width*2./aa);
}
// Cylindrical coordinates relative to the bone, with a keyed joint at each end.
vec3 shell(vec3 pt,vec3 a,vec3 b,float radius,float divisions){
 vec3 axis=normalize(b-a),across=normalize(cross(axis,vec3(0.,0.,1.)));
 vec3 delta=pt-a;
 float h=dot(delta,axis),len=length(b-a);
 vec2 r=vec2(dot(delta,across),dot(delta,cross(across,axis)));
 float weight=smoothstep(.28*radius,.6*radius,length(r))*(1.-smoothstep(radius,radius*1.38,length(r)))*smoothstep(-.018,.014,h)*(1.-smoothstep(len-.009,len+.022,h));
 float angle=atan(r.x,r.y+.000001);
 float u=angle*divisions/6.2831853;
 float w=6.2831853*radius/divisions;
 float q=h/len;
 float cut=h-.008*cos(angle*2.)-.004*abs(sin(angle*3.));
 float track=(fract(u+.5+.12*smoothstep(.25,.34,q)-.12*smoothstep(.68,.75,q))-.5)*w;
 float joint=min(abs(cut-.021),abs(cut-len+.025));
 float groove=min(joint,abs(track));
 float mask=trace(groove,.00135);
 float edgeLine=trace(groove-.00165,.00045);
 float rail=trace(abs(track)-.005,.00046)*smoothstep(.02,.038,joint);
 float hatch=trace((fract(u*9.)-.5)*w/9.,.00065)*trace(joint-.006,.00165);
 float led=trace(length(vec2(track,joint-.011)),.00155);
 float pin=trace(length(vec2(track,joint-.011))-.003,.00046);
 return weight*vec3(mask,edgeLine+.46*rail+.75*hatch+.9*pin,led);
}
vec3 chassis(vec3 pt){
 float s=sign(pt.x);
 vec3 p=vec3(abs(pt.x),pt.y,pt.z+.013*s);
 vec3 elbow=vec3(.150,.556,-.112);
 vec3 detail=shell(p,vec3(.128,.792,-.102),elbow,.048,6.);
 detail+=shell(p,elbow,vec3(.237,.514,.004),.036,5.);
 detail+=shell(pt,vec3(-.025,.310,.159),vec3(-.043,.071,.17),.046,6.);
 detail+=shell(pt,vec3(.043,.304,.166),vec3(.108,.155,.182),.047,6.);
 // Split thigh armour with a paired, swept knee joint.
 float thigh=smoothstep(.30,.363,pt.y)*(1.-smoothstep(.465,.51,pt.y))*smoothstep(-.118,-.032,pt.z);
 float sweep=pt.z+.042*cos(24.*pt.y)+.05*pt.x;
 float seam=min(abs(sweep-.065),abs(sweep-.171));
 float arc=pt.y-.43+.036*sin(pt.z*10.+pt.x*5.);
 float shellEdge=min(seam,abs(arc));
 detail+=thigh*vec3(trace(shellEdge,.0015),.75*trace(shellEdge-.002,.00062)+.42*trace(seam-.006,.0005),trace(length(vec2(arc,seam-.01)),.00165));
 // Chevron seams follow the rib cage and terminate at the spinal bus.
 float x=abs(pt.x),y=pt.y;
 float body=(1.-smoothstep(.086,.123,x)) * smoothstep(.483,.558,y)*(1.-smoothstep(.779,.843,y));
 float line=x-.017-.032*smoothstep(.612,.76,y);
 float band=y-.040*smoothstep(.01,.104,x);
 float rib=abs(fract((band-.52)/.062+.5)-.5)*.062;
 float gap=min(abs(line),max(rib,-line));
 float socket=length(vec2(line,rib-.01));
 detail+=body*vec3(trace(gap,.0016),trace(gap-.002,.00052)+.52*trace(line+.006,.00044)+trace(socket-.003,.00065),trace(socket,.00135));
 float back=body*(1.-smoothstep(-.148,-.118,pt.z));
 float vertebra=abs(fract(y/.016)-.5)*.016;
 detail+=back*vec3(trace(x-.009,.002),trace(x-.007,.00065),trace(max(x-.002,vertebra-.0008),.0012));
 return min(detail,vec3(1.));
}

void main(){
 vec3 N=normalize(n);
 float edge=pow(1.-abs(N.z),2.);
 float rim=max(0.,dot(N,normalize(vec3(.74,.54,-.1))));
 float key=max(0.,dot(N,normalize(vec3(-.6,.75,.18))));
 vec3 c=vec3(.008,.018,.037)+vec3(.035,.10,.20)*key+vec3(.09,.29,.66)*pow(key,6.)+vec3(.62,.86,1.)*pow(key,42.);
 c+=vec3(.23,.39,.65)*pow(rim,18.);
 c+=edge*mix(vec3(.1,.65,1.),vec3(1.3,.48,.13),smoothstep(-.35,.45,N.x));
 // Broad studio lighting reveals the original sculpt in both finishes.
 float keyClay=max(dot(N,normalize(vec3(.78,1.,.74))),0.);
 float bounce=max(dot(N,normalize(vec3(-.68,.35,.65))),0.);
 float back=max(dot(N,normalize(vec3(-.48,.60,-.72))),0.);
 float light=.16+.54*keyClay+.07*bounce+.4*back+.085*N.y;
 vec3 stone=vec3(1.,.966,.925)*light;
 vec3 porcelain=vec3(.73,.78,.98)*light*light*1.24+vec3(.016,.024,.05);
 float head=smoothstep(-.53,-.21,p.y);
 // Preserve a cool chamber bounce across the face and throat.
 c=mix(.97*c+.055*porcelain,.78*c+.43*porcelain,head);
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
 }
 vec3 local=vec3(p.x,.93358*p.y-.35837*p.z,.35837*p.y+.93358*p.z);
 if(rest.y<.85){
  vec3 panel=chassis(rest);
  c*=1.-.66*panel.x;
  c+=vec3(.29,.51,.91)*panel.y*(.44+.5*key)+vec3(.29,.85,1.)*panel.z*(.85+.48*clarity);
 }
 c=mix(c,stone,clay);
 c*=1.-.91*shadow;

 float u=(abs(local.x)-.081)/.050;
 float v=local.y+.041+.002*sign(local.x)+.002*u;
 float lids=min(v-(.119+.005*u*u),.157-.036*u*u-v);
 float sclera=smoothstep(-.003,.005,lids)*smoothstep(.217,.249,local.z);
 float core=exp(-1.7*u*u-1500.*(v-.139)*(v-.139));
 // Light the sculpt itself, keeping the spill behind the brow and nose.
 vec3 emission=mix(vec3(.09,.64,1.),vec3(.80,.49,1.),clarity);
 float spill=exp(-.84*u*u-615.*(v-.139)*(v-.139))*smoothstep(.20,.25,local.z);
 vec3 iris=emission*(.67+.66*clarity)+vec3(.30+.53*clarity)*core;
 c=mix(c,iris,sclera*(1.-clay));
 c+=emission*(.31+.93*clarity)*spill*(1.-clay);
 gl_FragColor=vec4(c,1.);
}`})
const man=new T.Mesh(geo,skin);scene.add(man)
const wire=new T.Mesh(geo,new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.23,color:0x55cdff}))
wire.material.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{breath,offering})
 shader.vertexShader=poseGLSL+'\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 nn=normal;vec3 transformed=pose(position,nn);')
}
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
// Splayed piers and receding outer galleries. Reflect the lower flutes in the floor.
const banks=[]
for(let tier=0;tier<3;tier++){
 const count=[8,16,28][tier],radius=[2.35,5.3,10][tier]
 const gallery=tier?strokes():null
 for(let i=0;i<count;i++){
  const angle=(i+.5)*tau/count,arch=gallery||strokes()
  const width=[.36,.47,.59][tier],power=[1,.46,.19][tier]
  function track(u,y){
   const bend=.72*(1-Math.sqrt(Math.max(0,1-Math.max(0,1-y/.95)**2)))
   const r=radius+.34*cos(u*tau)-bend,x=width*sin(u*tau)
   return [r*sin(angle)+x*cos(angle),y,r*cos(angle)-x*sin(angle)]
  }
  const n=[156,68,39][tier]
  for(let j=0;j<n;j++){
   const u=j/n,tint=j%19===0?rose:j%4?pearl:lilac
   const lum=power*(.035+.19*rand()**6+.17*(j%39===0))
   let a=track(u,0)
   for(let k=1;k<=12;k++){
    const y=k<=9?.95*(k/9)**2:(k-9)*3,b=track(u,y)
    arch.link(a,b,tint,lum/(1+a[1]*.33),lum/(1+y*.33));a=b
   }
   const foot=track(u,0)
   arch.link(foot,[foot[0],-rand()*.82,foot[2]],tint,lum*.55,0)
   for(let k=0;k<18;k++){
    const y=.012+rand()**2*4.2,a=track(u,y)
    arch.link(a,track(u+.002+rand()*.032,y),k%6?pearl:rose,power*rand()**5*.7)
    if(k%5===0)arch.link(a,track(u,y+rand()*.15),lilac,power*rand()*.32)
   }
  }
  if(!tier||i===count-1)banks.push({shape:arch.end(),angle,tier})
 }
}
const base=strokes()
for(let i=0;i<8200;i++){
 const x=rand()*15-7.5,z=rand()*16-8
 const tint=i%8?lilac:i%3?rose:pearl
 base.link([x,0,z],[x,0,z+rand()*1.7],tint,.25*rand()**3,0)
 if(i%2===0)base.link([x,0,z],[x+rand()*.9,0,z],tint,.14*rand()**3,0)
 base.link([x,0,z],[x+.004,0,z],tint,rand()*.72)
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
const top=.374,backZ=-.213,halfWidth=.134
const frontZ=y=>-.033+.047*y/top
const seatHeight=(y,z)=>y*(1-.036/top*T.MathUtils.smoothstep(z,-.115,.014))
const plinth=new T.BoxGeometry(2*halfWidth,top,1,1,1,24)
const vertices=plinth.attributes.position
for(let i=0;i<vertices.count;i++){
 const y=vertices.getY(i)+top/2
 const z=T.MathUtils.lerp(backZ,frontZ(y),vertices.getZ(i)+.5)
 vertices.setXYZ(i,vertices.getX(i),seatHeight(y,z),z)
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
  for(let j=0;j<24;j++){
   const a=T.MathUtils.lerp(backZ,front,j/24),b=T.MathUtils.lerp(backZ,front,(j+1)/24)
   seatLines.link([x,seatHeight(y,a),a],[x,seatHeight(y,b),b],pearl,i%10?.057:.42)
  }
 }
 seatLines.link([-halfWidth,seatHeight(y,front),front],[halfWidth,seatHeight(y,front),front],lilac,i%8?.044:.36)
}
seatLines.end()
scene.add(new T.HemisphereLight(0xb3cfff,0x3c256a,1.6))
const veil=strokes()
for(let i=0;i<406;i++){
 const a=-(.13+rand()*.74)*Math.PI
 const x=.71*cos(a),z=.63*sin(a)-.16
 const power=.036+.10*rand()**4
 veil.link([x,0,z],[x,1.6+.75*rand(),z],i%9?lilac:pearl,.032,power)
}
const curtain=veil.end()
// Hydrogenic real m=l states with n=l+1 (no radial nodes).
// In scaled units the volume-weighted radial density is r^(2l+2) exp(-r).
// Shared quantiles carry each mote continuously between probability clouds.
function inverse(limit,density){
 const n=2048,cdf=[0],lookup=[]
 for(let j=1;j<=n;j++)cdf.push(cdf[j-1]+density((j-.5)*limit/n))
 let j=1
 for(let i=0;i<n;i++){
  const v=(i+.5)/n*cdf[n]
  while(cdf[j]<v)j++
  lookup.push((j-1+(v-cdf[j-1])/(cdf[j]-cdf[j-1]))*limit/n)
 }
 return q=>lookup[Math.floor(q*n)]
}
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
const now={value:0},sigma={value:.44},mu={value:0},orbitalY=1.78
const steps=80,count=600*steps,quantiles=Float32Array.from({length:3*count},rand)
const states=[]
for(let l=0;l<=4;l++){
 const radius=inverse(42,r=>r**(2*l+2)*Math.exp(-r))
 const polar=inverse(Math.PI,a=>sin(a)**(2*l+1))
 const sector=inverse(Math.PI,a=>sin(a)**2)
 const xyz=new Float32Array(count*3)
 for(let j=0;j<xyz.length;j+=3*steps){
  const r=radius(quantiles[j])*(.36+.048*l)/(2*l+3)
  const theta=polar(quantiles[j+1]),u=quantiles[j+2]*2*l
  const phi=l?(Math.floor(u)*Math.PI+sector(u%1)-Math.PI/2)/l:tau*quantiles[j+2]
  xyz[j]=r*sin(theta)*cos(phi);xyz[j+1]=r*sin(theta)*sin(phi);xyz[j+2]=r*cos(theta)
 }
 states.push(new T.BufferAttribute(xyz,3))
}
// K flow lifted into 3D. Trace across the gradient of log |psi|Â² with
// a smaller uphill component. Each streamline lies in a tilted slice.
const segments=[]
for(let i=0;i<count;i+=steps){
 const phase=rand(),speed=.32+.23*rand(),tint=rand()
 const a=tau*rand(),z=(rand()-.5)*.95,b=Math.sqrt(1-z*z)
 const axis=new T.Vector3(b*cos(a),b*sin(a),z).normalize()
 if(i%240)axis.set(.48*axis.x,.48*axis.y,z>0?1:-1).normalize()
 for(let j=0;j<steps;j++){
  const k=i+j
  quantiles.set([phase,speed,tint],3*k)
  if(j)segments.push(k-1,k)
 }
 for(let l=0;l<states.length;l++){
  const xyz=states[l].array,seedPoint=new T.Vector3().fromArray(xyz,3*i)
  const scale=(.36+.048*l)/(2*l+3)
  const g=new T.Vector3(),mid=new T.Vector3(),v=new T.Vector3()
  function field(p,out){
   const radial=-1/(scale*Math.max(.0001,p.length()))
   const q=Math.max(.0001,p.x*p.x+p.y*p.y)
   const slope=l?Math.tan(l*Math.atan2(p.y,p.x)):0
   g.copy(p).multiplyScalar(radial)
   g.x+=2*l*(p.x+p.y*slope)/q
   g.y+=2*l*(p.y-p.x*slope)/q
   g.addScaledVector(axis,-g.dot(axis))
   out.crossVectors(g,axis).multiplyScalar(4).add(g).normalize()
  }
  const step=.0075+.002*l
  for(const sign of [-1,1]){
   const p=seedPoint.clone()
   for(let j=40;j>=0&&j<steps;j+=sign){
    p.toArray(xyz,3*(i+j))
    field(p,v)
    mid.copy(p).addScaledVector(v,sign*step*.5)
    field(mid,v)
    p.addScaledVector(v,sign*step)
   }
  }
 }
}

const dust=new T.BufferGeometry()
attr(dust,'noise',quantiles)
const paths=new T.BufferGeometry()
paths.setAttribute('noise',dust.attributes.noise)
paths.setIndex(segments)
const along=Float32Array.from({length:count},(_,i)=>(i%steps)/(steps-1))
dust.setAttribute('along',new T.BufferAttribute(along,1))
paths.setAttribute('along',dust.attributes.along)
const common={time:now,sigma,mu,pixel:{value:Math.min(devicePixelRatio,2)},blend:{value:0},pulse:{value:0},height:{value:orbitalY}}
const moteShader=`
 attribute float along; attribute vec3 nextState,noise;
 uniform float time,pixel,blend,pulse,height;
 varying vec4 hue;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
 vec3 p=mix(position,nextState,blend);
 float phase=fract(along+noise.x-time*noise.y);
 float fade=smoothstep(0.,.12,along)*(1.-smoothstep(.85,1.,along));
 p.xy=rot(.17+.09*time)*p.xy;
 p.xz=rot(.29*sin(time*.32))*p.xz;
 p.yz=rot(-.22+.105*cos(time*.24))*p.yz;
 float bright=pow(phase,6.);
 vec3 color=mix(vec3(.34,.25,.88),vec3(.74,.86,1.),bright);
 if(noise.z>.935)color=vec3(1.,.49,.48);
 float alpha=fade*
 #ifdef TRACE
 (.019+.29*bright)*
 #else
 (.06+.94*pow(phase,23.))*
 #endif
 (1.-smoothstep(.75,1.17,length(p)));
 #ifdef FLOOR_ECHO
 float r=length(p.xy);
 p=vec3(p.x,.01+.06*abs(p.z),p.y)*(1.+pulse*3.);
 alpha*=.56*smoothstep(.16,.48,r)*sin(pulse*3.14159265);
 #else
 p.y+=height;
 alpha*=smoothstep(1.025,1.22,p.y);
 #endif
 hue=vec4(color,alpha);
 gl_PointSize=pixel*(1.14+pow(phase,18.)*1.63);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`
function motes(defines){
 const Obj=defines.TRACE?T.LineSegments:T.Points
 const obj=new Obj(defines.TRACE?paths:dust,new T.ShaderMaterial({
  defines,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:common,vertexShader:moteShader,
  fragmentShader:defines.TRACE?`varying vec4 hue;void main(){gl_FragColor=hue;}`:`varying vec4 hue;void main(){gl_FragColor=vec4(hue.rgb,hue.a*(1.-smoothstep(.09,.5,length(gl_PointCoord-.5))));}`
 }))
 obj.frustumCulled=false;room.add(obj);return obj
}
const cloud=motes({}),echo=motes({FLOOR_ECHO:1})
motes({TRACE:1})
const reflection=new T.Mesh(new T.PlaneGeometry(24,24),new T.ShaderMaterial({
 uniforms:common,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 floorPos;void main(){
 floorPos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec2 floorPos; uniform float pulse;
 void main(){
 vec2 p=floorPos;
 float r=length(p);
 float streak=.48+.32*sin(294.*p.x+sin(p.y*12.))+.2*sin(p.x*123.);
 float column=exp(-abs(p.x)*2.8)*(.42+.58*streak);
 float wave=exp(-16.*pow(abs(r-pulse*3.),2.))*sin(pulse*3.14159);
 vec3 tint=mix(vec3(.32,.24,.66),vec3(.73,.63,1.),column);
 gl_FragColor=vec4(tint,(.05+.24*column+.17*wave)*exp(-r*.29));
 }`
}))
reflection.rotation.x=-Math.PI/2;room.add(reflection)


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
 float w=.055+sigma*.37;
 float crest=exp(-r*r/(w*w*2.));
 float fringe=sin(49.*r-3.*time+sin(z*16.));
 float side=exp(-pow(abs(x-.74+.08*sin(z*8.)),2.)*35.);
 p.y=.004+(.084+.38*exp(-sigma*8.))*crest+.08*side*(1.+fringe)*(.6+.4*sin(21.*z+time));
 float mask=smoothstep(.23,.45,x)*(1.-smoothstep(.86,1.1,x))*(1.-smoothstep(.48,.73,abs(z)));
 hue=vec4(mix(vec3(.57,.24,.77),vec3(1.,.58,.47),smoothstep(.025,.20,p.y)),mask*(.042+.25*smoothstep(.01,.32,p.y)));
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
 p.y=u*1.65;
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
 float v=exp(-dot(coord*vec2(1.,1.),coord*vec2(1.,1.))*14.);
 gl_FragColor=vec4(.36,.28,.96,v*(.19-.18*sigma));}`
}))
room.add(halo)

// A distant discharge, fixed to a gallery for its entire lifetime.
const source=new T.Vector3(),age={value:0}
const still=matchMedia('(prefers-reduced-motion: reduce)')
const discharge=new T.Group()
room.add(discharge)
let nextLight=4.5,started=-10,side=Math.random()<.5?1:-1
function lightGallery(t,az,ratio){
 if(t>=nextLight){
  started=t
  nextLight=t+10+Math.random()*16
  const arc=Math.min(.94,ratio*.49+.09)*(.74+.22*Math.random())
  const step=tau/16
  const target=az+Math.PI+side*arc
  const a=T.MathUtils.lerp(target,(Math.floor(target/step)+.5)*step,.32)
  source.set(5.3*sin(a),.76+Math.random()*1.28,5.3*cos(a))
  side=Math.random()<.78?-side:side
 }
 age.value=t-started
 discharge.visible=!still.matches&&age.value>=0&&age.value<3.4
 if(!discharge.visible)return
 mist.position.copy(source);mist.quaternion.copy(cam.quaternion)
 spill.position.set(source.x,.006,source.z)
 spill.rotation.order='YXZ'
 spill.rotation.y=Math.atan2(source.x,source.z)
}
const lightUniforms={source:{value:source},age}
const envelope=`
 uniform float age;
 float energy(float t){
  return smoothstep(0.,.23,t)*exp(-max(0.,t-.23)*2.25)*(1.-smoothstep(2.4,3.4,t));
 }`
const scatter=new T.ShaderMaterial({
 uniforms:lightUniforms,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:envelope+`
 uniform vec3 source;
 varying float strength;
 void main(){
  vec3 d=position-source;
  float r=length(d*vec3(1.,.68,1.));
  float facets=.48+.52*pow(abs(sin(position.x*39.+position.z*73.)),8.);
  strength=facets*length(color)*energy(age-.095*r)*exp(-r*.84);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying float strength;
 void main(){gl_FragColor=vec4(.055,.49,1.,strength*5.8);}`
})
for(const {shape,tier} of banks){
 if(tier===1){
  const glints=new T.LineSegments(shape.geometry,scatter)
  glints.renderOrder=2;discharge.add(glints)
 }
}
function diffusion(floor){
 const plane=new T.Mesh(new T.PlaneGeometry(7,7),new T.ShaderMaterial({
  uniforms:lightUniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`varying vec2 p;
  void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:envelope+`
  varying vec2 p;
  void main(){
   float r=length(p*vec2(1.,.78));
   float a=energy(age)*(.65*exp(-r*r*.53)+.4*exp(-r*r*3.));
   vec3 c=vec3(.025,.25,1.);
   ${floor?`a=energy((age-.14)*.74)*exp(-p.x*p.x*1.76-p.y*p.y*.26)*(.16+.09*sin(p.x*112.+sin(p.y*7.)));`:''}
   gl_FragColor=vec4(c,a*(1.-smoothstep(2.45,3.48,length(p))));
  }`
 }))
 discharge.add(plane);return plane
}
const mist=diffusion(false),spill=diffusion(true)
spill.rotation.x=-Math.PI/2
// Draw a depth-only pass after the transparent galleries. Only the discharge
// sees these solid cores, so the unlit chamber retains its fine line work.
const cores=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({
 transparent:true,colorWrite:false,depthWrite:true,side:T.DoubleSide
}),48)
const pier=new T.Object3D()
for(let i=0;i<48;i++){
 const a=(Math.floor(i/3)+.5)*tau/16
 const rib=i%3
 const x=[0,.393,-.418][rib],r=[3.96,4.08,3.86][rib]
 pier.position.set(r*sin(a)+x*cos(a),3.4,r*cos(a)-x*sin(a))
 pier.rotation.y=a
 pier.scale.set([.53,.11,.045][rib],6.8,[.48,.28,.32][rib])
 pier.updateMatrix()
 cores.setMatrixAt(i,pier.matrix)
}
cores.frustumCulled=false
cores.renderOrder=1
discharge.add(cores)
mist.renderOrder=spill.renderOrder=2
const anchor=new T.Vector3()
return {setClay(on){skin.uniforms.clay.value=+on},draw(ctx,w,h,time,travel=0,wide=true,turn=0,pitch=0,study=0,zoom=1){
 if(cv.width!==ctx.canvas.width||cv.height!==ctx.canvas.height)renderer.setSize(ctx.canvas.width,ctx.canvas.height,false)
 const mode=travel>.01?0:study
 const ratio=w/h,H=Math.max(2.82,1.58/ratio)/zoom/(1-travel*(wide?.42:.11))
 const distance=3.2,az=turn*(1-travel),el=T.MathUtils.clamp(-.255+pitch*(1-travel),-1.54,1.54)
 cam.position.setFromSphericalCoords(distance,Math.PI/2-el,az)
 const focus=1.035-.13*T.MathUtils.smoothstep(zoom,1,3) - (study===1 ? .395*(1-T.MathUtils.smoothstep(zoom,3.6,7)) : 0)
 cam.position.z-=.089*T.MathUtils.smoothstep(zoom,2,5);cam.position.y+=focus;cam.lookAt(0,focus,-.089*T.MathUtils.smoothstep(zoom,2,5))
 cam.fov=2*Math.atan(H/(2*distance))*180/Math.PI
 cam.aspect=ratio
 cam.setViewOffset(w,h,(wide?.25:.03)*travel*w,0,w,h)
 curtain.material.opacity=T.MathUtils.smoothstep(cam.position.z,-1,1)
 lightGallery(time,az,ratio)
 now.value=time
 const t=time%18,stage=t/3.6,index=Math.floor(stage)
 if(dust.attributes.position!==states[index]){
  dust.setAttribute('position',states[index])
  dust.setAttribute('nextState',states[(index+1)%5])
  paths.setAttribute('position',states[index])
  paths.setAttribute('nextState',states[(index+1)%5])
 }
 common.blend.value=T.MathUtils.smoothstep(stage-index,.54,1)
 common.pulse.value=T.MathUtils.smoothstep(t,10.8,14.35)
 echo.visible=t>10.8&&t<14.35
 const flash=T.MathUtils.smoothstep(t,10.28,10.8)*(1-T.MathUtils.smoothstep(t,11.58,13.95))
 // Three breaths per cycle. The palms anticipate the bright orbital transition.
 breath.value=.5+.5*cos((t-10.8)*Math.PI/3)
 offering.value=T.MathUtils.smoothstep(t,7.55,10.92)*(1-T.MathUtils.smoothstep(t,11.65,15.85))
 const [mean,spread]=posterior(t)
 mu.value=mean;sigma.value=spread;skin.uniforms.clarity.value=flash
 for(const {shape,angle,tier} of banks){
  const near=tier?0:T.MathUtils.smoothstep(cos(angle-az)*cos(el),.64,.91)
  shape.material.opacity=(1-near)*(.78+.48*flash)
 }

 room.visible=mode!==1;wire.visible=mode===3;skin.uniforms.jade.value=+(mode===2)
 halo.position.set(0,orbitalY,0);halo.quaternion.copy(cam.quaternion);halo.translateZ(-.48)
 skyCam.aspect=ratio;skyCam.quaternion.copy(cam.quaternion);skyCam.updateProjectionMatrix()
 renderer.clear()
 if(room.visible)renderer.render(dustSky,skyCam)
 renderer.clearDepth()
 renderer.render(scene,cam);ctx.drawImage(cv,0,0,w,h)
 const bend=.045*breath.value+.29*offering.value
 anchor.set(.122,-.028,.173).applyAxisAngle(new T.Vector3(-.116,0,.087).normalize(),bend)
 anchor.add(new T.Vector3(.15,.556+.003*breath.value+.006*offering.value,-.125)).project(cam)
 return {x:(anchor.x+1)*w/2,y:(1-anchor.y)*h/2,scale:h/H/9}
}}
})(window.arcanaBody)
delete window.arcanaBody
document.dispatchEvent(new Event('figure-ready'))
