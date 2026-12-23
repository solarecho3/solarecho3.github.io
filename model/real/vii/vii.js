import {createObserver} from './lens.js?v=ice-1';
// VII · Crystallize. All drawing coordinates are in the original 896×1344 study plane.
const {sin,cos,exp,sqrt,PI,abs,min,max,pow}=Math,T=2*PI;
const aqua='#47a9ff', cobalt='#1660ff', gilt='#ffc366', pearl='#d8efff', coral='#ff3925';
const smooth=u=>{u=max(0,min(1,u));return u*u*(3-2*u)};
function layer(w,h){let e=document.createElement('canvas');e.width=w;e.height=h;return e.getContext('2d')}
function stroke(c,color,alpha,w){c.globalAlpha=alpha;c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function dot(c,x,y,r,color,alpha=1){c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(x-r*.5,y-r*.5,r,r)}
function arc(c,x,y,r,col,alpha,w,start=0,end=T){c.beginPath();c.arc(x,y,r,start,end);stroke(c,col,alpha,w)}
function line(c,x,y,X,Y,col,alpha,w){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);stroke(c,col,alpha,w)}
function nebulaColor(col){
 let e=document.createElement('canvas');e.width=e.height=128;
 let c=e.getContext('2d',{willReadFrequently:true}),g=c.createRadialGradient(64,64,0,64,64,64);
 for(let [r,a] of [[0,'ff'],[.026,'dc'],[.07,'87'],[.2,'40'],[.46,'17'],[1,'00']])g.addColorStop(r,col+a);
 c.fillStyle=g;c.fillRect(0,0,128,128);return e
}
const halos=Object.fromEntries([aqua,cobalt,gilt,pearl,coral].map(x=>[x,nebulaColor(x)]));
function glow(c,x,y,w,h,col,alpha=1){if(alpha<.008)return;c.globalAlpha=min(1,alpha);c.drawImage(halos[col],x-w,y-h,w*2,h*2)}
function light(c,x,y,r,color,alpha){
 glow(c,x,y,r*17,r*17,color,alpha*.9);glow(c,x,y,r*14,r*1.3,pearl,alpha);glow(c,x,y,r*1.3,r*8,pearl,alpha);
 dot(c,x,y,r*1.35,pearl,min(1,alpha))
}
// Twelve vector sigils and paired divisional marks. No bitmap glyphs.
const sigils=[
'M-6 5L0 -7L6 5ZM-6 1H6','M-4 -7V7M4 -7V7M-6 0H6','M0 -7L6 0L0 7L-6 0ZM0 -4V4',
'M-6 6L0 -6L6 6M-4 1H5M0 -8V-3','M-7 0Q0 -11 7 0Q0 11 -7 0M0 -7V7','M0 -7V7M-6 -4L0 1L6 -4M-4 6H4',
'M-7 5L0 -6L7 5M-4 -4L0 4L4 -4','M-6 -6L6 6M6 -6L-6 6M-5 0H5','M-6 -5Q0 8 6 -5M0 1V7M-4 5H4',
'M-7 6L-2 -6L2 6L7 -6M-5 0H5','M-6 -6H6L-6 6H6M0 -7V7','M-5 -4A5 5 0 1 1 5 -4M0 7V-7'
].map(d=>new Path2D(d));
function makeDial(){
 const c=layer(1776,1776);c.translate(888,888);c.scale(2,2);c.globalCompositeOperation='lighter';
 for(let i=0;i<288;i++){
   c.rotate(T/288);
   const cardinal=i%24===0,half=i%6===0;
   line(c,0,-25,0,-386,cardinal?(i%48?coral:gilt):half?aqua:cobalt,cardinal?.87:half?.66:.58,cardinal?1.16:.68);
   line(c,0,-387,0,cardinal?-402:half?-395:-390,half?gilt:aqua,.81,half?1.12:.65);
   if(i%6===0){
     c.save();c.translate(0,-408);
     c.strokeStyle=cardinal?gilt:i%12?pearl:aqua;c.lineWidth=cardinal?1.66:1.04;c.globalAlpha=cardinal?1:.87;
     c.stroke(sigils[(i/6)%12]);if(cardinal){arc(c,0,0,10,gilt,.8,.88);glow(c,0,0,31,31,coral,.46)}
     c.restore()
   }
   if(i%12===0)light(c,0,-383,i%24?1.25:2.15,i%48?cobalt:coral,.95)
 }
 for(let j=0;j<89;j++){
   let radius=19+367*(exp(j*.022)-1)/(exp(88*.022)-1);
   arc(c,0,0,radius,j%11===0?gilt:aqua,j%11===0?.64:.5,j%11===0?.85:.63)
 }
 for(let j=0;j<16;j++)arc(c,0,0,389.5,j%2?coral:gilt,.77,1.26,j*T/16+.026,(j+1)*T/16-.026);
 return c.canvas
}
export default async function create(){
 let seed=72173;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),z=()=>rnd()-.5,N=()=>z()+z()+z()+z();
 const hero=await createObserver();
 const wheel=makeDial(), sky=layer(4608,2480),stars=[],dust=[],burrs=[],cells=[];
 sky.translate(1864,570);sky.fillStyle='#01030a';sky.fillRect(-1864,-570,4608,2480);sky.globalCompositeOperation='lighter';
 for(let i=0;i<39000;i++){
   let x=440+z()*4608,y=670+z()*2480,k=rnd()<.71?pearl:rnd()<.42?aqua:gilt;
   dot(sky,x,y,.42+rnd()**9*1.75,k,.08+.52*rnd());
   if(i%47===0)stars.push([x,y,k,rnd()*T,rnd()**3])
 }
 // Large-scale particulate arms curve away from the orbital plane.
 for(let side of [-1,1]){
  for(let i=0;i<103;i++){
    let u=rnd(),x=440+side*(305+1640*u),y=484+285*sin(u*6+2.32*side)+u*495+N()*158;
    let col=rnd()<.81?cobalt:side>0?coral:aqua;
    glow(sky,x,y,175+rnd()*256,180+rnd()*154,col,.084);
    for(let j=0;j<197;j++){
      let dx=N()*120,dy=N()*61+dx*.46;
      dot(sky,x+dx,y+dy,.41+rnd()**4*1.12,rnd()<.21?pearl:col,.17+rnd()*.51)
    }
  }
 }
 for(let i=0;i<116;i++){
   let y=rnd()*320-143,scale=1+rnd(),x=440+z()*2300;
   glow(sky,x,y,scale*107,scale*74,cobalt,.041)
 }
 for(let i=0;i<8;i++){
   let R=[451,459,537,686,703,837,1062,1164][i],col=i%3?cobalt:gilt;
   arc(sky,440,444,R,col,.4,.66);
   for(let j=0;j<1250;j++){
     let a=rnd()*T,s=R+N()*3;
     dot(sky,440+s*cos(a),444+s*sin(a),.63+rnd(),col,.37)
   }
 }
 // The faint old tangent continues straight as the turn takes hold.
 line(sky,-1610,80,2170,1250,gilt,.4,.83);
 for(let j=0;j<17800;j++){
   let q=rnd(),x=-1610+3780*q,y=80+1170*q,d=N()*(1.5+80*rnd()**5);
   dot(sky,x,y+d,.4+rnd()**3*1.54,j%4?aqua:gilt,.24+.54*rnd())
 }
 for(let i=0;i<2960;i++)dust.push([rnd(),z()*2,N(),rnd(),rnd()<.33?gilt:rnd()<.55?pearl:aqua]);
 for(let i=0;i<880;i++)burrs.push([rnd(),rnd()**2,N(),rnd(),rnd()<.31?gilt:rnd()<.5?pearl:aqua]);
 for(let j=0;j<45;j++)for(let k=0;k<26;k++)cells.push([j,k,rnd(),rnd(),rnd()]);
 // An independent depth band between the fixed deep sky and the graticule.
 // Forward travel opens the stars outward from the sun. Nearer stars move faster.
 const approachStars=[];
 for(let j=0;j<3360;j++){
   const bearing=j%4?T*rnd():3.64+N()*.83;
   const range=95+1870*pow(rnd(),1.36),depth=rnd(),k=rnd();
   approachStars.push([cos(bearing),sin(bearing),range,depth,rnd(),k,rnd()<.17?gilt:rnd()<.51?aqua:pearl]);
 }
 function draw(c,w,h,t,portrait){
   let a=((t%24)+24)%24*T/24,span=max(1325,923*h/w),sc=max(w/4560,h/span,h/2410);
   let pulse=(.5+.5*cos(3*a-.32))**6,drift=sin(a)*25,foot=688+drift;
   c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#01030a';c.fillRect(0,0,w,h);
   c.translate(w/2-440*sc,h/2-677*sc);c.scale(sc,sc);c.drawImage(sky.canvas,-1864,-570);
   c.globalCompositeOperation='lighter';
   for(let [x,y,col,q,s] of stars){
    if(abs(x-440)>w/sc*.52||abs(y-677)>h/sc*.52)continue;
    let v=.5+.5*sin(q+3*a);light(c,x,y,.54+1.43*s,col,.33+.45*v)
   }
   for(let [dx,dy,start,depth,phase,k,col] of approachStars){
    const u=(phase+a/T)%1,flight=(.078+.57*depth*depth)*(.81*u+.19*u*u);
    const R=start*(1+flight),x=440+R*dx,y=444+R*dy;
    if(abs(x-440)>w/sc*.51||abs(y-677)>h/sc*.51)continue;
    const gain=smooth(6*u)*smooth(6*(1-u))*smooth((R-85)/126)*smooth((945-y)/460)
      *(.74+.26*cos(3*a+19*phase))*(.42+.58*k);
    if(gain<.01)continue;
    const size=(.61+1.13*k*k+.45*depth)*(.85+.38*u);
    dot(c,x,y,size,col,gain);
    if(k>.935){
      const tail=depth*depth*(1.6+.0047*R);
      line(c,x-tail*dx,y-tail*dy,x,y,col,gain*.46,size*.54);
      light(c,x,y,.45+depth*1.14,col,gain*.8)
    }
   }
   // Thin echo of the circular plane in infinity.
   for(let j=0;j<52;j++){
     let R=[451,537,686,703,837,1062,1164][j%7],p=j*2.399-a*(j%3+1);
     arc(c,440,444,R,j%3?cobalt:gilt,.5,.75,p,p+.14);
     light(c,440+R*cos(p),444+R*sin(p),1.2,j%3?aqua:gilt,.88)
   }
   c.save();c.translate(440,444);
   c.globalCompositeOperation='source-over';c.fillStyle='#010312';c.globalAlpha=.69;c.beginPath();c.arc(0,0,386,0,T);c.fill();
   c.globalCompositeOperation='lighter';
   glow(c,-86,-119,424,385,cobalt,.64);glow(c,77,34,167,222,coral,.49);
   c.save();c.rotate(a);c.imageSmoothingQuality='high';c.globalAlpha=.75;c.drawImage(wheel,-444,-444,888,888);c.restore();
   for(let j=0;j<12;j++){
    let p=j*T/12-a,R=270+22*sin(j*PI/2);
    arc(c,0,0,R,j%2?coral:gilt,.78,1.25,p,p+.36);
    light(c,R*cos(p),R*sin(p),2.38,j%3?aqua:gilt,.98)
   }
   glow(c,0,0,158,158,gilt,.87);glow(c,0,0,67,67,coral,1);light(c,0,0,8,gilt,1);c.restore();
   // Short cubics with source-plane widths connect the vanishing point, the near bank and the toe.
   let bends=[[440,444,422,470,362,483,416,498],[416,498,638,523,580,565,425,587],[425,587,223,614,370,678,487+drift*.4,691],[487+drift*.4,691,571,699,foot-25,739,foot,790]];
   function approach(u,v){
    let j=min(3,Math.floor(u*4)),q=u*4-j,p=1-q,b=bends[j];
    return [b[0]*p*p*p+3*b[2]*q*p*p+3*b[4]*q*q*p+b[6]*q*q*q+u*u*v*28,
      b[1]*p*p*p+3*b[3]*q*p*p+3*b[5]*q*q*p+b[7]*q*q*q+u*u*v*16]
   }
   for(let j=-10;j<=10;j++){
    c.beginPath();for(let k=0;k<=112;k++)c.lineTo(...approach(k/112,j/10));
    stroke(c,j%3?aqua:gilt,j%2?.26:.68,j%3?.77:1.1)
   }
   for(let i=0;i<dust.length;i+=2){
    let [u,v,d,s,col]=dust[i];u=(u+a/T)%1;
    let [x,y]=approach(u,v);
    dot(c,x+d*u*17,y+d*u*26,.48+s*1.61,col,sin(PI*u)*.89)
   }
   // New ice grows in oblique triangular fans. A cell starts as one point and closes its three sides.
   // Fractional rows accelerate in perspective away from the blade. Adjacent cells share edge coordinates.
   let travel=90*a/T;
   function ice(row,k){
    let u=max(0,row/45),v=k/26,D=u*u;
    return [foot+(284+111*v)*u+(-1420+1510*v)*D+(v-.5)*(108+242*u)+47*sin(7*u+a)*D,
      788-62*(v-.5)+265*u+734*D+150*(.5-v)*u+43*v*sin(u*4+a)*u]
   }
   const pts=[];
   let fract=travel%1;
   for(let j=0;j<=46;j++){let row=[];for(let k=0;k<=26;k++)row.push(ice(j+fract,k));pts.push(row)}
   for(let [j,k,q,m,s] of cells){
    let r=(j+Math.floor(travel)+180)%45,age=r+fract;
    let f=smooth((age-m*5)/5)*smooth((45-age)/3),gain=.76+.24*sin(5*a+k*.3+age*.12);
    if(f<.001)continue;
    let [x,y]=pts[r][k],[x1,y1]=pts[r][k+1],[x2,y2]=pts[r+1][k],[x3,y3]=pts[r+1][k+1];
    let col=k%8===0?gilt:k<4?pearl:q<.13?coral:q<.65?aqua:cobalt;
    let w=.52+age*.021;
    if(r<21||s>.67){
      c.beginPath();c.moveTo(x,y);c.lineTo(x+f*(x1-x),y+f*(y1-y));c.lineTo(x+f*(x2-x),y+f*(y2-y));c.closePath();
      c.fillStyle=col;c.globalAlpha=f*(.056+s**6*.28)*gain*(s>.67?1:smooth((21-age)/8));c.fill()
    }
    c.beginPath();c.moveTo(x,y);c.lineTo(x+f*(x2-x),y+f*(y2-y));c.moveTo(x,y);c.lineTo(x+f*(x1-x),y+f*(y1-y));
    stroke(c,col,f*(.51+.43*gain),w);
    if(q>.41)line(c,x,y,x+f*(x3-x),y+f*(y3-y),q>.72?gilt:pearl,f*.5,w*.62);
    if(s>.91||r<9)light(c,x,y,1.02+q,col===pearl?cobalt:col,f*.69*(s>.91?1:smooth((9-age)/4)))
   }
   for(let j=0;j<32;j++){
    let k=j<14?j*.13:16+sin(j*6)*1.7,u=sin(j*21.7);
    c.beginPath();for(let v=0;v<107;v++){
     let r=v*.48,[x,y]=ice(r,k+sin(r*.12+j+a*2)*r*.037);c.lineTo(x+u*2,y)
    }
    stroke(c,j<14?(j%2?aqua:gilt):j%3?coral:gilt,.47,.71+j%2*.41)
   }
   for(let [u,v,d,s,col] of dust){
    let r=(u+2*a/T)%1,k=s<.45?abs(v)*1.9:s<.68?16+d:13+v*14,[x,y]=ice(46*r,k);
    dot(c,x+d*(6+12*r),y+d*21,.5+1.34*s,col,.88*smooth(r*34)*smooth((1-r)*22))
   }
   // Facet branches propagate laterally as the initial fracture widens into a sheet.
   // Root each fork on the same advected surface as the triangles, then grow its two arms.
   for(let j=0;j<68;j++){
      let f=(j*.618034+2*a/T)%1,age=f*45;
      const [x,y]=ice(age,3+21*(.5+.5*sin(588*j)));
      const gain=smooth(f*14)*smooth((1-f)*12),d=(5+21*f)*gain;
      c.save();c.translate(x,y);c.rotate(j*6.256+f*.94);c.scale(1+.74*f,.55+f*.34);
      c.beginPath();
      for(let q=0;q<6;q++){
       c.rotate(T/6);c.moveTo(0,0);c.lineTo(0,d);
       c.moveTo(-d*.32,d*.78);c.lineTo(0,d*.51);c.lineTo(d*.32,d*.78);
       c.moveTo(-d*.15,d*.88);c.lineTo(0,d*.76);c.lineTo(d*.15,d*.88)
      }
      stroke(c,j%3?pearl:gilt,gain*.32,.69);c.restore()
   }
   for(let j=0;j<34;j++){
     c.beginPath();for(let k=0;k<=74;k++){
       const r=k*.55,ph=j*2.399+r*.26-a*3,b=16+1.48*sin(ph)+.84*cos(ph*2-.43*r);
       const [x,y]=ice(r,b);c.lineTo(x+cos(ph)*r*.63,y+sin(ph+.12*r)*r*.49)
     }
     stroke(c,j%6?j%3?coral:cobalt:gilt,.34,1.04)
   }
   // Vertical shear in the expanding ice, carried across the entire wide field.
   for(let side of [-1,1])for(let j=0;j<37;j++){
    let q=j/37;
    c.beginPath();
    for(let k=0;k<=105;k++){
     let u=k/105,x=side*2380*u;
     c.lineTo(foot+x,805+u*(190+477*q)+310*sin(6.9*u+q*2.8+side+.085*sin(2*a))*smooth(u*4)-224*u*u+sin(18*u+q+a)*18*u)
    }
    stroke(c,j%6?cobalt:j%12?coral:gilt,j%6?.23:.51,j%6?.66:1.12)
   }
   // Frozen spray enters the old tangent at grazing incidence. Use a velocity-dependent fade.
   for(let i=0;i<dust.length;i++){
     let [q,v,d,s,col]=dust[i],side=v<0?-1:1,u=(q+a/T)%1;
     const x=foot+side*2380*u,y=805+u*(190+477*s)+310*sin(6.9*u+s*2.8+side+.085*sin(2*a))*smooth(u*4)-224*u*u+sin(18*u+s+a)*18*u;
     const gain=sin(PI*u)**2;
     if(abs(x-440)>w/sc*.51)continue;
     dot(c,x,y+d*8,.83+s*1.5,col,gain*.74);
     if(i%41===0)light(c,x,y,2.2,col,gain)
   }
   // The right forefoot is the kinematic origin. The free knee recovers as shoulders counter-rotate.
   c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1;
   const points=hero.paint(c,a*24/T,foot);
   c.globalCompositeOperation='lighter';
   for(let [j,col] of [[9,aqua],[5,gilt],[14,cobalt],[16,coral],[12,gilt]])glow(c,...points[j].slice(0,2),47,47,col,.15+.13*pulse);
   c.restore();
   for(let [u,v,d,s,col] of burrs){
     let f=(u+a*4/T)%1,x=foot+(s-.22)*f*392+v*43,y=795-142*f*(1+v)+208*f*f+d*(22+f*78);
     dot(c,x,y,1+1.49*v,col,.95*sin(PI*sqrt(f))**2)
   }
   glow(c,foot+50,814,173,114,cobalt,.64);glow(c,foot+41,824,109,52,gilt,.39+pulse*.29);
   light(c,foot+29,826,4.2+pulse*2.1,pearl,.88);
   c.restore()
   return {x:w/2+(foot+29-440)*sc,y:h/2+(826-677)*sc,pulse:t%6,color:'#ffb776'}
 }
 return {draw,dispose(){wheel.width=sky.canvas.width=1;hero.dispose()}}
}
