(() => {
  // Numeral, title, symbol, optional cover, optional live page.
  const items = [
    ["0", "The Fool", "M3 30H15V37M11 26L19 16L28 18M17 15L12 9M30 5V15M25 10H35M25 32H26M31 28H32", "fool-study.png","?figure=0#top"],
    ["I", "The Magician", "M20 20C-2 -8 -2 48 20 20C42 -8 42 48 20 20ZM20 3V12M20 28V37M16 33H24", "umbra-study.png","?figure=1#top"],
    ["II", "The High Priestess", "M5 6V34M9 6V34M31 6V34M35 6V34M24 10A11 11 0 1 0 24 30A15 15 0 0 1 24 10Z","jetstream-study.png","?figure=2#top"],
    ["III", "The Empress", "M20 37V17M20 26Q4 25 5 10Q20 10 20 26ZM20 31Q36 29 35 15Q20 15 20 31ZM20 17L15 10L20 3L25 10Z","empress-study.png?v=watershed03-sky","?figure=3#top"],
    ["IV", "The Emperor", "M6 34V15L20 5L34 15V34ZM6 15H34M11 18V30M17 18V30M23 18V30M29 18V30M4 34H36", "regalia-study.png","?figure=4#top"],
    ["V", "The Hierophant", "M20 3V37M14 9H26M10 15H30M6 21H34M6 26L20 34L34 26M6 31L16 37M34 31L24 37","harmonic-study.png","?figure=5#top"],
    ["VI", "The Lovers", "M26 20A11 11 0 1 0 4 20A11 11 0 1 0 26 20M36 20A11 11 0 1 0 14 20A11 11 0 1 0 36 20M20 5V35","filigree-study.png","?figure=6#top"],
    ["VII", "The Chariot", "M4 32L20 5L36 32L20 24ZM11 34L20 29L29 34M20 5V24M3 20L10 8M37 20L30 8","crystallize-study.png","?figure=7#top"],
    ["VIII", "Strength", "M3 20H9L13 13L17 29L22 6L27 25L31 20H37M7 11Q20 -3 33 11M7 29Q20 43 33 29","counterorbit-study.png","?figure=8#top"],
    ["IX", "The Hermit", "M12 13H28L31 32H9ZM12 13L20 4L28 13M20 16L24 23L20 29L16 23ZM6 36H34","vault-study.png","?figure=9#top"],
    ["X", "Wheel of Fortune", "M35 20A15 15 0 1 0 5 20A15 15 0 1 0 35 20M20 5V35M5 20H35M9 9L31 31M9 31L31 9M27 20A7 7 0 1 0 13 20A7 7 0 1 0 27 20","meridian-study.png","?figure=10#top"],
    ["XI", "Justice", "M20 4V35M5 11H35M9 11L3 25H15L9 11M31 11L25 25H37L31 11M12 35H28","carmine-return-study.png","?figure=11#top"],
    ["XII", "The Hanged Man", "M4 5H36M20 5V27M10 13L20 23L30 13M25 31A5 5 0 1 0 15 31A5 5 0 1 0 25 31","restframe-study.webp","?figure=12#top"],
    ["XIII", "Death", "M6 5H34L6 35H34L6 5ZM13 10H27M13 30H27M20 23V25M20 15V17","imprint-study.png","?figure=13#top"],
    ["XIV", "Temperance", "M3 6H19L15 15H7ZM21 25H37L33 34H25ZM11 15Q11 25 21 25M29 25Q29 15 19 15M11 17L29 23","temperance-study.webp","?figure=14#top"],
    ["XV", "The Devil", "M5 5L11 12H29L35 5M10 12L20 35L30 12M4 25L20 5L36 25ZM20 12V24","meniscus-study.webp","?figure=15#top"],
    ["XVI", "The Tower", "M9 35L12 12L18 16L24 10L28 15L31 35ZM23 3L16 21H23L18 32M4 12L8 16M36 12L32 16","vertex-study.png","?figure=16#top"],
    ["XVII", "The Star", "M20 1L23 16L39 20L23 23L20 39L17 23L1 20L17 16ZM7 7L15 15M25 25L33 33M7 33L15 25M25 15L33 7", "star-study.png","?figure=17#top"],
    ["XVIII", "The Moon", "M25 4A16 16 0 1 0 25 36A19 19 0 0 1 25 4ZM25 20H37M31 14V26","borealis-study.png","?figure=18#top"],
    ["XIX", "The Sun", "M29 20A9 9 0 1 0 11 20A9 9 0 1 0 29 20M20 2V8M20 32V38M2 20H8M32 20H38M7 7L11 11M29 29L33 33M7 33L11 29M29 11L33 7","convection-study.webp","?figure=19#top"],
    ["XX", "Judgement", "M20 37V5M14 11L20 5L26 11M9 18Q20 29 31 18M5 23Q20 38 35 23M3 12Q20 3 37 12","undertone-study.webp","?figure=20#top"],
    ["XXI", "The World", "M36 20A16 16 0 1 0 4 20A16 16 0 1 0 36 20M4 20H36M20 4Q3 20 20 36Q37 20 20 4ZM7 11Q20 18 33 11M7 29Q20 22 33 29","return-study.png","?figure=21#top"]
  ];
  // Each record supplies one figure page and its compact spine preview.
  const families = {Matter:"#edbe78", Energy:"#ff866c", Information:"#83e3ff", Spacetime:"#a5a6ff", Complexity:"#83dcb7"};
  const physics = [
    ["Information","Quantum uncertainty","Δx","Δx Δp ≥ ℏ/2","Position spread · m"],
    ["Information","Information theory","H","H(X) = −Σ pᵢ log₂ pᵢ","Shannon entropy · bit"],
    ["Information","Hidden states","P","P(x|y) = P(y|x)P(x)/P(y)","Posterior probability"],
    ["Complexity","Self-organization","λ","λ = 2π/k","Pattern spacing · m"],
    ["Matter","Rotational symmetry","L","dL/dt = τ","Angular momentum · J s"],
    ["Energy","Resonance","f₀","f₀ = √(k/m) / 2π","Natural frequency · Hz"],
    ["Information","Entanglement","S","S = −Tr(ρₐ log₂ ρₐ)","Subsystem entropy · bit"],
    ["Matter","Momentum","p","p = mv","Momentum · kg m/s"],
    ["Energy","Binding energy","E","E = Δm c²","Binding energy · J"],
    ["Energy","Thermal isolation","Q","Q = 0","Heat exchanged · J"],
    ["Spacetime","Periodicity","T","T = 1/f","Period · s"],
    ["Energy","Energy conservation","E","ΔE = 0","Isolated system · J"],
    ["Spacetime","Reference frames","γ","γ = 1/√(1 − v²/c²)","Lorentz factor"],
    ["Complexity","Entropy","S","S = k ln Ω","Entropy · J/K"],
    ["Energy","Thermal equilibrium","T","T₁ = T₂","Temperature · K"],
    ["Matter","Potential wells","U","F = −∇U","Potential energy · J"],
    ["Complexity","Critical phenomena","ξ","ξ ∝ |T − Tc|^(−ν)","Correlation length · m"],
    ["Energy","Electromagnetism","ν","c = λν","Frequency · Hz"],
    ["Energy","Wave interference","φ","Δφ = 2π Δx/λ","Phase difference · rad"],
    ["Energy","Nuclear fusion","Q","Q = Δm c²","Energy released · J"],
    ["Matter","Phase transitions","L","Q = mL","Specific latent heat · J/kg"],
    ["Spacetime","Cosmic expansion","H","H = ȧ/a","Expansion rate · s⁻¹"]
  ];
  // Resolve the card once, before the scene and the shared UI start.
  const live = items.map((item,i)=>item[4] ? i : -1).filter(i=>i>=0);
  const url = new URL(location.href);
  // A guide link names its card once. Reload and unqualified visits draw afresh.
  const traversal = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  // A direct review link on loopback only. Ordinary visits still draw randomly.
  const review = ["localhost","127.0.0.1","[::1]"].includes(location.hostname)
    && /^\d+$/.test(url.searchParams.get("preview") || "");
  const direct = url.searchParams.get("figure");
  const requested = traversal ? history.state?.figure : review ? Number(url.searchParams.get("preview"))
    : /^(0|[1-9][0-9]?)$/.test(direct || "") ? Number(direct) : undefined;
  if (review) url.searchParams.delete("preview");
  let current = live.includes(requested) ? requested : live[Math.floor(Math.random()*live.length)];
  document.body.dataset.figure = String(current);
  // Keep Back/Forward deterministic even when a random landing is evicted.
  url.searchParams.delete("figure");
  history.replaceState({...history.state,figure:current},"",url);
  // Fetch each scene only on first use. Keep the outgoing scene alive
  // until all of the incoming scripts have executed in dependency order.
  const scripts = {
    0: ["model/fool-data.js","model/fool.js?v=returns-2"],
    1: ["model/real/drawings.js?v=borealis93"],
    2: ["model/real/drawings.js?v=borealis93"],
    3: ["model/empress.js?v=flow24"],
    4: ["model/real/drawings.js?v=borealis93"],
    5: ["model/real/drawings.js?v=borealis93"],
    6: ["model/real/drawings.js?v=borealis93"],
    7: ["model/real/drawings.js?v=borealis93"],
    8: ["model/real/drawings.js?v=borealis93"],
    9: ["model/real/drawings.js?v=borealis93"],
    10: ["model/real/drawings.js?v=borealis93"],
    11: ["model/real/drawings.js?v=borealis93"],
    12: ["model/real/drawings.js?v=borealis93"],
    13: ["model/real/drawings.js?v=borealis93"],
    14: ["model/real/drawings.js?v=borealis93"],
    15: ["model/real/drawings.js?v=borealis93"],
    16: ["model/real/drawings.js?v=borealis93"],
    18: ["model/real/drawings.js?v=borealis93"],
    19: ["model/real/drawings.js?v=borealis93"],
    20: ["model/real/drawings.js?v=borealis93"],
    21: ["model/real/drawings.js?v=borealis93"],
    17: ["model/star-data.js?v=observer2","model/star.js?v=pedestal-1"]
  };
  const loads=new Map(), loaded=new Set();
  function loadScene(i){
    if (!loads.has(i)) {
      loads.set(i,(async()=>{
        const remaining=scripts[i].filter(src=>!loaded.has(src));
        // Fetch ahead in parallel, but don't execute a dependent script
        // after a prerequisite has failed. A retry resumes at the failure.
        const hints=remaining.slice(1).map(href=>{
          const link=document.createElement("link");
          link.rel="preload"; link.as="script"; link.href=href;
          document.head.append(link);
          return link;
        });
        try {
          for (const src of remaining) {
            await new Promise((resolve,reject)=>{
              const script=document.createElement("script");
              script.async=false;
              script.src=src;
              script.onload=()=>{ loaded.add(src); resolve(); };
              script.onerror=()=>{
                script.remove();
                reject(new Error("Could not load "+src));
              };
              document.body.append(script);
            });
          }
        } finally {
          hints.forEach(link=>link.remove());
        }
      })().catch(error=>{ loads.delete(i); throw error; }));
    }
    return loads.get(i);
  }

  function figurePlate(i, waiting = false) {
    const [number,name,,art,page] = items[i];
    const [family,domain,,equation,quantity] = physics[i];
    const node = document.querySelector("#figure-plate").content.firstElementChild.cloneNode(true);
    node.style.setProperty("--element",page ? families[family] : "#a9a28f");
    node.dataset.figure = i;
    for (const [key,value] of Object.entries({".ordinal":number,"strong":name,".domain":family+" / "+domain,".equation":equation,".quantity":quantity})) {
      node.querySelector(key).textContent = value;
    }
    if (art) {
      const image = new Image();
      image.alt = "";
      const scene=node.querySelector(".figure-scene");
      if (waiting) {
        // A detached plate owns its own progress state, even during fast hover changes.
        scene.classList.add("await-cover");
        const dial=window.arcanaDial?.preview(items[i][2]);
        if(dial)scene.append(dial);
        const finish=()=>{
          dial?.remove();
          scene.classList.remove("await-cover");
          if (!image.naturalWidth) {
            image.remove();
            scene.textContent="Preview unavailable";
          }
        };
        image.onload=()=>image.decode ? image.decode().then(finish,finish) : finish();
        image.onerror=finish;
      }
      scene.append(image);
      image.src = "media/" + art;
    }
    return node;
  }
  const rail = document.getElementById("arcana");
  const guidePage = new URL("motion.html", document.querySelector(".arcana-link").href);
  function setGuide(link, i) {
    const [number, name, path] = items[i];
    link.href = guidePage.href + "#" + number;
    link.title = "Open guide · " + name;
    link.setAttribute("aria-label", link.title);
    link.querySelector("path").setAttribute("d", path);
  }
  function identify(i) {
    const [number,name]=items[i];
    setGuide(document.querySelector(".sign .guide-symbol"), i);
    document.body.dataset.figure=String(i);
    document.querySelector(".figure-title").textContent=number+" · "+name;
    document.querySelector("#human").setAttribute("aria-label",i===14 ? "A woman pours fine blue and red threads of light from a bowl into her open palm. Their reflection ripples below." : i===15 ? "A red bead reflected in a dark eye sinks into the tightening whorls of a fingerprint." : i===16 ? "A lone figure looks up a tower of blue windows. Red and blue currents converge at its distant summit." : i===21 ? "A figure steps toward the horizon over a flowing grid of light. A red spark hangs beneath the raised heel." : i===20 ? "A luminous figure in the water faces a bank of people joined by a single wireframe." : i===19 ? "A solitary observer stands on a black ridge beneath an immense blue-white sun. Filaments arch over its boiling surface." : i===18 ? "A silver crescent hangs over dark mountains. Wind and crossing ripples break its reflection." : i===10 ? "A wheel of luminous needles converges above a lone traveller on a causeway" : i===11 ? "A blade of white light meets the eye of Justice and descends through the city" : i===12 ? "The Hanged Man and a drop of water suspended together as two engraved rivers of light fall away" : i===13 ? "A face of luminous grains slowly disintegrates, the closed eye lingering before the face reforms" : i===9 ? "The Hermit at a small fire as waves spread across the floor and rise through a vault of stars" : i===6 ? "The Lovers sharing a constellation across two faces of blue wire and gold thread" : i===7 ? "The Chariot skating into a turn as a crystalline track forms beneath his foot" : i===8 ? "Strength holding a fragment in an open palm beneath opposing stellar orbits" : i===3 ? "The Empress forming a living watershed from her tears" : i===4 ? "The Emperor beneath a celestial dial, holding an orrery above his palm" : i===2 ? "The face of the High Priestess revealed by light passing through cosmic dust" : i===5 ? "The Hierophant sending a wave of light through three listeners" : i===0 ? "The Fool stepping onto ground forming beneath his feet" : i===17 ?
      "The Star receiving a signal and pouring light into a pool" :
      "The Magician pinching a point of light above a nebula cradled in an open hand");
  }
  identify(current);
  // Preserve the same case, title and navigation for future scenes without
  // instantiating their canvases or exposing a route to a locked study.
  const cover = document.querySelector("#top");
  items.forEach(([number,name,,,page],i) => {
    const template = document.createElement("template");
    template.id = "figure-" + String(i).padStart(2,"0");
    const shell = cover.cloneNode(false);
    shell.dataset.figure = i;
    shell.dataset.state = page ? "live" : "locked";
    const spine = rail.parentElement.cloneNode(true);
    spine.querySelector(".figure-title").textContent = number+" · "+name;
    const stage = cover.querySelector(".stage").cloneNode(false);
    const scene = document.createElement("canvas");
    scene.id = "human";
    scene.setAttribute("aria-label",name);
    stage.append(scene);
    for (const selector of [".chapter",".scene-nav",".sign"]) {
      stage.append(cover.querySelector(selector).cloneNode(true));
    }
    setGuide(stage.querySelector(".guide-symbol"), i);
    const instrumentation = document.createElement("div");
    instrumentation.className = "figure-instruments";
    stage.append(instrumentation);
    const plate = document.createElement("template");
    plate.className = "figure-description";
    plate.content.append(figurePlate(i));
    shell.append(spine,stage,plate);
    template.content.append(shell);
    document.body.append(template);
  });
  const preview = document.createElement("div");
  preview.className = "figure-study";
  preview.hidden = true;
  preview.setAttribute("aria-hidden","true");
  document.body.append(preview);
  let tapped=null, inputType;
  function hide(){
    preview.hidden=true;
    tapped?.classList.remove("previewing");
    tapped=null;
  }
  const spine = rail.parentElement;
  const toggle = document.getElementById("browse-figures");
  let savedOffset = 0;
  let placed = false;
  function expand(open) {
    if (!open) {
      if (!rail.hidden) savedOffset = rail.scrollTop;
      stop();
      clearTimeout(hoverTimer);
      rail.classList.remove("scrolling");
      pointer = null;
      hide();
    }
    toggle.setAttribute("aria-expanded", String(open));
    rail.hidden = !open;
    if (open) {
      layout();
      if (!placed) {
        placed = true;
        savedOffset = Math.max(0, (current+1) * step - (rail.clientHeight - step) / 2);
      }
      rail.scrollTop = savedOffset;
      render();
    }
  }
  toggle.onclick = () => expand(rail.hidden);
  const shuffle=document.createElement('button');
  shuffle.type='button';
  shuffle.id='shuffle-figure';
  shuffle.title='Shuffle · Draw another card';
  shuffle.setAttribute('aria-label','Draw another random card');
  shuffle.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2c2 0 3.5-1.5 5-3.5M14 9.5C15.5 7.5 17 6 19 6h2m-4-4 4 4-4 4"/></svg>';
  shuffle.onclick=()=>{
    const pool=live.filter(i=>i!==current && i!==pending);
    if(!pool.length)return;
    const next=pool[Math.floor(Math.random()*pool.length)];
    expand(false);
    placed=false;
    choose(next);
    switchCard(next,true);
  };
  if(live.length>1)toggle.after(shuffle);

  document.addEventListener("click",e => {
    if (!rail.hidden && !spine.contains(e.target)) expand(false);
  });
  document.addEventListener("keydown",e => {
    if (e.key === "Escape" && !rail.hidden) {
      if (spine.contains(document.activeElement)) toggle.focus({preventScroll:true});
      expand(false);
    }
  });
  spine.addEventListener("focusout",e => {
    if (tapped) return;
    if (!rail.hidden && e.relatedTarget && !spine.contains(e.relatedTarget) && rail.matches(":focus-within") === false && !spine.matches(":hover")) expand(false);
  });
  const track = document.createElement("div");
  rail.append(track);
  // One navigation row precedes the numbered cards. It never becomes a figure.
  const archive = document.createElement("a");
  archive.className = "cycle-door";
  archive.href = document.querySelector(".arcana-link")?.href || "/arcana/";
  archive.title = "Arcana";
  archive.setAttribute("aria-label","Open Arcana");
  archive.draggable = false;
  archive.tabIndex = -1;
  archive.innerHTML = `<svg aria-hidden="true" viewBox="0 0 40 40" stroke-linecap="round" stroke-linejoin="round">
    <path d="M30.6 9.2C22.2.3 5 6 4.5 19.1C4 31.5 17.9 39.6 28.5 32.6C35.1 28.3 37.5 19.9 33.6 13L30.9 10.3C35.1 21.5 28.1 30.1 20.4 30C11 29.9 7.5 18.4 13.4 12.6C16 10.1 20.4 9.1 23.5 10.5L26.9 13.7L33 14L30.6 9.2Z"/>
    <path d="M6.1 13.5L11.2 16.5M4.5 19L10.4 21M5.7 25.1L12.1 25.5M9.3 30.7L15.2 28.8M15.6 34.1L20 30M22.1 34.8L25.3 29M28.5 32.5L29.7 25.3M12.2 7.5L15.4 11.2M18.7 5L20 10"/>
    <circle cx="27.6" cy="10" r="1.05" fill="currentColor" stroke="none"/>
  </svg>`;
  archive.onfocus=()=>{hide();choose(-1)};
  archive.onpointerenter=e=>{if(e.pointerType==="mouse")hide()};
  archive.onclick=e=>{if(moved && e.detail)e.preventDefault()};
  track.append(archive);
  const [up, down] = ["up","down"].map(direction => {
    const cue = document.createElement("span");
    cue.className = "figure-cue " + direction;
    cue.hidden = true;
    spine.append(cue);
    return cue;
  });
  const mounted = new Map();
  let step, active = current, drag, frame, moved = false;
  let pointer, hoverTimer, touchOrigin=null, touchScrolling=false;
  const previews = new WeakMap();
  function trackPointer(e) {
    pointer = e.pointerType === "mouse" ? [e.clientX,e.clientY] : null;
  }
  rail.addEventListener("pointerenter",trackPointer);
  rail.addEventListener("pointermove",trackPointer);
  rail.addEventListener("pointerleave",e=>{pointer=null; if(e.pointerType==="mouse" && !tapped)hide()});
  function restoreHover() {
    if (frame || drag) return;
    rail.classList.remove("scrolling");
    if (!pointer) return;
    const link = document.elementFromPoint(...pointer)?.closest("#arcana a");
    previews.get(link)?.();
  }
  function afterScroll() {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(()=>{touchScrolling=false; restoreHover()}, 105);
  }

  function makeLink(i) {
    const [number, name, path, art, page] = items[i];
    const link = document.createElement("a");
    const [family,,variable] = physics[i];
    link.style.setProperty("--element",families[family]);
    link.dataset.index = i;
    link.tabIndex = i === active ? 0 : -1;
    link.draggable = false;
    link.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + path + '"/></svg>';
    const ordinal = document.createElement("small");
    ordinal.textContent = String(i).padStart(2,"0");
    const property = document.createElement("i");
    property.textContent = variable;
    link.append(ordinal,property);
    link.setAttribute("aria-label", name + ", " + physics[i][1] + (page ? "" : " · locked"));
    if (page) link.href = page;
    else {
      link.setAttribute("role", "link");
      link.setAttribute("aria-disabled", "true");
      link.insertAdjacentHTML("beforeend", '<svg aria-hidden="true" class="lock" viewBox="0 0 10 12"><path d="M1 5H9V11H1ZM3 5V3A2 2 0 0 1 7 3V5"/></svg>');
    }
    if (i === current) link.setAttribute("aria-current", "page");
    function show() {
      if (rail.hidden || drag || frame) return;
      // A visibility:hidden ancestor would hide this card with the interests line.
      if (preview.parentElement !== document.body) document.body.append(preview);
      if (preview.hidden || preview.dataset.card !== String(i)) {
        preview.replaceChildren(figurePlate(i,true));
        preview.dataset.card = String(i);
      }
      preview.hidden = false;
      preview.style.left = rail.getBoundingClientRect().right + "px";
      preview.style.top = Math.max(0,Math.min(link.getBoundingClientRect().top, innerHeight-preview.offsetHeight-6))+"px";
    }
    previews.set(link,show);
    link.onpointerenter = e => {
      if (e.pointerType === "mouse" && !rail.classList.contains("scrolling")) show();
    };
    link.onfocus = () => {
      choose(i);
      if (link.matches(":focus-visible")) show();
    };
    // A phone tap is followed by a mouse leave and a blur. Those belong to the finger lifting, not to a dismissed card.
    link.onpointerleave = e=>{if(e.pointerType==="mouse" && tapped!==link)hide()};
    link.onblur = ()=>{if(tapped!==link)hide()};
    link.onclick = e => {
      if (moved && e.detail) return e.preventDefault();
      // The click after a finger tap is often reported as a mouse click.
      const type=inputType==="touch"||inputType==="pen" ? inputType : (e.pointerType||inputType);
      inputType="";
      if(e.detail && (type==="touch" || type==="pen") && tapped!==link){
        e.preventDefault();
        hide();
        choose(i);
        show();
        if (preview.hidden) return;
        tapped=link;
        link.classList.add("previewing");
        return;
      }
      hide();
      if (!page) {
        if (art) show();
        return e.preventDefault();
      }
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      choose(i);
      link.classList.remove("arrival","spark");
      void link.offsetWidth;
      link.classList.add("spark");
      switchCard(i,true);
    };
    return link;
  }
  // Only the latest selection owns the fold light, even on history traversal.
  const beacon=document.createElement("span");
  beacon.className="card-beacon";
  beacon.setAttribute("role","status");
  spine.append(beacon);
  let request=0, pending=null, fadeTimer;
  function signal(i) {
    pending=i;
    if (i!==null) window.arcanaDial?.begin(i,items[i][2]);
    spine.classList.toggle("receiving",i!==null);
    beacon.textContent=i===null ? "" : "Loading "+items[i][1];
    mounted.forEach((link,k)=>link.classList.toggle("receiving",k===i));
  }
  switchCard(current,false);
  async function switchCard(i,navigate) {
    const token=++request;
    clearTimeout(fadeTimer);
    let failed=false;
    rail.setAttribute("aria-busy","true");
    signal(i);
    try {
      await loadScene(i);
      if (token!==request) return;
      await window.arcanaDial?.wait(i);
      if (token!==request) return;
      if (navigate) {
        const next=new URL(location.href);
        next.hash="";
        if(i!==current || location.hash) history.pushState({...history.state,figure:i},"",next);
        window.scrollTo({top:0,behavior:"instant"});
      }
      if (i===current) return;
      current=i;
      identify(i);
      mounted.forEach((node,index)=>{
        if (index===i) node.setAttribute("aria-current","page");
        else node.removeAttribute("aria-current");
      });
      document.dispatchEvent(new Event("figure-change"));
    } catch(error) {
      if (token!==request) return;
      failed=true;
      window.arcanaDial?.failed(i);
      console.error(error);
      beacon.textContent="Could not load "+items[i][1]+". Select it again to retry.";
    } finally {
      if(token===request) {
        if (!failed) beacon.textContent="";
        rail.removeAttribute("aria-busy");
        // Finish a visible glint even on a cache hit. Never hold up the scene.
        requestAnimationFrame(()=>{
          if (token!==request) return;
          if (failed) {
            spine.classList.remove("receiving");
            mounted.forEach(link=>link.classList.remove("receiving"));
            pending=null;
          } else fadeTimer=setTimeout(()=>signal(null),850);
        });
      }
    }
  }
  window.addEventListener("popstate",()=>{
    const i=history.state?.figure;
    if(live.includes(i)) switchCard(i,false);
  });
  function choose(i) {
    active = i;
    archive.tabIndex = i===-1 ? 0 : -1;
    mounted.forEach((link,j) => link.tabIndex = j === i ? 0 : -1);
  }
  function render() {
    if (rail.hidden) return;
    const first = Math.max(0,Math.floor(rail.scrollTop / step))-1;
    const end = Math.ceil((rail.scrollTop + rail.clientHeight) / step)-1;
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
        link.classList.toggle("receiving",i===pending);
        mounted.set(i,link);
        track.append(link);
      }
      mounted.get(i).style.top = (i+1) * step + "px";
    }
  }
  function layout() {
    if (rail.hidden) return;
    const stick=tapped;
    if (!stick) hide();
    const gap = Math.max(1,spine.clientHeight - 28);
    const fit = Math.floor(gap / (items.length+1));
    step = matchMedia("(pointer: fine)").matches && fit >= 40 ? Math.min(fit,44) : 44;
    const height = Math.min((items.length+1) * step, gap);
    const start = Math.floor((spine.clientHeight-height)/2);
    rail.style.setProperty("--step", step + "px");
    rail.style.top = start + "px";
    rail.style.height = height + "px";
    track.style.height = (items.length+1) * step + "px";
    up.style.top = start - 9 + "px";
    down.style.top = start + height + 6 + "px";
    render();
    if (pointer) afterScroll();
    if (stick?.isConnected && !rail.hidden) previews.get(stick)?.();
  }
  const observer = new ResizeObserver(layout);
  observer.observe(spine);
  window.addEventListener("resize", layout);
  rail.addEventListener("pointermove", e => {
    if (!touchOrigin) return;
    if (Math.hypot(e.clientX-touchOrigin[0], e.clientY-touchOrigin[1])>8) touchScrolling=true;
  });
  rail.addEventListener("scroll", () => {
    rail.classList.add("scrolling");
    afterScroll();
    // A finger that is only tapping can still nudge the rail. Keep the open cover card.
    if (touchScrolling || !tapped) hide();
    else previews.get(tapped)?.();
    render();
  });
  rail.onkeydown = e => {
    if (e.key === "Escape") return hide();
    const target = {ArrowDown:active+1, ArrowUp:active-1, Home:-1, End:items.length-1}[e.key];
    if (target === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    stop();
    choose(Math.max(-1,Math.min(items.length-1,target)));
    rail.scrollTop = Math.max((active+2)*step - rail.clientHeight, Math.min((active+1)*step,rail.scrollTop));
    render();
    (active===-1 ? archive : mounted.get(active)).focus({preventScroll:true});
  };

  // Touch uses native inertial scrolling. Mouse dragging gets the same release glide.
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  rail.addEventListener("wheel", e => {
    if (e.ctrlKey || !e.deltaY || rail.scrollHeight <= rail.clientHeight) return;
    e.preventDefault();
    stop();
    pointer = [e.clientX,e.clientY];
    const delta = e.deltaMode ? e.deltaY * 16 : e.deltaY;
    rail.scrollTop += Math.sign(delta) * Math.min(step, Math.abs(delta));
    afterScroll();
  }, {passive:false});
  rail.onpointerdown = e => {
    inputType=e.pointerType;
    touchScrolling=false;
    touchOrigin=e.pointerType==="mouse"?null:[e.clientX,e.clientY];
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
    afterScroll();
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
      if (!frame) afterScroll();
    }
    frame = requestAnimationFrame(glide);
  }
  expand(true);
  // A single pass of light along the rail, with a stronger glint on live cards.
  let delay=0;
  for (const node of mounted.values()) {
    node.style.setProperty("--arrival",delay+"ms");
    node.classList.add("arrival");
    delay+=64;
  }
  const intro = new AbortController();
  const dismiss = setTimeout(()=>{intro.abort();expand(false)},3000);
  for(const event of ["pointerenter","pointermove","pointerdown","touchstart","wheel","keydown","focusin"]) {
    spine.addEventListener(event,()=>{clearTimeout(dismiss);intro.abort()}, {signal:intro.signal,passive:true});
  }

  // These readings belong to the live scenes. The glyph and physical
  // quantity already have a home in the spine. Only the text lives here.
  const readings = {
    0: [
      "Watch his leading foot. The ground is still forming.",
      "Follow the rays from the star. A single light opens into many paths.",
      "Δx and Δp measure the spreads of position and momentum. Their product cannot fall below half the reduced Planck constant, ℏ.",
      "Even a perfect measurement leaves limits on what you can know about a particle.",
      "Choose your next step. How much certainty do you really need?"
    ],
    1: [
      "Find the point between the fingers. Now follow the dust into the open palm.",
      "Light from the far side of the disk bends around the black hole. You can see the same material along more than one path.",
      "Two equally likely possibilities leave one bit of uncertainty. A single clear answer can take it away.",
      "The Magician chooses which question to ask.",
      "What could you learn from the light that reaches you?"
    ],
    2: [
      "Watch her eye. A break in the dust lets a single point of light through.",
      "For an instant you can trace the bridge of her nose, her lips, her chin. The light fades. You still see her face.",
      "P(x) is your belief before the flash. Multiply by the chance of seeing it if x is true. Divide by the overall chance of the flash. That gives your revised belief, P(x|y).",
      "A planet crosses a distant star. From the light that goes missing, we learn the shape of an unseen world.",
      "What would you see differently if the light shifted?"
    ],
    3: [
      "Follow one red stream from her eye. Watch the banks.",
      "Water cuts a path. The next drop follows it and cuts a little deeper. A thousand small choices draw a river through the face of the Empress.",
      "Look for the ripples in the flood. The distance from one crest to the next is λ. A full wave turns through 2π radians. Divide by k, the radians per metre, to find that distance.",
      "Water carries seeds and silt. When it recedes, a new garden takes root in the bed of the old one. This is her gift of creation.",
      "What did the last flood leave you to grow?"
    ],
    4: [
      "Watch the great dial behind his shoulders. Find its echo on his skin.",
      "The Emperor holds a small heaven in his hand. Two turns of the dial measure one passage of light across his body.",
      "L is angular momentum. Its rate of change equals the external torque, τ. With no net torque, L stays constant.",
      "A skater draws in her arms and spins faster. A collapsing cloud of gas can do the same as a star forms.",
      "What keeps turning long after you let go?"
    ],
    5: [
      "Watch the seal turn. Follow the light from the staff to his eyes.",
      "Three listeners hold still. A glimmer travels down the threads of their robes, each a little out of step.",
      "A mass m on a spring of stiffness k has a natural frequency f₀. A stiffer spring raises the pitch. A heavier mass lowers it.",
      "Push a swing in time with its return. Each small push adds to the motion already there.",
      "Whose rhythm have you made your own?"
    ],
    6: [
      "Watch the stars on his cheek. Find their twins in the threads of her hair.",
      "What one remembers in blue, the other remembers in gold.",
      "For a pair in a pure state, the entropy of either part measures their entanglement.",
      "You can know the pair perfectly and still be unable to predict either outcome alone. The bond carries no message.",
      "How well could someone know you and still leave you free?"
    ],
    7: [
      "Follow the bright edge under his foot.",
      "The path freezes behind him. Look for the faint straight line where he would have gone without the turn.",
      "At ordinary speeds, momentum is mass times velocity. An impulse changes it.",
      "The more momentum he carries, the less the same sideways push turns him.",
      "Which part of your direction did you choose, and which part are you still carrying?"
    ],
    8: [
      "Look at her hand. It stays open.",
      "Follow the two currents moving in opposite directions. The center can hold without becoming still.",
      "A bound system weighs less than its separated parts. The mass difference times the speed of light squared gives the binding energy.",
      "To let the parts go free, that energy must be supplied again.",
      "What would it take to let go without closing your hand?"
    ],
    9: [
      'Stay with the ember. Watch how many winters pass outside it.',
      'Follow a ripple across the ground and up into the vault. His little patch of earth stays still.',
      'An ideal insulating boundary lets no heat pass through it. That alone cannot keep a world warm forever.',
      'He came here to find out which thoughts were his. He has lost count of the winters.',
      'What would be worth opening the door for?'
    ],
    10: [
      'She knows the hour the light will touch this stone again.',
      'Follow the long needles as they gather. A road opens in the water.',
      'Count the seconds between returns. That is the period T. Frequency f counts cycles each second. T = 1/f.',
      'The wheel can tell her when. It cannot tell her who will be here.',
      'What will you do differently when the light comes back?'
    ],
    11: [
      'Follow the blade all the way down.',
      'Trace the tear as it leaves her eye. Look for it under her jaw.',
      'In an isolated system the change in total energy is zero. Motion becomes light. Light becomes heat.',
      'She can account for every window in this city.',
      'Who lives where the heat goes?'
    ],
    12: [
      'Find the drop. Stay with it while the world falls away.',
      'Try calling him still. Now give the city that privilege.',
      'Two clocks in relative motion can disagree about elapsed time. At four fifths of light speed, three seconds on the passing clock span five in your frame.',
      'The drop and the man fall together.',
      'Whose clock have you been living by?'
    ],
    13: [
      'Watch the line of her closed eye.',
      'The cheek will leave first. Then the mouth.',
      'For equally likely states, entropy S = k ln Ω. Here k is the Boltzmann constant and Ω counts the microscopic ways to make the same visible state.',
      'How many ways could these grains make a cloud?',
      'How few could make this one person?'
    ],
    14: [
      'Follow one red thread from the lip of the bowl to her palm.',
      'The water warms her hand. Her hand cools the water.',
      'Heat flows from hot to cold. At thermal equilibrium, T₁ = T₂. Energy still passes both ways, in equal measure.',
      'She holds her hand there a moment longer.',
      'How do you know when you have given enough?'
    ],
    15: [
      'Watch the red bead. Its reflection is already in his eye.',
      'The ridges of his thumb tighten. The bead falls.',
      'In a potential well, force points downhill. A particle with too little energy to clear the rim can climb partway up and still fall back.',
      'He knows just how much pressure it takes to keep you here.',
      'What would it take to get over the rim?'
    ],
    16: [
      'Stand where the architect stands. Look up.',
      'One window flickers. Then a thousand windows answer.',
      'Near a continuous phase transition, the distance over which fluctuations are correlated can grow to the size of the whole system.',
      'He loved the idea that every part of his tower could feel every other part.',
      'Where can a tremor stop?'
    ],
    21: [
      'Find the spark beneath the raised foot.',
      'Follow a thread all the way to the horizon.',
      'The cosmic scale factor tells us how distances grow with the universe. At the same instant, twice the separation gives twice the rate of expansion.',
      'He walked to the edge of the world to see it whole. His own eyes were in the picture.',
      'Where have you seen that spark before?'
    ],
    19: [
      'Stand with the observer on the ridge.',
      'Deep in the Sun, hydrogen nuclei fuse into helium. A little mass becomes energy, Q = Δm c².',
      'At the surface, hot gas rises, cools and sinks. Watch the bright cells turn over.',
      'For one breath the arches lean toward you. Your visor catches a spark.',
      'What changes when you feel the Sun looking back?'
    ],
    20: [
      'Look for the one white figure in the water.',
      'Now look at the first stranger who answers.',
      'At a phase transition, energy can go into changing the state of matter while the temperature holds steady.',
      'For years, she thought nothing was changing.',
      'When did you first feel the change?'
    ],
    18: [
      'Watch the moon in the water.',
      'A gust crosses it. The moon above holds still.',
      'When two crests meet, their displacements add. When a crest meets an equal trough, the water can be level for an instant.',
      'Both waves are still travelling.',
      'What have you mistaken for stillness?'
    ],
    17: [
      "Follow the light through his fingers. Now turn toward the stars.",
      "The source holds its place in the sky. The water carries its echo.",
      "In a vacuum, wavelength λ times frequency ν equals the speed of light, c. Double the frequency and the crests draw twice as close.",
      "Radio waves and visible light both bring news of the past.",
      "Hold on. What you hope for may already be on its way."
    ]
  };

  let stopReading;
  function transmit(page) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    // Reserve the final line breaks so incoming words never shift the pane.
    const words = [];
    for (const part of page.querySelectorAll("p,small,.law div")) {
      const text = part.textContent;
      part.setAttribute("aria-label",text);
      part.textContent = "";
      for (const token of text.match(/\S+\s*/g)) {
        const span = document.createElement("span");
        span.textContent = token;
        span.style.visibility = "hidden";
        span.setAttribute("aria-hidden","true");
        part.append(span);
        words.push(span);
      }
    }
    let next = 0, timer, follow = true, last;
    const events = new AbortController();
    const options = {signal:events.signal};
    function stop() {
      clearTimeout(timer);
      last?.classList.remove("receiving-word");
      events.abort();
      stopReading = null;
    }
    function finish() {
      for (const word of words) word.style.visibility = "";
      stop();
    }
    function tick() {
      if (!message.open) return stop();
      last?.classList.remove("receiving-word");
      const word = last = words[next++];
      word.classList.add("receiving-word");
      word.style.visibility = "";
      if (follow && word.offsetTop + word.offsetHeight > page.scrollTop + page.clientHeight - 6)
        page.scrollTop = word.offsetTop + word.offsetHeight - page.clientHeight + 12;
      if (next === words.length) return stop();
      timer = setTimeout(tick, /[.!?]$/.test(word.textContent.trim()) ? 175 : 57);
    }
    stopReading = stop;
    page.addEventListener("click",finish,options);
    page.addEventListener("wheel",()=>follow=false,options);
    page.addEventListener("touchmove",()=>follow=false,options);
    page.addEventListener("keydown",e=>{
      if (e.key===" ") { e.preventDefault(); finish(); }
      if (/^(Arrow|Page|Home|End)/.test(e.key)) follow=false;
    },options);
    reduced.addEventListener("change",finish,options);
    tick();
  }


  let message;
  function receive(i) {
    if (!readings[i]) return;
    if (!message) {
      message = document.createElement("dialog");
      message.id = "arcana-reader";
      message.setAttribute("aria-labelledby","reading-title");
      document.body.append(message);
      message.addEventListener("click",e => {
        if (e.target.closest("button")) return message.close();
        if (e.target !== message) return;
        const box = message.getBoundingClientRect();
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) message.close();
      });
      document.addEventListener("figure-change",()=>message.close());
    }
    const [ordinal,name] = items[i];
    const [family,domain,,law] = physics[i];
    const [opening,scene,math,scale,meaning] = readings[i];
    message.innerHTML = `
      <div class="reading-head"><h2 id="reading-title">${ordinal} · ${name}</h2><button aria-label="Close" type="button">×</button></div>
      <div class="reading" tabindex="0" autofocus role="region" aria-labelledby="reading-title">
        <p>${opening}</p><p>${scene}</p>
        <div class="law"><small>${family} / ${domain}</small><div>${law}</div></div>
        <p>${math}</p><p>${scale}</p><p>${meaning}</p>
      </div>`;
    stopReading?.();
    message.showModal();
    transmit(message.querySelector(".reading"));
  }
  document.addEventListener("keydown",e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.defaultPrevented ||
        e.target.isContentEditable || e.target.closest("input,textarea,select,[role=textbox]")) return;
    if (e.key.toLowerCase() === "i") {
      e.preventDefault();
      if (e.repeat) return;
      if (message?.open) message.close();
      else receive(current);
    } else if (message?.open && (e.key === "Escape" || /^[dD1-8]$/.test(e.key))) {
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        message.close();
      }
    }
  },true);
})();
