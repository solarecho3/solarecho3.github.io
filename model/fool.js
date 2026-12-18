window.foolScene=(function(foolData){
const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,100);
const canvas=document.createElement('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
const geo=new T.BufferGeometry(), decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(decode(foolData.pos)),n=>n/60000),3));
geo.setIndex(new T.BufferAttribute(new Uint32Array(decode(foolData.ind)),1));
geo.computeVertexNormals();
const inv=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...foolData.rot).invert()))
const skin=new T.ShaderMaterial({
extensions:{derivatives:true},uniforms:{inversePose:{value:inv},base:{value:new T.Vector3(...foolData.origin)},size:{value:foolData.scale},jade:{value:0}},
vertexShader:`
varying vec3 n,p; uniform mat3 inversePose; uniform vec3 base; uniform float size;
void main(){n=normalMatrix*normal;p=inversePose*(position-base)/size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`
varying vec3 n,p; uniform float jade;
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
 vec3 c=vec3(.008,.018,.037)+vec3(.035,.10,.20)*key+vec3(.09,.29,.66)*pow(key,6.)+vec3(.62,.86,1.)*pow(key,42.);
 c+=vec3(.23,.39,.65)*pow(rim,18.);
 c+=edge*mix(vec3(.1,.65,1.),vec3(1.3,.48,.13),smoothstep(-.35,.45,N.x));
 float face=smoothstep(-.48,-.212,p.y);
 vec3 cyan=mix(vec3(.21,.79,1.),vec3(.65,1.,.49),jade);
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
  float upper=.026*pow(r,.84),lower=-.012*pow(r,.71);
  float lid=min(min(upper-v,v-lower),.053-abs(.053*u));
  float softness=clamp(fwidth(lid)*.65,.0015,.008);
  float iris=smoothstep(-softness-.001,softness+.004,lid);
  float falloff=exp(-145.*max(0.,-lid));
  c+=smoothstep(.18,.222,p.z)*((cyan*.52+vec3(.33))*iris+cyan*.27*falloff+vec3(.24)*iris*exp(-2.*u*u));
 }
 gl_FragColor=vec4(c,1.);
}`})
const man=new T.Mesh(geo,skin);scene.add(man)
const wire=new T.Mesh(geo,new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.23,color:0x55cdff}))
wire.visible=false;scene.add(wire)

const group=new T.Group();scene.add(group)
const clay=new T.MeshStandardMaterial({color:0x555663,roughness:.68})
scene.add(new T.HemisphereLight(0xfffaff,0x7582a3,1))
const fill=new T.DirectionalLight(0xffefd9,1.65);fill.position.set(1,2,1);scene.add(fill)
// Coordinates of the eye recesses on the reduced surface.
const eyes=new T.Group();scene.add(eyes)
const flare=document.createElement('canvas');flare.width=flare.height=128
const ink=flare.getContext('2d'),radial=ink.createRadialGradient(64,64,0,64,64,64)
for(const [r,a] of [[0,1],[.12,.97],[.27,.48],[.51,.11],[1,0]])radial.addColorStop(r,'rgba(255,255,255,'+a+')')
ink.fillStyle=radial;ink.fillRect(0,0,128,128)
const tex=new T.CanvasTexture(flare)
function light(parent,p,size,color,opacity=1){
 const s=new T.Sprite(new T.SpriteMaterial({map:tex,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 s.position.fromArray(p);s.scale.setScalar(size);parent.add(s);return s
}
let seed=1771
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
group.rotation.y=1.16
function lines(points,color,opacity=1,parent=group){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const o=new T.LineSegments(g,new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
 parent.add(o);return o
}
// Closed rock shell. Every ring shares its boundary with the next.
const tau=Math.PI*2,N=86, rock=[], faces=[],tint=[]
function section(a){
 const x=Math.cos(a), z=Math.sin(a)
 const r=1/(1+.048*Math.sin(7*a)+.033*Math.cos(17*a)+.02*Math.sin(29*a))
 return [.52*r*Math.sign(x)*Math.pow(Math.abs(x),.59),.43*r*Math.sign(z)*Math.pow(Math.abs(z),.79)]
}
const bands=[[0,0],[.15,0],[.32,0],[.5,0],[.66,0],[.8,0],[.9,0],[1,0],[.97,.041],[.92,.094],[.79,.16],[.64,.222],[.43,.284],[.22,.342],[0,.406]]
let prevStart=0,prevCount=0
for(let j=0;j<bands.length;j++){
 const [r,drop]=bands[j],last=j===bands.length-1
 const start=rock.length/3,count=r?Math.round(N*r):1
 for(let i=0;i<count;i++){
  const a=tau*(i+.32*(j%2))/count,[dx,dz]=section(a)
  const stretch=r*(1+(rand()-.5)*(drop?.18:.052))
  const x=.618+dx*stretch-.23*drop,z=-.13+dz*stretch
  const flat=T.MathUtils.smoothstep(Math.hypot(x-.21,z+.05),.09,.2)
  const relief=(.012*Math.sin(22*x+7*z)+.021*(rand()-.48)+.037*Math.cos(12*z)*Math.max(0,x-.36))*flat
  rock.push(x,-.5-drop+(r?relief+(drop?.1*(rand()-.5):0):0),z)
  const c=new T.Color(j<=7?0xff432a:j===8?0xfe1754:0x6149ff)
  c.multiplyScalar((.55+rand()*.45)*(j>9?.65:1));tint.push(...c.toArray())
 }
 // Zip adjacent rings by angular progress. Each pole is a single vertex.
 if(j){
  let a=0,b=0
  while(a<prevCount||b<count){
   const u=prevStart+a%prevCount,v=start+b%count
   if((a+1)*count<=(b+1)*prevCount){
    a++
    if(prevCount>1)faces.push(v,prevStart+a%prevCount,u)
   }else{
    b++
    if(count>1)faces.push(v,start+b%count,u)
   }
  }
 }
 prevStart=start;prevCount=count
}
const slab=new T.BufferGeometry()
slab.setAttribute('position',new T.Float32BufferAttribute(rock,3));slab.setAttribute('color',new T.Float32BufferAttribute(tint,3));slab.setIndex(faces)
group.add(new T.Mesh(slab,new T.MeshBasicMaterial({color:0x090414,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})))
group.add(new T.Mesh(slab,new T.MeshBasicMaterial({vertexColors:true,wireframe:true,transparent:true,opacity:.75,side:T.DoubleSide})))
// A closed circular mountain belt, with a lower, broken inner escarpment.
const peaks=[],mount=[],colorsM=[],M=420
for(let j=0;j<=18;j++)for(let i=0;i<M;i++){
 const a=tau*i/M,t=j/18
 const noise=(n,p=0)=>Math.sin(a*n+p)
 const ridge=.20+.087*noise(9)+.065*noise(17,2)+.045*noise(37)+.025*noise(63)
 const crown=Math.pow(Math.sin(Math.PI*t),1.35)*(.92+.16*rand())
 const R=1.26+.78*t+.09*noise(4)+.071*(rand()-.5)
 const y=-.738+ridge*crown+.055*(rand()-.5)
 peaks.push(R*Math.cos(a),y,R*Math.sin(a))
 const c=new T.Color(0x3138dd).lerp(new T.Color(0x28cbe8),Math.max(0,crown-.08)).lerp(new T.Color(0xf3468b),.48*Math.pow(crown,6))
 colorsM.push(...c.multiplyScalar(.41).toArray())
 if(j){const k=j*M+i,l=j*M+(i+1)%M;mount.push(k,l,l-M,l-M,k-M,k)}
}
const mg=new T.BufferGeometry()
mg.setAttribute('position',new T.Float32BufferAttribute(peaks,3));mg.setAttribute('color',new T.Float32BufferAttribute(colorsM,3));mg.setIndex(mount)
const hills=new T.ShaderMaterial({wireframe:true,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec4 hue;void main(){vec4 v=modelViewMatrix*vec4(position,1.);hue=vec4(color, .32*smoothstep(-.12,.72,-dot(vec2(viewMatrix[0].z,viewMatrix[2].z),(modelMatrix*vec4(position,1.)).xz)+.55*pow(abs(viewMatrix[1].z),6.)));gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec4 hue;void main(){gl_FragColor=hue;}`})
group.add(new T.Mesh(mg,hills))

