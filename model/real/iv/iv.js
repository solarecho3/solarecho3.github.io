import { fragment } from "./light.js";
import { processional } from "./wheel.js";

const tau = Math.PI * 2;
const vertex = `#version 300 es
out vec2 map;
uniform vec2 crop;
void main() {
  vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  map=.5+(a-.5)*crop*vec2(1.,-1.);
  gl_Position=vec4(a*2.-1.,0.,1.);
}`;

async function read(name) {
  const image = new Image();
  image.src = new URL(name, import.meta.url).href;
  await image.decode();
  return image;
}

// Every orientation has one continuous, unlit field. The other two maps
// contain only the etched lines and the fourteen moving instrument faces.
export default async function create() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    antialias:false, alpha:false, depth:false, stencil:false, preserveDrawingBuffer:false
  });
  if (!gl) throw new Error("Regalia requires WebGL 2");
  const images = await Promise.all(["landscape.jpg","portrait.jpg","engraving.png","instruments.png"].map(read));
  const textures = [];
  let program, loc, disposed=false;
  function init() {
    program=gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program)+" "+gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join(" "));
    }
    gl.useProgram(program);
    loc = Object.fromEntries(["crop","sheet","T","chron","plateLod","baseLod","art","gilt","turning","grain"]
      .map(name=>[name,gl.getUniformLocation(program,name)]));
    textures.length=0;
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    // Seed once per context. Motion samples a continuous periodic wind path.
    const noise=new Uint8Array(512*512*4);
    let seed=433;
    for(let i=0;i<noise.length;i++)noise[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24;
    for(let i=0;i<5;i++){
      const tex=gl.createTexture();
      textures.push(tex);
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      if(i===4) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,noise);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      } else {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[i]);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      }
    }
    gl.uniform1i(loc.gilt,2);
    gl.uniform1i(loc.turning,3);
    gl.uniform1i(loc.grain,4);
  }
  const lost=e=>e.preventDefault();
  canvas.addEventListener("webglcontextlost",lost);
  canvas.addEventListener("webglcontextrestored",init);
  function dispose() {
    if(disposed)return;
    disposed=true;
    canvas.removeEventListener("webglcontextlost",lost);
    canvas.removeEventListener("webglcontextrestored",init);
    textures.forEach(t=>gl.deleteTexture(t));
    textures.length=images.length=0;
    if(program)gl.deleteProgram(program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.width=canvas.height=1;
  }
  try { init(); } catch(error) { dispose(); throw error; }

  // The caller owns time, device transform, visibility and all frame scheduling.
  function draw(ctx,w,h,t,portrait) {
    if(disposed||gl.isContextLost()||w<=0||h<=0)return;
    const [W,H,side,top]=portrait?[1080,2340,1080,608]:[3200,1440,1110,164];
    const cover=Math.max(w/W,h/H);
    const dpr=Math.min(ctx.getTransform().a,Math.sqrt((portrait?1800000:2800000)/(w*h)));
    const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==pw || canvas.height!==ph) {
      canvas.width=pw;
      canvas.height=ph;
      gl.viewport(0,0,pw,ph);
    }
    const cycle=(t%24)*tau/24,T=cycle*2;
    gl.uniform1i(loc.art,portrait?1:0);
    gl.uniform4f(loc.sheet,W,H,side,top);
    gl.uniform2f(loc.crop,w/(W*cover),h/(H*cover));
    gl.uniform1f(loc.baseLod,Math.max(0,Math.log2(1/(cover*dpr))-.28));
    gl.uniform1f(loc.plateLod,Math.max(0,Math.log2(3072/(side*cover*dpr))-.16));
    gl.uniform1f(loc.chron,cycle);
    gl.uniform1f(loc.T,T);
    gl.drawArrays(gl.TRIANGLES,0,3);
    ctx.drawImage(canvas,0,0,w,h);
    ctx.save();
    ctx.translate((w-side*cover)/2,(h-H*cover)/2+top*cover);
    ctx.scale(side*cover/1024,side*cover/1024);
    processional(ctx,T,Math.exp((Math.cos(T-Math.PI)-1)*25));
    ctx.restore();
    // Same instrument coordinates as illuminate() in light.js.
    return {x:w/2+(342-512)*side*cover/1024,
      y:(h-H*cover)/2+(top+255*side/1024)*cover,
      pulse:(t+6)%12,color:'#ffd495'};
  }
  return {draw,dispose};
}
