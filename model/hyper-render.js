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
  const singularityColor = "#ff62dd";
  const material = new THREE.ShaderMaterial({
    extensions:{derivatives:true},uniforms:{reach,eyeContact,signalTime,singularityTint:{value:new THREE.Color(singularityColor)}},side:THREE.DoubleSide,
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
      uniform float eyeContact, signalTime;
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
        surface = mix(surface,eyeTint * emission,socketLight);
        surface += eyeTint * socketMask * (.06 + .19 * eyeContact);
        gl_FragColor=vec4(surface,1.);
      }`
  });
  const model=new THREE.Mesh(triangles,material);
  scene.add(model);
  const unitBox = new THREE.BoxGeometry(1,1,1);
  const smallSphere = new THREE.SphereGeometry(.5,8,5);
  const shell = new THREE.MeshBasicMaterial({color:0xb8d4cb});
  const shadow = new THREE.MeshBasicMaterial({color:0x385367});
  const marker = new THREE.MeshBasicMaterial({color:0xffd689});
  const lamp = new THREE.MeshBasicMaterial({color:0xc8f7ff});
  function part(parent, x,y,z, width,height,length, material, shape = unitBox) {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x,y,z);
    mesh.scale.set(width,height,length);
    parent.add(mesh);
    return mesh;
  }
  function makeWalker(root) {
    const torso = part(root,0,.010,0,.006,.008,.004,shell);
    const head = part(root,0,.0165,0,.0048,.0048,.0048,marker,smallSphere);
    const limbs = [-1,1].flatMap(side => {
      const leg = new THREE.Group();
      const arm = new THREE.Group();
      leg.position.set(side*.0018,.0075,0);
      arm.position.set(side*.0036,.013,0);
      root.add(leg,arm);
      part(leg,0,-.0033,0,.0018,.007,.0025,shell);
      part(arm,0,-.003,0,.0015,.006,.002,shadow);
      return [leg,arm];
    });
    return (time, moving) => {
      const stride = moving ? Math.sin(time*12) : 0;
      limbs.forEach((limb,index) => {
        limb.rotation.x = stride * (index===0 || index===3 ? .65 : -.65);
      });
      torso.position.y = .010 + .0007*Math.abs(stride);
      head.position.y = torso.position.y + .0065;
    };
  }
  function makeRover(root) {
    part(root,0,.005,0,.013,.005,.021,shell);
    part(root,0,.009,.001,.011,.005,.009,shadow);
    for (const side of [-1,1]) {
      part(root,side*.006,.003,0,.004,.006,.022,shadow);
      part(root,side*.004,.006,.011,.002,.002,.001,marker);
    }
    return () => {};
  }
  function makeDrone(root) {
    part(root,0,0,0,.010,.004,.006,shell);
    part(root,0,-.003,.003,.003,.002,.003,lamp);
    part(root,0,0,0,.025,.0015,.002,shadow);
    const rotors = [-1,1].map(side => {
      const pivot = new THREE.Group();
      pivot.position.set(side*.011,.002,0);
      root.add(pivot);
      part(pivot,0,0,0,.012,.001,.002,shell);
      return pivot;
    });
    return time => rotors.forEach((rotor,index) => {
      rotor.rotation.y = time * (index ? -19 : 19);
    });
  }
  const speeds = {walker:.021, rover:.039, drone:.047};
  const builders = {walker:makeWalker, rover:makeRover, drone:makeDrone};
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
      const position = ((phase + clock * speeds[kind]) % 1) * route.length;
      const index = Math.floor(position);
      const here = route[index], next = route[(index + 1) % route.length];
      root.position.copy(here).lerp(next,position-index);
      root.position.y += kind === "drone" ? .032 + .004*Math.sin(clock*2 + phase*6) : .0018;
      root.rotation.y = Math.atan2(next.x-here.x,next.z-here.z);
      animate(clock + phase*10,moving);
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
    singularityColor,
    draw(ctx,w,h,x,y,scale,yaw,amount,_transmit,_shoulder,_elbow,_head,pitch = 0, eyeCharge = 0, terrainSignalTime = -1) {
      if(renderer.domElement.width!==w || renderer.domElement.height!==h) {
        renderer.setSize(w,h,false);
        Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
        camera.updateProjectionMatrix();
      }
      model.scale.setScalar(Math.min(scale*17.4,w*.92));
      model.rotation.set(.24 + pitch,yaw,0,'YXZ');
      model.position.set(x-w/2,h/2-y+scale,0);
      reach.value=amount;
      eyeContact.value = eyeCharge;
      signalTime.value = terrainSignalTime;
      moveInhabitants(terrainSignalTime);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
      drawEyeGlow(ctx,w,h);
      const contact=target.clone().applyMatrix4(model.matrixWorld);
      return [w/2+contact.x,h/2-contact.y];
    }
  };
})();
