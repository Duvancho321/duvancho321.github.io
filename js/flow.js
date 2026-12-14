// Hero: mapa base + flujo de partículas.
// Al norte del ecuador las partículas se colorean como temperatura de brillo IR (ciclones);
// en el ecuador y al sur, como espesor óptico de aerosoles (tonos de arena).
// El cursor agita el flujo.
(function () {
  var cvMap = document.getElementById('map');
  var cv = document.getElementById('flow');
  if (!cv || !cvMap) return;
  var ctx = cv.getContext('2d'), mctx = cvMap.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Ventana geográfica (equirectangular, tipo "cover")
  var VIEW = window.__VIEW || { lon0: -125, lon1: 130, lat0: -62, lat1: 70 };
  var W, H, dpr, s, ox, oy, world = null, parts = [], t = 0, raf;
  var mouse = { x: -9999, y: -9999, vx: 0, vy: 0 };

  // Ciclones: centros en lon/lat que derivan al oeste-noroeste y se reciclan
  var STORMS = [
    { lon: -55, lat: 17, R: 3.2, v: 1.1 },
    { lon: -30, lat: 12, R: 2.6, v: 0.85 },
    { lon: -96, lat: 13, R: 2.8, v: 1.0 }
  ];

  function lut(stops, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var x = i / (n - 1), k = 0;
      while (k < stops.length - 2 && x > stops[k + 1][0]) k++;
      var a = stops[k], b = stops[k + 1], f = (x - a[0]) / (b[0] - a[0]);
      var c = [0, 1, 2, 3].map(function (j) { return a[1][j] + (b[1][j] - a[1][j]) * f; });
      out.push('rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + c[3].toFixed(3) + ')');
    }
    return out;
  }
  // IR realzado: grises (nubes tibias) → cian → verde → amarillo → naranja → rojo (topes muy fríos)
  var BT = lut([
    [0.00, [150, 165, 195, 0.30]],
    [0.30, [220, 230, 245, 0.58]],
    [0.50, [34, 211, 238, 0.70]],
    [0.64, [20, 205, 67, 0.80]],
    [0.77, [242, 212, 61, 0.88]],
    [0.89, [242, 132, 46, 0.92]],
    [1.00, [229, 72, 77, 0.95]]
  ], 48);
  // AOD: arena pálida → ocre → siena
  var AOD = lut([
    [0.00, [238, 224, 192, 0.28]],
    [0.40, [242, 210, 140, 0.52]],
    [0.72, [232, 168, 90, 0.72]],
    [1.00, [205, 112, 45, 0.88]]
  ], 48);

  // SST fría (lengua fría del Pacífico ecuatorial): azul profundo → cian → casi blanco
  var SST = lut([
    [0.00, [80, 140, 235, 0.45]],
    [0.50, [60, 185, 250, 0.75]],
    [1.00, [190, 240, 255, 0.95]]
  ], 48);
  // Máscara de la lengua fría: ancha frente a Perú/Ecuador, se adelgaza hacia el oeste
  function tongue(lon, lat) {
    if (lon < -178 || lon > -76) return 0;
    var f = Math.max(0, Math.min(1, (lon + 178) / 98));          // 0 al oeste, 1 junto a la costa
    var c = Math.exp(-Math.pow((lat + 1 + 2 * f) / (1.6 + 4.5 * f), 2));
    var coast = Math.exp(-Math.pow((lon + 79 + 0.12 * (lat + 10)) / 3.5, 2)) * Math.exp(-Math.pow((lat + 8) / 6.5, 2));
    var edge = Math.min(1, (lon + 178) / 18, (-76 - lon) / 3);
    return Math.max(c, coast * 0.9) * edge;
  }

  function toPx(lon, lat) { return [ox + (lon - VIEW.lon0) * s, oy + (VIEW.lat1 - lat) * s]; }
  function toGeo(x, y) { return [VIEW.lon0 + (x - ox) / s, VIEW.lat1 - (y - oy) / s]; }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    [cv, cvMap].forEach(function (c) { c.width = W * dpr; c.height = H * dpr; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var sw = W / (VIEW.lon1 - VIEW.lon0), sh = H / (VIEW.lat1 - VIEW.lat0);
    s = Math.max(sw, sh);                       // cubrir el hero sin deformar
    ox = (W - (VIEW.lon1 - VIEW.lon0) * s) / 2;
    if (W < H) ox = W / 2 - (-72 - VIEW.lon0) * s;   // celular: centrar en Suramérica y la lengua fría
    oy = (H - (VIEW.lat1 - VIEW.lat0) * s) / 2;
    drawMap();
    var n = Math.min(1100, Math.floor((W * H) / 1700));
    parts = [];
    for (var i = 0; i < n; i++) parts.push(spawn());
  }

  function path(c, flat, close) {
    var prev = null;
    for (var i = 0; i < flat.length; i += 2) {
      var p = toPx(flat[i], flat[i + 1]);
      if (prev === null || Math.abs(flat[i] - prev) > 180) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]);
      prev = flat[i];
    }
    if (close) c.closePath();
  }

  function drawMap() {
    mctx.clearRect(0, 0, W, H);
    if (!world) return;
    mctx.beginPath();
    world.land.forEach(function (r) { path(mctx, r, true); });
    mctx.fillStyle = 'rgba(120,150,215,0.11)'; mctx.fill();
    mctx.beginPath();
    world.borders.forEach(function (l) { path(mctx, l, false); });
    mctx.strokeStyle = 'rgba(185,205,240,0.40)'; mctx.lineWidth = 0.75; mctx.stroke();
    // lengua fría: halo suave (rejilla de 0.5° escalada con suavizado)
    var gw = 208, gh = 64, off = document.createElement('canvas');
    off.width = gw; off.height = gh;
    var oc = off.getContext('2d'), img = oc.createImageData(gw, gh);
    for (var j = 0; j < gh; j++) for (var i = 0; i < gw; i++) {
      var k = tongue(-180 + i * 0.5 + 0.25, 8 - j * 0.5 - 0.25), o = (j * gw + i) * 4;
      img.data[o] = 56; img.data[o + 1] = 175; img.data[o + 2] = 250; img.data[o + 3] = 255 * 0.26 * k;
    }
    oc.putImageData(img, 0, 0);
    var g0 = toPx(-180, 8), g1 = toPx(-76, -24);
    mctx.imageSmoothingEnabled = true;
    mctx.drawImage(off, g0[0], g0[1], g1[0] - g0[0], g1[1] - g0[1]);
    // ecuador y trópicos
    [[0, 0.20], [23.44, 0.08], [-23.44, 0.08]].forEach(function (g) {
      var a = toPx(-180, g[0]), b = toPx(180, g[0]);
      mctx.beginPath(); mctx.setLineDash([4, 6]); mctx.moveTo(a[0], a[1]); mctx.lineTo(b[0], b[1]);
      mctx.strokeStyle = 'rgba(175,195,235,' + g[1] + ')'; mctx.lineWidth = 0.8; mctx.stroke(); mctx.setLineDash([]);
    });
  }

  function spawn() {
    var g = toGeo(Math.random() * W, Math.random() * H);
    return { lon: g[0], lat: g[1], life: 60 + Math.random() * 180, mix: Math.random() };
  }

  // Viento sintético en grados/paso
  function wind(lon, lat) {
    var u = -0.9 * Math.cos(lat * Math.PI / 52);           // alisios del este / oestes en latitudes medias
    var v = 0.35 * Math.sin(lon * 0.05 + t) * Math.cos(lat * 0.09 - t * 0.7);
    u += 0.25 * Math.sin(lat * 0.21 + t * 0.8) * Math.cos(lon * 0.04 - t);
    var cold = 0;
    for (var i = 0; i < STORMS.length; i++) {
      var S = STORMS[i], dx = lon - S.lon, dy = lat - S.lat, r = Math.sqrt(dx * dx + dy * dy) + 1e-3;
      if (r > 16) continue;
      var vt = S.v * 2.4 * (r < S.R ? r / S.R : Math.pow(S.R / r, 0.6)) * (1 - r / 16);
      // giro antihorario (hemisferio norte) con entrada en espiral
      u += (-dy / r) * vt - (dx / r) * vt * 0.22;
      v += (dx / r) * vt - (dy / r) * vt * 0.22;
      var th = Math.atan2(dy, dx);
      cold = Math.max(cold, Math.exp(-Math.pow(r / (S.R * 1.9), 2)) +
        0.5 * Math.exp(-Math.pow(r / 9, 2)) * (0.5 + 0.5 * Math.sin(2 * th - r * 0.8 + t * 3)));
    }
    // convección dispersa en la ZCIT
    cold = Math.max(cold, 0.38 * Math.exp(-Math.pow((lat - 8) / 4, 2)) * Math.max(0, Math.sin(lon * 0.23 + t * 2) * Math.cos(lon * 0.11 - t)));
    var aod = 0.5 + 0.32 * Math.sin(lon * 0.07 + t * 0.6) * Math.cos(lat * 0.12 - t * 0.4) +
      0.18 * Math.sin((lon + lat) * 0.15 - t * 0.9);
    return [u, v, Math.min(1, cold), Math.max(0, Math.min(1, aod))];
  }

  function moveStorms() {
    for (var i = 0; i < STORMS.length; i++) {
      var S = STORMS[i];
      S.lon -= 0.012; S.lat += 0.0025;                  // deriva oeste-noroeste
      if (S.lon < (i === 2 ? -118 : -85) || S.lat > 30) {   // reciclar
        S.lon = i === 2 ? -88 : -22 + Math.random() * 6; S.lat = 9 + Math.random() * 5;
      }
    }
  }

  function step() {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    advance(1);
    raf = requestAnimationFrame(step);
  }

  function advance(k) {
    t += 0.0035 * k;
    moveStorms();
    var px = 1.5 / s;                                     // grados por "unidad" de viento
    ctx.lineWidth = 1.3;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var w = wind(p.lon, p.lat);
      var a = toPx(p.lon, p.lat);
      var du = w[0] * px, dv = w[1] * px;
      var mx = a[0] - mouse.x, my = a[1] - mouse.y, d2 = mx * mx + my * my;
      if (d2 < 22000) {                                   // remolino del cursor
        var d = Math.sqrt(d2) + 1, f = (1 - d / 148) * 3.2;
        du += ((-my / d) * f + mouse.vx * 0.06) / s;
        dv -= ((mx / d) * f + mouse.vy * 0.06) / s;
      }
      // color: IR al norte, AOD en el ecuador y al sur (franja de mezcla 3–9°N)
      var ir = p.lat > 3 + p.mix * 6;
      var ct = ir ? 0 : tongue(p.lon, p.lat);
      ctx.strokeStyle = ir ? BT[(w[2] * 47) | 0] : (ct > 0.15 + p.mix * 0.3 ? SST[(ct * 47) | 0] : AOD[(w[3] * 47) | 0]);
      p.lon += du; p.lat += dv;
      var b = toPx(p.lon, p.lat);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      if (--p.life < 0 || b[0] < -10 || b[0] > W + 10 || b[1] < -10 || b[1] > H + 10) parts[i] = spawn();
    }
    mouse.vx *= 0.9; mouse.vy *= 0.9;
  }

  function still() { for (var k = 0; k < 140; k++) advance(1); }

  window.addEventListener('resize', function () { cancelAnimationFrame(raf); resize(); if (reduced) still(); else step(); });
  window.addEventListener('pointermove', function (e) {
    var r = cv.getBoundingClientRect(), nx = e.clientX - r.left, ny = e.clientY - r.top;
    var jx = nx - mouse.x, jy = ny - mouse.y;
    mouse.vx = Math.abs(jx) > 200 ? 0 : jx; mouse.vy = Math.abs(jy) > 200 ? 0 : jy;
    mouse.x = nx; mouse.y = ny;
  });
  document.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) cancelAnimationFrame(raf); else if (!reduced) step();
  });

  resize();
  fetch('data/world.json').then(function (r) { return r.json(); }).then(function (j) { world = j; drawMap(); }).catch(function () {});
  if (reduced) still(); else step();
})();
