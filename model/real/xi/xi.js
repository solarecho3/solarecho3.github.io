// XI · Justice / Duet · Carmine Return. Native coordinates of the 896x1344 artwork.
// Trace ridge topology once at load. Each live current travels on this graph.
// Centreline thinning keeps branch points connected in the cheek and throat.
function trace(img){
 const w=896,h=1344,n=w*h, c=document.createElement('canvas'); c.width=w;c.height=h;
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
 const rgba=g.getImageData(0,0,w,h).data;
 const area=new Path2D('M248 0 L637 0 L583 76 L667 92 L824 190 L840 420 L714 512 L589 538 L510 601 L455 600 L384 642 L352 730 L361 820 L443 901 L507 990 L501 1110 L458 1150 L420 1086 L388 997 L336 965 L166 913 L47 862 L40 790 L88 703 L74 656 L97 597 L96 549 L144 504 L82 405 L86 360 L248 290 Z');
 g.clearRect(0,0,w,h);g.fillStyle='#fff';g.fill(area);
 const mask=g.getImageData(0,0,w,h).data, l=new Float32Array(n);
 for(let i=0;i<n;i++)l[i]=Math.max(rgba[4*i],rgba[4*i+1],rgba[4*i+2]);
 const m=new Uint8Array(n),q=new Int32Array(n);
 for(let i=2*w;i<n-2*w;i++)if(mask[i*4+3]&&l[i]>29){
  let d=l[i]*4-l[i-2]-l[i+2]-l[i-2*w]-l[i+2*w];
  if(d>31||l[i]>209)m[i]=1;
 }
 const offsets=[-w,-w+1,1,w+1,w,w-1,-1,-w-1];
 for(let step=0;step<10;step++){
  let count=0;
  for(let i=w;i<n-w;i++)if(m[i]){
   let a=m[i-w],b=m[i-w+1],d=m[i+1],e=m[i+w+1],f=m[i+w],j=m[i+w-1],k=m[i-1],r=m[i-w-1];
   let z=a+b+d+e+f+j+k+r;
   if(z<2||z>6||(step%2?(a*d*k+a*f*k):(a*d*f+d*f*k)))continue;
   if((1-a)*b+(1-b)*d+(1-d)*e+(1-e)*f+(1-f)*j+(1-j)*k+(1-k)*r+(1-r)*a===1)q[count++]=i;
  }
  for(let j=0;j<count;j++)m[q[j]]=0;
  if(!count&&step>2)break;
 }
 // Propagate from the eye through connected wire junctions. Bridge isolated
 // engravings with the spherical arrival time, without drawing across gaps.
 const dist=new Uint16Array(n);let first=0,last=0;
 for(let y=315;y<380;y++)for(let x=407;x<495;x++){
  let i=y*w+x;if(m[i]){dist[i]=1;q[last++]=i}
 }
 while(first<last){
  const i=q[first++];
  for(let k=0;k<8;k++){
   let j=i+offsets[k];if(!m[j]||dist[j])continue;
   dist[j]=dist[i]+1;q[last++]=j;
  }
 }
 const out=[];
 function add(i){
  let j=4*i,x=i%w+.5,y=Math.floor(i/w)+.5,dx=x-449,dy=y-359;
  let travel=dist[i]||Math.sqrt(dx*dx+dy*dy);
  if(y>653)travel=travel*.56+(465+(y-653)*1.15)*.44;
  out.push(x,y,travel,0,rgba[j]/255,rgba[j+1]/255,rgba[j+2]/255,1);
 }
 for(let i=w;i<n-w;i++)if(m[i]){
  if(m[i+1]){add(i);add(i+1)}
  if(m[i+w]){add(i);add(i+w)}
  if(m[i+w+1]&&!m[i+1]&&!m[i+w]){add(i);add(i+w+1)}
  if(m[i+w-1]&&!m[i-1]&&!m[i+w]){add(i);add(i+w-1)}
 }
 return {v:new Float32Array(out),connected:last};
}
const fastStrike=true, strikes=5, activeArcs=true
const common=`
precision highp float;
uniform vec2 span,origin;
uniform float px,t;
const float tau=6.28318530718;
const vec3 ice=vec3(.26,.65,1.), cobalt=vec3(.028,.19,1.), fire=vec3(1.,.074,.025), amber=vec3(1.,.43,.086);
float b(float d,float w){d/=w;return 1./(1.+d*d);}
float event(float lag,float duration){
 ${fastStrike?`if(lag>.94){
   lag=.94+.043*(lag-.94);
   duration*=.41;
 }else{duration*=.62;}`:''}
 return b(sin(.5*(${strikes}.*t-lag)),duration*.39);}
float hash(float k){return fract(1072.488*sin(k*57.398));}
`;
const quad=`#version 300 es
out vec2 uv;
void main(){
 vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(pos.x,1.-pos.y);gl_Position=vec4(2.*pos-1.,0.,1.);
}`;
// Shadow conductor, charged conductor, opposite pole and incandescent edge.
const tint=[[.12,.14,.29],[.41,.63,.77],[1.48,.035,.085],[1.55,.33,.26]]
const rgb=(i,fallback)=>tint?'vec3('+tint[i].map(v=>v.toFixed(3)).join(',')+')':fallback
const metalFinish=`// Amethyst signal and gold conductor share a silver core.
uniform vec4 artBox;
uniform vec2 screenSize;
vec3 silver(vec3 rgb){
 vec2 pos=artBox.xy+artBox.zw*vec2(gl_FragCoord.x/screenSize.x,1.-gl_FragCoord.y/screenSize.y);
 float peak=max(rgb.r,max(rgb.g,rgb.b));
 float y=.56*peak+dot(rgb,vec3(.13,.26,.10));
 float polarity=smoothstep(-.42,.43,(rgb.r-rgb.b)/max(.0001,peak));
 vec3 a=mix(${rgb(0,'vec3(.38,.13,1.34)')},${rgb(1,'vec3(.86,.49,1.61)')},smoothstep(.06,.74,y));
 vec3 b=mix(${rgb(2,'vec3(1.38,.54,.075)')},${rgb(3,'vec3(1.47,1.07,.44)')},smoothstep(.09,.73,y));
 vec3 ink=mix(a,b,polarity);
 return pow(y,1.07)*mix(ink,vec3(1.,.953,.88),smoothstep(.78,1.44,y));
}`;
const world=`#version 300 es
`+common+`
uniform sampler2D image0,grain,spill;uniform int skyOnly;
in vec2 uv;
out vec4 frag;
${metalFinish}
// Restframe star chart, slowed for Duet.
float star(vec2 p,float scale){
 vec2 q=p/scale,i=floor(q);
 vec4 h=textureLod(grain,(i+.5)/256.,0.);
 // Express offsets in physical pixels, with the same circular PSF in both axes.
 vec2 d=(fract(q)-h.xy*.75-.125)*scale*px;
 float mag=pow(h.z,3.6);
 float radius=max(.68,(.34+.39*mag)*px);
 float rr=dot(d,d)/(radius*radius);
 float pulse=.87+.13*cos(h.w*tau+(1.+floor(h.x*2.))*t);
 return mag*pulse*(1.45*exp(-rr)+.038*exp(-rr*.12));
}
float tex(vec2 p){return texture(grain,p/256.).x;}
float neb(vec2 p){return .51*tex(p)+.26*tex(p*2.22)+.15*tex(p*5.71)+.08*tex(p*11.7);}
// Each tower grows along a separate perspective ray. Recessed window strips,
// steel facing, vertical conductors and transverse service decks.
vec3 facades(vec2 p,float density,float seed){
 vec2 f=p-vec2(414.,327.);
 float a=atan(f.x,f.y);
 float j=a*density+seed;
 float n=floor(j),k=fract(j);
 float scale=hash(n)+.2;
 float r=length(f);
 float roof=190.+160.*scale+hash(n+9.)*214.;
 float delay=4.19+.0022*(r-500.)+.61*scale;
 float light=event(delay,.91);
 float facing=(.42+.58*hash(n-3.))*(.25+.75*step(.073,k));
 float ledge=log(max(1.,r/roof))*58.;
 float row=floor(ledge),s=fract(ledge);
 float pane=k*9., m=hash(floor(pane)+29.*n+row*3.132);
 float vertical=step(.65,fract(pane));
 float lamp=step(.79,m)*vertical*step(.43,s);
 float strip=step(.969,k)+.87*b(k-.147,.011)*step(.3,scale);
 float deck=b(s-.045,.072)*step(.33,hash(row+7.*n));
 float power=.25+.75*light;
 float hot=hash(row*1.573+n+seed);
 vec3 oxide=mix(cobalt,fire,smoothstep(.17,.82,hot));
 vec3 shade=cobalt*(.023+.14*scale+.09*m)*facing;
 shade+=oxide*deck*.46;
 shade+=strip*mix(cobalt,fire,scale)*(.28+.9*power);
 shade+=mix(amber,ice,step(.78,hot))*lamp*(.15+2.*light)*(.37+.66*hash(row+seed));
 shade+=fire*.37*light*step(.69,m);
 shade+=ice*.41*step(.94,s)*step(.75,fract(.1*row))*(1.-vertical);
 float silhouette=smoothstep(.06,.18,k)*(1.-smoothstep(.7,1.,k));
 shade*=smoothstep(0.,6.,ledge)*silhouette*(.34+.76*hash(n+12.));
 shade*=.16+.84*step(.36,hash(floor(ledge/9.)+n*5.3));
 shade+=.24*ice*b(k-.12,.006)*step(.35,hash(n));
 shade+=b(ledge,.16)*oxide*step(0.,ledge)*step(roof,r);
 // Reuse the towers' exact local pane and ledge coordinates.
 float tauCity=mod(${strikes}.*t-.94+tau,tau);
 float age=tauCity-.00455*r-.24*scale;
 ${fastStrike?'age=tauCity-(.00455*r+.24*scale)*.043;':''}
 float seam=min(abs(k-.072),abs(k-.945));
 float gap=abs(fract(pane)-.64);
 float arc=b(seam,.004)+b(gap,.038)*step(.66,hot)+b(s-.045,.039)*step(.58,hash(row+n));
 float flow=b(age,.098)+.56*b(age-.18,.042)+.32*b(age-.42,.143);
 float relay=step(.74,hash(row*.43+n))*b(age-.51-.13*hot,.024);
 flow+=relay+.29*b(age-.68,.34)*step(.74,hash(n));
 shade+=mix(ice,amber,hot)*flow*arc*smoothstep(0.,2.,ledge)*1.46;
 ${fastStrike?'shade*=.68;':''}
 return shade;
}
void main(){
 vec2 p=uv*span+origin;
 vec2 q=p-vec2(449.,354.);
 float r=length(q);
 float x=p.x,y=p.y;
 float strike=event(.94,.49);
 vec4 g=texture(grain,(p*.83)/256.);
 // A shadowed side of the heavens opposite the populated side.
 vec2 sky=p*.003;
 float h=neb(sky+neb(.95*sky+vec2(sin(t),cos(t))*.24));
 float cloud=pow(h,3.)*b(y+.47*x-20.,149.);
 vec3 space=vec3(.001,.003,.012)+cloud*(ice+.5*cobalt)*(.26+.31*g.z);
 space+=star(p,32.)*(ice+.29)*.83+star(p,89.)*vec3(1.,.77,.54)*1.66+star(p,14.)*ice*.38;
 space+=.15*cobalt*b(r,236.);
 float district=smoothstep(638.,935.,x);
 float left=1.-smoothstep(-120.,38.,x);
 float slope=y-.26*x;
 float skyline=smoothstep(683.,1020.,slope);
 district+=left*skyline;
 vec3 city=facades(p,11.8,3.1)+facades(p,39.5,9.4)*.59;
 city*=.32+.72*pow(.5+.5*sin(62.*atan(q.x,q.y)+.13*sin(q.y*.04)),5.);
 city+=facades(p,5.2,8.75)*.64;
 city*=.27+.67*smoothstep(.36,.94,cos(12.*atan(q.x,q.y)));
 float warm=event(4.24+.0014*r,.78);
 city+=fire*.087*warm;
 city+=amber*b(r-961.,158.)*.12*warm;
 city+=event(4.1+.0012*r,.2)*vec3(1.,.22,.02)*.22*b(y-1049.,289.);
 city*=.75+left*.74;
 city+=b(r-988.,258.)*(.06*cobalt+fire*.065*event(5.17,1.));
 vec3 backdrop=space+city*min(1.,district);
 vec3 texel=texture(image0,p/vec2(896.,1344.)).rgb;
 // Suppress the underlying face wire while retaining the original material.
 float cut=mix(806.,504.,smoothstep(442.,644.,y));
 float steel=smoothstep(cut-130.,cut,x)+smoothstep(778.,995.,y);
 float weight=smoothstep(0.,47.,x)*(1.-smoothstep(831.-157.*smoothstep(486.,935.,y),896.,x));
 float film=smoothstep(.006,.145,max(max(texel.r,texel.g),texel.b));
 float go=event(3.82+.0021*(y-721.)+.00064*abs(x-440.),.85);
 float release=event(1.1+r*.0043,.62);
 ${fastStrike?'go*=.61;release*=.63;':''}
 vec3 bed=texel*mix(.20+.42*release,.56+.29*go,min(1.,steel));
 bed+=amber*go*smoothstep(.52,.94,texel.r)*.81*smoothstep(624.,1084.,y);
 bed+=fire*.079*go*b(length(p-vec2(469.,1098.)),189.);
 // Recede the shoulder of the city along its own perspective grid,
 // avoiding a straight join through the towers.
 float shore=(1.-smoothstep(458.,803.,y))*smoothstep(156.,421.,y);
 float towers=smoothstep(559.,831.,x+h*31.+61.*cos(16.*atan(q.x,q.y)));
 float emerge=towers*smoothstep(743.,924.,y);
 weight*=1.-emerge*.86;
 vec3 skyLight=space*(1.-weight*film);
 if(skyOnly==1){frag=vec4(skyLight,0.);return;}
 vec3 c=mix(city*min(1.,district),bed+city*.31*emerge,weight);
 c+=fire*event(4.52+.0015*abs(x-411.),.56)*.43*b(length(p-vec2(466.,1085.)),196.);
 c+=amber*event(4.82+.0027*abs(x-456.),.4)*max(smoothstep(.6,1.,texel.r)*weight,0.)*smoothstep(893.,1220.,y);

 // Light stretches down the axis as a blade, narrowing into the tear.
 float axial=abs(q.x);
 float height=clamp(-q.y/365.,0.,1.);
 float width=.36+height*6.5;
 float energy=event(.1+.82*(1.-height),.52);
 float fall=event(.1+.82*(1.-height),.132);
 float reach=1.-smoothstep(-3.,17.,q.y);
 float blade=b(axial,width*.61)+.67*b(axial-width,.47);
 c+=reach*(ice+.33*cobalt)*(.41+1.6*energy)*blade;
 c+=reach*(cobalt*.67+ice*.19)*b(axial,18.)*(.32+energy);
 c+=reach*(ice+.87*vec3(1.))*fall*(b(axial,9.)+.25*b(axial,59.));
 c+=(ice+vec3(.32))*b(r,20.)*(.56+1.7*strike);
 c+=ice*strike*(b(q.y,1.)*b(q.x,127.)+.61*b(r,91.));
 c+=fire*event(2.98,.5)*b(length(p-vec2(252.,668.)),22.);
 float cost=event(4.6,.51);
 ${fastStrike?'cost*=.55;':''}
 vec2 jaw=p-vec2(480.,1102.);
 c+=(amber+.38*fire)*cost*(.21*b(length(jaw),46.)+b(jaw.y+.24*jaw.x,1.2)*b(jaw.x,126.));
 c+=ice*.24*release*b(y-470.,63.)*b(x-420.,199.);
 c+=cobalt*.13*release*b(r-113.,186.);
 ${fastStrike?'c*=1.-.23*strike*b(r,105.);':''}
 vec3 finish=silver(c);
 ${fastStrike?`
 // A grazing footlight, masked to the relief of the lower city.
 float up=smoothstep(912.,1358.,y)*b(x-437.,482.);
 float patina=dot(texel,vec3(.3,.54,.16));
 float bevel=max(0.,-dFdy(patina))*px;
 float catchLight=.11+.68*smoothstep(.02,.48,patina)+.55*min(1.,bevel*6.);
 float gild=up*(.84+.16*go)*catchLight;
 finish*=1.-gild*vec3(.014,.142,.335);
 finish+=gild*vec3(.149,.080,.016);
 `:''}
 ${activeArcs?`
 // Screen-space irradiance is evaluated from the same leaders and restrikes.
 vec2 st=gl_FragCoord.xy/screenSize;
 float flux=texture(spill,st).r;
 float relief=dot(texel,vec3(.31,.5,.19));
 vec2 slopeWall=vec2(dFdx(relief),dFdy(relief));
 vec2 toStrike=vec2(dFdx(flux),dFdy(flux));
 float catches=clamp(.52+dot(slopeWall,toStrike)*110.,.09,1.);
 float metal=.15+smoothstep(.008,.32,relief)*1.3+.55*min(1.,length(slopeWall)*9.);
 float radiant=(1.-exp(-2.6*flux))*(.1+catches*metal)*smoothstep(510.,740.,y);
 vec3 reflected=vec3(.36,.38,.46);
 finish+=reflected*radiant*(1.-min(finish,vec3(1.))*.81);
 `:''}
 frag=vec4(finish+(skyOnly==2?skyLight:vec3(0.)),1.);
}`;

