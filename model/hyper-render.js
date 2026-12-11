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
  // Mask whole faces so the spine glow stays on the figure at shared seams.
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
  const animationClock = {value:-1};
  const spinePulse = {value:-1};
  const singularityColor = "#ff62dd";
  const material = new THREE.ShaderMaterial({
    extensions:{derivatives:true},uniforms:{reach,eyeContact,animationClock,spinePulse,singularityTint:{value:new THREE.Color(singularityColor)}},side:THREE.DoubleSide,
    vertexShader:`attribute vec3 reached, pigment, corner;
      attribute float socket, terrain;
      uniform float reach;
      varying float socketMask, terrainMask;
      varying vec3 modelPoint;
      varying vec3 tint, edge;
      void main(){
        tint=pigment; edge=corner;
        socketMask=socket;
        terrainMask=terrain;
        modelPoint=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,reached,reach),1.);
      }`,
    fragmentShader:`varying vec3 tint, edge;
      varying float socketMask, terrainMask;
      varying vec3 modelPoint;
      uniform float eyeContact, animationClock, spinePulse;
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
        float clock = max(0.,animationClock);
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
        float socketLight = smoothstep(.28,.9,socketMask);
        vec3 eyeTint = mix(vec3(.21,.72,1.),singularityTint,eyeContact);
        float emission = mix(.64,1.24,eyeContact);
        if (terrainMask < .5 && animationClock >= 0.) {
          float charge = smoothstep(0.,.08,spinePulse) * (1.-smoothstep(.47,.92,spinePulse));
          float filament = 1.-smoothstep(.12,1.05,nearest);
          float sparkle = clamp(spinalPath(modelPoint)*spineSpark(modelPoint,charge)*filament,0.,1.);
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
  // A soft sprite gives the miniature clouds some volume without obscuring the landscape.
  const cloudCanvas = document.createElement("canvas");
  cloudCanvas.width = 128;
  cloudCanvas.height = 64;
  const cloudInk = cloudCanvas.getContext("2d");
  cloudInk.scale(1,.62);
  for (const [x,y,r] of [[25,61,20],[45,48,24],[69,38,28],[93,52,24],[106,64,16],[64,65,33]]) {
    const puff = cloudInk.createRadialGradient(x-3,y-8,1,x,y,r);
    puff.addColorStop(0,"#a5b8cba0");
    puff.addColorStop(.44,"#5a73917c");
    puff.addColorStop(1,"#34466200");
    cloudInk.fillStyle = puff;
    cloudInk.fillRect(x-r,y-r,r*2,r*2);
  }
  const cloudMap = new THREE.CanvasTexture(cloudCanvas);

  function weatherLines(group, count, color) {
    const points = new THREE.BufferAttribute(new Float32Array(count*6),3);
    points.setUsage(THREE.DynamicDrawUsage);
    const geometry = new THREE.BufferGeometry().setAttribute("position",points);
    const material = new THREE.LineBasicMaterial({color,transparent:true,depthWrite:false});
    const lines = new THREE.LineSegments(geometry,material);
    lines.frustumCulled = false;
    lines.visible = false;
    group.add(lines);
    return lines;
  }

  // Project each landscape onto a small height field once. Keep the upper
  // surface at each sample so rain cannot land on the underside of a slab.
  const fields = [new Map(),new Map()];
  const step = .009;
  const vertices = triangles.attributes.position;
  const A = new THREE.Vector3(), B = A.clone(), C = A.clone();
  for (let i=0;i<terrain.length;i+=3) {
    if (!terrain[i]) continue;
    A.fromBufferAttribute(vertices,i);
    B.fromBufferAttribute(vertices,i+1);
    C.fromBufferAttribute(vertices,i+2);
    const field = fields[Number((A.y+B.y+C.y)/3 < -.22)];
    const dx=B.x-A.x, dz=B.z-A.z, ex=C.x-A.x, ez=C.z-A.z;
    const det=dx*ez-dz*ex;
    if (Math.abs(det)<1e-10) continue;
    for (let u=Math.ceil(Math.min(A.x,B.x,C.x)/step);u*step<=Math.max(A.x,B.x,C.x);u++) {
      for (let v=Math.ceil(Math.min(A.z,B.z,C.z)/step);v*step<=Math.max(A.z,B.z,C.z);v++) {
        const x=u*step, z=v*step;
        const f=((x-A.x)*ez-(z-A.z)*ex)/det, g=(dx*(z-A.z)-dz*(x-A.x))/det;
        if (f<0 || g<0 || f+g>1) continue;
        const y=A.y+f*(B.y-A.y)+g*(C.y-A.y);
        const key=u*512+v;
        if (!field.has(key) || field.get(key).y<y) field.set(key,{x,y,z,key});
      }
    }
  }

  // The plain between the eastern foothills and the sinkhole, in height-field cells.
  function buildCity(field) {
    const walls = [], edges = [], colors = [];
    const teal = 0x459fab, ice = 0x87eaff, pink = 0xff69bd, gold = 0xffbf63;
    function line(a,b,tint) {
      edges.push(...a,...b);
      const color = new THREE.Color(tint);
      colors.push(color.r,color.g,color.b,color.r,color.g,color.b);
    }
    function block(x,y,z,width,depth,height,tint) {
      const corners = [[-1,-1],[1,-1],[1,1],[-1,1]];
      const base = corners.map(([u,v])=>[x+u*width/2,y,z+v*depth/2]);
      const roof = base.map(([a,b,c])=>[a,b+height,c]);
      walls.push(...roof[0],...roof[1],...roof[2],...roof[0],...roof[2],...roof[3]);
      for (let i=0;i<4;i++) {
        const j=(i+1)%4;
        walls.push(...base[i],...base[j],...roof[j],...roof[j],...roof[i],...base[i]);
        line(base[i],roof[i],teal);
        line(roof[i],roof[j],tint);
      }
      for (let floor=.005;floor<height-.003;floor+=.006) {
        const left=x-width*.31, front=z+depth/2+.0003;
        line([left,y+floor,front],[left+width*.48,y+floor,front],floor<.012 ? gold : tint);
      }
    }
    // Low perimeter blocks frame the stepped central towers.
    for (const [u,v,h,tint] of [
      [3,18,13,teal],[6,18,24,ice],[9,18,17,pink],[13,18,12,gold],
      [1,21,9,gold],[4,21,19,pink],[7,21,39,ice],[10,21,28,teal],[14,21,16,ice],[17,21,8,pink],
      [3,25,11,teal],[6,25,15,gold],[10,25,23,pink],[13,25,10,teal],[16,25,7,gold],
      [6,28,7,ice],[9,28,9,teal],[12,28,6,gold]
    ]) {
      const {x,y,z}=field.get(u*512+v);
      const height=h/1000;
      block(x,y-.002,z,.014,.012,height+.002,tint);
      if (h>=28) {
        block(x,y+height,z,.008,.008,.007,tint);
        line([x,y+height+.007,z],[x,y+height+.016,z],ice);
        line([x,y+height+.016,z],[x,y+height+.018,z],pink);
      }
    }
    for (const route of [[[0,23],[14,23],[17,26],[19,26]],[[8,30],[8,24],[9,23]]]) {
      const road = route.map(([u,v])=> {
        const {x,y,z}=field.get(u*512+v);
        return [x,y+.0008,z];
      });
      for (let i=1;i<road.length;i++) line(road[i-1],road[i],gold);
    }
    const shells = new THREE.BufferGeometry();
    shells.setAttribute('position',new THREE.Float32BufferAttribute(walls,3));
    model.add(new THREE.Mesh(shells,new THREE.MeshBasicMaterial({
      color:0x040e21,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1
    })));
    const lights = new THREE.BufferGeometry();
    lights.setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
    lights.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    model.add(new THREE.LineSegments(lights,new THREE.LineBasicMaterial({vertexColors:true})));
  }
  buildCity(fields[0]);

  // A shared miniature year, with independent fronts on the two landscapes.
  const seasons = [
    // precipitation probability, thunder probability, snow line, ridge preference
    [.84,.18,.69,.57], // spring
    [.51,.76,1.1,.23], // summer
    [.86,.12,.78,.66], // autumn
    [.78,0,-.1,.78]    // winter
  ];
  const yearStart = Math.random()*160;
  const weather = fields.map((field,index) => {
    const sites = [...field.values()].sort((a,b)=>a.y-b.y);
    const plain = sites[Math.floor(sites.length*.35)].y;
    const relief = Math.max(.03,sites[Math.floor(sites.length*.99)].y-plain);
    const plains=[], slopes=[[],[]];
    for (const site of sites) {
      site.height = Math.max(0,Math.min(1,(site.y-plain)/relief));
      const west=field.get(site.key-1536), east=field.get(site.key+1536);
      if (!west || !east || !field.has(site.key-3) || !field.has(site.key+3)) continue;
      const rise = east.y-west.y;
      if (site.height<.2 && Math.abs(rise)<.009) plains.push(site);
      if (site.height>.24 && Math.abs(rise)>.008) slopes[Number(rise>0)].push(site);
    }
    const group = new THREE.Group();
    group.name = index ? "Lower terrain weather" : "Table weather";
    model.add(group);
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
      map:cloudMap, transparent:true, depthWrite:false
    }));
    group.add(cloud);
    const rain = weatherLines(group,36,0x9ac2df);
    const bolt = weatherLines(group,7,0xd8e8ff);
    return {sites,plains,slopes,cloud,rain,bolt,index,end:-1};
  });

  function newFront(cell,clock) {
    const {sites,plains,slopes,cloud,rain,index} = cell;
    const season = Math.floor((clock+yearStart)/40)%4;
    const [wet,thunder,snowLine,ridge] = seasons[season];
    const wind = Math.random()<.5 ? -1 : 1;
    const uphill = Math.random()<ridge;
    const pool = uphill ? slopes[Number(wind>0)] : plains;
    const pick = list => list[Math.floor(Math.random()*list.length)];
    const center = pick(pool.length ? pool : sites);
    const size = (index ? .091 : .132)*(.85+Math.random()*.39);
    const nearby = sites.filter(p=>((p.x-center.x)/size)**2+((p.z-center.z)*1.6/size)**2<.115);
    const ground = Array.from({length:36},()=>pick(nearby));
    const snow = center.height>=snowLine;
    const shower = Math.random()<wet+(uphill ? .1 : -.05);
    const duration = 10+Math.random()*13;
    const start = clock===0 ? -duration*.3 : clock;
    const ceiling = nearby[nearby.length-1].y+size*(uphill ? .43 : .63);
    cloud.scale.set(size,size*(season===2 ? .36 : .51),1);
    cloud.material.color.setHex([0xe1faff,0xfff1de,0xc0cce0,0xe1eaff][season]);
    rain.material.color.setHex(snow ? 0xe0f6ff : 0x9ac2df);
    Object.assign(cell,{center,ground,ceiling,snow,shower,start,duration,season,
      end:start+duration+Math.random()*(season===1 ? 9 : 4),
      travel:wind*size*(uphill ? .15 : .36),
      strike:shower && !snow && Math.random()<thunder ? duration*(.36+Math.random()*.32) : Infinity,
      target:pick(nearby)});
  }

  function updateWeather(time) {
    const clock = Math.max(0,time);
    for (const cell of weather) {
      if (clock>=cell.end || clock<cell.start) newFront(cell,clock);
      const {center,cloud,ground,rain,bolt,ceiling,snow,target} = cell;
      const age = clock-cell.start, phase = age/cell.duration;
      const opacity = Math.max(0,Math.min(1,phase*5,(1-phase)*5));
      const storm = time<0 || !cell.shower ? 0 : Math.max(0,Math.min(1,(phase-.17)*6,(.85-phase)*5));
      const drift = (phase-.5)*cell.travel;
      cloud.position.set(center.x+drift,ceiling,center.z);
      cloud.material.opacity = opacity*(.55+.33*storm);

      rain.visible = storm > .015;
      if (rain.visible) {
        const points = rain.geometry.attributes.position;
        for (const [i,floor] of ground.entries()) {
          const fall = 1-((clock*(snow ? .28 : 1.17)*(.8+(i%7)*.07)+i*.618)%1);
          const y = floor.y + (ceiling-floor.y)*fall;
          const gust = snow ? .005*Math.sin(clock*2+i)*fall : 0;
          const x = floor.x + (drift-cell.travel*.11)*fall+gust;
          points.setXYZ(i*2,x,y,floor.z);
          points.setXYZ(i*2+1,x+cell.travel*(snow ? .018 : .05),
            Math.max(floor.y,y-(snow ? .0028 : .014)),floor.z);
        }
        points.needsUpdate = true;
        rain.material.opacity = storm*(snow ? .81 : .52);
      }

      const strike = age-cell.strike;
      const flash = Math.max(0,1-strike/.13)*Number(strike>=0)
        + Math.max(0,1-(strike-.19)/.09)*Number(strike>=.19)*.42;
      bolt.visible = time >= 0 && flash > 0;
      if (bolt.visible) {
        const points = bolt.geometry.attributes.position;
        const tip = (part, bend) => [
          THREE.MathUtils.lerp(cloud.position.x,target.x,part)+bend,
          THREE.MathUtils.lerp(ceiling,target.y,part),
          THREE.MathUtils.lerp(cloud.position.z,target.z,part)
        ];
        const nodes = [tip(0,0),tip(.22,-.008),tip(.41,.006),tip(.60,-.006),tip(.79,.004),tip(1,0)];
        const segments = nodes.slice(1).map((end,i) => [nodes[i],end]);
        const fork = tip(.67,.020);
        segments.push([nodes[2],fork],[fork,tip(.84,.015)]);
        segments.forEach(([a,b],i) => {
          points.setXYZ(i*2,...a);
          points.setXYZ(i*2+1,...b);
        });
        points.needsUpdate = true;
        bolt.material.opacity = .87*flash;
      }
    }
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
    draw(ctx,w,h,x,y,scale,yaw,amount,_transmit,_shoulder,_elbow,_head,pitch = 0, eyeCharge = 0, animationTime = -1, pulseTime = -1) {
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
      animationClock.value = animationTime;
      spinePulse.value = pulseTime;
      moveInhabitants(animationTime);
      orbitSatellites(animationTime);
      flyLaunch(animationTime,w,h);
      updateWeather(animationTime);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
      drawEyeGlow(ctx,w,h);
      const contact=target.clone().applyMatrix4(model.matrixWorld);
      return [w/2+contact.x,h/2-contact.y];
    }
  };
})();
