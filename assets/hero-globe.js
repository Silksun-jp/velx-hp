/* トップページ右側：点で描いた地球＋基板パターン（VELX） */
(function () {
  var box = document.querySelector('.hero-globe');
  var cv = box && box.querySelector('canvas');
  var P = window.VELX_LAND;
  if (!cv || !P || !cv.getContext) return;
  var ctx = cv.getContext('2d');
  var TEAL = '0,214,190', PALE = '127,245,230', WHITE = '255,255,255';
  var D = Math.PI / 180, TILT = 18 * D, TAU = Math.PI * 2;
  var HUB = [138.4, 36.3]; // 日本（長野）
  var CITIES = [[127, 37.5], [114.1, 22.5], [100.5, 13.7], [77.6, 13], [11.6, 48.1], [-83, 42.3], [-121.9, 37.3], [-103.3, 20.7], [151.2, -33.9]];
  var W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;

  function vec(lon, lat) {
    var a = lon * D, b = lat * D;
    return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
  }
  var land = [];
  for (var i = 0; i < P.length; i += 2) land.push(vec(P[i], P[i + 1]));
  var hub = vec(HUB[0], HUB[1]);
  var arcs = CITIES.map(function (c, n) {
    var b = vec(c[0], c[1]);
    var dot = hub[0] * b[0] + hub[1] * b[1] + hub[2] * b[2];
    var om = Math.acos(Math.max(-1, Math.min(1, dot))), so = Math.sin(om), pts = [], m = 48;
    var lift = 0.10 + 0.22 * (om / Math.PI);
    for (var k = 0; k <= m; k++) {
      var t = k / m, s1 = Math.sin((1 - t) * om) / so, s2 = Math.sin(t * om) / so;
      var h = 1 + lift * Math.sin(Math.PI * t);
      pts.push([(hub[0] * s1 + b[0] * s2) * h, (hub[1] * s1 + b[1] * s2) * h, (hub[2] * s1 + b[2] * s2) * h]);
    }
    return { end: b, pts: pts, off: (n * 0.37) % 1 };
  });
  // 背景の細かな光の粒（毎回同じ配置）
  var seed = 7, stars = [];
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var s = 0; s < 90; s++) stars.push([rnd(), rnd(), 0.4 + rnd() * 0.9, rnd() * TAU, 0.5 + rnd()]);
  // 地球を囲む軌道の輪
  var RINGS = [{ rx: 1.34, ry: 0.36, rot: -20 * D, sp: 0.16, ph: 0.3 }, { rx: 1.52, ry: 0.52, rot: 24 * D, sp: -0.11, ph: 2.1 }];

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = box.clientWidth; H = box.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    R = Math.min(W, H) * 0.33; cx = W / 2; cy = H * 0.47;
  }
  // 回転（Y軸）→ 傾き（X軸）
  function proj(v, rot) {
    var cr = Math.cos(rot), sr = Math.sin(rot);
    var x = v[0] * cr - v[2] * sr, z = v[0] * sr + v[2] * cr, y = v[1];
    var y2 = y * Math.cos(TILT) - z * Math.sin(TILT), z2 = y * Math.sin(TILT) + z * Math.cos(TILT);
    return [cx + R * x, cy - R * y2, z2, x * x + y2 * y2];
  }
  function ring(g, back, t, base) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(g.rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, R * g.rx, R * g.ry, 0, back ? Math.PI : 0, back ? TAU : Math.PI);
    ctx.strokeStyle = 'rgba(' + TEAL + ',' + (back ? 0.14 : 0.42) + ')'; ctx.lineWidth = 1; ctx.stroke();
    var a = g.ph + t * g.sp, sy = Math.sin(a);
    if ((sy < 0) === back) { // 輪の上を回る小さな点
      ctx.fillStyle = 'rgba(' + PALE + ',' + (back ? 0.45 : 1) + ')';
      ctx.beginPath(); ctx.arc(R * g.rx * Math.cos(a), R * g.ry * sy, base * (back ? 1.8 : 2.6), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function draw(ms) {
    var t = ms / 1000, rot = (HUB[0] - 28) * D + t * (TAU / 110);
    var base = Math.max(1, R / 190), i, p;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (i = 0; i < stars.length; i++) {
      var st = stars[i], tw = 0.25 + 0.3 * (1 + Math.sin(st[3] + t * st[4]));
      ctx.fillStyle = 'rgba(' + PALE + ',' + (tw * 0.55).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(st[0] * W, st[1] * H, st[2], 0, TAU); ctx.fill();
    }
    // 地球の後ろの光
    var g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.7);
    g.addColorStop(0, 'rgba(' + TEAL + ',0.20)'); g.addColorStop(1, 'rgba(' + TEAL + ',0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ring(RINGS[0], true, t, base); ring(RINGS[1], true, t, base);
    // 球
    var sp = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    sp.addColorStop(0, 'rgba(20,60,54,0.85)'); sp.addColorStop(1, 'rgba(6,14,13,0.85)');
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = sp; ctx.fill();
    ctx.strokeStyle = 'rgba(' + TEAL + ',0.45)'; ctx.lineWidth = 1; ctx.stroke();
    // 陸地の点
    for (i = 0; i < land.length; i++) {
      p = proj(land[i], rot);
      if (p[2] > 0) {
        ctx.fillStyle = 'rgba(' + TEAL + ',' + (0.28 + 0.72 * p[2]).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(p[0], p[1], base * (0.7 + 0.9 * p[2]), 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(' + PALE + ',0.07)';
        ctx.beginPath(); ctx.arc(p[0], p[1], base * 0.7, 0, TAU); ctx.fill();
      }
    }
    // 日本から世界へ伸びる配線
    ctx.lineCap = 'round';
    arcs.forEach(function (a) {
      var prev = null;
      ctx.lineWidth = Math.max(1, base * 0.9);
      for (var k = 0; k < a.pts.length; k++) {
        var q = proj(a.pts[k], rot), vis = q[2] > 0 || q[3] > 1;
        if (prev && vis && prev.vis) {
          ctx.strokeStyle = 'rgba(' + TEAL + ',' + (q[2] > 0 ? 0.75 : 0.18) + ')';
          ctx.beginPath(); ctx.moveTo(prev.p[0], prev.p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        }
        prev = { p: q, vis: vis };
      }
      var f = (t * 0.22 + a.off) % 1, d = proj(a.pts[Math.round(f * (a.pts.length - 1))], rot);
      if (d[2] > 0 || d[3] > 1) {
        ctx.fillStyle = 'rgba(' + WHITE + ',' + (d[2] > 0 ? 0.95 : 0.3) + ')';
        ctx.beginPath(); ctx.arc(d[0], d[1], base * 2, 0, TAU); ctx.fill();
      }
      var e = proj(a.end, rot);
      if (e[2] > 0) { // ランド（基板のパッド）風の丸
        ctx.strokeStyle = 'rgba(' + TEAL + ',0.9)'; ctx.lineWidth = Math.max(1, base);
        ctx.beginPath(); ctx.arc(e[0], e[1], base * 3.2, 0, TAU); ctx.stroke();
      }
    });
    var h = proj(hub, rot);
    if (h[2] > 0) {
      var pu = (t % 2.4) / 2.4;
      ctx.strokeStyle = 'rgba(' + WHITE + ',' + (0.8 * (1 - pu)).toFixed(2) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(h[0], h[1], base * (4 + 14 * pu), 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(' + WHITE + ',1)';
      ctx.beginPath(); ctx.arc(h[0], h[1], base * 3.4, 0, TAU); ctx.fill();
    }
    ring(RINGS[0], false, t, base); ring(RINGS[1], false, t, base);
  }

  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var on = true;
  function loop(ms) { if (on) draw(ms); if (!still) requestAnimationFrame(loop); }
  size();
  window.addEventListener('resize', function () { size(); if (still) draw(0); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { on = e[0].isIntersecting; }).observe(box);
  requestAnimationFrame(loop);
})();
