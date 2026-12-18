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
  // Keep whole terrain faces when isolating the two table surfaces.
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
  const contactAge = {value:-1};
  // A radial wave train below the floating figure. Each row of segments
  // samples the same surface, including the impulse at fingertip contact.
  const waterLines=[]
  for(let row=0;row<108;row++){
    const radius=.014+row*.00405
    for(let k=0;k<192;k++){
      for(const a of [k,k+1]){
        const theta=2*Math.PI*a/192
        waterLines.push(radius*Math.cos(theta),radius,radius*Math.sin(theta))
      }
    }
  }
  const surface=new THREE.BufferGeometry()
  surface.setAttribute('position',new THREE.Float32BufferAttribute(waterLines,3))
  const pool=new THREE.LineSegments(surface,new THREE.ShaderMaterial({
    uniforms:{clock:animationClock,age:contactAge},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float clock,age;
      varying vec4 emission;
      void main(){
        float t=max(clock,0.);
        float r=position.y;
        float a=atan(position.z,position.x);
        float ripple=r+.0026*sin(5.*a+.7*t+22.*r)+.0015*sin(11.*a-.54*t);
        float phase=125.*ripple-4.2*t;
        float wave=.77*sin(phase)+.23*sin(1.84*phase+1.25*t);
        float front=ripple-.185*age;
        float response=smoothstep(0.,.16,age)*exp(-550.*front*front);
        float swell=cos(117.*front)*response;
        float edge=smoothstep(.013,.078,r)*(1.-smoothstep(.205,.447,r));
        float height=-.436+edge*(.009*wave+.015*swell);
        vec3 p=vec3(position.x,height,position.z);
        float crest=pow(max(0.,wave),2.);
        float band=.5+.5*cos(15.*ripple-.6*t+1.7);
        vec3 color=mix(vec3(.13,.46,.89),vec3(.86,.11,.56),band);
        color=mix(color,vec3(.18,.88,.93),.63*smoothstep(.18,.38,r));
        color=mix(color,vec3(1.,.7,.94),response*.8);
        emission=vec4(color,edge*(.084+.37*crest+.60*max(swell,0.)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec4 emission;void main(){gl_FragColor=emission;}`
  }))
  pool.frustumCulled=false


  const singularityColor = "#ff62dd";
  const daylight = {value:1}, twilight = {value:0};
  // Two 128-square layers, with the grid origin at texel (64, 32).
  // R snow, G wet soil, B pooled water, A impact from the upper table.
  const evidence = new THREE.DataTexture(new Uint8Array(128*256*4),128,256,THREE.RGBAFormat);
  evidence.magFilter = evidence.minFilter = THREE.LinearFilter;
  evidence.needsUpdate = true;
  const waterPixels = new Uint8Array(128*256*4);
  const waterMap = new THREE.DataTexture(waterPixels,128,256,THREE.RGBAFormat);
  waterMap.magFilter = waterMap.minFilter = THREE.LinearFilter;
  waterMap.needsUpdate = true;
  // Work in model coordinates so the opening, emitter and haze turn together.
  const eyeCenters = (hyperModel.eyeCenters ?? []).map(([x,y,z]) => new THREE.Vector3(x,z,-y));
  const radiant = {value:false};
  const opticalUniforms = {
    radiant, eyeOrigins:{value:eyeCenters}, eyeContact, contactAge,
    singularityTint:{value:new THREE.Color(singularityColor)}
  };
  const opticalSpace = `
    uniform vec3 singularityTint;
    uniform vec3 eyeOrigins[2];
    uniform bool radiant;
    vec2 aperture(vec3 delta) {
      return delta.xy-vec2(.155,.175)*delta.z;
    }
    float apertureRadius(vec2 uv,float side) {
      uv.y-=side*.16*uv.x;
      return length(uv*vec2(.76,1.18));
    }
    vec3 radiance() {
      return mix(vec3(.15,.68,1.),singularityTint,eyeContact);
    }
    float burst() {
      return contactAge<0. ? 0. : exp(-contactAge*6.);
    }
  `;
  // Keep the eye layers, emitters and skull on the same neck pivot.
  const neck=new THREE.Vector3(.016,.242,-.214);
  const headRotation=new THREE.Matrix3();
  const headPose=new THREE.Quaternion();
  const source=new THREE.Vector3(), receiver=new THREE.Vector3();
  const adaptive = window.adaptiveLayers && new URLSearchParams(location.search).get('terrain') !== 'original';
  const scanTime={value:-10};
  const material = new THREE.ShaderMaterial({
    defines:adaptive ? {ADAPTIVE:1} : {},
    extensions:{derivatives:true},uniforms:{...opticalUniforms,scanTime,neck:{value:neck},headRotation:{value:headRotation},evidence:{value:evidence},waterMap:{value:waterMap},daylight,twilight,reach,animationClock},side:THREE.DoubleSide,
    vertexShader:`attribute vec3 reached, pigment, corner;
      attribute float socket, terrain;
      #ifdef ADAPTIVE
        attribute vec3 refinement;
        uniform float scanTime, animationClock;
        varying float detail;
      #endif
      uniform float reach;
      uniform vec3 neck;
      uniform mat3 headRotation;
      varying float socketMask, terrainMask;
      varying vec3 modelPoint;
      varying vec3 tint, edge;
      void main(){
        tint=pigment; edge=corner;
        socketMask=socket;
        terrainMask=terrain;
        modelPoint=position;
        #ifdef ADAPTIVE
          float age=animationClock<0. ? 2. : animationClock-scanTime;
          detail=mix(refinement.y,refinement.z,smoothstep(0.,1.4,age));
          modelPoint.y+=refinement.x*min(detail,1.);
          vec3 pose=modelPoint;
        #else
          vec3 pose=mix(position,reached,reach);
        #endif
        float skull=smoothstep(.165,.223,position.y)*(1.-smoothstep(.085,.124,abs(position.x-neck.x)))
                    *smoothstep(-.33,-.247,position.z);
        pose=mix(pose,neck+headRotation*(pose-neck),skull);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pose,1.);
      }`,
    fragmentShader:`varying vec3 tint, edge;
      varying float socketMask, terrainMask;
      varying vec3 modelPoint;
      uniform sampler2D waterMap, evidence;
      #ifdef ADAPTIVE
        varying float detail;
      #endif
      uniform float eyeContact, animationClock, contactAge, daylight, twilight;
      ${opticalSpace}
      void main(){
        vec3 width=max(fwidth(edge),vec3(.00001));
        vec3 pixels=edge/width;
        float nearest=min(pixels.x,min(pixels.y,pixels.z));
        // Keep the antialiased edge visible at phone pixel densities.
        float ink=1.-smoothstep(.08,mix(1.12,1.02,terrainMask),nearest);
        float density=max(width.x,max(width.y,width.z));
        ink*=1./(1.+density*1.5);
        #ifdef ADAPTIVE
        if (terrainMask<.5) {
          float facet=dot(tint,vec3(.21,.72,.07));
          vec3 stone=mix(vec3(.17,.12,.36),vec3(.42,.43,.71),facet);
          gl_FragColor=vec4(mix(vec3(.008,.016,.037),stone,ink*.65),1.);
          return;
        }
        #endif
        vec3 surface = mix(vec3(.009,.026,.044),tint,ink);
        if (terrainMask > .5) {
          // The chamber's lilac threads, pearl highlights and rare rose catches.
          // Measure relief separately on each table, in model space.
          float h=modelPoint.y;
          float relief=h<-.22 ? smoothstep(-.383,-.268,h) : smoothstep(-.15,.018,h);
          vec3 lilac=vec3(.46,.31,1.), pearl=vec3(.63,.76,1.), rose=vec3(1.,.34,.34);
          float strand=dot(modelPoint.xz,vec2(83.,-57.))+h*36.;
          float catchLight=pow(.5+.5*cos(strand),8.);
          vec3 terrainTint=mix(lilac,pearl,.19+.68*relief);
          terrainTint=mix(terrainTint,rose,catchLight*smoothstep(.46,.95,relief)*.73);
          terrainTint*=.33+.52*relief+.15*catchLight;
          surface=mix(vec3(.009,.014,.034),terrainTint,ink);
          float ridge = smoothstep(-.112,.01,modelPoint.y) + (1.-step(-.22,modelPoint.y))*smoothstep(-.36,-.28,modelPoint.y);
          vec3 night = surface*vec3(.4,.52,.71) + ink*ridge*vec3(.13,.22,.37);
          surface = mix(night,surface,daylight);
          vec3 dusk = twilight>0. ? vec3(.91,.48,.58) : vec3(.66,.42,.94);
          surface = mix(surface,dusk*ink,abs(twilight)*(.14+.32*ridge));
          vec2 grid = modelPoint.xz/.009 + vec2(64.5,32.5);
          grid.y += modelPoint.y < -.22 ? 128. : 0.;
          vec4 cover = texture2D(waterMap,grid/vec2(128.,256.));
          // Subdivide only where enough evidence has accumulated.
          vec2 belief = texture2D(evidence,grid/vec2(128.,256.)).rg;
          float certainty = max(belief.r,belief.g);
          #ifdef ADAPTIVE
          // Barycentrics stay in the parent triangle through both survey passes.
          vec3 halfEdge=abs(edge-.5)/width;
          vec3 quarterEdge=abs(abs(edge-.5)-.25)/width;
          float mid=1.-smoothstep(.02,.91,min(halfEdge.x,min(halfEdge.y,halfEdge.z)));
          float fine=1.-smoothstep(.01,.76,min(quarterEdge.x,min(quarterEdge.y,quarterEdge.z)));
          float detailInk=mid*min(1.,detail)/(1.+density*6.)
                         +fine*max(0.,detail-1.)*.62*(1.-smoothstep(.045,.17,density));
          vec3 returnTint=mix(vec3(.54,.89,1.),vec3(1.,.83,.48),belief.r);
          surface+=mix(terrainTint,returnTint,.24*certainty)*detailInk*(1.-ink)*(.34+.23*daylight);
          #else
          if (certainty > .05) {
            vec3 sub = abs(fract(edge*4.+.5)-.5)/(4.*width);
            float filaments = 1.-smoothstep(.0,.76,min(sub.x,min(sub.y,sub.z)));
            vec3 hue = belief.r*vec3(1.,.64,.28)+belief.g*vec3(.22,.82,1.);
            surface += hue*filaments*(1.-ink)*.46/(1.+density*10.);
          }
          #endif
          float wetness = cover.g;
          surface *= 1.-.29*wetness;
          surface += vec3(.04,.19,.27)*wetness*(.09+ink);
          float glint = pow(max(0.,cos(dot(modelPoint.xz,vec2(145.,76.))+animationClock*1.8)),8.);
          surface += vec3(.24,.68,.94)*(cover.b*(.12+.24*glint)+.4*cover.a);
          vec3 frost = mix(vec3(.51,.64,.98),vec3(.87,.97,1.),daylight);
          surface = mix(surface,frost*(.13+.87*ink),smoothstep(.01,.96,cover.r)*.94);
        }
        float socketLight = smoothstep(.28,.9,socketMask);
        vec3 eyeTint = mix(vec3(.21,.72,1.),singularityTint,eyeContact);
        float emission = mix(.64,1.24,eyeContact);
        surface = mix(surface,eyeTint * emission,socketLight);
        surface += eyeTint * socketMask * (.06 + .19 * eyeContact);
        if (radiant && modelPoint.y>.235 && modelPoint.y<.32) {
          bool rightEye=modelPoint.x>.016;
          vec3 delta=modelPoint-(rightEye ? eyeOrigins[1] : eyeOrigins[0]);
          if (delta.z>0. && delta.z<.072) {
            float radius=apertureRadius(aperture(delta),rightEye ? 1. : -1.);
            float lip=.0095-.003*smoothstep(.012,.046,delta.z);
            if (radius<lip) discard;
            float spill=1.-smoothstep(lip,lip+.012,radius);
            surface+=radiance()*spill*spill*(.25+ink*.55)*(.72+eyeContact*.58);
          }
        }
        gl_FragColor=vec4(surface,1.);
      }`
  });
  // Retain both calibrated terrain surfaces and their original sample order.
  const surfaces=[];
  for(let i=0;i<terrain.length;i++) if(terrain[i]) surfaces.push(i);
  triangles.setIndex(surfaces);
  // Keep the original height fields for installations, weather and movers.
  const landscape=adaptive ? adaptiveSurface(window.adaptiveLayers,bytes) : null;
  const model=new THREE.Mesh(landscape?.geometry ?? triangles,material);
  const actor=makeMagician(window.magicianData,THREE,bytes,{headPose,reach,neck,eyeContact});
  model.add(actor.mesh,pool);
  neck.copy(actor.neck);
  actor.eyes.forEach((point,i)=>eyeCenters[i].copy(point));
  hyperModel.target=[actor.tip.x,-actor.tip.z,actor.tip.y];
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
    const beacon = sketch(root,[[[0,.002,0],[0,.004,0]]],dialInk(0xff9075,0));
    return time => {
      vanes.rotation.y = .23*Math.sin(time*10);
      beacon.material.opacity = (1-daylight.value)*(.58+.42*Math.cos(time*3)**8);
    };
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
    const clock = Math.max(0,time);
    // Integrate the daily speed variation so vehicles ease through dusk.
    const travel = clock - .23*day/turn*Math.cos(turn*(clock/day+.084));
    updateCity(travel);
    runMaglev(time);
    for (const {root,animate,route,phase,kind} of inhabitants) {
      const pace = speeds[kind] * (.82 + phase*.40);
      const position = ((phase + travel * pace) % 1) * route.length;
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
  const satelliteHull = dialInk(0xc6e7e9,.84);
  const panelEdges = dialInk(0x82c9e5,.67);
  function makeSatellite() {
    const body = sketch(satelliteGroup,[
      [[-.004,0,0],[0,.0036,0],[.004,0,0],[0,-.0036,0],[-.004,0,0]],
      [[-.006,0,0],[.006,0,0]]
    ],satelliteHull);
    for (const side of [-1,1]) {
      const inner = side*.006, outer = side*.014;
      sketch(body,[[[inner,-.002,0],[outer,-.002,0],[outer,.002,0],[inner,.002,0],[inner,-.002,0]]],panelEdges);
    }
    return body;
  }
  const satellites = [
    {center:[-.23,.093,.24], radius:[.14,.058], tilt:.020, period:29, phase:.85},
    {center:[.24,.055,.23], radius:[.13,.074], tilt:.016, period:-34, phase:2.66},
    {center:[.25,-.202,.35], radius:[.12,.059], tilt:.014, period:25, phase:4.35}
  ].map((orbit,index) => ({
    ...orbit,
    signal: makeSignal(index),
    trace: makeSatellite()
  }));
  function satellitePosition({center,radius,tilt,period,phase},seconds,out) {
    const angle = seconds * 2*Math.PI / period + phase;
    out.set(center[0] + Math.cos(angle)*radius[0],
      center[1] + Math.sin(angle + .45)*tilt,
      center[2] + Math.sin(angle)*radius[1]);
    return angle;
  }
  function makeSignal(index) {
    const beam = new THREE.Group();
    satelliteGroup.add(beam);
    // Aim down the local negative Y axis to keep the arcs broadside on steep passes.
    const fronts = [0,1,2].map(i=>{
      const arc = Array.from({length:13},(_,j)=>{
        const x = j/6-1;
        return [x,-.26*x*x,0];
      });
      return sketch(beam,[arc],dialInk(0x9eeaff,.8-i*.18));
    });
    const guide = sketch(beam,[[[0,0,0],[0,-1,0]]],dialInk(0x83cede,.15));
    const footprint = Array.from({length:17},(_,i)=>polar(i*Math.PI/8));
    const mark = sketch(satelliteGroup,[footprint],dialInk(0xffdf9b,0));
    mark.rotation.x = Math.PI/2;
    const axis = new THREE.Vector3(0,-1,0);
    const target = new THREE.Vector3(), direction = new THREE.Vector3();
    let lastPass = -1, received = -1;
    return (satellite,time)=>{
      const elapsed = time-[4.7,1,8.5][index];
      const pass = Math.floor(elapsed/12.8);
      const age = elapsed-pass*12.8;
      beam.visible = mark.visible = elapsed>=0 && age<1.85;
      if (!beam.visible) return;
      if (pass!==lastPass) {
        // Lock a sample for the whole exchange while the receiver keeps moving.
        satellitePosition(satellite,time-age+.82,target);
        if (index===1) target.x+=.055;
        const field = fields[index===2 ? 1 : 0];
        let closest = Infinity;
        let sample;
        for (const site of field.values()) {
          const distance = (site.x-target.x)**2+(site.z-target.z-.035)**2;
          if (distance<closest && site.y> (index===2 ? -.38 : -.13)) {
            sample = site;
            closest = distance;
          }
        }
        target.set(sample.x,sample.y+.002,sample.z);
        lastPass = pass;
        survey?.acquire(index, pass);

      }
      beam.position.copy(satellite.trace.position);
      direction.subVectors(target,beam.position);
      const length = direction.length();
      beam.quaternion.setFromUnitVectors(axis,direction.normalize());
      if (age >= 1.67 && received !== pass) {
        received = pass;
        survey?.receive(index,target,daylight.value,length,time);
        if (landscape && survey) {
          landscape.observe(index===2,target,evidence.image.data);
          scanTime.value=time;
        }
      }
      const fade = THREE.MathUtils.smoothstep(age,0,.15)*(1-THREE.MathUtils.smoothstep(age,1.5,1.85));
      guide.scale.y = length;
      guide.material.opacity = .25*fade;
      mark.position.copy(target);
      const hit = THREE.MathUtils.smoothstep(age,.78,1.2);
      mark.scale.setScalar(.003+.012*hit);
      mark.material.opacity = .8*Math.sin(Math.PI*hit);
      fronts.forEach((front,i)=>{
        const t = age-i*.09;
        const returning = t>.82;
        const distance = returning ? 1-(t-.82)/.85 : t/.82;
        front.visible = distance>0 && distance<=1;
        if (!front.visible) return;
        front.position.y = -distance*length;
        const width = .005+.012*distance;
        front.scale.set(width,returning ? width : -width,1);
        front.material.color.setHex(returning ? 0xffdb94 : 0xc4f8ff);
        front.material.opacity = (1-i*.14)*fade*(returning ? .82 : 1);
      });
    };
  }
  function orbitSatellites(time) {
    for (const satellite of satellites) {
      const angle = satellitePosition(satellite,Math.max(0,time),satellite.trace.position);
      satellite.trace.rotation.set(.18, -.34*Math.sin(angle), .28*Math.cos(angle));
      satellite.signal(satellite,time);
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
  const feet = sketch(launch,[
    [[-.002,.005,0],[-.006,0,0],[-.008,0,0]],
    [[.002,.005,0],[.006,0,0],[.008,0,0]]
  ],hull);
  const intercept = new THREE.Vector3();
  function landOnMoon(site,age,ignitionTime) {
    const angularSpeed = turn*(1/day-1/lunarPeriod);
    const arrival = THREE.MathUtils.euclideanModulo(moonAngle(ignitionTime+7),turn);
    // Skip the far arc behind the torso and allow time to clear the shoulder.
    const wait = arrival>.65 && arrival<2.55 ? (2.55-arrival)/angularSpeed : 0;
    const remaining = 7+wait-age;
    launch.visible = age>=0 && remaining> -4;
    if (!launch.visible) return;
    const progress = Math.min(1,age/(7+wait));
    const transfer = THREE.MathUtils.smoothstep(progress,0,.86);
    const braking = THREE.MathUtils.smoothstep(progress,.58,.91);
    // Lead the Moon on ascent, then match its velocity for the final descent.
    const lead = Math.max(0,remaining)*(1-braking);
    orbitPoint(intercept,moonAngle(ignitionTime+age+lead));
    launch.position.copy(site).lerp(intercept,transfer);
    const arc = .24*Math.sin(Math.PI*progress)**2;
    const up = intercept.set(0,1,0).applyQuaternion(moon.quaternion);
    launch.position.addScaledVector(up,arc+.004*(1-transfer)+.01421*transfer);
    launch.quaternion.copy(moon.quaternion);
    const tilt = (moon.position.x-site.x)*Math.sin(Math.PI*transfer);
    launch.rotateZ(-tilt);
    feet.visible = remaining<1.6;
    feet.scale.x = 1-THREE.MathUtils.smoothstep(remaining,.6,1.6);
    hull.opacity = .96*(1-THREE.MathUtils.smoothstep(-remaining,2.5,4));
    wake.scale.y = .24+.72*(1-transfer);
    exhaust.opacity = (.48+.14*Math.sin(age*17)**2)*THREE.MathUtils.smoothstep(remaining,0,.45);
  }
  function flyLaunch(time, width, height) {
    const requested = triggeredAt.get(3);
    if (requested !== undefined && time>=requested && launchSites.length) {
      const pad = Math.floor(requested/41)%launchSites.length;
      landOnMoon(launchSites[pad],time-requested,requested);
      if (launch.visible) return;
      triggeredAt.delete(3);
    }
    const cycleLength = 41;
    const cycle = Math.floor(time / cycleLength);
    const sample = offset => {
      const value = Math.sin((cycle + 1)*41.63 + offset*15.37)*18293.17;
      return value - Math.floor(value);
    };
    const ignition = 8 + sample(1)*8;
    const site = launchSites[Math.floor(sample(3)*launchSites.length)];
    // Launch on the encounter clock, independently of ordinary flight cycles.
    const age = deepEvent(3,time);
    if (age>=0 && launchSites.length) {
      const start = time-age;
      landOnMoon(launchSites[Math.floor(start/cycleLength)%launchSites.length],age,start);
      if (launch.visible) return;
    }
    feet.visible = false;
    hull.opacity = trace.opacity;
    const duration = 4.3 + sample(2)*1.5;
    const progress = (time % cycleLength - ignition) / duration;
    // Leave the pad clear when a normal flight would overlap a lunar transfer.
    const start = cycle*cycleLength+ignition;
    const conflicts = deepEvent(3,start+duration)>=0 && deepEvent(3,start)<25;
    launch.visible = !conflicts && time >= 0 && launchSites.length > 0 && progress >= 0 && progress < 1;
    if (!launch.visible) return;

    const lift = progress*progress;
    const rise = height/model.scale.x*1.65;
    const sweep = width/model.scale.x*(sample(4)-.5)*.46;
    const bend = .28 * (sample(5)-.5);
    launch.position.set(site.x + sweep*lift*progress,site.y + .004 + rise*lift,site.z + bend*lift);
    launch.rotation.set(0,0,-Math.atan2(1.5*sweep*progress,rise));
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
    const caps = [], walls = [], edges = [], colors = [];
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
      for (const k of [0,1,2,0,2,3]) caps.push(roof[k][0],roof[k][1]+.0005,roof[k][2]);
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
    const towerBeacons = [];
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
        const beacon = new THREE.Points(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,y+height+.017,z)]),
          new THREE.PointsMaterial({color:0xff3027,transparent:true,depthWrite:false,sizeAttenuation:false})
        );
        beacon.renderOrder = 2;
        model.add(beacon);
        towerBeacons.push(beacon);
      }
    }
    const capGeometry = new THREE.BufferGeometry();
    capGeometry.setAttribute("position",new THREE.Float32BufferAttribute(caps,3));
    model.add(new THREE.Mesh(capGeometry,new THREE.ShaderMaterial({
      transparent:true, side:THREE.DoubleSide, depthWrite:false,
      uniforms:{waterMap:{value:waterMap},daylight},
      vertexShader:`varying vec2 sampleAt;
        void main(){
          sampleAt=(position.xz/.009+vec2(64.5,32.5))/vec2(128.,256.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 sampleAt;
        uniform sampler2D waterMap;
        uniform float daylight;
        void main(){
          float snow=texture2D(waterMap,sampleAt).r;
          gl_FragColor=vec4(.72,.86,1.,snow*(.24+.29*daylight));
        }`
    })));
    // Blade signs project from the street-facing corners. The broken strokes
    // share a small atlas so the whole row of signs takes one draw call.
    const signs = [
      [4,21,-1,22,'#ff287f',[[12,17,5,35],[17,24,9,4],[20,36,6,9]]],
      [7,21,1,37,'#ff22bc',[[11,15,10,4],[17,19,5,13],[10,26,6,5],[11,37,12,4],[14,44,5,8]]],
      [10,21,1,25,'#55faff',[[11,14,5,14],[18,21,6,5],[12,33,11,5],[19,38,4,10]]],
      [6,25,-1,15,'#ff9c39',[[11,17,12,5],[15,26,5,16],[10,35,4,6]]],
      [10,25,-1,21,'#60fff1',[[11,17,5,25],[18,19,6,6],[17,31,5,5],[12,46,10,4]]],
      [14,21,1,16,'#ff5088',[[10,16,13,5],[13,24,5,8],[19,28,5,15],[11,39,5,5]]]
    ];
    const atlas = document.createElement('canvas');
    atlas.width = 256;
    atlas.height = 64;
    const ink = atlas.getContext('2d');
    const panels = [], uv = [];
    signs.forEach(([u,v,side,top,color,strokes],i)=>{
      const {x,y,z} = field.get(u*512+v);
      const edge = x+side*.007, center = edge+side*.007;
      // Mount on the side wall, recessed behind the street-facing facades.
      // The opaque building shells then mask the entire panel, including its halo.
      const front = z+.001, high = y+top*.001;
      line([edge,high-.002,front],[center,high-.002,front],teal);
      ink.save();
      ink.translate(i*32,0);
      ink.fillStyle = color;
      ink.shadowColor = color;
      ink.shadowBlur = 6;
      ink.globalAlpha = .54;
      ink.fillRect(7,10,19,45);
      ink.globalAlpha = 1;
      ink.fillRect(side>0 ? 24 : 6,10,2,45);
      for (const [left,down,w,h] of strokes) {
        ink.fillStyle = color;
        ink.fillRect(left-1,down-1,w+2,h+2);
        ink.fillStyle = '#fff5e8';
        ink.fillRect(left,down,Math.max(2,w-2),h-1);
      }
      ink.restore();
      const size = Math.min(.031,top*.00135);
      for (const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        panels.push(center+(a-.5)*.018,high+(b-.83)*size,front+.0005);
        uv.push((i+a)/8,b);
      }
    });
    const signage = new THREE.BufferGeometry();
    signage.setAttribute('position',new THREE.Float32BufferAttribute(panels,3));
    signage.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const neon = new THREE.MeshBasicMaterial({
      map:new THREE.CanvasTexture(atlas),transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending
    });
    model.add(new THREE.Mesh(signage,neon));
    const boulevard = [[0,23],[14,23],[17,26],[19,26],[19,28],[16,31],[2,31],[-2,27],[-2,25],[0,23]];
    const circuit = new THREE.CurvePath();
    for (const route of [boulevard,[[8,31],[8,24],[9,23]]]) {
      const road = route.map(([u,v])=> {
        const {x,y,z}=field.get(u*512+v);
        return [x,y+.0008,z];
      });
      for (let i=1;i<road.length;i++) {
        line(road[i-1],road[i],0x926239);
        if (route===boulevard) {
          circuit.add(new THREE.LineCurve3(new THREE.Vector3(...road[i-1]),new THREE.Vector3(...road[i])));
        }
      }
    }
    const shells = new THREE.BufferGeometry();
    shells.setAttribute('position',new THREE.Float32BufferAttribute(walls,3));
    model.add(new THREE.Mesh(shells,new THREE.MeshBasicMaterial({
      color:0x040e21,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1
    })));
    const lights = new THREE.BufferGeometry();
    lights.setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
    lights.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const lightsMaterial = new THREE.LineBasicMaterial({vertexColors:true,transparent:true});
    model.add(new THREE.LineSegments(lights,lightsMaterial));
    const paint = [0x98b7c0,0xc9815b,0x659aa6,0xc4beb0,0x8189a8];
    const cars = [0,.09,.31,.55,.72,.81,.04,.26,.39,.67,.86].map((offset,i)=>({
      offset, direction:i<6 ? 1 : -1,
      halfLength:[.0021,.0027,.0018,.0032][i%4],
      color:new THREE.Color(paint[i%paint.length])
    }));
    const lamps = new THREE.BufferGeometry();
    const positions = new THREE.BufferAttribute(new Float32Array(cars.length*6),3);
    positions.setUsage(THREE.DynamicDrawUsage);
    lamps.setAttribute('position',positions);
    // One pair of endpoints draws both the painted body and its running lights.
    const bodies = new THREE.BufferGeometry();
    bodies.setAttribute('position',positions);
    bodies.setAttribute('color',new THREE.Float32BufferAttribute(
      cars.flatMap(({color})=>[...color.toArray(),...color.toArray()]),3));
    const bodyInk = new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
    const vehicles = new THREE.LineSegments(bodies,bodyInk);
    vehicles.frustumCulled = false;
    model.add(vehicles);
    lamps.setAttribute('lamp',new THREE.Float32BufferAttribute(
      cars.flatMap((car,i)=>[.85+car.halfLength*100,-(.83+.09*(i%3))]),1));
    const bulbs = new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{daylight},
      vertexShader:`
        attribute float lamp;
        varying vec3 tint;
        void main(){
          tint = lamp>0. ? vec3(1.,.95,.78) : vec3(1.,.21,.09);
          gl_PointSize = 2.4*abs(lamp);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float daylight;
        varying vec3 tint;
        void main(){
          float radius = length(gl_PointCoord-.5);
          float glow = 1.-smoothstep(.08,.5,radius);
          gl_FragColor = vec4(tint,glow*(1.-daylight));
        }`
    });
    const traffic = new THREE.Points(lamps,bulbs);
    traffic.frustumCulled = false;
    traffic.renderOrder = 1;
    model.add(traffic);
    return travel=>{
      lightsMaterial.opacity = 1-.39*daylight.value;
      neon.opacity = 1-.74*daylight.value;
      towerBeacons.forEach(({material},i)=>{
        const clock = Math.max(0,animationClock.value);
        const blink = (.5+.5*Math.cos(turn*(clock/1.9+i*.43)))**6;
        material.size = Math.max(1.6,model.scale.x*.0032);
        material.opacity = (1-daylight.value)*(.1+.9*blink);
      });
      bodyInk.opacity = .24+.76*daylight.value;
      traffic.visible = daylight.value<1;
      cars.forEach(({offset,direction,halfLength},i)=>{
        const lap = travel/(direction>0 ? 14 : 17);
        const progress = THREE.MathUtils.euclideanModulo(offset+direction*lap,1);
        const point = circuit.getPoint(progress);
        const tangent = circuit.getTangent(progress).multiplyScalar(direction);
        const x = point.x-tangent.z*.004;
        const z = point.z+tangent.x*.004;
        positions.setXYZ(2*i,x+tangent.x*halfLength,point.y+.002,z+tangent.z*halfLength);
        positions.setXYZ(2*i+1,x-tangent.x*halfLength,point.y+.002,z-tangent.z*halfLength);
      });
      positions.needsUpdate = true;
    };
  }
  const updateCity = buildCity(fields[0]);

  // Both ends of the grade dip below the terrain, hiding each carriage in turn.
  const rail = new THREE.CatmullRomCurve3([
    [-.23,-.135,.225],[-.176,-.102,.271],[-.122,-.103,.289],
    [-.068,-.102,.285],[-.005,-.103,.251],[.034,-.105,.244],[.075,-.131,.244]
  ].map(point=>new THREE.Vector3(...point)));
  const track = rail.getSpacedPoints(55);
  const viaduct = [track.map(p=>p.toArray())];
  for (let i=5;i<track.length;i+=5) {
    const {x,y,z} = track[i];
    if (y>-.11) viaduct.push([[x,y,z],[x,-.116,z]]);
  }
  sketch(model,viaduct,dialInk(0x84bfc7,.56));
  const train = Array.from({length:4},(_,i)=>{
    const car = new THREE.Group();
    model.add(car);
    const end = i===0 ? .009 : .007;
    sketch(car,[[[-.007,0,0],[-.007,.004,0],[.005,.004,0],[end,0,0],[-.007,0,0]]],
      dialInk(0xa2e9ff,.9));
    sketch(car,[[[-.005,.002,.001],[-.001,.002,.001]],[[.001,.002,.001],[.005,.002,.001]]],
      dialInk(0xffcc79,.98));
    return car;
  });
  function runMaglev(time) {
    const progress = THREE.MathUtils.clamp((time%24-3)/10,0,1);
    const distance = (.5-.5*Math.cos(Math.PI*progress))*(rail.getLength()+.055);
    train.forEach((car,i)=>{
      const u = (distance-i*.017)/rail.getLength();
      car.visible = u>0 && u<1;
      if (!car.visible) return;
      rail.getPointAt(u,car.position);
      car.quaternion.setFromUnitVectors(trackAxis,rail.getTangentAt(u));
    });
  }
  const trackAxis = new THREE.Vector3(1,0,0);

  // A shared miniature year, with independent fronts on the two landscapes.
  const seasons = [
    // precipitation probability, thunder probability, snow line, ridge preference
    [.84,.18,.69,.57], // spring
    [.51,.76,1.1,.23], // summer
    [.86,.12,.78,.66], // autumn
    [.78,0,-.1,.78]    // winter
  ];
  const day = 40;
  const year = day * 16;
  const yearStart = Math.random() * year;
  const lunarPeriod = 8 * day;
  const lunarStart = Math.random() * lunarPeriod;
  const turn = 2 * Math.PI;
  const dial = new THREE.Group();
  dial.name = "Ecliptic";
  // Extend the rear arc beyond the shoulders. Preserve the near edge and
  // its projected separation from the far edge at the default camera tilt.
  const nearZ=.647, farZ=-.59, nearY=-.197;
  const depth=(nearZ-farZ)/2;
  const rise=.121-(depth-.437)*Math.tan(.24);
  dial.position.set(-.018,nearY+rise,nearZ-depth);
  dial.rotation.x=-Math.atan2(depth,rise);
  dial.scale.set(.545,Math.hypot(depth,rise),1);
  model.add(dial);

  function polar(angle,radius=1) {
    return [radius*Math.cos(angle),radius*Math.sin(angle),0];
  }
  function ring(radius) {
    return Array.from({length:193},(_,i)=>polar(turn*i/192,radius));
  }
  function dialInk(color,opacity) {
    return new THREE.LineBasicMaterial({color,opacity,transparent:true,depthWrite:false});
  }
  const engraving = dialInk(0xcab483,.39);
  const construction = dialInk(0x80dfff,0);
  const ticks = [ring(1)];
  const guides = [ring(.94),ring(1.12)];
  for (let i=0;i<144;i++) {
    const a = turn*i/144;
    ticks.push([polar(a,.988),polar(a,i%12===0 ? 1.06 : i%3===0 ? 1.023 : 1.006)]);
    if (i%12===0) guides.push([polar(a,.25),polar(a,1.12)]);
  }
  sketch(dial,ticks,engraving);
  sketch(dial,guides,construction);

  // Miniature stick charts in zodiac order, starting at Aries.
  const charts = [
    [[0,2],[2,3],[6,2],[7,1]],
    [[0,4],[3,2],[4,0],[5,2],[8,4],[5,2],[3,2]],
    [[0,0],[2,2],[2,4],[2,2],[6,2],[6,4],[6,2],[8,0]],
    [[1,0],[4,2],[4,4],[4,2],[7,0]],
    [[0,1],[2,3],[5,2],[5,4],[7,4],[8,3],[6,2],[6,0],[0,1]],
    [[0,3],[2,2],[4,3],[6,2],[8,3],[6,2],[4,0],[2,2],[1,0]],
    [[0,0],[1,2],[4,4],[7,2],[1,2],[7,2],[8,0]],
    [[0,2],[1,1],[2,1],[2,0],[4,0],[6,3],[8,4],[6,3],[8,2]],
    [[0,2],[2,3],[3,4],[5,3],[7,3],[8,1],[6,1],[5,3],[3,1],[2,3]],
    [[0,4],[3,3],[8,4],[5,0],[2,1],[0,4]],
    [[0,1],[2,3],[3,2],[4,4],[5,2],[7,1],[8,2]],
    [[0,3],[1,4],[2,3],[0,3],[4,0],[7,2],[8,3],[6,3],[7,2]]
  ];
  // A new point joins the chart for the remainder of its passage.
  const guestGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...polar(0,1.085))
  ]);
  const guestStar = new THREE.Points(guestGeometry,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{diameter:{value:0},brightness:{value:0}},
    vertexShader:`
      uniform float diameter;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=diameter;
      }`,
    fragmentShader:`
      uniform float brightness;
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float r=length(p);
        float core=1.-smoothstep(.07,.23,r);
        float rays=exp(-27.*min(p.x,p.y))*(1.-smoothstep(.12,1.,r));
        float glow=.44*exp(-4.*r);
        vec3 tint=mix(vec3(1.,.67,.24),vec3(1.,1.,.92),core);
        gl_FragColor=vec4(tint,brightness*(core+rays+glow));
      }`
  }));
  function lightGuestStar(time) {
    const requested = triggeredAt.get(4);
    const age = requested !== undefined && time-requested<38 ? time-requested : deepEvent(4,time);
    guestStar.visible = age>=0 && age<38;
    if (!guestStar.visible) return;
    const birth = THREE.MathUtils.smoothstep(age,0,.85);
    const fade = 1-THREE.MathUtils.smoothstep(age,28,38);
    const arrival = Math.exp(-Math.abs(age-1)*.52);
    const glint = (.5+.5*Math.cos((age-1)*5.2+.55*Math.sin((age-1)*3)))**4;
    // Keep the glint inside the viewport where the dial extends past the phone edge.
    const startAngle = camera.right < model.scale.x*.65 ? .96 : .23;
    guestStar.rotation.z = turn*(time-age+yearStart)/year+startAngle;
    guestStar.material.uniforms.brightness.value = birth*fade*(.69+.27*glint+.22*arrival);
    guestStar.material.uniforms.diameter.value = Math.min(1,model.scale.x/560)*(15+9*glint+11*arrival);
  }
  const zodiac = new THREE.Group();
  zodiac.add(guestStar);
  dial.add(zodiac);
  const signs = charts.map((chart,i)=>{
    const stars = chart.map(([x,y])=>polar(turn*(i+.5)/12+(x-4)*.026,1.083+(y-2)*.023));
    const links = sketch(zodiac,[stars],dialInk(0xffdc99,.32));
    const points = new THREE.Points(links.geometry,new THREE.PointsMaterial({
      color:0xffebba,size:2,transparent:true,depthWrite:false,sizeAttenuation:false
    }));
    zodiac.add(points);
    return {links,points};
  });

  // Camera-facing discs keep the lunar terminator round at every table angle.
  const phase = {value:0};
  const eclipse = {value:0};
  const totality = {value:0};
  // Project the funnel onto the two disc shaders only. Its open wire
  // interior still shows the sky and the other side of the funnel.
  const coneTip={value:new THREE.Vector3()}, coneAxis={value:new THREE.Vector3()};
  function disc(lunar) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.098,.098),new THREE.ShaderMaterial({
      uniforms:{coneTip,coneAxis,lunar:{value:lunar},phase,eclipse,totality,animationClock,daylight},
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 point, relative;
        uniform vec3 coneTip;
        void main(){
          relative=((modelMatrix*vec4(position,1.)).xy-coneTip.xy)/coneTip.z;
          point=(uv-.5)*2.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 point, relative;
        uniform vec3 coneAxis;
        uniform float phase,eclipse,totality,animationClock,daylight;
        uniform bool lunar;
        void main(){
          float r=length(point);
          float edge=max(.009,fwidth(r));
          // The orthographic silhouette is the hull of the apex and
          // an ellipse. In stretched coordinates the ellipse is a circle.
          vec2 axis=coneAxis.xy;
          float len=length(axis);
          vec2 along=len>.0001 ? axis/len : vec2(0.,1.);
          float depth=max(abs(coneAxis.z),.045);
          float h=dot(relative,along)/depth, w=dot(relative,vec2(-along.y,along.x));
          float d=1.3*len/depth;
          float t=d>1.001 ? clamp(d*h/(d*d-1.),0.,1.) : 1.;
          if(length(vec2(h-d*t,w))<t+.035) discard;
          float core=1.-smoothstep(.29-edge,.29+edge,r);
          if(lunar){
            vec3 normal=vec3(point/.29,sqrt(max(0.,1.-r*r/.0841)));
            float light=smoothstep(-.09,.09,dot(normal,vec3(sin(phase),0.,-cos(phase))));
            vec3 face=mix(vec3(.055,.103,.17),vec3(.76,.91,1.),light);
            float rim=smoothstep(.23,.29,r)*.32;
            float limb=.29+.012*totality;
            float disk=1.-smoothstep(limb-edge,limb+edge,r);
            gl_FragColor=vec4(mix(face+rim,vec3(.004,.007,.014),eclipse),disk);
          } else {
            float a=atan(point.y,point.x);
            float rays=.76+.14*sin(41.*a+animationClock)+.1*sin(71.*a-3.*animationClock);
            float glow=exp(-5.*abs(r-.29))*rays*(1.-smoothstep(.7,1.,r));
            vec3 amber=mix(vec3(1.,.48,.12),vec3(1.,.88,.54),core);
            float power=max(daylight,eclipse);
            float rim=smoothstep(.21,.29,r);
            amber=mix(vec3(.18,.083,.035)+rim*vec3(.62,.33,.10),amber,power);
            float opacity=max(core,glow*(.09+.69*power));
            if(totality>0.){
              // A bright inner limb falls away into uneven, swept coronal streamers.
              float h=max(0.,r-.30);
              float theta=a+.24*h*sin(3.*a)+.16;
              float fans=pow(abs(cos(theta+.19*sin(5.*theta))),5.);
              float plumes=pow(.5+.5*cos(7.*theta+sin(3.*theta)),4.);
              float strands=.72+.18*sin(37.*theta+sin(12.*theta))+.1*sin(67.*theta);
              float skirt=exp(-h/(.085+.19*fans+.09*plumes))*strands;
              float inner=exp(-h/.041);
              float corona=(inner+.84*skirt)*(1.-smoothstep(.69,.99,r));
              vec3 silver=mix(vec3(.65,.81,1.),vec3(1.,.98,.91),inner);
              amber=mix(amber,silver,totality);
              opacity=mix(opacity,max(core,min(1.,corona)),totality);
            }
            gl_FragColor=vec4(amber,opacity);
          }
        }`
    }));
    mesh.material.extensions.derivatives = true;
    mesh.renderOrder = lunar ? 3 : 2;
    model.add(mesh);
    return mesh;
  }
  const sun = disc(false), moon = disc(true);
  // The array sits on the high side of the sinkhole, on the table's far right.
  const dishRim = dialInk(0xbac5ee,.78);
  const dishStand = dishRim.clone();
  const dishFrame = dialInk(0x889acc,.64);
  const dishFeed = dialInk(0xffbf77,.82);
  const reflector = new THREE.MeshBasicMaterial({
    color:0x051323,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1
  });
  function radioDish(u,v,radius,satellite) {
    const site = fields[0].get(u*512+v);
    const mount = new THREE.Group();
    mount.position.set(site.x,site.y,site.z);
    mount.scale.setScalar(radius);
    model.add(mount);
    const legs = [-.32,.32].map(z=>[[-.47,0,z],[0,1.13,0],[.47,0,z]]);
    sketch(mount,legs,dishFrame);
    sketch(mount,[[[-.5,.04,0],[.5,.04,0]],[[0,0,0],[0,1.13,0]]],dishStand);
    const bowl = new THREE.Group();
    bowl.position.y = 1.13;
    mount.add(bowl);
    // Local +Z points at the source. z = r^2/(4f) puts the receiver at the focus.
    const focus = .75;
    const surface = (r,a)=>[r*Math.cos(a),r*Math.sin(a),r*r/(4*focus)];
    const profile = Array.from({length:7},(_,i)=>new THREE.Vector2(i/6,surface(i/6,0)[2]));
    const shell = new THREE.Mesh(new THREE.LatheGeometry(profile,24),reflector);
    shell.rotation.x = Math.PI/2;
    bowl.add(shell);
    const rim = Array.from({length:25},(_,i)=>surface(1,turn*i/24));
    sketch(bowl,[rim],dishRim);
    const ribs = [], supports = [];
    for (let i=0;i<8;i++) {
      ribs.push(profile.map(p=>surface(p.x,turn*i/8)));
      if (i%2===0) supports.push([rim[i*3],[0,0,focus]]);
    }
    // The reflector depth-tests both sets of lines. Only the ribs dim on the back.
    sketch(bowl,supports,dishFrame);
    const ribMaterial = dishFrame.clone();
    sketch(bowl,ribs,ribMaterial);
    sketch(bowl,[[[0,0,focus-.05],[0,0,focus+.08]]],dishFeed);
    return {bowl,ribMaterial,satellite,origin:mount.position.clone().addScaledVector(bowl.position,radius)};
  }
  const dishes = [
    radioDish(38,-3,.023,satellites[1]),
    radioDish(32,2,.015,satellites[0]),
    radioDish(44,3,.016,satellites[1])
  ];
  const aim = new THREE.Vector3();
  const boresight = new THREE.Vector3(0,0,1);
  // One count per vertex, separated by three silent beats.
  const primes=[2,3,5,7,11];
  const beatLength=.235, propagation=1.82;
  const transmission=[];
  for (const [row,count] of primes.entries()) {
    const first=transmission.length+row*3;
    for(let n=0;n<count;n++) transmission.push({row,n,count,start:2.6+(first+n)*beatLength});
  }

  // Both poses are relative to the neutral head mesh.
  const tableGaze=new THREE.Quaternion().setFromEuler(
    new THREE.Euler(.14,-.035,0,'YXZ'));
  function updateHead(){
    const follow=reach.value;
    headPose.copy(tableGaze).slerp(actor.gaze,follow);
    headRotation.setFromMatrix4(headMatrix.makeRotationFromQuaternion(headPose));
    lamps.quaternion.copy(headPose);
    lamps.position.copy(neck).applyQuaternion(headPose).negate().add(neck);
  }
  let attention=0;
  // Choose the bearing once in the initial sky, independent of orbit and zoom.
  const bearing=new THREE.Vector3();
  function listen(ctx,w,h,time,lens) {
    const age=encounterAge(5,time,18);
    const ramp=(a,b)=>THREE.MathUtils.smoothstep(age,a,b);
    const lock=ramp(0,2.6)*(1-ramp(14,18));
    attention=ramp(4.1,7.7)*(1-ramp(12.9,16.2));
    if (!source.lengthSq()) {
      const span=Math.max(w,h);
      source.set(.49*w/span,.49*h/span,-1).normalize()
        .applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(.24,-.21,0,'XYZ')).invert());
    }
    // Same celestial projection and near cut as the point field in contact.js.
    bearing.copy(source).applyQuaternion(model.quaternion);
    const distance=-bearing.z, focal=.59*Math.max(w,h);
    const visible=THREE.MathUtils.smoothstep(distance,.36,.45);
    const projection=focal/Math.max(.36,distance);
    let sx=w/2+projection*bearing.x,sy=h/2-projection*bearing.y;
    if (lens && visible) [sx,sy]=lens.project(sx,sy);
    model.updateMatrix();
    model.matrixWorld.copy(model.matrix);
    if (!lock) { dishFeed.color.setHex(0xffbf77); return 0; }
    ctx.save();
    ctx.globalCompositeOperation="screen";
    ctx.globalAlpha=lock*visible;
    const size=Math.max(8,Math.min(w,h)*.024);
    const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,size*1.6);
    glow.addColorStop(0,"#faffff");glow.addColorStop(.12,"#8cfff4ac");glow.addColorStop(1,"#3dcaff00");
    ctx.fillStyle=glow;
    ctx.fillRect(sx-size*2,sy-size*2,size*4,size*4);
    ctx.strokeStyle="#adfff7";
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(sx-size,sy);ctx.lineTo(sx+size,sy);
    ctx.moveTo(sx,sy-size*.56);ctx.lineTo(sx,sy+size*.56);
    ctx.stroke();
    // A diameter, triangle, pentagon, heptagon and hendecagon.
    const last=transmission.findLast(p=>p.start<=age);
    const envelope=last ? 1-ramp(13.4,15) : 0;
    if (envelope) {
      ctx.fillStyle='#cdfffa';
      const radius=size*1.32;
      const step=turn/last.count;
      ctx.globalAlpha=lock*visible*envelope;
      ctx.beginPath();
      for(let i=0;i<=last.n;i++) {
        const a=i*step-turn/4;
        const px=sx+radius*Math.cos(a),py=sy+radius*Math.sin(a);
        ctx.fillRect(px-1.25,py-1.25,2.5,2.5);
        ctx.lineTo(px,py);
      }
      if (last.n===last.count-1) ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha*=Math.exp(-12*(age-last.start));
      ctx.beginPath();
      ctx.arc(sx,sy,radius*(.3+3*(age-last.start)),0,turn);
      ctx.stroke();
    }
    receiver.copy(dishes[0].origin).addScaledVector(source,.018).applyMatrix4(model.matrixWorld);
    const rx=w/2+receiver.x,ry=h/2-receiver.y;
    const dx=rx-sx,dy=ry-sy,angle=-Math.atan2(dx,dy);
    const pitch=Math.max(3.4,Math.min(6,size*.31));
    const ledgerX=Math.min(w-12-10*pitch,rx+size*1.6);
    const ledgerY=ry-size*3.7;
    let response=0;
    for (const pulse of transmission) {
      const elapsed=age-pulse.start;
      if(elapsed<0) break;
      const t=elapsed/propagation;
      if(t>=1) {
        const echo=Math.exp(-10*(elapsed-propagation));
        response=Math.max(response,echo);
        ctx.globalAlpha=lock*(.6+.4*echo);
        ctx.fillStyle=echo>.28 ? "#fff5ae" : "#82fce6";
        const dot=pitch*(.51+.3*echo);
        ctx.fillRect(ledgerX+pulse.n*pitch,ledgerY+pulse.row*pitch,dot,dot);
        continue;
      }
      // A single wavefront spreads across the array, resolving at each feed.
      ctx.save();
      ctx.translate(sx+dx*t,sy+dy*t);
      ctx.rotate(angle);
      const span=size*(.34+1.15*t);
      ctx.globalAlpha=lock*visible*Math.min(1,t*9,(1-t)*12);
      ctx.beginPath();
      ctx.moveTo(-span,-span*.22);
      ctx.quadraticCurveTo(0,span*.22,span,-span*.22);
      ctx.stroke();
      ctx.fillStyle="#efffff";
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    for (const {origin,bowl} of dishes) {
      receiver.copy(origin).addScaledVector(source,.75*bowl.parent.scale.x).applyMatrix4(model.matrixWorld);
      ctx.globalAlpha=lock*response;
      ctx.fillStyle="#ffef92";
      ctx.beginPath();
      ctx.arc(w/2+receiver.x,h/2-receiver.y,1.2+response*2.2,0,turn);
      ctx.fill();
    }
    dishFeed.color.setRGB(1,.75+.25*response,.47+.53*response);
    ctx.restore();
    return lock;
  }
  const headMatrix=new THREE.Matrix4();
  function trackSatellites(lock) {
    dishRim.opacity = .64+.14*daylight.value;
    for (const {bowl,origin,ribMaterial,satellite} of dishes) {
      aim.subVectors(satellite.trace.position,origin).normalize();
      if (lock) aim.lerp(source,lock).normalize();
      bowl.quaternion.setFromUnitVectors(boresight,aim);
      // The orthographic camera looks down -Z in world space.
      const facing = aim.applyQuaternion(model.quaternion).z;
      const front = THREE.MathUtils.smoothstep(facing,-.25,.45);
      ribMaterial.opacity = THREE.MathUtils.lerp(.23+.08*daylight.value,dishFrame.opacity,front);
    }
  }
  function moonAngle(clock) {
    return turn*(clock/day+.084)-turn*(clock+lunarStart)/lunarPeriod;
  }
  function orbitPoint(point,angle) {
    point.set(...polar(angle)).multiply(dial.scale).applyQuaternion(dial.quaternion).add(dial.position);
  }
  function placeBody(body,angle) {
    orbitPoint(body.position,angle);
    body.quaternion.copy(model.quaternion).invert();
  }
  function updateSky(time) {
    const clock = Math.max(time,0);
    const angle = turn*(clock/day+.084);
    const longitude = turn*(clock+yearStart)/year;
    phase.value = turn*(clock+lunarStart)/lunarPeriod;
    placeBody(sun,angle);
    placeBody(moon,moonAngle(clock));
    const alignment = 1-THREE.MathUtils.smoothstep(Math.abs(Math.sin(phase.value/2)),0,.035);
    eclipse.value = alignment;
    // The short flash peaks at conjunction, inside the longer terrain dimming.
    totality.value = 1-THREE.MathUtils.smoothstep(Math.abs(Math.sin(phase.value/2)),.0012,.009);
    const elevation = Math.sin(angle);
    daylight.value = THREE.MathUtils.smoothstep(elevation,-.32,.32)*(1-alignment);
    twilight.value = (1-THREE.MathUtils.smoothstep(Math.abs(elevation),0,.42))*Math.sign(Math.cos(angle));
    const reveal = eyeContact.value;
    construction.opacity = .23*reveal;
    engraving.opacity = .48+.24*reveal;
    zodiac.rotation.z = -longitude;
    lightGuestStar(time);
    signs.forEach(({links,points},i)=>{
      const distance = Math.cos(turn*(i+.5)/12-longitude);
      const active = THREE.MathUtils.smoothstep(distance,.88,1);
      links.material.opacity = .23+.48*active+.25*reveal;
      points.material.opacity = .46+.42*active+.12*reveal;
      points.material.size = Math.max(1.2,model.scale.x*.0018)+active+reveal*.6;
    });
  }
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

  const survey = window.createSurvey?.(weather, evidence);
  // Flood inward from the boundary, lowest outlets first. Each cell gets
  // a spill elevation and a path out, even on a flat or inside a basin.
  function catchment(cell) {
    const field = fields[cell.index], queue = [];
    const neighbors = [-512,512,1,-1,511,-511,513,-513];
    function visit(p, out) {
      p.out = out;
      p.spill = out ? Math.max(p.y,out.spill) : p.y;
      p.capacity = Math.min(2.5,(p.spill-p.y)*125);
      p.snow = p.water = p.moisture = p.impact = p.flux = 0;
      p.pixel = 4*(64+Math.round(p.x/step)+128*(32+128*cell.index+Math.round(p.z/step)));
      const south = field.get(p.key+2);
      p.shade = south ? Math.min(1,Math.max(0,(south.y-p.y)*48)) : 0;
      let lo=0, hi=queue.length;
      while (lo<hi) {
        const mid=(lo+hi)>>1;
        if (queue[mid].spill>p.spill) lo=mid+1;
        else hi=mid;
      }
      queue.splice(lo,0,p);
    }
    // Seed the upper watershed only at the throat. Raster cracks and the
    // irregular cut edge are closed boundaries, not outlets to the lower world.
    for (const p of cell.sites) {
      if (!cell.index) {
        if (Math.hypot(p.x-.22,p.z-.18)>.023 || p.y>-.156) continue;
        p.exit={x:p.x,z:p.z,below:fields[1].get(p.key)};
      } else if (!neighbors.slice(0,4).some(d=>!field.has(p.key+d))) continue;
      visit(p,null);
    }
    const order=[];
    while (queue.length) {
      const p=queue.pop();
      order.push(p);
      for (const d of neighbors) {
        const next=field.get(p.key+d);
        if (next && next.spill===undefined) visit(next,p);
      }
    }
    // Isolated samples can retain rain, but cannot generate falling drops.
    for (const p of cell.sites) if (p.spill===undefined) visit(p,null);
    cell.order=order.reverse();
    cell.streams=weatherLines(model,cell.sites.length*2,0xa6e5ff);
    cell.streams.material.opacity=.49;
  }
  weather.forEach(catchment);
  const drops=[], falling=weatherLines(model,128,0xb6eaff);
  falling.material.opacity=.69;
  let lastWater=0;
  function updateWater(time) {
    // Use the same clock as precipitation. Pause without losing deposits.
    if (time<0 || time-lastWater<.08) return;
    const dt=Math.min(.2,time-lastWater);
    lastWater=time;
    const phase=((time+yearStart)%year)*4/year;
    const sunshine=daylight.value;
    const thaw=phase<1 ? phase : phase<2 ? 1 : phase<3 ? .08 : 0;
    const release=1-Math.exp(-dt*5);
    for (const cell of weather) {
      const {streams,order,center,storm}=cell;
      const line=streams.geometry.attributes.position;
      let n=0;
      for (const p of order) {
        // A soft footprint underneath the moving cloud, beyond the 36 visible streaks.
        if (storm>0) {
          const dx=(p.x-cell.cloud.position.x)/cell.cloud.scale.x;
          const dz=(p.z-center.z)*1.6/cell.cloud.scale.x;
          const rain=storm*dt*Math.max(0,1-4.5*(dx*dx+dz*dz));
          if (cell.snow) p.snow=Math.min(1.6,p.snow+rain*(.16+.13*p.height));
          else p.water+=rain*.22;
        }
        if (!p.snow && !p.water && !p.moisture && !p.impact && !p.flux) continue;
        if (p.snow>0) {
          const warmth=Math.max(0,thaw-.52*p.height-.16*p.shade);
          const melt=Math.min(p.snow,dt*warmth*(.013+.038*sunshine));
          p.snow-=melt;
          p.water+=melt;
        }
        p.impact=Math.max(0,p.impact-dt*1.7);
        p.moisture=Math.max(0,p.moisture-dt*(.008+.025*sunshine));
        p.water=Math.max(0,p.water-dt*(.0004+.002*sunshine));
        const soak=Math.min(p.water,(1-p.moisture)*dt*.029);
        p.moisture=Math.min(1,p.moisture+soak*4);
        p.water-=soak;
        const flow=Math.max(0,p.water-p.capacity)*release;
        p.water-=flow;
        p.flux+=Math.min(1,dt*3)*(flow/dt-p.flux);
        if (p.flux<.0001) p.flux=0;
        if (p.out) {
          p.out.water+=flow;
          if (p.flux>.026) {
            line.setXYZ(n++,p.x,p.y+.0015,p.z);
            line.setXYZ(n++,p.out.x,p.out.y+.0015,p.out.z);
          }
        } else if (p.exit && flow>0 && drops.length<128 && Math.random()<flow*2.2) {
          drops.push({exit:p.exit,y:p.y,speed:.035});
        }
        const i=p.pixel;
        waterPixels[i]=Math.min(255,p.snow*255);
        waterPixels[i+1]=p.moisture*255;
        waterPixels[i+2]=Math.min(255,p.water*560);
        waterPixels[i+3]=p.impact*255;
      }
      streams.visible=n>0;
      streams.geometry.setDrawRange(0,n);
      if (n) line.needsUpdate=true;
    }
    waterMap.needsUpdate=true;
  }

  let fallClock=0;
  function drawDrops(time) {
    const dt=Math.max(0,Math.min(.18,time-fallClock));
    fallClock=time;
    const points=falling.geometry.attributes.position;
    let n=0;
    for (let i=drops.length-1;i>=0;i--) {
      const drop=drops[i], {x,z,below}=drop.exit;
      drop.speed+=dt*.64;
      drop.y-=dt*drop.speed;
      if (drop.y<=(below ? below.y : -.39)) {
        if (below) {
          below.water+=.065;
          below.impact=1;
        }
        drops.splice(i,1);
        continue;
      }
      points.setXYZ(n++,x,drop.y,z);
      points.setXYZ(n++,x,drop.y+.006+.016*drop.speed,z);
    }
    falling.visible=n>0 && time>=0;
    falling.geometry.setDrawRange(0,n);
    if (n) points.needsUpdate=true;
  }

  function newFront(cell,clock) {
    const {sites,plains,slopes,cloud,rain,index} = cell;
    const season = Math.floor((clock+yearStart)/(year/4))%4;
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

  // A folded curtain over the high ridges. Longitude controls the folds
  // while the much finer vertical rays drift along the fabric.
  const auroraStrength = {value:0};
  const aurora = new THREE.Mesh(new THREE.PlaneGeometry(1,1,96,1),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    uniforms:{animationClock,auroraStrength},
    vertexShader:`
      uniform float animationClock;
      varying vec2 curtain;
      void main(){
        curtain=uv;
        float t=animationClock*.32;
        float fold=sin(uv.x*12.+t)+.45*sin(uv.x*24.-t);
        vec3 p=vec3(-.39+uv.x*.43,.034+fold*.015+uv.y*.11,.18-.032*fold);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 curtain;
      uniform float animationClock,auroraStrength;
      void main(){
        float x=curtain.x, y=curtain.y;
        float u=x*385.+animationClock*1.8;
        float rays=.68+.19*sin(u+sin(u*.43)*3.)+.13*sin(u*1.73);
        float hem=smoothstep(0.,.06,y)*exp(-3.4*y)*(1.-smoothstep(.74,1.,y));
        float edge=smoothstep(0.,.22,x)*smoothstep(0.,.22,1.-x);
        vec3 color=mix(vec3(.17,1.,.69),vec3(.25,.76,1.),smoothstep(.05,.3,y));
        color=mix(color,vec3(.75,.36,1.),smoothstep(.22,.57,y));
        gl_FragColor=vec4(color,auroraStrength*edge*hem*rays);
      }`
  }));
  aurora.frustumCulled=false;
  model.add(aurora);

  let auroraNight = -1;
  let auroraPeak = 0;
  function updateWeather(time) {
    const night = Math.floor(Math.max(time,0)/day);
    if (night !== auroraNight) {
      auroraNight = night;
      auroraPeak = Math.random() < .25 ? .45 + .31*Math.random() : 0;
    }
    const envelope = Math.sin(Math.PI*THREE.MathUtils.clamp((time-night*day-17)/19,0,1));
    auroraStrength.value = auroraPeak*envelope*(1-daylight.value);
    aurora.visible = time>=0 && auroraStrength.value>.005;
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

      cell.storm = storm;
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
  // The funnel is fixed in the hand's coordinate system. Its luminous
  // center is isotropic, while the rings foreshorten and self-overlap.
  const funnel=new THREE.Group();
  model.add(funnel);
  funnel.position.copy(target);
  const ribs=[], hoops=[];
  for(let j=0;j<18;j++){
    const a=j*turn/18;
    ribs.push([[0,0,0],[Math.cos(a),1.3,Math.sin(a)]]);
  }
  for(let i=1;i<=12;i++){
    const r=i/12;
    hoops.push(Array.from({length:49},(_,j)=>[r*Math.cos(turn*j/48),1.3*r,r*Math.sin(turn*j/48)]));
  }
  sketch(funnel,ribs,dialInk(0xff61d5,.63));
  sketch(funnel,hoops,dialInk(0xff62dd,.76));
  const coreLight=new THREE.Mesh(new THREE.SphereGeometry(.072,12,10),new THREE.MeshBasicMaterial({color:0xffeaff}));
  funnel.add(coreLight);
  const fog=document.createElement("canvas");
  fog.width=fog.height=128;
  const ink=fog.getContext("2d"), falloff=ink.createRadialGradient(64,64,0,64,64,64);
  falloff.addColorStop(0,"#ffffffff");
  falloff.addColorStop(.35,"#ffffff54");
  falloff.addColorStop(1,"#ffffff00");
  ink.fillStyle=falloff;
  ink.fillRect(0,0,128,128);
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({
    color:0xff50d0,map:new THREE.CanvasTexture(fog),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  }));
  aura.position.y=.92;
  aura.scale.setScalar(4.8);
  funnel.add(aura);
  funnel.renderOrder=4;
  const lamps=new THREE.Group();
  model.add(lamps);
  // Depth-tested cross sections integrate scattering through the opening.
  // The same aperture function clips the face and projects the cone.
  const slices=new THREE.BufferGeometry();
  const layers=[];
  for (let i=0;i<32;i++) {
    const z=.012+i*.005, w=.015+.42*z;
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
      layers.push(u*w,v*w,z);
  }
  slices.setAttribute("position",new THREE.Float32BufferAttribute(layers,3));
  eyeCenters.forEach((center,i)=>{

    const mist=new THREE.Mesh(slices,new THREE.ShaderMaterial({
      uniforms:{...opticalUniforms,sideSign:{value:i ? 1 : -1}},
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:`varying vec3 local;
        void main(){
          local=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 local;
        uniform float eyeContact,contactAge,sideSign;
        ${opticalSpace}
        void main(){
          float r=apertureRadius(local.xy,sideSign);
          float spread=.0065+max(0.,local.z-.046)*.235;
          float profile=1.-smoothstep(.18,1.25,r/spread);
          // Scattered light fills the recess up to the lip, even off axis.
          float cavity=1.-smoothstep(.043,.064,local.z);
          float wash=1.-smoothstep(.002,.0105,r);
          profile+=cavity*wash*smoothstep(.001,.006,r)*1.24;
          float range=.094+.021*eyeContact+.006*burst();
          float fade=1.-smoothstep(.026,range,local.z);
          gl_FragColor=vec4(radiance(),profile*fade*(.061+.022*eyeContact+.015*burst()));
        }`
    }));
    mist.position.copy(center);

    lamps.add(mist);
  });
  const eyePosition = new THREE.Vector3();
  const idleTint = new THREE.Color("#7bddff");
  const contactTint = new THREE.Color(singularityColor);
  const glowTint = new THREE.Color();
  // E cycles the seven optics. A direct link can also select a starting style.
  const optics = ["slit","iris","array","human","prism","eclipse","sphere"];
  let optic = optics.indexOf(new URLSearchParams(location.search).get("eyes"));
  if (optic < 0) optic = optics.indexOf("sphere");
  document.addEventListener("keydown",event=>{
    if (document.body.dataset.figure!=="1" || event.key.toLowerCase()!=="e" || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.("input,textarea,select,[contenteditable]")) return;
    optic=(optic+1)%optics.length;
    if (typeof queue==="function") queue();
  });
  function drawEyeGlow(ctx, width, height) {
    const charge=eyeContact.value, age=contactAge.value;
    const flash=age<0 ? 0 : Math.exp(-age*6);
    const unit=Math.max(.42,model.scale.x/1000);
    const color="#"+glowTint.copy(idleTint).lerp(contactTint,charge).getHexString();
    const white="#"+glowTint.set("#e5fcff").lerp(new THREE.Color("#fff0fd"),charge).getHexString();
    function bloom(x,y,w,h,power,tint=color) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w,h);
      ctx.globalAlpha*=power;
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,tint);
      g.addColorStop(.32,tint+"86");
      g.addColorStop(1,tint+"00");
      ctx.fillStyle=g;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    // The pair shares a fixation point. Follow the head until the hand
    // approaches the singularity, then shift both pupils toward the light.
    function gaze(style,side) {
      const time=Math.max(0,animationClock.value);
      const aim=THREE.MathUtils.smoothstep(charge,0,.82);
      const glance=1.55*Math.tanh((model.rotation.y+.21)*6);
      const x=side*(glance*(1-aim)-2.65*aim);
      const y=.85*Math.tanh((.24-model.rotation.x)*4)*(1-aim)+.58*aim+x*.18;
      const organic=style==="human", hybrid=style==="prism";
      const blinkTime=(time+1.1)%13.7;
      const blink=Math.max(0,1-Math.min(Math.abs(blinkTime-5.1),Math.abs(blinkTime-11.4))/.13);
      const open=1-(1-charge)*blink*(organic ? .94 : hybrid ? .67 : .32);
      const r=organic ? 4.85 : hybrid ? 5.15 : 5.8;
      const pupil=r*(organic ? .58-.24*charge : hybrid ? .45-.14*charge : .67-.14*charge);
      function arc(radius,a,b,tint,weight) {
        ctx.beginPath();
        ctx.arc(0,0,radius,a,b);
        ctx.strokeStyle=tint;
        ctx.lineWidth=weight;
        ctx.stroke();
      }
      function disc(dx,dy,radius,tint) {
        ctx.beginPath();
        ctx.arc(dx,dy,radius,0,turn);
        ctx.fillStyle=tint;
        ctx.fill();
      }
      ctx.globalCompositeOperation="source-over";
      ctx.save();
      ctx.scale(1,open);
      // The lower lid is flatter, with a lifted outer canthus.
      ctx.beginPath();
      ctx.moveTo(-11,1);
      ctx.bezierCurveTo(-6,-6.5,3,-6.2,12,-1.3);
      ctx.bezierCurveTo(5,4.7,-4,5.9,-11,1);
      ctx.closePath();
      ctx.strokeStyle=color;
      ctx.lineWidth=1.25;
      ctx.stroke();
      ctx.clip();
      const sclera=ctx.createLinearGradient(0,-5,0,5);
      sclera.addColorStop(0,"#020a19");
      sclera.addColorStop(.53,organic ? white+"bf" : hybrid ? color+"68" : "#102442");
      sclera.addColorStop(1,"#07152a");
      ctx.fillStyle=sclera;
      ctx.fillRect(-12,-6,25,12);
      ctx.translate(x,y);
      disc(0,0,r+.65,"#02091b");
      if (organic) {
        const iris=ctx.createRadialGradient(0,0,pupil,0,0,r);
        iris.addColorStop(0,white);
        iris.addColorStop(.48,color);
        iris.addColorStop(1,"#12325a");
        disc(0,0,r,iris);
        for (let k=0;k<19;k++) {
          const a=k*turn/19;
          const reach=r*(.73+.19*Math.sin(k*34));
          ctx.beginPath();
          ctx.moveTo(pupil*Math.cos(a),pupil*Math.sin(a));
          ctx.lineTo(reach*Math.cos(a),reach*Math.sin(a));
          ctx.strokeStyle="#06173399";
          ctx.lineWidth=.45;
          ctx.stroke();
        }
      } else if (hybrid) {
        // A segmented shutter indexes by half a blade during focus.
        for (let k=0;k<7;k++) {
          const a=(k+charge*.5)*turn/7;
          arc(r-1.1,a,a+.71,k%3 ? color : white,1.75);
        }
        arc(pupil+.35,0,turn,"#ffcf81",.86);
      } else {
        arc(r-1,0,turn,color,1.4);
        arc(pupil+.54,.1,3.05,white,1.12);
      }
      disc(0,0,pupil,"#010612");
      disc(-side*pupil*.62,-pupil*.64,organic ? .96 : .72,white);
      ctx.restore();
      ctx.globalCompositeOperation="screen";
      if (hybrid) {
        bloom(1,0,17+flash*14,.85,.69);
      } else if (!organic) {
        ctx.save();
        ctx.translate(x,y);
        const a=-.46+charge*.55;
        arc(7.2,a-2.5,a-.24,color,.85);
        arc(7.2,a+.64,a+2.88,color,.85);
        bloom(7.2*Math.cos(a),7.2*Math.sin(a),3,2,1,white);
        ctx.restore();
      }
      bloom(x,y,13+flash*11,3*open,.12+.26*charge);
    }
    ctx.save();
    ctx.globalCompositeOperation="screen";
    for (const [i,center] of eyeCenters.entries()) {
      eyePosition.copy(center).applyMatrix4(lamps.matrixWorld);
      ctx.save();
      ctx.translate(width/2+eyePosition.x,height/2-eyePosition.y);
      if (attention) bloom(3*unit*attention,-2*unit,8*unit,4*unit,.75*attention,"#c4fff5");
      ctx.scale(unit*(i ? 1 : -1),unit);
      ctx.rotate(-.18);
      const halo=15+charge*9+flash*5;
      bloom(0,0,halo,halo*.68,.56+.29*charge);
      if (optic>=3) {
        gaze(optics[optic],i ? 1 : -1);
      } else if (optics[optic]==="iris") {
        // The annulus contracts as the singularity charges.
        const radius=4.1-1.25*charge+.6*flash;
        ctx.lineWidth=1.25+.75*charge;
        ctx.strokeStyle=color;
        ctx.beginPath();
        ctx.ellipse(0,0,radius,radius*.85,0,0,turn);
        ctx.stroke();
        ctx.globalCompositeOperation="source-over";
        ctx.fillStyle="#031023";
        ctx.beginPath();
        ctx.arc(0,0,radius*.6,0,turn);
        ctx.fill();
        ctx.globalCompositeOperation="screen";
        bloom(-1.45,-1.4,2.4,2.3,1,white);
        bloom(0,0,11+flash*16,1.1,.28+.58*charge);
      } else if (optics[optic]==="slit") {
        // A tapered aperture with a brief diffraction streak at contact.
        bloom(1,0,18+charge*12+flash*18,1.5,.84);
        bloom(0,0,10,4+charge*2,.86);
        const h=1+charge*.65;
        ctx.fillStyle=white;
        ctx.beginPath();
        ctx.moveTo(-7,0);
        ctx.lineTo(1,-h);
        ctx.lineTo(10,0);
        ctx.lineTo(1,h);
        ctx.fill();
        if (flash>.01) bloom(0,0,1,14,flash,white);
      } else {
        if (flash>.01) {
          bloom(1,0,48,1.5,flash*.84);
          bloom(1,0,1,14,flash,white);
        }
        // Outer elements ignite in sequence, moving away from the bridge.
        for (let n=0;n<3;n++) {
          const x=n*5-4, power=Math.min(1,Math.max(0,charge*1.6-n*.3));
          const r=1.65-.32*n+.54*power;
          bloom(x,0,r*2.7,r*2.7,.72+.25*power);
          ctx.fillStyle=n===0 ? white : color;
          ctx.fillRect(x-r*.74,-r,r*1.48,r*2);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }
  return {
    fixedContact:true,
    sceneScale(width, scale, zoom) { return Math.min(scale,width*.92/17.4)*zoom; },
    singularityColor,
    draw(ctx,w,h,x,y,scale,yaw,amount,_transmit,_shoulder,_elbow,_head,pitch = 0, eyeCharge = 0, animationTime = -1, pulseTime = -1, zoom = 1, charge = 0, lens = null) {
      const {width,height}=ctx.canvas;
      if(renderer.domElement.width!==width || renderer.domElement.height!==height || camera.right!==w/2 || camera.top!==h/2) {
        renderer.setSize(width,height,false);
        Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
        camera.updateProjectionMatrix();
      }
      model.scale.setScalar(this.sceneScale(w,scale,zoom)*17.4);
      camera.position.z=Math.max(2000,model.scale.x);
      if(camera.far!==camera.position.z*2) {
        camera.far=camera.position.z*2;
        camera.updateProjectionMatrix();
      }
      model.rotation.set(.24 + pitch,yaw,0,'XYZ');
      model.position.set(x-w/2,h/2-y+scale,0);
      funnel.scale.setScalar(scale*zoom*(.55+.11*charge)/model.scale.x);
      coneTip.value.copy(target).applyQuaternion(model.quaternion).multiplyScalar(model.scale.x).add(model.position);
      coneTip.value.z=funnel.scale.x*model.scale.x;
      coneAxis.value.set(0,1,0).applyQuaternion(model.quaternion);
      aura.material.opacity=.40+.36*charge;
      reach.value=amount;
      updateHead();
      lamps.visible=radiant.value=optics[optic]==="sphere";
      eyeContact.value = eyeCharge;
      animationClock.value = animationTime;
      contactAge.value = pulseTime;
      updateSky(animationTime);
      moveInhabitants(animationTime);
      orbitSatellites(animationTime);
      trackSatellites(listen(ctx,w,h,animationTime,lens));
      flyLaunch(animationTime,w,h);
      updateWeather(animationTime);
      updateWater(animationTime);
      drawDrops(animationTime);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
      if (!lamps.visible && Math.cos(yaw+.56)>0) drawEyeGlow(ctx,w,h);
      survey?.draw(ctx,animationTime,w,h,satellites,camera);
      const contact=target.clone().applyMatrix4(model.matrixWorld);
      return [w/2+contact.x,h/2-contact.y];
    }
  };
})();

