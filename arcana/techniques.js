// Each marked function is also supplied verbatim to the offline artist as an editable part.
window.ArcanaTechniques=(()=>{
// @technique tide
function arcTide(x,y,t,period=12){
 const a=2*Math.PI*t/period, r=Math.hypot(x,y), envelope=1/(1+3*r)
 const standing=Math.cos(68*r)*envelope
 const ripple=.065*Math.sin(135*x+39*y+3*a)+.03*Math.cos(94*y-21*x-2*a)
 return standing*(1+.08*Math.cos(a))+ripple
}
// @technique filament
function arcFilament(x,y,X,Y,t,seed=1,roughness=.11){
 const points=[[x,y]]
 const split=(a,b,c,d,n,k)=>{
  if(!n){points.push([c,d]);return}
  const v=roughness*(Math.sin(k*36.251+seed*21.46)+.28*Math.sin(t*8+k))
  const u=(a+c)*.5+(b-d)*v,w=(b+d)*.5+(c-a)*v
  split(a,b,u,w,n-1,k*2)
  split(u,w,c,d,n-1,k*2+1)
 }
 split(x,y,X,Y,7,1)
 return points
}
// @technique dust
function arcDust(u,v,t,period=8){
 const a=2*Math.PI*t/period
 const pulse=(1-Math.cos(a))*.5
 const r=Math.hypot(u,v), theta=Math.atan2(v,u)+3.1*pulse/(1+2*r)
 const k=r*(1+.9*pulse*Math.exp(-6*r))
 return [k*Math.cos(theta),k*Math.sin(theta)]
}
// @technique lensing
function arcLensing(x,y,t,period=8){
 const r2=x*x+y*y, a=2*Math.PI*t/period
 const k=1+.041*(1+.08*Math.sin(a))/(r2+.006)
 return [x/k,y/k,Math.max(0,1-Math.exp(-35*r2))]
}

// @technique pigment
function arcPigment(image,longSide=640,floor=13,seed=326027){
 // Read once. Every bright stroke survives. In the darks compensate for thinning.
 const k=Math.min(1,longSide/Math.max(image.width,image.height))
 const w=Math.max(1,Math.round(image.width*k)),h=Math.max(1,Math.round(image.height*k))
 const surface=new OffscreenCanvas(w,h),c=surface.getContext('2d')
 c.drawImage(image,0,0,w,h)
 const rgba=c.getImageData(0,0,w,h).data,out=new Float32Array(w*h*7)
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let n=0
 for(let i=0;i<w*h;i++){
  const j=i*4,b=Math.max(rgba[j],rgba[j+1],rgba[j+2])
  if(b<floor||!rgba[j+3])continue
  const p=.24+.76*Math.min(1,Math.max(0,(b-20)/109))
  if(next()>p)continue
  out[n++]=(i%w+.5)/w;out[n++]=(Math.floor(i/w)+.5)/h
  for(let d=0;d<3;d++)out[n++]=rgba[j+d]/255
  out[n++]=rgba[j+3]/(255*p);out[n++]=next()
 }
 return {w,h,count:n/7,points:out.subarray(0,n)}
}
// @technique lift
function arcLift(rgba,w,h,mask,passes=12){
 // mask in [0,1]. Propagate exterior colours inward until the marked thread is gone.
 const clean=new Uint8ClampedArray(rgba),known=new Uint8Array(w*h)
 for(let i=0;i<w*h;i++)known[i]=mask[i]<=0
 for(let step=0;step<passes;step++){
  let n=0
  for(let i=0;i<w*h;i++){
   if(known[i])continue
   const x=i%w,y=Math.floor(i/w),neighbors=[]
   if(x&&known[i-1]===1)neighbors.push(i-1)
   if(x<w-1&&known[i+1]===1)neighbors.push(i+1)
   if(y&&known[i-w]===1)neighbors.push(i-w)
   if(y<h-1&&known[i+w]===1)neighbors.push(i+w)
   if(!neighbors.length)continue
   for(let j=0;j<4;j++)clean[4*i+j]=neighbors.reduce((s,q)=>s+clean[4*q+j],0)/neighbors.length
   known[i]=2;n++
  }
  if(!n)break
  for(let i=0;i<w*h;i++)if(known[i]===2)known[i]=1
 }
 let missing=0
 for(let i=0;i<w*h;i++)if(mask[i]>0){
  if(!known[i]){missing++;clean.fill(0,i*4,i*4+4);continue}
  for(let j=i*4;j<i*4+4;j++)clean[j]=rgba[j]+mask[i]*(clean[j]-rgba[j])
 }
 return {clean,missing}
}
// @technique tangent
function arcTangent(luma,w,h,x,y){
 const at=(i,j)=>luma[Math.max(0,Math.min(h-1,j))*w+Math.max(0,Math.min(w-1,i))]
 const dx=at(x+1,y)-at(x-1,y),dy=at(x,y+1)-at(x,y-1)
 const length=Math.hypot(dx,dy)
 return length?[-dy/length,dx/length,length]:[0,0,0]
}
// @technique release
function arcRelease(u,v,seed,phase,hold=0){
 // Sign distinguishes departure from arrival. |value|=1 is beyond the picture.
 const leave=.04+.19*(1-u)+.045*Math.sin(8*u+10*v)+.08*seed+.14*hold
 const land=.72+.14*v+.08*seed
 const t=phase-Math.floor(phase),cut=leave+.56*(land-leave)
 const f=Math.min(1,Math.max(0,t<cut?(t-leave)/(cut-leave):(land-t)/(land-cut)))
 return (t<cut?1:-1)*f*f*(3-2*f)
}
// @technique gyre
function arcGyre(x,y,cx,cy,radius,turn){
 const u=x-cx,v=y-cy,a=turn/(1+(u*u+v*v)/Math.max(1e-9,radius*radius))
 return [cx+u*Math.cos(a)-v*Math.sin(a),cy+u*Math.sin(a)+v*Math.cos(a)]
}
// @technique flight
function arcFlight(a,b,c,d,t){
 // Cubic Bézier at approximately constant speed. Build a lookup table once per path.
 const pt=u=>a.map((x,i)=>x*(1-u)**3+3*b[i]*u*(1-u)**2+3*c[i]*u*u*(1-u)+d[i]*u**3)
 const len=[0],N=64
 let last=a
 for(let i=1;i<=N;i++){
  const p=pt(i/N)
  len.push(len[i-1]+Math.hypot(...p.map((v,j)=>v-last[j])));last=p
 }
 const sample=u=>{
  const s=Math.max(0,Math.min(1,u))*len[N]
  let i=1
  while(i<N&&len[i]<s)i++
  return pt((i-1+(s-len[i-1])/(len[i]-len[i-1]||1))/N)
 }
 return t===undefined?sample:sample(t)
}
// @technique pulse
function arcPulse(distance,phase,speed=1,width=.06,tail=.2){
 const lag=phase-speed**-1*distance
 const d=lag-Math.floor(lag+.5)
 return Math.exp(-((d/(d>0?tail:width))**2))
}
// @technique jet
function arcJet(x,y,phase,seed=0){
 const r=Math.hypot(x,y),q=phase-Math.floor(phase)-.39*r
 const angle=.22*Math.sin(6.283*(phase-.34*r))
 const axis=Math.abs(y*Math.cos(angle)-x*Math.sin(angle))
 const power=Math.exp(-((axis/(.025+.27*r))**2))
 const push=q>0&&q<.65?Math.sin(Math.PI*q/.65)**2*power:0
 return [x+Math.sign(x)*push*(.2+.31*seed),y+push*(.05*Math.sin(seed*94)+Math.sign(y)*.16),power* Math.exp(-((q/.085)**2))]
}
// @technique parallax
function arcParallax(x,y,z,travel,focal=1){
 const depth=Math.max(.08,z-travel)
 return [x*focal/depth,y*focal/depth,focal/depth]
}
// @technique orbit
function arcOrbit(turn,e=.45,tilt=.35,angle=0){
 const M=2*Math.PI*turn
 let E=M
 e=Math.max(0,Math.min(.94,e))
 for(let i=0;i<7;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E))
 const x=Math.cos(E)-e,y=Math.sqrt(1-e*e)*Math.sin(E)
 return [x*Math.cos(angle)-y*Math.sin(angle),tilt*(x*Math.sin(angle)+y*Math.cos(angle)),y*Math.sqrt(Math.max(0,1-tilt*tilt))]
}
// @technique reflection
function arcReflection(x,y,height,step=.001,strength=.012){
 const u=(height(x+step,y)-height(x-step,y))/(2*step)
 const v=(height(x,y+step)-height(x,y-step))/(2*step)
 return [x+strength*u,-y+strength*v,1/Math.sqrt(1+u*u+v*v)]
}
// @technique neck
function arcNeck(y,phase,rate=.085){
 // Width profile of a persistent bulb with a travelling neck and a falling bead.
 const f=phase-Math.floor(phase)
 const body=.19*Math.sqrt(Math.max(0,1-((y-.22)/.21)**2))
 const thread=.078*Math.exp(-(((y-.37)/.16)**2))*Math.max(0,1-1.25*Math.exp(-(((f-.64)/.17)**2)-(((y-.47)/.07)**2)))
 const z=.4+.14*f+3.1*Math.max(0,f-.52)**2
 const bead=rate*Math.sqrt(Math.max(0,1-((y-z)/(.06+rate))**2))
 return Math.hypot(body,thread,bead)
}
// @technique wakelet
function arcWakelet(x,y,launch,phase,speed=.6){
 const r=Math.hypot(x,y),age=phase-launch
 if(age<0)return 0
 const d=r-age*speed
 return Math.cos(112*d)*Math.exp(-((d/.075)**2)-2.8*age)/Math.sqrt(1+34*r)
}
// @technique drape
function arcDrape(u,v,phase,pin=0){
 const f=Math.min(1,Math.max(0,(v-pin)/(1-pin||1)))
 const a=u*23+v*3-6.283185*phase,b=42*u-4*v+12.56637*phase
 return [u+f*(.037*Math.sin(a)+.01*Math.sin(b)),v+.024*f*Math.cos(a),f*(Math.cos(a)+.39*Math.cos(b))]
}
// @technique twinkle
function arcTwinkle(seed,phase){
 const angle=2*Math.PI*(phase*(1+Math.floor(seed*4))+seed*123.41)
 const flash=Math.exp((Math.cos(angle)-1)*(6+seed*19))
 return .34+.19*Math.sin(angle)+(.12+.72*seed**6)*flash
}
// @technique aurora
function arcAurora(u,v,phase){
 const a=6.283185*phase
 const x=u+.025*v*Math.sin(9*u+a)
 const foot=.54+.12*Math.sin(7*x+a)+.044*Math.cos(19*x-2*a)
 const rays=.55+.17*Math.sin(514*x+2*a)+.15*Math.sin(337*x+a)+.13*Math.cos(793*x-3*a)
 return rays*Math.exp(-(((v-foot)/(v>foot?.027:.17+.05*Math.sin(x*17+a)))**2))
}
// @technique spill
function arcSpill(x,y,a,b,width,receiver=1){
 const u=b[0]-a[0],v=b[1]-a[1]
 const t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/(u*u+v*v||1)))
 return receiver*Math.exp(-Math.hypot(x-a[0]-t*u,y-a[1]-t*v)/width)
}
// @technique afterglow
function arcAfterglow(age,seed,lifetime=.42){
 if(age<0||age>lifetime)return 0
 const t=age/lifetime
 const flicker=.26+.74*Math.sin(39*t+56*seed+2.1*Math.sin(20*t))**4
 return Math.min(1,Math.exp(-t*5)*2)*flicker*(1-t)
}
// @technique ember
function arcEmber(x,y,phase){
 const a=Math.PI*2*phase
 const u=x+.13*y*Math.sin(8*y-2*a)+.034*y*Math.cos(20*y-a)
 const body=Math.max(0,1-y)**1.35
 return Math.exp(-((u/(.012+.19*body))**2))*body*(.8+.19*Math.sin(19*y-a+11*x))
}
// @technique relief
function arcRelief(x,seed){
 const noise=i=>{const v=Math.sin(i*127.1+seed*311.7)*43758.5453;return v-Math.floor(v)}
 let height=0
 for(let i=0;i<9;i++){
  const u=x*3*2**i,a=Math.floor(u),s=u-a
  height+=(1-Math.abs(2*(noise(a)+(noise(a+1)-noise(a))*s*s*(3-2*s))-1))*.54**i
 }
 return height
}
// @technique cells
function arcCells(x,y,phase){
 const a=Math.PI*2*phase
 let first=10,second=10,cx=0,cy=0
 for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++)for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++){
  const u=x-i-.5-.37*Math.sin(i*19.2+j*3.23+a),v=y-j-.5-.37*Math.cos(j*32.5-i*23-2*a)
  const r=u*u+v*v
  if(r<first){second=first;first=r;cx=u;cy=v}else if(r<second)second=r
 }
 return [cx,cy,Math.sqrt(second)-Math.sqrt(first)]
}
// @technique lattice
function arcLattice(u,v,phase,depth=1){
 const a=2*Math.PI*(phase-.36*v),d=Math.cos(a-.36*u)
 return [u+depth*.04*d,v+depth*.012*Math.sin(7*u+a),Math.exp(-12*(1-d))]
}
// @technique warp
function arcWarp(x,y,wells){
 let u=x,v=y,z=0
 for(const [cx,cy,r,power] of wells){
  const d=x-cx,e=y-cy,f=power/(1+(d*d+e*e)/(r*r))
  u-=d*f;v-=e*f;z+=r*f
 }
 return [u,v,z]
}
// @technique facet
function arcFacet(x,y,phase,step=.04){
 const a=x/step,b=y/step,i=Math.floor(a),j=Math.floor(b)
 const q=a-i+b-j<1?1/3:2/3
 const u=(i+q)*step,v=(j+q)*step
 const k=Math.sin(31*u+14*v+phase*6.283185)
 return [u,v,k]
}
// @technique meridian
function arcMeridian(turn,phase,teeth=24){
 const d=turn*teeth,offset=d-Math.round(d)
 const gate=Math.exp(-20*(1-Math.cos(6.283185*(turn-phase))))
 return [Math.exp(-((offset/.13)**2)),gate]
}
// @technique resonance
function arcResonance(u,v,phase,n=4,m=7){
 const a=Math.PI*2*phase
 return Math.sin(n*Math.PI*u)*Math.sin(m*Math.PI*v)*Math.cos(a)+Math.sin(m*Math.PI*u)*Math.sin(n*Math.PI*v)*Math.sin(a)
}
// @technique ingress
function arcIngress(u,phase,threshold=.45){
 const a=2*Math.PI*phase
 const front=threshold+.31*Math.cos(a)+.065*Math.sin(19*u+2*a)+.02*Math.cos(61*u-a)
 return [front,.51+.49*Math.sin(43*u+3*a)]
}
// @technique register
function arcRegister(x,y,from,to){
 // Two ordered anchors per plane. Preserve aspect and apply rotation before translation.
 const [a,b,c,d]=from,[u,v,r,s]=to
 const dx=c-a,dy=d-b,k=dx*dx+dy*dy
 if(k<1e-12)throw Error('Separate the anchors')
 const co=((r-u)*dx+(s-v)*dy)/k,si=((s-v)*dx-(r-u)*dy)/k
 return [u+co*(x-a)-si*(y-b),v+si*(x-a)+co*(y-b)]
}
// @technique braid
function arcBraid(u,phase,strand=0){
 const a=Math.PI*2*(u*2-phase)+strand*Math.PI
 const width=.025+.135*Math.sin(Math.PI*u)**2
 return [u,width*Math.cos(a),Math.sin(a)]
}
// @technique samplegrid
function arcSamplegrid(field,w,h,x,y){
 const u=Math.min(w-1,Math.max(0,x)),v=Math.min(h-1,Math.max(0,y))
 const i=Math.floor(u),j=Math.floor(v),r=Math.min(i+1,w-1),b=Math.min(j+1,h-1)
 const s=u-i,t=v-j
 return (field[j*w+i]*(1-s)+field[j*w+r]*s)*(1-t)+(field[b*w+i]*(1-s)+field[b*w+r]*s)*t
}
// @technique octaves
function arcOctaves(x,y,seed=326027){
 const n=(x,y)=>{let k=Math.imul(x,349241)^Math.imul(y,294379)^seed;k=Math.imul(k^(k>>>16),2246822519);return ((k^(k>>>13))>>>0)/4294967296}
 const one=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y),s=x-i,t=y-j
  return (n(i,j)*(1-s)+n(i+1,j)*s)*(1-t)+(n(i,j+1)*(1-s)+n(i+1,j+1)*s)*t
 }
 return .47*one(x/134,y/134)+.33*one(x/49,y/49)+.145*one(x/17,y/17)+.055*one(x/7,y/7)
}
// @technique phase
function arcPhase(turns,rate=1,offset=0){
 const p=turns*rate+offset
 return (p-Math.floor(p))*Math.PI*2
}
// @technique ridge
function arcRidge(left,peak,right){
 const k=2*peak-left-right
 return k>0&&peak>=left&&peak>right?[(right-left)*.5/k,k]:[0,0]
}
// @technique project
function arcProject(angle,r,skew,turn){
 const x=r*Math.cos(angle),y=r*skew*Math.sin(angle),c=Math.cos(turn),s=Math.sin(turn)
 return [x*c-y*s,x*s+y*c]
}
// @technique footprint
function arcFootprint(pixelScale,magnification=1){
 const px=pixelScale*magnification,d=Math.max(1.43,1.90*px)
 return [d,3.17*(px/d)**2]
}
// @technique junction
function arcJunction(points,x,y,maxDistance=Infinity){
 let best=maxDistance**2,match=null
 for(const p of points){
  const d=(p[0]-x)**2+(p[1]-y)**2
  if(d<=best){best=d;match=p}
 }
 return match
}
// @technique tower
function arcTower(u,v,phase,light=1){
 const x=u-.5371,y=v-.31445,r=Math.max(.0001,Math.hypot(x,y)),t=phase*4*Math.PI
 const angle=Math.atan2(y,x),lane=Math.floor(angle*65),row=Math.log(r)*1.31
 const smooth=q=>(q=Math.min(1,Math.max(0,q)),q*q*(3-2*q))
 const depth=smooth((r-.019)/.191)*(1-smooth((v-.74)/.125)),wall=Math.sin(3*angle+.49)
 const e=Math.sin(t+row*2+wall),pulse=Math.sin(2*t+lane*27.32)
 const radial=(.035*e+.008*pulse*light)*depth,spin=(.008*Math.sin(t*.5)+.005*Math.sin(t+angle*3))*depth
 const train=(q,k)=>Math.exp(-(((q-Math.floor(q+.5))*k)**2))
 const s=train(row+t*.477465+.56*wall,11)+.46*train(2*row+t*.795775+Math.sin(3.17*lane),22)
 return [u+x*radial+y*spin,v+1.25*(y*radial-x*spin),s]
}
// @technique exchange
function arcExchange(home,depart,arrive,phase,delay=0){
 const u=Math.max(0,Math.min(1,(phase-delay)/Math.max(.001,1-2*delay))),out=u<.56
 const f=out?u/.56:(1-u)/.44,t=f*f*(3-2*f),end=out?depart:arrive
 return [home[0]+t*(end[0]-home[0]),home[1]+t*(end[1]-home[1]),out?1:-1,t]
}
// @technique dial
function arcDial(x,y,r,phase,count=24){
 return Array.from({length:count},(_,i)=>{
  const a=2*Math.PI*(i/count+phase),sense=3*(phase*2*Math.PI-Math.PI)+2*a+Math.PI
  return [x+r*Math.cos(a),y+r*Math.sin(a),sense,Math.pow(.5+.5*Math.cos(3*a-phase*2*Math.PI),6)]
 })
}
// @technique thin
function arcThin(mask,w,h,passes=32){
 const m=Uint8Array.from(mask,v=>v?1:0),q=new Int32Array(w*h)
 // As in XI, clear both borders so eight-connected neighbours cannot wrap.
 for(let i=0;i<w*h;i++)if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)m[i]=0
 let changes=0
 for(let step=0;step<passes;step++){
  let count=0
  for(let i=w;i<m.length-w;i++)if(m[i]){
   const a=m[i-w],b=m[i-w+1],d=m[i+1],e=m[i+w+1],f=m[i+w],j=m[i+w-1],k=m[i-1],r=m[i-w-1]
   const z=a+b+d+e+f+j+k+r
   if(z<2||z>6||(step%2?(a*d*k+a*f*k):(a*d*f+d*f*k)))continue
   if((1-a)*b+(1-b)*d+(1-d)*e+(1-e)*f+(1-f)*j+(1-j)*k+(1-k)*r+(1-r)*a===1)q[count++]=i
  }
  for(let j=0;j<count;j++)m[q[j]]=0
  changes+=count
  if(step%2){if(!changes)break;changes=0}
 }
 return m
}
// @technique reach
function arcReach(mask,w,h,seeds){
 const dist=new Int32Array(w*h).fill(-1),q=new Int32Array(w*h)
 let first=0,last=0
 for(const i of seeds)if(mask[i]&&dist[i]<0){q[last++]=i;dist[i]=0}
 while(first<last){
  const i=q[first++],x=i%w
  for(const j of [i-w-1,i-w,i-w+1,i-1,i+1,i+w-1,i+w,i+w+1]){
   if(!mask[j]||dist[j]>=0||Math.abs(j%w-x)>1)continue
   q[last++]=j;dist[j]=dist[i]+1
  }
 }
 return dist
}
// @technique runoff
function arcRunoff(bed,depth,w,h,rate=.13,erosion=.004){
 const water=Float32Array.from(depth),ground=Float32Array.from(bed)
 for(let i=0;i<w*h;i++){
  if(!depth[i])continue
  let budget=depth[i]
  for(const j of [i-w,i+w,i-1,i+1]){
   if(j<0||j>=w*h||Math.abs(j%w-i%w)>1)continue
   const gap=bed[i]+depth[i]-bed[j]-depth[j],flux=Math.min(budget,Math.max(0,gap*rate))
   water[i]-=flux;water[j]+=flux;budget-=flux
   const soil=flux*erosion
   ground[i]-=soil;ground[j]+=soil
  }
 }
 return [ground,water]
}
// @technique sprout
function arcSprout(x,y,length,heading,depth=7,seed=25){
 const branches=[]
 function grow(x,y,d,a,k){
  const X=x+d*Math.cos(a),Y=y+d*Math.sin(a)
  branches.push([x,y,X,Y,k])
  if(k>=Math.min(depth,11))return
  for(const side of [-1,1]){
   const q=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
   grow(X,Y,d*(.61+.24*q),a+side*(.17+.54*q),k+1)
  }
 }
 grow(x,y,length,heading,0)
 return branches
}
// @technique skin
function arcSkin(point,bones,weights){
 // Real quaternion xyzw followed by its four dual components for each bone.
 const b=new Float64Array(8)
 for(let i=0;i<bones.length;i++){
  let dot=0
  for(let j=0;j<4;j++)dot+=bones[i][j]*bones[0][j]
  for(let j=0;j<8;j++)b[j]+=weights[i]*bones[i][j]*(dot<0?-1:1)
 }
 const length=Math.hypot(b[0],b[1],b[2],b[3])
 if(!length)return [...point]
 const [x,y,z,w,u,v,s,t]=b.map(k=>k/length),[X,Y,Z]=point
 const a=y*Z-z*Y+w*X,b1=z*X-x*Z+w*Y,c=x*Y-y*X+w*Z
 return [X+2*(y*c-z*b1+w*u-t*x+y*s-z*v),Y+2*(z*a-x*c+w*v-t*y+z*u-x*s),Z+2*(x*b1-y*a+w*s-t*z+x*v-y*u)]
}
// @technique moonshade
function arcMoonshade(field,w,h,x,y,dx,dy,slope,steps=26){
 const base=field[x+y*w]
 let shadow=0
 for(let i=1;i<=steps;i++){
  const u=Math.round(x+i*dx),v=Math.round(y+i*dy)
  if(u<0||v<0||u>=w||v>=h)break
  shadow=Math.max(shadow,(field[u+w*v]-base)/i-slope)
 }
 return Math.exp(-shadow*8)
}
// @technique storm
function arcStorm(layers,light,depth=.32){
 let transmission=1,radiance=0
 for(let i=0;i<layers.length;i++){
  const through=Math.exp(-Math.max(0,layers[i])*depth)
  radiance+=transmission*(1-through)*light[i]
  transmission*=through
 }
 return [radiance,transmission]
}
// @technique photon
function arcPhoton(W=2048,H=768){
 const A=new Float32Array(W*H),critical=Math.sqrt(27),step=3*Math.PI/(H-2)
 const F=u=>u*(3*u-1)
 for(let i=0;i<W;i++){
  const x=i/W, b=x<.44?critical*(1-((.44-x)/.44)**2):critical+74*((x-.44)/.56)**2
  let u=0,v=1/Math.max(b,.01)
  // Integrate escaped sky directions farther than the three visible disk crossings.
  for(let j=1;j<2*(H-2);j++){
    const u2=u+v*step/2,v2=v+step*F(u)/2
    const u3=u+v2*step/2,v3=v+step*F(u2)/2
    const u4=u+v3*step,v4=v+step*F(u3)
    const du=step*(v+2*v2+2*v3+v4)/6
    v+=step*(F(u)+2*F(u2)+2*F(u3)+F(u4))/6;u+=du
    if(u<=0){A[W*(H-1)+i]=(j-u/du)*step;break}
    if(u>=.5){for(let k=j;k<H-1;k++)A[W*k+i]=.5;break}
    if(j<H-1)A[W*j+i]=u
  }
 }
 return A
}
// @technique capillary
function arcCapillary(seconds=8){
 const n=64, dz=.8,dt=1/720,g=142,sigma=3800,nu=7,rc=2.9
 const alloc=()=>new Float64Array(n)
 const a=alloc(),u=alloc(),v=alloc(),p=alloc(),f=alloc(),out=[]
 for(let i=0;i<n;i++)a[i]=Math.max(0,rc*rc-((i-.5)*dz)**2)
 const breaks=[];let last=-1000;
 for(let k=0;k<seconds*720;k++){
  if(k%6===0)out.push(Float32Array.from(a))
  const t=k*dt
  a[0]=rc*rc
  for(let i=1;i<n-1;i++){
   if(a[i]<.01){p[i]=0;continue}
   const l=a[i-1],r=a[i+1],b=a[i]
   const d=(r-l)/2/dz,dd=(l+r-2*b)/(dz*dz)
   const h=b+d*d*.25
   p[i]=sigma*Math.min(2,Math.max(-2,(b+.5*d*d-.5*b*dd)/(h*Math.sqrt(h))))
  }
  v[1]=6
  for(let i=2;i<n-1;i++){
   const l=a[i-1],r=a[i]
   if(Math.min(l,r)<.01){
    v[i]=l>.01?u[i-1]+dt*g:r>.01?u[i+1]+dt*g:0
    continue
   }
   const adv=u[i]*(u[i]>0?u[i]-u[i-1]:u[i+1]-u[i])/dz
   const visc=6*nu*(r*(u[i+1]-u[i])-l*(u[i]-u[i-1]))/((r+l)*dz*dz)
   v[i]=Math.max(-220,Math.min(220,u[i]+dt*(g-adv+visc-(p[i]-p[i-1])/dz)))
  }
  u.set(v)
  if(k-last>360){
   for(let j=2;j<50;j++)if(a[j]<.12){
    let mass=0,position=0,velocity=0
    for(let m=j+1;m<n;m++){mass+=a[m];position+=a[m]*m*dz;velocity+=a[m]*u[m]}
    if(mass>45){
     const R=Math.cbrt(.75*mass*dz)
     breaks.push({k,z:position/mass,speed:velocity/mass,R})
     last=k;a.fill(0,j);u.fill(0,j)
    }
    break
   }
  }
  for(let i=1;i<n-1;i++)f[i]=u[i]*(u[i]>0?a[i-1]:a[i])
  for(let i=1;i<n-2;i++)a[i]=Math.max(0,a[i]+dt/dz*(f[i]-f[i+1]))
 }
 return {breaks,out,g,sigma,nu,dz,rc}
}
// @technique arches
function arcArches(u,phase,height,lean,seed=0){
 const angle=u*Math.PI,z=phase*2*Math.PI+seed
 const drift=.019*Math.sin(angle*3+z)+.013*Math.sin(angle*7-z)*Math.sin(angle)
 const y=(height+.077*Math.sin(z+1))*Math.sin(angle)
 const x=-Math.cos(angle)*(1-drift)+y*(lean+.17*Math.sin(z))
 const charge=.16+.84*(.5+.5*Math.cos(4*angle-2*z))**2
 return [x,y,charge]
}
// @technique corona
function arcCorona(depth,ray,haze,jet){
 const plume=Math.exp(-Math.max(0,depth)*(34+32*ray-16*haze))
 const limb=Math.exp(-Math.max(0,depth)*123)*jet*jet
 return plume*(.197+.48*ray+.21*jet*jet)+1.7*limb
}
// @technique penumbra
function arcPenumbra(x,y,turn,bend=0){
 const r=Math.hypot(x,y),bearing=Math.atan2(y,x)
 const lane=bearing*(128/(2*Math.PI))+bend
 return [lane/32,(r*2.76-turn)/32]
}
// @technique veil
function arcVeil(x,y,age){
 const ease=u=>(u=Math.max(0,Math.min(1,u)),u*u*(3-2*u))
 const radius=22+80*ease(age/1.36)
 const fade=1-ease((age-1.77)/3.08)
 const r=Math.hypot(x,y/.81)/radius
 return ease(age/.55)*fade*Math.max(0,Math.min(1,(1-r)/.32))
}
// @technique bead
function arcBead(radius,age,center,sigma=3800,nu=7){
 const decay=5*nu/(radius*radius)
 const omega=Math.sqrt(Math.max(0,8*sigma/(radius**3)-decay**2))
 const elongation=1+.16*Math.cos(omega*age)*Math.exp(-decay*age)
 const strain=1+1.25*Math.max(0,Math.min(1,(center-34)/81))**2
 const axis=radius*elongation*strain
 const transverse=radius/Math.sqrt(elongation*strain)
 return [axis,transverse]
}
// @technique pressure
function arcPressure(radii,step,t){
 const out=new Float64Array(radii.length),weights=new Float64Array(out.length)
 let arc=0,excess=0,total=0
 for(let j=0;j<out.length;j++){
  const r=radii[j]
  arc+=Math.hypot(step,r-(radii[j-1]||0))
  const phase=6*t-.058*arc
  const drive=.18+.82*Math.exp(2.65*(Math.cos(phase-.24)-1))
  const carrier=13*phase+.035*arc+.38*Math.sin(phase*2)
  const wave=drive*(.79*Math.sin(carrier)+.21*Math.sin(1.17*arc-114*t+.6))
  const w=weights[j]=r*Math.sin(Math.PI*j/(out.length-1))**2
  const delta=1.55*w*wave
  total+=w;excess+=delta;out[j]=r*r+delta
 }
 let sum=0,target=0
 for(let i=0;i<out.length;i++){
  out[i]=Math.max(0,out[i]-weights[i]*excess/(total||1))
  sum+=out[i];target+=radii[i]**2
 }
 return out.map(a=>Math.sqrt(a*target/(sum||1)))
}
// @technique hold
function arcHold(x,y,landmarks){
 let hold=0
 for(const [u,v,w,h,strength] of landmarks){
  const d=((x-u)/w)**2+((y-v)/h)**2
  hold=Math.max(hold,strength*Math.exp(-d))
 }
 return hold
}
// @technique carry
function arcCarry(x,y,amount,phase,sign=1){
 const {sin,cos}=Math,a=amount
 let u=x+a*(161*sin(.0084*y+phase)+48*cos(.031*y+.005*x))
 let v=y+a*(137*sin(.0061*u-phase)+49*sin(.024*u+phase))
 function spin(cx,cy,r,turn){
  const dx=u-cx,dy=v-cy
  const angle=turn/(1+(dx*dx+dy*dy)/(r*r))
  u=cx+dx*cos(angle)-dy*sin(angle)
  v=cy+dx*sin(angle)+dy*cos(angle)
 }
 spin(633+165*a,484,242,7.1*a*sign)
 spin(463,913-74*a,224,-8.4*a*sign)
 spin(144,383,125,5.6*a*sign)
 return [u+118*cos(.014*v+phase)*a*a,v+93*sin(.016*u+.002*v)*a*a]
}
// @technique reserve
function arcReserve(y,seed,side,phase){
 const k=seed+phase-Math.floor(seed+phase),t=phase*2*Math.PI
 const wind=.0048*y+side*.44,arch=Math.sin(6.93*k+t+wind)
 const x=436+side*(249+.096*y+1540*k+117*Math.sin(.006*y+t))
 const v=y+214*arch+132*Math.sin(14*k+wind*4+2*t)
 const gain=Math.max(0,Math.min(1,k/.113,(.98-k)/.5))
 return [x,v,gain]
}
// @technique bell
function arcBell(x,width=1){
 return Math.exp(-((x/width)**2))
}
// @technique retention
function arcRetention(brightness){
 return .24+.76*Math.min(1,Math.max(0,(brightness-20)/109))
}
// @technique reweight
function arcReweight(intensity,chance){
 return chance>0?intensity/chance:0
}
// @technique fade
function arcFade(x){
 return x<=0?0:x>=1?1:x*x*(3-2*x)
}
// @technique edge
function arcEdge(x,y,w,h){
 return Math.min(x,y,w-x,h-y)
}
// @technique seed
function arcSeed(state){
 return (Math.imul(1664525,state)+1013904223)>>>0
}
// @technique distance
function arcDistance(points){
 return points.reduce((s,p,i)=>i?s+Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0,0)
}
// @technique taper
function arcTaper(u){
 return Math.sin(Math.PI*u)**2
}
// @technique volume
function arcVolume(radius,stretch){
 return radius/Math.sqrt(stretch)
}
// @technique decay
function arcDecay(time,nu,radius){
 return Math.exp(-5*nu*time/(radius*radius))
}
// @technique fall
function arcFall(z,speed,g,age){
 return z+age*(speed+.5*g*age)
}
// @technique curvature
function arcCurvature(area,d,dd){
 return (area+.5*d*d-.5*area*dd)/Math.pow(Math.max(1e-8,area+.25*d*d),1.5)
}
// @technique meridianwave
function arcMeridianwave(phase,arc){
 return 13*phase+.035*arc+.38*Math.sin(phase*2)
}
// @technique threadsample
function arcThreadsample(a,b,f){
 return a*(1-f)+b*f
}
// @technique normal
function arcNormal(q){
 const length=Math.hypot(...q)||1
 return q.map(x=>x/length)
}
// @technique qblend
function arcQblend(a,b,t){
 return a.map((x,i)=>x*(1-t)+b[i]*t*(a.reduce((s,y,j)=>s+y*b[j],0)<0?-1:1))
}
// @technique spin
function arcSpin(x,y,a){
 return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
}
// @technique wrap
function arcWrap(u){
 return u-Math.floor(u+.5)
}
// @technique strain
function arcStrain(distance,radius){
 return 1/(1+(distance/radius)**2)
}
// @technique photonstep
function arcPhotonstep(inverseRadius){
 return inverseRadius*(3*inverseRadius-1)
}
// @technique plume
function arcPlume(height,ray,haze){
 return Math.exp(-Math.max(0,height)*(34+32*ray-16*haze))
}
// @technique bearing
function arcBearing(x,y){
 return Math.atan2(y,x)/(2*Math.PI)
}
// @technique slope
function arcSlope(left,right,spacing){
 return (right-left)/(2*spacing)
}
// @technique laplace
function arcLaplace(center,left,right,up,down){
 return 4*center-left-right-up-down
}
// @technique swath
function arcSwath(x,y,a,b){
 const r=(x/a)**2+(y/b)**2
 return r>=1?0:(1-r)**2
}
// @technique odds
function arcOdds(prior,reading,error){
 const e=Math.min(.5,Math.max(.001,error))
 return prior+(reading?1:-1)*Math.log((1-e)/e)
}
// @technique entropy
function arcEntropy(p){
 if(p<=0||p>=1)return 0
 return -p*Math.log2(p)-(1-p)*Math.log2(1-p)
}
// @technique survey
function arcSurvey(samples,update,entropy){
 let state=0
 for(const [bit,error] of samples)state=update(state,bit,error)
 const p=1/(1+Math.exp(-state))
 return [p,entropy(p)]
}
// @technique contours
function arcContours(coarse,residual,age){
 const t=Math.min(1,Math.max(0,age/1.4))
 return coarse+residual*t*t*(3-2*t)
}
// @technique watershed
function arcWatershed(x,y,height,step=.007){
 const e=.002,dx=height(x-e,y)-height(x+e,y),dy=height(x,y-e)-height(x,y+e)
 const n=Math.hypot(dx,dy)||1
 return [x+step*dx/n,y+step*dy/n]
}
// @technique squall
function arcSquall(x,top,floor,fall,drift){
 return [x+drift*(1-fall),floor+(top-floor)*(1-fall)]
}
// @technique incidence
function arcIncidence(nx,ny,nz,azimuth){
 const dot=nx*Math.cos(azimuth)+ny*Math.sin(azimuth)+nz*.31
 return Math.max(0,dot)/(Math.hypot(nx,ny,nz)*Math.hypot(1,.31)||1)
}
// @technique sunbeam
function arcSunbeam(x,y,lamp,fog){
 let tau=0
 for(let j=1;j<=40;j++){
  const t=j/40,u=lamp+(x-lamp)*t,v=y*t
  const stop=Math.abs(v-.24)<.018&&Math.abs(Math.sin(u*21))>.76
  tau+=stop?2.4:fog*.025
 }
 return Math.exp(-tau*y)
}
// @technique halation
function arcHalation(d,power){
 const r=d*d
 return power*(.84*Math.exp(-r*54)+.13*Math.exp(-r*4)+.03*Math.exp(-r*.38))
}
// @technique penumbrafall
function arcPenumbrafall(distance,radius,source){
 const u=Math.min(1,Math.max(0,(distance-radius+source)/(2*source)))
 return u*u*(3-2*u)
}
// @technique bary
function arcBary(x,y,a,b,c){
 const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
 if(Math.abs(den)<1e-8)return null
 const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den
 const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
 return [u,v,1-u-v]
}
// @technique depthcast
function arcDepthcast(x,z,angle,buffer){
 const i=Math.round((x*Math.cos(angle)-z*Math.sin(angle)+1)*.5*(buffer.length-1))
 if(i<0||i>=buffer.length)return null
 const depth=z*Math.cos(angle)+x*Math.sin(angle)
 return buffer[i]=Math.max(buffer[i],depth)
}
// @technique morph
function arcMorph(x,y,lift){
 const cushion=Math.exp(-(((x-.16)*4)**2+((y+.19)*5)**2))
 const follow=.36*Math.exp(-(((x-.24)*4)**2+((y-.03)*6)**2))
 return .12*cushion+lift*(.21*cushion+follow)
}
// @technique twist
function arcTwist(point,axis,angle){
 const [x,y,z]=point,n=Math.hypot(...axis)
 if(!n)return point
 const [i,j,k]=axis.map(a=>a/n),c=Math.cos(angle),s=Math.sin(angle)
 const d=(x*i+y*j+z*k)*(1-c)
 return [c*x+s*(j*z-k*y)+i*d,c*y+s*(k*x-i*z)+j*d,c*z+s*(i*y-j*x)+k*d]
}
// @technique reflector
function arcReflector(r,angle,focal=.6){
 return [r*Math.cos(angle),r*r/(4*focal),r*Math.sin(angle)]
}
// @technique loft
function arcLoft(v,angle,profile){
 const p=Math.min(1,Math.max(0,v))*(profile.length-1),i=Math.min(Math.floor(p),profile.length-2)
 const r=profile[i]+(profile[i+1]-profile[i])*(p-i)
 return [r*Math.cos(angle),v*2-1,r*Math.sin(angle)]
}
// @technique maquette
function arcMaquette(u,v,halfWidth,thickness,back){
 const z=thickness*Math.sqrt(Math.max(0,1-u*u))
 return [u*halfWidth,v,z*(back?-.74:1)]
}
// @technique carrier
function arcCarrier(phase){
 const t=Math.PI*2*phase
 return [.5+.33*Math.cos(t),.5+.26*Math.sin(t*2)]
}
// @technique shader
function arcShader(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,preserveDrawingBuffer:true})
 if(!gl)return null
 const prog=gl.createProgram()
 const attach=(type,body)=>{
  const s=gl.createShader(type)
  gl.shaderSource(s,'#version 300 es\n'+body)
  gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(prog,s)
  gl.deleteShader(s)
 }
 attach(gl.VERTEX_SHADER,`out vec2 uv;
 void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(2.*uv-1.,0.,1.);
 }`)
 attach(gl.FRAGMENT_SHADER,`precision highp float;
 uniform vec2 lamp;
 uniform float clock;
 in vec2 uv;
 out vec4 pixel;
 void main(){
  vec2 q=(vec2(uv.x,1.-uv.y)-lamp)*vec2(1.8,1.);
  float r=length(q);
  float fringe=.52+.48*cos(145.*r-clock);
  float beam=exp(-18.*r)+fringe*.35*exp(-9.*r);
  pixel=vec4(vec3(.22,.63,1.)*beam,clamp(beam,0.,1.));
 }`)
 gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog)
 const lamp=gl.getUniformLocation(prog,'lamp'),clock=gl.getUniformLocation(prog,'clock')
 return (u,v,t)=>{
  gl.uniform2f(lamp,u,v)
  gl.uniform1f(clock,t)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
// @end
return {
 swath:arcSwath,
 odds:arcOdds,
 entropy:arcEntropy,
 survey:arcSurvey,
 contours:arcContours,
 watershed:arcWatershed,
 squall:arcSquall,
 incidence:arcIncidence,
 sunbeam:arcSunbeam,
 halation:arcHalation,
 penumbrafall:arcPenumbrafall,
 bary:arcBary,
 depthcast:arcDepthcast,
 morph:arcMorph,
 twist:arcTwist,
 reflector:arcReflector,
 loft:arcLoft,
 maquette:arcMaquette,
 carrier:arcCarrier,
 shader:arcShader,
 bell:arcBell,
 retention:arcRetention,
 reweight:arcReweight,
 fade:arcFade,
 edge:arcEdge,
 seed:arcSeed,
 distance:arcDistance,
 taper:arcTaper,
 volume:arcVolume,
 decay:arcDecay,
 fall:arcFall,
 curvature:arcCurvature,
 meridianwave:arcMeridianwave,
 threadsample:arcThreadsample,
 normal:arcNormal,
 qblend:arcQblend,
 spin:arcSpin,
 wrap:arcWrap,
 strain:arcStrain,
 photonstep:arcPhotonstep,
 plume:arcPlume,
 bearing:arcBearing,
 slope:arcSlope,
 laplace:arcLaplace,
 arches:arcArches,
 corona:arcCorona,
 penumbra:arcPenumbra,
 veil:arcVeil,
 bead:arcBead,
 pressure:arcPressure,
 hold:arcHold,
 carry:arcCarry,
 reserve:arcReserve,
 samplegrid:arcSamplegrid,
 octaves:arcOctaves,
 phase:arcPhase,
 ridge:arcRidge,
 project:arcProject,
 footprint:arcFootprint,
 junction:arcJunction,
 tower:arcTower,
 exchange:arcExchange,
 dial:arcDial,
 thin:arcThin,
 reach:arcReach,
 runoff:arcRunoff,
 sprout:arcSprout,
 skin:arcSkin,
 moonshade:arcMoonshade,
 storm:arcStorm,
 photon:arcPhoton,
 capillary:arcCapillary,
 tide:arcTide,
 filament:arcFilament,
 dust:arcDust,
 lensing:arcLensing,
 pigment:arcPigment,
 lift:arcLift,
 tangent:arcTangent,
 release:arcRelease,
 gyre:arcGyre,
 flight:arcFlight,
 pulse:arcPulse,
 jet:arcJet,
 parallax:arcParallax,
 orbit:arcOrbit,
 reflection:arcReflection,
 neck:arcNeck,
 wakelet:arcWakelet,
 drape:arcDrape,
 twinkle:arcTwinkle,
 aurora:arcAurora,
 spill:arcSpill,
 afterglow:arcAfterglow,
 ember:arcEmber,
 relief:arcRelief,
 cells:arcCells,
 lattice:arcLattice,
 warp:arcWarp,
 facet:arcFacet,
 meridian:arcMeridian,
 resonance:arcResonance,
 ingress:arcIngress,
 register:arcRegister,
 braid:arcBraid
}
})()
