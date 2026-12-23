const canvas = document.querySelector("#human");
let isStar = document.body.dataset.figure === "17";
let isMagician = false;
let starStudy = 0, foolStudy = 0;
let drawnCard = [1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,18,19,20,21].find(n => String(n) === document.body.dataset.figure);
let drawingActive = false;
let isEmpress=document.body.dataset.figure==="3";
let isFool = document.body.dataset.figure === "0";
const ctx = canvas.getContext("2d");
const cover = document.querySelector(".chamber");
const frames = [...document.querySelectorAll("main > section.manual")];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const tau = Math.PI*2;
let yaw = -.21;
// IV opens ten degrees above the former -0.035 radian view.
// The face rests ten degrees off the overhead pole, including on reset.
const openingPitch = () => isEmpress ? (80/180)*Math.PI - .64 : 0;
let pitch = openingPitch(), zoom = 1;
let exhibit = 3;
let motionTime = 0;
const ease = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
// Search, acquire, dwell on contact, transmit, and return to the search pose.
const beats = [
  // Seconds, shoulder, elbow, head, beacon offset, charge
  [0,   -.18, -.21, -.25, .85, .1],
  [1.7, -.17, -.20,  .17, .85, .2],
  [3.2,  .02,  .06,  .22,   0, .72],
  [4.7,  .04,  .13,  .19,   0, 1],
  [5.6,  .02,  .08,  .07,   0, .35],
  [7.4, -.09, -.10, -.14, .58, .17],
  [9,   -.18, -.21, -.25, .85, .1]
];
function motionAt(seconds) {
  const t = seconds % beats.at(-1)[0];
  const i = beats.findIndex(beat => beat[0] > t);
  const a = beats[i - 1], b = beats[i];
  const blend = ease((t - a[0]) / (b[0] - a[0]));
  return [...a.slice(1).map((v, j) => v + (b[j + 1] - v) * blend), t];
}
function articulate([x,y,z], shoulder, elbow, head) {
  const upper = ease((x - 1.5) / 1.65);
  const forearm = ease((x - 3.15) / .55) * ease((y - 3.7) / 1.15);
  if (forearm) {
    const angle = elbow * forearm;
    const dx = x - 3.45, dy = y - 3.8;
    x = 3.45 + dx * Math.cos(angle) - dy * Math.sin(angle);
    y = 3.8 + dx * Math.sin(angle) + dy * Math.cos(angle);
  }
  if (upper) {
    const angle = shoulder * upper;
    const dx = x - 1.65, dy = y - 5.25;
    x = 1.65 + dx * Math.cos(angle) - dy * Math.sin(angle);
    y = 5.25 + dx * Math.sin(angle) + dy * Math.cos(angle);
  }
  const neck = ease((y - 5.8) / 1.1) * (1 - ease((Math.abs(x) - 1.05) / .6));
  const angle = head * neck;
  return [x * Math.cos(angle) + (z - .4) * Math.sin(angle), y,
    .4 - x * Math.sin(angle) + (z - .4) * Math.cos(angle)];
}
function line(points,color,fill){
  ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  ctx.strokeStyle=color;ctx.stroke();
}
// Sample a short band by distance so it crosses bends without jumping.
function drawCurrent(points, distance, tail, color, strength, flicker = 0) {
  const band = [];
  let traveled = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1];
    const dx = points[i][0] - x, dy = points[i][1] - y;
    const length = Math.hypot(dx, dy);
    const from = Math.max(0, distance - tail - traveled);
    const to = Math.min(length, distance - traveled);
    if (length && to > from) {
      const steps = flicker ? Math.ceil((to - from) / 7) : 1;
      for (let j = 0; j <= steps; j++) {
        const along = from + (to - from) * j / steps;
        const jitter = j > 0 && j < steps ? 2 * Math.sin((traveled + along) * .71 + flicker) : 0;
        band.push([x + (dx * along - dy * jitter) / length, y + (dy * along + dx * jitter) / length]);
      }
    }
    traveled += length;
  }
  if (band.length < 2) return;
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 3;
  line(band, color);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1;
  line(band, "#fff0fc");
  ctx.restore();
}

