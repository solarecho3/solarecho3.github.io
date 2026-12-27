// Tidal · face and registered iris strip.
const clamp01=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp01(x)**2*(3-2*clamp01(x))
export default async function create(){
 const atlas=new Image()
 atlas.src=new URL('./marks.png?v=tidal96',import.meta.url)
 const ridges=new Image()
 ridges.src=new URL('./ridges.png',import.meta.url)
 await Promise.all([atlas.decode(),ridges.decode()])
 const hand=document.createElement('canvas')
 hand.width=440;hand.height=450
 const h=hand.getContext('2d')
 h.translate(-378,-391)
 h.drawImage(ridges,378,391)
 h.globalCompositeOperation='destination-in'
 h.filter='blur(6px)'
 h.fill(new Path2D('M397 485 Q413 420 467 407 L515 405 Q632 431 752 562 L796 657 L679 778 L644 770 Q588 687 507 633 Q414 571 397 485Z'))
 h.filter='none'
 const join=h.createLinearGradient(568,520,745,702)
 join.addColorStop(0,'white');join.addColorStop(.48,'white');join.addColorStop(1,'transparent')
 h.fillStyle=join;h.fillRect(378,391,440,450)
 const liquid=makeLiquid()
 const eye=document.createElement('canvas')
 eye.width=260;eye.height=170
 const e=eye.getContext('2d')
 const rim=new Path2D('M447 458 C448 426 469 408 495 410 C535 411 572 433 596 451 Q616 467 597 483 C579 500 561 518 523 517 C481 517 443 495 447 458Z')
 // In plate coordinates the upper lid crosses the dark pupil.
 // Register the donor around that pupil, independently of its eyelids.
 const opening=new Path2D('M446 249 C456 217 488 222 508 226 Q517 225 524 233 Q534 239 544 235 Q554 242 561 240 C575 259 585 251 601 264 Q609 277 598 282 Q588 290 566 292 Q537 302 512 297 C478 294 458 293 446 282 Z')
 const aligned=document.createElement('canvas')
 aligned.width=260;aligned.height=170
 const a=aligned.getContext('2d')
 a.translate(-390,-182)
 a.save()
 a.translate(528,242)
 a.transform(1.29,-.055,-.015,1.32,0,0)
 a.drawImage(atlas,0,1024,240,114,-120,-62,240,114)
 a.restore()
 a.globalCompositeOperation='destination-in'
 a.filter='blur(1.45px)'
 a.fill(opening)
 a.filter='none'
 const corners=a.createLinearGradient(452,0,603,0)
 for(const [x,alpha] of [[0,0],[.18,.88],[.36,1],[.7,1],[.88,.57],[1,0]])
   corners.addColorStop(x,'rgba(255,255,255,'+alpha+')')
 a.fillStyle=corners
 a.fillRect(390,182,260,170)
 function gaze(ctx,time){
   const sec=time%24
   const age=sec-2.25
   if(age<=0||age>=4.85)return
   const reveal=ease(age/1.36),fade=1-ease((age-1.77)/3.08)
   e.clearRect(0,0,260,170)
   e.drawImage(aligned,0,0)
   e.save()
   e.globalCompositeOperation='destination-in'
   e.translate(138,60);e.scale(1,.81)
   const mask=e.createRadialGradient(0,0,0,0,0,22+80*reveal)
   mask.addColorStop(0,'white');mask.addColorStop(.68,'white');mask.addColorStop(1,'transparent')
   e.fillStyle=mask;e.fillRect(-140,-160,280,320);e.restore()
   ctx.save();ctx.globalAlpha=fade*ease(age/.55)
   ctx.drawImage(eye,390,182)
   ctx.restore()
 }
 // Continue the plate at its native grain pitch. Keep one texture across
 // both joins so filtering never samples an empty texel along a boundary.
 const field=document.createElement('canvas')
 let margin=-1
 function extend(span){
   const need=Math.max(256,Math.ceil((span-1018)/512)*256)
   if(need<=margin)return
   margin=need
   field.width=1024+2*margin;field.height=1024
   const g=field.getContext('2d')
   g.drawImage(atlas,0,0,1024,1024,margin,0,1024,1024)
   if(!margin)return
   const pixels=g.getImageData(0,0,field.width,1024),b=pixels.data,W=field.width
   let seed=92071
   function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   for(const side of [-1,1]){
    const edge=side<0?margin:margin+1023
    for(let y0=0;y0<1024;y0++){
     seed=92071+y0*811+side*239
     const y=y0/1024
     for(let i=1;i<=margin;i++){
       const bend=side<0?Math.sin(y*9+.5)*.28:.55
       const drift=Math.min(1,i/16)
       const row=Math.min(1023,Math.max(0,Math.round(y0-bend*i+drift*(5*Math.sin(.021*y0+.022*i)+32*(rand()-.5)))))
       const col=Math.floor(rand()*(1+drift*16))
       const from=(row*W+edge-side*col)*4,to=(y0*W+edge+side*i)*4
       // Sample the unlit grain of the same cheek between the brow and hand.
       const grain=((185+Math.floor(rand()*211))*W+margin+711+Math.floor(rand()*277))*4
       const weight=Math.exp(-((i/(side<0?64:157))**1.35))*(1-.22*drift*rand())
       for(let k=0;k<3;k++)b[to+k]=Math.min(255,b[from+k]*weight+b[grain+k]*(1-weight)*(k===1?.70:.84))
       b[to+3]=255
     }
    }
   }
   // Carry the silhouette diagonally through the former left boundary.
   for(let j=0;j<1024;j++){
     const line=14+22*Math.sin(.011*j-1)+11*Math.sin(.023*j)
     for(let i=-Math.min(175,margin);i<90;i++){
       const at=4*(j*W+margin+i)
       const mix=ease((line-i+28+rand()*9)/72)*.98
       const grain=4*((190+Math.floor(rand()*195))*W+margin+723+Math.floor(rand()*255))
       for(let k=0;k<3;k++)b[at+k]=b[at+k]*(1-mix)+b[grain+k]*mix*(k===1?.70:.84)
     }
   }
   g.putImageData(pixels,0,0)
 }

 function draw(ctx,w,h,time){
   const t=time%24*Math.PI/12
   const sy=993-51*clamp01((w/h-.65)/1.15),sx=sy*w/h
   const x=520+.42*Math.sin(2*t),y=386+1.2*Math.exp(3.2*(Math.cos(t-2.2)-1))
   const flow=liquid.state(time,y)
   ctx.save()
   ctx.fillStyle='#030508';ctx.fillRect(0,0,w,h)
   ctx.translate(w/2,h/2);ctx.scale(w/sx,h/sy);ctx.translate(-514,-498)
   ctx.imageSmoothingQuality='high'
   extend(sx)
   ctx.drawImage(field,-margin,0)
   ctx.drawImage(hand,378,391)
   gaze(ctx,time)
   ctx.save()
   ctx.clip(rim)
   const wall=ctx.createRadialGradient(522,516,5,522,516,106)
   wall.addColorStop(0,'#010104');wall.addColorStop(.68,'#070711');wall.addColorStop(1,'#200a13')
   ctx.fillStyle=wall;ctx.fillRect(435,405,185,120)
   const ink=ctx.createLinearGradient(447,0,598,0)
   ink.addColorStop(0,'#516ba9');ink.addColorStop(.24,'#a32438');ink.addColorStop(.69,'#e14740');ink.addColorStop(1,'#632131')
   ctx.globalAlpha=.14
   ctx.drawImage(atlas,665,189,185,120,435,405,185,120)
   ctx.strokeStyle=ink
   for(let i=0;i<15;i++){
     const u=(i+time%24*5/12)%15/15
     const q=u*(.34+.66*u),pull=ease(q)
     const cy=409+q*116
     ctx.globalAlpha=ease(u/.055)*Math.exp(-1.84*q)*(1-ease((cy-495)/21))
     ctx.lineWidth=1.35-.55*q
     ctx.beginPath()
     for(let k=-105;k<=105;k++){
       const px=521+k*(1-.62*pull)
       const curve=(k/90)**2
       const py=cy+curve*(36-15*q)+curve**3*(24-15*q)+.16*k+1.4*Math.sin(.059*k+q*4-2*t)*pull
       ctx.lineTo(px,py)
     }
     ctx.stroke()
   }
   if(flow.bloom>0){
     const z=y+24+flow.center
     const glow=ctx.createRadialGradient(x,z,0,x,z,32)
     glow.addColorStop(0,'#bd0b04');glow.addColorStop(1,'transparent')
     ctx.globalAlpha=.16*flow.bloom;ctx.fillStyle=glow;ctx.fillRect(x-32,z-32,64,64)
   }
   ctx.restore()
   ctx.restore()
   liquid(ctx,w,h,sx,sy,x,y,t,flow)
   return {x:w*(.5+(x-514)/sx),y:h*(.5+(y-498)/sy),pulse:time%6,color:'#ff4338'}
 }
 return {draw,samples:[1024*1024,0],dispose(){eye.width=eye.height=1}}
}

