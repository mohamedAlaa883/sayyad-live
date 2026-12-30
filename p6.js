/* p6 — اتجاه الحيوانات، المشاعل، الناس (NPCs)، وأسماء قارئ الشاشة
   بيتحمّل بعد p4 وبعد p5، وبيستخدم متغيرات اللعبة اللي في نفس المستند. */
(function () {
  'use strict';
  if (window.__p6) return; window.__p6 = 1;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  function now() { return (window.performance && performance.now()) ? performance.now() : Date.now(); }

  /* ================= 1) اتجاه الحيوانات: دوران ناحية الحركة بس ================= */
  var MOVING = { walk: 1, come: 1, flee: 1, hunt: 1, attack: 1, drink: 1 };
  function fixHeading() {
    try {
      for (var i = 0; i < herd.length; i++) {
        var d = herd[i]; if (!d || !d.g) continue;
        var p = d.g.position;
        if (d.__px === undefined) { d.__px = p.x; d.__pz = p.z; d.__hy = d.g.rotation.y; d.__stuck = 0; continue; }
        var moved = Math.hypot(p.x - d.__px, p.z - d.__pz) > 0.012;
        if (moved) { d.__px = p.x; d.__pz = p.z; d.__hy = d.g.rotation.y; d.__stuck = 0; }
        else if (MOVING[d.st]) {
          /* المفروض بيتحرك ومش بيتحرك = مسدود: لف بهدوء ناحية وسط الخريطة بدل اللف حول نفسه */
          d.__stuck++;
          if (d.__stuck > 3) {
            var want = Math.atan2(p.x, p.z);
            d.g.rotation.y = d.__hy + wrapA(want - d.__hy) * 0.05;
            d.__hy = d.g.rotation.y;
            if (d.__stuck > 90) d.__stuck = 0;
          }
        } else if (d.st !== 'attack') {
          /* واقف: خليه على اتجاه آخر حركة، مفيش لف */
          d.g.rotation.y = d.__hy;
        }
      }
    } catch (e) { window.__p6e1 = e.message; }
  }

  /* ================= 2) المشاعل والناس ================= */
  var torchObjs = [], npcObjs = [], ghost = null, placing = null;
  var NPC_COLORS = [0x8a6a3a, 0x3a6a8a, 0x3f5a33, 0x7a3f6a, 0x6a5030, 0xb0703a];

  function torchMesh() {
    var g = new T.Group(), wood = M(0x5a3d27), metal = M(0x3a352f);
    part(g, new T.CylinderGeometry(.07, .1, 2.1, 7), wood, 0, 1.05, 0);
    part(g, new T.CylinderGeometry(.18, .24, .2, 8), metal, 0, .1, 0);
    part(g, new T.SphereGeometry(.17, 8, 6), M(0x2a2118), 0, 2.15, 0);
    var f = new T.Sprite(new T.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    f.position.set(0, 2.42, 0); f.scale.set(1.5, 2, 1); g.add(f); g.userData.flame = f;
    return g;
  }
  function addTorch(x, z, quiet) {
    var g = torchMesh(); g.position.set(x, H(x, z), z); sc.add(g);
    var o = { g: g, x: x, z: z, f: g.userData.flame };
    torchObjs.push(o); try { flames.push(o.f); } catch (e) { }
    if (!quiet) { try { puff(new T.Vector3(x, H(x, z) + 2.3, z), 0xffb040, 8, .12, .7); } catch (e) { } say('حطيت مشعل — الناس هتعتبره ملجأ'); }
    return o;
  }
  function nearestTorch(x, z) {
    var b = null, bl = 1e9;
    for (var i = 0; i < torchObjs.length; i++) { var l = Math.hypot(torchObjs[i].x - x, torchObjs[i].z - z); if (l < bl) { b = torchObjs[i]; bl = l; } }
    return b;
  }
  /* شخص واضح: كتفين ودراعات وقبعة ورجلين — مش كبسولة */
  function person(color) {
    var g = new T.Group(), c = M(color), skin = M(0xc58c64), pants = M(0x3a332c), legs = [];
    part(g, new T.CapsuleGeometry(.2, .42, 4, 8), c, 0, 1.12, 0);           /* الجسم */
    part(g, new T.BoxGeometry(.46, .15, .27), c, 0, 1.42, 0);               /* الكتفين */
    for (var a = 0; a < 2; a++) {
      var sx = a ? 1 : -1;
      part(g, new T.CylinderGeometry(.058, .05, .52, 7), c, sx * .26, 1.18, 0, 0, 0, sx * .16); /* الدراع */
      part(g, new T.SphereGeometry(.062, 8, 6), skin, sx * .30, .93, .02);  /* الإيد */
    }
    part(g, new T.SphereGeometry(.135, 10, 8), skin, 0, 1.62, 0);           /* الراس */
    part(g, new T.CylinderGeometry(.12, .21, .1, 10), pants, 0, 1.73, 0);   /* القبعة */
    part(g, new T.BoxGeometry(.3, .3, .16), M(0x5a4a34), 0, 1.18, .22);     /* شنطة على الظهر */
    for (var l = 0; l < 2; l++) {
      var lg = new T.Group();
      lg.position.set(l ? .11 : -.11, .82, 0);
      part(lg, new T.CylinderGeometry(.085, .07, .8, 7), pants, 0, -.4, 0);
      g.add(lg); legs.push(lg);
    }
    g.userData.legs = legs;
    return g;
  }

  function addNpc(ti) {
    var t = torchObjs[ti] || torchObjs[0]; if (!t) return null;
    var g = person(NPC_COLORS[npcObjs.length % NPC_COLORS.length]);
    g.position.set(t.x + (R() - .5) * 2, H(t.x, t.z), t.z + (R() - .5) * 2); sc.add(g);
    /* دِكّة خشب يقعد عليها عشان القعود يبان */
    var stump = new T.Mesh(new T.CylinderGeometry(.34, .4, .38, 10), M(0x6b4a2f, { roughness: .9 }));
    stump.position.set(g.position.x, H(g.position.x, g.position.z) + .19, g.position.z);
    sc.add(stump);
    var o = { g: g, t: t, ti: ti, ph: 0, stump: stump, wx: g.position.x, wz: g.position.z, t_: 1 + R() * 4 };
    npcObjs.push(o); return o;
  }
  function npcStep(dt) {
    for (var k = 0; k < npcObjs.length; k++) {
      var o = npcObjs[k], q = o.g.position;
      try { o.g.visible = !away && !stage; } catch (e) { }
      /* القعدة: مكان ثابت على دايرة 2.5–3.5 متر حوالين المشعل */
      if (o.bx === undefined) {
        var a = (k * 2.399963) % 6.283185, r = 2.5 + (k % 3) * 0.45;
        o.bx = o.t.x + Math.cos(a) * r; o.bz = o.t.z + Math.sin(a) * r;
      }
      /* لو اللاعب واقف جنب القعدة، القعدة تتزحزح بعيد عنه (مش هو اللى يتحرك ناحيته) */
      var tx = o.bx, tz = o.bz;
      var px = tx - cam.position.x, pz = tz - cam.position.z, pd = Math.hypot(px, pz);
      if (pd < 3 && pd > 0.01) { tx = cam.position.x + px / pd * 3; tz = cam.position.z + pz / pd * 3; }
      /* ودايماً جوه دايرة 5 متر من المشعل */
      var ox = tx - o.t.x, oz = tz - o.t.z, od = Math.hypot(ox, oz);
      if (od > 5) { tx = o.t.x + ox / od * 5; tz = o.t.z + oz / od * 5; }
      o.sx = tx; o.sz = tz;
      var dxs = tx - q.x, dzs = tz - q.z, ds = Math.hypot(dxs, dzs);
      if (ds > .05) { var st = Math.min(ds, 2.2 * dt); q.x += dxs / ds * st; q.z += dzs / ds * st; }
      q.y = H(q.x, q.z) - .44 + Math.sin(now() / 720 + k * 1.7) * .012;
      if (o.stump) o.stump.position.set(q.x, H(q.x, q.z) + .19, q.z);
      var fx = o.t.x - q.x, fz = o.t.z - q.z;
      if (Math.hypot(fx, fz) > .01) o.g.rotation.y += wrapA(Math.atan2(-fx, -fz) - o.g.rotation.y) * Math.min(1, dt * 5);
      var legs = o.g.userData.legs || [];
      for (var j = 0; j < legs.length; j++) {
        var want = -1.38 + (j ? .2 : -.2);
        legs[j].rotation.x += (want - legs[j].rotation.x) * Math.min(1, dt * 6);
      }
    }
  }

  /* ---------- وضع المشعل بالمؤشر ---------- */
  function centerGround() {
    var o = cam.position.clone(), dir = new T.Vector3(); cam.getWorldDirection(dir);
    if (dir.y > -.06) return null;
    var t = (H(o.x + dir.x * 10, o.z + dir.z * 10) - o.y) / dir.y;
    t = Math.max(1.5, Math.min(90, t));
    for (var i = 0; i < 3; i++) { var x = o.x + dir.x * t, z = o.z + dir.z * t; t = (H(x, z) - o.y) / dir.y; }
    return { x: o.x + dir.x * t, z: o.z + dir.z * t };
  }
  function badSpot(x, z) { return Math.hypot(x - 30, z + 30) < 21 || Math.abs(x) > 104 || Math.abs(z) > 104; }
  function mkBtn(id, txt, label, css, fn) {
    var b = document.createElement('button');
    b.id = id; b.textContent = txt; b.setAttribute('aria-label', label);
    b.style.cssText = 'position:fixed;z-index:60;border:2px solid #ffd08a99;background:#1d281fdd;color:#fff3e0;border-radius:14px;padding:10px 16px;font-size:15px;font-family:system-ui;' + css;
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); fn(); }, true);
    b.style.display = 'none'; document.body.appendChild(b); return b;
  }
  var okBtn = mkBtn('torchOk', 'ثبّت المشعل هنا', 'تثبيت المشعل في المكان المحدد', 'bottom:120px;left:50%;transform:translateX(-50%)', function () { finishPlacing(); });
  var noBtn = mkBtn('torchNo', 'إلغاء', 'إلغاء وضع المشعل', 'bottom:186px;left:50%;transform:translateX(-50%)', function () { cancelPlacing(); });
  function startPlacing() {
    if (placing) return;
    if (sv.money < sv.torchCost) { say('الفلوس مش كفاية — المشعل بـ ' + sv.torchCost); return; }
    var sh = $('shop'); if (sh) sh.style.display = 'none';
    ghost = torchMesh();
    ghost.traverse(function (o) { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; } });
    sc.add(ghost); placing = { x: 0, z: 0 };
    okBtn.style.display = 'block'; noBtn.style.display = 'block'; okBtn.disabled = false;
    say('حرّك الكاميرا لحد ما المشعل يبقى في المكان اللي عايزه وبعدين دوس «ثبّت المشعل هنا»');
  }
  function stopPlacing() { placing = null; if (ghost) { sc.remove(ghost); ghost = null; } okBtn.style.display = 'none'; noBtn.style.display = 'none'; }
  function cancelPlacing() { stopPlacing(); say('لغيت وضع المشعل'); }
  function finishPlacing() {
    if (!placing || !ghost) return;
    var x = placing.x, z = placing.z;
    if (badSpot(x, z)) { say('مينفعش تحط المشعل هنا'); return; }
    if (sv.money < sv.torchCost) { say('الفلوس مش كفاية'); return; }
    sv.money -= sv.torchCost; score = sv.money; sv.torches.push({ x: x, z: z }); save();
    addTorch(x, z); stopPlacing();
  }
  function torchStep() {
    if (!placing || !ghost) return;
    var g = centerGround(); if (!g) return;
    var bad = badSpot(g.x, g.z);
    placing.x = g.x; placing.z = g.z;
    ghost.position.set(g.x, H(g.x, g.z), g.z);
    ghost.userData.flame.scale.set(bad ? .5 : 1.5, bad ? .5 : 2, 1);
    okBtn.textContent = bad ? 'مينفعش هنا' : 'ثبّت المشعل هنا';
    okBtn.disabled = bad;
  }
  window.addEventListener('keydown', function (e) { if (e.code === 'Escape' && placing) { e.preventDefault(); cancelPlacing(); } });

  /* ---------- كروت المتجر ---------- */
  function buildCards(box) {
    var t = document.createElement('div'); t.className = 'card';
    t.innerHTML = '<i style="background:#c9761f">🔥</i><h4>مشعل</h4><p>مشعل تحطه في المكان اللي تختاره. الناس بتعتبره ملجأ وبتجري عليه لو في مفترس قريب.</p><button>اشتري مشعل بـ ' + sv.torchCost + '</button>';
    t.querySelector('button').onclick = function () { if (sv.money < sv.torchCost) { say('الفلوس مش كفاية'); return; } startPlacing(); };
    box.appendChild(t);
    var n = document.createElement('div'); n.className = 'card';
    n.innerHTML = '<i style="background:#3a6a8a">🧍</i><h4>شخص</h4><p>شخص بيتربط بأقرب مشعل، وحركته بتبدأ من عند المشعل ده.</p><button ' + (torchObjs.length ? '' : 'disabled') + '>' + (torchObjs.length ? 'اشتري شخص بـ ' + sv.npcCost : 'حط مشعل الأول') + '</button>';
    n.querySelector('button').onclick = function () {
      if (!torchObjs.length) { say('حط مشعل الأول عشان الشخص يتربط بيه'); return; }
      if (sv.money < sv.npcCost) { say('الفلوس مش كفاية'); return; }
      var near = nearestTorch(cam.position.x, cam.position.z), ti = Math.max(0, torchObjs.indexOf(near));
      sv.money -= sv.npcCost; score = sv.money; sv.npcs.push({ ti: ti }); save(); addNpc(ti); shop();
    };
    box.appendChild(n);
  }
  function hookShop() {
    try {
      var orig = shop;
      shop = function () {
        var r = orig.apply(this, arguments);
        try { var box = document.querySelector('#shop .cards'); if (box) buildCards(box); } catch (e) { window.__p6e2 = e.message; }
        return r;
      };
    } catch (e) { window.__p6e3 = e.message; }
  }
  function hookRadar() {
    try {
      var orig = radarExtra;
      radarExtra = function (rc, p) {
        var r = orig.apply(this, arguments);
        try {
          for (var i = 0; i < torchObjs.length; i++) {
            var o = torchObjs[i], dx = o.x - p.x, dz = o.z - p.z;
            var a = dx * Math.cos(yaw) - dz * Math.sin(yaw), b = dx * Math.sin(yaw) + dz * Math.cos(yaw);
            var l = Math.hypot(a, b) || 1, k = has('scout') ? .4 : .8;
            if (l * k > 46) { a *= 46 / (l * k); b *= 46 / (l * k); }
            rc.fillStyle = '#ffb040'; rc.fillRect(50 + a * k - 3, 50 + b * k - 3, 6, 6);
          }
        } catch (e) { }
        return r;
      };
    } catch (e) { window.__p6e4 = e.message; }
  }

  /* ================= 3) أسماء قارئ الشاشة ================= */
  function labels() {
    var L = { joy: 'عصا الحركة', radar: 'الرادار', aims: 'حساسية التصويب', bri: 'السطوع', sen: 'حساسية الحركة', mute: 'كتم الصوت', map: 'الخريطة', hud: 'شريط المعلومات', fishB: 'ارمي الصنارة', eat: 'كُل' };
    for (var k in L) { var e = document.getElementById(k); if (e && !e.getAttribute('aria-label')) e.setAttribute('aria-label', L[k]); }
    var c = document.getElementById('cross'); if (c) c.setAttribute('aria-hidden', 'true');
    var kn = document.getElementById('knob'); if (kn) kn.setAttribute('aria-hidden', 'true');
    var j = document.getElementById('joy'); if (j && !j.getAttribute('role')) j.setAttribute('role', 'button');
    ['act', 'act2'].forEach(function (id) {
      var b = document.getElementById(id); if (!b) return;
      var t = (b.textContent || '').trim();
      if (t) b.setAttribute('aria-label', t); else b.removeAttribute('aria-label');
    });
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      var b2 = bs[i];
      if (!b2.getAttribute('aria-label') && !(b2.textContent || '').trim()) b2.setAttribute('aria-label', 'زر');
    }
  }

  /* ================= تشغيل ================= */
  function boot() {
    try {
      sv.torches = sv.torches || []; sv.npcs = sv.npcs || [];
      if (!sv.torchCost) sv.torchCost = 600;
      if (!sv.npcCost) sv.npcCost = 900;
      for (var i = 0; i < sv.torches.length; i++) addTorch(sv.torches[i].x, sv.torches[i].z, true);
      for (var j = 0; j < sv.npcs.length; j++) addNpc(sv.npcs[j].ti);
    } catch (e) { window.__p6e5 = e.message; }
    hookShop(); hookRadar();
    labels(); setInterval(labels, 1500);
    var last = now(), lastTick = now();
    function tick() {
      var t = now(), dt = Math.min(.1, (t - last) / 1000); last = t; lastTick = t;
      try { fixHeading(); torchStep(); npcStep(dt); } catch (e) { window.__p6L = e.message; }
      window.__p6f = (window.__p6f || 0) + 1;
    }
    function loop() { tick(); raf(loop); }
    raf(loop);
    /* لو الـrAF واقف (المتصفح بيهدّى الإطارات) بنكمّل بالإنترفال */
    setInterval(function () { if (now() - lastTick > 350) tick(); }, 200);
  }
  try { boot(); } catch (e) { window.__p6e6 = e.message; }
})();