function drawLeads(originX, originY, width, height, pulseTime, pulseColor, scale) {
  const viewport = canvas.getBoundingClientRect();
  const visible = frames.map(frame => ({frame, rect: frame.getBoundingClientRect()}))
    .filter(({rect}) => rect.bottom > viewport.top + 10 && rect.top < viewport.top + height - 10);
  const target = visible.find(({frame}) => frame.id === document.body.dataset.encounter) ?? visible[0];
  if (!target) return;

  const {frame, rect} = target;
  const left = rect.left - viewport.left;
  const top = rect.top - viewport.top;
  const bottom = rect.bottom - viewport.top;
  const right = rect.right - viewport.left;
  const accent = getComputedStyle(frame).getPropertyValue("--panel-accent").trim() || "#91def1";
  const topEntry = originX > left && originY + 34 < top;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  const cableDuration = .52;
  let junction;
  ctx.save();
  ctx.globalAlpha = .48;
  ctx.lineWidth = 1;
  for (let lane = -2; lane <= 2; lane++) {
    const offset = lane * 4;
    let points;
    if (topEntry) {
      const x = clamp(originX + 28, left + 14, Math.min(right - 14, width - 14)) + offset;
      const approach = Math.max(originY + 12, top - 22);
      points = [[originX, originY], [x, approach], [x, top + 1]];
    } else {
      const y = clamp(originY + 35, Math.max(12, top + 12), Math.min(height - 12, bottom - 12)) + offset;
      const gutter = Math.max(3, left - 24 - Math.abs(offset) * .4);
      if ((isStar || isFool || drawnCard || isEmpress) && gutter > originX + 28) {
        const rail = Math.min(height-10,originY+1.12*scale)+offset;
        const elbow = Math.min(gutter-5,originX+1.15*scale);
        points = [[originX,originY],[elbow,rail],[gutter,rail],[gutter,y],[left+1,y]];
      } else if (gutter > originX + 3*scale) {
        // Lift the cable bundle over the skull and bring it into the frame at a right angle.
        const rail = Math.max(24, originY - 3.5*scale) + offset;
        const entry = clamp(rail, Math.max(12,top+12)+offset, Math.min(height-12,bottom-12)+offset);
        const elbow = Math.min(originX + 1.6*scale, gutter - 26);
        const turn = Math.min(20, Math.abs(entry-rail));
        points = [[originX,originY],[elbow-24+offset*.5,rail+24],
          [elbow,rail],[gutter-turn,rail],[gutter,entry],[left+1,entry]];
      } else {
        points = [[originX,originY],[gutter,originY+offset],[gutter,y],[left+1,y]];
      }
    }
    line(points, accent);
    const [x, y] = points.at(-1);
    ctx.fillStyle = accent;
    ctx.fillRect(x - 2, y - 2, 4, 4);
    if (!lane) junction = topEntry ? [x, top - 1] : [left - 1, y];
    const laneTime = pulseTime - Math.abs(lane) * .027;
    if (laneTime > 0 && laneTime < cableDuration * 1.25) {
      const length = points.slice(1).reduce((sum, [px, py], i) =>
        sum + Math.hypot(px - points[i][0], py - points[i][1]), 0);
      drawCurrent(points, length * laneTime / cableDuration, Math.max(14, length * .14), pulseColor, .62);
    }
  }
  ctx.restore();

  const frameTime = pulseTime - cableDuration;
  if (frameTime <= 0 || frameTime >= 1.15) return;
  const corners = [[left - 1, top - 1], [right + 1, top - 1],
    [right + 1, bottom + 1], [left - 1, bottom + 1]];
  if (!topEntry) corners.unshift(corners.pop());
  const forward = [junction, ...corners, junction];
  const reverse = forward.slice().reverse();
  const strength = 1 - ease(frameTime / 1.15);
  const speed = Math.max(450, width * .63);
  for (const path of [forward, reverse]) {
    drawCurrent(path, frameTime * speed, 78 + 60 * frameTime, pulseColor, strength, frameTime * 70);
    if (frameTime > .11) {
      drawCurrent(path, (frameTime - .11) * speed, 52, accent, strength * .48, frameTime * 47);
    }
  }
}
const accretionDust = Array.from({length:72}, (_, index) => {
  const hash = offset => {
    const n = Math.sin((index+1)*52.641 + offset*78.233)*43758.5453;
    return n - Math.floor(n);
  };
  return {
    orbit: .94 + hash(1)*.96,
    phase: hash(2)*tau,
    spread: hash(3)-.5,
    flicker: hash(4),
    size: .47 + hash(5)*.69
  };
});
// One encounter per minute of animation, starting at 60 seconds. Randomize the first event,
// then visit each of the six in turn before repeating.
const rareSky = new Map();
const triggeredAt = new Map();
const encounterSeed = Math.floor(Math.random()*100000);
const encounterInterval = 60;
function deepEvent(kind,time) {
  const slot = Math.floor(time/encounterInterval);
  if (slot>0 && slot%40===0) return kind===6 ? time%encounterInterval : -1;
  if (slot<1 || (slot-1+encounterSeed)%6!==kind) return -1;
  return time%encounterInterval;
}
let suppressVisionUntil=-1;
function encounterAge(kind,time,duration) {
  if(kind===6 && time<suppressVisionUntil) return -1;
  if (time<0) return -1;
  const manual = time-triggeredAt.get(kind);
  const age = manual>=0 && manual<duration ? manual : deepEvent(kind,time);
  return age<duration ? age : -1;
}
// Freeze a tangent plane at each apparition's first view. Reproject its
// moving anchors and local axes with the same rotation and focal length as stars.
const skyFrames=new Map();
function skyFrame(key,start,view,mirror=false) {
  let frame=skyFrames.get(key);
  if (!frame || Math.abs(frame.start-start)>.001) {
    frame={start,w:view.w,h:view.h,f:view.f,inverse:view.rotation.clone().invert()};
    skyFrames.set(key,frame);
  }
  const {w,h,f}=frame;
  const rotation=view.rotation.clone().multiply(frame.inverse);
  function project(x,y) {
    const ray=new THREE.Vector3(((mirror?w-x:x)-w/2)/f,(h/2-y)/f,-1)
      .applyQuaternion(rotation).normalize();
    if (-ray.z<.36) return null;
    const scale=view.f/-ray.z;
    const px=view.w/2+ray.x*scale,py=view.h/2-ray.y*scale;
    return view.lens ? view.lens.project(px,py) : [px,py];
  }
  function place(x,y) {
    const p=project(x,y),u=project(x+1,y),v=project(x,y+1);
    if (!p || !u || !v) return false;
    ctx.transform(u[0]-p[0],u[1]-p[1],v[0]-p[0],v[1]-p[1],p[0],p[1]);
    return true;
  }
  return {w,h,project,place};
}
function drawRareSky(view,time) {
  let visible = false;
  for (const [kind,event] of rareSky) {
    const started = triggeredAt.get(kind);
    const manual = started !== undefined && time-started<event.duration;
    const age = manual ? time-started : deepEvent(kind,time);
    if (age<0 || age>=event.duration) continue;
    ctx.save();
    const slot = Math.floor((time-age)/encounterInterval);
    const sky=skyFrame(kind,time-age,view,(slot+encounterSeed)%2!==0);
    event.draw(sky.w,sky.h,age,sky);
    ctx.restore();
    visible = true;
  }
  return visible;
}

function drawAccretionDisk(radius, time) {
  const light = ctx.globalAlpha;
  // Render the far dust first, then the shadow and the near dust.
  for (const near of [false,true]) {
    if (near) {
      ctx.fillStyle = "#010208";
      ctx.beginPath();
      ctx.arc(0,0,radius*.76,0,tau);
      ctx.fill();
    }
    ctx.strokeStyle = near ? "#ddab7c62" : "#b6a0ce54";
    ctx.beginPath();
    ctx.ellipse(0,0,radius*1.73,radius*.37,0,near ? 0 : Math.PI,near ? Math.PI : tau);
    ctx.stroke();

    for (const grain of accretionDust) {
      // Inner particles overtake the outer lanes.
      const phase = grain.phase + time*2.5 / grain.orbit**1.5;
      const side = Math.sin(phase);
      if ((side >= 0) !== near) continue;
      const orbit = radius * grain.orbit;
      const x = Math.cos(phase)*orbit;
      const lens = near ? 0 : radius*.57*Math.max(0,1-Math.abs(x)/radius);
      const y = side*orbit*.27 + grain.spread*radius*.17 - lens;
      const flicker = .65 + .35*Math.sin(time*5.1 + grain.phase*3);
      ctx.globalAlpha = light * (.28 + grain.flicker*.57) * flicker;
      ctx.fillStyle = near ? (grain.flicker > .64 ? "#f1c896" : "#c98974") : "#bdabd9";
      ctx.fillRect(x-grain.size/2,y-grain.size/2,grain.size,grain.size);
    }
    ctx.globalAlpha = light;
  }
  ctx.strokeStyle = "#d9adb154";
  ctx.beginPath();
  ctx.ellipse(0,-radius*.10,radius*.92,radius*.96,0,Math.PI,tau);
  ctx.stroke();
}
// Two tails: a straight ion filament and a wider plume of drifting dust.
rareSky.set(0,{duration:18,draw(w,h,age,sky) {
  const u=age/18, span=Math.min(w*.24,h*.29);
  if (!sky.place(w*(.02+.78*u),h*(.29-.17*u+.026*Math.sin(u*Math.PI)))) return;
  ctx.rotate(-.23);
  const opacity=ease(age/3)*ease((18-age)/4);
  ctx.globalAlpha=opacity;
  const trail=ctx.createLinearGradient(-span,0,0,0);
  trail.addColorStop(0,'#609dcc00');
  trail.addColorStop(1,'#8feaffb0');
  line([[-span,0],[0,0]],trail);
  ctx.fillStyle='#bde8ee';
  for(let i=0;i<250;i++) {
    const f=((i*.618+age*.105)%1)**1.45;
    const spread=Math.sin(i*91.3)*.049+Math.cos(i*17.2)*.026;
    ctx.globalAlpha=opacity*(1-f)*(.28+.49*Math.cos(i)**2);
    ctx.fillRect(-span*f,span*f*(spread+.11*f),1.25,1.25);
  }
  ctx.globalAlpha=opacity;
  const halo=ctx.createRadialGradient(0,0,0,0,0,10);
  halo.addColorStop(0,'#effffb');
  halo.addColorStop(.22,'#82e6f28c');
  halo.addColorStop(1,'#5ce3ff00');
  ctx.fillStyle=halo;
  ctx.fillRect(-10,-10,20,20);
}});

