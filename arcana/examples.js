// Shared by the library and the isolated artist renderer. Fixed canvas, absolute time.
// @composition imprint
function arcImprint(canvas,image,T,quality=640,useHold=!!T.hold){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const {points:P,count,h:rows}=T.pigment(image,quality)
 const field=c.createImageData(w,h),d=field.data
 const frame=(W,H)=>{
  const sw=Math.min(W*.94,H*1.2*image.width/image.height),sh=sw*image.height/image.width
  return [sw,sh,(W-sw)/2,(H-sh)*.43]
 }
 const [sw,sh,left,top]=frame(w,h)
 const holds=new Float32Array(count)
 const features=[[536,402,153,72,1],[169,476,77,98,.54],[301,761,143,86,.7]]
 for(let i=0;i<count;i++){
  const u=P[i*7],v=P[i*7+1]
  holds[i]=useHold?T.hold(u*896,v*1344,features):Math.exp(-(((u-.6)/.16)**2)-(((v-.31)/.07)**2))
 }
 function position(i,t){
  const j=i*7,u=P[j],v=P[j+1],seed=P[j+6]
  const timing=.5+.25*Math.sin(9*u+11*v)+.13*Math.cos(21*v-8*u)+.12*(seed-.5)
  const q=T.release(u,v,timing,t,holds[i])
  if(!q)return [u,v,0]
  const b=q*q,turn=q*(4.7+.14*seed)
  const r=T.gyre(u+q*.09*Math.sin(11*v+u*5),v,.72,.39,.29,turn)
  const s=T.gyre(r[0],r[1],.37,.66,.24,-turn*1.6)
  return [s[0]+b*(.78*Math.sin(9*v+u)+(seed-.5)*.97),
   s[1]+b*(q<0?-.96:.38*Math.sin(10*u+v)+(seed-.5)*.89),q]
 }
 const draw=(seconds,view='motion')=>{
  const phase=view==='points'?0:(seconds/12)%1
  if(view==='source'){
   c.fillStyle='black';c.fillRect(0,0,w,h);c.drawImage(image,left,top,sw,sh);return
  }
  d.fill(0)
  const gain=Math.max(.09,Math.min(2.35,1.17*(sh/rows)**1.65))
  for(let i=0,j=0;i<count;i++,j+=7){
   const [x,y,q]=position(i,phase)
   const X=left+x*sw,Y=top+y*sh
   if(X<0||X>=w-1||Y<0||Y>=h-1)continue
   const k=4*(Math.floor(X)+Math.floor(Y)*w),fx=X%1,fy=Y%1
   const strength=P[j+5]*gain*(1-q*q)
   for(let z=0;z<4;z++){
    const addr=k+(z%2+(z>1?w:0))*4
    const m=strength*(z%2?fx:1-fx)*(z>1?fy:1-fy)*255
    d[addr]+=P[j+2]*m;d[addr+1]+=P[j+3]*m;d[addr+2]+=P[j+4]*m;d[addr+3]=255
   }
  }
  c.putImageData(field,0,0)
  if(view==='paths'){
   c.fillStyle='#03081770';c.fillRect(0,0,w,h)
   c.lineWidth=Math.max(.85,w/1050)
   for(let i=0;i<count;i+=311){
    const [x,y,q]=position(i,phase)
    if(!q||Math.abs(q)>.96)continue
    c.beginPath();let n=0
    for(let j=18;j>=0;j--){
     const [u,v,m]=position(i,phase-j*.003)
     if(m*q<=0||Math.abs(m)>.96)continue
     c.lineTo(left+u*sw,top+v*sh);n++
    }
    if(n<2)continue
    c.strokeStyle=q>0?'#efb358be':'#88dfffcb';c.stroke()
    c.fillStyle='#fff0c9';c.fillRect(left+x*sw-1,top+y*sh-1,2,2)
   }
  }
 }
 draw.count=count
 // Compare exact addresses for the same six instants as the independent image tracker.
 draw.census=(times,W,H)=>{
  const [sx,sy,l,b]=frame(W,H)
  let present=0,moving=0
  grains:for(let i=0;i<count;i++){
   let first,last,side=0
   for(const t of times){
    const [u,v,q]=position(i,t/12),x=l+sx*u,y=b+sy*v
    if(x<0||x>=W-1||y<0||y>=H-1||Math.abs(q)>.96||side*q<0)continue grains
    if(q)side=q
    last=[x,y];first??=last
   }
   present++
   if(Math.max(Math.abs(first[0]-last[0]),Math.abs(first[1]-last[1]))>=2)moving++
  }
  return {present,moving}
 }
 return draw
}
// @end
function arcExample(canvas,image,T,id,small=false){
 if(id==='pigment'||id==='release'||id==='hold')return arcImprint(canvas,image,T,small?270:640,id==='hold')
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const K=2*Math.PI,{sin,cos,exp,pow,abs,sqrt}=Math
 const f=i=>{const n=sin(i*234.23+14.1)*89723.43;return n-Math.floor(n)}
 const ice='#7cbfec',silver='#c4e7fa',gold='#f0ad61',red='#c94f36',ink='#050a11'
 const ramp=c.createLinearGradient(0,0,900,0)
 ;['#325d96','#81ccff','#f0ebda','#f8b96d','#b14b34'].forEach((col,i)=>ramp.addColorStop(i/4,col))
 const layer=(color,alpha=1)=>{c.fillStyle=c.strokeStyle=color;c.globalAlpha=Math.max(0,Math.min(1,alpha))}
 const line=(points,width=1)=>{c.lineWidth=width;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.stroke()}
 const path=(n,fn,size=1)=>{c.lineWidth=size;c.beginPath();for(let i=0;i<=n;i++)c.lineTo(...fn(i/n,i));c.stroke()}
 const dot=(x,y,size=1.5)=>c.fillRect(x-size/2,y-size/2,size,size)
 const glow=(x,y,r,col,alpha)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');layer(g,alpha);c.fillRect(x-r,y-r,r*2,r*2)}
 const pitch=small?6:3
 let curve,ground,etch
 let specimen,shaderLayer,shaderCanvas
 // @prepare shader
 if(id==='shader'){
  shaderCanvas=new OffscreenCanvas(small?288:864,small?160:480)
  shaderLayer=T.shader(shaderCanvas)
 }
 // @prepare bell
 if(id==='bell')specimen=(u,v)=>T.bell(2*u-1,.1+.34*v)
 // @prepare retention
 if(id==='retention')specimen=(u,v)=>T.retention(200*u*v)
 // @prepare reweight
 if(id==='reweight')specimen=(u,v)=>T.reweight(.12*v,.14+.86*u)
 // @prepare fade
 if(id==='fade')specimen=(u,v)=>T.fade((u-.15)*2*v)
 // @prepare edge
 if(id==='edge')specimen=(u,v)=>T.edge(u,v*.5,1,1)*2
 // @prepare seed
 if(id==='seed')specimen=(u,v)=>T.seed(T.seed(Math.floor(u*280)+Math.floor(v*80)))/4294967296
 // @prepare distance
 if(id==='distance')specimen=(u,v)=>T.distance([[0,0],[u,v*.4],[u,.6*u]])*.61
 // @prepare taper
 if(id==='taper')specimen=(u,v)=>T.taper(u)*v
 // @prepare volume
 if(id==='volume')specimen=(u,v)=>T.volume(v,.8+u*3.2)*.82
 // @prepare decay
 if(id==='decay')specimen=(u,v)=>T.decay(u,7,1+5*v)
 // @prepare fall
 if(id==='fall')specimen=(u,v)=>T.fall(0,v,1,u)*.63
 // @prepare curvature
 if(id==='curvature')specimen=(u,v)=>T.curvature(1,.3,(u-.5)*3*v)*.51
 // @prepare meridianwave
 if(id==='meridianwave')specimen=(u,v)=>.5+.44*sin(T.meridianwave(u*2,v*108))
 // @prepare threadsample
 if(id==='threadsample')specimen=(u,v)=>T.threadsample(v*.6,1-v*.3,u)
 // @prepare normal
 if(id==='normal')specimen=(u,v)=>.5+.44*T.normal([u-.5,.01+v*.3,0,0])[0]
 // @prepare qblend
 if(id==='qblend')specimen=(u,v)=>.5+.49*T.qblend([0,1,0,0],[sin(v*3),cos(v*3),0,0],u)[0]
 // @prepare spin
 if(id==='spin')specimen=(u,v)=>.5+.42*T.spin(v,0,K*u)[1]
 // @prepare wrap
 if(id==='wrap')specimen=(u,v)=>.5+T.wrap(u*(1+4*v))
 // @prepare strain
 if(id==='strain')specimen=(u,v)=>T.strain(u,.07+.5*v)
 // @prepare photonstep
 if(id==='photonstep')specimen=(u,v)=>.34+2*T.photonstep(u*v*.5)
 // @prepare plume
 if(id==='plume')specimen=(u,v)=>T.plume(u*.12,v,1-v)
 // @prepare bearing
 if(id==='bearing')specimen=(u,v)=>.5+T.bearing(u-.5,v-.52)
 // @prepare slope
 if(id==='slope')specimen=(u,v)=>.5+.38*T.slope(sin(K*u-v),sin(K*u+v),1)
 // @prepare laplace
 if(id==='laplace')specimen=(u,v)=>.5+.12*T.laplace(sin(19*u),0,0,v,v)
 // @prepare photon
 if(id==='photon')specimen=T.photon(264,256)
 // @prepare capillary
 if(id==='capillary')specimen=T.capillary(6)
 // @prepare sprout
 if(id==='sprout')specimen=T.sprout(450,476,122,-Math.PI/2,9,19)
 // @prepare samplegrid
 if(id==='samplegrid')specimen=Float32Array.from({length:22*14},(_,i)=>f(i+37))
 // @prepare reach thin
 if(id==='reach'||id==='thin'){
  const W=360,H=200,cv=new OffscreenCanvas(W,H),g=cv.getContext('2d')
  g.strokeStyle='white';g.lineWidth=4;g.lineJoin=g.lineCap='round'
  for(let k=0;k<24;k++){
   const y=12+7.5*k
   g.beginPath();g.moveTo(22,100);g.lineTo(68,100);g.lineTo(90+f(k)*45,y)
   g.lineTo(185+f(k+5)*55,y);g.lineTo(248,y+10*sin(k));g.lineTo(290+50*f(k+7),y+10*sin(k));g.stroke()
  }
  const rgba=g.getImageData(0,0,W,H).data,mask=Uint8Array.from({length:W*H},(_,i)=>+(rgba[4*i+3]>125))
  const m=T.thin(mask,W,H),dist=id==='reach'?T.reach(m,W,H,[m.indexOf(1,99*W)]):null
  specimen=[mask,m,dist]
 }
 // @prepare runoff
 if(id==='runoff'){
  const W=100,H=50
  let bed=Float32Array.from({length:W*H},(_,i)=>{
   const x=i%W,y=Math.floor(i/W)
   return 2-x*.016+.012*abs(y-25-8*sin(x*.113))+.072*cos(y*.69+x*.12)+.045*f(i)
  }),water=Float32Array.from(bed,(_,i)=>3*exp(-((i%W-11)**2+(Math.floor(i/W)-25)**2)/60))
  specimen=[]
  for(let i=0;i<196;i++){
   specimen.push([bed,water])
   ;[bed,water]=T.runoff(bed,water,W,H,.19,.037)
  }
 }
 // @prepare moonshade
 if(id==='moonshade'){
  const W=252,H=140
  specimen=Float32Array.from({length:W*H},(_,i)=>{
   const x=i%W,y=Math.floor(i/W)
   let v=T.octaves(x*6,y*6)*13+.7*f(i)
   for(let k=0;k<18;k++){
    const r=(k===0?28:2+13*f(k+4)),d=Math.hypot(x-(k?224*f(k+5):140),y-(k?134*f(k+8):74))/r
    v+=r*(.24*exp(-(((d-1)*5)**2))-.24*exp(-d*d*2))
   }
   return v
  })
 }
 // @prepare storm
 if(id==='storm'){
  specimen=Float32Array.from({length:11*128*70},(_,i)=>{
   const x=i%128,y=Math.floor(i/128)%70,z=Math.floor(i/8960)
   return Math.max(0,T.octaves(x*6+z*14,y*7,z*100+8)-.33-.00032*(y-37+9*cos(x*.078))**2)*2.6
  })
 }
 // @prepare flight
 if(id==='flight')curve=T.flight([130,28],[950,155],[-15,334],[763,480])
 // @prepare lift
 if(id==='lift'){
  const tex=new OffscreenCanvas(450,250),g=tex.getContext('2d'),mask=new Uint8Array(450*250)
  g.fillStyle=ink;g.fillRect(0,0,450,250)
  for(let j=0;j<12000;j++){g.fillStyle='rgba(97,172,215,'+(.1+.6*f(j+4))+')';g.fillRect(f(j)*450,f(j+9)*250,.9,.9)}
  for(let x=0;x<450;x++){
   const y=125+40*sin(x*.019)
   g.fillStyle='#fac480';g.fillRect(x,y-2,1,4)
   for(let b=-4;b<=4;b++)mask[(Math.round(y)+b)*450+x]=1
  }
  const data=g.getImageData(0,0,450,250)
  const {clean}=T.lift(data.data,450,250,mask)
  data.data.set(clean);g.putImageData(data,0,0);ground=tex
 }
 // @prepare tangent
 if(id==='tangent'){
  const tex=new OffscreenCanvas(360,540),g=tex.getContext('2d')
  g.drawImage(image,0,0,360,540)
  const raw=g.getImageData(0,0,360,540).data
  const Y=Float32Array.from({length:360*540},(_,i)=>.3*raw[4*i]+.5*raw[4*i+1]+.2*raw[4*i+2])
  etch=[]
  for(let y=69;y<284;y+=2)for(let x=0;x<360;x+=2){
   const [u,v,m]=T.tangent(Y,360,540,x,y)
   if(m>25)etch.push([x*2.5,(y-82)*2.5,u*5,v*5,m/155])
  }
 }
 // @end
 return seconds=>{
  const t=seconds,p=(t/12)%1,a=K*p
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';layer(ink);c.fillRect(0,0,w,h)
  const scale=Math.min(w/900,h/500)
  c.setTransform(scale,0,0,scale,(w-900*scale)/2,(h-500*scale)/2)
  c.globalCompositeOperation='lighter'
  // @scene bell retention reweight fade edge seed distance taper volume decay fall curvature meridianwave threadsample normal qblend spin wrap strain photonstep plume bearing slope laplace
  if(typeof specimen==='function'){
   const sweep=(1-cos(a))*.5
   const response=Array.from({length:24},(_,j)=>specimen(sweep,.05+.95*j/23))
   for(let j=0;j<24;j++){
    const v=.05+.95*j/23
    const xy=u=>[64+772*u,407-302*specimen(u,v)+28*(.5-v)]
    layer(j%5?ice:silver,.12+.46*v)
    path(248,xy,j%5?.91:1.25)
    const q=[64+772*sweep,407-302*response[j]+28*(.5-v)]
    layer(gold,.96);dot(...q,3.32)
    if(j===23)glow(...q,31,gold,.73)
   }
   layer(gold,.44);line([[64+772*sweep,54],[64+772*sweep,448]])
   layer(ice,.27);line([[62,449],[840,449]])
   for(let j=0;j<65;j++){const x=64+j*772/64;line([[x,449],[x,j%8?454:460]])}
  }
  // @scene swath odds entropy survey contours squall
  if(['swath','odds','entropy','survey','contours','squall'].includes(id)){
   const N=small?115:215,M=small?46:85
   const hills=(x,y)=>.13*sin(x*11+y*5)+.12*cos(y*10-x*5)+.38*exp(-((x-.67)**2+(y-.35)**2)*18)
   const detail=(x,y)=>.034*sin(34*x+25*y)+.013*cos(95*x-61*y)+.007*sin(154*x+y*37)
   const scan=.5-.68*cos(a),rain=id==='squall'
   for(let j=0;j<M;j++){
    const y=j/M
    for(let i=0;i<N;i++){
     const x=i/N,z=hills(x,y),d=detail(x,y),key=i+j*N
     const r=(x-scan)**2/.031+(y-.5)**2/.33
     let h=z+d,tone=0
     if(id==='swath')tone=T.swath(x-scan,y-.5,.19,.57)
     if(id==='contours'){h=T.contours(z,d*2.7,(scan-x)*8);tone=exp(-80*abs(scan-x))}
     if(id==='odds'||id==='entropy'||id==='survey'){
      const evidence=[],high=h>.1
      for(let k=0;k<5;k++){
       const q=(x+.1+.06*k)/1.45
       if(q>scan)continue
       const error=.1+.27*abs(y-.5)
       evidence.push([high!==(f(key*9+k)<error),error])
      }
      if(id==='survey'){
       const [estimate,uncertainty]=T.survey(evidence,T.odds,T.entropy)
       tone=(estimate-.5)*2*(1-.45*uncertainty)
      }else if(id==='odds'){
       let state=0
       for(const [bit,e]of evidence)state=T.odds(state,bit,e)
       tone=Math.tanh(state*.38)
      }else tone=1-T.entropy(.5+.48*cos(13*x-2*a+4*y)*exp(-r*.22))
     }
     const X=80+635*x+102*y,Y=(rain?286:126)+(rain?152:267)*y-133*h
     layer(tone>0?gold:ice,.13+.76*abs(tone)+.14*f(key))
     dot(X,Y,small?2.5:1.58)
     if(rain&&f(key)>.982){
      const v=(4*p+f(key+2))%1
      const pt=z=>T.squall(X,72+35*sin(8*x-a),Y,z,55)
      layer(silver,.43*v);line([pt(v),pt(Math.min(1,v+.045))],1.3)
      if(v>.95)glow(X,Y,7,ice,.68)
     }
    }
   }
  }
  // @scene watershed
  if(id==='watershed'){
   const h=(x,y)=>1-y+.043*sin(x*39+2*sin(y*7))+.034*sin(x*22+y*7)+.01*cos(115*x+y*11)
   for(let j=0;j<130;j++){
    const pt=(x,y)=>[60+x*780,30+y*416+16*h(x,y)]
    let x=(j+.5)/130,y=0
    layer(ice,.14)
    const points=[pt(x,y)]
    for(let i=0;i<180&&y<1;i++){[x,y]=T.watershed(x,y,h,.009);points.push(pt(x,y))}
    line(points,.82)
    const loc=(2*p+f(j))%1
    layer(j%5?silver:gold,.82*sin(Math.PI*loc));dot(...points[Math.floor(loc*points.length)],2.5)
   }
  }
  // @scene incidence sunbeam halation penumbrafall
  if(['incidence','sunbeam','halation','penumbrafall'].includes(id)){
   const pitch=small?6:3.6,lamp=.5+.22*sin(a)
   for(let y=28;y<474;y+=pitch)for(let x=56;x<840;x+=pitch){
    const u=x/900,v=y/500,dx=(x-450)/198,dy=(y-250)/198,r=Math.hypot(dx,dy)
    let e=0
    if(id==='incidence'&&r<1)e=T.incidence(dx+.067*sin(61*dy+12*dx),dy,Math.sqrt(1-r*r),a)
    if(id==='sunbeam')e=T.sunbeam(u,v,lamp,.65)*exp(-1.65*Math.hypot((u-lamp)*1.8,v))/(.82+abs(u-lamp))
    if(id==='halation')for(let j=0;j<9;j++)e+=T.halation(Math.hypot(dx-.83*cos(a+j*.69),dy-.59*sin(2*a+j*1.38))*3.1,1.7)
    if(id==='penumbrafall'&&r<1)e=T.penumbrafall(Math.hypot(dx-1.58*cos(a),dy+.24),.82,.12)*(.24+.76*(1-r*r)**.36)
    layer(e>.56?gold:ice,Math.min(1,e*(.6+.42*f(x+3*y))));dot(x,y,pitch*.8)
   }
   if(id==='sunbeam')glow(900*lamp,38,52,gold,.9)
  }
  // @scene bary
  if(id==='bary'){
   const P=[135,406],Q=[804,383],R=[430+80*cos(a),52]
   for(let j=0;j<4800;j++){
    const x=135+670*f(j),y=52+355*f(j+7894),w=T.bary(x,y,P,Q,R)
    if(!w||Math.min(...w)<0)continue
    const k=w.indexOf(Math.max(...w))
    layer([gold,ice,silver][k],.03+.76*(.5+.5*sin(32*(w[k]-p))));dot(x,y,2)
   }
   layer(ice,.58);line([P,Q,R,P])
  }
  // @scene depthcast
  if(id==='depthcast'){
   const N=small?152:278
   for(let j=0;j<68;j++){
    const row=new Float32Array(N).fill(-Infinity)
    for(let i=0;i<N*2;i++){
     const x=i/N-1
     T.depthcast(x,.31*cos(9*x+.05*j)+.1*cos(23*x-.2*j),.8*cos(a),row)
    }
    for(let i=0;i<N;i++)if(Number.isFinite(row[i])){
     layer(row[i]>.25?gold:ice,.47);dot(100+686*i/N+j,125+3.76*j-132*row[i],1.48)
    }
   }
  }
  // @scene morph twist reflector loft maquette
  if(['morph','twist','reflector','loft','maquette'].includes(id)){
   const angle=.92*sin(a),S=sin(angle),C=cos(angle),lift=.5-.5*cos(a)
   const section=[.52,.62,.5,.23,.19,.35,.32,.26,.27,.12]
   const at=(u,v)=>{
    let X,Y,Z
    if(id==='reflector'){
     const [x,y,z]=T.reflector(.98*v,K*u)
     X=x;Y=y-.21+z*(.33+.23*S);Z=z
    }else if(id==='twist'){
     ;[X,Y,Z]=T.twist([.47*cos(K*u),2*v-1,.29*sin(K*u)],[0,1,.12],(v-.5)*4.2*S)
    }else if(id==='loft'){
     ;[X,Y,Z]=T.loft(v,K*u,section);X*=1+.11*cos(K*u*7+a)
    }else if(id==='maquette'){
     const width=Math.sqrt(Math.max(0,1-(2*v-1)**2))*(.43+.13*sin(v*8))
     ;[X,Y,Z]=T.maquette(cos(u*K),2*v-1,width,.93*width,sin(u*K)<0)
    }else{
     X=2*u-1;Y=2*v-1;Z=T.morph(X,Y,lift);Y+=Z*.45
    }
    const q=id==='reflector'?340:id==='morph'?218:198
    return [450+q*(id==='reflector'?X:X*C+Z*S),260-q*(Y+.11*Z)]
   }
   for(let k=0;k<=50;k++){
    layer(k%10?ice:gold,k%10?.38:.86);path(92,u=>at(u,k/50),1.05)
    layer(silver,.21);path(75,v=>at(k/50,v),.85)
   }
  }
  // @scene carrier shader
  if(id==='carrier'||id==='shader'){
   const [u,v]=T.carrier(p)
   for(let j=-21;j<=21;j++){
    layer(j?ice:gold,j?.21:.91)
    path(120,x=>[900*x,500*v+j*8+40*sin((x-u)*12+j*.14)],1.28)
   }
   layer(gold,.7);line([[900*u,35],[900*u,465]])
   if(shaderLayer){
    shaderLayer(u,v,a*3)
    c.drawImage(shaderCanvas,0,0,900,500)
   }else glow(900*u,500*v,88,ice,.74)
   dot(900*u,500*v,4)
  }
  // @scene arches
  if(id==='arches'){
   for(let j=0;j<168;j++){
    const s=f(j+3),phase=p*(j%3+1),x=419+105*f(j+1),r=154+91*s
    layer(j%5?ice:gold,.12+.16*f(j+4))
    path(118,u=>{
     const [dx,dy,b]=T.arches(u,phase,.75+.7*s,-.18+.15*s,.45*j)
     const X=x+dx*r,Y=414-r*dy
     if(b>.95)dot(X,Y,1.4)
     return [X,Y]
    },.66)
   }
   for(const x of [253,673])glow(x,415,127,ice,.38)
  }
  // @scene corona
  if(id==='corona'){
   for(let i=0;i<1100;i++){
    const u=i/1100-.5,x=450+917*u,y=293+460*u*u
    const ray=.5+.5*cos(58*u+2*a+4*sin(27*u-a)),haze=.5+.5*sin(22*u+a)
    const jet=f(i)*(.5+.5*sin(a*(i%4+1)+i*5))
    for(let j=0;j<52;j++){
     const z=j/289,L=T.corona(z,ray,haze,jet)
     if(L<.004)break
     layer(i%13?ice:gold,Math.min(.88,L*.36));dot(x+u*j*3+6*sin(a+51*u+j*.1),y-j*5,2.2)
    }
   }
   layer(silver,.78);path(360,u=>[u*900,293+460*(u-.5)**2],1)
  }
  // @scene penumbra
  if(id==='penumbra'){
   for(let j=0;j<710;j++){
    const q=K*j/710,x=cos(q),y=sin(q)
    for(let i=0;i<57;i++){
     const r=71+4*i+13*sin(5*q)+9*cos(13*q)
     const [u,v]=T.penumbra(x*r,y*r,32*p*4,.8*sin(4*q+i*.1+a))
     const L=(.5+.5*cos(v*K+2*sin(u*K*7)))**2
     layer(j%5?gold:ice,f(j)*(.12+.84*L)*sin(Math.PI*i/57))
     dot(450+x*r*1.34,250+y*r*.93,2.1)
    }
   }
  }
  // @scene veil
  if(id==='veil'){
   const age=4.85*p
   for(let j=1;j<94;j++){
    const r=6+j*.96
    for(let i=0;i<225;i++){
     const u=K*i/225,x=r*cos(u),y=r*sin(u)
     if(abs(y)>(1-(x/107)**2)*47)continue
     const q=T.veil(x,y,age)
     layer(j<36?ice:gold,q*(j%5?.22:.79)*(.55+.44*sin(u*21+j*.117)))
     dot(450+x*3.7,236+y*3.7,1.92)
    }
   }
   for(const side of [-1,1]){
    layer(ice,.65);path(144,u=>[54+792*u,236+side*173*4*u*(1-u)],1.1)
   }
   glow(450,351,100,ice,.6*T.veil(0,32,age))
  }
  // @scene bead
  if(id==='bead'){
   for(let i=0;i<7;i++){
    const q=(p+i/7)%1,center=q*101
    const [v,b]=T.bead(5.24,.66*q,center)
    const X=118+i*112,Y=-105+710*q*q
    for(let j=-18;j<=18;j++){
     layer(j%4?red:gold,.78)
     path(68,u=>[X+8.9*b*sqrt(1-(j/18)**2)*cos(u*K),Y+8.9*v*(j/18+sin(u*K)*.044)],.96)
    }
    glow(X,Y,87,red,.18)
   }
  }
  // @scene pressure
  if(id==='pressure'){
   const base=Float64Array.from({length:210},(_,i)=>12*sqrt(Math.max(0,1-((i-89)/120)**2))*(1-.44*i/210))
   const radius=T.pressure(base,.13,a/2)
   for(let j=0;j<radius.length;j++){
    const r=radius[j],delta=r-base[j],Y=58+1.86*j
    layer(delta>0?gold:red,.17+.72*abs(delta))
    path(100,u=>[450+13*r*cos(K*u),Y+5.5*r*sin(K*u)],1.14)
    layer(silver,.46);dot(450-13*r,Y,1.48)
   }
  }
  // @scene carry
  if(id==='carry'){
   for(let i=0;i<85;i++){
    const y=140+13*i
    layer(ramp,.19+.45*f(i))
    path(236,u=>{
     const [x,z]=T.carry(896*u,y,.48*(1-cos(a)),a)
     return [111+x*.73,(z-180)*.55]
    },.85)
   }
  }
  // @scene reserve
  if(id==='reserve'){
   for(let j=0;j<16500;j++){
    const s=j%2?1:-1
    const [x,y,q]=T.reserve(1260*f(j+31),f(j),s,p)
    layer(s<0?ice:gold,q*(.38+.62*f(j+4)))
    dot(450+.264*(x-436),85+.265*y,1.3)
   }
  }
  // @scene photon
  if(id==='photon'){
   const cx=450,cy=250,scale=31
   glow(cx,cy,227,'#274990',.37)
   for(let i=34;i<175;i+=2){
    const escaped=specimen[255*264+i]>0
    layer(escaped?ice:gold,.34+.21*cos(a+i*.25))
    c.beginPath()
    for(let j=1;j<255;j++){
     const u=specimen[j*264+i];if(u<=0)break
     const theta=j*3*Math.PI/254,r=scale/u
     const x=cx-r*cos(theta),y=cy+r*sin(theta)*(i%4?-1:1)
     c.lineTo(x,y)
     if(abs(j/254-((p*2+f(i))%1))<.004)dot(x,y,3.4)
     if(u>=.5)break
    }
    c.lineWidth=.75;c.stroke()
   }
   layer('#ffcb8e',.86);path(190,u=>[cx+62*sin(u*K),cy+62*cos(u*K)],1)
   glow(cx,cy,59,'#090b17',.4)
  }
  // @scene capillary
  if(id==='capillary'){
   const {out,breaks,g,dz}=specimen
   // Slow the physical samples near the recorded pinch, keeping the clock reversible.
   const sec=2.97+1.61*p,frame=out[Math.floor(sec*120)]
   const X=450
   glow(450,117,182,red,.12)
   for(let i=0;i<22;i++){
    const r=58+i*12
    layer(ice,.14+.06*sin(i*.4+a));path(140,u=>[X+r*cos(K*u),18+r*.26*sin(K*u)])
   }
   for(let j=0;j<frame.length-1;j++){
    const r=13*sqrt(frame[j]),y=34+j*dz*13
    if(r<.2)continue
    const R=13*sqrt(frame[j+1])
    for(let side=-1;side<=1;side+=2){
     layer(side<0?gold:red,.92);line([[X+side*r,y],[X+side*R,y+10.4]],1.7)
    }
    layer(red,.36);path(50,u=>[X+r*cos(K*u),y+r*.16*sin(K*u)],1.2)
   }
   for(const b of breaks){
    const dt=sec-b.k/720
    if(dt<0)continue
    const yy=34+13*(b.z+dt*(b.speed+g*dt*.5)),R=b.R*13
    if(yy>520)continue
    glow(X,yy,R*2.4,'#bd221a',.46)
    for(let i=-16;i<=16;i++){
     layer(i<0?gold:red,.73)
     path(52,u=>[X+R*sqrt(1-(i/16)**2)*cos(K*u),yy+R*(i*.068+sin(K*u)*.09)],1.1)
    }
   }
  }
  // @scene samplegrid
  if(id==='samplegrid'){
   for(let j=0;j<86;j++){
    layer(ramp,.25+.42*j/86)
    path(210,u=>[50+800*u,78+j*4.41-93*(T.samplegrid(specimen,22,14,u*20+.5+.5*cos(a),j*.14+.5+.5*sin(a))-.5)])
   }
   glow(450+290*sin(a),250,65,gold,.65);layer(gold);dot(450+290*sin(a),250,6)
  }
  // @scene octaves
  if(id==='octaves'){
   for(let j=0;j<51;j++){
    layer(ramp,.26+.6*(sin(j*.13+a)**4))
    path(280,u=>[u*910,50+j*8+175*(T.octaves(800*u+40*cos(a),j*3+39*sin(a))-.5)],.88)
   }
  }
  // @scene phase dial project
  if(id==='phase'||id==='dial'||id==='project'){
   const n=id==='dial'?4:14
   for(let j=0;j<n;j++){
    const r=50+j*145/(n-1)
    const at=q=>id==='project'?T.project(q,1.75*r,.33,.8*sin(a+j*.17)):[r*cos(q),r*sin(q)]
    const point=q=>{const [x,y]=at(q);return [450+x,250+y]}
    layer(j%3?ice:gold,.56);path(180,u=>point(K*u),.86)
    if(id==='dial'){
     for(const [x,y,t,g] of T.dial(450,250,r,p*(j%2?-1:1),12+j*6)){
      layer(j%2?gold:ice,.5+g*.5)
      path(4,u=>[x+8*sin(K*u),y+8*cos(K*u)],1.3)
      line([[x,y],[x+14*cos(t),y+14*sin(t)]],1.7)
      glow(x,y,22,gold,g*.95)
     }
    }else{
     const q=id==='phase'?T.phase(p,j+1):a*2+j*.77,P=point(q)
     if(id==='phase'){layer(ice,.23);line([[450,250],P])}
     glow(...P,25,gold,.63);layer(silver,.96);dot(...P,5)
    }
   }
  }
  // @scene ridge
  if(id==='ridge'){
   for(let i=0;i<108;i++){
    const x=42+i*7.6,ideal=250+98*sin(.011*x+a)+36*cos(.026*x-2*a)
    const at=y=>exp(-(((y-ideal)/28)**2)),y=30*Math.round(ideal/30)
    for(let j=45;j<=455;j+=30){layer(ice,.08+.52*at(j-15));dot(x,j-15,5)}
    const [sub,strength]=T.ridge(at(y-30),at(y),at(y+30))
    layer(ice,.67);dot(x,y,4.5);layer(gold,strength);dot(x,y+sub*30,5.2)
   }
  }
  // @scene footprint
  if(id==='footprint'){
   const px=1.2+1.05*sin(a)
   for(let i=0;i<3400;i++){
    const u=f(i)*2-1,x=450+u*169*px,y=px*(16*sin(10*u+a)+28*(f(i+1)-.5))
    const [d,g]=T.footprint(px)
    layer(ice,.16);dot(x,145+y,d)
    layer(gold,g*.16);dot(x,355+y,d)
   }
  }
  // @scene junction
  if(id==='junction'){
   const points=[]
   for(let i=0;i<71;i++){
    const x=42+11.55*i,y=346+36*cos(x*.021)+51*f(i)
    layer(ice,.48);line([[x,y],[x,490]]);dot(x,y,3);points.push([x,y])
   }
   for(let i=0;i<12;i++){
    const x=450+343*cos(a+i*.31),y=195+70*sin(a+i*.31)
    layer(gold,.88);line([[x,14],[x,y]]);dot(x,y,4)
    const q=T.junction(points,x,y,187)
    if(!q)continue
    layer(silver,.78);path(24,u=>[x*(1-u)+q[0]*u+sin(u*Math.PI)*12*(f(i+Math.floor(u*24))-.5),y+(q[1]-y)*u],1.25)
    glow(...q,35,gold,.56)
   }
  }
  // @scene tower
  if(id==='tower'){
   for(let i=0;i<192;i++){
    const theta=i*K/192
    layer(i%5?ice:gold,.22)
    path(110,u=>{
     const r=.02*exp(u*3.9)
     const [x,y,s]=T.tower(.5371+r*cos(theta),.31445+r*sin(theta),p)
     if(s>.43)dot(900*x,500*y,3+s*3)
     return [900*x,500*y]
    })
   }
   glow(483,157,62,gold,.76)
  }
  // @scene exchange
  if(id==='exchange'){
   for(let i=0;i<9200;i++){
    const angle=K*f(i),r=97+75*f(i+207)+23*cos(6*angle)
    const home=[450+r*cos(angle),250+r*sin(angle)]
    const s=f(i+111),[x,y,dir,k]=T.exchange(home,[1030+f(i)*320,150+190*s],[100+s*700,-80-f(i)*294],p,.31*s)
    layer(dir>0?gold:ice,.33+.54*f(i+1))
    dot(x+85*sin(k*Math.PI*2)*cos(angle),y+73*sin(k*Math.PI*2)*sin(angle),1.7)
   }
  }
  // @scene reach thin
  if(id==='reach'||id==='thin'){
   const [mask,m,dist]=specimen
   layer(ice,.16)
   for(let i=0;i<mask.length;i++)if(mask[i])dot((i%360)*2.5,Math.floor(i/360)*2.5,2.35)
   for(let i=0;i<m.length;i++)if(m[i]){
    const x=(i%360)*2.5,y=Math.floor(i/360)*2.5
    if(dist&&dist[i]<0)continue
    const d=dist?dist[i]*2.5:x,l=exp(-(((d-1000*p)/80)**2))
    layer(dist?gold:silver,.34+.66*l);dot(x,y,1.5+2.1*l)
   }
  }
  // @scene runoff
  if(id==='runoff'){
   const [bed,water]=specimen[Math.floor(195*(1-cos(a))*.5)]
   for(let j=0;j<50;j++){
    layer(ramp,.4)
    path(99,(_,i)=>{
     const k=j*100+i,x=40+i*8.15,y=121+j*5.8-(bed[k]-1.5)*95
     return [x,y]
    },1)
    for(let i=0;i<100;i++){
     const k=j*100+i,v=water[k],x=40+i*8.15,y=121+j*5.8-(bed[k]-1.5)*95
     if(v>.005){layer(ice,Math.min(1,v*3));line([[x,y],[x,y-32*v]],3);layer(silver,.86);dot(x,y-32*v,3)}
    }
   }
  }
  // @scene sprout
  if(id==='sprout'){
   for(const [x,y,X,Y,k] of specimen){
    const u=Math.max(0,Math.min(1,10*(.5-.5*cos(a))-k))
    if(!u)continue
    const end=[x+u*(X-x),y+u*(Y-y)]
    layer(k>5?gold:ice,.79);line([[x,y],end],Math.max(.7,4-k*.47))
    if(k>5||u<1)dot(...end,2.5)
   }
  }
  // @scene skin
  if(id==='skin'){
   const I=[0,0,0,1,0,0,0,0],q=.55*sin(a)
   const bone=[0,0,sin(q),cos(q),0,0,0,0]
   for(let i=0;i<=58;i++){
    const u=i/58,x=(u-.5)*540,b=Math.min(1,Math.max(0,(u-.31)/.38)),m=b*b*(3-2*b)
    layer(i%6?ice:gold,i%6?.54:.99)
    path(50,s=>{
     const r=41+16*cos(u*13)
     const [X,Y,Z]=T.skin([x,r*sin(K*s),r*cos(K*s)],[I,bone],[1-m,m])
     return [451+X+.48*Z,250+Y*.74]
    },i%6?.87:1.7)
   }
  }
  // @scene moonshade
  if(id==='moonshade'){
   const W=252,H=140,dx=cos(a),dy=sin(a)
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=x+y*W,s=T.moonshade(specimen,W,H,x,y,dx,dy,.29)
    const n=(specimen[i-1]-specimen[i+1])*dx+(specimen[i-W]-specimen[i+W])*dy
    layer(n>0?'#ffcd8b':'#6ba6df',.045+.68*s*(.38+.33*n))
    dot(x*3.58,y*3.58,3.45)
   }
  }
  // @scene storm
  if(id==='storm'){
   const d=[],powers=[]
   for(let i=0;i<8960;i++){
    const x=i%128,y=Math.floor(i/128),q=exp(-(((x-66-28*cos(a))**2+(y-33)**2)/120))
    for(let k=0;k<11;k++){
     d[k]=specimen[i+k*8960]
     powers[k]=.14+.23*k/11+q*exp(-(((k-5-3*sin(a))/2)**2))*4
    }
    const [L,tr]=T.storm(d,powers)
    layer(ice,L);dot(x*7.1,y*7.15,7.04)
    if(q>.003){layer(gold,q*(.28+.24*cos(a*5))*(1-tr));dot(x*7.1,y*7.15,6.99)}
   }
  }
  // @scene tangent
  if(id==='tangent'){
   for(const [x,y,u,v,m]of etch){
    layer(ramp,m*(.72+.29*cos(2*a+x*.012+y*.01)));line([[x-u,y-v],[x+u,y+v]],.83)
   }
  }
  // @scene lift
  if(id==='lift'){
   c.drawImage(ground,0,0,900,500)
   for(let i=0;i<6400;i++){
    const u=f(i),s=f(i+5),v=(1-cos(a))*.5
    layer(ramp,.35+.5*s);dot(u*900+v*sin(42*s)*19,250+80*sin(8.55*u)+v*(121*cos(10*u+a)+46*(s-.5)),1.4)
   }
  }
  // @scene register
  if(id==='register'){
   const dest=[240,272+28*sin(a),660,215+38*cos(a)]
   const at=(x,y)=>T.register(x,y,[0,0,1,0],dest)
   for(let j=-14;j<=14;j++){
    layer(ramp,.8-abs(j)*.035);path(90,u=>at(u,sin(u*Math.PI)*.016*j))
   }
   for(let j=1;j<=24;j++){layer(ice,.66);path(96,u=>at(.5+.007*j*cos(K*u),.007*j*sin(K*u)))}
   for(const u of [0,1]){const [x,y]=at(u,0);glow(x,y,56,gold,.6);layer(gold);dot(x,y,7)}
  }
  // @scene gyre dust jet parallax twinkle
  if(id==='gyre'||id==='dust'||id==='jet'||id==='parallax'||id==='twinkle'){
   const n=small?4100:8200
   for(let i=1;i<=n;i++){
    let u=f(i)-.5,v=f(i+914)-.5,s=f(i+31),x=u,y=v*.56,power=.32+.65*s,size=1.2+s
    if(id==='gyre'){
     y=.19*sin(8*u)+v*.19
     ;[x,y]=T.gyre(u,y,-.18,-.1,.14,3.8+2*sin(a))
     ;[x,y]=T.gyre(x,y,.19,.09,.16,-4.8+2*cos(a))
    }else if(id==='dust'){
     const r=.435*sqrt(i/n)
     ;[x,y]=T.dust(r*cos(i*2.39996),r*sin(i*2.39996)*.42,t)
    }else if(id==='jet'){
     const z=T.jet(x,y,(p*2)%1,s);x=z[0];y=z[1];power+=z[2]*1.9
    }else if(id==='parallax'){
     const z=(s-p+1)%1+.06
     ;[x,y,size]=T.parallax(u,v*.54,z,0,.52)
     power=Math.min(1,(1.06-z)*2);size+=.35
    }else{
     power=T.twinkle(s,p);size=.75+pow(s,12)*3.1
     if(power>.8&&s>.94)glow(450+x*900,250+y*900,18,s>.985?gold:ice,.33)
    }
    layer(id==='twinkle'?(i%5?ice:gold):ramp,power)
    dot(450+x*900,250+y*900,size)
   }
   if(id==='jet')glow(450,250,65,silver,.72)
  }
  // @scene flight braid pulse
  if(id==='flight'||id==='braid'||id==='pulse'){
   for(let j=0;j<2;j++){
    for(let i=0;i<2800;i++){
     const u=i/2800,r=f(i+30*j),v=(u+p*(j?-1:1)+1)%1
     if(id==='flight'){
      const [x,y]=curve(v)
      layer(j?ice:gold,.25+.6*r);dot(x+(r-.5)*26+j*9,y+(f(i+10)-.5)*15,1.1+3*(i%148===0))
     }else if(id==='braid'){
      const [x,y,z]=T.braid(u,p,j)
      if(z<0&&abs(y)<.012)continue
      layer(j?ice:gold,.5+.4*z);dot(50+x*800,250+y*970+(r-.5)*22,2.3)
     }else{
      const d=1-abs(u-.5)*2,head=T.pulse(d,3*p,1.4,.016,.14)
      layer(j?ice:gold,.085+.9*head);dot(900*u,250+(j?1:-1)*sin(6*u+.14)*r*163,1.25+head*2)
     }
    }
   }
  }
  // @scene tide wakelet reflection
  if(id==='tide'||id==='wakelet'||id==='reflection'){
   const height=id==='tide'?(x,y)=>T.tide(x,y,t):(x,y)=>T.wakelet(x-.13,y,0,t%1.8)+T.wakelet(x+.18,y-.09,.42,t%1.8)
   if(id==='reflection'){
    const sea=(x,y)=>.003*T.tide(x*.8,y,t)+.0014*sin(x*66+y*113-3*a)
    for(let j=0;j<32;j++){
     const x=f(j),power=.44+.32*cos(j+2*a);glow(900*x,143,25,j%3?gold:ice,power*.45);layer(j%3?gold:ice,power);dot(900*x,143,4)
    }
    glow(520,86,84,gold,.44);layer('#ffe5ac');c.beginPath();c.arc(520,86,39,0,K);c.fill()
    for(let j=0;j<104;j++)for(let i=0;i<310;i++){
     const x=i/310,y=j/167,[u,v]=T.reflection(x,y,sea,.001,.35)
     const light=exp(-(((u-.577)/.044)**2)-(((v+.09)/.13)**2))
     layer(light>.1?gold:ice,light+.031+.21*pow(abs(sin(49*u+v*6)),12));dot(i*2.91,151+j*3.45,2.7)
    }
   }else for(let j=-47;j<=47;j++){
    layer(ramp,.88-abs(j)*.014)
    path(208,u=>[450+(u-.5)*(790+j*5),250+j*4.1-126*height(u-.5,j/80)],1.02)
   }
  }
  // @scene neck
  if(id==='neck'){
   for(let j=0;j<200;j++){
    const v=j/200,r=T.neck(v,(3*p)%1)
    layer(j<85?'#f24929':'#fa7748',.42)
    path(56,u=>[450+600*r*cos(K*u),v*512+100*r*sin(K*u)],1.16)
   }
  }
  // @scene ingress
  if(id==='ingress'){
   for(let i=1;i<10500;i++){
    const x=f(i),[edge,weight]=T.ingress(x,p),r=f(i+72)
    layer(i%7?ice:gold,.13+.76*weight)
    dot(x*900,64+360*edge+(r-.45)*155*pow(f(i+17),5),2.8-1.95*abs(r-.45))
   }
  }
  // @scene aurora relief
  if(id==='aurora'||id==='relief'){
   for(let i=0;i<1550;i++){layer(ice,.18+.55*f(i+4));dot(900*f(i),400*f(i+27),1.6)}
   if(id==='aurora')for(let i=0;i<640;i++)for(let j=0;j<55;j++){
    const l=T.aurora(i/640,j/70,p)
    layer(j>38?'#97c8ff':'#4fc3ad',l*.5);c.fillRect(i*1.41,j*7,1.4,8)
   }
   c.globalCompositeOperation='source-over'
   for(let k=0;k<6;k++){
    const y=x=>394+k*36-T.relief(x+.013*k*sin(a),k+21)*103
    layer(['#34506a','#233e58','#16283e','#102136','#0a1423','#040b13'][k])
    c.beginPath();c.moveTo(0,500)
    for(let i=0;i<=720;i++)c.lineTo(i*1.25,y(i/720))
    c.lineTo(900,500);c.fill()
    layer(ramp,.54-k*.063);path(720,u=>[u*900,y(u)],.9)
   }
  }
  // @scene filament afterglow spill
  if(['filament','afterglow','spill'].includes(id)){
   const clock=Math.floor(t*1.5),phase=(t*1.5)%1
   const main=T.filament(52,356,854,143,clock,31+clock,.075)
   if(id==='spill')for(let i=0;i<6800;i++){
    const x=f(i)*900,y=f(i+19)*500
    let field=0
    for(let j=0;j<128;j+=8)field=Math.max(field,T.spill(x,y,main[j],main[j+8],52,.15+f(i+4)*.85))
    layer(i%5?gold:ice,.04+field*(1-phase));c.fillRect(x,y,3,3+9*f(i+2))
   }
   for(let i=10;i<124;i+=4){
    const [x,y]=main[i],v=f(i+clock)
    const branch=T.filament(x,y,x+130*v,y+288*(f(i+81)-.5),clock,i+clock,.11)
    const strength=id==='afterglow'?T.afterglow(phase-.28*v,v,.72):.55*(1-phase)
    layer(i%3?ice:gold,strength);line(branch,1.4)
   }
   const power=id==='afterglow'?exp(-phase*12):1-phase*.63
   for(const [width,amp]of [[26,.022],[6,.12],[1.6,1]]){layer(ramp,power*amp);line(main,width)}
  }
  // @scene ember
  if(id==='ember'){
   for(let i=0;i<15500;i++){
    const x=f(i)-.5,y=(f(i+34)-p*2+2)%1,v=T.ember(x,y,p)
    layer(i%6?red:gold,v*.87);dot(450+x*700,425-y*365,2+2*v)
   }
   glow(450,415,123,red,.37)
  }
  // @scene orbit meridian
  if(id==='orbit'||id==='meridian'){
   for(let i=1;i<8700;i++){
    const u=i/8700,j=i%17
    if(id==='orbit'){
     const [x,y,z]=T.orbit(u+p*((j%2)?1:-1),.31+j*.008,.38+j*.022,.06*j)
     layer(j%2?ice:gold,.19+.18*z+.6*(i<140))
     dot(534+(199+j*7)*x,300+(174+j*6)*y,i<140?3.5:1.4)
    }else{
     const [ridge,gate]=T.meridian(u,2*p)
     const r=98+f(i)*88+ridge*27+gate*32
     layer(ramp,.15+.51*ridge+.7*gate)
     dot(450+r*cos(K*u),250+r*sin(K*u),1.65+gate)
    }
   }
   glow(id==='orbit'?534:450,id==='orbit'?300:250,60,gold,.5)
  }
  // @scene cells facet resonance
  if(id==='cells'||id==='facet'||id==='resonance'){
   for(let i=0;i<900;i+=pitch)for(let j=0;j<500;j+=pitch){
    const u=i/900,v=j/500
    if(id==='cells'){
     const [x,y,edge]=T.cells(u*18,v*10,p)
     layer(edge<.045?gold:ice,.63*exp(-edge*12)+.14*(1+x+y))
    }else if(id==='facet'){
     const [x,y,k]=T.facet(u,v*.55,p,.045)
     layer(x>.5?gold:ice,.06+.51*(.5+.5*k)*sin(Math.PI*y*1.8))
    }else layer(ramp,.85*exp(-abs(T.resonance(u,v,p))*17))
    dot(i,j,pitch*.9)
   }
  }
  // @scene lensing
  if(id==='lensing'){
   for(let j=1;j<=78;j++){
    const r=(j-(4*p)%1)*.009
    layer(ramp,.85*Math.min(1,r*4))
    path(170,u=>{const [x,y,l]=T.lensing(r*cos(u*K),r*sin(u*K),t);return [450+x*830,234+y*312+(1-l)*141]})
   }
  }
  // @scene warp lattice drape
  if(id==='warp'||id==='lattice'||id==='drape'){
   const wells=[[.28,.42,.17,.86],[.69,.61,.225,.95]]
   for(let i=0;i<=90;i++){
    layer(ramp,.69)
    path(142,x=>{
     const v=i/90
     if(id==='warp'){
      const [u,y,z]=T.warp(x,(v+p*.1)%1,wells)
      return [900*u,30+365*y+540*z]
     }
     if(id==='drape'){
      const [u,y,z]=T.drape(x,v,p)
      return [52+u*793,28+425*y+v*22*z]
     }
     const [u,y,z]=T.lattice(x,v,p,.2+v)
     return [450+(u-.5)*(536+v*411),46+375*y+sin(23*x+v)*23*z]
    })
   }
  }
  // @end
  c.globalAlpha=1
 }
}
