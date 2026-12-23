// Meridian · X. Coordinates in units of Adam's source plate, positive y down.
// The dial, gate, relief and beam share one winding phase. No phase cuts.
const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const common=`
precision highp float;
uniform float t,px;
uniform vec2 span,center,node;
uniform sampler2D grain;
const float T=6.283185307;
const vec3 blue=vec3(.034,.216,1.), ice=vec3(.16,.64,1.), white=vec3(.91,.96,1.);
const vec3 sun=vec3(1.,.53,.115), fire=vec3(1.,.09,.035), fig=vec3(.9,.024,.095);
const vec2 hub=vec2(441.,527.);
float noise(vec2 x){return textureLod(grain,x/256.,0.).x;}
float fbm(vec2 x){return .55*noise(x)+.26*noise(x*2.17)+.14*noise(x*4.8)+.05*noise(x*12.21);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float cut(float x,float a,float b){return 1.-smoothstep(a,b,x);}
float beat(float x,float n){return exp(n*(cos(x)-1.));}
float tide(float x,float y){
 return 700.+(520.-x)*.39 + 82.*sin(.006*x+y*1.3)+
  215.*(fbm(vec2(x*.006,y*3.))-.50)+43.*(noise(vec2(x*.029,y))-.5);
}
`;
const fragment=`#version 300 es
`+common+`
in vec2 uv;
out vec4 frag;
uniform sampler2D original;
float line(float x,float w){
 float aa=max(.08,.75/px);
 return cut(abs(x),max(0.,w-aa),w+aa)*min(1.,w/aa*1.5);
}
float star(vec2 p,float scale){
 vec2 q=p/scale, i=floor(q);
 vec4 h=texture(grain,(i+.5)/256.);
 vec2 d=(fract(q)-h.xy*.81-.094)*scale;
 return pow(h.z,6.)*(.71+.27*cos(h.w*T+2.*t))*(1./(1.+dot(d,d)*6.)+.35*bell(d.x*1.7)*bell(d.y*.35)+.23*bell(d.y*1.7)*bell(d.x*.35));
}
vec3 sky(vec2 p){
 vec2 q=p-hub;
 float f=fbm(vec2(q.x*.003,(q.y+q.x*.21)*.007)+.04*vec2(cos(t),sin(t)));
 float grainy=noise(p*.51);
 return vec3(.002,.005,.015)+pow(f,3.)*(.035+.33*grainy)*vec3(.39,.48,1.)+
   (.21+f)*((.23*grainy+.13)*pow(grainy,14.)*blue+star(q,14.)*vec3(.45,.71,1.)+1.82*star(q,59.)*vec3(1.,.82,.59));
}
// Sector gates. A travelling cusp pulls the plectra to the moving focus.
// Two rings of independent harmonic reeds are superposed on the original enamel.
vec3 gear(vec2 p,float r,float phi){
 vec2 dv=p-node;
 float a=atan(dv.y,dv.x);
 float d=length(dv);
 // positive root of the ray's intersection with eccentric rim
 float h=dot(dv/max(.001,d),node-hub);
 float l=sqrt(413.*413.-dot(node-hub,node-hub)+h*h)-h;
 float u=d/l;
 float shaft=a+3.42-t-.53*sin(t);
 float main=beat(shaft,125.);
 float trail=beat(shaft+.32,9.);
 float swell=beat(shaft+.18,34.)+.27*beat(shaft-2.45,15.);
 float forward=beat(shaft-1.,3.);
 float grainy=noise(p*.51);
 float hot=beat(t-1.45,4.);
 vec3 c=vec3(0.);
 for(int j=0;j<2;j++){
  float z=float(j),n=288.+z*132.;
  float s=(a+z*.049)*n/T+sin(t-z*2.)*2.7+z*.7*sin(5.*a-2.*t);
  float k=floor(s+.5),gap=(s-k)*T/n*d;
  vec4 g=texture(grain,(vec2(mod(k,n),z*31.+12.)+.5)/256.);
  float reach=.342+z*.27+sin(a*3.+t)*.054+.072*sin(a*7.-2.*t)+.04*cos(15.*a+t)+.11*g.x;
  reach=mix(reach,.003+.081*g.x,pow(main,.58));
  reach-=.096*trail*(1.-main);
  float finish=.94+z*.019+g.z*.041;
  float mask=smoothstep(reach-.01,reach+.008,u)*cut(u,finish,finish+.009);
  float wake=bell((u-reach)*10.);
  float edge=line((u-reach)*l,1.);
  float sparkle=bell((fract((1.-u)*2.+t*3./T+.12*g.z+2.*a/T)-.5)*37.);
  float sliver=.42+.58*g.w;
  float fireline=beat(shaft-.32*z,4.)+.28*main;
  vec3 light=mix(mix(blue,ice,g.x),mix(fig,sun,g.y),.84*beat(1.7-a+.8*sin(t),2.)+.55*fireline);
  float tooth=line(gap,.31+.31*g.x);
  c+=tooth*sliver*mask*(light*(.23+.49*trail+.36*wake+.95*main)+mix(ice,white,g.z)*sparkle*(.44+.4*forward)+edge*white*.76);
  c+=tooth*.6*line(u*l-reach*l-3.,1.3)*mix(light,white,.5);
 }
 c+=vec3(.39,.044,.03)*bell((d-108.)*.008)*swell*.46;
 c+=mix(vec3(.13,.22,.8),fig,hot)*.26*main*cut(u,.04,.68);
 float edge=phi-.11*sin(t);
 float tick=(phi*240./T-t*18./T)*.5;
 float tooth=fract(tick);
 float pusher=beat(phi-t+2.,13.);
 float extent=45.+12.*sin(6.*edge-4.*t)+48.*pusher;
 float rr=r-415.;
 c+=mix(ice,sun,pusher)*max(line(abs(tooth-.5)*21.7-2.8,.51)*smoothstep(-.4,4.,rr)*cut(rr,extent,extent+.8),
 line(rr-extent,.75)*cut(abs(tooth-.5),.11,.17))*(.36+.52*pusher);
 c+=mix(blue,fire,beat(phi+t,1.))*line(rr-1.,1.3)*.64;
 c+=mix(ice,white,pusher)*line(rr+3.5,.65)*.85;
 c+=mix(fire,blue,pusher)*line(rr+1.5,1.4)*.44;
 return c*(.82+.32*grainy);
}
// Beyond the perimeter each moon is eclipsed at a different phase.
vec3 lunations(float a,float r,float rad,float count,float speed){
 float x=(a+t*speed/count)*count/T;
 float k=floor(x+.5);
 float ph=(T*k-speed*t)/count*5.+2.*t;
 float size=2.6+rad*.004+1.12*cos(ph*2.);
 vec2 d=vec2((x-k)*rad*T/count,r-rad-2.5*sin(3.*a-t))/size;
 float m=length(d);
 float light=dot(vec2(sin(ph),cos(ph)),vec2(d.x,sqrt(max(0.,1.-m*m))));
 vec3 body=mix(blue,sun,smoothstep(-.5,.78,sin(ph)));
 return (body*smoothstep(-.03,.35,light)+.45*ice*line((m-1.)*size,.5)+.8*white*pow(max(light,0.),8.))*cut(m,.87,1.18);
}
void main(){
 vec2 p=(uv-.5)*span+center;
 vec2 q=p-hub;
 float a=atan(q.y,q.x),r=length(q),d=length(p-node);
 float w=abs(q.x);
 vec3 c=sky(p);
 vec3 art=texture(original,p/vec2(896.,1344.)).rgb;
 // The figure, canyon and causeway are continuous original artwork.
 float bank=smoothstep(761.-.16*w,921.-.23*w,p.y);
 float material=smoothstep(136.,205.,r)*cut(r,451.,529.);
 float source=max(material,bank)*cut(w,357.,439.)*smoothstep(0.,23.,p.y)*cut(p.y,1272.,1343.);
 float watch=beat(a*.0+t-1.45,4.);
 float flare=beat(a-t+3.59,20.);
 float shine=beat(q.y*.008-3.*t-2.77,4.);
 float glossy=beat(q.y*.028-6.*t,11.);
 c=mix(c,art*(.84+.30*flare+.26*bank*shine),source);
 if(r<550.)c+=gear(p,r,a)*(1.-bank);
 c+=(lunations(a,r,521.,150.,-20.)*.88+lunations(a,r,545.,204.,42.)*.37)*cut(p.y,586.,847.);
 // Additional tilted strata of particulate obsidian converge on the traveller.
 float m=w-155.;
 if(m>0.){
  float unlock=1.-exp(-m/338.);
  float warp=155.+282.*unlock;
  float slope=p.y+.19*m-90.*sin(p.x*.005+.43)*smoothstep(60.,520.,m)+
    unlock*(fbm(p*vec2(.004,.006))-.5)*141.;
  float outer=smoothstep(305.,778.,w);
  float dust=noise(p*.72), clump=noise(p*.088);
  float etch=fbm(p*vec2(.036,.095));
  slope+=(15.*(etch-.5)+19.*(dust-.5)+29.*(noise(p*vec2(.023,.014))-.5))*outer;
  float ht=915.-warp*.56;
  vec2 ridge=vec2(441.+sign(q.x)*warp,slope);
  vec3 bankLight=textureLod(original,ridge/vec2(896.,1344.),0.).rgb;
  float slopeMix=smoothstep(90.,282.,m)*smoothstep(ht-61.,ht+58.,slope)*cut(slope,1200.,1342.)*cut(w,994.,1640.);
  float glint=bell((slope-ht-35.)*.02);
  // Break the distal relief into new fine-grain point rows, preserving dark gutters.
  bankLight*=1.18+.14*glint+.23*sin(m*.009-t*2.);
  float stratum=slope+13.*sin(m*.009+t*2.);
  float thread=line(mod(stratum,7.)-3.5,.55);
  float pulse=beat(m*.014+stratum*.003-3.*t,6.);
  float pigment=(.37+.74*clump)*(.20+dust*.96+.5*thread);
  vec3 dither=mix(blue,ice,etch)*pow(dust,5.)*(.27+.78*pulse);
  dither+=thread*mix(ice,sun,pulse)*pow(clump,4.)*.47;
  bankLight=mix(bankLight,bankLight*pigment+dither,outer);
  c=mix(c,bankLight,slopeMix);
 }

 // Orbital dust in very distant stator tracks suggests the unseen part of the machine.
 if(r>520.){
  float strip=r+36.*sin(a-.5)*sin(a+t)*.28;
  float track=floor(strip/38.);
  float noise1=noise(vec2(track,.5));
  float arc=beat(5.*a+4.*noise1+t,1.);
  float h=fract(a*720./T+noise1*47.+4.*t/T);
  c+=mix(ice,fire,noise1)*(.2+.54*arc)*line(mod(strip,38.)-18.,.46)*cut(h,.14,.3)*cut(r,642.,1350.)*cut(p.y,360.,730.);
 }
 vec2 n=p-node;
 float width=1.+watch*.85;
 c+=(fire*1.1/(1.+sq(d/16.))+vec3(1.,.15,.03)*.44*bell(d/54.)+vec3(.9,.64,.4)*bell(d/(3.*width)))*(.92+.62*watch);
 c+=white*bell(n.y*1.55)*bell(n.x/68.)*(.17+.45*watch)+fire*bell(n.x)*bell(n.y/40.)*.6;
 float y=p.y-955.;
 float axis=mix(node.x,443.,smoothstep(510.,936.,p.y));
 float column=bell((p.x-axis)/max(4.,.12*(n.y)+4.))*smoothstep(0.,60.,n.y)*cut(p.y,910.,947.);
 c+=fire*column*(.11+.15*watch);
 float road=smoothstep(962.,1009.,p.y)*bell((p.x-443.)/(7.+max(0.,y)*.084));
 c+=fire*road*(.08+.18*shine+.22*glossy);
 c+=sun*road*art.r*.34*shine;
 frag=vec4(c,1.);
}`;

