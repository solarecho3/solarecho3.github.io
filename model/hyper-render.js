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
  const reach = {value:0};
  const eyeContact = {value:0};
  const singularityColor = "#ff62dd";
  const material = new THREE.ShaderMaterial({
    extensions:{derivatives:true},uniforms:{reach,eyeContact,singularityTint:{value:new THREE.Color(singularityColor)}},side:THREE.DoubleSide,
    vertexShader:`attribute vec3 reached, pigment, corner;
      attribute float socket;
      uniform float reach;
      varying float socketMask;
      varying vec3 tint, edge;
      void main(){
        tint=pigment; edge=corner;
        socketMask=socket;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,reached,reach),1.);
      }`,
    fragmentShader:`varying vec3 tint, edge;
      varying float socketMask;
      uniform float eyeContact;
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
        float emission = mix(.42,1.,eyeContact);
        surface = mix(surface,eyeTint * emission,socketLight);
        surface += eyeTint * socketMask * (.035 + .13 * eyeContact);
        gl_FragColor=vec4(surface,1.);
      }`
  });
  const model=new THREE.Mesh(triangles,material);
  scene.add(model);
  const [a,b,c]=hyperModel.target;
  const target=new THREE.Vector3(a,c,-b);
  const eyeCenters = (hyperModel.eyeCenters ?? []).map(([x,y,z]) => new THREE.Vector3(x,z,-y));
  const eyePosition = new THREE.Vector3();
  const idleTint = new THREE.Color("#45b8ff");
  const contactTint = new THREE.Color(singularityColor);
  const glowTint = new THREE.Color();
  function drawEyeGlow(ctx, width, height) {
    const intensity = eyeContact.value;
    const radius = Math.max(1.5, model.scale.x * (.008 + .009 * intensity));
    const color = "#" + glowTint.copy(idleTint).lerp(contactTint, intensity).getHexString();
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const center of eyeCenters) {
      eyePosition.copy(center).applyMatrix4(model.matrixWorld);
      ctx.save();
      ctx.translate(width/2 + eyePosition.x, height/2 - eyePosition.y);
      ctx.scale(1,.66);
      const glow = ctx.createRadialGradient(0,0,0,0,0,radius);
      glow.addColorStop(0,color + (intensity > .6 ? "ff" : "bf"));
      glow.addColorStop(.33,color + (intensity > .6 ? "a8" : "66"));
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
    draw(ctx,w,h,x,y,scale,yaw,amount,_transmit,_shoulder,_elbow,_head,pitch = 0, contactEnabled = false) {
      if(renderer.domElement.width!==w || renderer.domElement.height!==h) {
        renderer.setSize(w,h,false);
        Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
        camera.updateProjectionMatrix();
      }
      model.scale.setScalar(Math.min(scale*17.4,w*.92));
      model.rotation.set(.24 + pitch,yaw,0,'YXZ');
      model.position.set(x-w/2,h/2-y+scale,0);
      reach.value=amount;
      const contactBlend = contactEnabled ? Math.max(0, Math.min(1, (amount - .96) / .04)) : 0;
      eyeContact.value = contactBlend * contactBlend * (3 - 2 * contactBlend);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
      drawEyeGlow(ctx,w,h);
      const contact=target.clone().applyMatrix4(model.matrixWorld);
      return [w/2+contact.x,h/2-contact.y];
    }
  };
})();
