window.emperorScene=(function(foolData){
const T=THREE, scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,50)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true}),cv=renderer.domElement
const geo=new T.BufferGeometry(),decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
geo.setAttribute('position',new T.BufferAttribute(new Float32Array(decode(foolData.pos)),3))
geo.setAttribute('headFrame',new T.BufferAttribute(new Float32Array(decode(foolData.headFrame)),3))
geo.setIndex(new T.BufferAttribute(new Uint32Array(decode(foolData.ind)),1))
geo.computeVertexNormals()
// Etched copper and electrum. The red channel holds an engraved border,
// green the live numeral, blue the tiny divisions of its circular scale.
function dies(){
 const page=document.createElement('canvas')
 page.width=page.height=1024
 const p=page.getContext('2d')
 p.fillStyle='black';p.fillRect(0,0,1024,1024)
 p.globalCompositeOperation='lighter'
 p.textAlign='center';p.textBaseline='middle'
 const alphabet='ΔΣΩλΦπθβ⊙⊕αμ0123456789∇∂Ψρτγν∞∫∠'
 for(let j=0;j<64;j++){
  p.save();p.translate(64+128*(j%8),64+128*Math.floor(j/8))
  const round=j<32
  const cut=(d,width,col='#ee0000')=>{p.lineWidth=width;p.strokeStyle=col;p.stroke(new Path2D(d))}
  if(round){
   for(const r of [35,52]){p.beginPath();p.arc(0,0,r,0,Math.PI*2);p.strokeStyle='#ff0000';p.lineWidth=2.7;p.stroke()}
   for(let k=0;k<24;k++){
    if(k%6===0)cut('M0 -35 L7 -46 L0 -60 L-7 -46 Z M0 -41 V-51',3,'#0000ff')
    else if(k%3===0)cut('M-7 -46 Q0 -33 7 -46 Q0 -56 -7 -46',2.7)
    else cut('M0 -42 V-49',3,'#0000ff')
    p.rotate(Math.PI/12)
   }
  }else{
   for(let k=0;k<2;k++){
    cut('M-64 -50 H-25 L-14 -41 H14 L25 -50 H64 M-64 -57 H64 M-44 -32 V-14 L-35 -5 V14 L-44 24 V35',2.8)
    cut('M-50 -27 L-42 -12 L-50 2 L-58 -12 Z M0 -47 V-57 M-32 -41 H-24 M24 -41 H32',3,'#0000ff')
    p.rotate(Math.PI)
   }
  }
  p.fillStyle='#00ff00';p.font='bold 57px "Consolas",monospace'
  p.fillText(alphabet[j%32],0,3,52)
  p.restore()
 }
 const m=new THREE.CanvasTexture(page)
 return m
}