function drawDistantDisk(kind, x, y, r, tilt, time) {
  ctx.translate(x,y);
  ctx.rotate(tilt);
  ctx.lineWidth = 1;
  if (kind === "black hole") {
    drawAccretionDisk(r,time);
    return;
  }
  const ringed = kind === "ringed planet";
  if (ringed) {
    ctx.strokeStyle = "#7896a655";
    ctx.beginPath();
    ctx.ellipse(0,0,r*1.82,r*.46,0,Math.PI,tau);
    ctx.stroke();
  }
  ctx.fillStyle = ringed ? "#344b59aa" : "#101922b5";
  ctx.beginPath();
  ctx.arc(0,0,r,0,tau);
  ctx.fill();
  if (ringed) {
    ctx.strokeStyle = "#9c9c8d72";
    ctx.beginPath();
    ctx.ellipse(0,0,r*1.82,r*.46,0,0,Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0,0,r,-1.3,1.15);
    ctx.quadraticCurveTo(r*.22,0,r*Math.cos(-1.3),r*Math.sin(-1.3));
    ctx.fillStyle = "#81959e84";
    ctx.fill();
  }
}
// Keep a pass continuous while the viewer scrolls, and vary the sequence on each visit.
rareSky.set(1,{duration:12,draw(w,h,age,sky) {
  const span=Math.min(w,h);
  for(let i=0;i<36;i++) {
    const t=(age-10.4*((i*.618)%1))/(.74+.54*(i%4)/3);
    if (t<0 || t>1) continue;
    const x=w*(.08+.82*((i*.387)%1)), y=h*(.08+.29*((i*.731)%1));
    const angle=1.04+.37*Math.sin(i*4.5);
    const dx=span*.25*Math.cos(angle), dy=span*.25*Math.sin(angle);
    const tipX=x+t*dx, tipY=y+t*dy;
    const head=sky.project(tipX,tipY),tail=sky.project(tipX-dx*.29,tipY-dy*.29);
    if (!head || !tail) continue;
    const trail=ctx.createLinearGradient(...tail,...head);
    trail.addColorStop(0,'#8ac1ff00');
    trail.addColorStop(1,i%4 ? '#c2e4ff' : '#ffd398');
    ctx.globalAlpha=.93*Math.sin(Math.PI*t);
    line([tail,head],trail);
  }
}});

const skySeed = Math.floor(Math.random()*4096);
function drawCelestialPass(view,time) {
  if (drawRareSky(view,time)) return;
  const seconds = time % 28;
  const cycle = Math.floor(time / 28);
  const fast = seconds < 11;
  const objects = fast ? ["meteor","comet","meteor"]
    : ["black hole","crescent","ringed planet","crescent","ringed planet"];
  const slot = cycle % objects.length;
  const kind = objects[slot];
  // Each object gets all four combinations over its repeated appearances.
  const quadrant = (Math.floor(cycle/objects.length) + slot + skySeed + (fast ? 1 : 3)) % 4;
  const direction = quadrant % 2 ? -1 : 1;
  const belowHorizon = quadrant >= 2;
  const sample = offset => {
    const value = Math.sin((cycle + 1 + skySeed)*78.233 + offset*21.17)*43758.5453;
    return value - Math.floor(value);
  };
  const launch = fast ? 4.1 + sample(1)*1.6 : 14.8 + sample(2)*1.7;
  const duration = fast ? 2.8 + sample(3)*.9 : 5.8 + sample(4)*1.6;
  const progress = (seconds - launch) / duration;
  if (progress <= 0 || progress >= 1) return;

  const sky=skyFrame("pass",time-seconds+launch,view);
  const {w:width,h:height}=sky;
  const offset = .025 + sample(6)*.12;
  const distance = (fast ? .29 : .13) + sample(7)*.13;
  const startY = belowHorizon ? .55 + sample(8)*.24 : .145 + sample(8)*.175;
  const slope = (sample(9)-.5) * (fast ? .17 : .12);
  const x = width * (direction > 0 ? offset + distance*progress : 1 - offset - distance*progress);
  const curve = fast ? 0 : Math.sin(progress*Math.PI)*(sample(13)-.5)*.05;
  const y = height * (startY + slope*progress + curve);

  ctx.save();
  if (!sky.place(x,y)) { ctx.restore(); return; }
  ctx.translate(-x,-y);
  ctx.globalAlpha = ease(progress / .19) * ease((1 - progress) / .22);
  if (fast) {
    const comet = kind === "comet";
    const tail = Math.min(comet ? 56 : 38,width*.12);
    const rise = tail * slope * height / (distance * width);
    const tailX = x - direction*tail;
    const trail = ctx.createLinearGradient(tailX,y-rise,x,y);
    trail.addColorStop(0,"#90bdd800");
    trail.addColorStop(.70,comet ? "#8abbb257" : "#90bdd863");
    trail.addColorStop(1,comet ? "#c0ded5af" : "#c6deebbc");
    ctx.lineWidth = 1;
    line([[tailX,y-rise],[x,y]],trail);
    ctx.fillStyle = "#d0e5f0c7";
    ctx.beginPath();
    ctx.arc(x,y,comet ? 1.2 : .85,0,tau);
    ctx.fill();
  } else {
    const radius = Math.max(3.2,Math.min(5.4,width*.005));
    drawDistantDisk(kind,x,y,radius*(kind === "black hole" ? 1.52 : 1),-.12+(sample(15)-.5)*.44,time);
  }
  ctx.restore();
}
// A compact radial deflection with zero displacement and slope at the boundary.
function contactLens(x,y,radius,strength) {
  function project(px,py) {
    const dx=px-x, dy=py-y;
    const distance=Math.hypot(dx,dy)/radius;
    if (distance>=1) return [px,py];
    const stretch=strength*.72*(1-distance*distance)**3;
    return [px+dx*stretch,py+dy*stretch];
  }
  return {project,x,y,radius,strength};
}
rareSky.set(2,{duration:31,draw(w,h,age,sky) {
  if (!sky.place(w*.21,h*.224)) return;
  const flash=ease(age/1.6)*Math.exp(-Math.max(0,age-1.6)*.92);
  const expansion=Math.sqrt(Math.max(0,age-1.45)/30);
  const radius=Math.min(w,h)*.079*expansion;
  const fade=ease((31-age)/12);
  const glow=ctx.createRadialGradient(0,0,0,0,0,3+flash*34);
  glow.addColorStop(0,'#ffffff');
  glow.addColorStop(.15,'#aad9ffc9');
  glow.addColorStop(1,'#5589ff00');
  ctx.globalAlpha=fade*(.43+.57*flash);
  ctx.fillStyle=glow;
  ctx.fillRect(-38,-38,76,76);
  ctx.globalAlpha=flash;
  line([[-23*flash,0],[23*flash,0]],'#daf7ffb0');
  line([[0,-12*flash],[0,12*flash]],'#daf7ffab');
  ctx.rotate(-.4);
  for(let i=0;i<320;i++) {
    const a=i*2.4;
    const r=radius*(.82+.12*Math.sin(7*a)+.08*Math.sin(11*a)+.12*Math.sin(43*i));
    ctx.globalAlpha=fade*ease(expansion*6)*(.12+.38*Math.cos(i)**2);
    ctx.fillStyle=i%3 ? '#76c5fc' : '#e77ea9';
    ctx.fillRect(r*Math.cos(a),.74*r*Math.sin(a),1.2,1.2);
  }
}});

