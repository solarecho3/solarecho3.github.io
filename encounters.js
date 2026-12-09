(() => {
  const media = document.querySelector("#media-list");
  const exhibits = [...media.querySelectorAll("article")];
  const selector = document.createElement("div");
  selector.className = "exhibit-selector";
  selector.setAttribute("role", "group");
  selector.setAttribute("aria-label", "Choose a media project");

  function show(index) {
    exhibits.forEach((exhibit, position) => {
      const active = index === position;
      exhibit.hidden = !active;
      selector.children[position].setAttribute("aria-pressed", String(active));
    });
    document.dispatchEvent(new CustomEvent("exhibit", { detail: index }));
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
    preview.tabIndex = -1;
    const open = link.cloneNode();
    open.className = "exhibit-open";
    open.textContent = link.getAttribute("href").endsWith(".html") ? "Open project" : "Open original";
    exhibit.append(open);
    const title = document.createElement("span");
    title.textContent = link.textContent;
    link.replaceWith(title);
  });
  media.before(selector);
  media.classList.add("exhibits");
  show(0);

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
