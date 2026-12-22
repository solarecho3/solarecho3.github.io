// One native player for the active illustrated card. The matching still is
// painted first, so the opening dial never depends on autoplay or buffering.
window.arcanaFilms = (() => {
  const times = new Map();
  let active;
  const refresh = () => document.dispatchEvent(new Event("figure-ready"));
  function stop() {
    if (!active) return;
    const {card, video} = active;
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
    image.onload = refresh;
    image.onerror = () => {
      image.onerror = null;
      image.src = "media/" + (card === 4 ? "regalia" : card === 2 ? "first-light" : "resonance") + "-study.png";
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
  function draw(ctx, card, w, h, reduced, playing, blocked) {
    const portrait = w < h * .9;
    const name = card === 4 ? "regalia" : card === 5 ? "resonance" : portrait ? "first-light-phone" : "first-light";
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
