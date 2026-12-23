// Observer on the ice. Dual quaternion skinning.
// Vertex material is attached to the rest surface. No image or screen-space figure.
import packed,{rig} from './dust.js?v=ice-1';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]);
const mul=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c];
function rotate([x,y,z,w],v){return mul(mul([x,y,z,w],[...v,0]),[-x,-y,-z,w]).slice(0,3)}
export function pose(t) {
 const {keys,parents,pivots}=rig;
 let n=keys.length,u=(t%6+6)%6*n/6,k=Math.floor(u),r=u-k;
 const a=keys[(k+n-1)%n], b=keys[k], c=keys[(k+1)%n],d=keys[(k+2)%n];
 let p=[],q=[],data=[];
 for(let i=0;i<b.length;i++){
  let qq=b[i].map((y,j)=>{let x=a[i][j],z=c[i][j],w=d[i][j];return y+.5*r*(z-x+r*(2*x-5*y+4*z-w+r*(3*(y-z)+w-x)))});
  let len=Math.hypot(...qq); qq=qq.map(x=>x/len);
  let parent=parents[i];
  q.push(i?mul(q[parent],qq):qq);
  p.push(i>1?add(p[parent],rotate(q[parent],sub(pivots[i],pivots[parent]))):[0,0,0])
 }
 let contact=add(p[19],rotate(q[19],sub(rig.toe,pivots[19])));
 for(let i=0;i<q.length;i++){
   let v=sub(sub(p[i],contact),rotate(q[i],pivots[i]));
   data.push(...q[i],...mul([...v,0],q[i]).map(x=>x*.5))
 }
 return {p:p.map(v=>sub(v,contact)),data}
}
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 normal;
layout(location=2) in uvec4 ids;
layout(location=3) in vec4 weight;
uniform vec4 D[40];
out vec3 n,rest,pos;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){
 vec4 q=vec4(0.),u=q;
 for(int j=0;j<4;j++){int id=int(ids[j])*2; q+=D[id]*weight[j]; u+=D[id+1]*weight[j];}
 float len=length(q);q/=len;u/=len;
 rest=xyz/17000.;
 pos=rot(q,rest)+2.*(q.w*u.xyz-u.w*q.xyz+cross(q.xyz,u.xyz));
 n=rot(q,normal);
 gl_Position=vec4((pos.x*365.+307.)/400.,(pos.y*365.-171.)/240.,-pos.z*.42,1.);
}`;
const fs=`#version 300 es
precision highp float;
in vec3 n,rest,pos;
out vec4 frag;
uniform float phase;

