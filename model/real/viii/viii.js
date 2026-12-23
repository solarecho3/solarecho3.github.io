// VIII · Counterorbit. Live optical paths drawn around Adam's supplied 2-D plate.
const tau=2*Math.PI, {sin,cos,pow,abs,exp}=Math
function surface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function rng(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
const azure='#308aff', red='#ff3421', ice='#98cfff', amber='#ff922a', gold='#ffda81'
function glow(c,x,y,w,h,color,intensity=1){
  if(intensity<.003)return
  c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=Math.min(1,intensity)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(.08,color+'ae');g.addColorStop(.3,color+'4b');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function star(c,x,y,r,col,a=1){
  if(a<.02)return
  glow(c,x,y,r*9,r*9,col,a*.62)
  glow(c,x,y,r*11,r*.46,col,a)
  glow(c,x,y,r*.46,r*6,col,a*.86)
  c.save();c.fillStyle='#fffaf1';c.globalAlpha*=Math.min(1,a)
  c.beginPath();c.arc(x,y,r*.75,0,tau);c.fill();c.restore()
}

const clamp=x=>Math.max(0,Math.min(1,x))
const fieldW=4710,fieldH=2010,ox=fieldW*.5-440,oy=379
function firmament(r){
  const el=surface(fieldW,fieldH),c=el.getContext('2d')
  c.translate(ox,oy)
  c.fillStyle='#010209';c.fillRect(-ox,-oy,fieldW,fieldH)
  c.globalCompositeOperation='lighter'
  const sparks=[]
  const density=(x,y)=>clamp((abs(x-440)-205)/240)+.04
  for(let j=0;j<57500;j++){
    const x=r()*fieldW-ox,y=r()*fieldH-oy
    const sz=.4+1.74*r()**8
    c.fillStyle=[ice,azure,ice,gold,'#aea6ff'][j%5]
    c.globalAlpha=r()**3*.86*density(x,y)*.92;c.fillRect(x,y,sz,sz)
    if(j%177===0 && abs(x-440)>367)sparks.push([x,y,r()*tau,r()*2+.81,j%4?ice:gold])
  }
  c.globalAlpha=1
  for(const side of [-1,1]){
    c.save();c.translate(440,0);c.scale(side,1)
    const tint=side>0?'#3759f5':'#ff3419'
    // Folded dust lanes. Sparse dense filaments sit inside a wider diffuse wake.
    for(let i=0;i<24;i++){
      let k=i/23-.5
      let px=r()*125+560,py=175+350*k, ph=r()*2
      const col=i%5===1?tint:i%4===0?'#d09573':'#484eca'
      for(let j=0;j<6100;j++){
        const x=163+r()*2010
        const wide=(r()+r()+r()-1.5)*(.15+r()**2)
        let ridge=719-170*sin(x/495)+k*(x*.46+125)+80*sin(x/202+4*k)+15*sin(x/42+ph)
        let y=ridge+wide*(18+90*sin(x/375)**2)
        let mag=clamp((x-200)/480)*(.35+.65*(sin(x/417+ph)**2))
        if(j%34===0){
          let radius=6+225*r()**3
          glow(c,x,y,radius,radius*.65,col,.036*mag)
        }
        c.fillStyle=col;c.globalAlpha=mag*r()**4*.77
        const s=.35+r()**5*1.7;c.fillRect(x,y,s,s)
        c.globalAlpha=1
      }
    }
    // Keplerian shells grazing the knot and opening into the side margins.
    for(let n=0;n<148;n++){
      const a=.16+r()*.22+Math.pow(r(),2)*.9
      const x0=260+r()*180
      c.beginPath()
      c.moveTo(x0,715-a*22);c.bezierCurveTo(685,660-a*180,776,903+a*210,2390,800+a*595)
      c.lineWidth=.16+r()*.86;c.globalAlpha=.04+.31*(r()**4)
      c.strokeStyle=n%5===0?gold:n%3?tint:azure
      c.stroke()
    }
    c.restore()
  }
  c.globalAlpha=1
  return {el,sparks}
}
// Recover gold and red beads directly in the source coordinates. The output holds
// locations only, so the moving highlights never drift off the original arcs.
function plate(img){
  const a=surface(896,1344),c=a.getContext('2d')
  c.drawImage(img,0,0)
  const p=c.getImageData(0,0,896,1344),d=p.data
  const markings=[[234,674],[246,643],[269,615],[291,591],[315,576],[342,560],[381,546],[411,541],[440,540],[470,540],[503,548],[541,559],[571,578],[593,594],[616,615],[635,644],[651,674]]
  const beads=[]
  for(let y=0;y<1344;y++)for(let x=0;x<896;x++){
    const j=4*(x+y*896),R=d[j],G=d[j+1],B=d[j+2]
    const dx=x-440
    let v=clamp((x-22)/14)*clamp((877-x)/16)
    v*=clamp((y-34)/16)*clamp((1300-y)/133)
    if(abs(dx)<30)v*=clamp((y-34)/62)
    if(y>=1293&&y<1339&&R>B*.98&&G>76&&x>259&&x<626){
      if(x<354||x>553)v=0
      else if(y>1302&&y<1327&&G>B*.88){
        for(let ch=0;ch<3;ch++)d[j+ch]=d[j+ch-896*4*28]
      }
    }
    if(y>521&&y<690&&R>B*.76)
      for(const [mx,my] of markings)if((x-mx)**2+(y-my)**2<158){
        if(y<555){
          for(let ch=0;ch<3;ch++)d[j+ch]=d[j+ch-896*4*18]
        }else v=0
        break
      }
    if(y>907&&x>352&&x<552)v*=1-.3*clamp((y-910)/85)
    d[j+3]=255*v
    if(!v||y<60||y>465||R<190||abs(dx)<6||y>322&&abs(dx)<117)continue
    if(R<=d[j-4]||R<d[j+4]||R<d[j-3584]||R<=d[j+3584]||x%2+y%2===2)continue
    const layer=Math.hypot(dx/394,(y-303)/227)
    if(layer>1.17)continue
    beads.push([x,y,Math.atan2(y-303,dx*.53),layer,G>155?gold:red])
  }
  c.putImageData(p,0,0)
  return {a,beads}
}
function current(c,p,q,s,t){
  const u=1-t
  return u*u*p+2*t*u*q+t*t*s
}
// Counterorbit. The old Redshift ellipses share the slight inclination of the
// original disc. The warm outer band and blue inner belt move in opposite senses.
function wheel(){
 const rand=rng(263721),rnd=()=>rand()-.5,gauss=()=>rnd()+rnd()+rnd()+rnd()
 const pal=['#5eaaff','#ff9151','#ff3754','#fff2a3','#d9f8ff']
 const belts=[],tracks=[],chips=[]
 for(const [radius,sign,width,rate,tilt] of [[810,1,305,1,-.214],[1350,-1,420,1,-.174],[455,-1,124,2,-.237]]){
   let size=radius>1100?1870:radius>600?1536:980
   const tile=surface(size,size),b=tile.getContext('2d')
   const limit=radius+1.32*width, scale=size/(2*limit)
   b.translate(size*.5,size*.5);b.scale(scale,scale)
   b.globalCompositeOperation='lighter'
   // Extended star groups with a common rotation, embedded in differentially
   // turning debris. No single raster spans the two sets of moving trajectories.
   for(let j=0;j<125;j++){
     const a=tau*rand(),d=radius+gauss()*width*.41,x=d*cos(a),y=d*sin(a)
     const k=sign>0?(rand()<.75?0:4):(rand()<.68?2:1)
     const r=35+rand()*width*.51
     glow(b,x,y,r,r*1.63,pal[k],.069*rand())
     b.fillStyle=pal[k]
     for(let n=0;n<145;n++){
       const b1=a+gauss()*.126,dd=d+gauss()*width*.16
       if(dd>limit-5||dd<radius-width)continue
       const rr=.6+1.76*rand()**5
       b.globalAlpha=rand()*.59
       b.fillRect(dd*cos(b1),dd*sin(b1),rr,rr)
     }
     b.globalAlpha=1
   }
   b.globalCompositeOperation='destination-in'
   const alpha=b.createRadialGradient(0,0,0,0,0,limit)
   alpha.addColorStop(0,'#0000');alpha.addColorStop((radius-.72*width)/limit,'#0000');alpha.addColorStop((radius-.38*width)/limit,'#000');alpha.addColorStop((radius+.46*width)/limit,'#000');alpha.addColorStop(1,'#0000')
   b.fillStyle=alpha;b.fillRect(-limit,-limit,limit*2,limit*2)
   belts.push({radius,rate:sign*rate,tilt,limit,tile})
 }
 // Rebuild Redshift's broken annulus. Opposite directions are visible from
 // the falloff in each wake and in the motion of the small leading bodies.
 for(let i=0;i<145;i++){
   const r=390+rand()**1.15*1520,skew=.21+rand()*.08,y=340+r*.11+rnd()*42,angle=-.2+rnd()*.11
   const spin=(i%4<2?-1:1),col=spin>0?pal[rand()<.23?4:0]:pal[rand()<.65?1:2]
   const rate=spin*(r<600&&i%3===0?2:1)
   tracks.push({r,skew,y,angle,col,rate,start:rand()*tau,alpha:.035+rand()**4*.24,tail:.16+rand()*.55})
   if(i%2!==1)continue
   const facets=[]
   for(let j=0;j<9;j++){
    const d=.54+rand()*.58
    facets.push([d*cos(j*tau/9),d*sin(j*tau/9)])
   }
   chips.push({r,skew,y,angle,rate,facets,phase:rand()*tau,size:rand()**4*15+2})
 }
 // Closed anatomical contours. The head, hair, neck and both arms stand
 // ahead of the entire tilted wheel. Empty spaces under the elbows stay open.
 const figure=new Path2D('M440 104 Q393 94 332 143 L298 193 289 240 264 300 274 380 255 447 275 475 304 512 348 520 342 576 322 600 235 652 166 657 110 686 85 745 73 843 76 895 52 985 34 1153 Q37 1238 87 1265 L119 1268 133 1634 775 1634 Q842 1303 851 1200 L867 1147 842 1011 813 899 812 786 Q803 693 744 668 L702 655 645 650 546 596 527 571 526 516 583 491 613 473 597 421 603 386 608 325 595 255 549 170 502 133 Z')
 function cover(c,mask){
   c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#01020a';c.fill(mask);c.restore()
 }
 function project(track,q){
   const {r,skew,angle,y}=track, x=r*cos(q),z=r*skew*sin(q)
   return [440+x*cos(angle)-z*sin(angle),y+x*sin(angle)+z*cos(angle)]
 }
 function mineral(c,facets,x,y,r,angle,heat){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r*.83);c.globalCompositeOperation='source-over'
   for(let j=0;j<9;j++){
     const a=facets[j],b=facets[(j+1)%9],f=.5+.5*cos(angle+tau*j/9+2.2)
     c.globalAlpha=1;c.fillStyle=['#02040b','#090e1d','#11192a','#1d283c','#142544'][Math.floor(f*4.99)]
     c.beginPath();c.moveTo(-.22,.28);c.lineTo(...a);c.lineTo(...b);c.closePath();c.fill()
     c.strokeStyle='#30416b';c.globalAlpha=.51;c.lineWidth=.034;c.stroke()
     c.beginPath();c.moveTo(...a);c.lineTo(...b)
     c.strokeStyle=heat>.5?'#ffcb64':'#6082e9';c.globalAlpha=f**3;c.lineWidth=.044+heat*.037;c.stroke()
   }
   c.restore()
 }
 function paint(c,u,half,lift){
   c.save()
   for(const {radius,rate,tilt,limit,tile} of belts){
    c.save(); c.translate(440,340+radius*.11);c.rotate(tilt);c.scale(1,.259)
    c.rotate(u*rate);c.globalAlpha=.66-.21*lift;c.drawImage(tile,-limit,-limit,limit*2,limit*2);c.restore()
   }
   for(const ring of tracks){
     const {col,alpha,r,skew,y,angle,start,rate,tail}=ring,q=start+rate*u
     c.strokeStyle=col;c.globalAlpha=alpha;c.lineWidth=.72
     c.beginPath();c.ellipse(440,y,r,r*skew,angle,0,tau);c.stroke()
     const [x0,y0]=project(ring,q)
     if(abs(x0-440)>half+r*tail)continue
     for(let k=0;k<4;k++){
       const q1=q-Math.sign(rate)*k*tail*.25,q0=q1-Math.sign(rate)*.25*tail
       c.beginPath();c.ellipse(440,y,r,r*skew,angle,q0,q1,rate<0)
       c.globalAlpha=.28-.058*k;c.lineWidth=1.25-k*.18;c.stroke()
     }
     c.globalAlpha=1
     if(abs(x0-440)<half+17)star(c,x0,y0,1.07+3*alpha,col,.75)
   }
   c.globalAlpha=1
   for(const ring of chips){
     const {rate,phase,size,facets}=ring,q=phase+u*rate,[x,y]=project(ring,q)
     if(abs(x-440)>half+18)continue
     mineral(c,facets,x,y,size*(.88+.27*sin(q)),phase+2*u,lift*.44)
   }
   // Eccentric inner tracks remain in the portrait crop behind her neck.
   c.save();c.translate(440,332);c.rotate(-.035);c.scale(1,.552)
   for(let i=0;i<24;i++){
    const r=241+i*5.8,dir=i%5<2?-1:1,a=i*2.39996+dir*(i<10?2:1)*u
    c.globalAlpha=.16;c.lineWidth=.8;c.strokeStyle=dir<0?gold:azure
    c.beginPath();c.arc(0,0,r,a,a+.65+1.22*sin(i)**2);c.stroke()
    for(let j=0;j<61;j++){
      const p=a+dir*(j*.105+.026*sin(i*j)), d=r+1.7*cos(j+i)
      c.fillStyle=j%3?c.strokeStyle:ice;c.globalAlpha=.42+.36*cos(p*3-i)
      c.fillRect(cos(p)*d,sin(p)*d,1.38,2.68)
    }
   }
   c.restore()
   cover(c,figure);c.restore()
 }
 return {paint,facet:chips[3].facets,mineral,dispose(){for(const {tile} of belts)tile.width=1}}
}
function liveDrawing(){
 // Anatomical edge paths are authored in native coordinates. Short sections
 // of the wire drawing become visible as the gap starts borrowing their light.
 const courses=[
  [[326,306],[332,394],[352,460],[399,481],[441,489]],
  [[557,317],[546,412],[530,456],[503,475],[457,489]],
  [[328,307],[376,338],[406,356],[373,390],[339,384]],
  [[337,427],[373,401],[412,381],[431,375],[440,374]],
  [[391,408],[414,392],[438,386],[464,391],[490,406]],
  [[358,478],[354,533],[388,597],[421,665],[448,706]],
  [[521,476],[499,538],[492,598],[464,669],[448,706]],
  [[102,745],[187,658],[250,660],[342,599],[414,655],[446,704]],
  [[793,745],[721,664],[655,654],[560,606],[499,649],[448,706]],
  [[69,979],[116,916],[184,892],[230,857],[278,864],[315,852]],
  [[811,939],[748,926],[694,892],[651,867],[612,865]],
  [[298,841],[321,831],[347,840],[382,873],[428,895],[445,898]],
  [[646,843],[623,830],[605,834],[582,862],[552,888],[514,911],[435,932]],
  [[549,880],[522,863],[498,885],[473,920],[430,952],[416,927]],
  [[294,901],[333,880],[376,885],[420,895],[443,911]],
  [[368,783],[386,829],[421,861],[445,898]],
  [[532,784],[489,831],[462,865],[445,898]]
 ]
 return (c,u,lift)=>{
   c.save()
   courses.forEach((pts,i)=>{
     const rate=i<7?2:3, k=(u*rate/tau+i*.214)%1
     const col=i>=11?gold:i%4?ice:azure
     c.strokeStyle=col;c.lineWidth=.59;c.lineJoin='round'
     c.beginPath();for(const [x,y] of pts)c.lineTo(x,y)
     c.globalAlpha=.14+.065*cos(3*u+i);c.stroke()
     const n=pts.length-1
     for(let j=0;j<14;j++){
      const f=k-.006*j
      if(f<=0)break
      const q=f*n, a=pts[Math.floor(q)],b=pts[Math.ceil(q)],t=q%1
      const x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1])
      c.globalAlpha=(.53+.38*lift)*sin(Math.PI*f)*(1-j/14)
      c.fillStyle=col;c.fillRect(x-.76,y-.76,1.52,1.52)
      if(j===0)glow(c,x,y,12,12,col,.87)
     }
   })
   c.restore()
 }
}

