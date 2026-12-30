/* p11 — صف الدوك فوق عنوان اللوبى (بأولوية أعلى من ستايل الدوك نفسه) */
(function () {
  'use strict';
  if (window.__p11) return; window.__p11 = 1;
  var st = document.createElement('style');
  st.id = 'p11css';
  st.textContent = [
    'body #netDock{top:28px!important;left:6px!important;right:6px!important;gap:4px!important}',
    'body #netDock>*{padding:4px 2px!important;font-size:9.5px!important;line-height:1.1!important}',
    'body #netDock button{padding:4px 2px!important;font-size:9.5px!important;line-height:1.1!important;height:auto!important}',
    'body #start h1{font-size:44px!important;margin-top:34px!important}',
    '@media (max-width:560px){body #start h1{font-size:38px!important;margin-top:26px!important}body #msg{top:34%!important}}'
  ].join('');
  document.body.appendChild(st);
})();

/* p13 — دخول مجهول عبر REST + حقل t عشان /players و /friends (القواعد بتشترط auth != null) */
(function () {
  'use strict';
  if (window.__p13) return; window.__p13 = 1;
  var KEY = 'AIzaSyD-dS2BbMh0cTr6L0D2uhFJoozCzA5LSKY';
  var DB = 'https://alaa-apps-c2aed-default-rtdb.europe-west1.firebasedatabase.app';
  var tok = null, exp = 0, ready = null;
  function signIn() {
    ready = fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}'
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.idToken) {
        tok = j.idToken;
        exp = Date.now() + (parseInt(j.expiresIn || '3600', 10) - 300) * 1000;
        window.__authOK = true;
      }
      return tok;
    }).catch(function () { window.__authErr = 'signin'; return null; });
    return ready;
  }
  signIn();
  setInterval(function () { if (!tok || Date.now() > exp) signIn(); }, 60000);
  function needsAuth(p) { return /^\/(players|friends)(\/|$)/.test(p); }
  function buildUrl(p) {
    var u = DB + p + '.json';
    if (needsAuth(p) && tok) u += '?auth=' + encodeURIComponent(tok);
    return u;
  }
  function withToken(p, run) {
    if (!needsAuth(p)) return run();
    if (tok) return run();
    return (ready || signIn()).then(function () { return run(); });
  }
  try {
    var _set = rtSet, _get = rtGet, _del = rtDel;
    rtSet = function (p, v) {
      if (needsAuth(p) && v && typeof v === 'object') { try { v = Object.assign({}, v, { t: Date.now() }); } catch (e) { } }
      return withToken(p, function () {
        return fetch(buildUrl(p), { method: 'PUT', body: JSON.stringify(v) }).then(function (r) { return r.ok; }).catch(function () { return false; });
      });
    };
    rtGet = function (p) {
      return withToken(p, function () {
        return fetch(buildUrl(p)).then(function (r) { return r.json(); }).catch(function () { return null; });
      });
    };
    rtDel = function (p) {
      return withToken(p, function () {
        return fetch(buildUrl(p), { method: 'DELETE' }).catch(function () { });
      });
    };
  } catch (e) { window.__p13e = e.message; }
})();

/* p14 — الناس اللى عند المشاعل: قاعدين عند المشعل، مابيقربوش من اللاعب ومابيتبعوهوش */
(function () {
  'use strict';
  if (window.__p14) return; window.__p14 = 1;
  var npcs = [], scanned = 0;
  function torches() {
    var out = [];
    try {
      for (var i = 0; i < sc.children.length; i++) {
        var o = sc.children[i];
        if (o && o.userData && o.userData.flame) out.push(o);
      }
    } catch (e) { }
    return out;
  }
  function classify(allowFar) {
    var ts = torches(); if (!ts.length) return;
    var camx = cam.position.x, camz = cam.position.z;
    for (var i = 0; i < sc.children.length; i++) {
      var g = sc.children[i];
      if (!g || !g.userData || !g.userData.legs || g.userData.__npc) continue;
      var best = 1e9, bt = null;
      for (var j = 0; j < ts.length; j++) {
        var d = Math.hypot(g.position.x - ts[j].position.x, g.position.z - ts[j].position.z);
        if (d < best) { best = d; bt = ts[j]; }
      }
      var toCam = Math.hypot(g.position.x - camx, g.position.z - camz);
      var near = best < (allowFar ? 2.8 : 4.5);
      if (near && toCam > (allowFar ? 5 : 0)) {
        g.userData.__npc = 1;
        g.userData.__home = { x: g.position.x, z: g.position.z };
        g.userData.__ph = Math.random() * 6.28;
        npcs.push(g);
      }
    }
  }
  function step(dt, t) {
    for (var i = 0; i < npcs.length; i++) {
      var g = npcs[i], h = g.userData.__home;
      if (!g.parent) continue;
      /* قاعد فى مكانه: مفيش مشي ناحية اللاعب ولا لف حواليه */
      g.position.x = h.x;
      g.position.z = h.z;
      var gy = 0;
      try { gy = H(h.x, h.z); } catch (e) { }
      g.position.y = gy - 0.34;
      /* قعود: الرجلين متنية لقدام والجسم مايل شوية */
      var legs = g.userData.legs || [];
      for (var k = 0; k < legs.length; k++) {
        var want = -1.32 + (k ? .12 : -.12);
        legs[k].rotation.x += (want - legs[k].rotation.x) * Math.min(1, dt * 6);
      }
      /* تنفّس خفيف */
      var br = Math.sin(t * 1.4 + g.userData.__ph) * 0.02;
      g.position.y += br;
      /* لو اللاعب لزق فيه جدًا، يتزحزح خطوة ناحية المشعل (مش ناحيته) */
      var dx = g.position.x - cam.position.x, dz = g.position.z - cam.position.z;
      var pd = Math.hypot(dx, dz);
      if (pd < 2.2 && pd > 0.01) {
        var push = Math.min(0.9, (2.2 - pd) * 0.6) * Math.min(1, dt * 3);
        h.x += (dx / pd) * push;
        h.z += (dz / pd) * push;
      }
      /* خليه دايماً جوه دايرة صغيرة حوالين المشعل */
      var tx = g.userData.__torchX, tz = g.userData.__torchZ;
      if (tx !== undefined) {
        var ox = h.x - tx, oz = h.z - tz, od = Math.hypot(ox, oz);
        if (od > 2.4) { h.x = tx + ox / od * 2.4; h.z = tz + oz / od * 2.4; }
      }
    }
  }
  function bindTorch() {
    for (var i = 0; i < npcs.length; i++) {
      var g = npcs[i]; if (g.userData.__torchX !== undefined) continue;
      var ts = torches(), best = 1e9, bt = null;
      for (var j = 0; j < ts.length; j++) {
        var d = Math.hypot(g.position.x - ts[j].position.x, g.position.z - ts[j].position.z);
        if (d < best) { best = d; bt = ts[j]; }
      }
      if (bt) { g.userData.__torchX = bt.position.x; g.userData.__torchZ = bt.position.z; }
    }
  }
  var last = 0, frame = 0;
  function loop(ts) {
    var t = (ts || 0) / 1000;
    var dt = last ? Math.min(.1, t - last) : 0.016; last = t;
    frame++;
    try {
      if (frame === 10 || frame === 60 || (frame % 180) === 0) { classify(frame > 20); bindTorch(); }
      step(dt, t);
    } catch (e) { window.__p14err = e.message; }
    window.__p14n = npcs.length; window.__p14f = frame;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
