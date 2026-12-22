window.starScene = createStar(window.starGeometry);
delete window.starGeometry;
document.dispatchEvent(new Event("figure-ready"));
function createStar({pos,ind,parts,head,palm}) {

const T=THREE, scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.01,30)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
const cv=renderer.domElement;
const geo=new T.BufferGeometry()
function bytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer}
geo.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(pos)),3))
geo.setIndex(new T.BufferAttribute(new Uint32Array(bytes(ind)),1))
geo.computeVertexNormals()
const pose=new T.Quaternion(...head.q)
const inv=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(pose.clone().invert()))
const skull=new Uint8Array(geo.attributes.position.count)
skull.fill(1,head.start,head.start+head.count)
geo.setAttribute('skull',new T.BufferAttribute(skull,1))
const skin=new T.ShaderMaterial({
extensions:{derivatives:true},uniforms:{inversePose:{value:inv},base:{value:new T.Vector3(...head.origin)},size:{value:head.scale},power:{value:0}},
vertexShader:`
varying vec3 n,p; attribute float skull; uniform mat3 inversePose; uniform vec3 base; uniform float size;
void main(){n=normalMatrix*normal;p=inversePose*(position-base)/size;p.y=min(p.y,skull*2.-.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`
varying vec3 n,p; uniform float power;const float jade=0.;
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
 vec3 cyan=mix(vec3(.21,.79,1.),vec3(1.,.19,.69),power);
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
const dish=new T.Group(),waves=new T.Group(),env=new T.Group();scene.add(dish,env);env.add(waves)

for(const [name,g] of Object.entries(parts)){
 if(['Spinal bus','Signal harness','Band clamps','Spinal port','Coax jumpers'].includes(name))continue
 const wave=/Wave|Capillary/.test(name), mesh=name.startsWith('Reflector')
 const points=[]
 for(const line of g.lines)for(let j=1;j<line.length;j++)points.push(...line[j-1],...line[j])
 const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const l=new T.LineSegments(b,new T.LineBasicMaterial({color:g.color,transparent:true,opacity:mesh?.31:wave?.38:.72,depthWrite:false,blending:T.AdditiveBlending}))
 if(wave){l.geometry.translate(.405,0,-.166);l.position.set(-.36,0,.248);waves.add(l)}
 else dish.add(l)
}
let seed=71;function rand(){return (seed=seed*16807%2147483647)/2147483647}
const tau=Math.PI*2
function cloud(n,size,place){
 const a=new Float32Array(3*n),c=new Float32Array(3*n)
 for(let i=0;i<n;i++){const [x,y,z,r,g,b]=place(i);a.set([x,y,z],3*i);c.set([r,g,b],3*i)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('color',new T.BufferAttribute(c,3))
 const o=new T.Points(g,new T.PointsMaterial({vertexColors:true,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 env.add(o);return o
}
// Preserve the established random sequence for the remaining scenery.
for(let i=0;i<465000;i++)rand()
const drops=cloud(3500,1.55,i=>[0,0,0,.36+rand()*.62,.58+rand()*.42,1])
const seeds=Array.from({length:3500},()=>[rand(),rand()*tau,rand(),rand()])
const pool=cloud(12000,1.25,i=>{const a=rand()*tau,r=1.75*rand()**1.65,v=rand()**3;return [-.36+r*Math.cos(a),rand()*.008,.248+r*Math.sin(a),v*(r<.13?1:.4),v*.76,v]})
// One outgoing displacement field for the filaments, spray and wave crests.
const clock={value:0}
for(const surface of [...waves.children,pool]){
 surface.material.onBeforeCompile=shader=>{
  shader.uniforms.waveTime=clock
  shader.uniforms.waveOrigin={value:surface===pool?new T.Vector2(-.36,.248):new T.Vector2()}
  shader.vertexShader='uniform float waveTime; uniform vec2 waveOrigin;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float radius=length(position.xz-waveOrigin);
   transformed.y+=.019*sin(31.*radius-waveTime*4.)*exp(-radius*1.35)*smoothstep(.0,.065,radius);
  `)
 }
}
const ripples=Array.from({length:6},()=>{
 const points=Array.from({length:161},(_,i)=>new T.Vector3(Math.cos(tau*i/160),0,Math.sin(tau*i/160)))
 const ring=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xb2ecff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 ring.position.set(-.36,.012,.248);env.add(ring);return ring
})
const glow=new T.Mesh(new T.PlaneGeometry(.53,.53),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(1.,.46,.67,1.8*exp(-length(v)*10.));}'}))
glow.rotation.x=-Math.PI/2;glow.position.set(-.36,.008,.248);env.add(glow)
// The optical path and the cable share one clock. Flight time determines
// each grain's tint, so earlier grains retain the colour they left with.
const rx=0xff62dd, tx=0xffad50
const eyes=new T.Group();scene.add(eyes)
const spriteCanvas=document.createElement('canvas');spriteCanvas.width=spriteCanvas.height=96
const brush=spriteCanvas.getContext('2d'), halo=brush.createRadialGradient(48,48,0,48,48,48)
;[ [0,1],[.09,.83],[.24,.39],[.5,.12],[1,0] ].forEach(([r,a])=>halo.addColorStop(r,'rgba(255,255,255,'+a+')'))
brush.fillStyle=halo;brush.fillRect(0,0,96,96)
const bloom=new T.CanvasTexture(spriteCanvas)
function lamp(parent,size,color){
 const o=new T.Sprite(new T.SpriteMaterial({map:bloom,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 o.scale.setScalar(size);parent.add(o);return o
}
// The surface shader lights the sockets. Only the soft halo sits above the skin.
const sockets=[-1,1].map(side=>{
 const haze=lamp(eyes,.06,0x52cfff)
 haze.position.set(side*.097,.136,.261).multiplyScalar(head.scale)
  .applyQuaternion(pose).add(skin.uniforms.base.value)
 return haze
})
// Use the actual upper truss, anchor pad, panel channel and pedestal
// coordinates. One continuous return path, including the concealed sections.
const vec=p=>new T.Vector3(...p)
const [shoe,throat]=parts['Feed supports'].lines[1].map(vec)
const panel=parts['Panel conduit'].lines[1].map(vec).reverse()
const [foot,knee,hub]=parts.Pedestal.lines[1].map(vec)
const socket=foot.clone().lerp(knee,.15)
const horn=new T.Vector3(0,1.12+.69*.292372,-.84+.69*.956305)
const harness=new T.CurvePath()
const route=[horn,throat,shoe,...panel,hub,knee,socket]
for(let i=1;i<route.length;i++) harness.add(new T.LineCurve3(route[i-1],route[i]))
// Flush ferrule on the existing foot. No freestanding receiver or bridge.
const axis=knee.clone().sub(foot).normalize()
for(const [h,r,col] of [[0,.014,0x83afed],[.008,.012,0xffb070],[.016,.01,0x87abd6]]){
 const ferrule=new T.Mesh(new T.CylinderGeometry(r,r,.007,16),new T.MeshBasicMaterial({color:col}))
 ferrule.position.copy(socket).addScaledVector(axis,h)
 ferrule.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis)
 dish.add(ferrule)
}

const signals=new T.Group();scene.add(signals)
const pulse=Array.from({length:32},(_,i)=>lamp(signals,i===0?.094:.035,rx))
const foc=lamp(signals,.23,rx);foc.position.copy(harness.getPointAt(0))
const hand=lamp(env,.118,rx);hand.position.set(-.35,.671,.207)
const magenta=new T.Color(rx),blue=new T.Color(0x47bbff)
const smooth=T.MathUtils.smoothstep
function charge(t){return smooth(t,3.37,3.69)*(1-smooth(t,5.95,7.25))}
function exchange(t){
 const outbound=t>7.4, c=outbound?tx:rx
 const transit=outbound?(t-7.65)/1.58:(t-1.94)/1.58
 pulse.forEach((o,i)=>{
  const u=transit-i*.009
  o.visible=u>=0&&u<=1
  if(!o.visible)return
  harness.getPointAt(outbound?1-u:u,o.position)
  o.material.color.setHex(c)
  o.material.opacity=1-i/32
 })
 foc.material.color.setHex(c)
 foc.material.opacity=Math.exp(-(((t-(outbound?9.31:1.91))/.19)**2))
 const power=charge(t)
 skin.uniforms.power.value=power

 for(const haze of sockets){
  haze.material.color.copy(blue).lerp(magenta,power)
  haze.material.opacity=.35+.52*power
  haze.scale.setScalar(.058+.043*power)
 }
 hand.material.opacity=.13+.85*charge(t-.3)
}

const projected = new T.Vector3();
return {draw(ctx,w,h,time,travel,wide,turn,pitch,study,zoom=1){
 if(cv.width!==ctx.canvas.width || cv.height!==ctx.canvas.height){
   renderer.setSize(ctx.canvas.width,ctx.canvas.height,false);
 }
 const mode=travel>.01?0:(study===3?0:study);
 const yaw=(mode===2?.76:0)+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-travel);
 const tilt=T.MathUtils.clamp((mode===2?.25:.14)+pitch*(1-travel),-1.55,1.55);
 const ratio=w/h;
 const viewHeight=[Math.max(2.65,2.31/ratio),Math.max(1.36,1.3/ratio),Math.max(.60,.72/ratio)][mode];
 const H=viewHeight/zoom/(1-travel*(wide?.45:.12));
 const offset=(wide?.255:.03)*travel*w;
 cam.left=-H*ratio/2+offset*H/h;
 cam.right=cam.left+H*ratio;
 cam.top=H/2;
 cam.bottom=-H/2;
 cam.updateProjectionMatrix();
 man.visible=mode!==2;
 wire.visible=study===3 && man.visible;
 dish.visible=mode!==1;
 env.visible=mode===0;
 signals.visible=mode!==1;
 const center=[new T.Vector3(0,.98,0),new T.Vector3(0,.5,.15),new T.Vector3(0,1.304,-.238)][mode]
 cam.position.setFromSphericalCoords(6,Math.PI/2-tilt,yaw).add(center);cam.lookAt(center)
 const attr=drops.geometry.attributes.position
 const cycle=time%12
 eyes.visible=mode!==2
 exchange(cycle)
 const colors=drops.geometry.attributes.color
 seeds.forEach(([s,a,k,j],i)=>{
 const splash=i>=2770
 const lifetime=splash?.54+.82*k:1.85+1.34*k
 const u=(s+time/lifetime)%1
 const signal=charge((time-u*lifetime-.32-(splash?2.44:0)+24)%12)
 let r,x,y,z
 if(!splash){
  // Baked triangle heights across the palm. Interpolate between neighboring
  // lanes, then continue over the lip along the same tangent into free fall.
  const lane=Math.sin(a)*Math.sqrt(k), edge=.16+.055*j
  const t=Math.min(1,u/edge), fall=Math.max(0,(u-edge)/(1-edge))
  const col=(lane+1)*.5*(palm.length-1),lo=Math.min(palm.length-2,Math.floor(col))
  const row=t*(palm[0].length-1),r0=Math.min(palm[0].length-2,Math.floor(row))
  const left=T.MathUtils.lerp(palm[lo][r0],palm[lo][r0+1],row-r0)
  const right=T.MathUtils.lerp(palm[lo+1][r0],palm[lo+1][r0+1],row-r0)
  const surface=T.MathUtils.lerp(left,right,col-lo)
  const drift=.5*Math.sin(2.2*time-6*u)+.4*Math.sin(3.4*time-9*u+j)
  x=(.01+.007*lane)*(1-fall)+fall*fall*(.031*Math.cos(a)+.013*drift)
  z=-.078+(.039-.00364*lane)*t+fall*(.052+.00364*lane+.03*lane*fall)
  z+=.016*(1-Math.exp(-10*fall))*(1-fall)
  y=(surface-.006+.00055+.0012*j)*(1-fall*(.15+.85*fall))
 }else{
  r=u*(.05+k*.24);x=r*Math.cos(a);z=r*Math.sin(a);y=4*u*(1-u)*.066*j
 }
 attr.setXYZ(i,x-.36,y+.006,z+.248)
 const bright=(.43+.57*j)*(splash?1:smooth(u,.018*j,.105+.023*j))
 colors.setXYZ(i,bright*(.75+.15*signal),bright*(.91-.25*signal),bright*(1-.025*signal))
 })
 attr.needsUpdate=true;colors.needsUpdate=true
 clock.value=time
 waves.children.forEach((o,i)=>{o.material.opacity=i===6?.56:.20+.49*Math.pow(.5+.5*Math.cos(4*time-i*tau/6),3);o.scale.setScalar(1+.004*Math.sin(time*3-i))})
 ripples.forEach((ring,i)=>{
 const age=(time*.21+i/6)%1
 const radius=.014+age*age*1.57
 ring.scale.setScalar(radius)
 ring.position.y=.012+.019*Math.sin(31*radius-4*time)*Math.exp(-1.35*radius)*T.MathUtils.smoothstep(radius,0,.065)
 ring.material.opacity=.92*(1-age)**2
 })

 const impact=charge(cycle-2.58);

 pool.material.opacity=.72+impact*.28;
 if(env.visible) window.galacticSky.draw(ctx,w,h,time,cam.quaternion)
 renderer.render(scene,cam);
 ctx.drawImage(cv,0,0,w,h);
 if (mode) return null;
 projected.copy(glow.position).project(cam);
 return {x:(projected.x+1)*w/2,y:(1-projected.y)*h/2,scale:h/H/7};
}};
}
