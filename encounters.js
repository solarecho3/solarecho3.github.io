(() => {
  const media = document.querySelector("#media-list");
  const mediaSection = media.closest("section");
  const exhibits = [...media.querySelectorAll("article")];
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let selected = 0;
  let inView = false;
  let hovered = false;
  let paused = false;
  let timer;
  const selector = document.createElement("div");
  selector.className = "exhibit-selector";
  selector.setAttribute("role", "group");
  selector.setAttribute("aria-label", "Choose a media project");

  const film = media.querySelector("video");
  let resumeFilm = false;
  function syncFilm() {
    if (!film) return;
    if (!inView || document.hidden || film.closest("article").hidden) {
      if (!film.paused) resumeFilm = film.muted;
      film.pause();
    } else if (!film.dataset.viewer && window.createBirdPlayer) {
      film.dataset.viewer = "loading";
      window.createBirdPlayer(film, () => {
        film.dataset.viewer = "ready";
        syncFilm();
        schedule();
      });
    } else if (film.dataset.viewer !== "loading" && film.muted && !motionPreference.matches && !paused && (resumeFilm || film.currentTime===0 || film.ended)) {
      resumeFilm = false;
      film.play().catch(schedule);
    }
  }

  function show(index) {
    selected = index;
    exhibits.forEach((exhibit, position) => {
      const active = index === position;
      exhibit.hidden = !active;
      selector.children[position].setAttribute("aria-pressed", String(active));
    });
    syncFilm();
    document.dispatchEvent(new CustomEvent("exhibit", { detail: index }));
    schedule();
  }

  function canRotate() {
    return inView && !hovered && !paused && !document.hidden && !motionPreference.matches
      && (!film || film.closest("article").hidden || (film.paused && film.dataset.viewer !== "loading")) && !mediaSection.contains(document.activeElement);
  }

  function schedule() {
    clearTimeout(timer);
    if (!canRotate()) return;
    timer = setTimeout(() => {
      if (canRotate()) show((selected + 1) % exhibits.length);
    }, 7000);
  }

  exhibits.forEach((exhibit, index) => {
    const link = exhibit.querySelector(".role");
    const preview = exhibit.querySelector(".thumb");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = link.textContent;
    button.addEventListener("click", () => show(index));
    selector.append(button);
    preview.setAttribute("aria-label", link.textContent);
    if (preview===film) {
      film.addEventListener("play",schedule);
      film.addEventListener("pause",schedule);
      film.addEventListener("ended",schedule);
    } else {
      preview.tabIndex = -1;
    }
    const open = link.cloneNode();
    open.className = "exhibit-open";
    open.textContent = preview===film ? "Open film" : link.getAttribute("href").endsWith(".html") ? "Open project" : "Open original";
    exhibit.append(open);
    const title = document.createElement("span");
    title.textContent = link.textContent;
    link.replaceWith(title);
  });
  media.before(selector);
  media.classList.add("exhibits");
  const rotation = document.createElement("button");
  rotation.type = "button";
  rotation.className = "media-rotation";
  rotation.textContent = "Pause rotation";
  rotation.addEventListener("click", () => {
    paused = !paused;
    rotation.textContent = paused ? "Resume rotation" : "Pause rotation";
    schedule();
  });
  function syncPreference() {
    rotation.hidden = motionPreference.matches;
    schedule();
  }
  mediaSection.querySelector(".folio").append(rotation);
  motionPreference.addEventListener("change", syncPreference);
  document.addEventListener("visibilitychange", () => {
    syncFilm();
    schedule();
  });
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .15;
    syncFilm();
    schedule();
  }, { threshold: .15 }).observe(mediaSection);
  mediaSection.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    hovered = true;
    schedule();
  });
  mediaSection.addEventListener("pointerleave", () => {
    hovered = false;
    schedule();
  });
  mediaSection.addEventListener("pointerdown", schedule);
  mediaSection.addEventListener("wheel", schedule, { passive: true });
  mediaSection.addEventListener("focusin", schedule);
  mediaSection.addEventListener("focusout", () => queueMicrotask(schedule));
  syncPreference();
  const project = new URLSearchParams(location.search).get("media");
  const requested = exhibits.findIndex(item => item.dataset.project === project);
  show(requested >= 0 ? requested : Math.floor(Math.random() * exhibits.length));

  const sections = [...document.querySelectorAll(".chamber, #career, #media, #journal")];
  const nav = [...document.querySelectorAll(".scene-nav a")];
  let current;
  const update = () => {
    const cursor = innerHeight * .55;
    const active = sections.findLast(section => section.getBoundingClientRect().top <= cursor);
    if (!active || active.id === current) return;
    current = active.id;
    document.body.dataset.encounter = current;
    for (const link of nav) {
      if (link.hash === "#" + current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    document.dispatchEvent(new Event("encounter"));
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
