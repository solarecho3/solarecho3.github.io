// Route both figures through the same page and content timeline.
(() => {
  if (new URLSearchParams(location.search).get('figure') === '17') document.body.dataset.figure = '17';
  if (document.body.dataset.figure !== '17') return;
  document.title = 'Hyperhuman XVII — The Star · Adam Smith';
  document.querySelector('#human').setAttribute('aria-label','The Star receiving a signal and pouring light into a pool');
  const script = document.createElement('script');
  script.src = 'model/star-data.js';
  script.onload = () => {
    window.starScene = createStar(window.starGeometry);
    delete window.starGeometry;
    document.dispatchEvent(new Event('figure-ready'));
  };
  document.body.append(script);
})();
function createStar({pos,ind,parts}) {

const T=THREE, scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.01,30)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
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
 if(wave){l.geometry.translate(.405,0,-.166);l.position.set(-.405,0,.166);waves.add(l)}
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
const pool=cloud(12000,1.25,i=>{const a=rand()*tau,r=1.75*rand()**1.65,v=rand()**3;return [-.405+r*Math.cos(a),rand()*.008,.166+r*Math.sin(a),v*(r<.13?1:.4),v*.76,v]})
const ripples=Array.from({length:6},()=>{
 const points=Array.from({length:161},(_,i)=>new T.Vector3(Math.cos(tau*i/160),0,Math.sin(tau*i/160)))
 const ring=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xb2ecff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 ring.position.set(-.405,.012,.166);env.add(ring);return ring
})
const glow=new T.Mesh(new T.PlaneGeometry(.53,.53),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(1.,.46,.67,1.8*exp(-length(v)*10.));}'}))
glow.rotation.x=-Math.PI/2;glow.position.set(-.405,.008,.166);env.add(glow)
// The optical path and the cable share one clock. Flight time determines
// each grain's tint, so earlier grains retain the colour they left with.
const rx=0xff62dd, tx=0xffad50
const eyes=new T.Group();scene.add(eyes)
const eyeAnchors=[
 [[-.14337,.81843,.16613],[-.13737,.81624,.17574],[-.12756,.81963,.18375]],
 [[-.11305,.81866,.21895],[-.11039,.81430,.22878],[-.10785,.81529,.23865]]
]
const spriteCanvas=document.createElement('canvas');spriteCanvas.width=spriteCanvas.height=96
const brush=spriteCanvas.getContext('2d'), halo=brush.createRadialGradient(48,48,0,48,48,48)
;[ [0,1],[.09,.83],[.24,.39],[.5,.12],[1,0] ].forEach(([r,a])=>halo.addColorStop(r,'rgba(255,255,255,'+a+')'))
brush.fillStyle=halo;brush.fillRect(0,0,96,96)
const bloom=new T.CanvasTexture(spriteCanvas)
function lamp(parent,size,color){
 const o=new T.Sprite(new T.SpriteMaterial({map:bloom,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 o.scale.setScalar(size);parent.add(o);return o
}
const sockets=eyeAnchors.map(row=>{
 const path=new T.CatmullRomCurve3(row.map(p=>new T.Vector3(...p).add(new T.Vector3(-.002,-.001,.001))))
 const dots=Array.from({length:7},(_,i)=>{const o=lamp(eyes,.009,0x52cfff);o.position.copy(path.getPointAt(i/6));return o})
 const haze=lamp(eyes,.07,0x52cfff);haze.position.copy(path.getPointAt(.5))
 return {haze,dots}
})
const harness=new T.CatmullRomCurve3(parts['Spinal bus'].lines[0].map(p=>new T.Vector3(...p)))
const signals=new T.Group();scene.add(signals)
const pulse=Array.from({length:32},(_,i)=>lamp(signals,i===0?.094:.035,rx))
const foc=lamp(signals,.23,rx);foc.position.copy(harness.getPointAt(0))
const hand=lamp(env,.118,rx);hand.position.set(-.405,.694,.175)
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
 for(const {dots,haze} of sockets){
  haze.material.color.copy(blue).lerp(magenta,power)
  haze.material.opacity=.26+.74*power
  haze.scale.setScalar(.046+.055*power)
  dots.forEach((o,i)=>{
   o.material.color.copy(haze.material.color)
   o.material.opacity=.56+.44*power
   o.scale.setScalar(.008+power*.012)
  })
 }
 hand.material.opacity=.13+.85*charge(t-.3)
}

let lastWidth=0,lastHeight=0;
const projected = new T.Vector3();
return {draw(ctx,w,h,time,travel,wide,turn,pitch,study){
 if(w!==lastWidth || h!==lastHeight){
   renderer.setSize(w,h,false);
   lastWidth=w; lastHeight=h;
 }
 const mode=travel>.01?0:(study===3?0:study);
 const yaw=(mode===2?.76:0)+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-travel);
 const tilt=(mode===2?.25:.14)+pitch*(1-travel);
 const ratio=w/h;
 const viewHeight=[Math.max(2.65,2.31/ratio),Math.max(1.36,1.3/ratio),Math.max(.60,.72/ratio)][mode];
 const H=viewHeight/(1-travel*(wide?.45:.12));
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
  const gust=.5*Math.sin(2.2*time-6*u)+.4*Math.sin(3.4*time-9*u+j)
  const swirl=a+u*(j-.5)*2.4+gust*u*.45
  r=.005+.032*Math.sqrt(k)+u*u*(.09*j**4+.015)+.008*u*Math.sin(13*u+a)
  x=r*Math.cos(swirl)+.014*gust*u+.009*Math.sin(5*u+time)
  z=r*Math.sin(swirl)+.016*u*Math.cos(time*1.5+u*4)
  y=.68*(1-.24*u-.76*u*u)
 }else{
  r=u*(.05+k*.24);x=r*Math.cos(a);z=r*Math.sin(a);y=4*u*(1-u)*.066*j
 }
 attr.setXYZ(i,x-.405,y+.006,z+.166)
 const bright=.43+.57*j
 colors.setXYZ(i,bright*(.75+.15*signal),bright*(.91-.25*signal),bright*(1-.025*signal))
 })
 attr.needsUpdate=true;colors.needsUpdate=true
 waves.children.forEach((o,i)=>{o.material.opacity=i===6?.56:.20+.49*Math.pow(.5+.5*Math.cos(4*time-i*tau/6),3);o.scale.setScalar(1+.004*Math.sin(time*3-i))})
 ripples.forEach((ring,i)=>{
 const age=(time*.21+i/6)%1
 ring.scale.setScalar(.014+age*age*1.57)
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