// The Magician's own seated reconstruction. Coordinates are in Y-up capture space.
function makeMagician(body,T,decode,state) {
  const raw=new Int16Array(decode(body.pos));
  const contact=new Float32Array(raw.length),rest=new Float32Array(raw.length);
  // Continuous axial weights taper the twist into the collar. The jaw
  // and skull move as one while the outer collar remains planted.
  const skull=new Uint16Array(decode(body.neckWeights));
  // Scale about the planted fingertip so the table contact stays fixed.
  // The raised tip, neck and eye anchors all use the same capture transform.
  const size=.65;
  const planted=new T.Vector3(.175,-.092,-.033);
  const origin=new T.Vector3(.018,-.026,-.185).sub(planted)
    .multiplyScalar(size/.74).add(planted);
  const fit=p=>p.multiplyScalar(size).add(origin);
  const neck=fit(new T.Vector3(.002,.326,-.067));
  const gaze=new T.Quaternion().setFromEuler(new T.Euler(.21,-.68,0,'YXZ'));
  const eyes=[-1,1].map(side=>fit(new T.Vector3(.002+.0293*side,.403,.032)));
  const tip=new T.Vector3(0,-1,0);
  const pivot=new T.Vector3(-.336,-.067,-.024),axis=new T.Vector3(0,0,1);
  const v=new T.Vector3(),p=new T.Vector3();
  const smooth=T.MathUtils.smoothstep;
  // Hinge the planted forearm as a unit. The fingertip grazes both the
  // coarse ground and its subdivided surface at (.175, -.092, -.033).
  const plantedElbow=new T.Vector3(.391,-.047,.02);
  const hinge=new T.Vector3(-.74,0,-.673).normalize();
  for(let i=0,j=0;j<raw.length;i++,j+=3){
    v.fromArray(raw,j).multiplyScalar(1/60000);
    const {x,y,z}=v;
    // Separate the returning forearm from the upper arm by depth at the elbow.
    // In this lateral slice the knee ends at y=-.201 and the elbow starts at -.124.
    const weight=y < -.16 ? 0 : (1-smooth(x,-.323,-.258))*smooth(z+.36*(y+.066),-.068,.055);
    // Ease the chest and deltoids into the existing waist and collar.
    // Depth separates the raised hand from the shoulder behind it.
    const torso=smooth(y,-.105,.085)*(1-smooth(y,.19,.30))
      *(1-smooth(z,.045,.112))*(1-weight);
    v.x-=.105*x*torso;
    v.z-=.14*(z+.12)*torso;
    if(x>.19 && y>-.17 && y<.075) {
      const forearm=smooth(z+.62*(.391-x),-.025,.107)
        *smooth(z,-.05,.026)*(1-smooth(y,-.012,.075));
      v.sub(plantedElbow).applyAxisAngle(hinge,.295*forearm).add(plantedElbow);
    }
    function bend(angle) {
      p.copy(v).sub(pivot).applyAxisAngle(axis,angle*weight).add(pivot);
      return fit(p);
    }
    bend(.41).toArray(rest,j);
    bend(-.21).toArray(contact,j);
    if(x<-.36 && p.y>tip.y)tip.copy(p);
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(new Uint32Array(decode(body.ind)),1));
  geo.setAttribute('position',new T.BufferAttribute(contact,3));
  geo.setAttribute('skull',new T.BufferAttribute(skull,1,true));
  geo.computeVertexNormals();
  geo.setAttribute('extendedNormal',geo.attributes.normal.clone());
  geo.setAttribute('reached',geo.attributes.position);
  geo.setAttribute('position',new T.BufferAttribute(rest,3));
  geo.computeVertexNormals();
  const material=new T.ShaderMaterial({
    uniforms:{bodyOrigin:{value:origin},bodySize:{value:size},eyeContact:state.eyeContact,reach:state.reach,neck:{value:state.neck},headPose:{value:state.headPose}},
    vertexShader:`
      uniform float reach;
      uniform vec3 neck;
      uniform vec4 headPose;
      uniform vec3 bodyOrigin;
      uniform float bodySize;
      vec3 rotateBy(vec4 q, vec3 v){
        return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
      }
      attribute vec3 reached, extendedNormal;
      attribute float skull;
      varying vec3 n,localHead;
      void main(){
        vec3 p=mix(position,reached,reach);
        localHead=((position-bodyOrigin)/bodySize-vec3(.002,.362,-.048))/.302;
        vec3 norm=mix(normal,extendedNormal,reach);
        // Interpolate rotations, preserving neck volume through the turn.
        vec4 q=normalize(mix(vec4(0.,0.,0.,1.),headPose,skull));
        n=normalMatrix*rotateBy(q,norm);
        p=neck+rotateBy(q,p-neck);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
varying vec3 n,localHead; uniform float eyeContact; const float jade=0.;
float ink(vec2 uv,float stroke){
 vec2 w=max(fwidth(uv),vec2(.0001));
 vec2 d=abs(fract(uv+.5)-.5)/w;
 return (1.-smoothstep(0.,stroke,min(d.x,d.y)))*(1.-smoothstep(.35,1.25,max(w.x,w.y)));
}
float rnd(vec2 v){return fract(sin(dot(v,vec2(43.7,715.9)))*7207.314);}
void main(){vec3 p=localHead;
 vec3 N=normalize(n);
 float edge=pow(1.-abs(N.z),2.);
 float rim=max(0.,dot(N,normalize(vec3(.74,.54,-.1))));
 float key=max(0.,dot(N,normalize(vec3(-.6,.75,.18))));
 vec3 c=vec3(.008,.018,.037)+vec3(.035,.10,.20)*key+vec3(.09,.29,.66)*pow(key,6.)+vec3(.62,.86,1.)*pow(key,42.);
 c+=vec3(.23,.39,.65)*pow(rim,18.);
 c+=edge*mix(vec3(.1,.65,1.),vec3(1.3,.48,.13),smoothstep(-.35,.45,N.x));
 float face=smoothstep(-.48,-.212,p.y);
 vec3 cyan=mix(vec3(.21,.79,1.),vec3(1.,.19,.69),eyeContact);
 if(jade>.5)c=vec3(.008,.026,.011)+cyan*(.35*edge+.10*pow(key,6.)+.16*pow(rim,16.));
 if(face>.001){
  float x=abs(p.x);
  float a=atan(p.x,p.z+.036);
  float y=p.y-.018*exp(-150.*pow(abs(x-.11),2.))*sin(12.*(p.y-.02));
  vec2 uv=vec2(a*4.45634,8.7*y+atan(y-.12)*1.9);
  vec2 cell=abs(fract(uv)-.5);
  float seed=rnd(floor(uv));
  float grid=ink(uv*3.,.78)*.33+ink(uv,1.)*.36;
  float panel=1.-smoothstep(.38,.46,max(cell.x,cell.y));
  float circuit=panel*step(.45,seed)*(.21*ink(uv*11.,.54)+.24*ink(uv*vec2(5.,2.),.88));
  circuit+=.38*step(.45,seed)*(1.-smoothstep(.008,.033,abs(max(cell.x,cell.y)-.407)));
  float plate=smoothstep(.17,.3,x+.19*max(0.,-p.z))+smoothstep(.215,.31,p.y)+1.-smoothstep(-.01,.19,p.z);
  float mask=face*mix(.095*min(1.,plate),.72,jade)*(.52+edge+.35*key);
  c+=cyan*(grid+circuit)*mask;
  // The emissive region follows both eyelids on the actual face.
  float u=(x-.097)/.053;
  float r=max(0.,1.-u*u);
  float v=p.y-.131-.002*u;
  float upper=.026*pow(r,.84),lower=-.012*pow(r,.71);
  float lid=min(min(upper-v,v-lower),.053-abs(.053*u));
  float softness=clamp(fwidth(lid)*.65,.0015,.008);
  float iris=smoothstep(-softness-.001,softness+.004,lid);
  float falloff=exp(-145.*max(0.,-lid));
  c+=smoothstep(.18,.222,p.z)*((cyan*.52+vec3(.33))*iris+cyan*.27*falloff+vec3(.24)*iris*exp(-2.*u*u));
 }
 gl_FragColor=vec4(c,1.);
}`
  });
  return {mesh:new T.Mesh(geo,material),neck,eyes,tip,gaze};
}

