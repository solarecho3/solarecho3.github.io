// XI · Justice / Equal Measure. Native coordinates of the 896x1344 artwork.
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
const common=`
precision highp float;
uniform vec2 span,origin;
uniform float px,t;
const float tau=6.28318530718;
const vec3 ice=vec3(.26,.65,1.), cobalt=vec3(.028,.19,1.), fire=vec3(1.,.074,.025), amber=vec3(1.,.43,.086);
float b(float d,float w){d/=w;return 1./(1.+d*d);}
float event(float lag,float duration){return b(sin(.5*(3.*t-lag)),duration*.39);}
float hash(float k){return fract(1072.488*sin(k*57.398));}
`;
const quad=`#version 300 es
out vec2 uv;
void main(){
 vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(pos.x,1.-pos.y);gl_Position=vec4(2.*pos-1.,0.,1.);
}`;
const world=`#version 300 es
`+common+`
uniform sampler2D image0,grain;
in vec2 uv;
out vec4 frag;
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
 space+=pow(g.x,36.)*(.56+.42*sin(4.*t+x+y))*(ice+vec3(.28));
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
 vec3 bed=texel*mix(.32+.59*release,.62+.82*go,min(1.,steel));
 bed+=amber*go*smoothstep(.52,.94,texel.r)*.81*smoothstep(624.,1084.,y);
 bed+=fire*.079*go*b(length(p-vec2(469.,1098.)),189.);
 // Recede the shoulder of the city along its own perspective grid,
 // avoiding a straight join through the towers.
 float shore=(1.-smoothstep(458.,803.,y))*smoothstep(156.,421.,y);
 float towers=smoothstep(559.,831.,x+h*31.+61.*cos(16.*atan(q.x,q.y)));
 float emerge=towers*smoothstep(743.,924.,y);
 weight*=1.-emerge*.86;
 vec3 c=mix(backdrop,bed+space*(1.-film)+city*.31*emerge,weight);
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
 vec2 jaw=p-vec2(480.,1102.);
 c+=(amber+.38*fire)*cost*(.52*b(length(jaw),46.)+b(jaw.y+.24*jaw.x,1.2)*b(jaw.x,126.));
 c+=ice*.24*release*b(y-470.,63.)*b(x-420.,199.);
 c+=cobalt*.13*release*b(r-113.,186.);
 frag=vec4(c,1.);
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
 light=(pigment.rgb*(.72+.37*after)+(.67*hot+.11)*copper*stroke*(.34+1.31*flicker))*budget;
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
 light=tint.rgb*((.08+.26*a)*(.49+.49*heat)+2.9*power+.32*heat);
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
void main(){vec2 p=2.*gl_PointCoord-1.;frag=vec4(light*(1.-smoothstep(.07,1.04,dot(p,p))),0.);}
`;
const strand=`#version 300 es
precision highp float;
in vec3 light;
out vec4 frag;
void main(){frag=vec4(light,0.);}`;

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

export default async function create(){
 const img=new Image();
 img.src=new URL('./material.webp',import.meta.url);
 await img.decode();
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 is required');
 let layers,art,noise;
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
  return {p,vao,buff,n:(data?.length||0)/8,...Object.fromEntries(['span','origin','t','px','image0','grain','R','eye'].map(k=>[k,gl.getUniformLocation(p,k)]))}
 }
 function setup(){
  let seed=749;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mesh=trace(img);
  layers=[program(quad,world),program(wires,strand,mesh.v),program(flow,glint,currents(rng))];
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
  for(let u of layers){
   gl.useProgram(u.p);gl.uniform2f(u.span,sx,sy);gl.uniform2f(u.origin,cx,cy);gl.uniform1f(u.t,a);
   gl.uniform1f(u.px,H/sy);
   gl.bindVertexArray(u.vao||null);
   if(!u.n){
    gl.disable(gl.BLEND);gl.uniform1i(u.image0,0);gl.uniform1i(u.grain,1);gl.drawArrays(gl.TRIANGLES,0,3)
   }else{
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(u===layers[1]?gl.LINES:gl.POINTS,0,u.n)
   }
  }
  ctx.drawImage(canvas,0,0,w,h);
  return {x:w*(449-cx)/sx,y:h*(354-cy)/sy,pulse:t%8,color:'#ffbc76'}
 }
 return {draw,get evidence(){return {...canvas.dataset}},dispose(){
  canvas.removeEventListener('webglcontextrestored',setup);
  gl.deleteTexture(art);gl.deleteTexture(noise);
  for(let {p,buff,vao} of layers){gl.deleteProgram(p);if(buff)gl.deleteBuffer(buff);if(vao)gl.deleteVertexArray(vao)}
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
