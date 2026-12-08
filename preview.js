(() => {
  const root = document.documentElement;
  const canvas = document.querySelector("#preview-art");
  const ctx = canvas?.getContext("2d");
  const caption = document.querySelector(".preview-visual figcaption");
  const controls = [...document.querySelectorAll('input[name="preview"]')];
  const width = 800;
  const height = 432;
  const tau = 2 * Math.PI;
  const spectrum = ["#597fff", "#8ec9ff", "#91dfc0", "#efda85", "#fb8578", "#be75e9"];

  function path(points, stroke, fill) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function ellipse(x, y, rx, ry, tilt, stroke) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, tilt, 0, tau);
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  function base(signal, glow, grid = false) {
    const halo = ctx.createRadialGradient(400, 220, 18, 400, 220, 385);
    halo.addColorStop(0, glow);
    halo.addColorStop(1, "transparent");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    if (grid) {
      for (let x = 40; x < width; x += 40) path([[x, 0], [x, height]], signal + "19");
      for (let y = 32; y < height; y += 32) path([[0, y], [width, y]], signal + "19");
    }

    for (let i = 0; i < 155; i++) {
      const x = (i * 167.47 + i * i * 0.21) % width;
      const y = (i * 87.36 + i * i * 0.44) % height;
      ctx.fillStyle = signal + (i % 11 === 0 ? "a0" : "38");
      ctx.fillRect(x, y, i % 11 === 0 ? 2 : 1, 1);
    }

    for (const [x, y, dx, dy] of [[25, 24, 1, 1], [775, 24, -1, 1], [775, 408, -1, -1], [25, 408, 1, -1]]) {
      path([[x, y + 21 * dy], [x, y], [x + 27 * dx, y]], signal + "9c");
    }
    for (let i = 0; i < 25; i++) {
      const y = 72 + i * 12;
      path([[37, y], [i % 4 === 0 ? 49 : 42, y]], signal + "72");
      path([[763, y], [i % 4 === 0 ? 751 : 758, y]], signal + "72");
    }
  }

  function terrain() {
    base("#94b7fb", "#183a734d");
    for (let i = 0; i < 20; i++) {
      ellipse(400, 315, 111 + i * 8, 21 + i * 4, 0, spectrum[Math.floor(i / 3) % 6] + "5e");
    }

    const side = 19;
    const mesh = Array.from({ length: side }, (_, z) => Array.from({ length: side }, (_, x) => {
      const peaks = 107 * Math.exp(-((x - 6) ** 2 + (z - 8) ** 2) / 17)
        + 77 * Math.exp(-((x - 12) ** 2 + (z - 12) ** 2) / 10);
      const edge = Math.min(x, z, side - 1 - x, side - 1 - z, 3) / 3;
      const y = (peaks * (0.76 + 0.24 * Math.sin(x * 2.8 + z * 1.4))
        + 12 * Math.sin(x * 0.83 + z * 0.47)) * edge;
      return [400 + (x - z) * 13.8, 158 + (x + z) * 4.25 - y, y];
    }));
    const corners = [mesh[0][0], mesh[0][18], mesh[18][18], mesh[18][0]];
    path([corners[1], corners[2], corners[3], [corners[3][0], corners[3][1] + 8],
      [corners[2][0], corners[2][1] + 13], [corners[1][0], corners[1][1] + 8]], "#7b9cfa", "#1b284d");

    for (let depth = 0; depth < 2 * (side - 1); depth++) {
      for (let z = 0; z < side - 1; z++) {
        const x = depth - z;
        if (x < 0 || x >= side - 1) continue;
        const a = mesh[z][x];
        const b = mesh[z][x + 1];
        const c = mesh[z + 1][x];
        const d = mesh[z + 1][x + 1];
        const rock = a[2] > 67 ? "#e8cb81" : a[2] > 27 ? "#73bdc4" : "#6596fa";
        path([a, b, c, a], rock + "b8", a[2] > 54 ? "#293556" : "#0c1f40");
        path([b, d, c, b], rock + "8f", a[2] > 54 ? "#1d2947" : "#102d56");
      }
    }

    path([[400, 323], [400, 374]], "#a7d9fbab");
    ellipse(400, 374, 13, 4, 0, "#83bafb");
    ellipse(400, 374, 26, 8, 0, "#597fffa0");
  }

  function disc() {
    base("#f0b0a0", "#63215356");
    const tilt = -0.29;
    ctx.save();
    ctx.translate(414, 236);
    ctx.rotate(tilt);
    const foil = ctx.createLinearGradient(-265, -85, 255, 90);
    spectrum.forEach((color, i) => foil.addColorStop(i / (spectrum.length - 1), color));
    ctx.shadowColor = "#a559f2";
    ctx.shadowBlur = 15;
    for (let i = 0; i < 57; i++) {
      ctx.globalAlpha = i % 9 < 6 ? (i % 3 === 0 ? 0.77 : 0.31) : 0.15;
      ellipse(0, 0, 74 + i * 3.42, 24 + i * 1.26, 0, foil);
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ellipse(0, 0, 276, 100, 0, "#f1c19295");
    ellipse(0, 0, 62, 22, 0, "#f1bd8abb");
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * tau;
      path([[281 * Math.cos(a), 103 * Math.sin(a)], [289 * Math.cos(a), 107 * Math.sin(a)]], "#f1c19277");
    }
    ctx.restore();

    const apex = [414, 68];
    const left = [326, 184];
    const right = [491, 177];
    const front = [429, 225];
    const back = [405, 143];
    path([apex, back, right, apex], "#e9adddb0", "#8b509e49");
    path([apex, left, front, apex], "#ffd193", "#f9a66b32");
    path([apex, front, right, apex], "#e1b9ff", "#6117887a");
    for (let row = 1; row < 15; row++) {
      const fraction = row / 15;
      const project = ([x, y]) => [apex[0] + (x - apex[0]) * fraction, apex[1] + (y - apex[1]) * fraction];
      path([project(left), project(front), project(right)], spectrum[row % 6] + "bd");
    }
    path([[414, 238], [414, 353]], "#e4a8f182");
    path([[400, 353], [428, 353]], "#ffd193b0");
  }

  function vector() {
    base("#d2ba79", "#54502552", true);
    const cx = 404;
    const cy = 215;
    const radius = 139;
    const frame = "#e3c987";
    const mint = "#80d6b0";
    const tilt = -0.22;
    ellipse(cx, cy, 218, 71, tilt, mint + "7a");
    ellipse(cx, cy, 249, 93, tilt, mint + "38");
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.24);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    const shade = ctx.createRadialGradient(-38, -50, 0, 0, 0, radius);
    shade.addColorStop(0, "#3a4026");
    shade.addColorStop(1, "#141b13");
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = frame;
    ctx.stroke();
    for (let i = 1; i < 9; i++) {
      ellipse(0, 0, Math.sin(i * Math.PI / 10) * radius, radius, 0, frame + "6d");
      const lat = (i - 4.5) * Math.PI / 10;
      ellipse(0, Math.sin(lat) * radius, Math.cos(lat) * radius, 9 + 7 * Math.cos(lat), 0, frame + "70");
    }
    path([[-139, 0], [139, 0]], mint + "9b");
    path([[0, -139], [0, 139]], mint + "9b");
    ctx.restore();

    const orbit = Array.from({ length: 49 }, (_, i) => {
      const angle = i / 48 * Math.PI;
      const x = 218 * Math.cos(angle);
      const y = 71 * Math.sin(angle);
      return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)];
    });
    path(orbit, mint);
    const [nodeX, nodeY] = orbit[12];
    ellipse(nodeX, nodeY, 5, 5, 0, mint);
    path([[nodeX + 6, nodeY], [643, nodeY], [677, 317], [724, 317]], mint + "a0");

    const trace = Array.from({ length: 100 }, (_, i) =>
      [92 + i * 1.18, 333 - Math.sin(i * 0.46) * Math.sin(i / 99 * Math.PI) ** 2 * 23]);
    path([[87, 333], [219, 333]], frame + "64");
    path(trace, frame);
    for (let x = 91; x < 218; x += 10) path([[x, 361], [x, 366]], frame + "92");
  }

  const render = { terrain, disc, vector };

  function draw() {
    if (!ctx) return;
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * scale);
    canvas.height = Math.round(bounds.height * scale);
    const fit = Math.min(canvas.width / width, canvas.height / height);
    ctx.setTransform(fit, 0, 0, fit, (canvas.width - width * fit) / 2, (canvas.height - height * fit) / 2);
    ctx.lineWidth = 1.2;
    render[root.dataset.preview]();
  }

  function select(value) {
    const control = controls.find(input => input.value === value) || controls[0];
    control.checked = true;
    root.dataset.preview = control.value;
    if (caption) caption.textContent = control.nextElementSibling.textContent;
    document.querySelectorAll('[data-preview-link], a[href^="seats.html"]').forEach(link => {
      link.dataset.previewLink = "";
      const url = new URL(link.href);
      url.searchParams.set("mode", control.value);
      link.href = url.href;
    });
    draw();
  }

  function selectFromUrl() {
    select(new URL(location.href).searchParams.get("mode"));
  }

  controls.forEach(control => control.addEventListener("change", () => {
    select(control.value);
    const url = new URL(location.href);
    url.searchParams.set("mode", control.value);
    try {
      history.replaceState(null, "", url);
    } catch {
      // Local file previews can still switch even if the browser blocks URL updates.
    }
  }));

  selectFromUrl();
  window.addEventListener("popstate", selectFromUrl);
  if (canvas) new ResizeObserver(draw).observe(canvas);
})();