const particle=`#version 300 es
`+common+`
layout(location=0)in vec4 g;
out vec3 ink;
void main(){
 int id=gl_VertexID;
 vec2 p;
 float sz=1.2+pow(g.z,5.)*1.42;
 if(id<190000){
  float side=g.x>.5?1.:-1.;
  float x=fract(2.*g.x)*1660.;
  float b=floor(g.y*63.);
  float z=b/62., dir=side>0.?87.:31.;
  float f=noise(vec2(b,dir)),s=noise(vec2(b+51.,dir));
  float u=x*.005+dir;

  float y=916.+z*914.-x*(.63-.27*z);
  y+=114.*sin(u*1.22+z*6.3+.7*side)*smoothstep(130.,713.,x)+21.*sin(u*2.2+sin(z+u)+z*17.);
  y+=164.*(fbm(vec2(x*.005+dir,z*5.))-.55)+41.*(fbm(vec2(x*.032+dir,z*9.))-.5);
  y+=24.*s+13.*sin(.034*x+16.*z)*sin(5.*z+u)+8.*cos(2.*t-u*1.43+z*3.);
  y+=(g.w-.5)*g.z*g.z*(4.+39.*s);
  p=vec2(x*side+443.,y);
  float train=beat((x-.21*y)*.008+z*1.9-3.*t,7.);
  float accent=beat((x-.22*y)*.006+z*1.2-2.*t+dir,5.);
  vec3 silk=mix(blue,ice,pow(s,4.));
  silk=mix(silk,mix(fire,sun,s),smoothstep(.64,.96,f)*(.51+.47*accent));
  ink=silk*(.18+g.w*.48+.71*train+.6*accent)*(.3+g.z*.72);
  ink*=smoothstep(145.,465.,x)*(.81+.42*cut(x,620.,1497.))*smoothstep(270.,520.,p.y);
 }else if(id<217000){
  float s=fract(g.x+3.*t/T);
  float spread=8.+s*94.;
  p=mix(node,vec2(443.,945.),s)+vec2((g.y+g.z-1.)*spread+7.*sin(1.8*T*s+t+g.z*4.),0.);
  float hot=beat(10.*s-3.*t,2.);
  ink=mix(sun,fig,g.y)*(.022+.24*pow(g.w,5.))*(.52+hot)*smoothstep(0.,.14,s)*cut(s,.86,.93);
  sz*=.9;
 }else{
  float k=floor(g.x*36.);
  float phi=k*T/36.-3.1+sin(t+k*.32)*.43;
  float s=fract(g.y+t/T+noise(vec2(k,47.)));
  float d=384.+s*485.;
  float theta=phi+s*.62+g.z*g.z*.065*sin(5.*s+k*.51);
  p=hub+d*vec2(cos(theta),sin(theta));
  ink=mix(blue,sun,pow(g.z,3.))*pow(g.w,3.)*sin(s*T*.5)*cut(p.y,550.,830.)*.66;
 }
 gl_PointSize=max(1.,px*sz);
 gl_Position=vec4((p-center)/span*vec2(2.,-2.),0.,1.);
}`;