// Fold the rendered world and a layer of the visible typography into one lens.
// DOM stays in place, retaining its scroll, selection and keyboard focus.
function createLens() {
  const renderer=new THREE.WebGLRenderer({alpha:false,antialias:false});
  const layer=renderer.domElement;
  layer.style.cssText="position:fixed;inset:0;width:100%;height:100%;z-index:990;touch-action:none;cursor:pointer";
  layer.setAttribute("aria-hidden","true");
  const page=document.createElement("canvas"), plate=document.createElement("canvas");
  const paint=page.getContext("2d"), ink=plate.getContext("2d");
  const texture=new THREE.CanvasTexture(page);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;
  const portrait=phaseWave(renderer,texture);
  let lastScroll, lastWidth, lastHeight;
  function writePage(w,h) {
    ink.clearRect(0,0,w,h);
    const range=document.createRange();
    const nodes=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    for(let node;node=nodes.nextNode();) {
      const el=node.parentElement;
      if (!node.textContent.trim() || el.closest('script,style,svg,[hidden],iframe')) continue;
      range.selectNodeContents(node);
      const box=range.getBoundingClientRect();
      if(!box.width || box.bottom<0 || box.top>h) continue;
      const css=getComputedStyle(el);
      if(css.visibility!=="visible") continue;
      ink.font=css.fontWeight+" "+css.fontSize+" "+css.fontFamily;
      ink.fillStyle=css.color;
      ink.textBaseline="middle";
      if(el.closest('.spine')) {
        ink.save();
        ink.translate(box.x+box.width/2,box.bottom);
        ink.rotate(-Math.PI/2);
        ink.fillText(node.textContent.trim(),0,0,box.height);
        ink.restore();
        continue;
      }
      // Range fragments preserve the layout's line breaks, including journal text.
      for(const word of node.textContent.matchAll(/\S+/g)) {
        range.setStart(node,word.index);
        range.setEnd(node,word.index+word[0].length);
        const r=range.getBoundingClientRect();
        if(r.bottom<0 || r.top>h) continue;
        ink.fillText(css.textTransform==="uppercase"?word[0].toUpperCase():word[0],r.left,r.top+r.height/2,r.width);
      }
    }
    ink.strokeStyle="#5795ab";
    for(const el of document.querySelectorAll(".manual,.chapter,.spine,.scene-nav,#deck,#contact-links,.sign")){
      const r=el.getBoundingClientRect();
      ink.strokeRect(r.x,r.y,r.width,r.height);
    }
  }
  function render(age) {
    const w=innerWidth,h=innerHeight;
    const amount=ease((age-3.5)/5)*(1-ease((age-23.5)/5.5));
    if(!layer.isConnected) {
      document.dispatchEvent(new Event("transcend-start"));
      document.body.append(layer);
      lastScroll=null;
    }
    if(w!==lastWidth || h!==lastHeight) {
      const scale=Math.min(1,1600/Math.max(w,h));
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
      page.width=plate.width=w;
      page.height=plate.height=h;
      lastScroll=null;
      lastWidth=w;lastHeight=h;
    }
    if(lastScroll!==scrollY) {writePage(w,h);lastScroll=scrollY}
    // At full depth the shader shows only the field and its backdrop.
    if(amount<1 || !texture.version) {
      const rect=canvas.getBoundingClientRect();
      paint.fillStyle="#030509";
      paint.fillRect(0,0,w,h);
      paint.drawImage(canvas,rect.left,rect.top,rect.width,rect.height);
      paint.drawImage(plate,0,0);
      texture.needsUpdate=true;
    }
    layer.style.opacity=String(ease((age-3.5)/1.1)*(1-ease((age-27.9)/1.1)));
    portrait(age,w,h,amount);
  }
  layer.onclick=cancelTranscendence;
  return {render,hide(){
    if(!layer.isConnected) return;
    layer.remove();
    document.dispatchEvent(new Event("transcend-end"));
  }};
}
let lensView;
function cancelTranscendence(){
  triggeredAt.delete(6);
  const age=deepEvent(6,motionTime);
  suppressVisionUntil=age>=0 ? motionTime+32-age : -1;
  lensView?.hide();
  queue();
}
function projectVision(age){
  if(age<=3.5 || age>=29 || !window.THREE || !cyberneticFigure){
    lensView?.hide();
    return;
  }
  if(!lensView) lensView=createLens();
  lensView.render(age);
}

