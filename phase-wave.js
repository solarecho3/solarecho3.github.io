// Transcendence uses the same punctured-square fields as Phase Portraits.
// The interpolations and standing waves are visual additions.
function phaseWave(renderer,texture) {
  const T=THREE, scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
  camera.position.z=5;
  const N=320, W=N+1, count=W*W;
  const xy=new Float32Array(3*count),faces=[],valid=new Uint8Array(count);
  // Sample beyond the original square for overscan, concentrating vertices
  // near the puncture where higher-order contours change most quickly.
  const axis=x=>x*(.52+1.08*Math.abs(x));
  for(let i=0;i<count;i++){
    const u=axis(2*(i%W)/N-1),v=axis(2*Math.floor(i/W)/N-1);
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
  // Amortize the field derivatives over several frames before each morph.
  function* calculate(n) {
    const F=Portrait.field(n),values=new Float32Array(2*count);
    let peak=0,min=Infinity,max=-Infinity;
    for(let i=0;i<count;i++){
      const x=xy[3*i],y=xy[3*i+1],v=F(x,y);
      if(Number.isFinite(v) && Math.max(Math.abs(x),Math.abs(y))<=1) peak=Math.max(peak,Math.abs(v));
      values[2*i]=valid[i]?v:0;
      if(i%8192===8191) yield;
    }
    for(let i=0;i<count;i++){
      if(!valid[i]) continue;
      const x=xy[3*i],y=xy[3*i+1];
      const energy=Portrait.logEnergy(F,x,y,peak,values[2*i]/peak);
      values[2*i]=energy;
      if(Math.max(Math.abs(x),Math.abs(y))<=1){
        min=Math.min(min,energy);max=Math.max(max,energy);
      }
      if(i%2048===2047) yield;
    }
    for(let i=0;i<count;i++) values[2*i+1]=.85*(values[2*i]-min)/(max-min)-.17;
    fields.set(n,new T.BufferAttribute(values,2));
  }
  const jobs=Array.from({length:13},(_,i)=>calculate(i+1));
  let nextJob=0;
  function prepare(){
    const end=performance.now()+5;
    while(nextJob<jobs.length && performance.now()<end){
      if(jobs[nextJob].next().done) nextJob++;
    }
    if(nextJob<jobs.length) setTimeout(prepare,5);
  }
  setTimeout(prepare,0);
  function sample(n){
    while(!fields.has(n) && !jobs[n-1].next().done) { /* finish on demand */ }
    return fields.get(n);
  }
  const uniforms={mixing:{value:0},clock:{value:0},presence:{value:0},image:{value:texture}};
  // The fragments of the page and the final mesh share a single displacement.
  const deform=`
      uniform float presence;
      varying vec2 pageUV;
      attribute vec2 first,second;
      uniform float mixing,clock;
      varying vec3 coord;
      varying float level;
      void main(){
        vec2 p=position.xy;
        pageUV=p*.5+.5;
        vec2 energy=mix(first,second,mixing);
        float r=length(p);
        float a=atan(p.y,p.x);
        float t=clock*3.14;
        float modes=sin(9.42*r-t)+.55*sin(15.7*r-2.*t)*cos(3.*a)
                    +.31*cos(12.57*p.x+3.*t)*sin(12.57*p.y)+.16*sin(25.*r-5.*t);
        level=energy.x;
        coord=vec3(p,energy.y+.011*modes);
        vec4 sheet=projectionMatrix*modelViewMatrix*vec4(coord,1.);
        gl_Position=mix(vec4(p,0.,1.),sheet,presence);
  `;
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,depthWrite:true,extensions:{derivatives:true},
    vertexShader:deform+'}',
    fragmentShader:`
      uniform float clock,presence;
      uniform sampler2D image;
      varying vec2 pageUV;
      varying vec3 coord;
      varying float level;
      float line(float x,float width){
        return 1.-smoothstep(0.,width,abs(x)/max(.00001,fwidth(x)));
      }
      void main(){
        vec3 normal=normalize(cross(dFdx(coord),dFdy(coord)));
        float light=.48+.52*abs(dot(normal,normalize(vec3(-.45,.6,.7))));
        vec3 tint=mix(vec3(.09,.68,1.),vec3(1.,.18,.46),smoothstep(-.18,.18,tanh(1.65*level-.65)));
        float bands=level*9.;
        float dw=max(.001,fwidth(bands));
        float iso=(1.-smoothstep(0.,1.16,abs(fract(bands+.5)-.5)/dw))*(1.-smoothstep(.18,.75,dw));
        vec2 grid=coord.xy*20.;
        vec2 marks=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.00001));
        float mesh=1.-smoothstep(0.,1.,min(marks.x,marks.y));

        float crest=pow(.5+.5*cos(17.*level-clock*3.14),9.);
        vec3 col=vec3(.008,.016,.059)+tint*(.06+.25*abs(tanh(1.65*level-.65)))*light;
        col+=tint*(.47+.31*abs(tanh(1.65*level-.65))+.5*crest)*iso;
        col+=vec3(.13,.25,.32)*mesh*.63;
        col+=vec3(.09,.21,.24)*max(line(coord.x,1.),line(coord.y,1.));
        col+=vec3(1.,.82,.38)*line(level-.64,1.45);
        float border=smoothstep(1.,1.12,max(abs(coord.x),abs(coord.y)));
        vec3 page=mix(texture2D(image,pageUV).rgb,vec3(.006,.016,.035),border);
        float dissolve=smoothstep(.04,.39,presence);
        float weave=smoothstep(.39,.93,presence);
        vec3 base=mix(page,vec3(.006,.016,.035),dissolve);
        gl_FragColor=vec4(mix(base,col,weave),1.);
      }`
  });
  const sheet=new T.Mesh(grid,material);
  scene.add(sheet);
  const samples=new T.BufferGeometry();
  samples.setAttribute("position",grid.attributes.position);
  const motes=new T.Points(samples,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:deform+`
      float seed=fract(sin(dot(position.xy,vec2(113.4,319.7)))*32761.);
      float lift=sin(3.14159265*presence);
      float drift=lift*lift*.077*seed;
      gl_Position.xy+=drift*vec2(cos(7.*a+t+seed*6.),sin(4.*a-t+seed*6.));
      gl_Position.z-=.004+drift;
      gl_PointSize=1.6+2.2*seed*lift;
    }`,
    fragmentShader:`
      uniform float presence;
      uniform sampler2D image;
      varying vec2 pageUV;
      varying float level;
      void main(){
        float glow=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        vec3 c=texture2D(image,pageUV).rgb*(1.-smoothstep(.5,.56,max(abs(pageUV.x-.5),abs(pageUV.y-.5))));
        vec3 ink=mix(vec3(.09,.68,1.),vec3(1.,.18,.46),smoothstep(-.18,.18,tanh(1.65*level-.65)));
        float gain=smoothstep(.01,.27,presence)*(1.-smoothstep(.66,1.,presence));
        gl_FragColor=vec4(2.1*c+ink*(.14+.38*presence),gain*glow);
      }`
  }));
  scene.add(motes);
  let order=0;
  return (age,w,h,presence)=>{
    const progress=Math.min(12,Math.max(0,age-10));
    const n=1+Math.floor(progress);
    if(n!==order){
      grid.setAttribute("first",sample(n));
      grid.setAttribute("second",sample(Math.min(n+1,13)));
      samples.setAttribute("first",grid.attributes.first);
      samples.setAttribute("second",grid.attributes.second);
      order=n;
    }
    uniforms.mixing.value=ease(progress-Math.floor(progress));
    uniforms.clock.value=age-7;
    uniforms.presence.value=presence;
    // Move the camera inside the square so its contours run past the frame.
    const aspect=w/h;
    camera.right=Math.min(.78,.57*aspect);
    camera.top=camera.right/aspect;
    camera.left=-camera.right; camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    sheet.rotation.set(-.59+.12*Math.sin(age*.63),0,.32*Math.sin(.38*age),"XYZ");
    motes.rotation.copy(sheet.rotation);
    motes.visible=presence<1;
    renderer.render(scene,camera);
  };
}
