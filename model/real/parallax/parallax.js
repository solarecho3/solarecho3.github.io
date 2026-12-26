// II · Parallax — Light at the Eye. Coordinates in 896 × 1344 source pixels.
const shared = '#version 300 es\n'+`
precision highp float;
uniform vec2 size,eye;
uniform float scale,t;
const vec2 origin=vec2(630.,594.);
float g(float x){ return exp(-x*x); }
// The axis on the sky precesses slowly. Each shell sees an earlier orientation.
vec2 pole(float age){
 float a=.35+.90*sin(.8975979*(age-.75));
 return -vec2(cos(a),sin(a));
}
float beamWidth(float radius,float age){ return 5.+radius*(.056+.012*sin(3.6*age)); }
float sourcePower(float age){
 return smoothstep(-.51,.38,age)*(1.-smoothstep(1.94,3.65,age));
}
`;

const plateVS=shared+`
void main(){
 vec2 v=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.);
 gl_Position=vec4(v,0.,1.);
}`;
const plateFS=shared+`
uniform sampler2D source;
uniform sampler2D mist;
out vec4 frag;
float turbulence(vec2 v){
 float f=texture(mist,v*.004).r;
 f+=.52*texture(mist,v*.011).r;
 f+=.31*texture(mist,v*.028).r;
 f+=.16*texture(mist,v*.065).r;
 return .1+f*f;
}
void main(){
 vec2 p=(vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-eye)/scale;
 vec2 uv=p+origin;
 vec4 still=texture(source,uv/vec2(896.,1344.));
 float margin=min(min(uv.x,896.-uv.x),min(uv.y,1344.-uv.y));
 vec3 sky=vec3(.011,.020,.037)+vec3(.013,.019,.030)*g((length(p)-425.)/245.);
 vec3 col=mix(sky,still.rgb,still.a*smoothstep(0.,112.,margin));
 float r=length(p),epoch=t>5.0?t-7.:t;
 float age=epoch-r/1850.;
 vec2 axis=pole(age);
 float x=dot(p,axis),y=dot(p,vec2(-axis.y,axis.x));
 float charge=sourcePower(epoch)+.36*g((epoch+.29)/.48);
 float flare=g((epoch-.44)/.46)+.28*g((epoch-2.05)/.63);
 vec3 ice=vec3(.23,.54,1.0),pearl=vec3(.71,.85,1.);
 float power=sourcePower(age);
 if(power>.001){
   float radius=abs(x);
   float width=beamWidth(radius,age);
   float u=y/width;
   float flow=radius-epoch*380.;
   float sheath=g(u*.34);
   float knots=turbulence(vec2(flow*.7,y)*.035);
   float gas=turbulence((p+vec2(19.*epoch,0.))*.025);
   float wisp=turbulence(vec2(flow*.31,y)*.12);
   float pencil=g(u*2.9)*1.35+g(u)*.86;
   float wake=g((abs(u)-1.15)*1.85)*.23*knots+sheath*.24;
   float strength=power*(x>0.?1.:.49)/(1.+r*.00068);
   vec3 jet=pearl*pencil*(.35+.66*knots)+ice*wake*(.33+gas)*(.54+.53*wisp);
   col+=1.-exp(-jet*strength);
 }
 col+=ice*(charge*.48+flare*.52)*(g(r/55.)+g(r/157.)*.31);
 col+=ice*(.28*charge+.64*flare)*g(p.y/1.45)*g(p.x/215.);
 col+=pearl*flare*g(r/21.);
 frag=vec4(col,1.);
}`;

