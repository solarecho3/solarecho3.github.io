/* Each video frame pairs a color image with its inverse-depth map.
   Reproject the samples in camera space, without baking in a camera path. */
window.createBirdPlayer = function (video, ready) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {alpha:false, antialias:false});
  if (!gl) return ready();
  const film = video.src;
  const data = document.createElement("script");
  const box = document.createElement("div");
  const loading = document.createElement("small");
  loading.textContent = "Loading 3D display...";
  video.after(loading);
  let url, failed = false, started = false, frame = 0, dirty = true;
  function fallback() {
    if (failed) return;
    failed = true;
    cancelAnimationFrame(frame);
    video.removeEventListener("error", fallback);
    video.removeEventListener("loadeddata", start);
    box.remove();
    loading.remove();
    video.style.display = "";
    video.controls = true;
    video.src = film;
    if (url) URL.revokeObjectURL(url);
    data.remove();
    delete window.loadLophorina;
    ready();
  }
  canvas.addEventListener("webglcontextlost", fallback);
  const program = gl.createProgram();
  function shader(type, text) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh,text);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
    gl.deleteShader(sh);
  }
  try {
    shader(gl.VERTEX_SHADER, `#version 300 es
      precision highp float;
      uniform sampler2D source;
      uniform vec2 angle;
      uniform float sparse;
      out vec3 tint;
      mat2 turn(float a) {
        return mat2(cos(a),-sin(a),sin(a),cos(a));
      }
      void main() {
        int i = gl_VertexID;
        vec2 uv = (vec2(i%960,i/960)+0.5)/vec2(960,544);
        uint h = uint(i)*747796405u + 2891336453u;
        h = ((h >> ((h >> 28u)+4u)) ^ h)*277803737u;
        float seed = float(h ^ (h >> 22u))/4294967296.;
        vec2 edge = min(uv,1.-uv);
        vec2 taper = smoothstep(vec2(0.),vec2(.09,.12),edge);
        float reveal = smoothstep(.015,.12,length(angle));
        float coverage = mix(1.,taper.x*taper.y,reveal);
        if (seed > coverage*mix(1.,.085,sparse)) {
          gl_Position = vec4(2.,2.,2.,1.);
          gl_PointSize = 1.;
          return;
        }
        vec2 tc = uv*vec2(1.,.5);
        float z = 1./(.20+2.05*textureLod(source,tc+vec2(0,.5),0.).r);
        vec2 scale = vec2(1280.,-720.)/1018.294;
        vec3 p = vec3((uv-.5)*scale*z,z-.68);
        p.xz = turn(angle.x)*p.xz;
        p.yz = turn(angle.y)*p.yz;
        p.z += .68;
        gl_Position = vec4(2.12*p.xy/abs(scale), (.35*p.z-1.)*p.z,p.z);
        gl_PointSize = mix(2.8,1.85,sparse)*clamp(z/p.z,.8,1.4);
        tint = textureLod(source,tc,0.).rgb*(1.+.65*sparse);
      }`);
    shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      in vec3 tint;
      out vec4 color;
      void main() {
        float r = length(gl_PointCoord-.5);
        if (r>.48) discard;
        color = vec4(tint,1.-smoothstep(.39,.54,r));
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  } catch (err) { console.warn(err); return fallback(); }

  canvas.width = 960;
  canvas.height = 540;
  canvas.className = "thumb";
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label","Lophorina. Drag or use arrow keys to orbit. Home centers the camera.");
  canvas.style.cssText = "touch-action:none;cursor:grab;margin:0;display:block;height:auto";
  box.className = "bird-player";
  box.innerHTML = `<style>
    .bird-player{margin-bottom:16px;background:#030609}
    .bird-player:fullscreen{display:flex;flex-direction:column;justify-content:center}
    .bird-player:fullscreen canvas.thumb{max-height:calc(100dvh - 94px);object-fit:contain}
    .bird-player .transport{display:flex;align-items:center;flex-wrap:wrap;gap:0 10px;padding:3px 9px;color:#9ed3df;font:11px var(--data,monospace);text-transform:uppercase;border:1px solid #563e68}
    .bird-player button{font:inherit;text-transform:inherit;color:#ebb5ff;cursor:pointer;background:none;border:0;padding:0;min-height:38px}
    .bird-player button:hover{color:white}
    .bird-player input{accent-color:#cc93e9;min-width:0;margin:0;height:36px;cursor:pointer}
    .bird-player input:first-of-type{flex:1 0 72px}
    .bird-player label{display:flex;align-items:center;gap:6px}
    .bird-player label input{width:78px}
    .bird-player button:first-child{width:5ch}
    .bird-player .orbit{letter-spacing:.06em;white-space:nowrap}
  </style><div class="transport">
    <button type="button">Play</button><input type="range" min="0" step=".01" value="0" aria-label="Playback position">
    <span class="orbit">Drag to orbit</span>
    <label>Splats<input type="range" min="0" max="100" value="0" aria-label="Separate splats"></label>
    <button type="button">Reset</button><button type="button">Expand</button>
  </div>`;
  const [play,reset,expand] = box.querySelectorAll("button");
  const [seek,points] = box.querySelectorAll("input");
  let yaw = 0, pitch = 0, drag;
  const angle = gl.getUniformLocation(program,"angle");
  const sparse = gl.getUniformLocation(program,"sparse");
  gl.useProgram(program);
  gl.viewport(0,0,960,540);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(.009,.019,.032,1);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  function draw() {
    frame = 0;
    if (failed || video.readyState < 2) return;
    if (dirty) {
      try { gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video); }
      catch { return fallback(); }
      dirty = false;
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle,yaw,pitch);
    gl.uniform1f(sparse,points.valueAsNumber/100);
    gl.drawArrays(gl.POINTS,0,960*544);
  }
  function refresh() {
    if (!failed && !frame) frame = requestAnimationFrame(draw);
  }
  function update() {
    if (failed) return;
    dirty = true;
    refresh();
    if (!seek.matches(":active")) seek.value = video.currentTime;
  }
  function decoded() {
    if (failed) return;
    update();
    video.requestVideoFrameCallback(decoded);
  }
  function orbit(x,y) {
    yaw = Math.max(-.125,Math.min(.125,x));
    pitch = Math.max(-.068,Math.min(.068,y));
    refresh();
  }
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    drag = e;
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointermove = e => {
    if (drag?.pointerId !== e.pointerId) return;
    orbit(yaw+(e.clientX-drag.clientX)*.52/canvas.clientWidth,
          pitch-(e.clientY-drag.clientY)*.29/canvas.clientHeight);
    drag = e;
  };
  canvas.onlostpointercapture = () => { drag = null; canvas.style.cursor = "grab"; };
  canvas.onkeydown = e => {
    const {key} = e;
    if (key==="Home") orbit(0,0);
    else if (key==="ArrowRight" || key==="ArrowLeft") orbit(yaw+(key==="ArrowRight" ? .02 : -.02),pitch);
    else if (key==="ArrowDown" || key==="ArrowUp") orbit(yaw,pitch+(key==="ArrowUp" ? .015 : -.015));
    else return;
    e.preventDefault();
  };
  play.onclick = () => video.paused ? video.play().catch(()=>{}) : video.pause();
  seek.oninput = () => { video.currentTime = seek.valueAsNumber; };
  points.oninput = refresh;
  reset.onclick = () => { points.value=0; orbit(0,0); };
  expand.hidden = !document.fullscreenEnabled;
  expand.onclick = () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen();
  document.addEventListener("fullscreenchange",()=>{ expand.textContent = document.fullscreenElement===box ? "Exit" : "Expand"; });
  function start() {
    if (started || failed) return;
    started = true;
    seek.max = video.duration;
    loading.replaceWith(box);
    box.prepend(canvas);
    video.addEventListener("play",()=>{ play.textContent="Pause"; });
    video.addEventListener("pause",()=>{ play.textContent="Play"; });
    video.addEventListener("seeked",update);
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(decoded);
    else {
      const tick = () => {
        if (failed || video.paused) return;
        update();
        requestAnimationFrame(tick);
      };
      video.addEventListener("play",tick);
    }
    draw();
    if (!failed) ready();
  }
  video.controls = false;
  data.onerror = fallback;
  window.loadLophorina = text => {
    data.remove();
    delete window.loadLophorina;
    const raw = atob(text);
    const bytes = new Uint8Array(raw.length);
    for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    url = URL.createObjectURL(new Blob([bytes],{type:"video/mp4"}));
    video.style.display = "none";
    video.addEventListener("error",fallback);
    video.addEventListener("loadeddata",start);
    video.preload = "auto";
    video.src = url;
    video.load();
  };
  data.src = "media/lophorina-data.js";
  document.head.append(data);
};