const wires=`#version 300 es
`+common+`
layout(location=0) in vec4 info;
layout(location=1) in vec4 pigment;
out vec3 light;
void main(){
 vec2 p=info.xy;
 float distanceToEye=info.z;
 float stroke=event(1.+distanceToEye*.0044,.174);
 float after=event(1.16+distanceToEye*.0044,.68);
 vec3 copper=mix(ice,amber,smoothstep(389.,1136.,p.y));
 float hot=smoothstep(.1,.71,max(pigment.r,pigment.b));
 float budget=clamp(px,.52,1.42);
 float flicker=.28+.72*pow(.5+.5*cos(.065*p.x+.021*p.y+.012*distanceToEye-6.*t),6.);
 light=(pigment.rgb*(.30+.22*after)+(.67*hot+.11)*copper*stroke*(.34+1.31*flicker))*budget;
 light*=.41+.59*smoothstep(71.,346.,p.y);
 gl_Position=vec4((p-origin)/span*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const flow=`#version 300 es
`+common+`
layout(location=0) in vec4 data;
layout(location=1) in vec4 tint;
out vec3 light;
void main(){
 vec2 p=data.xy;
 float power=event(data.z,.083+data.w*.017);
 float heat=event(data.z+.19,.54);
 float a=.5+.5*cos(12.*t+tint.a*47.);
 float size=.59+data.w*(.54+.63*a+.82*power);
 light=tint.rgb*((.055+.12*a)*(.49+.37*heat)+.76*power+.14*heat);
 if(data.z>7.){
   // Sparks follow individual conductor rails into each district.
   float s=fract(tint.a+t*2./tau);
   p=mix(vec2(430.,334.),p,.48+s*.6);
   float snap=event(4.61+.0016*length(p-vec2(478.,1094.)),.51);
   light=smoothstep(543.,821.,p.x+max(0.,p.y-653.)*.49)*smoothstep(382.,695.,p.y)*tint.rgb*(.024+1.34*snap)*smoothstep(.015,.25,s)*(1.-smoothstep(.77,1.,s));
   size=.86+data.w*1.26;
 }
 if(data.z<1.){
   float d=fract(tint.a+t*3./tau);
   p.y=d*352.;
   power=event(.1+d*.82,.38);
   light*=.39+1.4*power;
 }
 gl_PointSize=max(1.,size*px);
 gl_Position=vec4((p-origin)/span*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const glint=`#version 300 es
precision highp float;
in vec3 light;
out vec4 frag;
${metalFinish}
void main(){vec2 p=2.*gl_PointCoord-1.;frag=vec4(silver(light)*(1.-smoothstep(.07,1.04,dot(p,p))),0.);}
`;
const strand=`#version 300 es
precision highp float;
in vec3 light;
out vec4 frag;
${metalFinish}
void main(){frag=vec4(silver(light),0.);}`;

function currents(rng){
 const out=[];
 // Manually landmarked routes of the tear. Each branch has its own
 // spatial jitter, contact delay and discharge width.
 function river(path,start,end,spread,falloff){
  let lens=path.map(([x,y],i)=>i?Math.hypot(x-path[i-1][0],y-path[i-1][1]):0);
  let len=lens.reduce((s,d)=>s+d,0),L=0;
  for(let j=1;j<path.length;j++){
   const [x0,y0]=path[j-1],[x1,y1]=path[j];
   for(let k=0;k<lens[j]*6;k++){
    const u=k/(lens[j]*6),v=(L+u*lens[j])/len;
    let phase=start+(end-start)*v;
    let hot=Math.min(1,Math.max(0,(phase-2)*.49));
    const width=spread*Math.pow(rng(),2),angle=rng()*Math.PI*2,s=(.26+rng()*.86)*falloff;
    let x=x0+u*(x1-x0)+width*Math.cos(angle),y=y0+u*(y1-y0)+width*Math.sin(angle);
    out.push(x,y,phase,.28+rng()**4*2.6,(.24+.92*hot)*s,(.72-.28*hot)*s,(1.-.86*hot)*s,rng());
   }
   L+=lens[j];
  }
 }
 river([[448,356],[424,362],[403,385],[406,398],[362,423],[353,448],[323,448],[287,455]],1,1.89,9,.69);
 river([[433,370],[410,413],[368,434],[328,471],[280,498],[293,511],[264,550],[240,552],[212,575],[172,572],[104,577]],1,2.85,4,.63);
 river([[452,370],[493,410],[549,420],[504,461],[459,491],[431,493],[386,471],[317,492],[278,495]],1,2.29,5,.59);
 river([[267,552],[280,591],[263,625],[253,665],[223,735],[248,818],[286,864],[329,905],[374,938],[419,978],[458,1048],[482,1092]],1.91,4.69,9,.32);
 river([[525,435],[644,477],[595,516],[549,554],[518,591],[466,588],[414,615],[371,643],[351,707],[355,763],[343,805],[356,832],[398,851],[425,892],[449,915],[456,967],[507,992],[498,1039],[485,1099]],1.51,4.69,5,.53);
 river([[485,1099],[468,1131],[426,1163],[339,1197],[301,1238],[268,1244],[242,1269],[194,1288],[162,1319],[110,1326],[91,1344]],4.69,5.94,11,.83);
 for(let i=0;i<7200;i++){
  const v=rng(), u=(rng()-.5)*2;
  out.push(449+Math.sign(u)*u*u*176,0,.1+v*.82,.27+rng()**7*2.3,.24,.66,.96,v);
 }
 for(let j=0;j<240;j++){
  const b=rng()*2-1,angle=b*1.28+1.28;
  const length=418+rng()*1424;
  for(let k=0;k<76;k++){
   const x=430+Math.cos(angle)*length;
   const y=334+Math.sin(angle)*length;
   const z=rng();
   out.push(x+rng()*6,y+rng()*4,8,rng()**5*1.37,.9,.09+.52*z,.02+.28*z,rng());
  }
 }
 return new Float32Array(out);
}

// Path length is measured on the connected trace, not distance from the eye.
// Split additive passes give the hot core and its dim corona independent widths.
const discharge=`#version 300 es
`+common+`
layout(location=0) in vec4 segment; uniform int bounce;
layout(location=1) in vec4 detail;
out vec3 current;
void main(){
 float d=segment.z;
 float progress=mod(${strikes}.*t-.94+tau,tau);
 float age=progress-d*.00386;
 float train=exp(-max(0.,age)*1.64)*smoothstep(-.08,.055,age);
 float core=b(age,.051)+.46*b(age-.22,.034)+.18*b(age-.42,.064);
 float spark=.35+.65*pow(.5+.5*sin(22.*t+.49*d+detail.y*1.21),3.);
 float charge=(core*(.8+spark)+train*(.32+spark))*smoothstep(.0,.22,progress);
 // Channels with many descendants stay ionized. A restrike races
 // down the same branches, faster than the first leader.
 float mainPath=smoothstep(7.,42.,detail.w);
 float hold=smoothstep(.025,.11,age)*(1.-smoothstep(.46,1.63,age));
 float junction=floor(log2(1.+detail.w));
 float second=progress-1.76-.00253*d;
 float branch=hash(junction+floor(detail.z*.23));
 float echo=b(second,.038)+.46*b(second-.157,.026)+.24*b(second-.34,.033);
 float shorts=b(age-.32-.37*branch,.021)*step(.64,branch);
 float tremor=.78+.16*sin(67.*t+3.*junction)+.06*cos(93.*t+d*.025);
 charge+=hold*(.31*mainPath*tremor+.81*shorts);
 charge+=smoothstep(.06,.24,age)*echo*(.13+.74*branch+.22*mainPath);
 float bridge=step(500.,detail.w);
 float sustained=smoothstep(-.02,.095,age)*(1.-smoothstep(.96,2.08,age));
 charge+=bridge*sustained*(.33*tremor+.16*spark+.33*b(age-.77,.053)+.27*b(age-1.14,.034));
 charge*=1.-smoothstep(5.65,tau,progress);
 ${fastStrike?`
 // Five strikes per 24s. A leader crosses in 0.23s. The return lights the
 // completed path almost together, then each district loses charge.
 progress*=.6;
 age=progress-.000143*d;
 float zone=hash(floor(segment.x/67.)+17.*floor(segment.y/85.));
 float trail=smoothstep(-.012,.018,age)*exp(-max(0.,age)*(3.8+zone*2.));
 float contact=b(age,.024);
 float restrike=b(progress-.221+.000023*d,.021)+.39*b(progress-.306,.014);
 float grounding=smoothstep(.0,.07,progress)*(1.-smoothstep(.82,1.66,progress));
 charge=grounding*(.42*contact+.38*trail*(.4+spark)+.39*restrike*(.54+mainPath));
 charge*=mix(.41,1.,mainPath)*(.76+.24*zone);
 charge+=bridge*grounding*(.21*trail+.33*contact+.21*restrike);
 core=contact;
 `:''}
 float width=segment.w;
 float displaced=(.07+.44*detail.x)*(1.-.76*mainPath)*(.31+.69*core);
 vec2 pos=segment.xy+displaced*vec2(sin(.87*d+detail.y*2.+t*24.),cos(d*.53+t*17.));
 float halo=float(gl_InstanceID);
 float size=mix(.46+width*.73,4.+9.*width,halo);
 float diam=max(1.65+.65*bridge,size*px);
 gl_PointSize=diam;
 vec3 hot=mix(${rgb(1,'vec3(.68,.33,1.58)')},${rgb(1,'vec3(.89,.52,1.57)')},detail.x);
 hot=mix(hot,vec3(1.,.94,.87),core*.57);
 ${fastStrike?`hot=mix(vec3(.86,.9,.99),vec3(.93,.986,1.),core);
 hot=mix(hot,vec3(.5,.61,.93),.7*halo);`:''}
 current=hot*charge*(.54+.59*width)*mix(2.6,.155,halo)*px/diam;
 if(bounce==1){
   // A second pair of splats deposits local energy on nearby walls and roofs.
   float radius=mix(31.,86.,halo);
   gl_PointSize=max(2.,radius*px);
   float flux=charge*(.44+width)*(.56+.56*bridge);
   current=vec3(flux*mix(.029,.0033,halo),0.,0.);
 }
 if(charge<.001)pos=origin-span;
 gl_Position=vec4((pos-origin)/span*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const corona=`#version 300 es
precision highp float;
in vec3 current;
out vec4 frag;
void main(){vec2 q=gl_PointCoord*2.-1.;frag=vec4(current*exp(-4.6*dot(q,q)),0.);}`;

// Sample two terminals on the silhouette. The same discharge has a stable
// channel, a moving leader, an occasional fork, and a much fainter return.
// Secondary leaders use paired contacts on the contour and the same mapped
// conductors as the primary discharge. Geometry only changes on a new short.
function shortPaths(contour,veins,wire){
 let seed=52239
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const points=[],districts=[]
 // Pin the contacts to the bright ridge of the brow, bridge and upper lip.
 for(const [index,x] of [[1,259],[2,241],[3,226],[6,151],[7,128],[10,86],[16,127],[17,109],[18,98]])contour[index][0]=x
 for(let i=0;i<veins.length;i+=8){
  const x=veins[i],y=veins[i+1]
  if(y>659&&y<1300&&(x>493||y>951&&x<355))districts.push([x,y])
 }
 const bands=[districts.filter(p=>p[1]<860),districts.filter(p=>p[1]>=860&&p[1]<1080),districts.filter(p=>p[1]>=1080)]
 function channel(a,b,start,life,gain,id,face=false,depth=0){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)
  if(length<3)return
  const nx=-dy/length,ny=dx/length,offset=[0],scale=face?.27:.41
  offset[32]=0
  for(let m=16;m>=1;m/=2)for(let i=m;i<32;i+=2*m){
   offset[i]=(offset[i-m]+offset[i+m])/2+(rand()-.5)*scale*length*Math.pow(m/16,.78)
  }
  const bend=face?8+rand()*9:(rand()>.5?1:-1)*length*(.096+.091*rand())
  // Deflect around a displaced central knot, then return to the fixed gap.
  const hinge=.28+.44*rand()
  const sweep=f=>bend*(.66*Math.sin(Math.PI*f)+.34*Math.min(f/hinge,(1-f)/(1-hinge)))
  const roots=[]
  for(let i=0;i<32;i++){
   const count=Math.max(1,Math.ceil(Math.hypot(length/32,offset[i+1]-offset[i])*3))
   for(let j=0;j<count;j++){
    const f=(i+j/count)/32
    const h=offset[i]+(offset[i+1]-offset[i])*j/count+sweep(f)
    const x=a[0]+dx*f+nx*h,y=a[1]+dy*f+ny*h
    if(i%8===0&&i&&j===0)roots.push([x,y])
    points.push(x,y,start,life,f,gain*(depth?1-f*f:1),rand(),id+depth)
   }
  }
  if(depth===2||length<11)return
  const count=depth?(rand()<.43?1:0):length>36?2:1
  const side=rand()<.5?-1:1
  for(let j=0;j<count;j++){
   const root=roots[j===0?Math.floor(rand()*2):2]
   const skew=(j?-side:side)*length*(.21+.23*rand()),along=.15+.18*rand()
   const tip=[root[0]+dx*along+nx*skew,root[1]+dy*along+ny*skew]
   channel(root,tip,start+.02+rand()*.032,life*(.56+.26*rand()),gain*(.58+.3*rand()),id,false,depth+1)
  }
 }
 // Match the nostril rim to the thinned image wire. For each edge
 // contact, find a nearby building conductor on the far side of the gap.
 function snap(array,x,y){
  let best=Infinity,k=0
  for(let i=0;i<array.length;i+=8){
   const d=(array[i]-x)**2+(array[i+1]-y)**2
   if(d<best){best=d;k=i}
  }
  return [array[k],array[k+1]]
 }
 const nares=[[129,445,172,484],[153,448,181,483],[174,458,203,486],[135,465,161,447]].map(([x,y,u,v])=>[snap(wire,x,y),snap(wire,u,v)])
 const rim=[[349,822],[350,760],[352,711],[370,646],[394,625],[438,606],[481,592],[514,595],[558,561],[600,520],[680,520],[725,505]]
 const pairs=rim.map(([x,y],i)=>{
  const a=snap(wire,x,y),b=snap(veins,x+(i<4?26:9)+i%3*4,y+(i<4?8:18)+i%4*4)
  return [a,b,Math.hypot(a[0]-b[0],a[1]-b[1])]
 }).filter(pair=>pair[2]>9&&pair[2]<49)
 for(let cycle=0;cycle<strikes;cycle++){
  const strike=(cycle*24+12*.94/Math.PI)/strikes
  for(let k=0;k<3;k++){
   const [a,b]=nares[(cycle+k)%nares.length]
   channel(a,b,strike+[.062,.26,.56+rand()*.15][k],.19+.09*rand(),[1.16,1.04,.62][k],rand())
  }
  for(const [a,b,d] of pairs){
   if(rand()>Math.min(1,30/d))continue
   const when=strike+.084+rand()*.21
   channel(a,b,when,.32+rand()*.16,1.16,rand())
   if(rand()<24/d)channel(b,a,when+.31+rand()*.41,.21+.14*rand(),.66,rand())
  }
  for(const [lo,hi] of [[0,6],[7,13],[14,21],[22,26]]){
   for(let k=0;k<4;k++){
    const i=lo+Math.floor(rand()*(hi-lo))
    channel(contour[i],contour[i+1+(rand()<.35?1:0)],strike+rand()*.12+[.01,.24,.53+rand()*.45,.84+rand()*.45][k],.21+.14*rand(),[1.04,1.22,.83,.44][k],rand())
   }
  }
  // Sample the far contact across a gap, rejecting pairs on a single rail.
  for(let i=0;i<55;i++){
   const group=bands[i%3],a=group[Math.floor(rand()*group.length)]
   if(!a)break
   const distance=19+48*rand(),sign=rand()<.5?-1:1
   const angle=Math.atan2(449-a[0],a[1]-354)+(rand()-.5)*1.02
   const tx=a[0]+sign*Math.cos(angle)*distance,ty=a[1]+sign*Math.sin(angle)*distance
   let best=15,end
   for(const p of group){
    if(Math.abs(p[0]-tx)>best)continue
    const d=Math.hypot(p[0]-tx,p[1]-ty)
    if(d<best){end=p;best=d}
   }
   if(!end)continue
   const delay=.235+1.28*rand()**1.65,id=rand()
   const strength=1.23*Math.exp(-1.34*(delay-.235))*(.88+.31*rand())
   channel(a,end,strike+delay,.34+.23*rand(),strength,id)
  }
 }
 return new Float32Array(points)
}
function coronaPaths(veins,wire){
 const contour=[[262,245],[257,281],[247,302],[217,318],[192,330],[174,342],[143,352],[111,359],[96,378],[86,402],[90,425],[105,450],[127,474],[144,498],[143,510],[137,522],[119,534],[105,546],[91,558],[98,585],[99,610],[100,618],[89,630],[82,642],[76,654],[79,666],[88,690],[83,714],[79,726]];
 if(fastStrike)return shortPaths(contour,veins,wire)
 let seed=41451
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const out=[]
 for(let cycle=0;cycle<3;cycle++)for(const [first,last,onset] of [[0,5,1.36],[7,13,1.98],[16,25,2.73]]){
  let moment=cycle*8+onset+rand()*.42
  const total=2+Math.floor(rand()*4)
  for(let j=0;j<total;j++){
   const i=first+Math.floor(rand()*(last-first))
   const [x,y]=contour[i], [u,v]=contour[i+1+Math.floor(rand()*3)]
   const reach=(activeArcs?10:5)+rand()**2*25,life=(activeArcs?.19:.11)+rand()*.21
   const chord=Math.max(1,Math.hypot(u-x,v-y)),nx=(y-v)/chord,ny=(u-x)/chord
   const knots=Array.from({length:15},()=>rand()-.5)
   const fork=rand()<.42
   for(let k=0;k<=200;k++){
    const f=k/200,step=f*13,m=Math.floor(step),w=step-m
    const bend=Math.sin(f*Math.PI)
    const jitter=(knots[m]*(1-w)+knots[m+1]*w)*bend
    const bow=reach*4*f*(1-f)*(1.12-.24*f)+2.7*jitter
    const a=x+(u-x)*f+(activeArcs?nx*bow:-reach*bend+9*jitter)
    const b=y+(v-y)*f+(activeArcs?ny*bow:4*jitter)
    out.push(a,b,moment,life,f,1,rand(),i)
    if(fork&&f>.46&&f<.8)out.push(a-(f-.46)*(activeArcs?31:42),b+(f-.46)*(activeArcs?21*Math.cos((f-.46)*5.):12),moment,life,f,(.8-f)*1.8,rand(),i)
   }
   moment+=.09+rand()*.26
  }
 }

 return new Float32Array(out)
}
// Rooftop bridges are extra edges in the existing discharge, sampled every
// quarter pixel and bound to the actual arrival time at each terminal.
function connect(veins){
 const gaps=[
  [475,786,554,754,2.74],[554,754,642,716,2.91],[642,716,739,752,3.05],
  [438,853,520,869,3.18],[520,869,605,812,3.32],[605,812,728,786,3.43],
  [300,970,223,1031,3.27],[223,1031,128,1066,3.45],
  [527,962,631,1008,3.52],[631,1008,698,1089,3.68],
  [312,1046,226,1114,3.74],[226,1114,118,1186,3.92],
  [497,1101,611,1138,4.08],[611,1138,740,1205,4.23]
 ]
 let seed=7182
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function terminal(x,y){
  let best=Infinity,id=0
  for(let i=0;i<veins.length;i+=8){
   const d=(x-veins[i])**2+(y-veins[i+1])**2
   if(d<best){id=i;best=d}
  }
  return veins.slice(id,id+3)
 }
 const out=[]
 function edge(a,b,gain,fork){
  const [x,y,d]=a,[u,v,e]=b,len=Math.hypot(u-x,v-y)
  const n=Math.ceil(len*4),nx=(y-v)/len,ny=(u-x)/len
  const knots=Array.from({length:39},()=>rand()-.5)
  for(let i=1;i<n;i++){
   const f=i/n,q=f*36,k=q|0
   const offset=Math.sin(Math.PI*f)*(len*.036+3.1*(knots[k]+(knots[k+1]-knots[k])*(q-k))+1.4*Math.sin(15*f)+(fastStrike?len*(.043*Math.sin(8*f)+.021*Math.sin(19*f)):0))
   const X=x+(u-x)*f+nx*offset,Y=y+(v-y)*f+ny*offset
   const arrival=d+(e-d)*f+Math.sin(Math.PI*f)*Math.max(0,len-Math.abs(e-d))*.28
   out.push(X,Y,arrival,gain*(fork?1-f*.72:1),1,rand(),X*.135+Y*.04,activeArcs?(fork?501:502):(fork?1:6))
   if(!fork&&i===Math.floor(.42*n))edge([X,Y,arrival],[X+(u-x)*.18+nx*11,Y+(v-y)*.18+ny*11,arrival+21],.29,true)
  }
 }
 for(const [x,y,u,v] of gaps)edge(terminal(x,y),terminal(u,v),.53,false)
 const all=new Float32Array(veins.length+out.length)
 all.set(veins);all.set(out,veins.length);return all
}
const coronaVS=`#version 300 es
`+common+`
layout(location=0) in vec4 info;
layout(location=1) in vec4 part;
out vec3 current;
void main(){
 float age=(t*12./3.14159265-info.z)/info.w;
 float gate=smoothstep(.0,.14,age)*(1.-smoothstep(.38,1.,age));
 float voltage=gate*(.36+.64*b(age-.23,.16)+.34*b(age-.62,.048));
 float glow=float(gl_InstanceID);
 float size=max(1.46,mix(.98,7.5,glow)*px);
 float energy=voltage*part.y*step(part.x,age*4.8)*(.73+.27*part.z);
 vec2 pos=info.xy+${activeArcs?".34":"1."}*sin(part.x*3.14159)*vec2(1.65*sin(33.*age+part.x*13.),.64*cos(55.*age+part.x*27.));
 if(energy<=0.)pos=origin-span;
 current=${rgb(1,'vec3(.86,.58,1.65)')}*energy*mix(.68,.082,glow)*px/size;

 ${fastStrike?`
 float depth=floor(part.w);
 // Keep a continuous silver thread. Color only the faint sheath inside the span.
 float interior=smoothstep(0.,.18,min(part.x,1.-part.x));
 vec3 ion=.76+.24*cos(tau*(part.w+.19*part.x+vec3(.0,.32,.66)));
 vec3 hue=mix(vec3(.92,.95,1.),ion,interior*(.07+.45*glow));
 size=max(1.88,mix(1.32,7.,glow)*px);
 // The residual current revisits the same ionized gap. Each channel wanders
 // laterally as a whole, with contacts pinned even through the final flicker.
 float tail=smoothstep(.0,.075,age)*(1.-smoothstep(.43,1.,age));
 float pulse=.29+.86*b(age-.135,.058)+.73*b(age-.32-.12*fract(part.w),.044)+.5*b(age-.62,.045);
 float interval=(t*12./3.14159265-info.z)*(16.+9.*fract(47.*part.w))+part.w*23.;
 float tick=floor(interval);
 float unstable=mix(hash(tick+part.w*811.),hash(tick+1.+part.w*811.),smoothstep(.58,.98,fract(interval)));
 pulse*=.24+1.24*smoothstep(.09,.58,unstable);
 pulse+=.34*b(age-.14,.048);
 size*=1.-.14*depth;
 energy=tail*part.y*step(part.x,age*12.)*pulse*(.83+.17*part.z);
 pos=info.xy+sin(part.x*2.*tau)*vec2(.82*sin(6.*age+part.x*6.+part.w*13.),.91*cos(7.*age-part.x*8.+part.w*14.));
 if(energy<.001)pos=origin-span;
 current=hue*energy*mix(1.22,.235,glow)*max(.84,px)/size;
 `:''}
 gl_PointSize=size;
 gl_Position=vec4((pos-origin)/span*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

export default async function create(){
 const response=await fetch(new URL('./veins.bin',import.meta.url))
 if(!response.ok)throw Error('Missing conduction map')
 const veins=connect(new Float32Array(await response.arrayBuffer()))

 const img=new Image();
 img.src=new URL('./material.webp',import.meta.url);
 await img.decode();
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 is required');
 let layers,art,noise,finalPass,composite,hdr,spectrum;
 const limited=true
 function program(v,f,data){
  const p=gl.createProgram();
  for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  let vao,buff;
  if(data){
   vao=gl.createVertexArray();gl.bindVertexArray(vao);buff=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buff);
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.bindVertexArray(null);
  }
  return {p,vao,buff,n:(data?.length||0)/8,...Object.fromEntries(['artBox','screenSize','spill','bounce','skyOnly','span','origin','t','px','image0','grain','R','eye'].map(k=>[k,gl.getUniformLocation(p,k)]))}
 }
 let spill,lightFbo,lightW,lightH
 function setup(){
  if(activeArcs){
   spill=gl.createTexture();lightFbo=gl.createFramebuffer();lightW=lightH=0
   gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,spill)
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  }
  if(limited){
   hdr=!!gl.getExtension("EXT_color_buffer_float")
   gl.disable(gl.DITHER)
   finalPass=program(quad,`#version 300 es
precision highp float;
uniform sampler2D image0;
out vec4 frag;
void main(){
 vec3 c=texelFetch(image0,ivec2(gl_FragCoord.xy),0).rgb;
 float peak=max(c.r,max(c.g,c.b));
 // Compress peaks after summing all the filaments, preserving bright detail.
 float tone=peak<.48?peak:.48+.52*(1.-exp(-1.78*(peak-.48)));
 frag=vec4(c*(tone/max(peak,.00001)),1.);
}`)
   gl.useProgram(finalPass.p)
   gl.uniform1i(finalPass.image0,2)
   finalPass.fbo=gl.createFramebuffer()
   composite=gl.createTexture()
   gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,composite)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  }
  let seed=749;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mesh=trace(img);
  layers=[program(quad,world),program(wires,strand,mesh.v),program(flow,glint,currents(rng)),program(discharge,corona,veins),program(coronaVS,corona,coronaPaths(veins,mesh.v))];
  canvas.dataset.segments=mesh.v.length/16;
  canvas.dataset.connected=mesh.connected;
  art=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,art);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  noise=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noise);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from({length:4*256*256},()=>Math.floor(rng()*256)));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 }
 setup();canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',setup);
 function draw(ctx,w,h,t){
  const a=((t%24)+24)%24*Math.PI/12, mat=ctx.getTransform();
  let zoom=Math.min(2760/Math.max(w,h),Math.max(1,mat.a)),W=Math.round(w*zoom),H=Math.round(h*zoom);
  if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
  const wide=Math.max(0,Math.min(1,(w/h-.63)/1.05));
  const sy=1327-120*wide,sx=sy*w/h,cx=Math.min(435-32*wide-sx*.5,Math.max(-45.,sx-605.)),cy=6+wide*13;
  if(limited){
   gl.activeTexture(gl.TEXTURE2)
   if(finalPass.w!==W||finalPass.h!==H){
    gl.texImage2D(gl.TEXTURE_2D,0,hdr?gl.RGBA16F:gl.RGBA8,W,H,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null)
    finalPass.w=W;finalPass.h=H
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,finalPass.fbo)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,composite,0)
  }
  if(activeArcs){
   const sw=Math.ceil(W/4),sh=Math.ceil(H/4),u=layers[3]
   gl.bindFramebuffer(gl.FRAMEBUFFER,lightFbo)
   if(lightW!==sw||lightH!==sh){
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,spill)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,spill,0)
    lightW=sw;lightH=sh
   }
   gl.viewport(0,0,sw,sh);gl.clear(gl.COLOR_BUFFER_BIT)
   gl.useProgram(u.p);gl.bindVertexArray(u.vao)
   gl.uniform2f(u.span,sx,sy);gl.uniform2f(u.origin,cx,cy);gl.uniform1f(u.t,a)
   gl.uniform1f(u.px,sh/sy);gl.uniform1i(u.bounce,1)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArraysInstanced(gl.POINTS,0,u.n,2)
   gl.uniform1i(u.bounce,0);gl.bindFramebuffer(gl.FRAMEBUFFER,limited?finalPass.fbo:null);gl.viewport(0,0,W,H)
  }
  for(let u of layers){
   gl.useProgram(u.p);gl.uniform4f(u.artBox,cx,cy,sx,sy);gl.uniform2f(u.screenSize,W,H);gl.uniform2f(u.span,sx,sy);gl.uniform2f(u.origin,cx,cy);gl.uniform1f(u.t,a);
   gl.uniform1f(u.px,H/sy);
   gl.bindVertexArray(u.vao||null);
   if(!u.n){
    gl.uniform1i(u.spill,4);gl.uniform1i(u.skyOnly,limited?0:2);gl.disable(gl.BLEND);gl.uniform1i(u.image0,0);gl.uniform1i(u.grain,1);gl.drawArrays(gl.TRIANGLES,0,3)
   }else{
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);if(u===layers[3]||u===layers[4]) gl.drawArraysInstanced(gl.POINTS,0,u.n,2);else gl.drawArrays(u===layers[1]?gl.LINES:gl.POINTS,0,u.n)
   }
  }
  if(limited){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(finalPass.p);gl.drawArrays(gl.TRIANGLES,0,3)
   const sky=layers[0];gl.useProgram(sky.p);gl.uniform1i(sky.skyOnly,1)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)
  }
  ctx.drawImage(canvas,0,0,w,h);
  return {x:w*(449-cx)/sx,y:h*(354-cy)/sy,pulse:t%(24/strikes),color:'#e0dace'}
 }
 return {draw,get evidence(){return {...canvas.dataset}},dispose(){
  canvas.removeEventListener('webglcontextrestored',setup);
  if(limited){gl.deleteProgram(finalPass.p);gl.deleteFramebuffer(finalPass.fbo);gl.deleteTexture(composite);if(spectrum)gl.deleteTexture(spectrum)}
  if(activeArcs){gl.deleteTexture(spill);gl.deleteFramebuffer(lightFbo)}
  gl.deleteTexture(art);gl.deleteTexture(noise);
  for(let {p,buff,vao} of layers){gl.deleteProgram(p);if(buff)gl.deleteBuffer(buff);if(vao)gl.deleteVertexArray(vao)}
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
