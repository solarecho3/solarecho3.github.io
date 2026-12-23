import {build} from './ledge.js'
import {pilgrim} from './figure.js'
// XIX · Granulation. Distances in units of the reference's square field of view.
// A periodic cellular basis sampled in spherical coordinates, with separate
// flows for overturning surface layers, fast spicules and the coronal canopy.
function basis(){
 let seed=191907
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const grid=32,side=1024
 const noise=new Uint8Array(256*256*4)
 for(let i=0;i<noise.length;i++)noise[i]=rand()*256
 const nodes=Array.from({length:grid*grid},()=>[.03+.94*rand(),.03+.94*rand(),.13*rand(),rand()])
 const cells=new Uint8Array(side*side*4)
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   let v=(y+.5)*grid/side,u=(x+.5)*grid/side,d=10,e=10,g=0,dx=0,dy=0
   for(let j=(v|0)-1;j<=(v|0)+1;j++)for(let i=(u|0)-1;i<=(u|0)+1;i++){
    const a=nodes[(j&31)*grid+(i&31)],X=u-i-a[0],Y=v-j-a[1],q=X*X+Y*Y-a[2]
    if(q<d){e=d;d=q;dx=X;dy=Y;g=a[3]}else if(q<e)e=q
   }
   const k=4*(y*side+x)
   cells[k]=Math.min(255,(e-d)*242)
   cells[k+1]=Math.max(0,Math.min(255,127.5+dx*116))
   cells[k+2]=Math.max(0,Math.min(255,127.5+dy*116))
   cells[k+3]=g*255
 }
 return [noise,cells]
}
const fs=`#version 300 es
precision highp float;
uniform sampler2D randomField, cells;
uniform vec2 res;
uniform vec3 framing;
uniform float t,attention;
out vec4 outColor;
const vec3 ice=vec3(.78,.92,1.), cobalt=vec3(.052,.32,1.), sky=vec3(.19,.59,1.);
const vec3 silver=vec3(1.04,1.01,1.), pearl=vec3(1.,.75,.57), blood=vec3(.96,.077,.032);
const vec2 origin=vec2(-.35168,1.70186);
const float rad=1.72509;
float px;
float sq(float x){return x*x;}
float gauss(float v){return exp(-v*v);}
float lamp(float x){return 1./(1.+x*x);}
vec4 rand(vec2 v){return textureLod(randomField,(v+.5)/256.,0.);}
vec4 ns(vec2 v){vec2 f=fract(v);return rand(floor(v)+f*f*(3.-2.*f));}
vec2 stream(vec2 v){return ns(v).rg-.5;}
float n(vec2 v){return ns(v).r;}
float fb(vec2 v){
 float s=0.,w=.55;
 for(int i=0;i<5;i++){
   s+=w*(n(v)-.5);
   w*=.53; v=mat2(1.65,1.29,-1.29,1.65)*v+63.;
 }
 return s;
}
vec4 granular(vec2 v){return texture(cells,v/32.);}
// Curvilinear magnetic flux tubes. Many fine filaments share two footpoints,
// each with a different apex altitude, inclination and plasma transport speed.
float arches(vec2 p,float spacing,float offset){
 float x=p.x/spacing+offset,y=p.y/spacing;
 float sum=0.;
 for(int i=-1;i<=1;i++){
   float k=floor(x)+float(i);
   vec4 r=rand(vec2(k,offset));
   float u=x-k-.23-.56*r.x, v=y+.038;
   float z=t*(.154+.19*r.x)+r.y*31.;
   float slant=mix(.54*(r.y-.5)+.17*sin(z),-.52,attention);
   float height=.41+.41*r.z+.077*sin(z+1.);
   vec2 local=vec2((u-v*slant)/(.25+.32*r.x),v/height);
   float dist=length(local);
   float arc=atan(local.y,local.x);
   float phase=arc*2.2-z;
   float drift=.019*sin(arc*3.+z)+.013*sin(arc*7.-z)*sin(arc);
   float shell=dist+drift-1.;
   float strand=fb(vec2(arc*4.-z,shell*52.-z*.32));
   float fil=gauss((strand+.06)*9.)*.55+gauss((strand-.13)*18.)*.63;
   float cloud=.16+.84*sq(n(vec2(phase,11.*r.z+1.7*shell)));
   sum+=(.44*fil*gauss(shell*3.7)+.69*gauss((shell+strand*.034)*77.)+.32*gauss((shell+.069+strand*.033)*83.)+.069*gauss(shell*2.3))*cloud*(.55+.6*r.w);
 }
 return sum;
}
vec3 corona(float arc,float height){
 vec2 p=vec2(arc,height);
 float depth=max(0.,height);
 float haze=fb(vec2(arc*6.,height*1.7-.084*t)+stream(p*17.));
 float finger=n(vec2(arc*365.+height*33.+haze,height*7.-t*.43));
 float ray=fb(vec2(arc*130.+.36*finger,height*7.-t*.14));
 float jet=n(vec2(arc*1110.+.92*ray+height*60.,height*14.-t*1.42));
 float plume=exp(-depth*(34.+32.*ray-16.*haze));
 vec3 col=vec3(.004,.009,.023)+vec3(.017,.044,.088)*exp(-depth*4.)*(1.+1.75*haze);
 col+=sky*exp(-depth*7.)*(.06+.10*haze+.075*ray+.032*finger);
 col+=mix(ice,pearl,.56)*plume*(.197+.48*ray+.16*finger+sq(jet)*.21);
 col+=ice*exp(-depth*123.)*sq(jet)*1.7;
 vec2 a=p+stream(p*28.+vec2(-.05*t,.13*t))*.002+stream(p*87.-.25*t)*.00082;
 float filament=arches(a,.27,79.)*1.03;
 if(height<.19)filament+=arches(a,.119,14.)*1.91*(1.-smoothstep(.135,.19,height));
 if(height<.085)filament+=arches(a,.049,47.)*1.25*(1.-smoothstep(.06,.085,height));
 col+=mix(sky,ice,.61)*filament*(1.+attention*.77)*(.72+jet*.6);
 return col;
}
vec3 granules(vec4 pit,float body,float strength,float heat,float boil){
 vec2 g=(pit.gb-.5)*2.2;
 float l=length(g);
 float s=max(.0,min(pit.r*1.12,.18+(.45-l)*.89+.125*(pit.a-.55)+boil*.055));
 float polarity=dot(g,vec2(.87,-.5))/max(.08,l);
 float depth=smoothstep(.17,.95,body);
 float core=smoothstep(.02,.58,s+.18*(1.-l));
 float light=clamp(.42+.59*polarity+.4*boil,0.,1.);
 float rim=gauss(s*9.)*(.13+.87*light);
 float plasma=.25*gauss(s*7.3)+.85*rim+.045*gauss(s*1.65);
 float bulk=.18+.26*depth+.29*pit.a+.26*boil;
 vec3 c=mix(vec3(.003,.01,.033),vec3(.113,.18,.259),bulk*strength);
 c+=cobalt*(.19*light*sq(l)+.084*light)*strength;
 c+=sky*(.23*gauss((l-.47)*4.3)*light)*strength;
 c*=.65+.53*depth+.58*pit.a;
 c+=cobalt*sq(light)*gauss((s-.21)*9.)*.22;
 c+=mix(ice,silver,heat)*plasma*(.5+.82*heat)*strength;
 c+=silver*pow(max(0.,body-.53),2.)*core*1.2;
 return c;
}
// Two unequal cell populations overturn along the sphere. The compressed
// radial coordinate resolves convection all the way up to the stellar limb.
vec3 star(float longitude,float d,vec2 p,out float border){
 float z=sqrt(max(0.,d*(2.*rad-d)));
 float colat=rad*asin(clamp(z/rad,0.,1.));
 vec2 s=vec2(longitude*(1.-.162*d),colat);

 vec2 u=vec2(longitude,d);
 vec2 offset=stream(u*16.+vec2(.052*t,0.));
 float warble=fb(u*47.+offset*1.4-.19*t);
 float coronaFoam=fb(u*164.+.53*offset+.42*t);
 border=d+.016*(warble+.43*coronaFoam)+.014*n(u*84.+.14*t)+.01*offset.x;
 // A tilted irregular umbra and the comb of hot fibrils around it.
 vec2 a=vec2(longitude-1.023,d-.120-.013*sin(7.*longitude));
 a.x+=.005*sin(.19*t);
 vec2 spotCoord=a*vec2(19.2,53.);
 float bearing=atan(spotCoord.y,spotCoord.x);
 float orbit=length(spotCoord);
 // A smooth magnetic footprint shares the umbra's asymmetry. Keep the
 // fine fluctuations out of the velocity gradient so cells stay coherent.
 float fieldRadius=orbit+.086*sin(bearing*3.+t*.11)+.058*sin(7.*bearing-t*.31)
    +.12*fb(spotCoord*2.3+.038*t);
 float spot=fieldRadius+.12*warble+.074*fb(spotCoord*10.+.15*t);
 float field=1.-smoothstep(.46,1.83,fieldRadius);
 float overturn=1.-.94*field;
 float penumbra=smoothstep(.31,.61,spot)*(1.-smoothstep(.76,1.49,spot));
 float flow=fb(vec2(longitude*4.1,d*10.)+offset*.43+vec2(-.07*t,.02*t));
 float rise=fb(s*6.3+.45*stream(s*9.2)+vec2(.023*t,-.063*t));
 vec2 eddy=stream(s*15.3+vec2(-.044*t,.125*t)+4.*rise);
 vec2 drift=.018*offset+.009*eddy+.0032*stream(s*50.4+eddy*1.4-.28*t);
 s+=vec2(.0028*t,0.)+overturn*drift;
 s.x+=.017*rise*overturn;
 s.y+=(.019*flow+.005*warble+.0006*coronaFoam)*overturn;
 vec4 b=granular(s*25.2);
 vec4 m=granular(s*68.2+eddy*(.17*overturn));
 // Reorient the small cells along the inclined field. Four repeats
 // around the spot close the angular seam. The radial coordinate is
 // advected outward, carrying individual upflows along the penumbra.
 vec2 axis=spotCoord/max(.0001,orbit);
 vec2 tangent=vec2(-axis.y,axis.x)*(128./6.28318531)/max(.24,orbit);
 mat2 footprint=transpose(mat2(tangent,axis*2.76))/32.;
 vec2 dx=dFdx(spotCoord),dy=dFdy(spotCoord);
 vec4 filament=vec4(0.);
 if(penumbra>0.){
  float bend=.64*fb(axis*4.6+spotCoord*2.+.036*t);
  vec2 lane=vec2(bearing*(128./6.28318531)+bend,orbit*2.76-.49*t);
  filament=textureGrad(cells,lane/32.,footprint*dx,footprint*dy);
 }

 float fractal=fb(s*179.+.21*t);
 // Separate overturning periods. The cell boundary stays shared while
 // the upwelling expands from its seed and cooler lanes widen as it drains.
 float life=.5+.5*sin(6.283*b.a+(.34+.19*b.a)*t+rise*4.);
 float youth=.5+.5*sin(6.283*m.a+(.51+.21*m.a)*t+flow*3.);
 life=mix(.5,life,overturn);
 youth=mix(.5,youth,max(overturn,penumbra));
 b.r*=.75+.56*life;
 m.r*=.79+.50*youth;
 b.gb=.5+(b.gb-.5)*(1.12-.22*life);
 m.gb=.5+(m.gb-.5)*(1.09-.17*youth);
 float dark=clamp(.52+1.24*flow+rise*.86-.21*life,0.,1.);
 float heat=clamp(.64+rise*1.12+.47*flow,0.,1.)*(1.-.64*field);
 float shade=clamp(.46+heat*.85+.34*warble,.14,1.2);
 vec3 c=granules(b,dark,shade,heat,warble);
 vec3 k=granules(m,heat,shade,heat,fractal);
 if(penumbra>0.){
  float plumeHeat=.47+.24*filament.a+.16*fractal;
  k=mix(k,granules(filament,plumeHeat,.76,plumeHeat,fractal),penumbra);
 }
 float cluster=smoothstep(.07,.58,life*.54+rise*.71+.48*b.r);
 c=mix(k,c,(.054+.93*cluster)*overturn);
 // No independent wave layer on the photosphere. Highlights come from
 // the cell walls. Limit spicule emission to the outer limb.
 c*=.84+.94*fractal+.37*warble;
 c+=ice*(.015+.028*heat)*(.64+fb(p*319.));
 c*=.79+.25*heat;
 // Sparse hot plumes survive in the umbra. Anchor them to the spot,
 // independently of the much faster photospheric drift.
 if(field>0.){
  vec4 plume=textureGrad(cells,spotCoord*(8.2/32.),dx*(8.2/32.),dy*(8.2/32.));
  float pulse=smoothstep(.73,1.,sin(6.283*plume.a+.48*t));
  float pin=gauss(length(plume.gb-.5)*13.)*pulse;
  vec3 umbra=vec3(.002,.004,.011)+pearl*.18*pin;
  umbra+=vec3(.11,.025,.009)*gauss((spot-.4)*14.);
  float strand=smoothstep(.18,.75,filament.a)*(.33+.67*youth);
  c*=1.-.38*field;
  c+=ice*(.13+.34*attention)*penumbra*strand;
  c=mix(umbra,c,smoothstep(.37,.62,spot));
 }
 c+=ice*gauss(d*52.)*(.36+.65*coronaFoam);
 float glow=gauss((p.x-.374)*7.)*gauss((p.y-.795)*8.);
 c+=silver*glow*.345*(1.+.33*fractal+.61*warble);
 return c;
}
uniform vec4 stage;
vec3 ink(vec2 q){
 vec2 cone=q-vec2(315.,249.);
 cone.x-=cone.y*.51;
 float luminous=gauss(cone.x/(123.-.12*cone.y))*gauss(cone.y/330.);
 float fleck=rand(floor(q*.98)).g-.5;
 vec3 air=vec3(.030,.024,.045)+vec3(.09,.33,.87)*luminous*(.63+.19*fb(.008*q));
 air+=vec3(.08,.26,.57)*gauss(length(cone)/119.)*.48;
 vec2 id=floor(q/13.);
 vec2 star=(fract(q/13.)-rand(id).rg)*13.;
 float bright=smoothstep(.79,.99,rand(id).b);
 air+=mix(vec3(.47,.62,.99),vec3(.92,.67,.49),rand(id).a)*bright*gauss(length(star)/.76)*(.71+.25*sin(id.x+t*.31));
 air+=vec3(.72,.65,.88)*fleck*(.073+.39*luminous);
 return air;
}
vec3 ground(vec2 q,vec3 sun){
 float x=q.x,y=q.y;
 float rough=fb(q*.11),dust=rand(floor(q*1.2)).a;
 float crest=246.+.345*max(0.,x-331.)-.038*max(0.,x-331.)*gauss((x-459.)/90.);
 crest+=max(0.,248.-x)*.2+rough*7.*smoothstep(35.,236.,abs(x-315.));
 float cliff=200.+.013*(y-220.)+60.*smoothstep(441.,602.,y)-37.*smoothstep(602.,689.,y)+rough*12.;
 float rim=264.+(x-200.)*.49+5.*rough;
 vec3 bed=vec3(.032,.016,.025)+vec3(.04,.016,.013)*(.48+dust+rough);
 float veil=gauss((x-474.)/97.)*gauss((y-677.)/255.);
 bed+=vec3(.029,.04,.13)*veil*(.89+rough);
 float left=390.-390.*pow(clamp((y-500.)/524.,0.,1.),5.5);
 float right=420.+1.19*max(0.,y-489.);
 float crack=gauss((x-522.+6.*sin(y*.036))/8.);
 bed+=vec3(.06,.19,.42)*crack*step(448.,y)*(.31+rough);
 bed+=vec3(.02,.066,.20)*gauss((x-left)/18.)*smoothstep(439.,765.,y);
 bed+=vec3(.21,.009,.003)*gauss((x-left-14.)/6.)*gauss((y-781.)/111.);
 bed+=vec3(.08,.21,.38)*gauss((x-right)/32.)*smoothstep(691.,982.,y);
 float top=1.-smoothstep(-2.,6.,y-rim);
 vec3 plate=vec3(.024,.021,.044)+vec3(.045,.08,.16)*(.41+dust+rough)*gauss((y-rim+3.)/34.);
 float beam=y-252.-(x-315.)*.307;
 float shade=smoothstep(312.,325.,x)*(1.-smoothstep(380.,458.,x))*gauss(beam/(1.65+.025*max(0.,x-315.)));
 float hot=gauss((x-316.)/82.)*gauss((y-250.-.227*(x-316.))/13.);
 plate+=vec3(.39,.41,.43)*hot*(.91+.34*dust);
 plate+=vec3(.89,.125,.03)*gauss((x-321.)/43.)*gauss(beam/6.)*(.76+.35*attention);
 plate*=1.-.99*shade;
 bed=mix(bed,plate,top);
 bed*=1.-.74*smoothstep(996.,1460.,x);
 float solid=smoothstep(-1.,1.,x-cliff)*smoothstep(-1.,1.,y-crest);
 float canopy=smoothstep(430.,651.,y)*smoothstep(-15.,12.,x-left)*smoothstep(-11.,21.,right-x);
 vec3 col=mix(sun,bed,max(solid,canopy));
 return col;
}

void main(){
 px=framing.z/res.y;
 vec2 p=(vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)-framing.xy*res)*px+vec2(.375,.786);
 vec2 q=stage.xy+vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/stage.z;
 if(stage.w<.5){outColor=vec4(ground(q,ink(q)),1.);return;}
 vec2 dir=p-origin;
 float lon=rad*atan(dir.x,-dir.y);
 float depth=rad-length(dir);
 vec3 c;
 float edge=depth;
 if(depth<.022)c=corona(lon,-depth);
 if(depth>-.03){
  vec3 s=star(lon,depth,p,edge);
  if(depth>=.022)c=s;
  else c=mix(c,s,smoothstep(-.002,.002,edge));
 }
 c=max(c,vec3(0.));
 c=1.-exp(-1.58*pow(c,vec3(1.06)));
 float grain=rand(floor(gl_FragCoord.xy)).b-.5;
 outColor=vec4(ground(q,c+(.021+.087*sqrt(c.b))*grain),1.);
}`;
export default async function create(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
 if(!gl)throw Error('WebGL2 is required')
 const maps=basis(),ledge=await build(gl)
 let program,U
 function init(){
  program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}'],[gl.FRAGMENT_SHADER,fs]]){
    const obj=gl.createShader(type)
    gl.shaderSource(obj,src);gl.compileShader(obj)
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
    gl.attachShader(program,obj);gl.deleteShader(obj)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  maps.forEach((data,i)=>{
   const dim=Math.sqrt(data.length/4)
   gl.activeTexture(gl.TEXTURE0+i)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,dim,dim,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
   if(i)gl.generateMipmap(gl.TEXTURE_2D)
   gl.uniform1i(gl.getUniformLocation(program,i?'cells':'randomField'),i)
  })
  U=['res','framing','t','attention','stage'].map(k=>gl.getUniformLocation(program,k))
 }
 init();canvas.addEventListener('webglcontextrestored',init)
 return {draw(ctx,w,h,t,portrait,travel=0,view='card'){
   const aspect=w/h,k=Math.min(1,Math.max(0,(aspect-.53)/1.20))
   const inset=Math.max(0,Math.min(.16,103/Math.max(320,innerHeight)-.098))
   const card=view==='card'
   const x=card?.39+.011*k:aspect<.65?.334:.309
   const y=card?.841+.049*k-inset:.247
   const span=.946-.345*k+.88*k*inset
   const scale=card?(.041/82)*h/span:h/1024
   const left=315.-x*w/scale,top=253.-y*h/scale
   const density=Math.min(4608/Math.max(w,h),Math.max(1,ctx.getTransform().a))
   const W=Math.round(w*density),H=Math.round(h*density)
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   const focus=Math.exp(-Math.pow((t%31-14.6)/1.55,4))
   gl.useProgram(program);gl.viewport(0,0,W,H)
   gl.uniform4f(U[4],left,top,scale*W/w,view==="foreground"?0:1)
   gl.uniform2f(U[0],W,H);gl.uniform3f(U[1],x,y,span)
   gl.uniform1f(U[2],t);gl.uniform1f(U[3],focus)
   gl.drawArrays(gl.TRIANGLES,0,3)
   ledge(left,top,scale*W/w,W,H,t)
   ctx.drawImage(canvas,0,0,w,h)
   pilgrim(ctx,x*w,y*h,scale,t,focus)
   return {x:x*w-3.2*scale,y:y*h-78.*scale,color:'#cee7ff',pulse:t%6}
 },dispose(){canvas.removeEventListener('webglcontextrestored',init);gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