const dustVS=shared+`
layout(location=0) in vec4 grain;
layout(location=1) in vec4 rgbSeed;
out vec3 color;
out float facet;
void main(){
 vec2 p=grain.xy-origin;
 float r=max(1.,length(p)), z=grain.z,seed=rgbSeed.a;
 vec2 radial=p/r, normal=vec2(-radial.y,radial.x);
 float theta=atan(radial.y,radial.x);
 float clock=t*.8975979;
 // Invert the first sweep, folding the counterjet onto the same axis.
 float bearing=atan(-radial.y,-radial.x);
 bearing-=3.14159265*floor((bearing-.35+1.57079633)/3.14159265);
 float launch=clamp(.75+asin(clamp((bearing-.35)/.90,-1.,1.))/.8975979,-.45,2.50);
 float epoch=t>6.47?t-7.:t;
 float emission=epoch-r/1850.;
 float age=emission-launch;
 float a=max(age+.045,0.);
 float contact=min(emission,launch);
 vec2 axis=pole(contact);
 float along=dot(p,axis);
 float lateral=dot(p,vec2(-axis.y,axis.x));
 float jet=sourcePower(contact)*g(lateral/beamWidth(abs(along),contact))*(along>0.?1.:.49);
 float exchange=step(.022,jet)*step(.5,grain.w);
 float wake=1.-exp(-7.*a)+.19*a;
 float mass=.32+.68*seed;
 float strain=1.36*exchange*jet*min(1.,530./r)*mass*grain.w;
 float turbulence=sin(r*.036+theta*7.+a*1.7)+.35*cos(z*.02+theta*13.-a*2.);
 float turn=sin(2.9*a+theta*6.+z*.007);
 float throwLength=(190.+59.*turbulence+44.*turn)*strain;
 vec2 gust=radial*throwLength+normal*(58.*turbulence+71.*turn)*strain;
 vec2 drift=grain.w*vec2(cos(clock+z*.005),sin(clock*2.+r*.011))*(2.+seed*3.);
 float gleam=g(age/.105)*grain.w*jet;
 color=rgbSeed.rgb*(.93+.14*cos(clock*3.+seed*84.));
 // Periodic glints follow the grains. A separate, fixed population catches
 // light on the source portrait's brightest ridges.
 bool face=grain.w<0.;
 // Vary phase, lifetime and brightness independently. Integer harmonics
 // close the loop. Most points breathe, only rare highlights diffract.
 vec3 key=fract(vec3(173.13,379.71,661.33)*seed);
 float pulse=.5+.5*cos(clock*(2.+floor(key.x*5.))+6.283185*key.y);
 float slow=.5+.5*sin(clock+seed*107.);
 float flash=pow(pulse,6.+key.z*22.)*(.24+.76*slow);
 float glint=flash*(face?1.:grain.w==0.?.46:.31)*step(face?0.:.92,seed);
 facet=face?smoothstep(.88,.98,key.z):0.;
 if(face){
   color*=glint*(.46+.54*key.x)*mix(vec3(.64,.85,1.),vec3(1.21,1.09,1.),key.y);
   color*=.84+.16*sin(clock*2.-r*.029);
   gleam=0.;
   if(gl_InstanceID==1)color=vec3(0.);
 }else if(gl_InstanceID==0){
   // Old material moves only outward and disperses into darkness.
   p+=drift+gust*wake;
   color*=1.+gleam*(1.3+jet*2.)+.42*wake*jet*grain.w;
   color+=vec3(.014,.048,.09)*gleam*(jet+.12);
   color*=1.-exchange*smoothstep(.49+seed*.63,2.58+seed*.53,a);
 }else{
   // New material leaves the eye along the jet. It cools and fans out
   // onto the sampled contour, matching the next cycle's position and drift.
   float birth=launch+.10*seed;
   float u=clamp((epoch-birth)/(2.42+.65*seed+.19*abs(z)/155.),0.,1.);
   float reach=1.-pow(1.-u,3.);
   vec2 ray=pole(birth)*sign(along);
   float arc=atan(ray.x*radial.y-ray.y*radial.x,dot(ray,radial));
   float swivel=arc*smoothstep(.02,.94,u)+.17*sin(6.283*u)*sin(theta*5.+seed*3.);
   vec2 swept=mat2(cos(swivel),sin(swivel),-sin(swivel),cos(swivel))*ray;
   p=mix(swept*r*reach, p+drift,smoothstep(.68,1.,u));
   float hot=1.-smoothstep(.1,.79,u);
   color=mix(color,vec3(.77,.91,1.)*(.029+.26*rgbSeed.b),hot);
   color*=exchange*smoothstep(0.,.17,u);
   gleam=hot*.48;
 }
 if(!face)color*=1.+glint*2.4;
 vec2 screen=(eye+p*scale)/size;
 gl_Position=vec4(screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 gl_PointSize=max(1.35,scale*(1.47+seed*.88+gleam*.64+glint*(face?1.65:1.1)+facet*glint*6.));
}`;
const dustFS=shared+`
in vec3 color;
in float facet;
out vec4 frag;
void main(){
 vec2 q=gl_PointCoord-.5;
 float v=max(0.,1.-4.*dot(q,q));
 float silk=g(q.x*21.)+.71*g(q.y*27.);
 frag=vec4(color*mix(v,v*(.30*v+.54*silk),facet),1.);
}`;

