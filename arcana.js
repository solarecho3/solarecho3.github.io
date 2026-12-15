(() => {
  const figures = [
    ["I", "The Magician", "magician-study.png", "#top"],
    ["XVII", "The Star", "star-study.png"]
  ];
  const tray = document.getElementById("arcana");
  const spine = tray.closest(".spine");
  const align = () => tray.style.setProperty("--edge", spine.getBoundingClientRect().right + "px");
  new ResizeObserver(align).observe(spine);
  tray.addEventListener("beforetoggle", align);
  for (const [number, name, art, page] of figures) {
    if (!art) continue;
    const link = document.createElement("a");
    const image = new Image();
    image.alt = "";
    image.loading = "lazy";
    image.src = "media/" + art;
    image.onerror = () => link.remove();
    const numeral = document.createElement("em");
    numeral.textContent = number;
    link.append(image, numeral, name);
    link.href = page || image.src;
    if (page) {
      link.setAttribute("aria-current", "page");
      link.onclick = () => tray.hidePopover();
    } else {
      link.target = "_blank";
      link.rel = "noopener";
      link.setAttribute("aria-label", name + " cover study (opens in a new tab)");
    }
    tray.append(link);
  }
})();