// Axisymmetric slender jet. z points down. A = radius squared, velocities at faces.
// Capillary pressure uses both principal curvatures. Incompressible volume
// transport with a prescribed inlet flux from a replenished reservoir.
function solveJet(seconds=8){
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
function makeLiquid(){
 const {breaks,out,g,sigma,nu,dz,rc}=solveJet(8)
 const [first,last]=breaks
 const period=(last.k-first.k)/720
 const film=document.createElement('canvas'),S=5,W=40*S,H=150*S
 film.width=W;film.height=H
 const c=film.getContext('2d'),img=c.createImageData(W,H),rgba=img.data
 const profile=new Float64Array(H),radius=new Float64Array(H),crestPhase=new Float64Array(H),drive=new Float64Array(H)
 const clamp=x=>Math.max(0,Math.min(1,x))
 function areaAt(a,z){
   const k=z/dz+.5,i=Math.max(0,Math.floor(k)),f=clamp(k-i)
   return ((a[i]||0)*(1-f)+(a[i+1]||0)*f)
 }
 function state(time,y){
   // Cut the cycle in the slow filling phase, well away from separation.
   const age=((time+.97)%4)/4*period-.54
   const {z,speed}=last
   const center=z+age*(speed+.5*g*age)
   const depth=age<0?0:clamp((y+24+center-428)/87)
   const fade=clamp((530-y-24-center)/22)
   const bloom=depth**1.4*fade*fade*(3-2*fade)*Math.exp(-.75*depth**3)
   return {age,center,bloom,depth}
 }
 liquid.state=state
 return liquid
 function liquid(ctx,w,h,sx,sy,x,y,t,{age,center,bloom,depth}){
   const step=age<0?Math.min(Math.floor(last.k/6),last.k/6+age*120)
                   :Math.max(Math.ceil(first.k/6),first.k/6+age*120)
   const i=Math.floor(step),u=step-i,A=out[i],B=out[i+1]
   const {R,z}=last
   const released=out[Math.floor(last.k/6)]
   const relax=clamp(age/.085)
   const blend=relax*relax*(3-2*relax)
   // Quadrupole relaxation of a free bead. Keep a*b*b = R^3.
   const decay=5*nu/(R*R),omega=Math.sqrt(8*sigma/(R*R*R)-decay*decay)
   const elongation=1+.16*Math.cos(omega*age)*Math.exp(-decay*age)
   // Stretch along the falling path while conserving the bead volume.
   const strain=1+1.25*clamp((center-34)/81)**2
   const axis=R*elongation*strain,transverse=R/Math.sqrt(elongation*strain)
   // Recover radius from the transported areas and fit a replenished
   // bulb to the inlet. No interpolation across the empty gap.
   for(let j=0;j<H;j++){
     // Ease the pull in four units above the equator. Match the
     // inlet at full width and keep the crown fixed.
     const v=j/S-18,fraction=clamp((v+4)/28)
     const q=v-4*fraction*fraction*(3-2*fraction),down=v-24
     let a=0
     if(q<0)a=225-q*q
     else if(down<0){
       const f=q/20
       a=(rc+(15-rc)*(.5+.5*Math.cos(Math.PI*f)))**2
     }else{
       a=areaAt(A,down)*(1-u)+areaAt(B,down)*u
       if(age>=0){
         const d=(down-center)/axis
         const sourceZ=down-center+z
         const initial=sourceZ>7?areaAt(released,sourceZ):0
         a=Math.max(a,initial*(1-blend)+blend*Math.max(0,transverse*transverse*(1-d*d)))
       }
     }
     profile[j]=Math.max(0,a)*(1-(24/28)*fraction*(1-fraction))
   }
   // A travelling pressure packet displaces the free surface. Follow
   // meridian distance so the crest rounds the crown before the flank.
   // Redistribute area inside the bulb only, leaving inlet flux intact.
   let arc=0,previous=0,excess=0,weight=0
   const begin=3*S,end=42*S
   for(let j=begin;j<end;j++){
     const r=Math.sqrt(profile[j])
     arc+=Math.hypot(1/S,r-previous)
     previous=r
     const phase=6*t-.058*arc
     const pulse=Math.exp(2.65*(Math.cos(phase-.24)-1))
     const strength=.18+.82*pulse
     const carrier=13*phase+.035*arc+.38*Math.sin(phase*2)
     const envelope=Math.sin(Math.PI*(j-begin)/(end-begin))**2
     const wave=strength*(.79*Math.sin(carrier)+.21*Math.sin(1.17*arc-114*t+.6))
     crestPhase[j]=carrier
     drive[j]=strength*envelope
     const delta=1.55*r*envelope*wave
     radius[j]=r*envelope
     excess+=delta
     weight+=radius[j]
     profile[j]+=delta
   }
   for(let j=begin;j<end;j++)profile[j]-=radius[j]*excess/weight
   for(let j=3;j<H-3;j++){
     radius[j]=Math.sqrt((profile[j-3]+6*profile[j-2]+15*profile[j-1]+20*profile[j]+15*profile[j+1]+6*profile[j+2]+profile[j+3])/64)
   }
   rgba.fill(0)
   for(let j=4;j<H-4;j++){
    const r=radius[j];if(r<.05)continue
    const slope=(radius[j+2]-radius[j-2])*S*.25
    const amplitude=.46*drive[j],angle=crestPhase[j]
    const atEdge=Math.cos(angle)
    const shift=clamp((y+j/S-18-427)/88)
    const light=Math.exp(-.84*shift**3)
    const shortWave=light*Math.exp(-5*shift)
    const start=Math.floor(W/2-S*r)
    for(let col=start;col<W-start;col++){
     const dx=(col+.5-W/2)/S,dxr=dx/r
     if(Math.abs(dxr)>1)continue
     // Delay the crest on the visible front. Both silhouettes retain
     // the slope of the transported section at the tangent.
     const front=Math.sqrt(1-dxr*dxr)
     const phi=angle+front*(1.55+.64*dxr)
     const localSlope=slope+amplitude*(atEdge-Math.cos(phi))
     const inv=1/Math.sqrt(1+localSlope*localSlope)
     const nx=dxr*inv,nz=front*inv,ny=-localSlope*inv
     const path=2*r*nz/inv
     const rim=(1-nz)**3
     const warm=clamp(.48*nx+.65*ny+.58*nz)
     const key=clamp(-.43*nx-.53*ny+.731*nz)
     // Dark absorption through the body, warm transmission at thin edges.
     const red=Math.exp(-.108*path)
     const soft=key**4,wet=key**132

     const k=(j*W+col)*4
     rgba[k]=light*(39+71*shift*nz+116*red+45*warm**3+49*soft+77*wet+12*rim)
     rgba[k+1]=shortWave*(1+6*red+5*soft+49*wet+7*rim)
     rgba[k+2]=shortWave*(5+6*red+5*soft+39*wet+7*rim)
     rgba[k+3]=255*clamp((r-Math.abs(dx))*S)*clamp((519-y-j/S+18)*1.4)
    }
   }
   c.putImageData(img,0,0)
   ctx.save()
   ctx.translate(w/2,h/2);ctx.scale(w/sx,h/sy);ctx.translate(x-514,y-498)
   if(bloom>0){
     ctx.save()
     ctx.globalCompositeOperation='lighter'
     ctx.translate(0,24+center)
     ctx.scale(1,1-.22*depth)
     const r=11+29*depth
     const halo=ctx.createRadialGradient(0,0,0,0,0,r)
     halo.addColorStop(0,'rgba(255,8,3,.52)')
     halo.addColorStop(.32,'rgba(244,2,3,.24)')
     halo.addColorStop(.68,'rgba(189,0,5,.062)')
     halo.addColorStop(1,'rgba(160,0,4,0)')
     ctx.globalAlpha=.47*bloom
     ctx.fillStyle=halo
     ctx.fillRect(-r,-r,2*r,2*r)
     ctx.restore()
   }
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(film,-20,-18,40,150)
   ctx.restore()
 }
}
