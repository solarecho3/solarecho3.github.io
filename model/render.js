const cyberneticFigure = (() => {
  if (typeof THREE === "undefined" || typeof wireframeMan === "undefined") return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch {
    return null;
  }
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 4000);
  camera.position.z = 2000;
  const figure = new THREE.Group();
  scene.add(figure);
  const contact = { value: 0 };
  const transmit = { value: 0 };
  function bytes(encoded) {
    return Uint8Array.from(atob(encoded), char => char.charCodeAt(0)).buffer;
  }
  function positions(encoded) {
    return new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(encoded)), n => n / 1000), 3);
  }

  const group = wireframeMan.mesh;
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(group.index)), 1));
  geometry.setAttribute("position", positions(group.poses[0]));
  geometry.setAttribute("contactPose", positions(group.poses[1]));
  geometry.setAttribute("transmitPose", positions(group.poses[2]));
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    extensions: { derivatives: true },
    uniforms: {
      contact, transmit,
    },
    vertexShader: `
      attribute vec3 contactPose;
      attribute vec3 transmitPose;
      uniform float contact;
      uniform float transmit;
      varying vec3 local;
      varying vec3 viewPosition;
      void main() {
        local = position;
        vec3 posed = mix(mix(position, contactPose, contact), transmitPose, transmit);
        vec4 view = modelViewMatrix * vec4(posed, 1.0);
        viewPosition = view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform float transmit;
      varying vec3 local;
      varying vec3 viewPosition;
      void main() {
        vec3 n = normalize(cross(dFdx(viewPosition), dFdy(viewPosition)));
        float key = abs(dot(n, normalize(vec3(-.46, .7, .75))));
        float rim = pow(1.0 - abs(n.z), 2.0);
        float specular = pow(max(0.0, dot(n, normalize(vec3(-.27,.38,.88)))), 12.0);
        float upward = smoothstep(-4.5, 8.7, local.y);
        float hand = smoothstep(1.4, 5.05, local.x);
        vec3 alloy = mix(vec3(.15,.38,.57), vec3(.30,.62,.83), upward);
        vec3 tint = mix(alloy, vec3(.84,.33,.71), hand * (.44 + transmit * .37));
        vec3 light = tint * (.48 + .41 * key + .38 * rim);
        light += specular * vec3(.42,.57,.69);
        light += transmit * hand * vec3(.28,.06,.18);
        gl_FragColor = vec4(light, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  figure.add(mesh);

  return {
    draw(ctx, w, h, x, y, scale, rotation, charge, pulse) {
      if (renderer.domElement.width !== w || renderer.domElement.height !== h) {
        renderer.setSize(w, h, false);
        camera.left = -w / 2;
        camera.right = w / 2;
        camera.top = h / 2;
        camera.bottom = -h / 2;
        camera.updateProjectionMatrix();
      }
      contact.value = charge;
      transmit.value = pulse;
      figure.position.set(x - w / 2, h / 2 - y, 0);
      figure.scale.setScalar(scale);
      figure.rotation.y = rotation;
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement,0,0,w,h);
      const [a,b,c] = wireframeMan.touch;
      const hand = a.map((v,i) => (v + (b[i]-v)*charge) * (1-pulse) + c[i]*pulse);
      return [x + (hand[0]*Math.cos(rotation) + hand[2]*Math.sin(rotation))*scale, y - hand[1]*scale];
    },
  };
})();
