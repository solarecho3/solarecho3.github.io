const cyberneticFigure = (() => {
  if (typeof THREE === 'undefined') return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({alpha:true, antialias:true});
  } catch { return null; }
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,4000);
  camera.position.z = 2000;
  const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer;
  function coordinates(encoded) {
    const raw = new Int16Array(bytes(encoded));
    const points = new Float32Array(raw.length);
    for (let i=0;i<points.length;i+=3) {
      points[i]=raw[i]/32000;
      points[i+1]=raw[i+2]/32000;
      points[i+2]=-raw[i+1]/32000;
    }
    return new THREE.BufferAttribute(points,3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(bytes(hyperModel.index)),1));
  geometry.setAttribute('position',coordinates(hyperModel.rest));
  geometry.setAttribute('reached',coordinates(hyperModel.reach));
  geometry.setAttribute('pigment',new THREE.BufferAttribute(new Uint8Array(bytes(hyperModel.color)),3,true));
  const sockets = new Uint8Array(geometry.attributes.position.count);
  for (const vertex of hyperModel.eyeSockets ?? []) sockets[vertex] = 1;
  geometry.setAttribute('socket', new THREE.BufferAttribute(sockets, 1));
  // Each triangle needs its own edge coordinates for hidden-line rendering.
  const triangles = geometry.toNonIndexed();
  const corners = new Uint8Array(triangles.attributes.position.count * 3);
  for (let i=0; i<corners.length; i+=9) {
    corners[i]=corners[i+4]=corners[i+8]=1;
  }
  triangles.setAttribute('corner', new THREE.BufferAttribute(corners,3));
  // The bake stores the figure in one cyan and elevation in a separate palette.
  // Mask whole faces so the packets stay on the terrain at shared seams.
  const pigments = triangles.attributes.pigment.array;
  const terrain = new Uint8Array(triangles.attributes.position.count);
  for (let vertex = 0; vertex < terrain.length; vertex += 3) {
    let terrainCorners = 0;
    for (let corner = vertex; corner < vertex + 3; corner++) {
      const offset = corner * 3;
      const [red, green, blue] = [pigments[offset], pigments[offset + 1], pigments[offset + 2]];
      const figure = red === 49 && green === 184 && blue === 237;
      if (!figure && (red || green || blue)) terrainCorners++;
    }
    terrain.fill(Number(terrainCorners === 3), vertex, vertex + 3);
  }
  triangles.setAttribute('terrain', new THREE.BufferAttribute(terrain, 1));
  const reach = {value:0};
  const eyeContact = {value:0};
  const signalTime = {value:-1};
  const spinePulse = {value:-1};
  const singularityColor = "#ff62dd";
  const material = new THREE.ShaderMaterial({
    extensions:{derivatives:true},uniforms:{reach,eyeContact,signalTime,spinePulse,singularityTint:{value:new THREE.Color(singularityColor)}},side:THREE.DoubleSide,
    vertexShader:`attribute vec3 reached, pigment, corner;
      attribute float socket, terrain;
      uniform float reach;
      varying float socketMask, terrainMask;
      varying vec3 terrainPoint;
      varying vec3 tint, edge;
      void main(){
        tint=pigment; edge=corner;
        socketMask=socket;
        terrainMask=terrain;
        terrainPoint=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,reached,reach),1.);
      }`,
    fragmentShader:`varying vec3 tint, edge;
      varying float socketMask, terrainMask;
      varying vec3 terrainPoint;
      uniform float eyeContact, signalTime, spinePulse;
      float terrainSignal(vec3 point) {
        // Stagger the packets across diagonal lanes. Elevation bends the
        // phase over ridges and offsets the lower terrain from the table.
        float across = (point.z - .38 * point.x) / .075;
        float lane = floor(across);
        float stagger = fract(sin(lane * 43.71) * 479.23);
        float along = point.x + .48 * point.z + .34 * point.y;
        float phase = fract(along / .29 - signalTime * .47 + stagger);
        float head = smoothstep(.00,.045,phase) * (1. - smoothstep(.075,.20,phase));
        float laneFade = smoothstep(0.,.14,fract(across)) * (1. - smoothstep(.86,1.,fract(across)));
        return head * laneFade * mix(.62,1.,stagger);
      }
      float spinalPath(vec3 point) {
        // Follow the vertebrae behind the ribs, narrowing toward the neck.
        float center = .022 - .013*smoothstep(.04,.16,point.y);
        float axis = 1.-smoothstep(.010,.031,abs(point.x-center));
        float back = 1.-smoothstep(-.33,-.285,point.z);
        float extent = smoothstep(-.235,-.185,point.y) * (1.-smoothstep(.125,.172,point.y));
        return axis * back * extent;
      }

      float spineSpark(vec3 point, float charge) {
        float down = .155 - point.y;
        float clock = max(0.,signalTime);
        float seed = floor(down*104.);
        float travel = fract(down*6.4-clock*.54 + .47);
        float glint = smoothstep(.015,.085,travel) * (1.-smoothstep(.085,.25,travel));
        float response = down - spinePulse*.63;
        float front = 1.-smoothstep(.012,.09,abs(response));
        float grain = fract(sin(seed*71.29 + floor(clock*18.)*9.31)*472.17);
        float crackle = (.36 + .64*grain) * front;
        return glint*.52 + charge*(.22*glint + .78*crackle);
      }
      uniform vec3 singularityTint;
      void main(){
        vec3 width=max(fwidth(edge),vec3(.00001));
        vec3 pixels=edge/width;
        float nearest=min(pixels.x,min(pixels.y,pixels.z));
        float ink=1.-smoothstep(.05,.9,nearest);
        float density=max(width.x,max(width.y,width.z));
        ink*=1./(1.+density*1.5);
        vec3 surface = mix(vec3(.009,.026,.044),tint,ink);
        if (terrainMask > .5 && signalTime >= 0.) {
          float packet = terrainSignal(terrainPoint);
          vec3 signal = mix(tint,vec3(.82,.98,1.),.54);
          surface += signal * packet * pow(ink,.7) * .88;
        }
        float socketLight = smoothstep(.28,.9,socketMask);
        vec3 eyeTint = mix(vec3(.21,.72,1.),singularityTint,eyeContact);
        float emission = mix(.64,1.24,eyeContact);
        if (terrainMask < .5 && signalTime >= 0.) {
          float charge = smoothstep(0.,.08,spinePulse) * (1.-smoothstep(.47,.92,spinePulse));
          float filament = 1.-smoothstep(.12,1.05,nearest);
          float sparkle = clamp(spinalPath(terrainPoint)*spineSpark(terrainPoint,charge)*filament,0.,1.);
          vec3 spineTint = mix(vec3(.21,.72,1.),singularityTint,charge);
          vec3 spineLight = min(spineTint * emission, vec3(1.)) * .90;
          surface = mix(surface,max(surface,spineLight),sparkle);
        }
        surface = mix(surface,eyeTint * emission,socketLight);
        surface += eyeTint * socketMask * (.06 + .19 * eyeContact);
        gl_FragColor=vec4(surface,1.);
      }`
  });
  const model=new THREE.Mesh(triangles,material);
  scene.add(model);
  const trace = new THREE.LineBasicMaterial({
    color:0x96c9bd, transparent:true, opacity:.74, depthWrite:false
  });
  const faintTrace = new THREE.LineBasicMaterial({
    color:0x82b5c1, transparent:true, opacity:.48, depthWrite:false
  });
  function sketch(parent, strokes, material = trace) {
    const points = [];
    for (const stroke of strokes) {
      for (let i = 1; i < stroke.length; i++) {
        points.push(new THREE.Vector3(...stroke[i-1]),new THREE.Vector3(...stroke[i]));
      }
    }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),material);
    parent.add(lines);
    return lines;
  }
  function makeGroundTrace(root) {
    const ink = faintTrace.clone();
    ink.color.setHex(0xb5d6ae);
    const marks = sketch(root, [
      [[-.006,.001,-.004],[-.002,.004,-.001],[.001,.003,.004]],
      [[.002,.002,-.005],[.006,.003,-.002],[.007,.001,.001]],
      [[-.003,.001,.005],[.002,.002,.008]]
    ],ink);
    return (time,moving) => {
      const drift = moving ? Math.sin(time*1.8) : 0;
      marks.rotation.y = drift*.16;
      marks.scale.x = 1 + drift*.12;
      ink.opacity = .57 + drift*.12;
    };
  }
  function makeRover(root) {
    for (const x of [-.005,.005]) {
      sketch(root, [[[x,.002,-.009],[x,.005,-.006],[x,.006,.005],[x,.002,.009],[x,.002,-.009]]]);
    }
    sketch(root, [
      [[-.005,.006,.005],[.005,.006,.005]],
      [[-.005,.005,-.006],[.005,.002,.009]]
    ],faintTrace);
    return () => {};
  }
  function makeDrone(root) {
    sketch(root, [
      [[-.009,0,-.002],[0,.002,.005],[.009,0,-.002]],
      [[-.009,0,-.002],[0,-.002,-.005],[.009,0,-.002]]
    ]);
    const vanes = sketch(root, [
      [[-.012,0,0],[-.007,0,0]],
      [[.007,0,0],[.012,0,0]]
    ],faintTrace);
    vanes.position.y = .001;
    return time => { vanes.rotation.y = .23*Math.sin(time*10); };
  }
  const speeds = {walker:.021, rover:.039, drone:.047};
  const builders = {walker:makeGroundTrace, rover:makeRover, drone:makeDrone};
  const inhabitants = (hyperModel.terrainLife ?? []).map(({kind, phase, path}) => {
    const root = new THREE.Group();
    const animate = builders[kind](root);
    const route = path.map(point => new THREE.Vector3(...point));
    model.add(root);
    return {root,animate,route,phase,kind};
  });
  function moveInhabitants(time) {
    const moving = time >= 0;
    for (const {root,animate,route,phase,kind} of inhabitants) {
      const clock = Math.max(0,time);
      const pace = speeds[kind] * (.82 + phase*.40);
      const position = ((phase + clock * pace) % 1) * route.length;
      const index = Math.floor(position);
      const here = route[index], next = route[(index + 1) % route.length];
      root.position.copy(here).lerp(next,position-index);
      root.position.y += kind === "drone" ? .026 + phase*.017 + .004*Math.sin(clock*2 + phase*6) : .0018;
      root.rotation.y = Math.atan2(next.x-here.x,next.z-here.z);
      animate(clock + phase*10,moving);
    }
  }
  const satelliteGroup = new THREE.Group();
  satelliteGroup.name = "Terrain satellites";
  model.add(satelliteGroup);
  const satellites = [
    {center:[-.23,.065,.24], radius:[.14,.058], tilt:.020, period:29, phase:.85},
    {center:[.24,.027,.23], radius:[.13,.074], tilt:.016, period:-34, phase:2.66},
    {center:[.25,-.225,.35], radius:[.12,.059], tilt:.014, period:25, phase:4.35}
  ].map(orbit => ({
    ...orbit,
    trace: sketch(satelliteGroup, [
      [[-.007,0,0],[0,.0035,0],[.007,0,0],[0,-.0035,0],[-.007,0,0]],
      [[-.013,0,-.002],[-.008,0,-.002]],
      [[.008,0,.002],[.013,0,.002]]
    ],faintTrace)
  }));
  function orbitSatellites(time) {
    const seconds = Math.max(0,time);
    for (const {center,radius,tilt,period,phase,trace} of satellites) {
      const angle = seconds * 2*Math.PI / period + phase;
      trace.position.set(center[0] + Math.cos(angle)*radius[0],
        center[1] + Math.sin(angle + .45)*tilt,
        center[2] + Math.sin(angle)*radius[1]);
      trace.rotation.set(.18, -.34*Math.sin(angle), .28*Math.cos(angle));
    }
  }
  const roverRoutes = inhabitants.filter(({kind}) => kind === "rover");
  const launchSites = [roverRoutes[0]?.route[21],roverRoutes[2]?.route[67],roverRoutes[4]?.route[20]]
    .filter(Boolean);
  const launch = new THREE.Group();
  launch.name = "Terrain launch";
  launch.visible = false;
  launch.scale.setScalar(.61);
  model.add(launch);
  const hull = trace.clone();
  hull.color.setHex(0xb7d3d1);
  sketch(launch, [
    [[-.003,.002,0],[0,.014,0],[.003,.004,0]],
    [[0,.009,0],[0,.002,0]]
  ],hull);
  const exhaust = faintTrace.clone();
  exhaust.color.setHex(0xc6b68e);
  const wake = sketch(launch, [
    [[0,-.002,0],[.001,-.010,0],[0,-.022,0]],
    [[-.002,-.005,0],[-.001,-.012,0]]
  ],exhaust);
  function flyLaunch(time, width, height) {
    const cycleLength = 41;
    const cycle = Math.floor(time / cycleLength);
    const sample = offset => {
      const value = Math.sin((cycle + 1)*41.63 + offset*15.37)*18293.17;
      return value - Math.floor(value);
    };
    const ignition = 8 + sample(1)*8;
    const duration = 4.3 + sample(2)*1.5;
    const progress = (time % cycleLength - ignition) / duration;
    launch.visible = time >= 0 && launchSites.length > 0 && progress >= 0 && progress < 1;
    if (!launch.visible) return;

    const site = launchSites[Math.floor(sample(3)*launchSites.length)];
    const lift = progress*progress;
    const rise = height/model.scale.x*1.65;
    const sweep = width/model.scale.x*(sample(4)-.5)*.46;
    const bend = .28 * (sample(5)-.5);
    launch.position.set(site.x + sweep*lift*progress,site.y + .004 + rise*lift,site.z + bend*lift);
    launch.rotation.z = -Math.atan2(1.5*sweep*progress,rise);
    wake.scale.y = .40 + .9*progress;
    exhaust.opacity = .31 + .15*Math.sin(time*20)**2;
  }
  const [a,b,c]=hyperModel.target;
  const target=new THREE.Vector3(a,c,-b);
  const eyeCenters = (hyperModel.eyeCenters ?? []).map(([x,y,z]) => new THREE.Vector3(x,z,-y));
  const eyePosition = new THREE.Vector3();
  const idleTint = new THREE.Color("#7bddff");
  const contactTint = new THREE.Color(singularityColor);
  const glowTint = new THREE.Color();
  function drawEyeGlow(ctx, width, height) {
    const intensity = eyeContact.value;
    const radius = Math.max(1.5, model.scale.x * (.013 + .010 * intensity));
    const color = "#" + glowTint.copy(idleTint).lerp(contactTint, intensity).getHexString();
    const alpha = value => Math.round(value * 255).toString(16).padStart(2, "0");
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const center of eyeCenters) {
      eyePosition.copy(center).applyMatrix4(model.matrixWorld);
      ctx.save();
      ctx.translate(width/2 + eyePosition.x, height/2 - eyePosition.y);
      ctx.scale(1,.66);
      const glow = ctx.createRadialGradient(0,0,0,0,0,radius);
      glow.addColorStop(0,color + alpha(.88 + .12 * intensity));
      glow.addColorStop(.33,color + alpha(.55 + .28 * intensity));
      glow.addColorStop(.64,color + alpha(.16 + .24 * intensity));
      glow.addColorStop(1,color + "00");
      ctx.fillStyle = glow;
      ctx.fillRect(-radius,-radius,2*radius,2*radius);
      ctx.restore();
    }
    ctx.restore();
  }
  return {
    fixedContact:true,
    sceneScale(width, scale) { return Math.min(scale,width*.92/17.4); },
    singularityColor,
    draw(ctx,w,h,x,y,scale,yaw,amount,_transmit,_shoulder,_elbow,_head,pitch = 0, eyeCharge = 0, terrainSignalTime = -1, pulseTime = -1) {
      if(renderer.domElement.width!==w || renderer.domElement.height!==h) {
        renderer.setSize(w,h,false);
        Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
        camera.updateProjectionMatrix();
      }
      model.scale.setScalar(this.sceneScale(w,scale)*17.4);
      model.rotation.set(.24 + pitch,yaw,0,'YXZ');
      model.position.set(x-w/2,h/2-y+scale,0);
      reach.value=amount;
      eyeContact.value = eyeCharge;
      signalTime.value = terrainSignalTime;
      spinePulse.value = pulseTime;
      moveInhabitants(terrainSignalTime);
      orbitSatellites(terrainSignalTime);
      flyLaunch(terrainSignalTime,w,h);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
      drawEyeGlow(ctx,w,h);
      const contact=target.clone().applyMatrix4(model.matrixWorld);
      return [w/2+contact.x,h/2-contact.y];
    }
  };
})();