const skin=new T.ShaderMaterial({
extensions:{derivatives:true},uniforms:{dies:{value:dies()},ageIV:{value:-10},clockIV:{value:0},jade:{value:0},clarity:{value:0}},
vertexShader:`
varying vec3 n,p;attribute vec3 headFrame;
varying vec3 body; void main(){body=position;n=normalMatrix*normal;p=headFrame;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`
varying vec3 n,p; uniform float jade,clarity;
float ink(vec2 uv,float stroke){
 vec2 w=max(fwidth(uv),vec2(.0001));
 vec2 d=abs(fract(uv+.5)-.5)/w;
 return (1.-smoothstep(0.,stroke,min(d.x,d.y)))*(1.-smoothstep(.35,1.25,max(w.x,w.y)));
}
float rnd(vec2 v){return fract(sin(dot(v,vec2(43.7,715.9)))*7207.314);}
varying vec3 body;
uniform sampler2D dies;
uniform float clockIV,ageIV;
float peak(float d){return exp(-d*d);}
vec3 stamp(vec2 local,float id,float strip){
 vec2 ij=vec2(mod(id,8.),7.-floor(id/8.)-4.*strip);
 return texture2D(dies,(ij+.5+clamp(local,-.489,.489))/8.).rgb;
}
// Every die changes independently. Both successive marks occupy exactly
// the same patch of skin, crossfading instead of stepping between frames.
vec3 seal(vec2 uv,float seed,float strip,float wake){
 float phase=clockIV*(.37+1.19*rnd(vec2(seed,3.)))+seed;
 float order=floor(phase);
 float shift=smoothstep(.65,1.,fract(phase));
 float code=seed*7.+order*5.;
 vec3 p0=stamp(uv,mod(code,32.),strip);
 vec3 p1=stamp(uv,mod(code+5.,32.),strip);
 vec3 s=mix(p0,p1,shift);
 float flicker=.55+.45*sin(phase*5.+seed);
 float value=s.r*.65+s.g*(.72+.47*flicker)+s.b*.88;
 vec3 metal=mix(vec3(.24,.70,.74),vec3(1.,.64,.29),smoothstep(.2,.85,rnd(vec2(seed,1.))));
 return value*(metal*(.38+.23*flicker)+wake*vec3(1.34,1.03,.62));
}
vec3 limb(vec3 point,vec3 base,vec3 end,float count,float columns,float id,float wake,float hand){
 vec3 ab=end-base,axis=normalize(ab),d=point-base;
 float u=dot(d,axis)/length(ab);
 vec3 right=normalize(cross(axis,vec3(0.,0.,1.)));
 float angle=atan(dot(d,right),dot(d,cross(right,axis)))/6.2831853;
 vec2 grid=vec2(angle*columns+.5,u*count);
 vec2 tile=floor(grid);
 float seed=id+mod(tile.x,columns)+tile.y*columns;
 float mask=smoothstep(.01,.10,u)*(1.-smoothstep(.87,.985,u));
 float rows=mod(tile.y,4.);
 float on=rows<1.?1.:.35+.65*smoothstep(-.48,-.12,cos(angle*6.2831853*3.));
 vec2 local=(fract(grid)-.5)*vec2(hand,1.)*sign(axis.y);
 return mask*on*seal(local,seed,step(.5,rows),wake);
}
vec3 etch(vec3 pos,float facing){
 vec3 q=vec3(abs(pos.x),pos.y,pos.z);
 float side=step(0.,pos.x),hand=2.*side-1.;
 vec2 faceDir=vec2(hand*sign(pos.z+.16),1.);
 float delay=.98+.85*length(pos-vec3(-.166,.75,-.13));
 vec3 result=vec3(0.);
 // Keep the eyes, crown line, wrists, open palms and feet clear.
 if(q.y>.817||q.y<.088||q.x>.326)return result;
 vec3 shoulder=vec3(.141,.763,-.172);
 vec3 elbow=mix(vec3(.214,.639,-.13),vec3(.214,.635,-.145),side);
 vec3 wrist=mix(vec3(.302,.736,-.048),vec3(.224,.637,.009),side);
 bool lower=q.y<.54;
 bool arm=!lower&&(q.x>.176||(q.x>.124&&q.y>.675&&q.z<-.045));
 float travel=delay;
 if(arm&&side<.5)travel=.60+.42*min(1.,length(q-wrist)/.205);
 if(lower)travel=1.44+(.47-q.y)*1.23;
 float wave=peak((ageIV-travel)/.175);
 if(lower){
  vec2 knee=(q.xy-vec2(.14,.407))/.071;
  if(length(knee)<.5&&q.z>.135)result=seal(knee*vec2(hand,1.),41.+side,0.,wave);
  else if(q.z>.071)result=limb(q,vec3(.14,.366,.145),vec3(.14,.084,.145),8.,8.,17.+side*7.,wave,hand);
 }else if(arm){
  float fore=dot(q-elbow,normalize(wrist-elbow));
  if(fore>.019)result=limb(q,elbow,wrist,5.,7.,51.+side*6.,wave,hand);
  else result=limb(q,shoulder,elbow,4.,9.,32.+side*4.,wave,hand);
 }else{
  vec2 lens=(q.xy-vec2(.07,.727))/.082;
  if(length(lens)<.5)result=seal(lens*faceDir,13.+side,0.,wave);
  else{
   vec2 u=vec2(q.x, q.y+.038*sin(12.*q.x))/.036+vec2(.5,0.);
   result=seal((fract(u)-.5)*faceDir,23.+floor(u.x)+floor(u.y)*8.+side*4.,1.,wave);
   result*=.51+.49*peak((q.x-.011)/.018);
  }
  result*=smoothstep(.515,.616,q.y)*(1.-smoothstep(.795,.817,q.y));
 }
 float glint=peak((ageIV-.57)/.16)*peak(length(pos-vec3(-.35,.77,-.016))/.073);
 return result*(.6+.4*facing)+vec3(.94,.6,.24)*(glint+.13*wave);
}

void main(){
 vec3 N=normalize(n);
 float edge=pow(1.-abs(N.z),2.);
 float rim=max(0.,dot(N,normalize(vec3(.74,.54,-.1))));
 float key=max(0.,dot(N,normalize(vec3(-.6,.75,.18))));
 vec3 c=vec3(.008,.018,.037)+vec3(.04,.105,.105)*key+vec3(.16,.44,.43)*pow(key,6.)+vec3(.75,.95,.87)*pow(key,42.);
 c+=vec3(.83,.45,.16)*pow(rim,18.);
 c+=edge*mix(vec3(.39,.65,.76),vec3(1.,.44,.115),smoothstep(-.35,.45,N.x));
 c+=vec3(.013,.034,.041)*max(0.,dot(N,normalize(vec3(-.08,.3,.86))));float face=smoothstep(-.48,-.212,p.y);
 vec3 cyan=mix(vec3(1.,.66,.16),vec3(.65,1.,.49),jade);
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
  c+=clarity*(1.+1.45*peak((ageIV-1.21)/.38))*smoothstep(.18,.222,p.z)*((cyan*.52+vec3(.33))*iris+cyan*.27*falloff+vec3(.24)*iris*exp(-2.*u*u));
 }
 if(jade<.5)c+=etch(body,abs(N.z));
 gl_FragColor=vec4(c,1.);
}`})
const man=new T.Mesh(geo,skin);scene.add(man)
const wire=new T.Mesh(geo,new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.23,color:0x55cdff}))
wire.visible=false;scene.add(wire)

const room=new T.Group();scene.add(room)
const pi=Math.PI,tau=pi*2,{cos,sin}=Math
let seed=412;const rand=()=> (seed=seed*16807%2147483647)/2147483647
const gold=0xd59a5e,shine=0xffdf9f,teal=0x6aa6ae,ember=0xec4d21
function put(group,obj,x=0,y=0,z=0){group.add(obj);obj.position.set(x,y,z);return obj}
const group=(g,...p)=>put(g,new T.Group(),...p)
const metal=(color,shininess=21)=>new T.MeshPhongMaterial({color,specular:0x48341e,shininess,side:T.DoubleSide})
const obsidian=new T.MeshPhongMaterial({color:0x121820,specular:0x090d12,shininess:24}),brass=metal(0xa6642e),bronze=metal(0x473120)
const plain=c=>new T.MeshBasicMaterial({color:c})
const mesh=(g,geo,m,...p)=>put(g,new T.Mesh(geo,m),...p)
const box=(g,x,y,z,w,h,d,m=obsidian)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)
const ball=(g,x,y,z,r,m)=>mesh(g,new T.SphereGeometry(r,28,18),m,x,y,z)
const ring=(g,r,width,m,z=0)=>mesh(g,new T.TorusGeometry(r,width,6,160),m,0,0,z)
function lines(g,arr,c,o=1){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(arr,3));return put(g,new T.LineSegments(b,new T.LineBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false})))}
function rule(g,r,z,count,c,o,d){
 const a=[]
 for(let i=0;i<count;i++){let t=tau*i/count,l=d*(i%12?i%3?.25:.54:1)
 a.push(r*cos(t),r*sin(t),z,(r+l)*cos(t),(r+l)*sin(t),z)}
 lines(g,a,c,o)
}
put(scene,new T.AmbientLight(0x89878a,.30))
put(scene,new T.DirectionalLight(0xffe4b2,1.65),-2,4,1)
put(scene,new T.DirectionalLight(0x99ddec,1.2),3,3,-2)
scene.background=new T.Color(0x020509)
for(const [pt,wh,c] of foolData.boxes)box(room,...pt,...wh,[obsidian,brass,bronze][c])
const axis=group(room,0,.755,-.373),wheels=[]
for(let i=0;i<3;i++){
 let g=group(axis,0,0,-.042*i),r=.617+i*.069
 wheels.push(g)
 ring(g,r,.023,bronze);ring(g,r+.021,.0024,brass);ring(g,r-.022,.002,brass)
 for(let k=-2;k<=2;k++)ring(g,r+k*.006,.0008,k?brass:plain(shine),.022)
 if(i===1)continue
 rule(g,r-.023,.026,360,shine,.78,.036)
 for(let j=0;j<12;j++){
 let t=tau*j/12+i*.13
 box(g,r*cos(t),r*sin(t),.025,.014,.042,.006,brass).rotation.z=t-pi/2
 }
}
// IV | Twelve seals on the rotating brass limb. Draw the cuts once, including
// the four compass roses and the repeating scroll between the bezels.
function engrave(){
 const atlas=document.createElement('canvas')
 atlas.width=atlas.height=1024
 const pen=atlas.getContext('2d')
 const light='#ffdfa0',mid='#ce8e4c',low='#946033',dark='#100e10'
 function stroke(path,width,color=light,fill){
  const p=new Path2D(path)
  if(fill){pen.fillStyle=fill;pen.fill(p)}
  pen.lineWidth=width;pen.strokeStyle=color;pen.stroke(p)
 }
 function circle(x,y,r,width,color,fill){
  pen.beginPath();pen.arc(x,y,r,0,tau)
  if(fill){pen.fillStyle=fill;pen.fill()}
  pen.lineWidth=width;pen.strokeStyle=color;pen.stroke()
 }
 function repeat(count,draw){
  pen.save()
  for(let i=0;i<count;i++){draw(i);pen.rotate(tau/count)}
  pen.restore()
 }
 // Solar/lunar, planetary and nodal marks, drawn as paths to keep the
 // silhouettes intact without relying on the device's symbol fonts.
 const glyphs=[
  'M0 -50 A50 50 0 1 0 0 50 A50 50 0 1 0 0 -50 Z',
  'M-35 -54 Q-30 -32 0 -32 Q30 -32 35 -54 M0 -32 A32 32 0 1 0 0 32 A32 32 0 1 0 0 -32 M0 32 V63 M-20 49 H20',
  'M0 -59 A37 37 0 1 0 0 15 A37 37 0 1 0 0 -59 M0 15 V60 M-24 39 H24',
  'M0 -52 A52 52 0 1 0 0 52 A52 52 0 1 0 0 -52 M-50 0 H50 M0 -50 V50',
  'M-16 -20 A37 37 0 1 0 -16 54 A37 37 0 1 0 -16 -20 M10 -9 L51 -50 M15 -50 H51 V-14',
  'M-46 -25 C-46 -70 15 -59 -9 -15 Q-20 5 -51 21 H49 M24 -50 V56',
  'M17 -55 A56 56 0 1 0 17 55 C-33 39 -33 -39 17 -55 Z',
  'M-43 -31 H4 M-21 -57 V13 C-1 -30 57 -28 24 15 Q-6 56 27 56',
  'M-49 -41 V19 M49 -41 V19 M-49 -10 H49 M0 -51 V19 M0 19 A21 21 0 1 0 0 61 A21 21 0 1 0 0 19',
  'M-48 -47 Q-48 7 0 7 Q48 7 48 -47 M0 -54 V57 M-22 36 H22 M-60 -33 L-48 -49 L-34 -34 M60 -33 L48 -49 L34 -34',
  'M0 -58 A18 18 0 1 0 0 -22 A18 18 0 1 0 0 -58 M-45 -31 Q-42 11 0 11 Q42 11 45 -31 M0 11 V58 M-24 39 H24',
  'M-42 16 C-46 -72 46 -72 42 16 M-42 16 A19 19 0 1 0 -42 54 A19 19 0 1 0 -42 16 M42 16 A19 19 0 1 0 42 54 A19 19 0 1 0 42 16'
 ]
 pen.lineJoin='round';pen.lineCap='round'
 glyphs.forEach((glyph,i)=>{
  pen.save();pen.translate(128+256*(i%4),128+256*Math.floor(i/4))
  const enamel=pen.createRadialGradient(-32,-75,5,0,0,118)
  enamel.addColorStop(0,'#35302a');enamel.addColorStop(.68,'#191417');enamel.addColorStop(1,'#100c0a')
  pen.fillStyle=enamel;pen.fillRect(-128,-128,256,256)
  circle(0,0,116,5,mid);circle(0,0,103,2,low);circle(0,0,76,3,mid)
  repeat(16,j=>{
   if(j%4===0)stroke('M0 -115 L9 -97 L0 -78 L-9 -97 Z',3,light,'#a4431d')
   else stroke('M-12 -87 Q0 -117 12 -87 Q0 -76 -12 -87',3,mid)
  })
  stroke(glyph,15,'#09090c')
  stroke(glyph,9,light,i===6?'#edb767':null)
  if(i===0)circle(0,0,11,2,light,light)
  pen.restore()
 })
 // Compass inset, with a garnet at each of the four principal divisions.
 pen.save();pen.translate(128,896)
 pen.fillStyle=dark;pen.fillRect(-128,-128,256,256)
 circle(0,0,110,6,mid);circle(0,0,66,4,mid)
 repeat(4,()=>{
  stroke('M-15 -18 L0 -112 L15 -18 L0 -7 Z',4,light,mid)
  stroke('M0 -106 V-14 L12 -22 Z',2,light,light)
  stroke('M24 -24 L58 -58 M39 -24 Q72 -16 83 -48 Q52 -52 39 -24',4,mid)
 })
 circle(0,0,24,5,light,'#b33e17');circle(-5,-7,6,2,light,light)
 pen.restore()
 // Scroll plate with opposed leaves, hour diamonds and gold borders.
 pen.save();pen.translate(640,896)
 pen.fillStyle='#191414';pen.fillRect(-384,-128,768,256)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  pen.save();pen.scale(sx,sy)
  stroke('M0 48 H384 M0 39 H384',3,mid)
  stroke('M0 28 Q32 28 51 0 M50 0 Q88 -48 153 0 Q196 33 223 0 Q242 -29 213 -27 C187 -26 192 -5 204 -9',5,mid)
  stroke('M55 7 Q83 -19 118 -6 Q95 15 55 7 Z M136 10 Q172 37 191 27 Q152 33 136 10',3,low,mid)
  stroke('M10 0 Q30 6 38 0',4,light)
  circle(245,17,4,2,light,light)
  pen.restore()
 }
 stroke('M0 -36 L20 0 L0 36 L-20 0 Z',4,light,'#982e14')
 pen.restore()
 const texture=new T.CanvasTexture(atlas)
 texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 const inlay=new T.MeshBasicMaterial({map:texture,color:0xcdbfae,side:T.DoubleSide})
 // Bake the raised bevels and inlays in each wheel's local frame.
 // Both faces are inscribed. No sprite billboarding or per-frame redraw.
 function decorate(wheel,radius,count,size,scroll){
  const xyz=[],uv=[],metalXYZ=[]
  function tri(a,b,c){
   for(const p of [a,b,c]){
    if(p.length===3)metalXYZ.push(...p)
    else {xyz.push(p[0],p[1],p[2]);uv.push(p[3]/1024,1-p[4]/1024)}
   }
  }
  function quad(a,b,c,d){tri(a,b,c);tri(c,d,a)}
  for(let j=0;j<count;j++){
   const a=tau*j/count,ca=cos(a),sa=sin(a),cx=128+(j%4)*256,cy=128+256*Math.floor(j/4)
   const loc=(x,y,z)=>[x*ca+(radius+y)*sa,(radius+y)*ca-x*sa,z]
   const rim=(t,r,z)=>loc(size*r*cos(t),size*r*sin(t),z)
   const edge=scroll?.030:.029
   for(const side of [-1,1]){
    const face=t=>[...rim(t,1,side*edge), (scroll?cx:128)+side*121*cos(t),(scroll?cy:896)-121*sin(t)]
    for(let k=0;k<48;k++){
     const b=tau*k/48,c=tau*(k+1)/48
     tri([...loc(0,0,side*edge),scroll?cx:128,scroll?cy:896],face(b),face(c))
     quad(rim(b,1,side*edge),rim(c,1,side*edge),rim(c,1.09,side*.021),rim(b,1.09,side*.021))
     quad(rim(b,1.09,0),rim(c,1.09,0),rim(c,1.09,side*.021),rim(b,1.09,side*.021))
    }
    if(scroll){
     function track(k,s){
      const t=a+tau*k/(count*48),r=radius+s*.024
      return [r*sin(t),r*cos(t),side*.0286,264+752*k/48,896-s*55]
     }
     for(let k=0;k<48;k++)quad(track(k,-1),track(k,1),track(k+1,1),track(k+1,-1))
    }
   }
  }
  for(const [positions,material] of [[xyz,inlay],[metalXYZ,brass]]){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   if(material===inlay)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   else g.computeVertexNormals()
   mesh(wheel,g,material)
  }
 }
 decorate(wheels[1],.686,12,.033,true)
 decorate(wheels[0],.592,4,.028,false)
}
engrave()

// A single moving scale per wheel. Each measuring station fades between ticks.
const readings=[]
for(let i=0;i<3;i++){
 const n=12+4*i,r=.617+i*.069-(i?.0345:.044)
 const sheet=document.createElement('canvas')
 sheet.width=128*n;sheet.height=64
 const pen=sheet.getContext('2d'),map=new T.CanvasTexture(sheet)
 pen.fillStyle='#ffe1a1';pen.font='normal 33px monospace';pen.textAlign='center'
 const g=new T.BufferGeometry(),pos=[],uv=[]
 for(let j=0;j<n;j++){
  const a=tau*(j+.5)/n
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const x=(u-.5)*.055,y=r+(v-.5)*.027
   pos.push(y*cos(a)+x*sin(a),y*sin(a)-x*cos(a),.036)
   uv.push((j+u)/n,v)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh(wheels[i],g,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}))
 let last
 readings.push(()=>{
  const degrees=wheels[i].rotation.z*180/pi,frame=Math.floor(degrees*12)
  if(last===frame)return
  last=frame
  pen.clearRect(0,0,sheet.width,64)
  for(let j=0;j<n;j++){
   const q=(degrees+360*(j+.5)/n)/(3+i)+j*.618,step=Math.floor(q),phase=q-step
   const code=j%3===0?'ΔΩΣΦπ+−×°λαβ'[(step%12+12)%12]:String((step%100+100)%100).padStart(2,'0')
   pen.globalAlpha=T.MathUtils.smoothstep(phase,0,.1)*(1-T.MathUtils.smoothstep(phase,.5,.92))
   pen.fillText(code,64+128*j,45)
  }
  map.needsUpdate=true
 })
}

// A field of readings on either side of the graduated wheels, in axis space.
// One immutable font sheet and one draw call. No timer independent of the card.
function instrument(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=512
 const pen=sheet.getContext('2d')
 const alphabet='0123456789.−+=°′:÷×ΩΣΦπλαβγδθΔΨτρμν∂∞∫∇±⊕⊙∠sinco()→·/'
 pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle='#fff'
 pen.font='normal 43px "Consolas",monospace'
 for(let k=0;k<alphabet.length;k++)pen.fillText(alphabet[k],32+64*(k%8),34+64*Math.floor(k/8),54)
 pen.fillRect(448,448,64,64)
 const sheetMap=new T.CanvasTexture(sheet)
 const geom=new T.BufferGeometry(),capacity=768,indices=[]
 function stream(key,size){
  const att=new T.BufferAttribute(new Float32Array(capacity*4*size),size)
  att.setUsage(T.DynamicDrawUsage)
  geom.setAttribute(key,att)
  return att
 }
 const xyz=stream('position',3),uv=stream('uv',2),ink=stream('pigment',4)
 for(let k=0;k<capacity*4;k+=4)indices.push(k,k+1,k+2,k+2,k+3,k)
 geom.setIndex(indices)
 const material=new T.ShaderMaterial({
  uniforms:{sheet:{value:sheetMap}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec4 pigment; varying vec4 dye; varying vec2 coord;
  void main(){dye=pigment;coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D sheet;varying vec4 dye;varying vec2 coord;
  void main(){gl_FragColor=vec4(dye.rgb,dye.a*texture2D(sheet,coord).a);}`
 })
 mesh(axis,geom,material).frustumCulled=false
 const ivory=[1,.87,.61],amber=[1,.63,.29],ice=[.47,.88,.89],red=[1,.35,.13]
 const symbols='θΩλΣΦπβ∇α⊕γΔ∂μΨτρ⊙∠∞ν∫'
 const frac=x=>x-Math.floor(x),ease=T.MathUtils.smoothstep
 const wrap=x=>360*frac(x/360)
 const signed=x=>(x<0?'−':'+')+Math.abs(x).toFixed(4)
 let cursor,flip,opacity
 function quad(x,y,z,dx,dy,wx,wy,k,tint,alpha){
  const u=(k%8+.5)/8,v=1-(Math.floor(k/8)+.5)/8
  for(let a=0;a<4;a++){
   const i=a===0||a===3?-1:1,j=a<2?-1:1
   xyz.setXYZ(cursor,x+i*dx+j*wx,y+i*dy+j*wy,z)
   uv.setXY(cursor,u+i*.060,v+j*.060)
   ink.setXYZW(cursor++,tint[0],tint[1],tint[2],alpha*opacity)
  }
 }
 function textAt(str,x,y,z,h,tint,alpha){
  const advance=h*.46*flip
  for(let j=0;j<str.length;j++){
   const k=alphabet.indexOf(str[j])
   if(k>=0)quad(x+advance*(j-(str.length-1)*.5),y,z,h*.5*flip,0,0,h*.5,k,tint,alpha)
  }
 }
 function stroke(x,y,z,u,v,w,col,alpha){
  const half=w/(2*Math.hypot(u,v))
  quad(x+u*.5,y+v*.5,z,u*.5,v*.5,-v*half,u*half,63,col,alpha)
 }
 return (t,yaw,pitch,pixels)=>{
  cursor=0
  flip=cos(yaw)>0?1:-1
  opacity=.64*ease(Math.abs(cos(yaw)*cos(pitch)),.05,.50)
  const small=1-ease(pixels,185,370),size=1+.19*small
  const [a,b,c]=wheels.map(w=>w.rotation.z)
  // Time-varying ephemeris. The three stations resolve actual relative angles.
  for(let k=0;k<3;k++){
   const angle=[a-b,b-c,c-a][k],slot=frac(t*.285+k*.31),which=(Math.floor(t*.285+k*.31)+k)%3
   const x=[0,.422,-.432][k],y=[.404,.123,-.091][k]+.008*sin(t*.75+2*k)
   const z=.018+.024*sin(t*.31+k)
   const val=which===0?'Δθ='+wrap(angle*180/pi).toFixed(3)+'°':which===1?'sin='+signed(sin(angle)):'cos='+signed(cos(angle))
   const strength=.35+.54*ease(slot,0,.15)*(1-ease(slot,.82,1))
   textAt(val,x,y,z,.03*size,ivory,strength)
   stroke(x-.067,y-.019,z,.134,.0001,.0015,amber,.45)
   stroke(x-.067+.134*slot,y-.023,z,0,.008,.003,ice,.94)
   textAt(['α−β','β−γ','γ−α'][k],x,y+.026,z,.023*size,ice,.66)
  }
  // Loose units emerge from measuring ticks and disperse at different rates.
  for(let j=0;j<76;j++){
   const outer=j%2===0
   const q=t*(.16+.17*frac(j*.38196))+j*.75488
   const phase=frac(q),turn=Math.floor(q)
   const angle=tau*frac(j*.618034+turn*.131)+(outer?c:a)+phase*(outer?.053:-.09)
   const r=outer?.791+phase*(.076+.094*frac(j*.71)):.561-phase*(.085+.105*frac(j*.52))
   const x=sin(angle)*r,y=cos(angle)*r,z=.018+sin(j*3.73+phase*pi)*.078
   if(y<-.48||y>.894)continue
   let strength=ease(phase,0,.14)*(1-ease(phase,.60,1))
   if(!outer){
    strength*=ease(Math.hypot(x+.35,y-.213),.162,.204)
    strength*=ease(Math.hypot(x,y-.404),.105,.138)*ease(Math.hypot(x-.422,y-.123),.114,.14)*ease(Math.hypot(x+.432,y+.091),.117,.144)
    strength*=ease(Math.abs(x),.26,.33)+ease(y,.19,.34)
    strength=Math.min(strength,1)
   }
   if(strength<.035)continue
   const major=j%3!==1,idx=(j*17+turn*7+Math.floor(phase*3))%symbols.length
   const str=major?symbols[idx]:String(Math.floor(wrap(angle*180/pi)*10)%100).padStart(2,'0')
   const tone=j%7===0?ice:j%5===0?amber:ivory
   textAt(str,x,y,z,(major?.032:.025)*size,tone,strength*(major?.84:.61))
   if(j%4===0){
    const u=sin(angle),v=cos(angle),len=Math.max(.003,r-.784-.027)
    stroke(.784*u,.784*v,z*.35,u*len,v*len,.0017,amber,.62*strength)
    stroke(.789*u-.003,.789*v,z*.35,.006,0,.005,red,.87*strength)
   }
  }
  geom.setDrawRange(0,cursor/4*6)
  xyz.needsUpdate=uv.needsUpdate=ink.needsUpdate=true
 }
}
const compute=instrument()