const sparks=`#version 300 es
precision highp float;
in vec3 ink;
out vec4 frag;
void main(){vec2 v=gl_PointCoord*2.-1.;frag=vec4(ink*(1.-smoothstep(.15,1.08,dot(v,v))),0.);}
`;
export default async function create(){
 const img=new Image();img.src=new URL('./material.webp',import.meta.url);
 await img.decode();
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 is required');
 let field,dust,art,noise,cloud,buff;
 function program(v,f){
  let p=gl.createProgram();
  for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return {p,...Object.fromEntries(['span','center','t','px','original','grain','node'].map(k=>[k,gl.getUniformLocation(p,k)]))}
 }
 function setup(){
  let seed=9275;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  field=program(vertex,fragment);dust=program(particle,sparks);
  art=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,art);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  noise=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noise);
  const data=Uint8Array.from({length:4*256*256},()=>Math.floor(rng()*256));
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  cloud=gl.createVertexArray();gl.bindVertexArray(cloud);buff=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buff);
  gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:4*242000},rng),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null)
 }
 setup();canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',setup);
 function draw(ctx,w,h,t,portrait,travel=0){
  const a=((t%24)+24)%24*Math.PI/12, mat=ctx.getTransform();
  let zoom=Math.min(2380/Math.max(w,h),Math.max(1,mat.a)),W=Math.round(w*zoom),H=Math.round(h*zoom);
  if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
  const short=Math.min(1,Math.max(0,(.84-w/h)/.45));
  const wide=Math.min(1,Math.max(0,(w/h-.81)/.8)),sy=1344-wide*222,sx=sy*w/h,cx=443,cy=672+wide*11, nx=441+49*Math.sin(a+.45),ny=527+28*Math.sin(2*a+.4);
  for(let u of [field,dust]){
   gl.useProgram(u.p);gl.uniform2f(u.span,sx,sy);gl.uniform2f(u.center,cx,cy);gl.uniform1f(u.t,a);gl.uniform2f(u.node,nx,ny);gl.uniform1f(u.px,H/sy);gl.uniform1i(u.grain,1);
   if(u===field){
    gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.uniform1i(u.original,0);gl.uniform1i(u.grain,1);gl.drawArrays(gl.TRIANGLES,0,3)
   }else{
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(cloud);gl.uniform1f(u.px,H/sy);gl.drawArrays(gl.POINTS,0,242000)
   }
  }
  ctx.drawImage(canvas,0,0,w,h);
  return {x:w*(.5+(nx-cx)/sx),y:h*(.5+(ny-cy)/sy),pulse:t%6,color:'#ff6042'}
 }
 return {draw,dispose(){
  canvas.removeEventListener('webglcontextrestored',setup);
  gl.deleteTexture(art);gl.deleteTexture(noise);gl.deleteProgram(field.p);gl.deleteProgram(dust.p);
  gl.deleteBuffer(buff);gl.deleteVertexArray(cloud);gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