float hash(vec2 v){
 vec3 q=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 uv){
 vec2 v=floor(uv),f=fract(uv);f=f*f*(3.-2.*f);
 return mix(mix(hash(v),hash(v+vec2(1.,0.)),f.x),mix(hash(v+vec2(0.,1.)),hash(v+vec2(1.)),f.x),f.y);
}
void main(){
 vec3 N=normalize(n);
 float rim=clamp(1.-abs(N.z),0.,1.);
 float warm=clamp(.5+N.y*.71-.19*N.x,0.,1.);
 float sky=smoothstep(-.2,.96,dot(N,normalize(vec3(-.38,1.,.17))));
 float floorLight=smoothstep(.04,1.,dot(N,normalize(vec3(.27,-1.,.11))));
 float forearm=smoothstep(.355,.46,abs(rest.x));
 float toe=1.-smoothstep(.025,.22,rest.z);
 float crown=smoothstep(1.736,1.835,rest.z);
 float paw=max(toe,max(forearm,crown*.79));
 vec2 st=vec2(rest.z+.14*rest.x+.1*rest.y,.73*rest.x+.77*rest.y);
 vec2 p=st*vec2(78.,202.);
 vec2 turbulence=rest.zy*214.+rest.xx*153.;
 float r=noise(p*.16+vec2(0.,1.4*sin(phase)));
 float s=noise(p*.51+r*3.6);
 float f=noise(p*1.64+vec2(r*3.,s*2.7));
 float field=p.y+.18*p.x+r*4.7+s*2.2+f*.91;
 field+=1.32*noise(.76*turbulence)+.49*noise(turbulence*2.);
 field-=toe*(rest.y*110.+rest.x*79.);
 float flux=smoothstep(.18,.84,noise(p*.33+vec2(1.37*cos(phase),1.37*sin(phase))));
 float fil=1.-smoothstep(.018,.15,abs(fract(field*.31)-.5));
 float filament=fil*flux*(.42+.74*s);
 float hair=pow(max(0.,sin(field*4.2+2.4*s)),12.)*f;
 float quiet=smoothstep(.54,.87,rest.z)*(1.-smoothstep(1.03,1.26,rest.z))*(1.-smoothstep(.15,.272,abs(rest.x)));
 float burn=pow(rim,2.35)+.6*paw+.52*pow(sky,4.)+.25*pow(floorLight,3.);
 vec3 blue=vec3(.025,.28,1.13),red=vec3(1.23,.032,.112),gold=vec3(1.45,.74,.073);
 vec3 lava=mix(red,gold,smoothstep(.46,.86,warm+f*.24-.15));
 vec3 color=vec3(.03,.012,.018)+vec3(.035,.023,.036)*s*s;
 color+=blue*(.014*sky*sky+.43*pow(sky,16.)+.12*paw)*(.34+f*.8);
 color+=red*floorLight*(.026+.12*rim+.19*paw);
 color+=lava*(.27*paw+.54*pow(rim,4.8)+.16*pow(sky,8.))*(.12+.96*s);
 color+=lava*(filament+.12*hair)*(.23+4.7*burn+.29*sky);
 color+=vec3(1.,.88,.45)*smoothstep(.51,1.2,burn*filament*2.7);
 color+=mix(red,vec3(.6,.84,1.),warm)*pow(rim,7.)*1.75;
 color+=vec3(.32,.48,.65)*pow(max(0.,dot(N,normalize(vec3(-.11,.91,.37)))),34.)*s*.34;
 color=mix(color,vec3(.034,.015,.026),quiet*.83);
 color+=vec3(.14,.49,.97)*(.61+.39*noise(turbulence*.2))*pow(sky,10.)*(1.-quiet)*.78;
 color+=mix(red,gold,warm)*pow(rim,4.)*.42;
 color+=lava*filament*(.83+.92*sky)*(.37+pow(rim,2.));
 color+=mix(vec3(.61,.01,.028),vec3(1.,.62,.16),sky)*toe*(.24+f*.16);
 color=mix(color,vec3(.036,.017,.024),quiet*.47*(1.-rim));
 float horizon=smoothstep(1.27,1.41,rest.z)*smoothstep(.48,.94,sky);
 color+=gold*horizon*(.39*s+.44*fil+.19*flux+.46*rim);
 frag=vec4(color,1.);
}`;
export async function createObserver(){
 let canvas=document.createElement('canvas');canvas.width=1600;canvas.height=960;
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true});
 if(!gl)throw Error('Crystallize requires WebGL2');
 const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
 let raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 let a=rig.count,program,vao,phase,joints,buffer,indices;
 function build(){
  program=gl.createProgram();
  for(let [src,kind] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(program,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  phase=gl.getUniformLocation(program,'phase');joints=gl.getUniformLocation(program,'D[0]');
  vao=gl.createVertexArray();gl.bindVertexArray(vao);
  buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(raw,0,21*a),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);
  gl.vertexAttribPointer(1,3,gl.BYTE,true,0,a*6);
  gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,0,a*9);
  gl.vertexAttribPointer(3,4,gl.UNSIGNED_SHORT,false,0,a*13);
  for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
  indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(raw,21*a),gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
 }
 function lose(e){e.preventDefault()}
 canvas.addEventListener('webglcontextlost',lose);canvas.addEventListener('webglcontextrestored',build);build();
 return {
  paint(ctx,t,foot){
   let {data,p}=pose(t);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4fv(joints,data);gl.uniform1f(phase,t*Math.PI/3);
   gl.drawElements(gl.TRIANGLES,3*rig.faces,gl.UNSIGNED_INT,0);
   ctx.drawImage(canvas,foot+29-707,826-411,800,480);
   return p.map(([x,y,z])=>[foot+29+rig.scale*x,826-rig.scale*y,z])
  },
  dispose(){
   canvas.removeEventListener('webglcontextrestored',build);canvas.removeEventListener('webglcontextlost',lose);
   gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);gl.deleteBuffer(indices);gl.deleteProgram(program);raw=null;
   gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
 }
}
