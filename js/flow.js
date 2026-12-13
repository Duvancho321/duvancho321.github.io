// Campo de flujo para el hero: partículas siguen un campo de ángulos y el cursor las agita.
(function () {
  var cv = document.getElementById('flow');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W, H, dpr, parts = [], mouse = { x: -9999, y: -9999, vx: 0, vy: 0 }, t = 0, raf;
  var COLORS = ['rgba(255,255,255,.55)', 'rgba(255,255,255,.35)', 'rgba(11,16,32,.30)'];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(900, Math.floor((W * H) / 2200));
    parts = [];
    for (var i = 0; i < n; i++) parts.push(spawn(true));
  }
  function spawn() {
    return { x: Math.random() * W, y: Math.random() * H, life: 60 + Math.random() * 160, c: COLORS[(Math.random() * COLORS.length) | 0] };
  }
  function angle(x, y) {
    var s = 0.0016;
    return Math.sin(x * s + t) * 1.7 + Math.cos(y * s * 1.3 - t * 0.8) * 1.7 + Math.sin((x + y) * s * 0.6 + t * 0.5);
  }
  function step() {
    // desvanece la estela sin borrar el degradado del fondo
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = 1.1;
    t += 0.0035;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var a = angle(p.x, p.y);
      var vx = Math.cos(a) * 1.3, vy = Math.sin(a) * 1.3;
      var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 22000) { // remolino alrededor del cursor
        var d = Math.sqrt(d2) + 1, f = (1 - d / 148) * 3.2;
        vx += (-dy / d) * f + mouse.vx * 0.06;
        vy += (dx / d) * f + mouse.vy * 0.06;
      }
      ctx.strokeStyle = p.c;
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      p.x += vx; p.y += vy;
      ctx.lineTo(p.x, p.y); ctx.stroke();
      if (--p.life < 0 || p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) parts[i] = spawn();
    }
    mouse.vx *= 0.9; mouse.vy *= 0.9;
    raf = requestAnimationFrame(step);
  }
  function still() { // sin animación: un cuadro estático
    for (var k = 0; k < 220; k++) step_once();
  }
  function step_once() {
    ctx.lineWidth = 1.1;
    var p = spawn(), a;
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    for (var j = 0; j < 40; j++) { a = angle(p.x, p.y); p.x += Math.cos(a) * 3; p.y += Math.sin(a) * 3; ctx.lineTo(p.x, p.y); }
    ctx.strokeStyle = p.c; ctx.stroke();
  }

  window.addEventListener('resize', function () { cancelAnimationFrame(raf); resize(); if (!reduced) step(); else still(); });
  window.addEventListener('pointermove', function (e) {
    var r = cv.getBoundingClientRect();
    var nx = e.clientX - r.left, ny = e.clientY - r.top;
    mouse.vx = nx - mouse.x > 200 ? 0 : (nx - mouse.x); mouse.vy = ny - mouse.y > 200 ? 0 : (ny - mouse.y);
    mouse.x = nx; mouse.y = ny;
  });
  window.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) cancelAnimationFrame(raf); else if (!reduced) step();
  });
  resize();
  if (reduced) still(); else step();
})();
