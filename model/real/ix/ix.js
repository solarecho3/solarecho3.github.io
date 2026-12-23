// IX · Vault. Original seated figure from the supplied Hyperhuman concept. Fire and surroundings drawn live.
const common=`#version 300 es
precision highp float;
uniform vec2 span,center;
uniform float t,px;
const vec3 frost=vec3(.39,.82,1.),lapis=vec3(.024,.185,.94),sky=vec3(.06,.42,1.),ruby=vec3(1.,.037,.044),copper=vec3(1.,.48,.107);
const float TAU=6.2831853;
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float b(float v){return exp(-v*v);}
`;
const quad=common+`out vec2 p;
void main(){
 vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 p=(vec2(q.x,1.-q.y)-.5)*span+center;
 gl_Position=vec4(q*2.-1.,0.,1.);
}`;
const haze=common+`in vec2 p;
out vec4 frag;
uniform sampler2D grain;
float n(vec2 x){return textureLod(grain,x/256.,0.).r;}
float fb(vec2 x){
 mat2 r=mat2(1.67,-1.37,1.37,1.67);
 return n(x)*.5+n(r*x)*.26+n(r*r*x)*.14+n(r*r*r*x)*.10;
}
void main(){
 vec2 r=p-vec2(598.,985.);
 float d=length(r),f=smoothstep(-40.,90.,r.y);
 // The live galactic sphere is behind the glass. Keep the ember's air
 // and reflecting floor on the original coordinate plane.
 vec3 col=vec3(.0);
 // A dark reflecting bed under the spectral salt lines.
 vec2 g=vec2(r.x,(r.y+3.)*3.3);
 float rad=length(g);
 float a=atan(g.y,g.x),fissure=fb(g*.004+.53*fb(g*.012));
 float var=sin(.1*rad-12.*t+4.*fissure);
 float glint=b((r.x+24.+(fissure-.5)*170.)/(56.+.11*max(0.,r.y)));
 vec3 bed=vec3(.004,.011,.022)+lapis*(.01+pow(fissure,5.)*.3)+ruby*(.003+.17*glint*(1.+var)*fissure);
 col=mix(col,bed,f);
 col+=lapis*.12*exp(-d/470.);
 vec2 light=p-vec2(598.,924.);
 float w=.95+.028*sin(12.*t)+.04*sin(27.*t);
 col+=w*vec3(1.,.15,.028)*1.04*exp(-length(light*vec2(.92,1.07))/94.);
 col+=vec3(.23,.029,.016)*b((p.y-991.)/23.)*b((p.x-599.)/230.);
 float absorb=max(f,.71*exp(-length(light)/120.));
 frag=vec4(col,max(absorb,max(col.r,max(col.g,col.b))));
}`;
// Both the wire and all its grains are drawn from the same indexed surface.
const grid=common+`
layout(location=0) in vec4 uv;
uniform highp int layer;
out vec3 ink;
void main(){
 float k=uv.x,u=uv.y,rng=uv.z;
 bool floorMesh=uv.w>0.;


 // Every 24 seconds four wavefronts pass a fixed radius. The indexed mesh is
 // stationary in parameter space. Travel is the continuous displacement of each point.
 float radius=(exp(k*3.76)-.95)*41.;
 float wave=k*TAU*8.-t*4.;
 float swell=sin(wave)+.4*sin(2.*wave-.8);
 float flux=pow(.5+.5*cos(wave),5.);
 float dist=smoothstep(.10,.49,k);
 float a=radius*(1.+dist*.018*swell);
 vec2 v;
 float fil, ridge,detail;
 float gl=0.;
 if(!floorMesh){
   // Rounded Gothic nave with long vertical piers. An asymmetrical open side
   // catches the reflected cyan front while the west wall stays in shadow.
   float theta=clamp((u-.258)/.48,0.,1.)*3.14159265;
   float h=min(1.,min(u/.258,(1.-u)/.262));
   float l=-cos(theta);
   float height=h*.64+.54*sin(theta);
   float corona=b((u-.594)/.118);
   float wake=sin(45.*u+t*3.-k*37.)*.32+sin(93.*u+t*2.+k*64.)*.21+sin(191.*u-t*3.+k*109.)*.085;

   fil=b((u-.603-.058*sin(k*25.-t)-.022*sin(k*73.+t*2.))/.065);
   ridge=sq(cos(18.*u+k*29.-t))*.4+fil*.82;
   float east=pow(smoothstep(.48, .86,u),2.);
   v=vec2(a*(-.36+.53*l)-.008*height*a,-a*height);
   v.x+=h*a*dist*(.018*sin(u*21.+t-k*18.)+.047*east*wake+.034*corona*wake);
   v.y+=a*dist*height*(.009*sin(u*18.-k*15.+t*2.)+.068*corona*wake);
   detail=(corona*.42+east*.66+fil)*(.3+.8*flux)*dist;
   gl=.16+ridge*.26+detail*.71;
 }else{
   float theta=3.14159265*u;
   float sinU=sin(theta),l=-cos(theta);
   v=vec2(-.36+.53*l+sinU*(.01+1.36*smoothstep(.34,.97,u)),.257*sinU)*a;
   float bank=smoothstep(259.,805.,a)*smoothstep(0.,.08,sinU);
   float r=sin(17.*u+21.*k-t*3.)+.45*sin(57.*u+49.*k+4.*t)+.13*sin(201.*u+k*141.-t*6.);
   float curl=sin(86.*k-6.*t+2.1*r+u*13.);
   ridge=pow(.5+.5*curl,3.);
   fil=pow(.5+.5*sin(184.*k+5.*r-t*7.),6.);
   v.y+=bank*(13.*r+6.*curl+14.*swell+6.*ridge*fil);
   v.x+=bank*(11.*r+7.*sin(51.*u+44.*k+t*7.));
   detail=fil*.24+ridge*.48;
   gl=(.14+.34*ridge+.27*flux+.05*fil);
 }
 vec2 p=vec2(617.,990.)+v;
 float dim=smoothstep(.24,.515,k);
 float halo=exp(-radius*.0051);
 vec3 color=mix(lapis,sky,sat(.15+detail));
 color=mix(color,frost,flux*.46+min(.39,detail*.4));
 if(floorMesh)color=mix(color,ruby,sat(.06+ridge*.63+fil*.23));
 color=mix(color,mix(ruby,copper,halo*.56),halo*.76);
 float vein=smoothstep(.62,.96,.5+.5*cos(uv.y*71.+k*56.-t*2.));
 float glint=pow(.5+.5*cos(17.*k+t*3.+u*21.+rng*23.),6.);
 if(layer==0){
   float rib=mod(floor(k*160.+.51),5.)<.1?1.: .09;
   ink=color*(gl+.18*flux)*(.22+rib*1.67)*(floorMesh?.69:1.)*mix(.086,1.,dim)*min(1.9,1.04*px);
 }else{
   float bright=pow(rng,13.);
   float icicle=glint*(.2+detail*1.8);
   float size=(floorMesh?1.21:1.47)+2.*bright+icicle*1.6;
   float shimmer=(.79+.5*glint)*(.61+.56*flux);
   float spectrum=smoothstep(.48,.95,k)*(.5+.5*sin(k*43.+t*2.+u*5.));
   color=mix(color,vec3(1.,.68,.22),.88*spectrum*(floorMesh?.25:1.));
   color=mix(color,mix(copper,vec3(1.),glint),smoothstep(.991,.999,rng)*.93);
   gl_PointSize=max(1.,px*size*(layer==2?6.:1.));
   ink=color*shimmer*(.44+bright*1.07+.85*detail+.26*vein)*dim*(floorMesh?.81:1.36)*mix(.37,1.,dist);
   if(layer==2)ink*=.058*bright;
 }
 ink*=1.-smoothstep(.906,1.,k);
 gl_Position=vec4((p-center)/span*vec2(2.,-2.),0.,1.);
}`;
const wire=common+`in vec3 ink;
uniform highp int layer;
out vec4 frag;
void main(){
 float lum=1.;
 if(layer>0){vec2 r=gl_PointCoord*2.-1.;float d=dot(r,r);lum=layer==1?1.-smoothstep(.06,1.,d):b(3.*d);}
 frag=vec4(ink*lum,lum*max(ink.r,max(ink.g,ink.b)));
}`;