const sun=group(room,...foolData.sun),orbits=[]
ball(sun,0,0,0,.03,brass)
for(let j=0;j<4;j++){
 const g=group(sun),r=.083+j*.022
 orbits.push(g)
 ring(g,r,.003,brass);ring(g,r+.004,.00075,plain(shine))
 rule(g,r-.006,0,96,shine,.8,.006)
 ball(g,r,0,0,.008+j*.001,brass)
}
// The common index runs through the spindle, the inner dial and the orrery.
// There are 12, 24 and 36 stations. Each gear advances one station per pass.
const interval=16.5, first=5.2
const bearing=Math.atan2(sun.position.y-axis.position.y,sun.position.x-axis.position.x)
const normal=new T.Vector3(cos(bearing),sin(bearing),0)
const rimAt=r=>axis.position.clone().addScaledVector(normal,r)
const indexPoint=rimAt(.617)
const link=indexPoint.clone().sub(sun.position).normalize()
const along=new T.Vector3(1,0,0),perp=new T.Vector3(0,0,1)
const mount=new T.Quaternion().setFromUnitVectors(along,link)
const spin=new T.Quaternion(),sweep=new T.Quaternion(),vTest=new T.Vector3()
const radialSteps=[tau/12,-tau/24,tau/36]
const tick=[]
for(let j=0;j<36;j++){
 const a=tau*j/36
 for(let s of [-1,1])tick.push(.79*cos(a),.79*sin(a),.024,.774*cos(a+.009*s),.774*sin(a+.009*s),.024)
}
lines(wheels[2],tick,shine,.73)
const handRay=new T.Raycaster(sun.position,new T.Vector3(0,-1,0),0,.32)
man.updateMatrixWorld()
const palm=handRay.intersectObject(man,false)[0].point
const path=[rimAt(.755),rimAt(.686),indexPoint,sun.position,palm]
const arrival=[-.17,-.098,0,.36,.60]
const beams=[],flares=[]
function conduit(start,end){
 const delta=end.clone().sub(start)
 const beam=mesh(room,new T.CylinderGeometry(.0018,.0018,delta.length(),8),
  new T.MeshBasicMaterial({color:shine,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 beam.position.lerpVectors(start,end,.5)
 beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
 return beam
}
const halo=document.createElement('canvas');halo.width=halo.height=96
const brush=halo.getContext('2d'),grad=brush.createRadialGradient(48,48,0,48,48,48)
for(const [r,val] of [[0,1],[.09,.94],[.19,.46],[.42,.14],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+val+')')
brush.fillStyle=grad;brush.fillRect(0,0,96,96)
const haloMap=new T.CanvasTexture(halo)
function glow(p,c){
 const light=put(room,new T.Sprite(new T.SpriteMaterial({map:haloMap,color:c,depthWrite:false,blending:T.AdditiveBlending})))
 light.position.copy(p);return light
}
path.forEach((p,i)=>{
 flares.push(glow(p,i===4?0xb6faff:0xffad53))
 if(i)beams.push(conduit(path[i-1],p))
})
const travelers=Array.from({length:9},()=>glow(indexPoint,0xfff6cd))
const nucleus=sun.children[0]
nucleus.material=brass.clone()
const cores=orbits.map(g=>g.children[g.children.length-1])
cores.forEach(o=>o.material=brass.clone())
const gauss=(d,w)=>Math.exp(-d*d/(w*w))
function align(t){
 const cycles=(t-first)/interval,n=Math.round(cycles),offset=(cycles-n)*interval
 // Ease through conjunction, without accumulating drift after pausing.
 const phase=cycles-.67*sin(tau*cycles)/tau
 let miss=0
 wheels.forEach((g,i)=>{
  const angle=bearing-pi/2+radialSteps[i]*phase
  g.rotation.set(0,.069*sin(tau*cycles)*cos(t*.15+i),angle,'ZXY')
  const notch=pi/2-n*radialSteps[i]
  vTest.set(cos(notch),sin(notch),0).applyQuaternion(g.quaternion)
  miss=Math.max(miss,vTest.distanceTo(normal)*20)
 })
 orbits.forEach((g,i)=>{
  spin.setFromAxisAngle(along,.42+i*.78+.27*sin(t*.31+i))
  sweep.setFromAxisAngle(perp,tau*phase*(i%2?2:-1))
  g.quaternion.copy(mount).multiply(spin).multiply(sweep)
  miss=Math.max(miss,vTest.copy(cores[i].position).normalize().applyQuaternion(g.quaternion).distanceTo(link))
 })
 return {miss,offset}
}
let fired=-Infinity
function energize(t){
 const {miss,offset}=align(t)
 if(t<fired-.14)fired=-Infinity
 if(miss<.048&&Math.abs(offset)<.15)fired=t-offset
 const age=Number.isFinite(fired)?t-fired:-10
 const approach=gauss(miss,.175)
 const ignition=gauss(age-.36,.24)
 nucleus.material.emissive.setRGB(1,.72,.32).multiplyScalar(ignition*1.55+approach*.33)
 cores.forEach(o=>o.material.emissive.setRGB(1,.72,.27).multiplyScalar(approach+.55*ignition))
 flares.forEach((o,i)=>{
  const energy=i<3?approach:gauss(age-arrival[i],.24)
  o.visible=energy>.003
  o.material.opacity=energy
  o.scale.setScalar((i===3?.30:i===4?.126:.125)*(.6+energy*.45))
 })
 beams.forEach((o,i)=>{
  const light=i<2?approach:gauss(age-(arrival[i]+arrival[i+1])*.5,.24)
  o.visible=light>.004;o.material.opacity=.72*light
 })
 travelers.forEach((o,i)=>{
  const local=age-i*.033
  o.visible=local>=0&&local<.6
  if(!o.visible)return
  const edge=local<.36?2:3
  const u=(local-arrival[edge])/(arrival[edge+1]-arrival[edge])
  o.position.lerpVectors(path[edge],path[edge+1],u)
  o.scale.setScalar((i===0?.068:.045)*(1-.05*i))
  o.material.opacity=1-i*.09
 })
 skin.uniforms.clockIV.value=t
 skin.uniforms.ageIV.value=age
 skin.uniforms.clarity.value=.62+.38*gauss(age-1.21,.41)
 return age
}

const vermilion=new T.MeshPhongMaterial({color:0x481007,emissive:0x160201,specular:0x251004,shininess:21,side:T.DoubleSide})
{
 const {N,M}=foolData,raw=new Float32Array(decode(foolData.cloth)),g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(raw,3));g.setIndex(new T.BufferAttribute(new Uint32Array(decode(foolData.cf)),1));g.computeVertexNormals()
 const fabric=mesh(room,g,vermilion);vermilion.polygonOffset=true;vermilion.polygonOffsetFactor=1
 const weave=[],hem=[]
 function line(a,b,arr){for(const j of [a,b])arr.push(raw[j*3],raw[j*3+1],raw[j*3+2])}
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  let a=j*(N+1)+i
  if(j&&i%2===0)line(a,a-N-1,i===0||i===2||i===N-2||i===N?hem:weave)
  if(i&&j%4===0)line(a,a-1,j===M?hem:weave)
 }
 lines(room,weave,0xff6039,.115);lines(room,hem,0xffa549,.52)
}
for(let s of [-1,1]){
 const hub=group(room,s*.728,.755,-.36)
 for(let i=0;i<6;i++)ring(hub,.016+i*.01,.002,brass,.018-i*.003)
 ball(hub,0,0,.02,.028,brass)
 for(let i=0;i<24;i++){
  let h=.02+rand()**3*.116
  box(room,s*(.575+rand()*.20),-.1785+h/2,.34-rand()*.57,.012+rand()*.05,h,.06,rand()<.8?obsidian:bronze)
 }
}
const crown=group(room)
const [lo,hi]=foolData.band.map(row=>row.map(p=>new T.Vector3(...p)))
const ribbon=[],idx=[]
for(let i=0;i<lo.length;i++){
 ribbon.push(...lo[i].toArray(),...hi[i].toArray())
 const a=i*2,b=(a+2)%(lo.length*2);idx.push(a,b,b+1,a,b+1,a+1)
}
const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(ribbon,3));cg.setIndex(idx);cg.computeVertexNormals()
mesh(crown,cg,brass)
for(const row of [lo,hi])mesh(crown,new T.TubeGeometry(new T.CatmullRomCurve3(row,true),176,.00105,7,true),metal(shine))
for(let j=0;j<7;j++){
 const a=tau*j/7,len=j===0?.036:.025
 const base=hi[Math.round(j*hi.length/7)]
 const axis=new T.Vector3(.45*sin(a),1,.45*cos(a)).normalize()
 const spike=mesh(crown,new T.ConeGeometry(.004,len,7),brass)
 spike.position.copy(base).addScaledVector(axis,len/2)
 spike.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis)
 ball(crown,...base.toArray(),.0038,metal(shine))
}
const vista=group(room)
const stars=[]
for(let i=0;i<56000;i++){
 const y=2*rand()-1,a=rand()*tau,k=12*Math.sqrt(1-y*y)
 stars.push(k*cos(a),12*y,k*sin(a))
}
const sky=new T.BufferGeometry();sky.setAttribute('position',new T.Float32BufferAttribute(stars,3))
// Only the far hemisphere can contribute, including on ultra-wide views.
put(room,new T.Points(sky,new T.ShaderMaterial({
 vertexShader:`void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  gl_Position=v.z<-4.?projectionMatrix*v:vec4(2.,2.,2.,1.);
  gl_PointSize=1.5;
 }`,
 fragmentShader:`void main(){gl_FragColor=vec4(.82,.76,.65,.42);}`,
 transparent:true,depthWrite:false
})),0,.585,0)
// Six landscapes share one continuous circumference. The far half remains
// visible during the orbit. The nearer half is cut away in camera space.
function realms(){
 const clock={value:0},outgoing={value:0},arrival={value:-10},current={value:new T.Vector3()},future={value:new T.Vector3()}
 const uniforms={clock,outgoing,arrival,current,future}
 const common=`
 uniform float clock,outgoing,arrival;
 uniform vec3 current,future;
 varying vec3 pigment;
 varying float depth,alpha;
 #define chaos current.x
 #define order current.y
 #define war current.z
 #define ash future.x
 #define life future.y
 #define peace future.z
 float ridge(float a){return abs(sin(8.*a+.6*sin(11.*a))+.37*sin(31.*a)+.27*cos(67.*a));}
 float ground(float a,float d){
  float t=clock*.30;
  float land=ridge(a+.021*d);
  float peak=.062+.095*land;
  float cut=floor(land*5.)*.028+.035;
  float storm=.077+.238*abs(sin(19.*a+t)*cos(32.*a-t))+.082*abs(sin(93.*a+3.*t+d));
  float valley=.048+.108*abs(sin(a*6.+sin(a*11.)*.35))+.014*sin(a*41.+d);
  float height=chaos*storm+order*cut+war*(peak+.04*abs(sin(a*33.)))+
    ash*(.04+.07*land)+life*valley+peace*(.044+.068*land);
  return -.243+.021*d+height*1.12*sin(3.141593*d);
 }
 // The pedestal is fixed. Ground, city and ridges share the same travelling displacement.
 float wake(float r){
  float d=r-.87*(arrival-1.85);
  return exp(-d*d*32.);
 }
 float tide(float r){
  float phase=6.2831853*(r/.412-clock*.86);
  return smoothstep(.31,.61,r)*(.009*sin(phase)+.003*sin(phase*2.+.7)+.038*wake(r));
 }
 void projectLand(vec3 p){
  p.y+=tide(length(p.xz));
  vec4 mv=modelViewMatrix*vec4(p,1.);
  depth=-mv.z;
  gl_Position=projectionMatrix*mv;
  gl_PointSize=1.8;
 }`
 function layer(data,code,kind,index,opaque=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data,3))
  if(index)g.setIndex(index)
  const m=new T.ShaderMaterial({uniforms,vertexShader:common+code,
   fragmentShader:`varying vec3 pigment;varying float depth,alpha;
   void main(){
    if(depth<4.001||alpha<.003)discard;
    gl_FragColor=vec4(pigment,alpha*smoothstep(4.,4.22,depth));
   }`,transparent:!opaque,side:T.DoubleSide,depthWrite:opaque,
   polygonOffset:opaque,polygonOffsetFactor:1,polygonOffsetUnits:1})
  const o=put(vista,new kind(g,m));o.frustumCulled=false
  return o
 }
 // Concentric roads run under the steps. Keep the plane below the feet,
 // fading its foreground and the underside instead of drawing over the scene.
 const streets=[],base=[],net=[]
 for(let row=0;row<=78;row++)for(let j=0;j<288;j++){
  const i=row*288+j,k=row*288+(j+1)%288
  streets.push(tau*j/288,.29+row*.019,0)
  if(row===78)continue
  base.push(i,k,i+288,k,k+288,i+288)
  if(!(j%3))net.push(i,i+288)
  if(row%3===0)net.push(i,k)
 }
 const roads=`
  void main(){
   float a=position.x,d=position.y;
   float r=d+.009*chaos*sin(a*19.+d*8.+clock);
   float front=1.-smoothstep(-.19,.035,viewMatrix[1][2]);
   float h=-.246-.016*(1.-smoothstep(.63,1.2,d));
   projectLand(vec3(r*sin(a),h,r*cos(a)));
   if(front>.95)depth=0.;
   else depth=max(depth,4.23);
   float pulse=wake(d);
   pigment=vec3(.38,.27,.15)*(order+chaos)+vec3(.57,.12,.03)*war+vec3(.13,.15,.16)*ash+vec3(.05,.48,.35)*life+vec3(.12,.42,.63)*peace;
   alpha=(.14+.15*smoothstep(.58,1.62,d)+.43*pulse)*(1.-front)*smoothstep(-.06,.12,viewMatrix[1][2]);
 `
 layer(streets,roads+'pigment*=.041;alpha=step(.054,viewMatrix[1][2]);}',T.Mesh,base,true)
 layer(streets,roads+'}',T.LineSegments,net)
 // Curved crests carry across the near side too. Depth testing hides the
 // portions under the stone and behind the hills as they run up the bank.
 const crests=[]
 for(let i=0;i<7;i++)for(let j=0;j<320;j++)for(const lag of [0,.042]){
  crests.push(tau*j/320,i,lag,tau*(j+1)/320,i,lag)
 }
 layer(crests,`void main(){
  float a=position.x,lag=position.z;
  float d=.412*(position.y+fract(.86*clock+.25))-lag;
  float r=d+.008*sin(8.*a+d*2.)+.005*sin(19.*a-clock*1.3);
  float h=-.240-.016*(1.-smoothstep(.63,1.2,d));
  if(r>1.77)h=ground(a,clamp((r-1.77)/.87,0.,1.))+.009;
  projectLand(vec3(r*sin(a),h,r*cos(a)));
  if(r<1.77)depth=max(depth,4.23);
  float near=smoothstep(-.20,-.04,viewMatrix[1][2]);
  float fade=smoothstep(.42,.68,d)*(1.-smoothstep(1.76,2.53,d));
  pigment=mix(vec3(1.,.79,.48),vec3(.38,.92,1.),.42+.36*life+.48*peace-.36*war);
  alpha=near*fade*(.72-9.*lag)*(.76+.24*cos(5.*a+clock));
 }`,T.LineSegments)
 const surge=[]
 for(let k=0;k<5;k++)for(let j=0;j<360;j++)surge.push(tau*j/360,k,0,tau*(j+1)/360,k,0)
 layer(surge,`void main(){
  float a=position.x,k=position.y;
  float r=clamp(.87*(arrival-1.85)-.023*k,0.,2.64);
  float h=-.238-.016*(1.-smoothstep(.63,1.2,r));
  if(r>1.77)h=ground(a,(r-1.77)/.87)+.009;
  projectLand(vec3(r*sin(a),h,r*cos(a)));
  if(r<1.77)depth=max(depth,4.23);
  pigment=mix(vec3(1.,.88,.52),vec3(.23,.79,.83),k*.22);
  alpha=(1.-k*.16)*smoothstep(.34,.61,r)*(1.-smoothstep(2.13,2.55,r))*smoothstep(-.20,-.04,viewMatrix[1][2]);
 }`,T.LineSegments)
 const grid=[],faces=[],strata=[],flow=[]
 const N=720,M=16
 for(let j=0;j<=M;j++)for(let k=0;k<N;k++){
  const index=j*N+k,next=j*N+(k+1)%N
  grid.push(tau*k/N,j/M,0)
  if(j===M)continue
  faces.push(index,next,index+N,next,next+N,index+N)
  strata.push(index,next,index,index+N)
  if((k+j)%2===0)strata.push(index,next+N)
 }
 const rock=`void main(){
  float a=position.x,d=position.y;
  float r=1.77+d*.87;
  float y=ground(a,d);
  vec3 c=chaos*vec3(.65,.37,.19)+order*vec3(.76,.56,.32)+war*vec3(.74,.25,.10)+ash*vec3(.31,.32,.36)+life*vec3(.18,.65,.49)+peace*vec3(.22,.61,.76);
  pigment=c;alpha=1.;
  projectLand(vec3(r*sin(a),y,r*cos(a))); `
 layer(grid,rock+'pigment*=.082;}',T.Mesh,faces,true)
 layer(grid,rock+`
  alpha=.22+.28*d+.17*sin(15.*a+clock+d*5.)+.27*outgoing;
  alpha*=1.-.63*ash;
  pigment+=vec3(.74,.61,.37)*wake(r);
 }`,T.LineSegments,strata)
 // The town is laid out along meridians. Ruptures travel from district to district.
 const city=[],windows=[],branches=[]
 for(let j=0;j<480;j++){
  const a=tau*j/480,seed=rand(),h=.035+.14*seed**5+.064*Math.abs(sin(13*a))**9
  const u=.004+rand()*.006
  function vertex(a,h,y){return [a,h,y]}
  for(const s of [-1,1]){
   city.push(...vertex(a+s*u,h,0),...vertex(a+s*u,h,1),...vertex(a+s*u,h,1),a,h,1.085)
   for(let k=1;k<9;k++)if(rand()>.43)windows.push(a+s*u*.47,h,k/10)
  }
  city.push(a,h,1,a,h,1.14+seed*.11)
  const size=.055+rand()**2*.16
  branches.push(a,0,size,a,1,size)
  for(let q=0;q<7;q++){
   const sign=q%2===0?-1:1,t=.23+.087*q
   const x=a+sign*size*(.18-.12*t)
   branches.push(a,t,size,x,t+.21,size,x,t+.21,size,x+sign*.002,t+.3,size)
  }
 }
 const skyline=`void main(){
  float a=position.x,h=position.y,z=position.z;
  float r=1.41+.155*sin(h*742.);
  float collapse=smoothstep(-.65,.25,sin(10.*a-clock*.81));
  float height=(order+.48*peace+war*(1.-collapse*.8)+.14*ash+.13*life+.23*chaos);
  float y=-.246+h*z*height;
  float flash=war*pow(max(0.,cos(10.*a-clock*.81)),16.);
  float e=outgoing*(.45+.55*cos(21.*a));
  pigment=vec3(.85,.56,.25)+e*.61+vec3(.9,-.22,-.21)*war;
  alpha=.39*height+.08+.34*flash;
  projectLand(vec3(r*sin(a),y,r*cos(a))); `
 layer(city,skyline+'}',T.LineSegments)
 layer(windows,skyline+`
  alpha=(.17+.62*order+.58*peace+.53*war+.22*life-.17*ash)*(.6+.4*sin(387.*a+3.*clock+z*82.));
  pigment+=vec3(.3,.23,.16)+.42*e;
 }`,T.Points)
 layer(branches,`void main(){
  float a=position.x,t=position.y,h=position.z;
  float g=life+.43*peace;
  float r=1.19+.13*sin(h*47.);
  float wind=sin(a*15.+clock*1.7)*.007*t*t;
  float y=-.238+t*h*g*(.84+.16*sin(a*24.+clock));
  pigment=mix(vec3(.04,.39,.32),vec3(.61,1.,.65),t);
  alpha=g*(.32+.44*t);
  projectLand(vec3(r*sin(a+wind),y,r*cos(a+wind)));
 }`,T.LineSegments)
 // Counterfire, then drifting ash. The same fragments settle back into orbit.
 const paths=[],embers=[]
 for(let i=0;i<42;i++)for(let k=0;k<32;k++)paths.push(i,k/32,0,i,(k+1)/32,0)
 layer(paths,`void main(){
  float j=position.x,u=position.y;
  float t=clock*(.37+.11*sin(j))+j*.431;
  float a=j*2.4+floor(t)*.18+cos(j)*.41*u;
  float arc=sin(u*3.14159);
  float h=-.183+arc*(.235+.098*cos(31.*j));
  alpha=war*pow(1.-clamp((fract(t)-u)*3.,0.,1.),2.)*step(u,fract(t));
  pigment=vec3(1.,.28+.43*alpha,.14);
  projectLand(vec3(1.56*sin(a),h,1.56*cos(a)));
 }`,T.LineSegments)
 for(let j=0;j<3400;j++)embers.push(rand()*tau,rand(),rand())
 layer(embers,`void main(){
  float a=position.x,z=position.z,r=1.36+.77*z;
  float t=fract(position.y+clock*(.08+.06*z));
  float y=-.215+t*(.19+.18*z);
  a+=t*.09*sin(13.*z+clock*.41);
  alpha=(.51*war+.28*ash+.34*chaos+.38*life)*sin(3.14159*t);
  pigment=vec3(1.,.39,.1)*war+vec3(.7,.63,.56)*ash+vec3(.95,.68,.24)*chaos+vec3(.63,1.,.52)*life;
  projectLand(vec3(r*sin(a),y,r*cos(a)));
 }`,T.Points)
 for(let i=0;i<20;i++)for(let j=0;j<480;j++)flow.push(tau*j/480,i,0,tau*(j+1)/480,i,0)
 layer(flow,`void main(){
  float a=position.x,k=position.y,r=.85+.044*k;
  float y=-.221+.011*sin(17.*a+.38*k+clock)+.0025*k;
  pigment=vec3(.29,.81,1.);
  alpha=peace*(.34+.24*sin(7.*a+clock*.91+k*.41));
  projectLand(vec3(r*sin(a),y,r*cos(a)));
 }`,T.LineSegments)
 const state=new Float32Array(6)
 return (t,age)=>{
  clock.value=t;arrival.value=age
  outgoing.value=gauss(age-2.06,.47)
  const stage=(t-first-1.88)*2/interval+7,unit=Math.floor(stage)
  const f=T.MathUtils.smoothstep(stage-unit,.0,.48)
  state.fill(0);state[(unit+5)%6]=1-f;state[unit%6]=f
  current.value.fromArray(state);future.value.fromArray(state,3)
 }
}
const evolve=realms()

