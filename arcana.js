(() => {
  const figures = [
    ["I", "The Magician", "magician-study.png", "#top",
      "M20 20C-3 -9 -3 49 20 20C43 -9 43 49 20 20ZM20 3V11M20 29V37M16 33H24"],
    ["XVII", "The Star", "star-study.png", null,
      "M20 1L22 15L32 8L25 18L39 20L25 22L32 32L22 25L20 39L18 25L8 32L15 22L1 20L15 18L8 8L18 15Z"]
  ];
  const rail = document.getElementById("arcana");
  const preview = document.createElement("div");
  preview.className = "figure-study";
  preview.hidden = true;
  preview.setAttribute("aria-hidden","true");
  document.body.append(preview);
  const hide = () => preview.hidden = true;
  const spine = rail.parentElement;
  const author = spine.querySelector("small");
  const title = spine.querySelector("h1");
  const track = document.createElement("div");
  rail.append(track);
  const [up, down] = ["up","down"].map(direction => {
    const cue = document.createElement("span");
    cue.className = "figure-cue " + direction;
    cue.hidden = true;
    spine.append(cue);
    return cue;
  });
  const items = figures.filter(item => item[2]);
  const mounted = new Map();
  let step, active = 0, drag, frame, moved = false;

  function makeLink(i) {
    const [number, name, art, page, path] = items[i];
    const link = document.createElement("a");
    link.dataset.index = i;
    link.tabIndex = i === active ? 0 : -1;
    link.draggable = false;
    link.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + path + '"/></svg>';
    link.href = page || "media/" + art;
    link.setAttribute("aria-label", name + (page ? "" : " cover study (opens in a new tab)"));
    if (page) link.setAttribute("aria-current", "page");
    else {
      link.target = "_blank";
      link.rel = "noopener";
    }
    function show() {
      if (drag || frame) return;
      const image = new Image();
      image.alt = "";
      image.src = "media/" + art;
      preview.style.left = spine.getBoundingClientRect().right + "px";
      preview.style.top = Math.min(link.getBoundingClientRect().top, innerHeight * .48 - 30) + "px";
      preview.replaceChildren(image, number + " · " + name);
      preview.hidden = false;
    }
    link.onpointerenter = e => { if (e.pointerType === "mouse") show(); };
    link.onfocus = () => {
      choose(i);
      if (link.matches(":focus-visible")) show();
    };
    link.onpointerleave = link.onblur = hide;
    link.onclick = e => {
      hide();
      if (moved && e.detail) e.preventDefault();
    };
    return link;
  }
  function choose(i) {
    active = i;
    mounted.forEach((link,j) => link.tabIndex = j === i ? 0 : -1);
  }
  function render() {
    const first = Math.floor(rail.scrollTop / step);
    const end = Math.ceil((rail.scrollTop + rail.clientHeight) / step);
    up.hidden = rail.scrollTop <= 1;
    down.hidden = rail.scrollTop + rail.clientHeight >= rail.scrollHeight - 1;
    if (!rail.contains(document.activeElement) && (active < first || active >= end)) choose(first);
    mounted.forEach((link,i) => {
      if ((i < first-1 || i > end) && link !== document.activeElement) {
        link.remove();
        mounted.delete(i);
      }
    });
    for (let i = Math.max(0,first-1); i < Math.min(items.length,end+1); i++) {
      if (!mounted.has(i)) {
        const link = makeLink(i);
        mounted.set(i,link);
        track.append(link);
      }
      mounted.get(i).style.top = i * step + "px";
    }
  }
  function layout() {
    hide();
    const origin = spine.getBoundingClientRect().top;
    const start = getComputedStyle(author).visibility === "hidden" ? 12 :
      Math.ceil(author.getBoundingClientRect().bottom - origin) + 14;
    const gap = Math.max(1, Math.floor(title.getBoundingClientRect().top - origin) - start - 14);
    step = Math.min(44, Math.max(32, Math.floor(gap / 2)));
    const height = Math.min(items.length * step, gap);
    rail.style.setProperty("--step", step + "px");
    rail.style.top = start + "px";
    rail.style.height = height + "px";
    track.style.height = items.length * step + "px";
    up.style.top = start - 9 + "px";
    down.style.top = start + height + 6 + "px";
    render();
  }
  const observer = new ResizeObserver(layout);
  [spine, author, title].forEach(el => observer.observe(el));
  window.addEventListener("resize", layout);
  rail.addEventListener("scroll", () => { hide(); render(); });
  rail.onkeydown = e => {
    if (e.key === "Escape") return hide();
    const target = {ArrowDown:active+1, ArrowUp:active-1, Home:0, End:items.length-1}[e.key];
    if (target === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    stop();
    choose(Math.max(0,Math.min(items.length-1,target)));
    rail.scrollTop = Math.max((active+1)*step - rail.clientHeight, Math.min(active*step,rail.scrollTop));
    render();
    mounted.get(active).focus({preventScroll:true});
  };

  // Touch uses native inertial scrolling. Mouse dragging gets the same release glide.
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  rail.addEventListener("wheel", stop, {passive:true});
  rail.onpointerdown = e => {
    stop();
    moved = false;
    if (e.pointerType !== "mouse" || e.button || rail.scrollHeight <= rail.clientHeight) return;
    drag = {id:e.pointerId,y:e.clientY,top:rail.scrollTop,time:e.timeStamp,v:0,last:e.clientY};
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
  };
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dy = drag.y - e.clientY;
    if (!moved && Math.abs(dy) < 4) return;
    if (!moved) {
      rail.classList.add("dragging");
      moved = true;
      hide();
    }
    drag.v = .4 * drag.v + .6 * (drag.last-e.clientY)/Math.max(8,e.timeStamp-drag.time);
    drag.last = e.clientY;
    drag.time = e.timeStamp;
    rail.scrollTop = drag.top + dy;
  }
  function release(e) {
    if (!drag || (e.type !== "blur" && drag.id !== e.pointerId)) return;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    window.removeEventListener("blur", release);
    let {v,time} = drag;
    drag = null;
    rail.classList.remove("dragging");
    if (!moved || e.type !== "pointerup" || e.timeStamp-time > 85 ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = performance.now(), pos = rail.scrollTop;
    function glide(now) {
      const dt = Math.min(48,Math.max(0,now-last));
      last = now;
      pos += v*dt;
      rail.scrollTop = pos;
      v *= Math.exp(-dt/175);
      frame = Math.abs(v) > .025 && pos > 0 && pos < rail.scrollHeight-rail.clientHeight ?
        requestAnimationFrame(glide) : 0;
    }
    frame = requestAnimationFrame(glide);
  }
  layout();
})();
