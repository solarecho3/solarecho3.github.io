(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.id = "site-graph";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);

  var ctx = canvas.getContext("2d", { alpha: true });
  var nodes = [];
  var w = 0;
  var h = 0;
  var dpr = 1;
  var raf = 0;
  var last = 0;
  var dark = root.getAttribute("data-theme") === "dark";
  var running = false;

  function rnd(state) {
    state.v = (state.v + 0x6d2b79f5) | 0;
    var t = Math.imul(state.v ^ (state.v >>> 15), 1 | state.v);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function seed() {
    var span = Math.min(w, h);
    var count = Math.max(span < 700 ? 40 : 46, Math.min(78, Math.round((w * h) / 18500)));
    var gap = Math.max(span < 700 ? 44 : 62, Math.min(108, span * 0.07));
    var gap2 = gap * gap;
    var state = { v: 0x51f1e };
    nodes = [];
    var guard = 0;
    while (nodes.length < count && guard < count * 60) {
      guard += 1;
      var x = rnd(state) * w;
      var y = rnd(state) * h;
      var open = true;
      for (var i = 0; i < nodes.length; i++) {
        var dx = nodes[i].x - x;
        var dy = nodes[i].y - y;
        if (dx * dx + dy * dy < gap2) {
          open = false;
          break;
        }
      }
      if (!open && nodes.length < count - 6) continue;
      var depth = 0.35 + rnd(state) * 0.65;
      var angle = rnd(state) * 6.2831853;
      var speed = (5.5 + rnd(state) * 6.5) * (0.45 + depth * 0.55);
      nodes.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        phase: rnd(state) * 6.2831853,
        depth: depth,
        r: 0.9 + depth * 0.95
      });
    }
  }

  function resize() {
    var nextW = window.innerWidth;
    var nextH = window.innerHeight;
    if (nodes.length && w > 0 && h > 0 && (nextW !== w || nextH !== h)) {
      var sx = nextW / w;
      var sy = nextH / h;
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].x *= sx;
        nodes[i].y *= sy;
      }
    }
    w = nextW;
    h = nextH;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!nodes.length) seed();
  }

  function reach() {
    var span = Math.min(w, h);
    if (span < 700) return Math.max(124, Math.min(156, span * 0.36));
    return Math.max(168, Math.min(210, span * 0.22));
  }

  function rim(x, y) {
    var band = 42;
    var fx = Math.min(1, Math.max(0, Math.min(x, w - x) / band));
    var fy = Math.min(1, Math.max(0, Math.min(y, h - y) / band));
    return Math.min(fx, fy);
  }

  function step(dt) {
    var margin = 28;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.phase += dt * (0.18 + n.depth * 0.22);
      var curl = Math.sin(n.phase) * 0.35;
      n.x += (n.vx - n.vy * curl) * dt;
      n.y += (n.vy + n.vx * curl) * dt;
      if (n.x < -margin) n.x = w + margin;
      else if (n.x > w + margin) n.x = -margin;
      if (n.y < -margin) n.y = h + margin;
      else if (n.y > h + margin) n.y = -margin;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    var ink = dark ? "255,255,255" : "0,0,0";
    var linePeak = dark ? 0.28 : 0.2;
    var dotPeak = dark ? 0.78 : 0.68;
    var max = reach();
    var max2 = max * max;
    var n = nodes.length;

    ctx.lineWidth = 0.7;
    ctx.lineCap = "round";

    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        var dx = nodes[i].x - nodes[j].x;
        var dy = nodes[i].y - nodes[j].y;
        var d2 = dx * dx + dy * dy;
        if (d2 >= max2) continue;
        var d = Math.sqrt(d2);
        var fade = 1 - d / max;
        var near = 0.62 + 0.38 * Math.min(nodes[i].depth, nodes[j].depth);
        var edge = 0.45 + 0.55 * Math.min(rim(nodes[i].x, nodes[i].y), rim(nodes[j].x, nodes[j].y));
        var alpha = Math.pow(fade, 1.15) * linePeak * near * edge;
        if (alpha < 0.018) continue;
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[j].x, nodes[j].y);
        ctx.strokeStyle = "rgba(" + ink + "," + alpha.toFixed(3) + ")";
        ctx.stroke();
      }
    }

    for (var k = 0; k < n; k++) {
      var node = nodes[k];
      var weight = (0.5 + 0.5 * node.depth) * (0.4 + 0.6 * rim(node.x, node.y));
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r + 2.2, 0, 6.2831853);
      ctx.fillStyle = "rgba(" + ink + "," + (0.045 * weight).toFixed(3) + ")";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, 6.2831853);
      ctx.fillStyle = "rgba(" + ink + "," + (dotPeak * weight).toFixed(3) + ")";
      ctx.fill();
    }
  }

  function frame(now) {
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduce) return;
    running = true;
    last = 0;
    raf = window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  resize();
  draw();
  if (!reduce) start();

  window.addEventListener("resize", function () {
    resize();
    if (!running) draw();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  if (window.MutationObserver) {
    new MutationObserver(function () {
      var next = root.getAttribute("data-theme") === "dark";
      if (next === dark) return;
      dark = next;
      if (!running) draw();
    }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }
})();