return {draw(ctx,w,h,t,travel,wide,yaw,pitch,mode,zoom){
 room.visible=mode===0;wire.visible=mode===3
 const close=zoom>3
 const span=Math.max(2.34,1.85*h/w)*(1+travel*(wide?.55:.12))/zoom
 const shift=wide?w*(.025+.24*travel):w*.04*travel
 cam.left=span*(shift-w/2)/h;cam.right=cam.left+span*w/h;cam.bottom=-span/2;cam.top=span/2;cam.updateProjectionMatrix()
 const y=close?.90:.585
 cam.position.set(4*sin(yaw)*cos(pitch),y+4*sin(pitch),4*cos(yaw)*cos(pitch));cam.lookAt(0,y,0)
 const age=energize(t)
 evolve(t,age)
 compute(t,yaw,pitch,h/span)
 readings.forEach(update=>update())
 if(cv.width!==ctx.canvas.width||cv.height!==ctx.canvas.height)renderer.setSize(ctx.canvas.width,ctx.canvas.height,false)
 renderer.render(scene,cam);ctx.drawImage(cv,0,0,w,h)
 const p=sun.position.clone().project(cam)
 return {flowAge:age-1.21,x:(1+p.x)*w/2,y:(1-p.y)*h/2,scale:h/span/17.4}
}}
})(window.emperorBody)
