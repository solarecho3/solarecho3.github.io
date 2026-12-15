// Each observation is a simulated binary symmetric channel, not a measured
// instrument calibration. Truth is used for sampling and validation only.
window.createSurvey = (layers, texture) => {
  const panel = document.getElementById("survey");
  if (!panel) return;
  const canvas = panel.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const modes = ["OPT","RAD","TIR","RF"];
  const sites = layers.map(({sites}) => {
    const mid = Math.floor(sites.length/2);
    const median = (sites[mid].y+sites[Math.floor((sites.length-1)/2)].y)/2;
    return sites.map(point => ({point,high:Number(point.y>median),odds:0,seen:false}));
  });
  const total = sites[0].length + sites[1].length;
  const pixels = texture.image.data;
  let entropy = total, seen = 0, mode;
  const prob = odds => 1/(1+Math.exp(-odds));
  const term = p => p > 0 ? -p*Math.log2(p) : 0;
  const bits = p => term(p)+term(1-p);
  // A common map scale for each footprint within its own terrain layer.
  const map = document.getElementById("atlas-map").getContext("2d");
  sites.forEach((layer,index)=>{
    const xs = layer.map(s=>s.point.x), zs = layer.map(s=>s.point.z);
    const left = Math.min(...xs), top = Math.min(...zs);
    const width = Math.max(...xs)-left, height = Math.max(...zs)-top;
    const scale = Math.min(246/width,160/height);
    for (const site of layer) {
      site.x = Math.round(127+256*index+(site.point.x-left-width/2)*scale);
      site.y = Math.round(83+(site.point.z-top-height/2)*scale);
      site.size = Math.ceil(.009*scale);
      map.fillStyle = "#172632";
      map.fillRect(site.x,site.y,site.size-1,site.size-1);
    }
  });
  function publish() {
    const value = (entropy/total).toFixed(3)+" bit";
    document.querySelectorAll("#uncertainty,.figure-study [data-figure='1'] .measurement").forEach(node=>node.textContent=value);
    panel.querySelector("#coverage").textContent = (100*seen/total).toFixed(1)+"%";
  }
  // Local oblique projection. No true heights leak into the estimated map.
  function plot(patch,progress=1) {
    ctx.clearRect(0,0,320,158);
    ctx.strokeStyle="#234052";
    ctx.lineWidth=1;
    for(let i=-4;i<=4;i++){
      ctx.beginPath();
      ctx.moveTo(160+i*18-72,89+i*7+28);
      ctx.lineTo(160+i*18+72,89+i*7-28);
      ctx.moveTo(160+i*18+72,89-i*7+28);
      ctx.lineTo(160+i*18-72,89-i*7-28);
      ctx.stroke();
    }
    const points = new Map();

    for(const {site,u,v} of patch){
      if (v-u > 32*progress-16) break;
      const p = prob(site.odds), c = Math.abs(2*p-1);
      const x = 160+(u+v)*8.6, y = 89+(v-u)*3.45-48*Math.max(0,2*p-1);
      const color = p>.5 ? "#ffc183" : "#78e7ff";
      ctx.globalAlpha=.25+.75*c;
      ctx.fillStyle=ctx.strokeStyle=color;
      ctx.fillRect(x-1.6,y-1.6,3.2,3.2);
      ctx.globalAlpha *= .48;
      for (const delta of [512,-1]) {
        const other = points.get(site.point.key+delta);
        if (!other) continue;
        ctx.beginPath();ctx.moveTo(...other);ctx.lineTo(x,y);ctx.stroke();
      }
      points.set(site.point.key,[x,y]);
    }
    ctx.globalAlpha=1;
  }
  let scan, startTime, source;
  const status = panel.querySelector("#pass");
  const position = new THREE.Vector3();
  const smooth = THREE.MathUtils.smoothstep;
  publish();
  return {
    // Only the return is visible. The card stays in the margin while its
    // leader follows the satellite in the current rendered camera frame.
    draw(context,time,w,h,satellites,camera) {
      const age = time-startTime;
      if (source == null || age < 0 || age >= 2.25 || window.scrollY > 2) {
        if (!panel.hidden) panel.hidden = true;
        return;
      }
      if (scan) {
        const progress = Math.min(1,age/.62);
        plot(scan,progress);
        if (progress === 1) {
          scan = null;
          status.textContent = "RESOLVED";
        }
      }
      satellites[source].trace.getWorldPosition(position).project(camera);
      const sx = (1+position.x)*w/2, sy = (1-position.y)*h/2;
      panel.hidden = false;
      const width = panel.offsetWidth, height = panel.offsetHeight;
      const inset = Math.min(28,w*.03);
      const left = source === 0;
      const x = left ? inset : w-inset-width;
      const y = Math.round(w<560 && h>620 ? Math.max(137,h*.18) :
        Math.min(h-height-12, Math.max(85,h*.25)));
      const alpha = smooth(age,0,.22)*(1-smooth(age,1.55,2.25));
      panel.style.opacity = alpha;
      panel.style.transform = "translate("+Math.round(x)+"px,"+y+"px)";
      const below = sy > y+height && sx >= x-10 && sx <= x+width+10;
      const edge = below ? Math.max(x+5,Math.min(x+width-5,sx)) : left ? x+width : x;
      const elbow = edge+(left?1:-1)*Math.min(24,w*.04);
      const end = y+height*(below?1:.72);
      context.save();
      context.globalAlpha *= alpha;
      context.strokeStyle = "#86ceda88";
      context.lineWidth = .75;
      context.beginPath();
      context.moveTo(edge,end);
      if (!below) context.lineTo(elbow,end);
      context.lineTo(sx,sy);
      context.stroke();
      context.strokeStyle = "#f2c688";
      context.beginPath();
      context.arc(sx,sy,4,0,Math.PI*2);
      context.stroke();
      context.restore();
    },
    acquire(index,pass) {
      // The three passes arrive in order 1, 0, 2. Rotate filters between passes.
      mode=(pass*3+[1,0,2][index])%4;
    },
    receive(index,target,light,range,time) {
      const layer = Number(index===2), cloud = layers[layer].cloud;
      const patch=[];
      for (const site of sites[layer]) {
        const pt = site.point, u=(pt.x-target.x)/.009, v=(pt.z-target.z)/.009;
        const radius = Math.hypot(u,v)/11;
        if (radius>1) continue;
        const shade = cloud.material.opacity*Math.max(0,1-Math.hypot(pt.x-cloud.position.x,pt.z-cloud.position.z)/.16);
        const noise = [
          .06+.28*(1-light)+.15*shade,
          .09+.13*pt.moisture,
          .11+.10*light+.16*Math.min(1,pt.snow),
          .08+.45*range
        ][mode];
        const error = Math.min(.47,noise+.075*radius*radius);
        const reading = site.high ^ Number(Math.random()<error);
        if (!site.seen) { site.seen=true; seen++; }
        const prior = prob(site.odds);
        site.odds += (2*reading-1)*Math.log((1-error)/error);
        const posterior = prob(site.odds);
        entropy += bits(posterior)-bits(prior);
        const confidence = 1-bits(posterior);
        pixels[pt.pixel] = posterior>.5 ? 255*confidence : 0;
        pixels[pt.pixel+1] = posterior<.5 ? 255*confidence : 0;
        map.fillStyle = "#12232b";
        map.fillRect(site.x,site.y,site.size,site.size);
        map.globalAlpha = Math.abs(posterior*2-1);
        map.fillStyle = posterior>.5 ? "#ffc183" : "#78e7ff";
        map.fillRect(site.x,site.y,site.size,site.size);
        map.globalAlpha = 1;
        patch.push({site,u,v});
      }
      texture.needsUpdate=true;
      source = index;
      panel.querySelector("#mode").textContent = modes[mode];
      status.textContent = "RESOLVING";
      scan = patch.sort((a,b)=>a.v-a.u-b.v+b.u);
      startTime = time;
      publish();
    }
  };
};
