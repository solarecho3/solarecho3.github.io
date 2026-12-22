// One full-frame film per orientation. The first decoded frame starts the
// reveal. A complete first-frame still also covers motion restrictions.
window.arcanaFilms = (() => {
  const times = new Map();
  const names = {2:"scintilla",4:"regalia-field",5:"harmonic-field"};
  let active;
  const refresh = () => document.dispatchEvent(new Event("figure-ready"));

  function stop() {
    if (!active) return;
    const {card,video,timer} = active;
    active = null;
    clearTimeout(timer);
    if (!video) return;
    if (video.readyState && !video.seeking) times.set(card,video.currentTime);
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }

  function still(film) {
    if (active!==film || film.image || film.showing) return;
    const image = film.image = new Image();
    image.onload = () => { if (active===film) refresh(); };
    image.onerror = () => {
      image.onerror = null;
      image.src = "media/"+({2:"first-light",4:"regalia",5:"harmonic"})[film.card]+"-study.png";
      film.cover = true;
    };
    image.src = "media/"+film.name+".jpg";
  }

  function load(film,blocked) {
    const v = film.video = document.createElement("video");
    v.loop = v.muted = v.defaultMuted = v.playsInline = true;
    v.disablePictureInPicture = true;
    v.setAttribute("aria-hidden","true");
    v.style.cssText = "position:fixed;pointer-events:none;object-fit:contain;opacity:0";
    v.preload = "auto";
    v.onloadedmetadata = () => {
      if (active===film && times.has(film.card)) v.currentTime=times.get(film.card)%v.duration;
    };
    v.onloadeddata = v.onseeked = v.onplaying = () => { if (active===film) refresh(); };
    v.onerror = () => {
      if (active!==film) return;
      v.style.opacity="0";
      film.showing=false;
      film.failed=true;
      still(film);
      blocked();
      refresh();
    };
    document.getElementById("human").after(v);
    v.src="media/"+film.name+".mp4";
    film.timer=setTimeout(()=>still(film),3500);
  }

  function run(film,playing,blocked) {
    const v=film.video;
    if (!v) return;
    if (!playing) {
      v.pause();
      return;
    }
    if (film.failed) {
      film.failed=false;
      v.load();
    }
    if (v.paused && !film.pending) {
      film.pending=true;
      v.play().catch(error=>{
        if (active===film && !film.failed && error.name==="NotAllowedError") {
          still(film);
          blocked();
        }
      }).finally(()=>{ film.pending=false; });
    }
  }

  function draw(ctx,card,w,h,reduced,playing,blocked) {
    const portrait=w/h<(card===2 ? .9 : .735);
    const name=names[card]+(portrait?"-phone":"");
    if (active?.name!==name || (reduced && active?.video)) {
      stop();
      active={card,name};
    }
    const film=active;
    if (!reduced && !film.video && (playing||times.has(card))) load(film,blocked);
    if (!film.video || !playing && !film.showing) still(film);
    const {video,image}=film;
    const shape=portrait?6/13:card===2?1672/940:20/9;
    // Keep the face, numeral and horizon inside the same central frame.
    // Only trim the outer atmosphere or foreground when the window changes.
    const height=card===2?Math.min(h,w/shape):Math.min(Math.max(h,w/shape),h*(portrait?1.6:1.13));
    const width=height*shape, left=(w-width)/2, top=(h-height)/2;
    if (video) {
      Object.assign(video.style,{
        width:width+"px",height:height+"px",top:top+"px",
        left:(ctx.canvas.getBoundingClientRect().left+left)+"px"
      });
      if (!film.failed && video.readyState>=2 && !video.seeking) {
        clearTimeout(film.timer);
        video.style.opacity="1";
        film.showing=true;
      }
      run(film,playing,blocked);
      if (film.showing) return true;
    }
    if (!image?.naturalWidth || !image.complete) return false;
    if (film.cover) {
      const size=Math.min(w,h);
      ctx.drawImage(image,(w-size)/2,(h-size)/2,size,size);
    } else ctx.drawImage(image,left,top,width,height);
    return true;
  }

  function sync(playing,blocked) {
    if (active) run(active,playing,blocked);
  }
  function seek(seconds) {
    if (!active) return;
    times.set(active.card,seconds);
    if (active.video?.readyState) active.video.currentTime=seconds;
  }
  return {draw,stop,sync,seek};
})();
document.dispatchEvent(new Event("figure-ready"));
