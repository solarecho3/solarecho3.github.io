window.foolScene=(function(foolData){
const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,100);
const canvas=document.createElement('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
const geo=new T.BufferGeometry(), decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(decode(foolData.pos)),n=>n/60000),3));
geo.setIndex(new T.BufferAttribute(new Uint32Array(decode(foolData.ind)),1));
geo.computeVertexNormals();
const inv=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...foolData.rot).invert()))
const skin=new T.ShaderMaterial({
extensions:{derivatives:true},uniforms:{chrono:{value:0},inversePose:{value:inv},base:{value:new T.Vector3(...foolData.origin)},size:{value:foolData.scale},jade:{value:0}},
vertexShader:`
varying vec3 bodyPt;varying vec3 n,p; uniform mat3 inversePose; uniform vec3 base; uniform float size;
void main(){bodyPt=position;n=normalMatrix*normal;p=inversePose*(position-base)/size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`
float bell2(float x){return exp(-x*x);}
varying vec3 bodyPt;
uniform float chrono;
float band(float u,float h){
 float aa=max(.28,fwidth(u)*.73);
 return (1.-smoothstep(h-aa,h+aa,abs(u)))*min(1.,h*2.25/aa);
}
float cellArc(float f,float period){return abs(mod(f+period*.5,period)-period*.5);}
float ring(vec2 p,float radius,float t){return band(length(p)-radius,t);}
float squared(vec2 p, vec2 b,float r){
 vec2 q=abs(p)-b+r;
 return length(max(q,vec2(0)))+min(max(q.x,q.y),0.)-r;
}
vec3 cladding(vec3 pos,vec3 N,vec3 c,float edge,float key,float rim){
 // Measure along the actual upper and lower limbs. Short blending zones
 // leave room for elastomer seals at elbow, hip, ankle and wrist.
 vec3 P=pos*1000.;
 float s=sign(P.x),y=P.y;
 vec3 V=vec3(abs(P.x),P.y,P.z);
 vec3 shoulder=vec3(103,263,-16.-s*34.);
 vec3 elbow=vec3(139,137,-s*107.-23.);
 vec3 wrist=s>0.?vec3(158,-10,-175):vec3(158,48,186);
 vec3 hip=vec3(45,3,s*13.);
 vec3 knee=s>0.?vec3(47,-171,112):vec3(30,-154,-109);
 vec3 ankle=s>0.?vec3(46,-386,197):vec3(28,-365,-263);
 float armX=mix(100.,86.,smoothstep(135.,245.,y));
 bool palm=y<53.&&y> -130.&&((P.x< -89.&&P.z>196.)||(P.x>105.&&P.z< -139.&&y< -9.));
 bool arm=palm||(V.x>armX&&y> -17. && y<307.)||(V.x>79.&&length(V-shoulder)<65.);
 bool leg=y< -10. && !arm;
 bool lower=leg?dot(V-knee,normalize(ankle-hip))>0.:dot(V-elbow,normalize(wrist-shoulder))>0.;
 vec3 A=leg?(lower?knee:hip):(lower?elbow:shoulder);
 vec3 B=leg?(lower?ankle:knee):(lower?wrist:elbow);
 vec3 axis=normalize(B-A);
 vec3 ortho=normalize(cross(axis,vec3(1.,0.,0.)));
 vec3 perp=cross(ortho,axis);
 float h=dot(V-A,axis),L=length(B-A),t=h/L;
 vec3 offset=V-(A+axis*h);
 float a=atan(dot(ortho,offset),dot(perp,offset));
 float angle=a;
 float R=(leg?43.:33.)*(lower?.84:1.);

 // Charge travels through existing inlays in body coordinates. A second,
 // weaker return runs up the far side at a different cadence.
 float pathY=(leg||arm)?h+(lower?length((arm?elbow:knee)-(arm?shoulder:hip)):0.):285.-y;
 float lane=pathY*.021+1.41*s+(arm?1.07:leg?2.04:0.);
 float sweepA=pow(.5+.5*cos(lane-chrono*3.45+.25*sin(1.41*chrono)),6.);
 float sweepB=pow(.5+.5*cos(lane*.79+chrono*2.16),10.);
 float current=sweepA+.56*sweepB;
 float u=0.,v=0.,side=0.,joint=0.;
 float cut=0.,stripe=0.,inner=0.,rimline=0.,glow=0.,fasteners=0.,amber=0.;
 float shell=1.,weld=0.,conn=0.;
 if(leg||arm){
  float knuckle=leg?-5.:-1.;
  float hu=lower?10.:arm?27.:17.;
  float hv=lower?19.:12.;
  float theta=a+(.19+.22*s)*sin(3.141593*t)-.18*t;
  u=theta*R;v=h;
  float width=R*1.570796;
  float localX=mod(u+width*.5,width)-width*.5;
  float sweep=cos(theta*4.);
  float gate=min(h-hu,L-h-hv);
  float blank=gate-3.5+5.1*sweep;
  joint=1.-smoothstep(-2.,1.,blank);
  float border=width*.5-abs(localX)-2.-5.*pow(abs(2.*clamp(t,0.,1.)-1.),3.);
  float skinD=min(border,blank);
  float slot=squared(vec2(localX+.1*width,h-.52*L),vec2(.21*width,.255*L),min(.18*width,7.));
  float vent=abs(localX-.17*width);
  float inside=smoothstep(5.,10.,gate);
  cut=max(band(skinD,1.05),band(slot,.74)*inside);
  stripe=inside*band(vent,.95)*smoothstep(.27,.33,t)*(1.-smoothstep(.62,.67,t));
  rimline=(band(skinD-2.,.50)+inside*band(slot-1.8,.34));
  fasteners=ring(vec2(localX,gate-13.),1.65,.72)*inside;
  inner=(1.-smoothstep(-1.,1.,slot))*inside;
  float pulse=.5+.5*sin(chrono*1.6+h*.034+s*2.);
  glow=stripe*(.49+.49*pulse)+inside*band(localX+.27*width,.76)*step(.34,mod(h/11.,1.))*smoothstep(0.,4.,-slot);
  amber=band(abs(localX)-.22*width,.57)*inside*band(gate-18.,4.5);
  weld=joint*band(cellArc(h+.8*cos(a*5.),4.5),.84);
  conn=joint*band(cellArc(h,13.),.73)*step(.18,cos(a*4.));
  shell=lower?1.-smoothstep(L-1.,L+9.,h):1.;
  if(leg)shell*=smoothstep(9.,34.,-y);
  if(h<0.&&!lower)joint*=smoothstep(-41.,-14.,h);

  if(arm&&!lower) shell*=smoothstep(77.,102.,V.x);

  // A recessed bearing inside the deltoid and on the lateral knee.
  vec3 D=arm?V-shoulder:V-knee;
  vec2 j=D.yz+vec2(arm?-2.:2.,arm?3.:0.);
  float rad=arm?25.:16.;
  float mask=smoothstep(arm?23.:14.,arm?33.:24.,D.x)*(1.-smoothstep(rad+3.,rad+7.,length(j)));
  float ir=length(j);
  float notch=step(.1,cos(22.*atan(j.y,j.x)));
  cut=mix(cut,ring(j,rad,2.)+ring(j,rad*.41,1.3),mask);
  rimline=mix(rimline,ring(j,rad-3.,.7)+ring(j,rad*.74,.72)+ring(j,rad+2.8,.6),mask);
  float lit=ring(j,rad*.64,.98)*smoothstep(-.65,.14,cos(3.*atan(j.y,j.x)+.75-chrono*(arm?2.12:-1.63)));
  glow=mix(glow,lit+.41*ring(j,rad*.23,.7)+.17*bell2(ir/(rad*.38)),mask);
  amber=mix(amber,notch*ring(j,rad-.4,.77)+bell2(ir/3.3),mask);
  inner=mix(inner,1.-smoothstep(rad*.45,rad*.62,ir),mask);
  joint*=1.-mask;
 }else{
  // Pectoral shells step down over the ribs. Leave the throat and face in the original finish.
  u=abs(P.x-4.);angle=atan(P.x-4.,P.z);
  float ax=abs(angle);
  v=y+18.*pow(abs(sin(angle)),3.)-7.*cos(4.*angle);
  float throat=smoothstep(285.,351.,y);
  float rimY=min(314.-v,v-2.);
  float spine=abs(min(ax,3.14159-ax))*78.;
  float curve=1.48+.235*sin((v-87.)*.015)+.16*sin(v*.031);
  float sidewall=abs(ax-curve)*67.+(1.-smoothstep(16.,59.,v))*26.+smoothstep(208.,272.,v)*13.;
  float rib=cellArc(v-40.,35.);
  float plate=min(min(spine-3.7,sidewall-4.),min(abs(v-192.)-1.,min(abs(v-273.)-1.,abs(v-46.)-3.)));
  plate=min(plate,rib+smoothstep(159.,185.,v)*24.+smoothstep(50.,72.,abs(P.x))*16.);
  cut=band(plate,1.52);
  rimline=band(plate-3.,.52)+.56*band(plate-5.,.35);
  joint=1.-smoothstep(-1.,1.,min(spine-3.1,sidewall-4.8));
  weld=band(cellArc(v,5.),.84)*joint;
  inner=step(207.,v)*(1.-step(272.,v))*smoothstep(8.,15.,plate)*.68;
  glow=band(spine,1.1)*step(.27,fract(v/19.))+.62*band(sidewall-2.3,.68)*step(.29,fract(v/30.));
  glow+=band(v-266.,.94)*smoothstep(6.,17.,spine)*(1.-smoothstep(54.,67.,spine));
  amber=band(sidewall-13.,.82)*band(v-220.,28.)+band(v-48.,.66);
  fasteners=band(cellArc(v,35.)-5.,.7)*band(spine-12.,1.);
  float floatRib=cellArc(v+sin(ax*4.)*6.,35.);
  float cage=smoothstep(14.,33.,spine)*(1.-smoothstep(141.,178.,v))*smoothstep(38.,65.,v);
  rimline+=cage*(1.1*band(floatRib-7.,.69)+band(floatRib-4.,.37));
  amber+=.54*band(floatRib-8.5,.51)*cage;
  glow+=.48*band(floatRib-3.,.79)*cage*smoothstep(.15,.91,cos(chrono*2.7-v*.05))*step(.45,fract(spine*.22));
  shell=(1.-throat)*smoothstep(-10.,21.,y);

 }
 float keylight=pow(key,3.);
 float detail=clamp(.2+edge*.53+keylight*.72+rim*.26,0.,1.);
 vec3 cyan=vec3(.10,.64,1.05);
 vec3 brass=vec3(1.12,.36,.08);
 vec3 steel=mix(vec3(.07,.16,.31),vec3(.34,.67,.88),keylight);
 vec3 outC=c*(.72+.19*keylight)+steel*.18;
 float reflection=pow(max(0.,dot(N,normalize(vec3(-.36,.42,.84)))),24.);
 outC+=vec3(.27,.42,.65)*reflection;
 outC*=1.-.38*inner;
 float filament=band(cellArc(u*1.43+v*.36,4.6),.43);
 outC+=vec3(.14,.34,.61)*detail*filament*inner;
 outC*=1.-.78*clamp(cut+joint*.85,0.,1.);
 outC+=steel*(rimline+.65*weld+fasteners)*(.31+detail);
 outC+=cyan*(glow*(.94+1.62*current)+(.28+.82*current)*conn);
 outC+=vec3(.28,.78,1.)*(.6*rimline+.2*weld)*current;
 outC+=vec3(.32,.79,1.)*glow*.58*pow(sweepA,2.);
 outC+=brass*amber*(.53+detail+.72*sweepB);
 outC+=.32*edge*c;
 float bluegrating=band(cellArc(u*.68+v*.58,5.6),.44)*band(v-126.,44.)*smoothstep(.1,.84,inner);
 outC+=bluegrating*cyan*.42;
 // A second, flush layer of overlapping plates. All distances follow the
 // existing body in object space, so the seals stay put through an orbit.
 float x=abs(P.x-4.);
 float az=atan(P.x-4.,P.z+9.);
 float across=abs(sin(az));
 float yawDist=abs(az)*68.;
 float mid=min(yawDist,213.628-yawDist);
 float chestArc=y-279.-21.*across-7.*cos(az);
 float yokeEdge=squared(vec2(chestArc,x),vec2(11.,88.),6.);
 float gorget=y-317.+5.*across-5.*cos(az);
 float collarEdge=squared(vec2(gorget,x),vec2(10.,81.),7.);
 float waist=y-25.-14.*across*across+3.*cos(az);
 float beltEdge=abs(waist)-13.;
 float yoke=min(yokeEdge,collarEdge);
 float trunk=1.-smoothstep(91.,102.,V.x);

 float dist=L-h;
 float cuffEdge=abs(dist-22.-3.*cos(2.*a))-12.;
 float cuff=arm&&lower?1.:0.;
 float d=cuff>.5?cuffEdge:min(beltEdge,yoke);
 float usePlate=cuff>.5?1.:trunk;
 if(leg)usePlate=0.;
 float rail=cuff>.5?a*26.:yawDist;
 float segment=cellArc(rail,cuff>.5?20.42:35.6);
 float zone=usePlate*(1.-smoothstep(-.35,1.25,d));
 float seam=band(d,.94)+band(d+3.2,.48);
 float insert=band(d+6.3,.45)*smoothstep(2.,5.,segment);
 float clasp=1.-smoothstep(1.,2.1,segment);
 vec3 graphite=vec3(.032,.058,.093)+c*.31+steel*.13;
 float brushed=band(cellArc(rail*1.5+v*.2,3.2),.43);
 vec3 plateC=graphite*(.89+.11*brushed);
 plateC*=1.-.66*clasp;
 plateC+=steel*(.17+.63*detail)*(band(segment-2.6,.64)+band(d+1.65,.67));
 plateC+=brass*(.24+.4*detail)*(insert+.34*band(d+3.,.6));
 float relay=pow(.5+.5*cos(rail*.057-chrono*3.7+s),4.);
 plateC+=cyan*(.48+1.45*relay)*band(d+8.7,1.1)*band(segment-6.9,2.65);
 plateC+=vec3(.21,.56,.89)*insert*relay;
 plateC+=steel*.18*band(cellArc(rail,3.8),.53)*band(d+10.7,2.);
 outC=mix(outC,plateC,zone*.96);
 outC*=1.-.72*usePlate*min(1.,seam);
 outC+=steel*usePlate*band(d-1.6,.53)*(.55+detail);
 shell=max(shell,usePlate*(1.-smoothstep(1.,3.,d)));
 // Clavicle runners and a narrow sternum lock continue down the breastplate.
 float brace=mid-18.-.46*(265.-y)+4.*cos(y*.058);
 float under=trunk*smoothstep(198.,218.,y)*(1.-smoothstep(265.,284.,y))*(1.-zone);
 outC=mix(outC,graphite,under*band(brace,5.2));
 outC+=under*(steel*band(abs(brace)-5.2,.71)+brass*.52*band(brace+3.,.6)+cyan*(.49+1.41*current)*band(brace-2.,.83)*step(.2,fract(y*.057)));
 float shield=squared(vec2(P.x-4.,y-267.),vec2(7.,14.),4.);
 outC=mix(outC,graphite+.57*steel*band(shield+1.8,.52)+cyan*.68*band(P.x-4.,.86)*band(y-267.,6.7),1.-smoothstep(-.5,1.,shield));
 // Layer the radial side of each vambrace, leaving both hands exposed.
 if(arm&&lower){
  float leaf=squared(vec2(a*25.+4.*sin(t*4.),dist-64.),vec2(14.-3.*cos(t*6.),29.),6.);
  float guard=1.-smoothstep(-.4,.6,leaf);
  outC=mix(outC,graphite+steel*.48*band(leaf+2.4,.72)+cyan*(.41+1.52*current)*band(leaf+6.,.55)*step(.29,fract(h*.081)),guard*.91);
  outC+=brass*.43*band(leaf-1.5,.55);
  shell*=smoothstep(1.,7.,dist);
 }


 if(palm) shell=0.;
 if(leg && y< -362.){
  vec2 bridge=V.yz-ankle.yz;
  float l=dot(bridge,s>0.?vec2(.28,.96):vec2(-.88,.475));
  float a=dot(bridge,s>0.?vec2(.96,-.28):vec2(.475,.88));
  float outer=abs(P.x-ankle.x);
  float plate=cellArc(l+.33*a,25.);
  float spur=ring(bridge,13.,1.35)*smoothstep(8.,16.,outer);
  vec3 shoe=c*(.82-.62*band(plate,1.4));
  shoe+=steel*band(plate-2.,.55)*.82+cyan*(.74*spur+.37*band(a+40.,.82));
  shoe+=brass*.55*band(a+41.,.54);
  outC=mix(outC,shoe,1.-shell);shell=1.;
 }
 return mix(c,outC,shell);
}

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
 if(jade<.5)c=cladding(bodyPt,N,c,edge,key,rim);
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
const {lightningAt,lightning,cloudField}=(()=>{
const weatherSeed=crypto.getRandomValues(new Uint32Array(1))[0]
// Independent, half-megabyte weather volume. Shape is the smooth union of
// periodic puffs in 3D. The second channel is an independent erosion field.
// Generated once; no network requests or artist images.
function cloudVolume(){
 if(!renderer.capabilities.isWebGL2)return null
 const n=64, bytes=new Uint8Array(n*n*n*2)
 let seed=weatherSeed^0x374bd9a3
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<1240;i++){
   const x=noise()*n,y=noise()*n,z=noise()*n,r=2.6+3.45*noise(),r2=r*r
   for(let k=Math.floor(z-r);k<=z+r;k++)for(let j=Math.floor(y-r);j<=y+r;j++){
     const section=r2-(k-z)*(k-z)-(j-y)*(j-y)
     if(section<=0)continue
     const row=((j&63)+((k&63)<<6))<<6
     for(let l=Math.floor(x-r);l<=x+r;l++){
       const value=(section-(l-x)*(l-x))/r2
       if(value<=0)continue
       const index=((l&63)+row)*2+(i&1)
       const curr=bytes[index]/255,blend=Math.max(0,.18-Math.abs(curr-value))
       bytes[index]=Math.min(255,255*(Math.max(curr,value)+1.39*blend*blend))
     }
   }
 }
 const volume=new T.Data3DTexture(bytes,n,n,n)
 volume.format=T.RGFormat;volume.type=T.UnsignedByteType
 volume.minFilter=volume.magFilter=T.LinearFilter
 volume.wrapR=volume.wrapS=volume.wrapT=T.RepeatWrapping
 volume.needsUpdate=true
 return volume
}
const cloudField=cloudVolume()
const weatherUniforms={
 fogField:{value:cloudField},
 frontCell:{value:new T.Vector4()},
 fieldClock:{value:0},
 raySteps:{value:20}
}

// An electric weather system in the planet's own frame. The geometry has no
// day-to-day rotation, so discharges stay with their bands through orbit.
// Times are on the existing playhead. Pausing or hiding the page freezes weather.
const stormMotion=matchMedia('(prefers-reduced-motion: reduce)')
const strikes=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
const spriteCell=new T.Vector4(0,0,0,0)
const paths=Array.from({length:20},()=>new T.Vector3())
const lightning={...weatherUniforms,paths:{value:paths},cells:{value:strikes},sprite:{value:spriteCell}}
const front=moonDirection(), east=new T.Vector3().crossVectors(upDirection(),front).normalize()
const north=new T.Vector3().crossVectors(front,east).normalize()
function upDirection(){return new T.Vector3(.09,1.,-.22).normalize()}
function moonDirection(){return new T.Vector3(4.49,-1.05,8.7).applyAxisAngle(new T.Vector3(0,1,0),group.rotation.y).normalize()}
// Resolve the charge in short trains of return strokes. Each cloud pocket
// stays fixed through its train, even as the surrounding vapour evolves.
function buildDischarge(start,cell,size,power,sprite,tempo){
 const tangent=new T.Vector3().crossVectors(axisPole,cell).normalize()
 const localNorth=new T.Vector3().crossVectors(cell,tangent)
 const angle=rnd()*Math.PI*2
 const pockets=Array.from({length:4},(_,i)=>{
  const a=angle+i*Math.PI*.5+.42*(rnd()-.5)
  const r=size*(.64+.55*rnd())
  const N=cell.clone().addScaledVector(tangent,r*Math.cos(a)).addScaledVector(localNorth,.62*r*Math.sin(a)).normalize()
  return {N,width:size*(.72+.25*rnd()),pulses:[]}
 })
 // One event normally lights a single storm complex 3–7 times. Rare
 // sustained storms recharge in successive groups of prime length.
 const roll=rnd()
 const groups=roll<.05 ? [rnd()<.4?1:2] :
  roll<.95 ? [3+Math.floor(5*rnd())] :
  [3,5,7,11,13].slice(0,3+Math.floor(3*rnd()))
 let t=.28+.37*rnd(),i=Math.floor(4*rnd()),lead=i,peak=t,strongest=0
 for(let g=0;g<groups.length;g++){
  if(g){
   t+=1.34+1.52*rnd()
   i=(i+1+Math.floor(3*rnd()))%4
  }
  const count=groups[g],accent=Math.floor(rnd()*count)
  const strength=(g ? .68+.32*rnd():1)*(.86+.14*rnd())
  for(let j=0;j<count;j++){
   if(j){
    // Return strokes can arrive inside the preceding cloud's afterglow.
    const lag=rnd()
    t+=lag<.22 ? .024+.044*rnd() : lag<.82 ? .105+.132*rnd() : .34+.55*rnd()
    if(rnd()<.28)i=(i+1+Math.floor(3*rnd()))%4
   }
   const gain=strength*(j===accent ? .62+.11*rnd():.24+.28*rnd())
   // Abrupt breakdown, a variable conducting phase, then fast extinction.
   // A dim scattered tail remains in the cloud after the arc cuts out.
   const hold=rnd()<.18 ? .093+.145*rnd() : .022+.033*rnd()
   pockets[i].pulses.push([t,.006+.009*rnd(),.020+.038*rnd(),gain,hold])
   if(gain>strongest){strongest=gain;peak=t;lead=i}
  }
 }
 // Build a bent, forked channel in each pocket. The endpoints follow
 // the curved pressure shell. Use a separate stream for path shape so
 // geometry never reschedules a pending return stroke or changes the wind.
 let state=seedWeather^0x75fa1453
 // A minority of complexes bridge adjacent pressure levels. Keep each
 // return on its own fixed path, independent of the weather clock.
 const strata=(state>>>0)/4294967296<.235
 const twist=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 for(let k=0;k<4;k++){
  const p=pockets[k],N=p.N
  const heading=(twist()-.5)*(twist()<.78 ? 1.15 : Math.PI)
  const along=new T.Vector3().crossVectors(axisPole,N).normalize().applyAxisAngle(N,heading)
  const across=new T.Vector3().crossVectors(N,along)
  const reach=p.width*(.18+1.55*twist()**.78)
  const bend=twist()<.5?-1:1
  const level=(k+lead)%4
  const depth=strata?[.923,.969,.943,.977][level]+.004*twist():.947+.010*twist()
  const point=(x,y)=>N.clone().addScaledVector(along,x*reach).addScaledVector(across,y*reach*bend)
    .normalize().multiplyScalar(depth+.011*(twist()-.5))
  p.path=[point(-1,-.05),point(-.37,.07+.17*twist()),point(.26,-.04-.18*twist()),
          point(1,.11*twist()),point(.43,.30+.25*twist())]
  if(strata){
    // A cooler return reaches a separate layer off the main channel.
    p.path[4].setLength(depth>.957?.938:.974)
    p.path[3].setLength(depth>.957?.956:.930)
    if(depth>.960)for(const stroke of p.pulses)stroke[3]*=.69
  }
  p.width*=.46+.60*twist()
 }
 return {start,cell,size,pockets,peak,lead,power,sprite,tempo,span:(t+1.6)*tempo}
}
function lightningAt(time){
 for(const v of strikes)v.w=0
 spriteCell.w=0
 const frontU=weatherUniforms.frontCell.value
 frontU.w=0
 weatherUniforms.fieldClock.value=time
 weatherUniforms.raySteps.value=canvas.width<1100||canvas.height>canvas.width?12:20
 if(stormMotion.matches||!cloudField){weatherUniforms.fieldClock.value=0;return}
 followAir(time)
 const event=discharge
 if(!event||time<=event.start||time>=event.start+event.span)return
 const {cell,size,pockets,power,tempo,peak,lead}=event
 const age=(time-event.start)/tempo
 let total=0
 for(let i=0;i<pockets.length;i++){
  const {N,width,pulses}=pockets[i]
  let energy=0
  for(const [crest,rise,fall,gain,hold] of pulses){
   const d=age-crest
   if(d < -rise || d > hold+.42)continue
   const ageAfter=Math.max(0,d-hold)
   const u=Math.min(1,Math.max(0,1+d/rise))
   const flash=.92*Math.exp(-ageAfter/fall)+.08*Math.exp(-ageAfter/.135)
   energy+=gain*u*u*(3-2*u)*flash
  }
  if(energy<.001)continue
  const emission=power*energy
  total+=energy
  for(let j=0;j<5;j++)paths[5*i+j].copy(pockets[i].path[j])
  strikes[i].set(N.x*width,N.y*width,N.z*width,emission)
  frontU.w=size
 }
 // Limit the whole complex together so overlapping pockets can build
 // in brightness without producing a foreground-white flash.
 if(total>.74){
  const scale=(.74+.20*(1-Math.exp(-5*(total-.74))))/total
  for(const v of strikes)v.w*=scale
 }
 if(frontU.w)frontU.set(cell.x,cell.y,cell.z,size)
 if(event.sprite){
  const N=pockets[lead].N
  const plume=Math.exp(-(((age-peak-.13)/.22)**2))
  spriteCell.set(N.x,N.y,N.z,plume*power*.64)
 }
}

// Fixed-step weather, entirely in planet coordinates. Fields in each cell:
// pressure deficit, vapour, cloud water and electrical potential. One step
// covers .2 scene seconds. Wrapping in longitude also applies to advection.
const axisPole=upDirection(), meridian=new T.Vector3().crossVectors(east,axisPole).normalize()
const W=128,H=64,M=W*H,da=Math.PI/H,dt=.20
const coord=[],zonal=[],meridional=[]
const cloudMap=new T.DataTexture(new Uint8Array(M*4),W,H,T.RGBAFormat)
cloudMap.wrapS=T.RepeatWrapping
cloudMap.minFilter=cloudMap.magFilter=T.LinearFilter
Object.assign(lightning,{airMap:{value:cloudMap},airPole:{value:axisPole},airEast:{value:east},airPrime:{value:meridian}})
for(let j=0;j<H;j++){
 const lat=da*(j+.5-H*.5)
 zonal[j]=Math.cos(lat)
 meridional[j]=Math.sin(lat)
 for(let i=0;i<W;i++){
  const lon=da*(i+.5-W*.5)
  coord.push(meridian.clone().multiplyScalar(Math.cos(lon)*zonal[j]).addScaledVector(east,Math.sin(lon)*zonal[j]).addScaledVector(axisPole,meridional[j]))
 }
}
let air=new Float32Array(M*4),outAir=new Float32Array(M*4)
let tick=0,seedWeather,available=0,discharge=null
// Fixed opening-view flanks, clear of the traveler and the distant limb.
// Orbit never moves a storm or changes the seeded weather.
const flank=coord.map(n=>{
 const x=n.dot(east),y=n.dot(north)
 return n.dot(front)>.58 && (x<-.39||x>.56) && y>-.47 && y<.18
})
let nearDue
function rnd(){
 seedWeather=(Math.imul(seedWeather,1664525)+1013904223)>>>0
 return seedWeather/4294967296
}
const bounded=x=>Math.min(1,Math.max(0,x))
function plume(pos,width,strength,initialCharge,initial=false){
 // Deep sources replenish the lower atmosphere under shifting jet streams.
 for(let i=0;i<M;i++){
  const r=1-pos.dot(coord[i])
  if(r>width*width*5)continue
  const m=Math.exp(-r/(width*width))
  const k=i*4
  air[k]=Math.max(air[k],strength*m)
  air[k+1]=Math.max(air[k+1],.47+.50*m)
  if(initial){
   air[k+2]=Math.max(air[k+2],.13+.63*m)
   air[k+3]=Math.max(air[k+3],initialCharge*m)
  }
 }
}
function resetAir(){
 seedWeather=weatherSeed
 tick=0;discharge=null;available=0
 nearDue=10+6*(weatherSeed/4294967296)
 for(let i=0;i<M;i++){
  const f=meridional[Math.floor(i/W)],k=i*4
  air[k]=.10+.035*Math.sin(26*f)+.045*rnd()
  air[k+1]=.46+.12*Math.cos(21*f)+.08*rnd()
  air[k+2]=.12+.1*rnd()+.055*Math.sin(f*45)
  air[k+3]=.11*rnd()
 }
 // Start inside a fully developed belt. Two partly charged complexes
 // lie on opposite flanks. Their order, evolution and breakdown vary.
 const side=rnd()<.5?1:-1
 for(let j=0;j<2;j++){
  const x=(j?-side:side)*(.49+.23*rnd()),y=-.30+.32*rnd()
  const pos=front.clone().multiplyScalar(Math.sqrt(1-x*x-y*y)).addScaledVector(east,x).addScaledVector(north,y).normalize()
  plume(pos,.128+.07*rnd(),.91+.08*rnd(),j?.55+.13*rnd():.80+.08*rnd(),true)
 }
 for(let j=0;j<17;j++){
  const c=coord[Math.floor((.2+.6*rnd())*M)]
  plume(c,.115+.125*rnd(),.56+.34*rnd(),.20+.21*rnd(),true)
 }
 publishAir()
}
function publishAir(){
 const b=cloudMap.image.data
 for(let i=0;i<b.length;i++)b[i]=Math.round(255*air[i])
 cloudMap.needsUpdate=true
}
function stepAir(){
 const t=++tick*dt
 let peak=0,storm=-1
 for(let j=0;j<H;j++){
  const lat=meridional[j],c=zonal[j],f=Math.tanh(5*lat)
  const jet=.0040+.0030*Math.sin(16*lat)+.0013*Math.sin(31*lat)
  const row=j*W,below=Math.max(j-1,0)*W,above=Math.min(j+1,H-1)*W
  for(let i=0;i<W;i++){
   const id=row+i,k=id*4
   const dx=air[(row+((i+1)&127))*4]-air[(row+((i+127)&127))*4]
   const dy=air[(above+i)*4]-air[(below+i)*4]
   // Jet, inflow down the pressure gradient and deflection by latitude.
   const u=jet+c*(.009*dx+.028*f*dy),v=c*(.009*dy-.028*f*dx)
   const X=i-u*dt/da,Y=Math.min(H-1,Math.max(0,j-v*dt/da))
   const x0=Math.floor(X),y0=Math.floor(Y),fx=X-x0,fy=Y-y0
   const a=(x0&127)*4,b=((x0+1)&127)*4,lo=y0*W*4,hi=Math.min(H-1,y0+1)*W*4
   for(let l=0;l<4;l++){
    const m=air[lo+a+l]*(1-fx)+air[lo+b+l]*fx
    outAir[k+l]=m*(1-fy)+(air[hi+a+l]*(1-fx)+air[hi+b+l]*fx)*fy
   }
   let p=outAir[k],vap=outAir[k+1],cloud=outAir[k+2],charge=outAir[k+3]
   const lift=Math.max(0,p-.28)*Math.max(0,vap-.37)
   const condensation=.102*lift,precip=.069*Math.max(0,cloud-.57)
   p=bounded(p+dt*(.18*condensation-.007*(p-.13)-.091*precip))
   vap=bounded(vap+dt*(.073*(.76+.17*p-vap)-condensation))
   cloud=bounded(cloud+dt*(condensation-precip-.013*(cloud-.12)))
   charge=bounded(charge+dt*(.32*lift*cloud-.008*charge))
   outAir[k]=p;outAir[k+1]=vap;outAir[k+2]=cloud;outAir[k+3]=charge
   if(t>=available && charge>.76 && lift>.055 && cloud>.45){
    const hazard=charge+.087*rnd()+lift*.035
    if(hazard>peak){peak=hazard;storm=id}
   }
  }
 }
 const old=air;air=outAir;outAir=old
 // New moist plumes feed nascent low-pressure systems on either hemisphere.
 if(rnd()<.021)plume(coord[Math.floor((.19+.62*rnd())*M)],.156+.082*rnd(),.79+.21*rnd(),0)
 if(discharge && t>discharge.start+discharge.span)discharge=null
 if(t>=nearDue || (storm>=0 && peak>.958 && rnd()<.43)){
  function ignite(id){
   const cell=coord[id].clone(),k=4*id
   const size=.055+.049*air[k+2]+.022*rnd(),power=.42+.44*air[k+3]+.14*rnd()
   return buildDischarge(t,cell,size,power,rnd()<.2,.89+.28*rnd())
  }
  // Keep distant weather when the entire train fits. Otherwise give the
  // same return-stroke sequence to the liveliest opening-side cloud bank.
  const sequence=seedWeather
  let event=t<nearDue?ignite(storm):null
  if(!event || (!flank[storm] && t+event.span+1>nearDue)){
   let best=-1
   for(let i=0;i<M;i++)if(flank[i]){
    const k=4*i
    const score=air[k+3]+.45*air[k+2]+.25*air[k]*air[k+1]+.16*rnd()
    if(score>best){best=score;storm=i}
   }
   // Replenish a depleted bank using the same precharged plumes as at load.
   const k=4*storm
   if(air[k+3]<.88 || air[k+2]<.49 || air[k]<.48)
    plume(coord[storm],.128+.07*rnd(),.91+.08*rnd(),.88+.07*rnd(),true)
   seedWeather=sequence
   event=ignite(storm)
  }
  discharge=event
  const cell=event.cell
  // Count from the final physical stroke, excluding the 1.6-unit tail.
  // Leave headroom for the fixed step and the next bank's ignition delay.
  if(flank[storm])nearDue=t+event.span-1.6*event.tempo+12+5.5*rnd()
  available=t+discharge.span+.85+5*rnd()
  for(let i=0;i<M;i++){
   const r=1-cell.dot(coord[i])
   if(r<.52)air[i*4+3]*=1-.986*Math.exp(-r/.14)
  }
 }
}
function followAir(time){
 if(time+1e-6<tick*dt)resetAir()
 const end=Math.floor((time+1e-6)/dt)
 if(end<=tick)return
 while(tick<end)stepAir()
 publishAir()
}
resetAir()

return {lightningAt,lightning,cloudField}
})()
const globe=new T.SphereGeometry(2.36,90,60)
// Sample the atmosphere on the sphere so the bands stay continuous at the poles and seam.
const moon=new T.Mesh(globe,new T.ShaderMaterial({
 uniforms:lightning,defines:cloudField?{VOLUME:1}:{},
 vertexShader:`varying vec3 n,viewRay;
 void main(){n=normal;viewRay=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 n,viewRay;
 uniform vec4 cells[4];
#ifdef VOLUME
 uniform highp sampler3D fogField;
 uniform vec4 frontCell;
 uniform vec3 paths[20];
 uniform float fieldClock;
 uniform int raySteps;
 uniform sampler2D airMap;
 uniform vec3 airPole,airEast,airPrime;
 vec4 sampleAir(vec3 n){
   vec2 lon=vec2(dot(n,airPrime),dot(n,airEast));
   float u=.5+atan(lon.y,lon.x+.0000001)*.159154943;
   float v=.5+asin(clamp(dot(n,airPole),-1.,1.))*.318309886;
   return texture(airMap,vec2(u,v));
 }
 float cloudMass(vec3 p,bool fine){
   float h=1.-length(p);
   vec3 N=normalize(p);
   vec4 air=sampleAir(N);
   float t=fieldClock;
   float lat=dot(airPole,N);
   float rotation=(.004+.003*sin(lat*16.)+.0013*sin(lat*31.))*t;
   // Follow the jet on the sphere, wrapping even at the dateline.
   // Bound the differential shear to keep small structures coherent.
   rotation=.004*t+sin((rotation-.004*t)*6.)*.166667;
   vec3 parcel=N*cos(rotation)-cross(airPole,N)*sin(rotation)+airPole*lat*(1.-cos(rotation));
   vec3 uv=parcel*1.16+airPole*lat*1.02+vec3(1.71,-.65,1.95)*h;
   uv+=vec3(.011,.048,-.014)*air.r+.012*air.b;
   vec2 anvil=texture(fogField,uv+vec3(-.0027*t,0.,.0021*t)).rg;
   vec2 curl=texture(fogField,uv.yzx*2.61+anvil.rrg*.061+vec3(.0012*t,-.003*t,0.)).rg;
   float lobes=.82*anvil.r+.24*anvil.g+.52*curl.g-.27*curl.r;
   float lift=.16*sin(lat*118.+2.1*sin(dot(parcel,airEast)*13.+t*.056)+curl.g*2.);
   float deck=.33+lift+.27*anvil.g+smoothstep(.025,.07,h)*.63;
   float v=lobes+deck-.991+.164*air.b+.038*air.g+.015*air.r;
   // The main deck and advecting anvils have different optical depths.
   v+=.19*exp(-pow(abs(h-.02)*102.,2.))-.48*exp(-pow(abs(h-.034)*142.,2.));
   if(fine){
     vec3 wind=p.zyx*vec3(-5.2,6.1,6.8)+vec3(.031*t,.003*t,.008*t);
     vec2 breakup=texture(fogField,wind+uv*.83+curl.grr*.047).rg;
     vec2 veil=texture(fogField,uv*.53+vec3(.014*t,.009*t,.008*t)).rg;
     v+=.35*breakup.r-.33*breakup.g-.11+.26*(veil.x-veil.y);
     if(raySteps>12){
       vec2 rip=texture(fogField,wind.zyx*2.63+uv.zxy*2.51+breakup.ggr*.068-vec3(.001*t,.011*t,.0036*t)).rg;
       v+=.23*(rip.r-rip.g);
     }
   }
   return smoothstep(.001,.011,h)*(1.-smoothstep(.073,.095,h))*smoothstep(-.09,.33,v);
 }
 vec3 twilight(vec3 N,float solar){
   float lid=cloudMass(N*.981,false);
   float deck=cloudMass(N*.948,false);
   float light=.28*lid+.67*deck*(1.-.82*lid);
   vec3 sun=normalize(vec3(-.49,1.,.035));
   float block=cloudMass(N*.948+sun*.027,false);
   vec3 dark=vec3(.010,.015,.065)*light+vec3(.005,.002,.012)*deck*(1.-lid);
   vec3 silver=vec3(.013,.053,.084)*lid*(1.-.53*block);
   vec3 shadow=vec3(.015,.049,.073)*block*(1.-.78*lid);
   return (1.-smoothstep(.06,.55,solar))*dark+(silver-shadow)*solar;
 }

 // Nearest point on a buried channel, in planet coordinates.
 vec3 channel(vec3 samplePos,vec3 a,vec3 b){
   vec3 v=b-a,r=a-samplePos;
   return r+v*clamp(-dot(v,r)/max(dot(v,v),1.e-8),0.,1.);
 }
 vec3 stormRadiance(vec3 n,vec3 view,vec3 wind,float solar){
   if(frontCell.w<.001)return vec3(0.);
   vec3 pole=frontCell.xyz;
   float radius=frontCell.w;
   vec3 delta=n-pole;
   // Analytic ray intersection with the storm and inner shell. Without
   // this cutoff marching the complete sphere would waste most of the work.
   float mu=max(dot(view,n),0.);
   float limit=mu-sqrt(max(0.,mu*mu-.184));
   float cap=radius*2.33+.144;
   float centerZ=dot(delta,view);
   float chord2=cap*cap-dot(delta,delta)+centerZ*centerZ;
   if(chord2<=0.)return vec3(0.);
   float span=sqrt(chord2);
   float start=max(0.,centerZ-span),stop=min(limit,centerZ+span);
   if(stop<=start)return vec3(0.);
   vec3 e=normalize(cross(wind,pole));
   mat3 tangent=transpose(mat3(e,cross(pole,e),pole));
   vec3 q=tangent*delta;
   vec3 direction=tangent*view;
   float ds=(stop-start)/float(raySteps);
   vec3 throughput=vec3(1.), glow=vec3(0.);
   vec3 extinction=vec3(84.,74.,61.);
   float jiggle=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   float walk=start+ds*(.41+.18*jiggle);
   for(int i=0;i<20;i++){
     if(i>=raySteps||throughput.b<.009)break;
     vec3 W=n-walk*view;
     vec3 P=q-walk*direction;
     walk+=ds;
     float rho=cloudMass(W,true);
     if(rho<.006)continue;
     vec3 access=exp(-rho*ds*extinction);
     float fade=1.-smoothstep(.63*cap,cap,length(P));
     vec3 scattered=vec3(0.);
     for(int j=0;j<4;j++){
       if(cells[j].w<=0.)continue;
       int k=5*j;
       vec3 ray=channel(W,paths[k],paths[k+1]);
       vec3 mid=channel(W,paths[k+1],paths[k+2]);
       vec3 tip=channel(W,paths[k+2],paths[k+3]);
       vec3 fork=channel(W,paths[k+1],paths[k+4]);
       if(dot(mid,mid)<dot(ray,ray))ray=mid;
       if(dot(tip,tip)<dot(ray,ray))ray=tip;
       float taper=1.;
       if(dot(fork,fork)<dot(ray,ray)){
         taper=mix(1.,.51,smoothstep(0.,.0015,dot(ray,ray)-dot(fork,fork)));
         ray=fork;
       }
       vec3 src=tangent*ray;
       float distanceToFlash=length(src);
       // Intervening banks cast shadows through the cloud, including the
       // near-side ceiling between the observer and individual source.
       vec3 incident=ray;
       float shadow=cloudMass(W+incident*.17,false)+cloudMass(W+incident*.48,false);
       if(raySteps>12)shadow+=cloudMass(W+incident*.78,false);
       shadow*=distanceToFlash*(raySteps>12?.333333:.5);
       vec3 transmission=exp(-extinction*shadow*.56);
       vec3 to=src*vec3(.81,1.31,1.);
       float spread=length(cells[j].xyz)*.325+.006;
       float falloff=1./(1.+dot(to,to)/(spread*spread));
       float excitation=cells[j].w*falloff*taper;
       float plasma=excitation*falloff*exp(-abs(to.z)*49.);
       float costheta=-dot(src,direction)/max(.0001,distanceToFlash);
       float phase=.6+.17/pow(max(.18,1.25-costheta),1.5);
       // Wide, softer multiple-scattering approximation, with the bright
       // inner single-scattering layer transmitted through real optical depth.
       vec3 single=transmission*phase*excitation*8.3;
       vec3 broad=src*vec3(.91,1.85,1.);
       vec3 diffuse=exp(-shadow*12.)*vec3(.49,.56,.94)*cells[j].w/(1.+dot(broad,broad)*100.);
       // Near-side ice scatters a dim return from higher clouds.
       diffuse+=vec3(.055,.1,.17)*exp(-dot(broad,broad)*48.)*cells[j].w;
       vec3 corona=plasma*vec3(3.8,4.3,5.6)*exp(-shadow*57.)*(1.3-rho);
       scattered+=(single*vec3(.30,.82,1.15)+diffuse*vec3(.44,.34,1.17)+corona*vec3(2.43,1.07,.54));
     }
     glow+=throughput*(1.-access)*scattered*fade;
     throughput*=access;
   }
   vec3 flash=glow*vec3(.72,.79,1.);
   vec3 emitted=(1.-exp(-flash*1.8))*vec3(1.,.965,1.)*(1.-.72*solar);
   // Distance rolloff, applied only to bright storm emission, after scattering.
   float peak=max(emitted.r,max(emitted.g,emitted.b));
   return emitted*(1.-.195*smoothstep(.29,1.,peak));
 }
#endif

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
#ifdef VOLUME
   color+=twilight(N,day);
#endif

   // Suppress unlit vapour independently of the crescent and discharges.
   vec3 night=vec3(.0006,.0004,.002)+color*vec3(.43,.23,.46);
   color=mix(night,color,smoothstep(-.27,.012,sun));
#ifdef VOLUME
   color+=stormRadiance(N,normalize(viewRay),axis,day);
#endif
   gl_FragColor=vec4(color,1.);
 }`}))
// Thin optical shell. The tangent altitude controls the column of gas
// along each sightline, with a much shorter path over the visible disk.
const atmosphere=new T.Mesh(globe,new T.ShaderMaterial({
 uniforms:lightning,defines:cloudField?{VOLUME:1}:{},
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
 uniform vec4 sprite;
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
   // Resolve an ionization plume radially above a single cell in 3D.
   // Distance from the camera ray to the plume axis gives its transverse
   // coordinate; nearest radius along that axis gives its altitude.
   vec3 resonance=vec3(0.);
   if(sprite.w>0.){
     vec3 N=sprite.xyz;
     vec3 side=cross(N,sight);
     float denom=max(.000001,dot(side,side));
     float lateral=dot(side,center)*inversesqrt(denom)/2.36;
     float rise=dot(tangent,N)/(2.36*denom);
     float h=(rise-1.)/.034;
     if(abs(lateral)<.055 && h>0. && h<1. && dot(N,sight)<0.){
       float band=lateral+.0024*sin(h*9.)+.0008*sin(h*24.);
       float spread=.006+.025*h*h;
       float plume=exp(-band*band/(spread*spread));
       float filaments=.52+.48*pow(.5+.5*sin(15.*band/spread+2.6*sin(h*5.)),2.);
       float tip=smoothstep(.03,.45,h)*(1.-smoothstep(.53,1.,h));
       resonance=mix(vec3(.52,.5,1.),vec3(.98,.27,.43),smoothstep(.1,.7,h))*
                 plume*filaments*tip*sprite.w*.64;
       float peak=max(resonance.r,max(resonance.g,resonance.b));
       resonance*=1.-.195*smoothstep(.18,.62,peak);
     }
   }

   gl_FragColor=vec4(scatter*phase*(.065+.96*light)+resonance,0.);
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
 skin.uniforms.chrono.value=time;
 shimmer(time)
 lightningAt(time)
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