function kindle(ctx,img,a){
 const s=Math.sin,c=Math.cos;
 ctx.drawImage(img,544,940);
 ctx.globalCompositeOperation='lighter';
 ctx.translate(598,924);
 function light(x,y,w,h,color){
   ctx.save();ctx.translate(x,y);ctx.scale(w,h);
   let g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,color);g.addColorStop(1,'transparent');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 const f=.84+.07*s(a*49)+.08*c(a*92)+.082*s(a*147);
 const drift=h=>s(a*7-h*.1)*(1+.055*h)+h*.19*s(a*3-h*.015)+h*.072;
 light(0,0,122*f,116*f,'#fa341672');
 light(0,0,24*f,36*f,'#ff7127ee');
 light(0,0,3,54*f,'#ffbd5b7a');
 light(0,0,41*f,1.9,'#ffc78a90');
 for(let i=0;i<36;i++){
   const u=i/36;
   ctx.strokeStyle='rgba(125,161,214,.016)';ctx.lineWidth=2.35;
   ctx.beginPath();
   for(let h=13;h<115;h+=2){
     let x=drift(h)+(.5-u)*h*.42*s(h*.12-a*8+u*2)+u*h*.071+.042*h*s(a*12-h*.24+u*2);
     ctx.lineTo(x,-h-(h-12)*u*.21)
   }
   ctx.stroke()
 }
 for(let i=0;i<43;i++){
   const u=(i*.618034+a/(2*Math.PI)*(9+i%11))%1;
   const h=u*(34+39*s(i*3.9)**2);
   const x=drift(h)+(s(i*12.2)+.3*s(17*a-u*9))*.26*h;
   ctx.globalAlpha=(1-u)**.91;
   light(x,-h,1.18+1.1*s(i)**2,1.63+2.3*c(i)**2,'#ffbc5e')
 }
 ctx.globalAlpha=1;
 for(let i=0;i<12;i++){
   const u=i/11,x=drift(11*u)*u+1.7*u*s(a*32-6*u);
   light(x,-u*19*f,6.5-u*5.9,(8-u*6)*f,'#ffa423d3')
 }
}
// On the homepage these are already loaded. The standalone screening
// room opens only this drawing, so it also needs the shared runtime.
let runtime;
async function ensureSky(){
 if(window.galacticSky&&window.THREE)return;
 if(!runtime)runtime=(async()=>{
  function script(path){
   return new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.src=new URL('../../../'+path,import.meta.url);
    el.onload=resolve;
    el.onerror=()=>reject(Error('Could not open the shared sky.'));
    document.head.append(el);
   });
  }
  if(!window.THREE)await script('ideologies/three.min.js');
  if(!window.galacticSky)await script('sky.js?v=2');
 })();
 await runtime;
}
export default async function create(){
 const img=new Image();img.src=new URL('./ember.png',import.meta.url);
 await Promise.all([img.decode(),ensureSky()]);
 const view=new THREE.Quaternion().setFromEuler(new THREE.Euler(.12,.72,-.21));
 let previous=null,seconds=0;
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false});
 if(!gl)throw Error('WebGL 2 is required');
 let field,ribs,noise,cloud,buff,edges,sparks,nEdges,nSparks,nVerts;
 function program(v,f){
  let p=gl.createProgram();
  for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return {p,...Object.fromEntries(['span','center','t','px','layer','grain'].map(k=>[k,gl.getUniformLocation(p,k)]))}
 }
 function setup(){
  let seed=9275;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  field=program(quad,haze);ribs=program(grid,wire);
  noise=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,noise);
  const data=Uint8Array.from({length:4*256*256},()=>Math.floor(rng()*256));
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  cloud=gl.createVertexArray();gl.bindVertexArray(cloud);buff=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buff);
  let xyz=[],lines=[],lit=[];const M=448;
  for(let side=0;side<2;side++)for(let i=0;i<=160;i++)for(let j=0;j<=M;j++){
   const id=xyz.length/4,f=rng();
   xyz.push(i/160,j/M,f,side);
   if(f>.982)lit.push(id);
   if(j<M)lines.push(id,id+1);
   if(i<160&&j%7===0)lines.push(id,id+M+1)
  }
  gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from(xyz),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  const indices=a=>{let b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,Uint32Array.from(a),gl.STATIC_DRAW);return b};
  edges=indices(lines);sparks=indices(lit);nVerts=xyz.length/4;nEdges=lines.length;nSparks=lit.length;
  gl.bindVertexArray(null)
 }
 setup();canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',setup);
 function draw(ctx,w,h,t,portrait,travel=0){
  const a=((t%24)+24)%24*Math.PI/12,mat=ctx.getTransform();
  let zoom=Math.min(2380/Math.max(w,h),Math.max(1,mat.a)),W=Math.round(w*zoom),H=Math.round(h*zoom);
  if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
  const short=Math.min(1,Math.max(0,(.84-w/h)/.45));
  const sy=1284+short*185,sx=sy*w/h,cx=448+short*61,cy=670+short*3;
  for(let u of [field,ribs]){
   gl.useProgram(u.p);gl.uniform2f(u.span,sx,sy);gl.uniform2f(u.center,cx,cy);gl.uniform1f(u.t,a);gl.uniform1f(u.px,H/sy);
   if(u===field){
    gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.uniform1i(u.grain,0);gl.drawArrays(gl.TRIANGLES,0,3)
   }else{
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(cloud);
    gl.uniform1i(u.layer,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,edges);gl.drawElements(gl.LINES,nEdges,gl.UNSIGNED_INT,0);
    gl.uniform1i(u.layer,1);gl.drawArrays(gl.POINTS,0,nVerts);
    gl.uniform1i(u.layer,2);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,sparks);gl.drawElements(gl.POINTS,nSparks,gl.UNSIGNED_INT,0)
   }
  }
  // The sky has an independent stellar clock. Preserve phase across
  // the 24 s vault wrap without advancing a suspended drawing.
  if(previous===null)seconds=t;
  else seconds+=(t-previous+36)%24-12;
  previous=t;
  // A wider angle fits additional constellations in the opening. Virtual
  // coordinates tighten the stellar PSF while retaining the host pixel grid.
  const unit=1.29;
  ctx.save();
  ctx.scale(1/unit,1/unit);
  window.galacticSky.draw(ctx,w*unit,h*unit,seconds,view,Math.max(.765*h,.524*w)*unit,.87);
  ctx.restore();
  ctx.drawImage(canvas,0,0,w,h);
  ctx.save();ctx.scale(h/sy,h/sy);ctx.translate(sx/2-cx,sy/2-cy);kindle(ctx,img,a);ctx.restore();
  return {x:w*(.5+(598-cx)/sx),y:h*(.5+(924-cy)/sy),pulse:t%6,color:'#ffbc76'}
 }
 return {draw,dispose(){
  canvas.removeEventListener('webglcontextrestored',setup);
  gl.deleteTexture(noise);gl.deleteProgram(field.p);gl.deleteProgram(ribs.p);
  for(let b of [buff,edges,sparks])gl.deleteBuffer(b);
  gl.deleteVertexArray(cloud);gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