// Asset readiness can precede a visible frame, especially with reduced motion.
function finishOpening(card) {
  window.arcanaDial?.painted(card);
}
let framing={x:0,y:0}
function framePoint(px,py){
 const r=canvas.getBoundingClientRect()
 return {x:(px-r.left)/r.width,y:(py-r.top)/r.height}
}
function adjustDrawing(scale,p,original={...framing,zoom,point:p}){
 const next=Math.min(1.4,Math.max(1,scale))
 for(const key of ['x','y']){
   const shift=p[key]-(original.point[key]-original[key])*next/original.zoom
   framing[key]=Math.max(1-next,Math.min(0,shift))
 }
 zoom=next
 queue()
}
function draw(){
  const card = Number(document.body.dataset.figure);
  if (window.arcanaDial && !window.arcanaDial.canDraw(card)) return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  // Preserve subpixel terrain details on phones without allocating unbounded buffers.
  const limit = innerWidth<=860 ? Math.min(3,Math.sqrt(3000000/(w*h))) : 1.5;
  const dpr=Math.min(devicePixelRatio, limit);
  if (!w || !h) return;
  const pixelWidth = Math.round(w*dpr), pixelHeight = Math.round(h*dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(pixelWidth/w,0,0,pixelHeight/h,0,0);
  ctx.lineWidth = 1;
  ctx.fillStyle="#030509";ctx.fillRect(0,0,w,h);
  const scroll = cover ? Math.min(1, Math.max(0, scrollY / (cover.offsetHeight * .82))) : 1;
  const phase = document.body.dataset.encounter;
  const travel = reducedMotion.matches ? Number(!cover || Boolean(phase && phase !== "top")) : scroll * scroll * (3 - 2 * scroll);
  const wide = innerWidth > 860;
  const magnification = 1 + (zoom-1)*(1-travel);
  if (isEmpress) {
    if (!window.empressScene) return;
    const seconds=reducedMotion.matches ? 21 : motionTime;
    const eye=window.empressScene.draw(ctx,w,h,seconds,travel,wide,yaw+.21,pitch,magnification,reducedMotion.matches);
    finishOpening(3);
    if (frames.length) drawLeads(eye.x,eye.y,w,h,eye.phase-22.55,"#e5b265",eye.scale);
    return;
  }
  if (drawnCard) {
    ctx.save()
    const slide=wide&&[2,4,5,8].includes(card) ? Math.min(1,travel*2.3) : 0
    // Widen the view into the drawing's source sheet as the panel comes in.
    // Strength has a procedural sky and handles this displacement internally.
    const extend=w*slide*(card===2 ? .45 : card===4||card===5 ? .24 : 0)
    const dx=framing.x*w*(1-slide)-extend,dy=framing.y*h*(1-slide)
    const size=1+(zoom-1)*(1-slide)
    ctx.translate(dx,dy)
    ctx.scale(size,size)
    // Each drawing locates its own lead in the same frame used to render the artwork.
    const lead=window.arcanaDrawings?.draw(ctx, card, w+extend, h, reducedMotion.matches, drawingActive,slide)
    ctx.restore()
    if (lead) finishOpening(card)
    if (frames.length && Number.isFinite(lead?.x) && Number.isFinite(lead?.y)) {
      drawLeads(dx+size*lead.x,dy+size*lead.y,w,h,
        reducedMotion.matches ? -1 : lead.pulse,lead.color,Math.min(w,h)*.046*size)
    }
    return;
  }
  if (isFool) {
    if (!window.foolScene) return;
    const seconds=reducedMotion.matches ? 5 : motionTime;
    const heel=window.foolScene.draw(ctx,w,h,seconds,travel,wide,yaw+.21,pitch,foolStudy,magnification);
    finishOpening(0);
    if(frames.length) drawLeads(heel.x,heel.y,w,h,(seconds+1.35)%10.5-4.55,"#ff9b59",heel.scale);
    return;
  }
  if (isStar) {
    if (!window.starScene) return;
    const seconds = reducedMotion.matches ? 5.6 : motionTime;
    const impact = window.starScene.draw(ctx,w,h,seconds,travel,wide,yaw+.21,pitch,starStudy,magnification);
    finishOpening(17);
    if (impact && frames.length) {
      const pulse = seconds % 12 - 5.95;
      drawLeads(impact.x,impact.y,w,h,pulse,"#ff62dd",impact.scale);
    }
    return;
  }
  if (!isMagician || typeof cyberneticFigure === "undefined") {
    ctx.fillStyle = "#030509";
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const scale = (cyberneticFigure ? Math.min(h / 18.8, w / 14.3) : Math.min(h / 11.8, w / 10.7))
    * (1 - travel * (wide ? .35 : .08));
  const centerX = w * (wide ? .47 - .24*travel : .50 - .04*travel);
  const centerY = h * (.54 - .025 * travel);
  const hue = phase === "career" ? 162 : phase === "media" ? 245 + exhibit * 5 : phase === "journal" ? 193 : 210;
  const moving = cover && !reducedMotion.matches;
  const pose = moving ? motionAt(motionTime) : [0, 0, 0, 0, .6, 0];
  const epoch = moving ? encounterAge(6,motionTime,32) : -1;
  if (epoch>=0) {
    const hold=ease(epoch/2.6)*(1-ease((epoch-29.4)/2.6));
    const contact=motionAt(4.7);
    for (let i=0;i<5;i++) pose[i]+=(contact[i]-pose[i])*hold;
  }
  const [shoulder, elbow, head, gap, charge, beat] = pose;
  const pulseTime = epoch>=0 ? epoch-2.6 : beat - 4.7;
  const orbit = Math.atan2(Math.sin(yaw+.21),Math.cos(yaw+.21));
  const angle = -.21 + orbit*(1-travel);
  const tilt = pitch*(1-travel);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const project=point=>{
    const [x,y,z] = articulate(point,shoulder,elbow,head);
    return [centerX+(x*cos+z*sin)*scale,centerY-(y-3.9)*scale+z*scale*.055,z*cos-x*sin];
  };
  let lens;
  const strength = ease((beat-2.9)/.9)*(1-ease((beat-5.5)/1.45));
  if (cyberneticFigure && strength>0) {
    const [x,y,z]=hyperModel.target;
    const unit=cyberneticFigure.sceneScale(w,scale,magnification)*17.4;
    const lift=.92*scale*magnification*(.55+.11*charge)/unit;
    const anchor=new THREE.Vector3(x,z+lift,-y)
      .applyEuler(new THREE.Euler(.24+tilt,angle,0,'XYZ'))
      .multiplyScalar(unit);
    lens=contactLens(centerX+anchor.x,centerY-.2*scale-anchor.y,scale*3.15*magnification,strength);
  }
  const focal=.59*Math.max(w,h);
  const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(.24+tilt,angle,0,"XYZ"));
  window.galacticSky.draw(ctx,w,h,motionTime,rotation.clone().invert(),focal,1,lens);
  if (cover && !reducedMotion.matches) drawCelestialPass({w,h,f:focal,lens,rotation},motionTime);
  const bloomY = centerY - 1.9 * scale;
  const bloom = ctx.createRadialGradient(centerX, bloomY, 0, centerX, bloomY, Math.max(1, scale * 6));
  bloom.addColorStop(0, `hsla(${hue},84%,42%,.17)`);
  bloom.addColorStop(1, `hsla(${hue},84%,42%,0)`);
  ctx.fillStyle = bloom;
  ctx.fillRect(0,0,w,h);
  const ring=(x,y,rx,ry,color,angle=0)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);ctx.strokeStyle=color;ctx.stroke()};
  const ringScale = cyberneticFigure ? cyberneticFigure.sceneScale(w,scale,magnification) : scale;
  let touch;
  if (cyberneticFigure) {
    const reach = 1 - ease(gap / .85);
    const transmit = ease((beat - 4.02) / .68) * (1 - ease((beat - 5.1) / .7));
    const eyeCharge = Math.max(ease(epoch/2.6)*(1-ease((epoch-29.4)/2.6)),ease((beat - 1.7) / 1.5) * (1 - ease((beat - 5.6) / 1.8)));
    const animationTime = cover && !reducedMotion.matches ? motionTime : -1;
    touch = cyberneticFigure.draw(ctx,w,h,centerX,centerY + .8*scale,scale,angle,reach,transmit,shoulder,elbow,head,tilt,eyeCharge,animationTime,pulseTime,magnification,charge,lens);
  } else {
    const vertices=anatomy.p.map(project);
    const faces=anatomy.f.map(f=>({f,z:f.reduce((n,i)=>n+vertices[i][2],0)/f.length})).sort((a,b)=>a.z-b.z);
    ctx.lineWidth=Math.max(.45,scale*.009);
    for(const {f,z} of faces){
      const [x,y]=anatomy.p[f[0]],light=Math.min(72,Math.max(17,38+z*11+8*Math.sin(y*3+x)));
      const hue=x>2.5?185+(x-2.5)*62:203+15*Math.sin(x*2+y*.9);
      line(f.map(i=>vertices[i]),'hsl('+hue+' 87% '+light+'%)','#040b13');
    }
    touch = project(anatomy.touch);
  }
  finishOpening(1);
  const [touchX,touchY]=touch;
  const targetGap = cyberneticFigure && cyberneticFigure.fixedContact ? 0 : gap;
  const tx = touchX + targetGap * scale * .53;
  const ty = touchY - targetGap * scale;
  const r = scale * magnification * (.55 + .11 * charge), cy = ty - r * .92;
  const singularityColor = cyberneticFigure?.singularityColor ?? "#ff62dd";
  const wave = pulseTime / 1.9;
  if (wave > 0 && wave < 1.17) {
    for (let i = 0; i < 3; i++) {
      const pulse = wave - i * .085;
      if (pulse <= 0 || pulse >= 1) continue;
      const radius = scale * magnification * (.4 + pulse * 6.5);
      ring(tx, ty, radius, radius * .44, `hsla(${288 - pulse * 105},100%,74%,${(1 - pulse) * .6})`, -.2);
    }
  }
  if (frames.length) drawLeads(tx, ty, w, h, pulseTime, singularityColor, ringScale);
  if (!cyberneticFigure) {
  const halo=ctx.createRadialGradient(tx,cy,0,tx,cy,r*2.4);halo.addColorStop(0,`rgba(255,147,238,${.38+charge*.42})`);halo.addColorStop(.35,'#ec18af53');halo.addColorStop(1,'#db13bf00');ctx.fillStyle=halo;ctx.fillRect(tx-r*2.4,cy-r*2.4,r*4.8,r*4.8);
  ctx.lineWidth=1;
  for(let i=0;i<19;i++){const a=i*tau/18;line([[tx+r*Math.cos(a),cy-r*.38+r*.24*Math.sin(a)],[tx,ty]],'#ff61d5ad')}
  for(let i=1;i<=12;i++){let k=i/12;ring(tx,ty-(ty-cy+r*.38)*k,r*k,r*.24*k,singularityColor + "c0")}
  ctx.fillStyle='#fff3fd';ctx.fillRect(tx-2,ty-2,4,4);
  }
  projectVision(epoch);
}
let frame=0;
window.addEventListener("sky-ready",queue);
function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
const figureStage = cover?.querySelector(".stage");
if (figureStage && (isStar || isMagician || isFool || drawnCard || isEmpress)) {
  const control = target => target.closest("a,button,nav,video,input,iframe,#listening-dock");
  cover.addEventListener("dragstart",event=>event.preventDefault());
  let drag;
  figureStage.style.touchAction = "pan-y";
  let pinch,origin,tapStart,lastTap
  const center=([a,b])=>framePoint((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)
  // Recognize one local sequence, not three unrelated touches. A drawing
  // still resets on tap two without having to wait for a possible third.
  function cancelTaps(){tapStart=lastTap=null}
  document.addEventListener("touchstart",e=>{
    if(!figureStage.contains(e.target)||control(e.target)||e.touches.length!==1){
      cancelTaps()
      return
    }
    const b=e.touches[0]
    tapStart={x:b.clientX,y:b.clientY,t:e.timeStamp,id:b.identifier}
  },{passive:true,capture:true})
  const moved=b=>b.identifier!==tapStart.id||Math.hypot(b.clientX-tapStart.x,b.clientY-tapStart.y)>9
  figureStage.addEventListener("touchmove",e=>{
    if(tapStart&&(e.touches.length!==1||moved(e.touches[0])))cancelTaps()
  },{passive:true})
  for(const type of ["touchcancel","figure-change","visibilitychange","scroll"])
    document.addEventListener(type,cancelTaps,{passive:true,capture:true})
  window.addEventListener("resize",cancelTaps)
  figureStage.addEventListener("touchend",e=>{
    if(!tapStart)return
    const {x,y,t}=tapStart
    if(e.touches.length||e.timeStamp-t>260||moved(e.changedTouches[0])){
      cancelTaps()
      return
    }
    tapStart=null
    if(!lastTap||t-lastTap.t>=340||Math.hypot(lastTap.x-x,lastTap.y-y)>=32){
      lastTap={x,y,t,count:1}
      return
    }
    if(e.cancelable)e.preventDefault()
    lastTap.t=t
    if(++lastTap.count===2){
      if(drawnCard)adjustDrawing(1,framePoint(x,y))
      else resetView()
    }else{
      cancelTaps()
      document.dispatchEvent(new Event("arcana-moments"))
    }
  },{passive:false})
  const span=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  figureStage.addEventListener("touchstart",e=>{
    if(e.touches.length!==2 || [...e.touches].some(t=>control(t.target))) return;
    drag=null;
    if(drawnCard)origin={...framing,zoom,point:center(e.touches)};
    pinch=zoom/Math.max(1,span(e.touches));
    if(e.cancelable)e.preventDefault();
  },{passive:false});
  figureStage.addEventListener("touchmove",e=>{
    if(!pinch || e.touches.length!==2)return;
    if(e.cancelable)e.preventDefault();
    if(drawnCard){adjustDrawing(pinch*span(e.touches),center(e.touches),origin);return}
    zoom=Math.max(.55,Math.min(3,pinch*span(e.touches)));
    queue();
  },{passive:false});
  for(const event of ["touchend","touchcancel"])
    figureStage.addEventListener(event,()=>{pinch=null},{passive:true});
  figureStage.addEventListener("pointerdown",e=>{
    if (drawnCard || !e.isPrimary || e.button || control(e.target)) return;
    drag={id:e.pointerId,mouse:e.pointerType==="mouse",x:e.clientX,y:e.clientY,yaw,pitch};
    figureStage.setPointerCapture(e.pointerId);
  });
  figureStage.addEventListener("pointermove",e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!drag.mouse && !drag.horizontal) {
      if (Math.max(Math.abs(dx),Math.abs(dy))<5) return;
      if (Math.abs(dy)>=Math.abs(dx)) {
        drag=null;
        return;
      }
      drag.horizontal=true;
    }
    yaw=drag.yaw+dx*(isMagician ? .007 : -.007);
    if (drag.mouse) pitch=Math.max(-1.45, Math.min(1.28,drag.pitch+dy*.006));
    queue();
  });
  figureStage.addEventListener("lostpointercapture",e=>{
    if (drag?.id===e.pointerId) drag=null;
  });
  figureStage.addEventListener("wheel",e=>{
    if(drawnCard&&(e.ctrlKey||e.shiftKey)&&!control(e.target)){
      e.preventDefault();adjustDrawing(zoom*Math.exp(-(e.deltaY||e.deltaX)*.003),framePoint(e.clientX,e.clientY));return
    }
    if (drawnCard || !e.shiftKey || e.ctrlKey || e.metaKey || control(e.target)) return;
    const delta=(e.deltaY || e.deltaX)*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? innerHeight : 1);
    if (!delta) return;
    e.preventDefault();
    zoom=Math.max(.55,Math.min(3,zoom*Math.exp(-delta*.0016)));
    queue();
  },{passive:false});
  function resetView(){
    yaw=-.21;
    pitch=openingPitch();
    zoom=1;framing={x:0,y:0};
    queue();
  }
  figureStage.addEventListener("dblclick",e=>{if(!control(e.target))resetView()});
}
// The cover and archive scroll with the document, independently of the card tray.
let leftCoverTop = scrollY > 0;
function updateScrollCue() {
  if (!cover) return;
  const page = document.scrollingElement;
  const more = !leftCoverTop && page.scrollHeight > page.clientHeight + 32 &&
    frames.some(section => section.getBoundingClientRect().bottom > page.clientHeight + 32);
  cover.classList.toggle("has-more", more);
}
function followScroll() {
  if (leftCoverTop !== (scrollY > 0)) {
    leftCoverTop = scrollY > 0;
    updateScrollCue();
  }
  const scroll = Math.min(cover.offsetHeight, Math.max(0, scrollY));
  cover.classList.toggle("inside", scroll > cover.offsetHeight * .6);
  queue();
}
if (cover) {
  window.addEventListener("scroll", followScroll, { passive: true });
  followScroll();
}
for (const image of document.querySelectorAll("#media-list .thumb img")) {
  const hideThumb = () => { image.closest(".thumb").hidden = true; };
  image.addEventListener("error", hideThumb, { once: true });
  if (image.complete && !image.naturalWidth) hideThumb();
}
reducedMotion.addEventListener("change", queue);
document.addEventListener("encounter", queue);
document.addEventListener("figure-ready", queue);
document.addEventListener("exhibit", event => {
  exhibit = event.detail;
  queue();
});
const layoutObserver = new ResizeObserver(() => {
  updateScrollCue();
  queue();
});
layoutObserver.observe(canvas);
for (const frame of frames) layoutObserver.observe(frame);
draw();
if (cover && (isStar || isMagician || isFool || drawnCard || isEmpress)) {
  let animation = 0;
  let last = null;
  function tick(now) {
    animation = requestAnimationFrame(tick);
    if (last === null) last = now;
    const dt = now - last;
    const interval = 1000/30;
    if (dt < interval - .5) return;
    // A slow phone still owes the watershed the full elapsed foreground time.
    motionTime += (isEmpress ? dt : Math.min(dt, 160)) / 1000;
    last = now;
    queue();
  }
  let onScreen = true;
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (drawnCard) syncMotion();
  }).observe(cover);
  function syncMotion() {
    const enabled = !reducedMotion.matches && !document.hidden;
    drawingActive = enabled && onScreen && !!drawnCard;
    if (drawnCard) {
      window.arcanaDrawings?.sync(drawingActive);
      queue();
    }
    const run = enabled && !drawnCard;
    if (run && !animation) animation = requestAnimationFrame(tick);
    if (!run) {
      cancelAnimationFrame(animation);
      animation = 0;
      last = null;
    }
  }
  reducedMotion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();

  // D and the third tap share one per-card list. The two model studies
  // select render modes. Other entries use the scene's own moving clock.
  const moments={
    0:["0","The Fool",["Circuit II",0],["Jade",1],["Explorer alone",2],["Wireframe",3]],
    1:["I","The Magician",["Contact",0],["First infall",2.45],["Streams collide",8.25],["Far-side infall",15.42],["Last collision",20.88]],
    2:["II","High Priestess",["First sweep",3.04],["Eye flare",3.37],["Scattered light",6.56],["Second pulse",10.50],["Dust wall",11.79]],
    3:["III","The Empress",["Headwaters",0],["Tributaries",9],["Wetlands",20],["Flood",24.7],["Recession",31]],
    4:["IV","The Emperor",["First turn",0],["Orrery lock",6],["Counterturn",12],["Second alignment",18]],
    5:["V","The Hierophant",["First signal",1.45],["Second signal",3.4],["Staff at full power",5.35],["Raised signet",7.29],["Listeners",8.4]],
    6:["VI","The Lovers",["Shared gaze",0],["First breath",6.5],["Kiss",9.85],["Echo",18.8]],
    7:["VII","The Chariot",["Ignition",.41],["Outer turn",6],["Crystal wake",8.41],["Inner turn",18]],
    8:["VIII","Strength",["Stillpoint",0],["Rising stone",5],["Peak separation",8],["Descent",11],["Rest",20]],
    9:["IX","The Hermit",["Ember",0],["Inner vault",6],["Rising front",12],["Outer ribs",18],["Highest arch",21]],
    10:["X","Wheel of Fortune",["Origin",0],["Quarter turn",6],["Half turn",12],["Third quarter",18],["Return",23.6]],
    11:["XI","Justice",["Blade",0],["Eye",6],["City",12],["Afterglow",18]],
    12:["XII","The Hanged Man",["Suspension",0],["Passage",6],["Distance",12],["Recession",18]],
    21:["XXI","The World",["Relic",0],["First crossing",4],["Heel spark",6],["Far horizon",15],["Next step",18]],
    19:["XIX","The Sun",["Granulation",0],["Upwelling",5],["Magnetic arches",10],["Visor glint",14.6],["Recession",21]],
    20:["XX","Judgement",["First voice",0],["Answer",3],["Chorus",6],["Afterglow",9]],
    14:["XIV","Temperance",["Measure of Heat",0],["At the rim",.35],["In transit",2.9],["In her palm",5.7],["Reflection",7.5]],
    15:["XV","The Devil",["Pressure",0],["Drawn in",6],["At the bottom",8.4],["Release",14],["Second pull",19]],
    16:["XVI","The Tower",["Vertex",0],["Rising current",6],["Convergence",12],["Return wave",24],["Crosscurrent",36]],
    18:["XVIII","The Moon",["Tidemark",0],["Crosswind",6],["Ebb",12],["Swell",18]],
    13:["XIII","Death",["Imprint",0],["Mouth",5.7],["Eye",8.6],["Absence",12.8],["Return",21]],
    17:["XVII","The Star",["Full constellation",0],["Figure alone",1],["Dish and feed",2],["Wireframe",3]]
  }
  const menu=document.createElement("section")
  menu.id="arcana-moments"
  menu.hidden=true
  menu.setAttribute("aria-labelledby","moments-title")
  const rules=document.createElement("style")
  rules.textContent=`
    #arcana-moments {
      position:fixed; right:max(16px,env(safe-area-inset-right)); bottom:calc(82px + env(safe-area-inset-bottom));
      box-sizing:border-box; width:min(260px,80vw); max-height:calc(100dvh - 102px - env(safe-area-inset-bottom) - env(safe-area-inset-top));
      overflow:auto; overscroll-behavior:contain; z-index:1000; background:#03090efa; color:#cbeaf1;
      border:1px solid #395866; font:12px/1.35 var(--data,monospace); text-transform:uppercase;
    }
    #moments-title {display:flex; align-items:center; gap:12px; padding-left:14px; color:#f4dfa9; border-bottom:1px solid #293e48}
    #arcana-moments button {
      display:flex; align-items:center; gap:12px; min-height:44px; border:0; margin:0; padding:0 14px; width:100%;
      background:transparent; font:inherit; text-transform:inherit; text-align:left; color:inherit; cursor:pointer;
    }
    #moments-title button {width:44px; margin-left:auto; justify-content:center; font-size:18px}
    #arcana-moments button span {color:#75a7b8}
    #arcana-moments button:is(:focus-visible,:hover,[aria-pressed=true]) {color:white; background:#142331}
    #arcana-moments button:focus-visible {outline:1px solid #beeaff; outline-offset:-2px}
    @media(max-height:430px){#arcana-moments{bottom:max(10px,env(safe-area-inset-bottom));max-height:calc(100dvh - 20px - env(safe-area-inset-bottom))}}
  `
  document.head.append(rules)
  document.body.append(menu)
  let entries,previousFocus
  function dismiss(){
    const restore=menu.contains(document.activeElement)
    menu.hidden=true
    if(restore&&previousFocus?.isConnected)previousFocus.focus({preventScroll:true})
  }
  function trigger(kind){
    if(reducedMotion.matches||!entries[kind])return
    const value=entries[kind][1]
    dismiss()
    if(isEmpress&&window.empressScene)motionTime=window.empressScene.moment(motionTime,value)
    else if(drawnCard)window.arcanaDrawings?.seek(value)
    else if(isFool)foolStudy=value
    else if(isStar)starStudy=value
    queue()
  }
  function buildMenu(){
    dismiss()
    const [number,name,...choices]=moments[Number(document.body.dataset.figure)]||[]
    entries=choices
    menu.replaceChildren()
    const title=document.createElement("div"),close=document.createElement("button")
    title.id="moments-title"
    title.textContent=number+"  /  "+name
    close.type="button";close.textContent="×";close.setAttribute("aria-label","Close")
    close.onclick=dismiss
    title.append(close)
    menu.append(title)
    entries.forEach(([label,value],i)=>{
      const button=document.createElement("button"),index=document.createElement("span")
      index.textContent=String(i+1).padStart(2,"0")
      button.type="button"
      button.append(index,label)
      if(isStar||isFool)button.setAttribute("aria-pressed",String(value===(isStar?starStudy:foolStudy)))
      button.onclick=()=>trigger(i)
      menu.append(button)
    })
  }
  function toggleMenu(keyboard){
    if(!menu.hidden){dismiss();return}
    if(reducedMotion.matches||!entries.length)return
    previousFocus=document.activeElement
    buildMenu()
    menu.hidden=false
    menu.scrollTop=0
    if(keyboard)menu.querySelector(":scope > button")?.focus({preventScroll:true})
  }
  document.addEventListener("arcana-moments",()=>toggleMenu(false))
  document.addEventListener("pointerdown",e=>{if(!menu.hidden&&!menu.contains(e.target))dismiss()})
  buildMenu()
  const views=new Map();
  document.addEventListener("figure-change",()=>{
    views.set(isEmpress?3:drawnCard?drawnCard:isFool?0:isStar?17:1,{yaw,pitch,zoom,framing:{...framing},time:motionTime});
    isEmpress=document.body.dataset.figure==="3";
    isStar=document.body.dataset.figure==="17";
    isFool=document.body.dataset.figure==="0";
    if (drawnCard) window.arcanaDrawings?.stop();
    drawnCard = [1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,18,19,20,21].find(n => String(n) === document.body.dataset.figure);
    isMagician=false;
    const view=views.get(Number(document.body.dataset.figure));
    yaw=view?.yaw ?? -.21;
    pitch=view?.pitch ?? openingPitch();
    zoom=view?.zoom ?? 1;framing=view?.framing ?? {x:0,y:0};
    motionTime=view?.time ?? 0;
    last=null;
    lensView?.hide();
    document.querySelector("#survey").hidden=true;
    buildMenu();
    syncMotion();
    queue();
  });
  document.addEventListener("keydown",event=>{
    if (reducedMotion.matches || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest("input,textarea,select,[contenteditable]")) return;
    if (event.key.toLowerCase()==="d") toggleMenu(true);
    else if (event.key==="Escape" && !menu.hidden) dismiss();
    else if (isMagician && event.key==="Escape" && encounterAge(6,motionTime,32)>=0) cancelTranscendence();
    else if (/^[1-8]$/.test(event.key) && !menu.hidden && Number(event.key)<=entries.length) trigger(Number(event.key)-1);
    else return;
    event.preventDefault();
  });
  reducedMotion.addEventListener("change",dismiss);
}
