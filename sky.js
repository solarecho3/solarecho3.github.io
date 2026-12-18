// One celestial sphere for every card. Directions only, so a dolly or a
// change of orbit radius can never bring a star across the foreground.
(() => {
  const script=document.currentScript, source=new URL('media/galactic-dust.webp',script.src)
  const backdrop=script.hasAttribute('data-backdrop')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let field, failed=false
  function build(T) {
    const renderer=new T.WebGLRenderer({alpha:false,antialias:false,preserveDrawingBuffer:!backdrop})
    const scene=new T.Scene(), camera=new T.Camera(), tau=2*Math.PI
    const sky=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationX(-.12)
      .multiply(new T.Matrix4().makeRotationZ(.46)))
    const rotation=new T.Matrix4(), local=new T.Matrix3()
    let dirty=true, lastTime=-1
    const lastOrientation=new T.Quaternion()
    const dust=new T.TextureLoader().load(source.href,()=>{
      dirty=true
      if(backdrop) refresh()
      else window.dispatchEvent(new Event('sky-ready'))
    })
    dust.wrapS=T.RepeatWrapping
    const uniforms={
      mapDust:{value:dust}, frame:{value:new T.Matrix3()}, viewSize:{value:new T.Vector2()},
      lens:{value:new T.Vector4()}, focal:{value:1}, gain:{value:1}, scalePx:{value:1}, clock:{value:0}
    }
    const common=`
      uniform mat3 frame;
      uniform vec2 viewSize;
      uniform vec4 lens;
      uniform float focal,gain,scalePx,clock;
      // Shared angular coordinates keep the auroral light inside the same dust lanes.
      float shimmer(vec3 v){
        float a=dot(v,vec3(13.,22.,-9.))+.33*clock;
        float b=dot(v,vec3(-28.,17.,5.))-.55*clock;
        return .074*sin(a)+.052*sin(b+sin(a));
      }
      vec2 deflect(vec2 p){
        vec2 v=p-lens.xy;
        float k=max(0.,1.-dot(v,v)/max(1.,lens.z*lens.z));
        return v*lens.w*k*k*k;
      }`
    // The band wraps in longitude. The texture fades out before either pole.
    const gas=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 screen;void main(){
        screen=position.xy*.5;gl_Position=vec4(position.xy,0.,1.);
      }`,
      fragmentShader:common+`
        uniform sampler2D mapDust;
        varying vec2 screen;
        void main(){
          vec2 p=screen*viewSize;
          vec2 q=p;
          if(lens.w>0.) for(int i=0;i<4;i++) q=p-deflect(q);
          vec3 ray=normalize(frame*vec3(q,-focal));
          vec2 uv=vec2(atan(ray.x,-ray.z),-4.*asin(clamp(ray.y,-1.,1.)))/6.2831853+.5;
          vec3 light=texture2D(mapDust,uv).rgb;
          gl_FragColor=vec4(vec3(.010,.016,.032)+gain*light*(1.+shimmer(ray))/3.4,1.);
        }`
    }))
    gas.frustumCulled=false
    scene.add(gas)

    let seed=17071
    const random=()=> (seed=seed*16807%2147483647)/2147483647
    const normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(tau*random())
    const count=120000, points=new Float32Array(count*3), light=new Float32Array(count*4)
    let n=0
    function star(lon,lat,intensity) {
      const r=Math.cos(lat)
      points[3*n]=r*Math.sin(lon)
      points[3*n+1]=Math.sin(lat)
      points[3*n+2]=-r*Math.cos(lon)
      const flux=intensity*(.089+.23*random()**2+.82*random()**10)
      light[4*n]=flux
      light[4*n+1]=random()
      light[4*n+2]=random()*tau
      light[4*n+3]=random()<.16 ? .66+random()*1.9 : 0
      n++
    }
    // Sparse halo, thin disk, associations with several scales of density.
    while(n<44000)star(tau*random(),Math.asin(2*random()-1),1)
    while(n<82000)star(tau*random(),normal()*(.042+.15*random()),.57)
    function cluster(x,y,r,num){
      for(let j=0;j<num && n<count;j++){
        const s=r*(.14+1.45*random()**2)
        star(x+s*normal(),y+s*normal(),.29+.48*random())
      }
    }
    cluster(-.36,.14,.028,560)
    cluster(.51,-.034,.019,235)
    cluster(-.18,-.155,.016,145)
    cluster(.345,.164,.042,302)
    while(n<count)cluster(tau*random(),normal()*.145,.008+.075*random(),40+Math.floor(358*random()))
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.BufferAttribute(points,3))
    geom.setAttribute('lightData',new T.BufferAttribute(light,4))
    const stars=new T.Points(geom,new T.ShaderMaterial({
      uniforms,transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,
      vertexShader:common+`
        attribute vec4 lightData;
        varying vec3 colorStar;
        void main(){
          vec3 d=position*frame;
          if(d.z>=-.001){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
          vec2 p=d.xy*(-focal/d.z);
          p+=deflect(p);
          gl_Position=vec4(2.*p/viewSize,0.,1.);
          float f=lightData.x;
          float phase=clock*lightData.w+lightData.z;
          float pulse=1.+step(.01,lightData.w)*(.31*sin(phase)+.17*sin(2.31*phase));
          // Only occasional bright points bloom. Neither the centroid nor the field drifts.
          float glint=pow(max(0.,sin(.51*phase+1.4)*cos(1.31*phase)),8.)
                      *smoothstep(.32,.80,f)*step(.01,lightData.w);
          pulse*=1.+.53*glint+shimmer(position)*(1.-smoothstep(.04,.32,abs(position.y)));
          float temp=lightData.y;
          vec3 tint=mix(vec3(.51,.70,1.),vec3(.96,.95,1.),smoothstep(.0,.6,temp));
          tint=mix(tint,vec3(1.,.68,.40),smoothstep(.66,1.,temp));
          gl_PointSize=max(2.,scalePx*(2.35+3.75*f*f+2.2*glint));
          colorStar=tint*f*pulse*gain;
        }`,
      fragmentShader:`
        varying vec3 colorStar;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float r=dot(p,p);
          gl_FragColor=vec4(colorStar*(1.16*exp(-34.*r)+.095*exp(-11.*r)),1.);
        }`
    }))
    stars.frustumCulled=false
    scene.add(stars)
    const cv=renderer.domElement
    cv.addEventListener('webglcontextrestored',()=>{ dirty=true; if(backdrop) refresh(); else window.dispatchEvent(new Event('sky-ready')) })
    function render(w,h,t,orientation,f,gain,lens,pixelRatio) {
      const scale=Math.min(pixelRatio,Math.sqrt(2800000/(w*h)))
      const width=Math.round(w*scale),height=Math.round(h*scale)
      // On a steady view the only moving lights are slow scintillations.
      const time=reduced.matches?0:t
      if(!backdrop&&!dirty&&!lens&&!uniforms.lens.value.w&&cv.width===width&&cv.height===height&&
         Math.abs(time-lastTime)<.052&&lastOrientation.equals(orientation)&&
         uniforms.focal.value===f&&uniforms.gain.value===gain)return
      dirty=false
      lastOrientation.copy(orientation)
      lastTime=time
      if(cv.width!==width||cv.height!==height)renderer.setSize(width,height,false)
      uniforms.frame.value.multiplyMatrices(sky,local.setFromMatrix4(rotation.makeRotationFromQuaternion(orientation)))
      uniforms.viewSize.value.set(w,h)
      uniforms.clock.value=time
      uniforms.focal.value=f
      uniforms.gain.value=gain
      uniforms.scalePx.value=scale
      if(lens) uniforms.lens.value.set(lens.x-w/2,h/2-lens.y,lens.radius,.72*lens.strength)
      else uniforms.lens.value.set(0,0,1,0)
      renderer.render(scene,camera)
    }
    return {render,cv}
  }

  function getField(){
    if(!field&&!failed&&window.THREE){
      try { field=build(window.THREE) }
      catch(e){ failed=true; console.warn('Sky unavailable',e) }
    }
    return field
  }
  window.galacticSky={
    draw(ctx,w,h,t,q,f=Math.max(.83*h,.57*w),gain=1,lens){
      const sky=getField()
      if(!sky)return
      sky.render(w,h,t,q,f,gain,lens,ctx.canvas.width/w)
      ctx.drawImage(sky.cv,0,0,w,h)
    }
  }
  // Non-card pages use a subdued stationary view, independent of the diagrams.
  let orientation,timer
  function refresh(){
    clearTimeout(timer)
    if(document.hidden || !innerWidth || !innerHeight)return
    const sky=getField()
    if(!sky)return
    if(!orientation){
      orientation=new THREE.Quaternion()
      sky.cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1;opacity:.42'
      sky.cv.setAttribute('aria-hidden','true')
      document.body.style.isolation='isolate'
      document.body.prepend(sky.cv)
    }
    const paused=reduced.matches || document.getElementById("pause")?.textContent==="Play"
    sky.render(innerWidth,innerHeight,performance.now()/1000,orientation,Math.max(innerHeight*.83,innerWidth*.57),1,null,Math.min(1.5,devicePixelRatio))
    if(!paused)timer=setTimeout(refresh,125)
  }
  if(backdrop){
    reduced.addEventListener('change',refresh)
    const pause=document.getElementById('pause')
    if(pause)new MutationObserver(refresh).observe(pause,{childList:true})
    addEventListener('resize',refresh)
    document.addEventListener('visibilitychange',refresh)
    if(document.readyState==='loading') addEventListener('load',refresh,{once:true})
    else refresh()
  }
})()
