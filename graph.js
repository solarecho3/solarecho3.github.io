(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.id = "site-graph";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);

  var ctx = canvas.getContext("2d", { alpha: true });
  var w = 0;
  var h = 0;
  var dpr = 1;
  var raf = 0;
  var last = 0;
  var dark = root.getAttribute("data-theme") === "dark";
  var running = false;
  var cell = 64;
  var maxE = 1;
  var maxN = 1;
  var amp = 48;
  var ox = 0;
  var oy = 0;
  var phone = false;
  var lastInnerW = 0;
  var viewE = 1;
  var viewN = 1;
  var fadeMask = document.createElement("canvas");
  var fadeCtx = fadeMask.getContext("2d", { alpha: true });
  // Viewing angle is how far the eye sits above the ground. The isometric angle is about 35 degrees.
  // This view is 20 degrees flatter, near 15 degrees. East still runs up-right and north up-left.
  var ISO = Math.asin(1 / Math.sqrt(3));
  var BETA = ISO - 20 * Math.PI / 180;
  var SCALE = 1 / Math.cos(ISO);
  var GROUND_X = SCALE / Math.SQRT2;
  var GROUND_Y = SCALE * Math.sin(BETA) / Math.SQRT2;
  var HEIGHT_Y = SCALE * Math.cos(BETA);
  var still = null;

  try {
    var query = new URLSearchParams(window.location.search).get("still");
    if (query !== null && query !== "") {
      var parsed = Number(query);
      if (!isNaN(parsed)) still = parsed;
    }
  } catch (error) {}

  function hash(ix, iy) {
    var n = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function fade(t) {
    return t * t * (3 - 2 * t);
  }

  function valueNoise(x, y) {
    var x0 = Math.floor(x);
    var y0 = Math.floor(y);
    var tx = fade(x - x0);
    var ty = fade(y - y0);
    var v00 = hash(x0, y0);
    var v10 = hash(x0 + 1, y0);
    var v01 = hash(x0, y0 + 1);
    var v11 = hash(x0 + 1, y0 + 1);
    var a = v00 + (v10 - v00) * tx;
    var b = v01 + (v11 - v01) * tx;
    return a + (b - a) * ty;
  }

  function field(x, y) {
    var sum = 0;
    var weight = 0;
    var freq = 1;
    var gain = 0.55;
    for (var octave = 0; octave < 4; octave++) {
      sum += gain * valueNoise(x * freq, y * freq);
      weight += gain;
      freq *= 2.03;
      gain *= 0.5;
    }
    return sum / weight;
  }

  function elevation(east, north, time) {
    var region = field(east * 0.0034 + time * 0.016, north * 0.0034) * 2 - 1;
    var hills = field(east * 0.0082 + 4.2, north * 0.0082 - time * 0.022) * 2 - 1;
    var fine = field(east * 0.017 + time * 0.03, north * 0.017 + 11) * 2 - 1;
    return region * 0.64 + hills * 0.26 + fine * 0.1;
  }

  function groundExtent(margin) {
    var eastMax = 0;
    var northMax = 0;
    var corners = [
      [-w / 2 - margin, -h / 2 - margin],
      [-w / 2 - margin, h / 2 + margin],
      [w / 2 + margin, -h / 2 - margin],
      [w / 2 + margin, h / 2 + margin]
    ];
    for (var i = 0; i < corners.length; i++) {
      var sx = corners[i][0];
      var sy = corners[i][1];
      var along = sx / GROUND_X;
      var across = -sy / GROUND_Y;
      var east = Math.abs((along + across) / 2);
      var north = Math.abs((across - along) / 2);
      if (east > eastMax) eastMax = east;
      if (north > northMax) northMax = north;
    }
    return { east: eastMax, north: northMax };
  }

  function layout() {
    var span = Math.min(w, h);
    phone = span < 700;
    cell = Math.max(phone ? 36 : 46, Math.min(phone ? 64 : 70, span * (phone ? 0.07 : 0.064)));
    amp = span * (phone ? 0.11 : 0.15);
    var visible = groundExtent(48);
    viewE = visible.east;
    viewN = visible.north;
    var maxCols = phone ? 26 : 64;
    var maxRows = phone ? 18 : 42;
    var minStretch = 0.88;
    var needE = (viewE * 2) / Math.max(1, maxCols - 2) / minStretch;
    var needN = (viewN * 2) / Math.max(1, maxRows - 2) / minStretch;
    if (needE > cell) cell = needE;
    if (needN > cell) cell = needN;
    // Opacity stays full on the screen and only falls past the edge, so the
    // left side does not fade out before the cloth leaves the window. A hill
    // can pull a vertex back toward the screen by amp * HEIGHT_Y, so the mesh
    // is built past the edge by that much. Cell size stays on the visible ground.
    var past = phone ? 80 : 110;
    var cover = past + amp * HEIGHT_Y;
    var mesh = groundExtent(cover);
    maxE = mesh.east;
    maxN = mesh.north;
    ox = w * 0.5;
    oy = h * 0.56;
    buildFadeMask();
  }

  function buildFadeMask() {
    var step = 8;
    var mw = Math.max(2, Math.ceil(w / step) + 1);
    var mh = Math.max(2, Math.ceil(h / step) + 1);
    fadeMask.width = mw;
    fadeMask.height = mh;
    var img = fadeCtx.createImageData(mw, mh);
    var data = img.data;
    var lip = phone ? 10 : 14;
    for (var y = 0; y < mh; y++) {
      var py = y * step;
      if (py > h) py = h;
      var dy = py < h - py ? py : h - py;
      for (var x = 0; x < mw; x++) {
        var px = x * step;
        if (px > w) px = w;
        var dx = px < w - px ? px : w - px;
        var d = dx < dy ? dx : dy;
        // Full across the screen. The last few pixels ease to 0.9, and the
        // rest of the fall is past the edge, where this mask cannot draw.
        var a = 255;
        if (d < lip) a = Math.round((0.9 + 0.1 * (d / lip)) * 255);
        var i = (y * mw + x) * 4;
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = a;
      }
    }
    fadeCtx.putImageData(img, 0, 0);
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    phone = Math.min(w, h) < 700;
    dpr = Math.min(window.devicePixelRatio || 1, phone ? 1 : 2);
    lastInnerW = w;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
  }

  function project(east, north, height) {
    return {
      x: ox + (east - north) * GROUND_X,
      y: oy - (east + north) * GROUND_Y - height * HEIGHT_Y
    };
  }

  function meshAt(time) {
    var stretchE = 1 + 0.1 * Math.sin(time * 0.21);
    var stretchN = 1 + 0.08 * Math.sin(time * 0.17 + 1.4);
    var stepE = cell * stretchE;
    var stepN = cell * stretchN;
    var scrollE = time * 34;
    var scrollN = time * 15;
    var startE = Math.floor((scrollE - maxE) / stepE) * stepE;
    var startN = Math.floor((scrollN - maxN) / stepN) * stepN;
    var cols = Math.ceil((maxE * 2) / stepE) + 2;
    var rows = Math.ceil((maxN * 2) / stepN) + 2;
    var points = new Array(rows);
    for (var r = 0; r < rows; r++) {
      var row = new Array(cols);
      var north = startN + r * stepN;
      var localN = north - scrollN;
      for (var c = 0; c < cols; c++) {
        var east = startE + c * stepE;
        var localE = east - scrollE;
        var height = elevation(east, north, time) * amp;
        var p = project(localE, localN, height);
        p.z = height;
        p.east = localE;
        p.north = localN;
        p.mark = hash(Math.floor(east / 96), Math.floor(north / 96));
        row[c] = p;
      }
      points[r] = row;
    }
    return points;
  }

  function draw(time) {
    ctx.clearRect(0, 0, w, h);
    var ink = dark ? "255,255,255" : "0,0,0";
    var linePeak = dark ? 0.22 : 0.16;
    var dotPeak = dark ? 0.72 : 0.62;
    var pass = phone ? 46 : 34;
    var reachE = viewE * 0.72;
    var reachN = viewN * 0.72;
    var scanEast = -reachE + ((time % pass) / pass) * reachE * 2;
    var scanNorth = -reachN + (((time / pass) * 4) % 1) * reachN * 2;
    var reach = cell * 3.1;
    var points = meshAt(time);
    var rows = points.length;
    var cols = points[0].length;

    ctx.lineWidth = 0.7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (var r = rows - 1; r >= 0; r--) {
      for (var c = cols - 1; c >= 0; c--) {
        var a = points[r][c];
        if (c > 0) stroke(a, points[r][c - 1], true);
        if (r > 0) stroke(a, points[r - 1][c], false);
      }
    }

    for (var rr = 0; rr < rows; rr++) {
      for (var cc = 0; cc < cols; cc++) {
        var node = points[rr][cc];
        var reading = readAt(node.east, node.north);
        if (phone && reading < 0.12 && node.mark < 0.84) continue;
        dot(node, reading);
      }
    }

    function readAt(east, north) {
      var de = (east - scanEast) / reach;
      var dn = (north - scanNorth) / reach;
      var dist = Math.sqrt(de * de + dn * dn);
      if (dist >= 1) return 0;
      var t = 1 - dist;
      return t * t;
    }

    function stroke(a, b, warp) {
      if (a.x < 0 && b.x < 0) return;
      if (a.y < 0 && b.y < 0) return;
      if (a.x > w && b.x > w) return;
      if (a.y > h && b.y > h) return;
      var slope = Math.abs(a.z - b.z) / cell;
      var body = 0.48 + 0.52 * Math.min(1, slope * 2.1);
      var linked = Math.min(readAt(a.east, a.north), readAt(b.east, b.north));
      var weave = warp ? 1 : 0.82;
      var alpha = linePeak * body * weave * (0.5 + 2.6 * linked);
      if (alpha < 0.016) return;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = "rgba(" + ink + "," + Math.min(0.9, alpha).toFixed(3) + ")";
      ctx.stroke();
    }

    function dot(node, reading) {
      if (node.x < -8 || node.y < -8 || node.x > w + 8 || node.y > h + 8) return;
      var presence = 0.16 + 0.38 * node.mark + reading * 2.2;
      var lift = 0.5 + 0.5 * Math.max(-1, Math.min(1, node.z / amp));
      var weight = (0.35 + 0.65 * lift) * presence;
      var radius = 0.48 + node.mark * 0.4 + reading * 2.8;
      if (reading > 0.08) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius + 3.2, 0, 6.2831853);
        ctx.fillStyle = "rgba(" + ink + "," + (0.14 * Math.min(1, weight)).toFixed(3) + ")";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, 6.2831853);
      ctx.fillStyle = "rgba(" + ink + "," + Math.min(0.92, dotPeak * weight).toFixed(3) + ")";
      ctx.fill();
    }

    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fadeMask, 0, 0, w, h);
    ctx.restore();
  }

  function frame(now) {
    if (!last) last = now;
    var elapsed = now - last;
    if (elapsed < 32) {
      raf = window.requestAnimationFrame(frame);
      return;
    }
    var dt = Math.min(0.05, elapsed / 1000);
    last = now;
    frame.time += dt;
    draw(frame.time);
    raf = window.requestAnimationFrame(frame);
  }
  frame.time = 0;

  function start() {
    if (running || reduce || still !== null) return;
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
  draw(still === null ? 0 : still);
  if (!reduce && still === null) start();

  var scrollHold = 0;
  window.addEventListener("scroll", function () {
    if (reduce || still !== null) return;
    stop();
    if (scrollHold) clearTimeout(scrollHold);
    scrollHold = setTimeout(function () {
      scrollHold = 0;
      if (!document.hidden) start();
    }, 160);
  }, { passive: true });

  window.addEventListener("resize", function () {
    var nw = window.innerWidth;
    var nh = window.innerHeight;
    if (lastInnerW && Math.abs(nw - lastInnerW) < 1 && Math.abs(nh - h) < 90) return;
    resize();
    if (!running) draw(still === null ? frame.time : still);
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
      if (!running) draw(still === null ? frame.time : still);
    }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }
})();