// Preserve the established random sequence for the remaining scenery.
for(let i=0;i<48000;i++)rand()
function cloud(pts,cols,size){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 const m=new T.Points(g,new T.PointsMaterial({vertexColors:true,size,sizeAttenuation:false,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 group.add(m);return m
}
// Perspective sky is independent of the orthographic stage, even at extreme zoom.
const skyScene=new T.Scene(),skyCam=new T.PerspectiveCamera(54,1,.01,20)
const skyRotation=new T.Quaternion()
renderer.autoClear=false
function paint(){
 skyCam.aspect=cam.right===cam.left?1:(cam.right-cam.left)/(cam.top-cam.bottom)
 // Keep the distant limb against the outer rays as the stage changes aspect.
 skyCam.fov=2*Math.atan(skyHalfHeight(skyCam.aspect))*180/Math.PI
 skyCam.updateProjectionMatrix()
 skyCam.quaternion.copy(cam.quaternion)
 renderer.clear()
 if(group.visible)renderer.render(skyScene,skyCam)
 renderer.clearDepth()
 renderer.render(scene,cam)
}
const apex=[-.3855,1.1775,-.615]
const rays=[],rayColors=[],grains=[],tints=[]
// Project the posed surface from the star once. Perspective-correct inverse
// depth gives the nearest crossing for each shaft, independent of the camera.
const shafts=[],bins=Array.from({length:128},()=>[])
const bin=x=>Math.min(127,Math.max(0,Math.floor(64+48*x)))
for(let i=0;i<212;i++){
 const a=rand()*tau,r=i<113?1.14:Math.sqrt(rand())*.48
 const x=i<113?r*Math.cos(a):.33+r*Math.cos(a)
 const z=i<113?r*Math.sin(a):.55+r*Math.sin(a)
 const shaft={x,z,stop:2.95}
 bins[bin(x)].push(shaft);shafts.push(shaft)
}
const projected=geo.attributes.position.clone().applyMatrix4(new T.Matrix4().makeRotationY(-group.rotation.y)).array
for(let i=0;i<projected.length;i+=3){
 const q=1/(apex[1]-projected[i+1])
 projected[i]=(projected[i]-apex[0])*q;projected[i+1]=q;projected[i+2]=(projected[i+2]-apex[2])*q
}
const indices=geo.index.array
for(let i=0;i<indices.length;i+=3){
 const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,p=projected
 const x=p[a],z=p[a+2],bx=p[b]-x,bz=p[b+2]-z,cx=p[c]-x,cz=p[c+2]-z
 const det=bx*cz-bz*cx
 if(Math.abs(det)<1e-13)continue
 const end=bin(Math.max(x,p[b],p[c]))
 for(let k=bin(Math.min(x,p[b],p[c]));k<=end;k++)for(const ray of bins[k]){
  const u=((ray.x-x)*cz-(ray.z-z)*cx)/det,v=((ray.z-z)*bx-(ray.x-x)*bz)/det
  if(u>=0&&v>=0&&u+v<=1)ray.stop=Math.min(ray.stop,1/((1-u-v)*p[a+1]+u*p[b+1]+v*p[c+1]))
 }
}
// Leave room for the silhouette in the cover view and quiet the near curtain.
function beamPower(x,z,t){
 const X=apex[0]+t*x,Z=apex[2]+t*z
 const smooth=T.MathUtils.smoothstep
 const near=1-smooth(Math.hypot(X,Z),.18,.67)
 const silhouette=(1-smooth(Math.abs(X),.09,.42))*smooth(t,.43,.82)*(1-smooth(t,1.62,1.95))
 const front=smooth(Z,-.24,.24)
 return (1-smooth(t,1.39,2.95))*(1-.52*near)*(1-silhouette*(.34+.46*front))*(1-.24*front)
}
const sparks=cloud(new Float32Array(shafts.length*3),new Float32Array(shafts.length*3),2.7)
sparks.material.map=tex
sparks.material.size=Math.min(devicePixelRatio,2)*4.2
sparks.frustumCulled=false
function shimmer(time){
 const {position,color}=sparks.geometry.attributes
 shafts.forEach(({x,z,stop},i)=>{
  const period=2.85+2.35*(.5+.5*Math.sin(174.7*i))
  const u=(time/period+i*.61803398875)%1
  const t=.04+(stop-.04)*u
  const beat=.5+.5*Math.sin(i*6.73+time*(4.3+2.2*Math.cos(i*18.5)))
  const energy=beamPower(x,z,t)*Math.sin(Math.PI*u)**.65*(.14+1.48*beat**5)
  position.setXYZ(i,apex[0]+x*t,apex[1]-t,apex[2]+z*t)
  color.setXYZ(i,energy,energy*(.16+.39*beat),energy*.34)
 })
 position.needsUpdate=color.needsUpdate=true
}
for(const {x,z,stop} of shafts){
 const fade=t=>beamPower(x,z,t)
 for(let k=0;k<12;k++)for(const t of [k*stop/12,(k+1)*stop/12]){
  const f=fade(t)
  rays.push(apex[0]+t*x,apex[1]-t,apex[2]+t*z)
  rayColors.push(f,.012*f,.052*f)
 }
 for(let j=0;j<stop*23;j++){
  const t=rand()*stop,b=(.13+.59*rand()**2)*fade(t)
  grains.push(apex[0]+t*x,apex[1]-t,apex[2]+t*z)
  tints.push(b,b*.115,b*.19)
 }
}
const beam=lines(rays,0xffffff,.105)
beam.geometry.setAttribute('color',new T.Float32BufferAttribute(rayColors,3))
beam.material.vertexColors=true
cloud(grains,tints,1.25)

light(group,apex,.23,0xff1639,.8);light(group,apex,.069,0xffb989);light(group,apex,.023,0xffffff)
const spokes=[]
for(let i=0;i<12;i++){
 const a=i*Math.PI/6,r=i%3?.034:.112
 spokes.push(...apex,apex[0]+r*Math.cos(a),apex[1]+r*Math.sin(a),apex[2])
}
lines(spokes,0xffc688,.65)
const globe=new T.SphereGeometry(2.36,90,60)
// Sample the atmosphere on the sphere so the bands stay continuous at the poles and seam.
const moon=new T.Mesh(globe,new T.ShaderMaterial({
 vertexShader:`varying vec3 n,viewRay;
 void main(){n=normal;viewRay=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 n,viewRay;
 float hash(vec3 p){
   p=fract(p*.1031);
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float noise3(vec3 p){
   vec3 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec3 e=vec3(1,0,0);
   return mix(mix(mix(hash(i),hash(i+e.xyy),f.x),
                  mix(hash(i+e.yxy),hash(i+e.xxy),f.x),f.y),
              mix(mix(hash(i+e.yyx),hash(i+e.xyx),f.x),
                  mix(hash(i+e.yxx),hash(i+1.),f.x),f.y),f.z);
 }
 void main(){
   vec3 N=normalize(n);
   vec3 axis=normalize(vec3(.09,1.,-.22));
   float lat=dot(N,axis);
   vec3 p=N*5.+axis*lat*9.;
   float shear=noise3(p)-.5;
   float eddy=noise3(p*3.1+shear*2.7)-.5;
   float wisps=noise3(p*8.+eddy*3.)-.5;
   // Wind shear folds smaller cloud filaments into the broad belts.
   float curl=noise3(p*13.+axis*(eddy*8.+wisps*4.))-.5;
   float u=lat+.063*shear+.027*eddy+.011*wisps+.004*curl;
   float belts=.47+.19*sin(19.*u+1.4*sin(8.*u))+.13*sin(46.*u)+.08*sin(105.*u);
   float filament=sin(182.*u+eddy*3.)*.05+curl*.13+wisps*.10;
   vec3 gas=mix(vec3(.018,.045,.17),vec3(.107,.31,.61),belts+filament);
   // Overhead, slightly behind the globe, leaving a curved terminator.
   float sun=dot(N,normalize(vec3(-.49,1.,.035)));
   float day=smoothstep(-.09,.23,sun)*(.49+.51*max(sun,0.));
   float limb=pow(1.-abs(dot(N,normalize(viewRay))),3.);
   vec3 color=vec3(.002,.004,.012)+gas*(.021+vec3(1.08,1.21,1.31)*day);
   color+=vec3(.065,.27,.55)*limb*(.066+.51*day);
   gl_FragColor=vec4(color,1.);
 }`}))
// Thin optical shell. The tangent altitude controls the column of gas
// along each sightline, with a much shorter path over the visible disk.
const atmosphere=new T.Mesh(globe,new T.ShaderMaterial({
 // Add radiance without increasing the layer's coverage over the distant sky.
 transparent:true,depthWrite:false,blending:T.CustomBlending,
 blendSrc:T.OneFactor,blendDst:T.OneFactor,
 blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
 vertexShader:`
 varying vec3 ray,center;
 void main(){
   center=modelMatrix[3].xyz-cameraPosition;
   ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec3 ray,center;
 void main(){
   vec3 sight=normalize(ray);
   vec3 tangent=sight*dot(center,sight)-center;
   float altitude=length(tangent)/2.36-1.;
   vec3 sunDir=normalize(vec3(-.49,1.,.035));
   float light=smoothstep(-.19,.54,dot(normalize(tangent),sunDir));
   // Single Rayleigh scattering: normalized inverse fourth powers at
   // 650, 530 and 450 nm, with the unpolarized phase function.
   float mu=dot(sight,sunDir);
   float phase=.75*(1.+mu*mu);
   float column=exp(-max(altitude,0.)*159.+min(altitude,0.)*105.);
   vec3 scatter=1.-exp(-vec3(.23,.52,1.)*column*1.48);
   gl_FragColor=vec4(scatter*phase*(.065+.96*light),0.);
 }`
}))
atmosphere.scale.setScalar(1.035)
moon.add(atmosphere)
const up=new T.Vector3(0,1,0);skyScene.add(moon)
moon.position.set(-4.49,1.05,-8.7).applyAxisAngle(up,group.rotation.y)
function skyHalfHeight(aspect){return .45*Math.max(1,.585/aspect)}
const openingPlanet=new T.Vector3(),rightAxis=new T.Vector3(1,0,0)
function openingOffset(ratio,heading,height,narrow){
 // At rest only: center the orthographic fan over the perspective silhouette.
 // Keep this independent of user yaw and pitch so orbit still has parallax.
 const legacy=-.049*narrow
 if(ratio>=1)return legacy
 const planet=openingPlanet.copy(moon.position)
   .applyAxisAngle(up,-group.rotation.y-heading).applyAxisAngle(rightAxis,-.149)
 const depth=-planet.z,r=globe.parameters.radius
 const limbCenter=planet.x*depth/(depth*depth-r*r)
 const starX=apex[0]*Math.cos(heading)-apex[2]*Math.sin(heading)
 const aligned=starX-height*limbCenter/(2*skyHalfHeight(ratio))
 return T.MathUtils.lerp(aligned,legacy,T.MathUtils.smoothstep(ratio,.88,1))
}
// A step builds from the fixed rock to the lifted heel, then breaks into points.
const stepTime={value:0}, path=[], edges=[], seeds=[], facets=[]
let state=314
function jitter(){state=Math.imul(1664525,state)+1013904223>>>0;return state/4294967296-.5}
const rows=18,cols=8
for(let i=0;i<=rows;i++){
 const row=[]
 for(let j=0;j<=cols;j++){
  const u=(i+.56*jitter())/rows,v=(j+.55*jitter())/cols*2-1
  const rim=Math.pow(Math.abs(v),3)
  const x=.169-.542*u+.047*rim*jitter()
  const z=-.096+.354*u+v*(.121+.023*Math.sin(13*u)-.049*u*u)
  const y=-.5+.024*T.MathUtils.smoothstep(u,.05,.68)-.052*rim*(.63+jitter())+.008*jitter()
  row.push([x,y,z])
 }
 path.push(row)
}
function facet(a,b,c){
 const center=a.map((v,k)=>(v+b[k]+c[k])/3)
 const start=.6+(.17-center[0])*7.6+Math.abs(center[2]+.096-(.17-center[0])*.65)*5+.54*jitter()
 const key=[start,jitter(),jitter()]
 for(let k=0;k<3;k++){
  facets.push(...[a,b,c][k]);edges.push(+(k===0),+(k===1),+(k===2));seeds.push(...key)
 }
}
for(let i=1;i<=rows;i++)for(let j=1;j<=cols;j++){
 const a=path[i-1][j-1],b=path[i][j-1],c=path[i][j],d=path[i-1][j]
 if(jitter()>0){facet(a,b,c);facet(a,c,d)}else{facet(a,b,d);facet(d,b,c)}
}
// Close the sides with a fractured violet keel.
const rim=path.map(r=>r[0]).concat(path[rows].slice(1),path.slice(0,rows).reverse().map(r=>r[cols]),path[0].slice(1,cols).reverse())
const keel=rim.map(([x,y,z])=>[x+.018,y-.048+.039*jitter(),z*.76+(.015-.65*x)*.24])
for(let i=0;i<rim.length;i++){
 const n=(i+1)%rim.length
 facet(rim[i],rim[n],keel[i]);facet(keel[i],keel[n],rim[n])
}
for(let i=1;i<=rows;i++){
 const a=keel[i-1],b=keel[i],c=keel[rows*2+cols-i],d=keel[rows*2+cols-i+1]
 facet(a,b,c);facet(c,d,a)
}
for(const k of [rows,rows*2+cols])for(let i=1;i<cols;i++)facet(keel[k],keel[k+i],keel[(k+i+1)%keel.length])
const landing=new T.BufferGeometry()
for(const [name,data] of Object.entries({position:facets,bary:edges,seed:seeds}))landing.setAttribute(name,new T.Float32BufferAttribute(data,3))
const birth=new T.ShaderMaterial({
 side:T.DoubleSide,transparent:true,uniforms:{time:stepTime},extensions:{derivatives:true},
 vertexShader:`
 uniform float time;
 attribute vec3 bary,seed;
 varying vec3 edge;
 varying float age,depth,shade,loss;
 void main(){
  edge=bary;shade=seed.y;
  age=time-seed.x;
  loss=smoothstep(6.45,7.95,time-.42*seed.x+.53*seed.z);
  float rise=1.-smoothstep(-.2,1.1,age);
  vec3 p=position;
  depth=smoothstep(.494,.563,-p.y);
  p+=vec3(seed.y*.054,-.108+seed.z*.09,seed.z*.068)*(rise+loss*1.35);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec3 edge;
 varying float age,depth,shade,loss;
 void main(){
  if(age<0.||loss>.995)discard;
  vec3 dist=edge/max(fwidth(edge),vec3(.00001));
  float line=1.-smoothstep(.07,.98,min(dist.x,min(dist.y,dist.z)));
  float dotSize=min(max(dist.x,dist.y),min(max(dist.y,dist.z),max(dist.z,dist.x)));
  float point=1.-smoothstep(.35,1.6,dotSize);
  float trace=smoothstep(.19,.84,age)*(1.-smoothstep(.12,.78,loss));
  float fill=smoothstep(.58,1.17,age)*(1.-smoothstep(0.,.48,loss));
  vec3 hot=mix(vec3(1.,.20,.057),vec3(.29,.13,.82),depth);
  vec3 hue=mix(vec3(1.,.68,.32),hot*(.81+.36*shade),smoothstep(.65,1.65,age));
  vec3 ink=mix(vec3(.046,.013,.078),hue,line);
  float glint=point*(1.-fill);
  gl_FragColor=vec4(mix(ink,vec3(1.,.93,.71),glint),max(max(line*trace,fill),glint*smoothstep(0.,.24,age))*(1.-loss));
 }`
})
const stepMesh=new T.Mesh(landing,birth)
stepMesh.renderOrder=1
group.add(stepMesh)

const anchor=new T.Vector3()
return {draw(ctx,w,h,time,travel,wide,turn,pitch,study,zoom=1){
 if(canvas.width!==ctx.canvas.width || canvas.height!==ctx.canvas.height)
  renderer.setSize(ctx.canvas.width,ctx.canvas.height,false)
 const mode=travel>.01?0:study
 group.visible=mode!==2
 skin.uniforms.jade.value=+(mode===1)
 wire.visible=mode===3
 // In portrait, bring the distant limb clear of the rail and keep the apex above it.
 const narrow=1-T.MathUtils.smoothstep(w/h,.53,.82)
 const heading=.439+.033*narrow
 const yaw=group.rotation.y+heading+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-travel)
 const tilt=T.MathUtils.clamp(-.149+pitch*(1-travel),-1.55,1.55)
 const ratio=w/h,openingHeight=Math.max(2.23,1.22/ratio)
 const H=openingHeight/zoom/(1-travel*(wide?.45:.12))
 const offset=(wide?.255:.03)*travel*ratio*H+openingOffset(ratio,heading,openingHeight,narrow)*(1-travel)/zoom
 Object.assign(cam,{left:-H*ratio/2+offset,right:H*ratio/2+offset,top:H/2,bottom:-H/2})
 cam.updateProjectionMatrix()
 cam.position.setFromSphericalCoords(5,Math.PI/2-tilt,yaw)
 const center=.345+.055*(1-T.MathUtils.smoothstep(ratio,.45,.86))/zoom
 cam.position.y+=center;cam.lookAt(0,center,0)
 shimmer(time)
 stepTime.value=(time+1.35)%10.5
 if(group.visible) window.galacticSky.draw(ctx,w,h,time,skyRotation.setFromAxisAngle(up,-group.rotation.y).multiply(cam.quaternion),h/(2*skyHalfHeight(ratio)),.86)
 paint()
 ctx.drawImage(canvas,0,0,w,h)
 anchor.set(-.19,-.474,.15).applyMatrix4(group.matrixWorld).project(cam)
 return {x:(anchor.x+1)*w/2,y:(1-anchor.y)*h/2,scale:h/H/10}
}}
})(window.foolData)
delete window.foolData
document.dispatchEvent(new Event('figure-ready'))