export default async function create(){
  const img=new Image();img.src=new URL('./stillpoint.png',import.meta.url).href
  await img.decode()
  const orbit=wheel(),details=liveDrawing(),{a,beads}=plate(img),r=rng(98011),{el,sparks}=firmament(r)
  const stream=Array.from({length:312},(_,i)=>{
    const x=355+r()*195,y=914+clamp((x-369)/92)*62
    return [x,y,r(),r()*91+9,[red,amber,ice,'#ff2238',gold][i%5],1+i%4]
  })
  const draws=Array.from({length:107},(_,j)=>[r(),r(),r(),j%6===0?ice:j%4?red:gold])
  const chunks=Array.from({length:53},(_,i)=>[r()*tau, r(),1+r()**2*6,r()])
  return {
    draw(c,w,h,t,portrait,travel=0){
      t%=24
      const u=t*tau/24
      const lift=(.5+.5*cos(u-tau/3))**4, pulse=(.5+.5*cos(3*u))**3
      const offset=w*.264*travel
      const z=Math.max((w+2*offset)/fieldW,h/Math.min(1870,Math.max(1200,764*h/w)))
      c.save();c.translate(w*.5-offset-440*z,h*.5-634*z);c.scale(z,z)
      c.drawImage(el,-ox,-oy)
      c.globalCompositeOperation='lighter'
      for(const [x,y,p,s,col] of sparks)if(abs(x-440)<w/z*.5+24)star(c,x,y,s,col,(.5+.49*cos(u*2+p))**3)
      orbit.paint(c,u,w/(2*z),lift)
      glow(c,440,408,380,366,azure,.047)
      glow(c,440,283,527,247,red,.066+.05*pulse)
      glow(c,440,673,630,424,azure,.14+.08*lift)
      const shaft=c.createLinearGradient(0,31,0,98)
      shaft.addColorStop(0,'#609aff');shaft.addColorStop(1,'#609aff00')
      c.fillStyle=shaft;c.fillRect(439,-375,2,475)
      glow(c,440,-8,23,412,azure,.60)
      c.globalAlpha=.91-.16*lift+.05*pulse;c.drawImage(a,0,0);c.globalAlpha=1
      details(c,u,lift)
      glow(c,440,540,23,88,azure,.45)
      glow(c,438,540,92,1.9,gold,.51)
      star(c,440,540,2.5,gold,.84)
      // Two staggered collapses. Waves travel inward from the outer shell.
      for(const [x,y,q,k,col] of beads){
        const phase=u*5+9*k+1.5*cos(q)+.39*sin(u*3+2*q)
        const bright=pow(.5+.5*cos(phase),8)*(.5+.48*sin(2*q+u*3))
        if(bright<.07)continue
        c.globalAlpha=bright*.44;c.fillStyle=col
        c.beginPath();c.arc(x+.6,y+.5,2.33,0,tau);c.fill()
        if(bright>.48)glow(c,x,y,15,15,col,.12)
      }
      c.globalAlpha=1
      for(let i=0;i<6;i++){
        let q=i*tau/6+u*2
        let x=440+292*cos(q), y=297+155*sin(q)
        if(y>306&&abs(x-440)<159)continue
        star(c,x,y,2.6,i%2?red:gold,clamp((abs(x-440)-165)/50))
      }
      glow(c,440,211+152*sin(2*u),19,348,azure,.51)
      // Fine paths converge on a dark seed. The fissure widens in the binding crest.
      for(const [q,p,n,col] of draws){
        const dx=(p-.5)*548,x=445+dx,y=565+196*n
        const bx=445+dx*.52,by=610+144*n
        const ex=451+(q-.5)*26,ey=706-34*lift
        c.strokeStyle=col;c.lineWidth=.28+n*.61;c.globalAlpha=.07+.57*lift*q
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(bx,by,ex,ey);c.stroke()
        const k=(p+t*(1+Math.floor(n*3))/6)%1
        c.globalAlpha=sin(k*Math.PI)*(.23+lift*.7)
        c.fillStyle=gold;c.fillRect(current(c,x,bx,ex,k),current(c,y,by,ey,k),1.7,1.7)
      }
      c.globalAlpha=1
      for(const [angle,dist,rad,q] of chunks){
        const phi=angle+.2*sin(u+q)+(q<.52?-1:1)*u
        const x=450+cos(phi)*dist*83, y=755+sin(phi)*dist*38-8*lift
        const dy=lift*17*(.7+q)
        c.save();c.translate(x,y+(sin(phi)<0?-dy:dy*.53));c.rotate(angle+.3*lift+2*u)
        c.globalCompositeOperation='source-over';c.fillStyle='#080a1af0'
        c.strokeStyle=q>.41?'#d78131':'#3d73bf';c.lineWidth=.84
        c.beginPath();c.moveTo(-rad,-rad*.54);c.lineTo(rad*.7,-rad*q);c.lineTo(rad*1.5,rad*.3);c.lineTo(0,rad);c.closePath();c.fill();c.stroke();c.restore()
      }
      // A single dark seed parts from the cluster. The little gold caustic
      // runs over its lower facets as the luminous threads draw taut.
      const seedX=451+(48+15*sin(2*u))*lift,seedY=716-95*lift
      for(let j=0;j<31;j++){
        const k=j/30,sourceX=412+81*k,sourceY=735-13*sin(k*Math.PI)
        const midX=440+26*(k-.5)+4*sin(u*3+k*13)
        c.globalAlpha=.16+.46*lift;c.strokeStyle=j%3?gold:red;c.lineWidth=.53
        c.beginPath();c.moveTo(sourceX,sourceY);c.quadraticCurveTo(midX,sourceY-27,seedX+15*(k-.5),seedY+7);c.stroke()
      }
      c.globalAlpha=1
      glow(c,seedX,seedY,67,62,amber,.39*lift)
      glow(c,450,746,108,8+lift*13,amber,.12+lift*.79)
      star(c,451,706-34*lift,4+lift*6,gold,.6+lift*.4)
      glow(c,452,704,145,57,red,.2+.49*lift)
      orbit.mineral(c,orbit.facet,seedX,seedY,lift*24,u*2,lift)
      if(lift>.03)star(c,seedX+8*lift,seedY+15*lift,3.1,gold,lift*.91)
      // An open palm, with radial channels pouring down under each finger.
      for(const [x,y,p,len,col,m] of stream){
        const s=(p+t*m/12)%1
        const y0=y+s*768
        c.globalAlpha=(.11+.11*pulse);c.fillStyle=col
        c.fillRect(x,y,.69,707)
        c.globalAlpha=.24+.09*sin(p*tau+2*u)
        c.fillRect(x,1158+p*124,.79,454)
        if(y0>634+h/(2*z)+112)continue
        c.globalAlpha=clamp(.40+.37*sin(m*u+p*tau))*clamp(s*13)
        c.fillRect(x,Math.max(y,y0-len),.65+m*.22,Math.min(y0-y,len))
        if(p<.27)star(c,x,y0,2.21,col,.74)
      }
      c.globalAlpha=1
      glow(c,449,905,139,47,amber,.38+pulse*.48)
      glow(c,450,841,56,96,red,.19+lift*.36)
      star(c,443,895,3.9+pulse*2,ice,.73)
      c.restore()
      return {x:w*.5-offset+3*z,y:h*.5+(895-634)*z,pulse:t%8,color:'#ffd598'}
    },
    dispose(){orbit.dispose();a.width=el.width=1}
  }
}
