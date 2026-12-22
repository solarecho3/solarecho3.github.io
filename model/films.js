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
