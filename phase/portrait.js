(() => {
  const $=id=>document.getElementById(id), canvas=$('plot'), T=window.THREE;
  $('info').onclick=()=>$('notes').showModal();
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}
  catch(e){$('fallback').hidden=false;return}
  const camera=new T.OrthographicCamera(-2,2,2,-2,.1,30),scene=new T.Scene();
  const root=new T.Group();scene.add(root);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduce.matches,n=1,mode=1,k=4,model,surf,mesh,trails,points,flat=false;
  let angle=-.24,tilt=.73,zoom=1,drag,clock=0,last=0;
  const uniforms={time:{value:0},level:{value:0},ham:{value:0},plan:{value:0},pixel:{value:1}};
  const shell=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute float amount;
      uniform float plan;
      varying vec3 coord;
      varying float val;
      void main(){
        val=amount;coord=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,position.z*(1.-plan),1.);
      }`,
    fragmentShader:`
      varying vec3 coord;
      varying float val;
      uniform float level,ham;
      float stroke(float x,float scale){
        float w=max(fwidth(x),.00001);
        return 1.-smoothstep(0.,scale,abs(x)/w);
      }
      void main(){
        float a=mix(val,tanh(val*1.65-.65),ham);
        vec3 ice=vec3(.11,.61,1.), rose=vec3(1.,.22,.46);
        vec3 ink=mix(ice,rose,smoothstep(-.18,.18,a));
        vec3 normal=normalize(cross(dFdx(coord),dFdy(coord)));
        float light=.48+.52*abs(dot(normal,normalize(vec3(-.45,.6,.7))));
        vec3 col=vec3(.011,.028,.064)+ink*(.045+.21*abs(a))*light;
        float bands=val*mix(19.,9.,ham);
        float dist=abs(fract(bands+.5)-.5);
        float dw=max(fwidth(bands),.001);
        float isoline=(1.-smoothstep(0.,1.12,dist/dw))*(1.-smoothstep(.18,.75,dw));
        col+=ink*isoline*(.29+.23*abs(a));
        vec2 grid=coord.xy*20.;
        vec2 marks=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.00001));
        col+=vec3(.09,.14,.19)*(1.-smoothstep(0.,.94,min(marks.x,marks.y)))*.45;
        float edge=max(abs(coord.x),abs(coord.y));
        col+=vec3(.36,.67,.81)*stroke(1.-edge,1.65);
        col+=vec3(.34,.46,.58)*max(stroke(coord.x,1.),stroke(coord.y,1.))*.42;
        float s=val-level;
        col=mix(col,vec3(1.,.84,.53),stroke(s,2.05));
        col+=vec3(.36,.14,.025)*stroke(s,9.);
        gl_FragColor=vec4(col,1.);
      }`
  });
  const flowVertex=`
    attribute float phase;
    attribute float shade;
    uniform float plan,pixel,time;
    varying float pulse,tone;
    void main(){
      tone=shade;
      pulse=phase-time*.235;
      vec4 mv=modelViewMatrix*vec4(position.xy,position.z*(1.-plan),1.);
      mv.z+=.009;
      gl_Position=projectionMatrix*mv;
      gl_PointSize=pixel*(1.+3.2*pow(fract(pulse),26.));
    }`;
  function flowMaterial(sparks){
    return new T.ShaderMaterial({uniforms,vertexShader:flowVertex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      fragmentShader:`
      varying float pulse,tone;
      void main(){
        vec3 tint=mix(vec3(.18,.77,1.),vec3(1.,.27,.46),smoothstep(-.18,.18,tone));
        float head=fract(pulse);
        float alpha=.067+.54*pow(head,6.);
        ${sparks?'alpha=pow(head,27.)*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5)));':' '}
        gl_FragColor=vec4(mix(tint,vec3(.94,1.,1.),.58*pow(head,9.)),alpha);
      }`});
  }
  const lineMat=flowMaterial(false),pointMat=flowMaterial(true);
  function remove(o){if(o){root.remove(o);o.geometry.dispose()}}
  function makeFlow(){
    remove(trails);remove(points);
    let seed=931;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const p=[],ph=[],tones=[],sp=[],sf=[],st=[];
    const step=.007;
    function trace(x,y,sign) {
      if(mode===2)return surf.contour(x,y,sign);
      const path=[];
      let lastValue;
      for(let j=0;j<105;j++){
        if(Math.max(Math.abs(x),Math.abs(y))>=1||Math.hypot(x,y)<.039)break;
        const dir=surf.tangent(x,y,k);
        if(!dir)break;
        let h=step*sign;
        const mid=surf.tangent(x+h*dir[0]/2,y+h*dir[1]/2,k);
        if(!mid||mid[0]*dir[0]+mid[1]*dir[1]<.5)break;
        const value=surf.pick(x,y);
        if(!Number.isFinite(value)||(j>0&&sign*(value-lastValue)<=0))break;
        lastValue=value;
        path.push([x,y,surf.height(value),value,sign*j*step]);
        x+=mid[0]*h;y+=mid[1]*h;
      }
      return path;
    }
    for(let i=0;i<610;i++){
      const x=random()*2-1,y=random()*2-1,offset=random();
      const path=trace(x,y,-1).reverse().slice(0,-1).concat(trace(x,y,1));
      for(let j=0;j<path.length;j++){
        const [u,v,z,t]=path[j],f=offset+path[j][4]*(.009/step);
        if(j>0){p.push(u,v,z);ph.push(f);tones.push(t)}
        if(j+1<path.length){p.push(u,v,z);ph.push(f);tones.push(t)}
        if(j%2===0){sp.push(u,v,z);sf.push(f);st.push(t)}
      }
    }
    function geom(v,f,t){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.setAttribute('phase',new T.Float32BufferAttribute(f,1));
      g.setAttribute('shade',new T.Float32BufferAttribute(t,1));
      return g;
    }
    trails=new T.LineSegments(geom(p,ph,tones),lineMat);
    points=new T.Points(geom(sp,sf,st),pointMat);
    root.add(trails,points);
  }
  function selectLevel(c){
    const input=$('level');
    input.value=c;
    c=Number(input.value);uniforms.level.value=c;
    $('value').textContent=c.toFixed(3);
    const [loops,arcs]=surf.topology(Math.fround(c));
    $('loops').textContent=loops;$('arcs').textContent=arcs;
    render();
  }
  function build(resample=true){
    if(resample)model=Portrait.sample(n);
    remove(mesh);
    const ham=mode===2;
    surf=Portrait.surface(ham?model.energy:model.phi,ham);
    uniforms.ham.value=+ham;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(surf.pos,3));
    geo.setAttribute('amount',new T.BufferAttribute(surf.scalar,1));
    geo.setIndex(surf.indices);mesh=new T.Mesh(geo,shell);root.add(mesh);
    $('number').textContent='n = '+n;$('serial').textContent=String(n).padStart(2,'0');
    $('prev').disabled=n===1;$('next').disabled=n===12;
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.mode)===mode));
    $('spin').hidden=mode!==1;
    $('law').textContent=['ẋ = ∇F','ẋ = (I + κJ) ∇F','ẋ = J ∇H'][mode];
    $('story').textContent=['Follow the steepest ascent. Each path crosses the contours at right angles in the plane.','The field rises along each path, even as it curls. Reverse κ to turn the other way.','Along each path, energy stays constant. Look for orbits around the missing center.'][mode];
    $('metric').textContent=ham?'log(1 + H)':'Field level φ';
    $('level').min=Math.floor(surf.min*1000)/1000;$('level').max=Math.ceil(surf.max*1000)/1000;
    $('loop').hidden=n!==1;
    $('zero').textContent=ham?'Midrange':'Zero set';
    $('zero').disabled=!ham&&surf.min>0;
    makeFlow();selectLevel(ham?.64:(surf.min>0?(surf.min+surf.max)/2:0));
  }
  function render(){
    if(!mesh)return;
    const aspect=canvas.clientWidth/canvas.clientHeight;
    const span=Math.max(flat?1.17:1.235,(flat?1.12:1.39)/aspect)/zoom;
    camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;
    camera.position.z=6;camera.updateProjectionMatrix();
    root.rotation.set(flat?0:-tilt,0,flat?0:angle,'XYZ');
    uniforms.plan.value=+flat;
    $('flat').textContent=flat?'Relief view':'Top view';
    renderer.render(scene,camera);
  }
  function resize(){
    const ratio=Math.min(2,devicePixelRatio);
    renderer.setPixelRatio(ratio);uniforms.pixel.value=ratio;
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);render();
  }
  function frame(t){
    if(!paused&&!document.hidden&&t-last>=30){
      clock+=Math.min(.08,(t-last)/1000);last=t;uniforms.time.value=clock;render();
    }
    if(!paused)requestAnimationFrame(frame);
  }
  function pause(b){
    const was=paused;paused=b;$('pause').textContent=paused?'Play':'Pause';
    if(was&&!paused)requestAnimationFrame(frame);
  }
  $('pause').onclick=()=>pause(!paused);reduce.addEventListener('change',e=>pause(e.matches));
  $('flat').onclick=()=>{flat=!flat;zoom=1;render()};
  $('reset').onclick=()=>{angle=-.24;tilt=.73;flat=false;zoom=1;n=1;mode=1;k=4;$('k').value=4;$('kval').textContent='4.00';build()};
  $('prev').onclick=()=>{n--;build()};$('next').onclick=()=>{n++;build()};
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=Number(b.dataset.mode);build(false)});
  $('level').oninput=e=>selectLevel(e.target.value);
  $('loop').onclick=()=>{flat=true;zoom=1;selectLevel(mode===2?.7:.99)};
  $('zero').onclick=()=>selectLevel(mode===2?(surf.min+surf.max)/2:0);
  let pending=false;
  $('k').oninput=e=>{
    k=Number(e.target.value);$('kval').textContent=k.toFixed(2);
    if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;makeFlow();render()})}
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt]};
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  canvas.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
    if(Math.hypot(dx,dy)<4)return;
    flat=false;angle=drag[2]+dx*.008;tilt=clamp(drag[3]+dy*.008,.05,1.52);render();
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{
    const start=drag;drag=null;
    if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)return;
    const r=canvas.getBoundingClientRect(),x=2*(e.clientX-r.left)/r.width-1,y=1-2*(e.clientY-r.top)/r.height;
    let u=x*camera.right,v=y*camera.top;
    if(!flat){
      const ray=new T.Raycaster();ray.setFromCamera({x,y},camera);
      const hit=ray.intersectObject(mesh)[0];if(!hit)return;
      const p=root.worldToLocal(hit.point);u=p.x;v=p.y;
    }
    if(Math.max(Math.abs(u),Math.abs(v))>1)return;
    const value=surf.pick(u,v);if(Number.isFinite(value))selectLevel(value);
  };
  canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.6,3);render()};
  canvas.onkeydown=e=>{
    if(e.key.startsWith('Arrow')){
      flat=false;angle+=.1*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
      tilt=clamp(tilt+.1*((e.key==='ArrowDown')-(e.key==='ArrowUp')),.05,1.52);
    }else if(e.key===' '){pause(!paused)}
    else if(['+','=','-'].includes(e.key))zoom=clamp(zoom*(e.key==='-'?.9:1.1),.6,3);
    else return;
    e.preventDefault();render();
  };
  resize();build();new ResizeObserver(resize).observe(canvas);
  pause(paused);if(!paused)requestAnimationFrame(frame);
})();
