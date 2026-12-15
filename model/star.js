window.starScene = createStar(window.starGeometry);
delete window.starGeometry;
document.dispatchEvent(new Event("figure-ready"));
function createStar({pos,ind,parts}) {

const T=THREE, scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.01,30)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
const cv=renderer.domElement;
const geo=new T.BufferGeometry()
function bytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer}
geo.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(pos)),3))
geo.setIndex(new T.BufferAttribute(new Uint32Array(bytes(ind)),1))
geo.computeVertexNormals()
const skin=new T.ShaderMaterial({vertexShader:`
varying vec3 n;
void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,fragmentShader:`
varying vec3 n;
void main(){
vec3 N=normalize(n);
float edge=pow(1.-abs(N.z),2.);
float rim=max(0.,dot(N,normalize(vec3(.74,.54,-.1))));
float key=max(0.,dot(N,normalize(vec3(-.6,.75,.18))));
vec3 c=vec3(.008,.018,.037)+vec3(.035,.10,.20)*key+vec3(.09,.29,.66)*pow(key,6.)+vec3(.62,.86,1.)*pow(key,42.);
c+=vec3(.23,.39,.65)*pow(rim,18.);
c+=edge*mix(vec3(.1,.65,1.),vec3(1.3,.48,.13),smoothstep(-.35,.45,N.x));
gl_FragColor=vec4(c,1.);
}`})
const man=new T.Mesh(geo,skin);scene.add(man)
const wire=new T.Mesh(geo,new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.23,color:0x55cdff}))
wire.visible=false;scene.add(wire)
const dish=new T.Group(),waves=new T.Group(),env=new T.Group();scene.add(dish,env);env.add(waves)

for(const [name,g] of Object.entries(parts)){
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
// Uniform celestial sphere. The camera stays inside at every orbit.
const sky=cloud(155000,1.08,()=>{
 const h=2*rand()-1,a=tau*rand(),r=Math.sqrt(1-h*h),v=.035+.75*rand()**7
 return [9*r*Math.cos(a),9*h+.98,9*r*Math.sin(a),v,v*.95,v*.89]
})
scene.add(sky)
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
// Two recessed emitters with soft edges. The face depth clips both layers.
const emitter=new T.SphereGeometry(.012,32,20)
const core=new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 uniforms:{tint:{value:new T.Color()},power:{value:0}},
 vertexShader:`varying vec3 facing;
 void main(){
  facing=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec3 facing;
 uniform vec3 tint;
 uniform float power;
 void main(){
  float n=max(0.,normalize(facing).z);
  float r2=max(0.,1.-n*n);
  float density=exp(-1.55*r2)*(1.-smoothstep(.38,1.,r2));
  vec3 hot=mix(tint,vec3(1.),(.62+.13*power)*exp(-3.2*r2));
  gl_FragColor=vec4(hot,density);
 }`
})
const sockets=[[-.13937,.81524,.17674],[-.11239,.81330,.22978]].map(point=>{
 const orb=new T.Mesh(emitter,core)
 orb.position.set(...point)
 eyes.add(orb)
 const haze=lamp(eyes,.06,0x52cfff)
 haze.position.copy(orb.position)
 return haze
})
const harness=new T.CatmullRomCurve3(parts['Spinal bus'].lines[0].map(p=>new T.Vector3(...p)))
const signals=new T.Group();scene.add(signals)
const pulse=Array.from({length:32},(_,i)=>lamp(signals,i===0?.094:.035,rx))
const foc=lamp(signals,.23,rx);foc.position.copy(harness.getPointAt(0))
const hand=lamp(env,.118,rx);hand.position.set(-.36,.687,.224)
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
 core.uniforms.power.value=power
 core.uniforms.tint.value.copy(blue).lerp(magenta,power)
 for(const haze of sockets){
  haze.material.color.copy(core.uniforms.tint.value)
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
  // A thin sheet travels across the hypothenar pad, turns over the
  // ulnar edge of the palm, then separates into falling strands.
  const lane=Math.sin(a)*Math.sqrt(k), edge=.16+.055*j
  const t=Math.min(1,u/edge), fall=Math.max(0,(u-edge)/(1-edge))
  const drift=.5*Math.sin(2.2*time-6*u)+.4*Math.sin(3.4*time-9*u+j)
  x=.013*lane+.002*Math.sin(2*time+a)+fall*(.031*Math.cos(a)+.013*drift)
  z=-.061+.048*(1-(1-t)**2)-.006*lane+.002*Math.cos(a)+fall*(.013+.03*lane)
  y=.686-.015*t**4-.671*fall*(.27+.73*fall)+.0015*Math.cos(a)*(1-u)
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
 renderer.render(scene,cam);
 ctx.drawImage(cv,0,0,w,h);
 if (mode) return null;
 projected.copy(glow.position).project(cam);
 return {x:(projected.x+1)*w/2,y:(1-projected.y)*h/2,scale:h/H/7};
}};
}
