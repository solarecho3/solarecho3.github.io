// One native player for the active illustrated card. The matching still is
// painted first, so the opening dial never depends on autoplay or buffering.
window.arcanaFilms = (() => {
  const times = new Map();
  let active;
  const refresh = () => document.dispatchEvent(new Event("figure-ready"));
  function stop() {
    if (!active) return;
    const {card, video} = active;
    if (card===5) {active.cancel?.(); active.ends?.remove()}
    active = null;
    if (!video) return;
    if (video.readyState) times.set(card, video.currentTime);
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }
  function open(card, name) {
    stop();
    const image = new Image();
    const film = active = {card, name, image};
    if(card===4){
      for(const [key,file] of [["tall","vertical"],["wide","west-east"]]){
        const extension=film[key]=new Image();
        extension.onload=extension.onerror=()=>{if(active===film)refresh();};
        extension.src="media/regalia-"+file+".png";
      }
    }
    if(card===5) {
      for(const key of ["tall","wide"]){
        const extension=film[key]=new Image();
        extension.onload=extension.onerror=()=>{if(active===film)refresh()};
        extension.src="media/harmonic-"+key+".png";
      }
    }
    image.onload = refresh;
    image.onerror = () => {
      image.onerror = null;
      image.src = "media/" + (card === 4 ? "regalia" : card === 2 ? "first-light" : "harmonic") + "-study.png";
    };
    image.src = "media/" + name + ".jpg";
    return film;
  }
  function load(film, blocked) {
    const v = film.video = document.createElement("video");
    v.loop = v.muted = v.defaultMuted = v.playsInline = true;
    v.disablePictureInPicture = true;
    v.setAttribute("aria-hidden", "true");
    v.style.cssText = "position:fixed;pointer-events:none;object-fit:contain;opacity:0";
    if(film.card===4) {
      v.style.maskImage="linear-gradient(90deg,transparent .7%,#000 2.3%,#000 97.7%,transparent 99.3%),linear-gradient(180deg,transparent,#000 1.8%,#000 97.8%,transparent)";
      v.style.maskComposite="intersect";
    }
    v.preload = "auto";
    v.onloadedmetadata = () => {
      if (active === film && times.has(film.card)) v.currentTime = times.get(film.card) % v.duration;
    };
    v.onloadeddata = v.onseeked = v.onplaying = refresh;
    v.onerror = () => {
      if (active !== film) return;
      v.style.opacity = "0";
      film.failed = true;
      blocked();
      refresh();
    };
    document.getElementById("human").after(v);
    v.src = "media/" + film.name + ".mp4";
  }
  function run(film, playing, blocked) {
    const v = film.video;
    if (!v) return;
    if (playing && film.failed) {
      film.failed = false;
      v.load();
    }
    if (!playing) {
      v.pause();
    } else if (v.paused && !film.pending) {
      film.pending = true;
      v.play().catch(error => {
        if (active === film && !film.failed && error.name === "NotAllowedError") blocked();
      }).finally(() => { film.pending = false; });
    }
  }
  // Keep the original film and still registered to the very same rectangle.
  // Source feathers end before the first halo highlight or floating seal.
  function regaliaStill(ctx,image,left,top,size) {
    const layer=document.createElement("canvas");
    const n=layer.width=layer.height=Math.max(1,Math.round(size*ctx.getTransform().a));
    const c=layer.getContext("2d");
    c.drawImage(image,0,0,n,n);
    c.globalCompositeOperation="destination-in";
    for (const horizontal of [true,false]) {
      const ramp=c.createLinearGradient(0,0,horizontal?n:0,horizontal?0:n);
      ramp.addColorStop(horizontal?.007:0,"transparent");
      ramp.addColorStop(horizontal?.023:.018,"#000");
      ramp.addColorStop(horizontal?.977:.978,"#000");
      ramp.addColorStop(horizontal?.993:1,"transparent");
      c.fillStyle=ramp;c.fillRect(0,0,n,n);
    }
    ctx.drawImage(layer,left,top,size,size);
  }

  // The horizontal extension puts the skyline at row 695. The vertical
  // extension puts the top of the plate at row 544 and the horizon at 1300.
  // Lock those joins. Only open sky and paving absorb surplus aspect ratio.
  function regalia(ctx,film,w,h,left,top,size) {
    const {wide,tall}=film;
    const cx=left+size/2;
    const above=top/size, below=(h-top)/size;
    ctx.save();
    ctx.translate(cx,top);
    ctx.scale(size,size);
    ctx.imageSmoothingQuality="high";
    const wings = wide.naturalWidth && w>size+.01;
    if (wings) {
      const span=Math.max(991.5/792,cx/size,(w-cx)/size);
      const knots=[[0,Math.min(0,-above)],[153,.192],[695,.933],[733,.985],[793,Math.max(1.065,below)]];
      // Outside the video, the two mountain ranges retain their proportions
      // until wider displays need the farthest foothills to carry the view.
      const X=[[0,-span],[529,-.585],[690,-.382],[1294,.382],[1455,.585],[1983,span]];
      for(let i=1;i<knots.length;i++){
        const [sy,y]=knots[i-1], [end,b]=knots[i];
        for(let k=1;k<X.length;k++){
          const [sx,x]=X[k-1], [right,r]=X[k];
          if(k===3)continue;
          ctx.drawImage(wide,sx,sy,right-sx,end-sy,x,y,r-x+.002,b-y+.002);
        }
      }
    }
    if(tall.naturalWidth){
      // Dissolve the portrait's original gilded edge into the mountains
      // behind it. The join stays well inside the film's opaque region.
      let source=tall;
      if(wings){
        if(!film.join) {
          const layer=document.createElement("canvas");
          layer.width=tall.naturalWidth;
          layer.height=tall.naturalHeight;
          const c=layer.getContext("2d");
          c.drawImage(tall,0,0);
          c.globalCompositeOperation="destination-in";
          const g=c.createLinearGradient(0,0,layer.width,0);
          for(const t of [0,.018,.109,.891,.982,1])g.addColorStop(t,t<.1||t>.9?"transparent":"#000");
          c.fillStyle=g;c.fillRect(0,0,layer.width,layer.height);
          film.join=layer;
        }
        source=film.join;
      }
      const knots=[[0,Math.min(-544/809,-above)],[544,0],[1300,.933],[1354,1],[1942,Math.max(1+588/809,below)]];
      for(let i=1;i<knots.length;i++){
        const [sy,y]=knots[i-1], [end,b]=knots[i];
        ctx.drawImage(source,0,sy,809,end-sy,-.5,y,1,b-y+.002);
      }
    }
    ctx.restore();
  }
  // V • register the square against the woven hems and horizon in the two
  // expanded plates. The opaque center, numeral and planet come from the film.
  function harmonicMask(film, wings) {
    if (!film.masks) film.masks = [];
    if (film.masks[+wings]) return film.masks[+wings];
    const mask=document.createElement("canvas"), n=mask.width=mask.height=512;
    const c=mask.getContext("2d"), d=c.createImageData(n,n);
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const u=Math.min(x,n-1-x)/n,v=y/n;
      const outer=ease((.29-u)/.23);
      const side=wings?ease(u/(.009+.04*(1-ease((v-.27)/.04)*ease((.45-v)/.05))+.068*ease((v-.686)/.118))):1;
      // Fold the bottom edge under each trailing sleeve, above the hem turn.
      const hem=wings?.96-.10*outer-.105*ease((.17-u)/.15)-.054*Math.exp(-(((u-.324)/.062)**2)):.944+.043*outer;
      const fade=wings?.082:.087;
      d.data[4*(x+y*n)+3]=255*ease(v/(.018+.074*ease((u-.265)/.048)))*ease((hem-v)/fade)*side;
    }
    c.putImageData(d,0,0);
    return film.masks[+wings]={mask,url:"url("+mask.toDataURL()+")"};
  }

  // The generated wings contain one stationary trace. Continue the source
  // oscillator instead, in film time. Only the two narrow margins move.
  function waveEnds(film,ctx,w,left,top,size,visible) {
    const movie=film.video;
    if (!film.ends) {
      const layer=film.ends=document.createElement("canvas");
      layer.setAttribute("aria-hidden","true");
      layer.style.cssText="position:fixed;pointer-events:none";
      ctx.canvas.after(layer);
    }
    const layer=film.ends,ratio=Math.min(2,Math.max(1.5,ctx.getTransform().a));
    layer.width=Math.ceil(w*ratio);layer.height=Math.ceil(size*.226*ratio);
    Object.assign(layer.style,{width:w+"px",height:size*.226+"px",
      left:ctx.canvas.getBoundingClientRect().left+"px",top:top+size*.245+"px"});
    const c=layer.getContext("2d");
    const {sin,cos,PI,exp}=Math;
    function carrier(d,time){
      const q=(time-d/130)*PI/6;
      const phase=9*q-.881*cos(2*q+.32)+.195*sin(3*q-.4);
      const amp=(.84+.148*cos(q-.31)+.087*cos(2*q+.92))*exp(-.0034*d);
      return [amp*sin(phase),amp*cos(phase)];
    }
    function paint(time) {
      c.resetTransform();c.clearRect(0,0,layer.width,layer.height);
      const center=366+3.6*cos(time*PI/6);
      for (const s of [-1,1]){
        const edge=left+(s>0?size:0), dx=(s<0?edge:w-edge)*1024/size;
        if(dx<.1)continue;
        const unit=size*ratio/1024;
        c.setTransform(s*unit,0,0,unit,edge*ratio,(center-1024*.245)*unit);
        const tint=s<0?"#ff989b":"#42eafe";
        const grad=c.createLinearGradient(0,0,300,0);
        grad.addColorStop(0,tint);grad.addColorStop(.37,tint+"cc");grad.addColorStop(.842,tint+"00");
        c.strokeStyle=grad;c.lineWidth=.66;c.beginPath();c.moveTo(-3,0);c.lineTo(520,0);c.stroke();
        const points=[];
        for(let x=-6;x<=Math.min(250,dx+8);x+=2) {
          const d=494+x,[r,i]=carrier(d,time),[b,j]=carrier(1000-d,time);
          const fade=Math.exp(-((Math.max(0,x)/110)**2))*239;
          points.push([x,fade*(r+.108*b),fade*(i-.108*j)]);
        }
        c.globalCompositeOperation="lighter";
        for(let i=2;i<points.length;i+=2){
          const [x,e,q]=points[i];
          c.beginPath();
          for(let k=-4;k<=4;k++){
            const u=k/4,f=1-u*u;
            c.lineTo(x+.078*q*f,(.28+.72*u)*e+.225*q*f);
          }
          c.globalAlpha=.29;c.lineWidth=.55;c.stroke()
        }
        for(let k=-12;k<=12;k++){
          const u=k/12,f=1-u*u;
          c.beginPath();
          for(const [x,e,q] of points)c.lineTo(x+.078*q*f,(.28+.72*u)*e+.225*q*f);
          c.lineWidth=k===12?1.24:.61;c.globalAlpha=k===12?.94:k===-12?.35:.135;
          c.stroke();
          if(k===12){c.globalAlpha=.14;c.lineWidth=5;c.stroke()}
        }
        c.globalAlpha=1;c.globalCompositeOperation="source-over";
      }
    }
    if(film.cancel)film.cancel();
    paint(visible?movie.currentTime:6.5);
    if(!visible)return;
    const frame="requestVideoFrameCallback" in movie;
    let id;
    function next(){
      if(active!==film)return;
      id=frame?movie.requestVideoFrameCallback((_,meta)=>{paint(meta.mediaTime);next()}):
        requestAnimationFrame(()=>{if(!movie.paused)paint(movie.currentTime);next()});
    }
    film.cancel=()=>frame?movie.cancelVideoFrameCallback(id):cancelAnimationFrame(id);
    next();
  }
  function harmonic(ctx,film,w,h,left,top,size,visible) {
    const {tall,wide,video,image}=film;
    const wings=!!(wide.naturalWidth&&w>size+.01);
    const center=left+size/2, above=top/size,below=(h-top)/size;
    ctx.save();ctx.translate(center,top);ctx.scale(size,size);ctx.imageSmoothingQuality="high";
    if (wings) {
      // Source x=1011 is center, y=500 is the garden floor at 704/1024.
      const span=Math.max(1010/727,center/size,(w-center)/size);
      const x=[[0,-span],[500,-511/727],[1522,511/727],[2021,span]];
      const y=[[0,0],[492,.68],[500,.6875],[609,.838],[778,Math.max(1.07,below)]];
      for(let i=1;i<x.length;i++){
        const [sx,u]=x[i-1],[end,v]=x[i];
        for(let j=1;j<y.length;j++){
          const [sy,z]=y[j-1],[ey,q]=y[j];
          ctx.drawImage(wide,sx,sy,end-sx,ey-sy,u,z,v-u+.0015,q-z+.0015)
        }
        ctx.drawImage(wide,sx,345,end-sx,140,u,-above,v-u+.002,above+.002);
      }
      // Trim the baked wave without touching the generated robe extensions.
      for(const sign of [-1,1]){
        ctx.save();ctx.scale(sign,1);
        ctx.drawImage(wide,sign<0?299:1390,332,334,117,.477,.25,.51,.22);
        const vignette=ctx.createLinearGradient(.5,0,.88,0);
        vignette.addColorStop(0,"#020411bc");vignette.addColorStop(1,"#02041110");
        ctx.fillStyle=vignette;ctx.fillRect(.48,-above,.52,above+.65);
        ctx.restore();
      }
    }
    if(tall.naturalWidth){
      const bands=[[0,Math.min(-.784,-above)],[609,0],[681,.095]];
      for(let j=1;j<bands.length;j++){
        const [sy,y]=bands[j-1],[end,b]=bands[j];
        const cuts=[[0,-.5],[238,-190/1024],[548,196/1024],[786,.5]];
        for(let i=1;i<cuts.length;i++){
          const [sx,u]=cuts[i-1],[edge,v]=cuts[i];
          ctx.drawImage(tall,sx,sy,edge-sx,end-sy,u,y,v-u+.001,b-y+.001)
        }
      }
      if(!wings){
        ctx.drawImage(tall,0,1146,786,252,-.5,.6875,1,.323);
        ctx.drawImage(tall,0,1397,786,604,-.5,1.009,1,Math.max(.76,below-1.009));
      }
    }
    const tint=ctx.createLinearGradient(0,-.34,0,.095);
    tint.addColorStop(0,"#08041800");tint.addColorStop(.79,"#0804183d");tint.addColorStop(1,"#08041800");
    ctx.fillStyle=tint;ctx.fillRect(-190/1024,-.34,386/1024,.435);
    const feather=harmonicMask(film,wings);
    if(video)Object.assign(video.style,{maskImage:feather.url,maskSize:"100% 100%",maskRepeat:"no-repeat"});
    if(!visible){
      const layer=document.createElement("canvas");
      const n=layer.width=layer.height=Math.max(1,Math.round(size*ctx.getTransform().a/size));
      const c=layer.getContext("2d");
      c.drawImage(image,0,0,n,n);c.globalCompositeOperation="destination-in";
      c.drawImage(feather.mask,0,0,n,n);ctx.drawImage(layer,-.5,0,1,1)
    }
    ctx.restore();
    if(wings)waveEnds(film,ctx,w,left,top,size,visible);
    else if(film.ends){film.cancel?.();film.ends.remove();film.ends=null}
  }

  function draw(ctx, card, w, h, reduced, playing, blocked) {
    const portrait = w < h * .9;
    const name = card === 4 ? "regalia" : card === 5 ? "harmonic" : portrait ? "first-light-phone" : "first-light";
    if (reduced && active?.video) stop();
    const film = active?.name === name ? active : open(card, name);
    if (!reduced && !film.video && (playing || times.has(card))) load(film, blocked);
    const {video, image} = film;
    let width, height, top, gutter = 0;
    if (card === 4 || card === 5) {
      // Keep the numeral clear of the interests label and the bottom of the painting
      // clear of the audio controls, even when the spine is collapsed.
      const title = document.querySelector(".chapter");
      const upper = Math.min(h*.23, title.offsetTop + title.offsetHeight + 10);
      const lower = document.getElementById("listening-dock").getBoundingClientRect().top - 12;
      const rail = document.getElementById("arcana");
      if (!rail.hidden) gutter = rail.offsetWidth + 5;
      width = height = Math.max(1, Math.min(w-gutter, lower - upper));
      top = Math.max(upper, Math.min((h-height)/2, lower-height));
    } else {
      const ratio = portrait ? 840/1820 : 16/9;
      width = Math.min(w, h*ratio);
      height = width/ratio;
      top = (h-height)/2;
    }
    const left = Math.max(gutter, (w-width)/2);
    const ready = video && !film.failed && video.readyState >= 2 && !video.seeking;
    if (video) {
      Object.assign(video.style, {
        width: width+"px", height: height+"px", top: top+"px",
        left: (ctx.canvas.getBoundingClientRect().left+left)+"px"
      });
      if (ready) video.style.opacity = "1";
      run(film, playing, blocked);
    }
    if(card===4){
      const visible=video?.style.opacity==="1";
      if(!visible && !(image.complete && image.naturalWidth))return false;
      regalia(ctx,film,w,h,left,top,width);
      if(!visible)regaliaStill(ctx,image,left,top,width);
      return true;
    }
    if(card===5){
      const visible=video?.style.opacity==="1";
      if(!visible && !(image.complete && image.naturalWidth))return false;
      harmonic(ctx,film,w,h,left,top,width,visible);
      return true;
    }
    if (image.complete && image.naturalWidth) {
      const scale = Math.min(width/image.naturalWidth, height/image.naturalHeight);
      const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
      ctx.drawImage(image, left+(width-iw)/2, top+(height-ih)/2, iw, ih);
    } else if (!ready) return false;
    return true;
  }
  function sync(playing, blocked) {
    if (active) run(active, playing, blocked);
  }
  function seek(seconds) {
    if (!active) return;
    times.set(active.card, seconds);
    if (active.video?.readyState) active.video.currentTime = seconds;
  }
  new ResizeObserver(() => { if (active?.card === 4 || active?.card === 5) refresh(); }).observe(document.getElementById("arcana"));
  return {draw, stop, sync, seek};
})();
document.dispatchEvent(new Event("figure-ready"));
