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
  // Each triangle needs its own edge coordinates for hidden-line rendering.
  const triangles = geometry.toNonIndexed();
  const corners = new Uint8Array(triangles.attributes.position.count * 3);
  for (let i=0; i<corners.length; i+=9) {
    corners[i]=corners[i+4]=corners[i+8]=1;
  }
  triangles.setAttribute('corner', new THREE.BufferAttribute(corners,3));
  const reach = {value:0};
  const material = new THREE.ShaderMaterial({
    extensions:{derivatives:true},uniforms:{reach},side:THREE.DoubleSide,
    vertexShader:`attribute vec3 reached, pigment, corner;
      uniform float reach;
      varying vec3 tint, edge;
      void main(){
        tint=pigment; edge=corner;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,reached,reach),1.);
      }`,
    fragmentShader:`varying vec3 tint, edge;
      void main(){
        vec3 width=max(fwidth(edge),vec3(.00001));
        vec3 pixels=edge/width;
        float nearest=min(pixels.x,min(pixels.y,pixels.z));
        float ink=1.-smoothstep(.05,.9,nearest);
        float density=max(width.x,max(width.y,width.z));
        ink*=1./(1.+density*1.5);
        gl_FragColor=vec4(mix(vec3(.009,.026,.044),tint,ink),1.);
      }`
  });
  const model=new THREE.Mesh(triangles,material);
  scene.add(model);
  const [a,b,c]=hyperModel.target;
  const target=new THREE.Vector3(a,c,-b);
  return {
    fixedContact:true,
    draw(ctx,w,h,x,y,scale,yaw,amount,_transmit,_shoulder,_elbow,_head,pitch = 0) {
      if(renderer.domElement.width!==w || renderer.domElement.height!==h) {
        renderer.setSize(w,h,false);
        Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
        camera.updateProjectionMatrix();
      }
      model.scale.setScalar(Math.min(scale*17.4,w*.92));
      model.rotation.set(.24 + pitch,yaw,0,'YXZ');
      model.position.set(x-w/2,h/2-y+scale,0);
      reach.value=amount;
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
      const contact=target.clone().applyMatrix4(model.matrixWorld);
      return [w/2+contact.x,h/2-contact.y];
    }
  };
})();
