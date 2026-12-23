// The host owns time, zoom, orientation and reduced motion.
export default async function create(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl)throw Error('WebGL2 unavailable')

 const photo=new Image()
 photo.src=new URL('./surface.png',import.meta.url)
 await photo.decode()
 let p,u;
 function init(){
  p=gl.createProgram()
  function compile(type,src){
   let s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(p,s);gl.deleteShader(s)
  }
  compile(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}')
  compile(gl.FRAGMENT_SHADER,`precision highp float;
uniform highp sampler2D tex,grade;
uniform vec2 res;
uniform float t;
out vec4 frag;
const float pi=3.14159265;
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float glow(float x){return 1./(1.+x*x);}
float h(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 q){float a=.51,v=0.;for(int i=0;i<6;i++){v+=a*n(q);q=mat2(1.67,1.24,-1.24,1.67)*q+6.4;a*=.5;}return v;}
float fine(float f,float w){float v=max(.0001,fwidth(f));return (1.-smoothstep(w*.35,w+v*.55,abs(fract(f+.5)-.5)))*min(1.,(w*1.5+.015)/v)*(1.-smoothstep(.42,1.,v));}
vec3 blue=vec3(.18,.55,1.),ice=vec3(.76,.91,1.),gold=vec3(1.,.56,.21),red=vec3(1.,.085,.048);
const bool choir=true;
const vec3 violet=vec3(.48,.24,1.),cyan=vec3(.05,.87,1.);
void main(){
 vec2 st=gl_FragCoord.xy/res;float aspect=res.x/res.y;
 vec2 p=vec2((st.x-.5)*aspect,1.-st.y);
 float x=p.x,y=p.y;
 float span=clamp(aspect,.89,1.4);
 vec2 q=vec2(x/span+.5,y);
 float z=q.x-.5;
 // The first signal climbs out of the water and crosses rows at different depths.
 float shore=choir?.705+z*.238:.267+.024*sin(8.*q.x);
 float body=choir?.694:.572;
 float d=y-shore;
 float phase=mod(t+2.4,12.);
 float r=length(vec2(z,(body-y)*1.43));
 float travel=choir?(body-y)*1.48+abs(z)*.51:r;
 float pulse=phase*.208-.13;
 float delta=travel-pulse;
 float front=bell(delta*27.);
 float after=smoothstep(-.08,.035,-delta)*(1.-smoothstep(8.1,11.9,phase));
 float echo=bell((delta+.143)*21.);
 float mWing=fb(p*vec2(9.,12.)); float edge=1.-smoothstep(.36+.064*mWing,.501,abs(z));
 float grain=h(floor(gl_FragCoord.xy));
 float silhouette=1.-smoothstep(.92,1.,length(vec2(z/(choir?.042:.049),(y-(choir?.67:.478))/(choir?.047:.117))));
 float sea=smoothstep(-.001,.039,d)*(1.-silhouette);
 vec2 v=vec2(z,.26)/(max(.024,d)+.13);
 float radius=length(vec2(z,y-body)*(vec2(1.,3.2)-vec2(0.,clamp(y-body,0.,.5)*2.)));
 float wave=radius*119.-t*4.5;
 float fineChop=n(v*vec2(18.,91.)+vec2(.3*t,.82*t))-.5;
 float chop=n(v*vec2(5.,39.)+vec2(.13*t,.81*t))-.5;
 float slope=(chop+fineChop*.47+.23*sin(wave))*(.002+.029*max(0.,d));
 vec2 a=q+sea*vec2(slope,slope*.34+.0024*sin(wave)*exp(-radius*4.));
 // Rebuild the response as a shearing lattice locked to the elevation of each row.
 float rows=choir?8.7:4.3;
 float tier=rows*log(1.+max(0.,-d)*2.6);
 float station=(z+.057)*mix(10.,25.,smoothstep(.0,.8,-d));
 float delay=h(vec2(floor(tier),floor(station)))*.09;
 float on=bell((delta+delay)*12.);
 vec3 ink=texture(tex,clamp(a,vec2(.001),vec2(.999))).rgb;
 float density=max(ink.b,ink.r);
 vec3 lum=mix(blue,ice,ink.g);
 vec3 col=ink*vec3(.84,.93,1.12);
 col+=ink*(on*1.16+after*.18+echo*.33)+lum*front*density*.94;
 col+=mix(red,gold,ink.g)*pow(ink.r,2.)*on;
 col*=edge;
 // Through the outer field, conductive filaments continue past the square plate.
 vec2 b=vec2(x,y);float u=y-(choir?.704+x*.173:.27);
 float lineY=choir?min(u,-.0001):min(y-.26,-.0001);
 float xx=x*(1.+1.35*abs(lineY));
 float m=fb(vec2(xx*6.,y*9.)+vec2(0.,t*.029));
 float s=sin(xx*16.+1.4*m+lineY*21.-t*.56);
 float wing=smoothstep(.29,.51,abs(z));
 vec3 night=vec3(.002,.009,.026)+blue*.076*m+violet*.045*bell(6.*u);
 vec3 bank=mix(blue,red,.58+.45*sin(xx*9.));
 float height=choir?.51+.19*tanh(xx*3.):.09+.057*m;
 float band=bell((u+.035)/(height*.8));
 float peaks=1.-smoothstep(-.006,.006,-u-height*(.64+.31*h(floor(vec2(xx*41.,1.)))));
 float teeth=fine(xx*58.,.024)*(.22+pow(h(vec2(floor(xx*58.+.5),1.)),5.));
 night+=blue*.18*bell((u+.1)*3.)*pow(m,2.);night+=bank*band*peaks*(teeth+.34*fine((u+.018*s)*82.,.031));
 night+=ice*pow(h(floor(b*982.)),430.)*.6*band;
 col+=night*wing;
 if(choir){
  float c=station+.22*sin(tier*3.2+station)+.085*sin(y*32.-t);
  float l=tier+.064*cos(station*4.)+.06*s+.23*front;
  float net=fine(c*5.,.032)*.69+fine(l*7.,.034);
  col+=mix(blue,cyan,on)*net*(.039+.19*on+.092*after)*smoothstep(-.021,.08,-d)*(.6+density);
  col+=red*glow((fract(c+.5)-.5)*208.)*on*(1.-sea);
 }else{
  // The expanding mesh rises in the wake of the call and sinks back under the water.
  float fall=y-.572;
  float worldZ=.37/(max(.011,y-.195));
  float worldX=x*worldZ*2.5;
  float R=length(vec2(worldX,worldZ-.9814));
  float packet=bell((R-.19*phase)*4.);
  float depression=exp(-R*5.1);
  float X=(worldX+.071*sin(10.*worldZ+.19*t)*packet)*(1.+depression*1.2);
  float Z=worldZ+depression*.28+.018*sin(wave)*packet+.018*m;
  float strings=fine(X*17.,.022)+fine(Z*54.,.027);
  float nodes=fine(X*17.,.063)*fine(Z*54.,.057);
  col+=(mix(blue,cyan,packet)*strings*(.085+.35*packet)+mix(red,gold,packet)*nodes*(.72+packet))*sea;
  col+=blue*pow(max(0.,cos(wave)),19.)*sea*exp(-2.9*radius)*.42;
  col+=ice*glow((y-.572)*970.)*glow(x*9.)*(.42+.27*sin(3.*t));
 }
 // Spectral reflections break into short bright strokes between troughs.
 float fleck=pow(max(0.,.52+chop*.74+fineChop*.54),8.);
 float light=glow((x+slope*3.)*(13.+11.*cos(y*8.)));
 col+=sea*(mix(blue,vec3(1.,.24,.10),.54+.52*cos(x*21.+slope*15.))*(.46+light)*fleck+bank*wing*(.09+fineChop*.1+fleck)*bell(u*3.5));
 float streak=glow((d-.02*chop)*197.);
 col+=bank*streak*(.18+.26*m);
 col+=vec3(.075,.31,.82)*glow((y-body)*11.)*glow(x*16.)*(.15+.21*cos(t*.93));
 col+=red*.21*bell((y-body)*23.)*bell(x*16.)*(.66+.34*sin(t*1.55));
 col+=ice*(.05+front*.3)*pow(grain,53.)*(.06+density);
 // The searchlight comes in at a shallow angle from behind the assembly.
 // Scattered light in a cone of suspended water, clipped at the surface.
 float age=mod(t+3.05,15.);
 float lock=smoothstep(.7,2.25,age)*(1.-smoothstep(12.3,14.7,age));
 float shift=(1.-lock)*(.29-.58*smoothstep(.18,1.35,age)+.58*smoothstep(12.,14.1,age));
 float drive=.065+.935*lock;
 float beamX=.065*(y-.695)+shift+.0017*sin(2.2*t);
 float slopeWidth=.018+.072*y;
 float dist=abs(x-beamX)/slopeWidth;
 float cone=(1.-smoothstep(.68,1.17,dist))*drive;
 float volume=fb(vec2((x-beamX)/slopeWidth*2.,y*5.)+vec2(.16*t,-.41*t));
 float rays=.39+.51*volume+.21*n(vec2((x-beamX)/slopeWidth*28.,.06*t));
 float headMask=bell((z+.0004)*40.)*bell((y-.649)*34.);
 float litBody=smoothstep(.23,.64,min(ink.r,ink.g)+ink.r*.21)*smoothstep(.589,.628,y)*(1.-smoothstep(.697,.712,y))*(1.-smoothstep(.033,.052,abs(z)));
 float litWater=smoothstep(.692,.728,y);
 float ex=1.-.72*drive;
 // Keep the crowd's strongest wire highlights, pulling exposure down as the beam settles.
 col*=mix(vec3(.83,1.,1.05)*ex,vec3(.59,.66,.78),litWater*.61);
 col+=blue*pow(ink.b,2.)*.17*edge;
 vec3 argon=vec3(.62,.84,1.);
 float lightPath=cone*(1.-litWater);
 col+=argon*lightPath*rays*(.16+.15*bell(y*1.9))*(1.-litBody);
 col+=argon*.092*bell(dist*.53)*drive*(1.-litWater);
 col+=ice*pow(h(floor(vec2((x-.012*t)*1047.,(y+.032*t)*929.))),170.)*lightPath*.88;
 col+=ice*pow(h(floor(vec2(x*713.,(y-.04*t)*558.))),203.)*lightPath*.54;
 col+=vec3(1.,.78,.58)*headMask*.52*drive;
 col=mix(col,ink*mix(vec3(.34,.41,.51),vec3(1.14,1.04,.925),drive)*(.79+.23*bell((y-.635)*28.)),litBody);
 // Elliptical intersection and ragged penumbra in the reflected light.
 vec2 pool=vec2((x-shift+2.2*slope)/.147,(y-.70+slope*.52)/.032);
 float spread=length(pool);
 float shadow=1.-smoothstep(.006,.029,abs(x-.28*(y-.694)+slope*4.)-.049*(y-.694));
 shadow*=smoothstep(.706,.723,y)*(1.-smoothstep(.846,.925,y));
 col+=drive*(vec3(.72,.90,1.)*(.24*glow(spread*2.)+.19*glow((spread-.82)*9.))*(.67+chop)+gold*fleck*.54*glow(spread))*(1.-litBody);
 col+=drive*argon*glow((x-.025*(y-.7)+slope*4.)*17.)*litWater*max(0.,.12+chop+.53*fineChop);
 col*=1.-.71*shadow*drive;
 col+=ice*glow((y-.643)*731.)*glow((x+.008)*21.)*.23*drive;

 col*=.972+.028*cos(gl_FragCoord.y*2.69);
 frag=vec4(col+(.021+.015*density)*(grain-.5),1.);
}


`)
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  {
   const i=0
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo)
   for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)
   gl.uniform1i(gl.getUniformLocation(p,'tex'),i)
  }
  u=['res','t'].map(x=>gl.getUniformLocation(p,x))
 }
 init();canvas.addEventListener('webglcontextrestored',init)
 return {draw(ctx,w,h,t){
  const density=Math.min(4608/Math.max(w,h),Math.max(1,ctx.getTransform().a))
  const W=Math.round(w*density),H=Math.round(h*density)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  gl.viewport(0,0,W,H);gl.uniform2f(u[0],W,H);gl.uniform1f(u[1],t);gl.drawArrays(gl.TRIANGLES,0,3)
  ctx.drawImage(canvas,0,0,w,h)
  const a=w/h
  return {x:w*.5,y:h*.643,color:'#fff1ca',pulse:t%6}
 },dispose(){canvas.removeEventListener('webglcontextrestored',init);gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