document.dispatchEvent(new Event("figure-ready"));

// A parent face has three shared edge samples. Adjacent faces use identical
// heights and scan coordinates so the surface stays closed while resolving.
function adaptiveSurface(layers,decode) {
  const positions=[],colors=[],corners=[],levels=[],masks=[];
  const samples=[];
  for(const layer of layers) {
    const p=new Int16Array(decode(layer.pos)), rgb=new Uint8Array(decode(layer.color));
    const faces=new Uint16Array(decode(layer.tri)), heights=new Int16Array(decode(layer.delta));
    const basis=[[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5]];
    for(let i=0;i<faces.length;i+=3) {
      const top=i<heights.length;
      const indices=top ? [0,3,5,3,1,4,5,4,2,3,4,5] : [0,1,2];
      for(const k of indices) {
        const a=3*faces[i+k%3], b=k<3 ? a : 3*faces[i+(k+1)%3];
        for(let j=0;j<3;j++) {
          positions.push((p[a+j]+p[b+j])/64000);
          colors.push((rgb[a+j]+rgb[b+j])/510);
        }
        masks.push(top ? 1 : 0);
        corners.push(...basis[k]);
        if(top) samples.push(levels.length);
        // Preserve the supporting facet under the planted fingertip
        // as scans add relief around it. Shared midpoints stay coincident.
        const dx=(p[a]+p[b])/64000-.184, dz=(p[a+2]+p[b+2])/64000+.03;
        const relief=THREE.MathUtils.smoothstep(Math.hypot(dx,dz),.019,.039);
        levels.push(k<3 ? 0 : relief*heights[i+k-3]/32000,0,0);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  for(const [name,values] of Object.entries({position:positions,pigment:colors,corner:corners,refinement:levels}))
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(values,3));
  const count=positions.length/3;
  geometry.setAttribute('terrain',new THREE.BufferAttribute(new Uint8Array(masks),1));
  geometry.setAttribute('socket',new THREE.BufferAttribute(new Uint8Array(count),1));
  const refinement=geometry.attributes.refinement.setUsage(THREE.DynamicDrawUsage);
  const data=refinement.array, points=geometry.attributes.position.array;
  function observe(lower,target,pixels) {
    for(const i of samples) {
      data[i+1]=data[i+2];
      if ((points[i+1]<-.22)!==lower || data[i+2]>=2) continue;
      const x=points[i], z=points[i+2];
      const distance=Math.hypot(x-target.x,z-target.z);
      if(distance>.099) continue;
      const offset=4*(64+Math.round(x/.009)+128*((lower?160:32)+Math.round(z/.009)));
      const confidence=Math.max(pixels[offset],pixels[offset+1])/255;
      const falloff=1-THREE.MathUtils.smoothstep(distance,.068,.099);
      data[i+2]=Math.min(2,data[i+2]+falloff*(.55+.6*confidence));
    }
    refinement.needsUpdate=true;
  }
  return {geometry,observe};
}
