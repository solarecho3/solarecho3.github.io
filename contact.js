const canvas = document.querySelector("#human");
const ctx = canvas.getContext("2d");
const cover = document.querySelector(".chamber");
const frames = [...document.querySelectorAll("main > section.manual")];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const tau = Math.PI*2;
let yaw = -.21;
let pitch = 0;
let exhibit = 3;
let motionTime = 0;
const ease = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
// Search, acquire, dwell on contact, transmit, and return to the search pose.
const beats = [
  // Seconds, shoulder, elbow, head, camera, beacon offset, charge
  [0,   -.18, -.21, -.25, -.08, .85, .1],
  [1.7, -.17, -.20,  .17,  .09, .85, .2],
  [3.2,  .02,  .06,  .22,  .15,   0, .72],
  [4.7,  .04,  .13,  .19,  .10,   0, 1],
  [5.6,  .02,  .08,  .07,  .03,   0, .35],
  [7.4, -.09, -.10, -.14, -.04, .58, .17],
  [9,   -.18, -.21, -.25, -.08, .85, .1]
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
function drawPortal(x, y, radius, hue, strength) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.34);
  ctx.lineWidth = .8;
  for (let i = 0; i < 28; i++) {
    const angle = i * tau / 28;
    const arc = Math.cos(angle * 3) * .12;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * (1 + arc), radius * (.63 + arc), angle, .55, 2.45);
    ctx.strokeStyle = `hsla(${hue + i * 1.8},90%,65%,${strength * (.15 + .11 * Math.sin(angle))})`;
    ctx.stroke();
    ctx.fillStyle = i % 4 ? "#78c8e1" : "#ef9acf";
    ctx.globalAlpha = strength * .55;
    ctx.fillRect(Math.cos(angle) * radius * 1.08, Math.sin(angle) * radius * .74, i % 4 ? 1 : 2, 1);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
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
      if (gutter > originX + 3*scale) {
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
// One rare encounter per two-minute window. Randomize the first event,
// then visit each of the five in turn before repeating.
const rareSky = new Map();
const encounterSeed = Math.floor(Math.random()*100000);
function deepEvent(kind,time) {
  if (time<0) return -1;
  const slot = Math.floor(time/120);
  if ((slot+encounterSeed)%5!==kind) return -1;
  const jitter = Math.sin((slot+encounterSeed)*78.233)*43758.5453;
  return time%120-34-44*(jitter-Math.floor(jitter));
}
function drawRareSky(width,height,time) {
  for (const [kind,event] of rareSky) {
    const age=deepEvent(kind,time);
    if (age<0 || age>=event.duration) continue;
    ctx.save();
    const slot = Math.floor(time/120);
    if ((slot+encounterSeed)%2) {
      ctx.translate(width,0);
      ctx.scale(-1,1);
    }
    event.draw(width,height,age);
    ctx.restore();
    return true;
  }
  return false;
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
rareSky.set(0,{duration:18,draw(w,h,age) {
  const u=age/18, span=Math.min(w*.24,h*.29);
  ctx.translate(w*(.02+.78*u),h*(.29-.17*u+.026*Math.sin(u*Math.PI)));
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
rareSky.set(1,{duration:12,draw(w,h,age) {
  const span=Math.min(w,h);
  for(let i=0;i<36;i++) {
    const t=(age-10.4*((i*.618)%1))/(.74+.54*(i%4)/3);
    if (t<0 || t>1) continue;
    const x=w*(.08+.82*((i*.387)%1)), y=h*(.08+.29*((i*.731)%1));
    const angle=1.04+.37*Math.sin(i*4.5);
    const dx=span*.25*Math.cos(angle), dy=span*.25*Math.sin(angle);
    const tipX=x+t*dx, tipY=y+t*dy;
    const trail=ctx.createLinearGradient(tipX-dx*.29,tipY-dy*.29,tipX,tipY);
    trail.addColorStop(0,'#8ac1ff00');
    trail.addColorStop(1,i%4 ? '#c2e4ff' : '#ffd398');
    ctx.globalAlpha=.93*Math.sin(Math.PI*t);
    line([[tipX-dx*.29,tipY-dy*.29],[tipX,tipY]],trail);
  }
}});

const skySeed = Math.floor(Math.random()*4096);
function drawCelestialPass(width, height, time) {
  if (drawRareSky(width,height,time)) return;
  const seconds = time % 28;
  const cycle = Math.floor(time / 28);
  const fast = seconds < 11;
  const objects = fast ? ["meteor","comet","fragments"]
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

  const offset = .025 + sample(6)*.12;
  const distance = (fast ? .29 : .13) + sample(7)*.13;
  const startY = belowHorizon ? .55 + sample(8)*.24 : .145 + sample(8)*.175;
  const slope = (sample(9)-.5) * (fast ? .17 : .12);
  const x = width * (direction > 0 ? offset + distance*progress : 1 - offset - distance*progress);
  const curve = fast ? 0 : Math.sin(progress*Math.PI)*(sample(13)-.5)*.05;
  const y = height * (startY + slope*progress + curve);

  ctx.save();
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
    if (comet) {
      ctx.beginPath();
      ctx.moveTo(tailX,y-rise+6);
      ctx.quadraticCurveTo(x-direction*tail*.38,y-rise*.38,x,y);
      ctx.strokeStyle = trail;
      ctx.stroke();
    } else if (kind === "fragments") {
      line([[x-direction*tail*.66,y-rise*.66+6],[x-direction*tail*.22,y-rise*.22+6]],trail);
    }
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
  function segment(ax,ay,bx,by) {
    ctx.moveTo(ax,ay);
    const length=Math.hypot(bx-ax,by-ay);
    const ux=(bx-ax)/length, uy=(by-ay)/length;
    const along=(x-ax)*ux+(y-ay)*uy;
    if (Math.abs((x-ax)*uy-(y-ay)*ux)<radius) {
      const end=Math.min(length,along+radius);
      for(let t=Math.max(0,along-radius);t<end;t+=radius/22) {
        ctx.lineTo(...project(ax+t*ux,ay+t*uy));
      }
    }
    ctx.lineTo(...project(bx,by));
  }
  return {project,segment};
}
function drawPerspectiveGrid(width, height, lens) {
  function segment(ax,ay,bx,by) {
    if (lens) return lens.segment(ax,ay,bx,by);
    ctx.moveTo(ax,ay);
    ctx.lineTo(bx,by);
  }
  const center = width*.51;
  const nearSpacing = width*.016;
  const farSpacing = width*.24;
  // Include every column that can cross the viewport at the narrowest depth.
  const first = Math.floor(-center/nearSpacing);
  const last = Math.ceil((width-center)/nearSpacing);
  for (const [horizon,edge,columns,rows] of [
    [.47,1,"#16404b","#163039"],
    [.41,0,"#112732","#102530"]
  ]) {
    const nearY = height*horizon, farY = height*edge;
    ctx.beginPath();
    for (let column = first; column <= last; column++) {
      segment(center + column*nearSpacing,nearY,center + column*farSpacing,farY);
    }
    const depth = ctx.createLinearGradient(0,nearY,0,farY);
    depth.addColorStop(0,columns + "38");
    depth.addColorStop(.14,columns + "ce");
    depth.addColorStop(1,columns);
    ctx.strokeStyle = depth;
    ctx.stroke();

    ctx.beginPath();
    for (let row = 0; row < 15; row++) {
      const y = nearY + (farY-nearY)*(row/14)**2;
      segment(0,y,width,y);
    }
    const crossbars = ctx.createLinearGradient(0,nearY,0,farY);
    crossbars.addColorStop(0,rows + "48");
    crossbars.addColorStop(.16,rows);
    ctx.strokeStyle = crossbars;
    ctx.stroke();
  }
}
rareSky.set(2,{duration:31,draw(w,h,age) {
  ctx.translate(w*.21,h*.224);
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

function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,1.5);
  if (!w || !h) return;
  const pixelWidth = Math.round(w*dpr), pixelHeight = Math.round(h*dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.lineWidth = 1;
  ctx.fillStyle="#030509";ctx.fillRect(0,0,w,h);
  const scroll = cover ? Math.min(1, Math.max(0, scrollY / (cover.offsetHeight * .82))) : 1;
  const phase = document.body.dataset.encounter;
  const travel = reducedMotion.matches ? Number(!cover || Boolean(phase && phase !== "top")) : scroll * scroll * (3 - 2 * scroll);
  const wide = innerWidth > 860;
  const scale = (cyberneticFigure ? Math.min(h / 18.8, w / 14.3) : Math.min(h / 11.8, w / 10.7))
    * (1 - travel * (wide ? .35 : .08));
  const centerX = w * (wide ? .47 - .24*travel : .50 - .04*travel);
  const centerY = h * (.54 - .025 * travel);
  const hue = phase === "career" ? 162 : phase === "media" ? 245 + exhibit * 5 : phase === "journal" ? 193 : 210;
  const [shoulder, elbow, head, turn, gap, charge, beat] = cover && !reducedMotion.matches
    ? motionAt(motionTime) : [0, 0, 0, 0, 0, .6, 0];
  const pulseTime = beat - 4.7;
  const angle = yaw + turn;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const project=point=>{
    const [x,y,z] = articulate(point,shoulder,elbow,head);
    return [centerX+(x*cos+z*sin)*scale,centerY-(y-3.9)*scale+z*scale*.055,z*cos-x*sin];
  };
  let lens;
  const strength = ease((beat-2.9)/.9)*(1-ease((beat-5.5)/1.45));
  if (cyberneticFigure && strength>0) {
    const [x,y,z]=hyperModel.target;
    const anchor=new THREE.Vector3(x,z,-y)
      .applyEuler(new THREE.Euler(.24+pitch,angle,0,'YXZ'))
      .multiplyScalar(cyberneticFigure.sceneScale(w,scale)*17.4);
    lens=contactLens(centerX+anchor.x,centerY-.2*scale-anchor.y-scale*.58,scale*3.15,strength);
  }
  for(let i=0;i<720;i++) {
    let x=(Math.sin(i*76.3)*5347%1+1)%1*w, y=(Math.cos(i*52.9)*7261%1+1)%1*h;
    if (lens) [x,y]=lens.project(x,y);
    ctx.fillStyle=i%8?'#47515a':'#939482';
    ctx.fillRect(x,y,1,1);
  }
  if (cover && !reducedMotion.matches) drawCelestialPass(w, h, motionTime);
  drawPerspectiveGrid(w,h,lens);
  const portalY = centerY - 1.9 * scale;
  const bloom = ctx.createRadialGradient(centerX, portalY, 0, centerX, portalY, Math.max(1, scale * 6));
  bloom.addColorStop(0, `hsla(${hue},84%,42%,.17)`);
  bloom.addColorStop(1, `hsla(${hue},84%,42%,0)`);
  ctx.fillStyle = bloom;
  ctx.fillRect(0,0,w,h);
  drawPortal(centerX, portalY, scale * 3.45, hue, .7 + scroll * .3);
  const ring=(x,y,rx,ry,color,angle=0)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);ctx.strokeStyle=color;ctx.stroke()};
  const ringScale = cyberneticFigure ? cyberneticFigure.sceneScale(w,scale) : scale;
  const ringY = cyberneticFigure ? centerY - .2*scale + 7.6*ringScale
    : h * .88 * (1 - travel) + (centerY + 4 * scale) * travel;
  for(let i=0;i<48;i++)ring(centerX,ringY,(2+i*.056)*ringScale,(.27+i*.011)*ringScale,'hsla('+ (195+i*2.5)+',95%,58%,.42)');
  let touch;
  if (cyberneticFigure) {
    const reach = 1 - ease(gap / .85);
    const transmit = ease((beat - 4.02) / .68) * (1 - ease((beat - 5.1) / .7));
    const eyeCharge = ease((beat - 1.7) / 1.5) * (1 - ease((beat - 5.6) / 1.8));
    const animationTime = cover && !reducedMotion.matches ? motionTime : -1;
    touch = cyberneticFigure.draw(ctx,w,h,centerX,centerY + .8*scale,scale,angle,reach,transmit,shoulder,elbow,head,pitch,eyeCharge,animationTime,pulseTime);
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
  const [touchX,touchY]=touch;
  const targetGap = cyberneticFigure && cyberneticFigure.fixedContact ? 0 : gap;
  const tx = touchX + targetGap * scale * .53;
  const ty = touchY - targetGap * scale;
  const r = scale * (.55 + .11 * charge), cy = ty - r * .92;
  const singularityColor = cyberneticFigure?.singularityColor ?? "#ff62dd";
  const wave = pulseTime / 1.9;
  if (wave > 0 && wave < 1.17) {
    for (let i = 0; i < 3; i++) {
      const pulse = wave - i * .085;
      if (pulse <= 0 || pulse >= 1) continue;
      const radius = scale * (.4 + pulse * 6.5);
      ring(tx, ty, radius, radius * .44, `hsla(${288 - pulse * 105},100%,74%,${(1 - pulse) * .6})`, -.2);
    }
  }
  if (frames.length) drawLeads(tx, ty, w, h, pulseTime, singularityColor, ringScale);
  const halo=ctx.createRadialGradient(tx,cy,0,tx,cy,r*2.4);halo.addColorStop(0,`rgba(255,147,238,${.38+charge*.42})`);halo.addColorStop(.35,'#ec18af53');halo.addColorStop(1,'#db13bf00');ctx.fillStyle=halo;ctx.fillRect(tx-r*2.4,cy-r*2.4,r*4.8,r*4.8);
  ctx.lineWidth=1;
  for(let i=0;i<19;i++){const a=i*tau/18;line([[tx+r*Math.cos(a),cy-r*.38+r*.24*Math.sin(a)],[tx,ty]],'#ff61d5ad')}
  for(let i=1;i<=12;i++){let k=i/12;ring(tx,ty-(ty-cy+r*.38)*k,r*k,r*.24*k,singularityColor + "c0")}
  ctx.fillStyle='#fff3fd';ctx.fillRect(tx-2,ty-2,4,4);
}
let frame=0;
function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
cover?.querySelector(".stage").addEventListener("pointermove", event => {
  if (reducedMotion.matches || event.pointerType === "touch") return;
  const rect = canvas.getBoundingClientRect();
  const across = (event.clientX - rect.left) / canvas.clientWidth - .5;
  const down = (event.clientY - rect.top) / canvas.clientHeight - .5;
  yaw = -.21 + .38 * across;
  // A positive pitch raises the face: the crown moves away from the camera.
  // Pointer above the middle makes `down` negative, so the sign is flipped.
  pitch = -.85 * down;
  queue();
});
function followScroll() {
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
const layoutObserver = new ResizeObserver(queue);
layoutObserver.observe(canvas);
for (const frame of frames) layoutObserver.observe(frame);
draw();
if (cover) {
  const control = document.querySelector("#motion-toggle");
  let paused = false;
  let animation = 0;
  let last = null;
  function tick(now) {
    animation = requestAnimationFrame(tick);
    if (last === null) last = now;
    const dt = now - last;
    const interval = 1000/30;
    if (dt < interval - .5) return;
    motionTime += Math.min(dt, 160) / 1000;
    last = now;
    queue();
  }
  function syncMotion() {
    control.hidden = reducedMotion.matches;
    control.textContent = paused ? "▶" : "Ⅱ";
    control.setAttribute("aria-label", paused ? "Play wireframe motion" : "Pause wireframe motion");
    const run = !paused && !reducedMotion.matches && !document.hidden;
    if (run && !animation) animation = requestAnimationFrame(tick);
    if (!run) {
      cancelAnimationFrame(animation);
      animation = 0;
      last = null;
    }
  }
  control.addEventListener("click", () => { paused = !paused; syncMotion(); });
  reducedMotion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();

  // Temporary local review controls. Seek the real clock so all effects,
  // including the moon's position at ignition, follow their normal paths.
  if (location.protocol==="file:" && !reducedMotion.matches) {
    const menu=document.createElement("div");
    menu.setAttribute("role","group");
    menu.setAttribute("aria-label","Deep time previews");
    menu.style.cssText="position:fixed;right:4vw;bottom:10vh;z-index:1000;padding:6px;background:#030912f5;border:1px solid #447286";
    menu.hidden=true;
    document.body.append(menu);
    let saved;
    function preview(kind) {
      menu.hidden=true;
      if (kind===5) {
        if (!saved) return;
        motionTime=saved.time;
        paused=saved.paused;
        saved=null;
      } else {
        saved ??= {time:motionTime,paused};
        const slot=(kind-encounterSeed%5+5)%5;
        const probe=slot*120+90;
        const start=probe-deepEvent(kind,probe);
        motionTime=start;
        if (kind===3) {
          const cycle=Math.floor(start/41);
          const seed=Math.sin((cycle+1)*41.63+15.37)*18293.17;
          motionTime=cycle*41+8+8*(seed-Math.floor(seed));
        }
        paused=false;
      }
      last=null;
      syncMotion();
      queue();
    }
    const labels=["Comet","Meteor shower","Supernova","Moon landing","Zodiac star","Return to live"];
    labels.forEach((label,i)=>{
      const button=document.createElement("button");
      button.type="button";
      button.textContent=(i===5?"Esc":i+1)+"  "+label;
      button.style.cssText="display:block;width:100%;padding:10px 14px;text-align:left;color:#b2e9f5;background:transparent;border:0;font:12px monospace;cursor:pointer";
      button.onclick=()=>preview(i);
      menu.append(button);
    });
    document.addEventListener("keydown",event=>{
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest("input,textarea,select,[contenteditable]")) return;
      if (event.key.toLowerCase()==="d") menu.hidden=!menu.hidden;
      else if (event.key==="Escape") preview(5);
      else if (/^[1-5]$/.test(event.key)) preview(Number(event.key)-1);
      else return;
      event.preventDefault();
    });
  }
}
