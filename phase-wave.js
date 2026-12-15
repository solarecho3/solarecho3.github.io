// Transcendence uses the same punctured-square fields as Phase Portraits.
// The interpolations and standing waves are visual additions.
function phaseWave(renderer) {
  const T=THREE, scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
  camera.position.z=5;
  const N=160, W=N+1, count=W*W;
  const xy=new Float32Array(3*count),faces=[],valid=new Uint8Array(count);
  for(let i=0;i<count;i++){
    const u=2*(i%W)/N-1,v=2*Math.floor(i/W)/N-1;
    xy[3*i]=u; xy[3*i+1]=v;
    valid[i]=Math.hypot(u,v)>=.022;
    if(i%W && i>=W){
      const a=i-W-1,b=i-W,c=i-1;
      if(valid[a]&&valid[b]&&valid[c]) faces.push(a,b,c);
      if(valid[b]&&valid[c]&&valid[i]) faces.push(b,i,c);
    }
  }
  const grid=new T.BufferGeometry();
  grid.setAttribute("position",new T.BufferAttribute(xy,3));
  grid.setIndex(faces);
  const fields=new Map();
  function sample(n) {
    if(fields.has(n)) return fields.get(n);
    const field=Portrait.field(n),values=new Float32Array(count);
    let peak=0;
    for(let i=0;i<count;i++){
      const v=field(xy[3*i],xy[3*i+1]);
      if(Number.isFinite(v)) peak=Math.max(peak,Math.abs(v));
      values[i]=valid[i]?v:0;
    }
    for(let i=0;i<count;i++) values[i]/=peak;
    const attr=new T.BufferAttribute(values,1);
    fields.set(n,attr);
    return attr;
  }
  const uniforms={mixing:{value:0},clock:{value:0},presence:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:true,extensions:{derivatives:true},
    vertexShader:`
      attribute float first,second;
      uniform float mixing,clock;
      varying vec3 coord;
      varying float level;
      void main(){
        vec2 p=position.xy;
        float phi=mix(first,second,mixing);
        float r=length(p);
        float a=atan(p.y,p.x);
        float t=clock*3.14;
        float modes=sin(9.42*r-t)+.55*sin(15.7*r-2.*t)*cos(3.*a)
                    +.31*cos(12.57*p.x+3.*t)*sin(12.57*p.y)+.16*sin(25.*r-5.*t);
        level=phi+.018*modes;
        coord=vec3(p,.59*level);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(coord,1.);
      }`,
    fragmentShader:`
      uniform float clock,presence;
      varying vec3 coord;
      varying float level;
      float line(float x,float width){
        return 1.-smoothstep(0.,width,abs(x)/max(.00001,fwidth(x)));
      }
      void main(){
        vec3 normal=normalize(cross(dFdx(coord),dFdy(coord)));
        float light=.48+.52*abs(dot(normal,normalize(vec3(-.45,.6,.7))));
        vec3 tint=mix(vec3(.09,.68,1.),vec3(1.,.18,.46),smoothstep(-.18,.18,level));
        float bands=level*19.;
        float dw=max(.001,fwidth(bands));
        float iso=(1.-smoothstep(0.,1.16,abs(fract(bands+.5)-.5)/dw))*(1.-smoothstep(.18,.75,dw));
        vec2 grid=coord.xy*20.;
        vec2 marks=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.00001));
        float mesh=1.-smoothstep(0.,1.,min(marks.x,marks.y));
        float edge=line(1.-max(abs(coord.x),abs(coord.y)),1.65);
        float crest=pow(.5+.5*cos(17.*level-clock*3.14),9.);
        vec3 col=vec3(.008,.016,.059)+tint*(.06+.25*abs(level))*light;
        col+=tint*(.47+.31*abs(level)+.5*crest)*iso;
        col+=vec3(.13,.25,.32)*mesh*.63+vec3(.36,.67,.81)*edge;
        col+=vec3(.09,.21,.24)*max(line(coord.x,1.),line(coord.y,1.));
        col+=vec3(1.,.82,.38)*line(level,1.45);
        gl_FragColor=vec4(col,presence);
      }`
  });
  const sheet=new T.Mesh(grid,material);
  scene.add(sheet);
  let order=0;
  return (age,w,h)=>{
    const presence=ease((age-7.1)/2.3)*(1-ease((age-22.7)/2.3));
    if(!presence) return;
    const progress=Math.min(12,Math.max(0,age-10));
    const n=1+Math.floor(progress);
    if(n!==order){
      grid.setAttribute("first",sample(n));
      grid.setAttribute("second",sample(Math.min(n+1,13)));
      order=n;
    }
    uniforms.mixing.value=ease(progress-Math.floor(progress));
    uniforms.clock.value=age-7;
    uniforms.presence.value=presence;
    const aspect=w/h, extent=1.49;
    camera.right=extent*Math.max(1,aspect);
    camera.top=extent*Math.max(1,1/aspect);
    camera.left=-camera.right; camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    sheet.rotation.set(-.78+.16*Math.sin(age*.63),0,.29*(age-10)-.36,"XYZ");
    sheet.scale.setScalar(.22+.78*presence);
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(scene,camera);
    renderer.autoClear=true;
  };
}
