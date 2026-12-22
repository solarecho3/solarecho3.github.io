// Real-time angular scales, synodic stations and motes from the Regalia drawing.
const TAU=Math.PI*2,S=Math.sin,C=Math.cos,fract=x=>x-Math.floor(x)
const stamp0=new Path2D('M-3 -5H3L0 -2Z M-3 5H3L0 2Z')
const stamp1=new Path2D('M0 0H1024V1024H0Z M126 496H872L741 544L719 753H298L269 560Z M234 226L300 145L388 161L442 226L448 284L355 351L288 324Z')
const stamp2=new Path2D('M0 -4 L3 2 H-3Z M0 4V-6 M-2 0H2')
const stamp3=new Path2D('M-10 0L0 6.2L10 0L0 -6.2Z M-10 0L-15 2H-21 M10 0L15 -2H21')
const stamp4=new Path2D('M-2.5 -1.6 L0 2.6 L2.5 -1.6 M0 2.6 V-3.3')
const stamp5=new Path2D('M-12 0L-4 -4L5 0L-4 4Z M6 -4L15 0L6 4 M-6 -5V5')
let seed=14023
function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const particles=Array.from({length:1024},()=>[rand(),rand(),rand(),rand(),rand()])
function line(c,x,y,a,b,w,color){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function circle(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
// Rotating ephemeris, 24 divisions. All codes are contours and ticks,
// derived from the measured relative phases; never illuminated spheres.
function register(c,i,a,r,T,lock){
 const ph=(T-Math.PI),portion=ph*3+2*a+Math.PI
 c.save();c.rotate(a);c.translate(r,0);c.rotate(Math.PI/2)
 c.strokeStyle='#ffde9f';c.fillStyle='#ffdfa5';c.lineWidth=.46
 c.globalAlpha=.68+.17*C(a*3-T)+lock*.15
 c.beginPath();c.moveTo(-5,0);c.lineTo(0,-4.5);c.lineTo(5,0);c.lineTo(0,4.5);c.closePath();c.stroke()
 c.save();c.rotate(portion)
 line(c,-3,-1.3,3,1.3,.47,'#fff5c9')
 line(c,-2,1.6,2,-1.6,.45,'#eaba77')
 const stroke=stamp0
 c.stroke(stroke);c.restore()
 c.font='6.6px Georgia,serif';c.textBaseline='middle'
 c.textAlign='right';c.fillText(String((360+Math.round(360*fract(a/TAU+.25)))%360).padStart(3,'0')+'°',-8,0)
 c.textAlign='left';c.fillText('αεβγξηθω'[Math.floor(fract((portion+.1)/TAU)*8)]+' '+String(Math.round(60*fract((portion+.1)/TAU))).padStart(2,'0')+'′',8,0)
 c.restore()
}
export function processional(c,T,lock){

 c.save()
 c.clip(stamp1,'evenodd')
 c.translate(511,374)
 for(let j=0;j<3;j++){
  const count=[240,144,168][j],R=[341,306,272][j],rot=(T-Math.PI)*[1/10,-1/6,1/12][j]
  for(let i=0;i<count;i++){
   const a=i*TAU/count+rot-Math.PI/2,d=i%6===0?8:i%3===0?4:2,
   k1=.6+.24*C(3*a-T)+lock*.16,e=C(a),f=S(a)
   if(j<2){c.globalAlpha=k1;line(c,R*e,R*f,(R-d)*e,(R-d)*f,i%6?.38:.57,'#ffd995');c.globalAlpha=1}
   if(j===2&&i%7)line(c,(R+.2)*e,(R+.2)*f,(R+1.1)*e,(R+1.1)*f,.56,'rgba(255,216,148,.8)')
   if(j===2&&i%7===0)register(c,i/7,a,R,T,lock)
   if(j===1&&i%6===0){
    c.save();c.rotate(a);c.translate(303,0);c.rotate(Math.PI/2)
    c.fillStyle='#ffdeb1';c.globalAlpha=k1;c.font='6px Georgia,serif'
    c.fillText(String(Math.floor(360*fract((a+T)/TAU+.25))).padStart(3,'0'),3,2)
    c.lineWidth=.45;c.strokeStyle='#ffd199';c.translate(-7,0);c.rotate(2*T+4*a)
    c.stroke(stamp2);c.restore()
   }
  }
 }
 // Synodic stations move through a family of 8 line figures.
 for(let j=0;j<24;j++){
  const a=j*TAU/24+(T-Math.PI)/12-Math.PI/2,th=2*T-4*a
  c.save();c.rotate(a);c.translate(326,0);c.rotate(Math.PI/2)
  c.lineWidth=.52;c.strokeStyle='#ffdea2';c.globalAlpha=.74+.16*S(th)
  c.stroke(stamp3)
  c.rotate(th)
  c.beginPath()
  for(let i=0;i<=36;i++){
    const b=TAU*i/36,r=3.54+.85*S(4*b)*S(th)
    c.lineTo(r*C(b),r*S(b))
  }
  c.closePath();c.stroke()
  c.stroke(stamp4)
  line(c,-2,1.4*S(3*th),2,1.4*S(3*th),.44,'#ffeabd')
  c.restore()
 }
 for(let side of [-1,1]){
  const a=side*(T-Math.PI)-Math.PI/2,e=C(a),f=S(a),r=side===1?324:291
  const grad=c.createLinearGradient(217*e,217*f,348*e,348*f)
  grad.addColorStop(0,'#ffd08700');grad.addColorStop(.88,'#f7cb78c4');grad.addColorStop(1,'#ffef9a')
  line(c,217*e,217*f,348*e,348*f,.6,grad)
  for(let i=0;i<76;i++){
   let t=a-side*.005*i
   c.globalAlpha=.85*(1-i/76);line(c,(r-1)*C(t),(r-1)*S(t),(r-1)*C(t-side*.005),(r-1)*S(t-side*.005),.63,'#ffca69');c.globalAlpha=1
  }
  c.save();c.rotate(a);c.translate(r,0);c.lineWidth=.63;c.strokeStyle='#fff6c9'
  c.stroke(stamp5);c.restore()
 }
 c.restore()
 // Gold dust lifted by the passage of the front.
 c.globalCompositeOperation='lighter'
 for(const [a,b,d,e,f] of particles){
  const u=fract(T/TAU+a),x=b*1050-16+9*S(T+9*e),y=1050-1100*u
  if(x>260&&x<756&&y>280||x>451&&x<581&&y<228)continue
  c.globalAlpha=(.03+.31*e**5)*S(Math.PI*u)**2*(.6+.4*C(3*T+b*43))
  circle(c,x,y,.39+f*.87,'#ffca84')
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over'
}