function sample(image) {
 const surface=document.createElement('canvas');
 surface.width=896;surface.height=1344;
 const c=surface.getContext('2d');
 c.drawImage(image,0,0);
 const frame=c.getImageData(0,0,896,1344), pixels=frame.data;
 let state=878378;
 const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const pts=[];
 // Use alpha as a matte over the fixed portrait. No baked counterpart
 // of the crescent remains underneath the released foreground grains.
 for(let y=0;y<1344;y++)for(let x=0;x<610;x++){
   const at=(y*896+x)*4;
   const edge=446+130*smooth((650-y)/280)+23*smooth((y-960)/260);
   const weight=smooth((edge-x)/62)*smooth((y-58)/127)*smooth((1290-y)/200);
   if(!weight) continue;
   pixels[at+3]=Math.round((1-weight)*255);
   const b=pixels[at+2];
   const chance=Math.min(1,Math.max(0,(b-18)/56));
   if(rnd()>=chance) continue;
   const energy=.61*weight*smooth(x/130)/255;
   pts.push(x+.5,y+.5,(rnd()-.5)*160,1,pixels[at]*energy,pixels[at+1]*energy,b*energy,rnd());
 }
 // Sparser, nearer filaments in the light cone and a stationary far field.
 for(let i=0;i<37000;i++){
   const a=(rnd()-.5)*3.85+.25;
   const r=280+80*Math.sin(3*a)+rnd()*rnd()*290+50*rnd();
   const lum=.017+.22*rnd()**6;
   pts.push(630-r*Math.cos(a),594-r*Math.sin(a),(rnd()-.5)*310,.9,lum*.42,lum*.76,lum,rnd());
 }
 for(let i=0;i<39000;i++){
   const x=rnd()*3450-1800,y=rnd()*2200-450;
   if(x>495&&x<805&&y>150&&y<1210)continue;
   const lum=.016+.43*rnd()**9;
   pts.push(x,y,0,0,lum*.56,lum*.78,lum,rnd());
 }
 // Sample real blue highlights and fine edges, especially the eyelid,
 // nose, lips and jaw. Keep the shadows between features clear.
 for(let y=347;y<984;y++)for(let x=436;x<740;x++){
   const at=(y*896+x)*4+2,b=pixels[at];
   if(b<34||pixels[at+1]<200)continue;
   const contrast=Math.max(b-pixels[at-12],b-pixels[at+12],b-pixels[at-10752],b-pixels[at+10752]);
   if(contrast<10||rnd()>.036*Math.min(1,contrast/48))continue;
   const l=.27+.64*rnd();
   pts.push(x+.5,y+.5,0,-1,l*.66,l*.85,l,rnd());
 }
 return {frame,points:new Float32Array(pts)};
}

export default async function create(){
 const image=new Image();
 image.src=new URL('light.png',import.meta.url);
 await image.decode();
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false});
 if(!gl)throw new Error('Parallax requires WebGL 2');
 function program(v,f){
   const p=gl.createProgram();
   for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
     const s=gl.createShader(kind);
     gl.shaderSource(s,src);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
     gl.attachShader(p,s);gl.deleteShader(s);
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
   const loc=k=>gl.getUniformLocation(p,k);
   gl.useProgram(p);gl.uniform1i(loc('mist'),1);
   const size=loc('size'),eye=loc('eye'),scale=loc('scale'),time=loc('t');
   return (x,y,s,t)=>{
     gl.useProgram(p);
     gl.uniform2f(size,canvas.width,canvas.height);
     gl.uniform2f(eye,x,y);gl.uniform1f(scale,s);gl.uniform1f(time,t);
   };
 }
 const plate=program(plateVS,plateFS),dust=program(dustVS,dustFS);
 const {frame,points}=sample(image);
 const count=points.length/8;
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,frame);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 let seed=47851;
 const gas=Uint8Array.from({length:256*256},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24));
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,gas);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
 for(let i=0;i<2;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
 }
 gl.blendFunc(gl.ONE,gl.ONE);
 return {
   count,
   draw(ctx,w,h,t,portrait){
     const d=Math.min(1.6,2320/Math.max(w,h));
     const W=Math.round(w*d),H=Math.round(h*d);
     if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
     const scale=Math.min(Math.max(W/765,H/1190),H/715,W/735);
     const x=W*(portrait ? .775 : .706),y=.445*H;
     // Preserve the sweep in real time, gathering the tail four seconds sooner.
     const u=((t+22.88)%24)/4;
     const a=Math.max(0,(u-3)/3);
     const phase=u+a*a*(3-2*a);
     gl.disable(gl.BLEND);plate(x,y,scale,phase);gl.drawArrays(gl.TRIANGLES,0,3);
     gl.enable(gl.BLEND);dust(x,y,scale,phase);gl.drawArraysInstanced(gl.POINTS,0,count,2);
     ctx.drawImage(canvas,0,0,w,h);
     return {x:x*w/W,y:y*h/H,pulse:phase*4,color:'#abe0ff'};
   },
   dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext()}
 };
}
