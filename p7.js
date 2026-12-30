/* p7 — وضوح الرؤية في كل الأجواء + سلطنة السنايبر بتنوّر
   بيعدّل بيانات ENV نفسها (ضباب/إضاءة/تعريض) من غير ما يلمس ملفات اللعبة. */
(function () {
  'use strict';
  if (window.__p7) return; window.__p7 = 1;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };

  var FOG_K = 0.42;      // الضباب يبقى أخف بكتير
  var FOG_MAX = 0.013;   // وسقف أعلى كثافة
  var HI_K = 1.5;        // إضاءة الجو المحيطة
  var EX_K = 1.2;        // التعريض
  var SUN_K = 1.22;      // ضوء الشمس
  var SCOPE_BRI = 1.75;  // تنوير السنايبر
  var SCOPE_FOG = 0.45;  // السنايبر بيشوف أبعد

  function blend(a, b, k) {
    var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    var br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    var r = Math.round(ar + (br - ar) * k), g = Math.round(ag + (bg - ag) * k), c = Math.round(ab + (bb - ab) * k);
    return (r << 16) | (g << 8) | c;
  }

  function patchEnv() {
    try {
      for (var i = 0; i < ENV.length; i++) {
        var E = ENV[i];
        if (E.__vis) continue;
        E.__vis = 1;
        E.fd = Math.min((E.fd || .012) * FOG_K, FOG_MAX);
        E.hi = (E.hi || 1.55) * HI_K;
        E.ex = (E.ex || 1) * EX_K;
        E.si = (E.si || 2) * SUN_K;
        /* الليل: لون الضباب يبقى أفتح شوية عشان المسافات متبقاش سودة */
        if (E.night) E.fc = blend(E.fc, 0x46597f, 0.4);
        /* العاصفة والمطر: نفس الحكاية بس أقل */
        if (E.storm) E.fc = blend(E.fc, 0x5d6a75, 0.35);
        if (E.base === 'rain' && !E.storm) E.fc = blend(E.fc, 0x9aa6a0, 0.3);
      }
    } catch (e) { window.__p7e1 = e.message; }
  }

  /* الحيوانات تبان أفتح من الخلفية شوية (تباين بسيط من غير ما تبقى مولّعة) */
  function boostAnimals() {
    try {
      for (var i = 0; i < herd.length; i++) {
        var g = herd[i] && herd[i].g; if (!g) continue;
        g.traverse(function (o) {
          if (!o.isMesh || !o.material || o.userData.m) return;
          var m = o.material;
          if (!m.color || !m.emissive) return;
          try { if (m === eyeM || m === woundMat) return; } catch (e) { }
          if (!m.userData.__base) m.userData.__base = m.color.clone();
          m.emissive.copy(m.userData.__base).multiplyScalar(0.22);
        });
      }
    } catch (e) { window.__p7e2 = e.message; }
  }

  function zoomed() {
    try { return !!(zoom || (typeof lvl !== 'undefined' && lvl > 0)); } catch (e) { return false; }
  }

  var baseFog = null, lastMap = -1, tick = 0;
  function frame() {
    try {
      if (lastMap !== curMap || baseFog === null) { lastMap = curMap; baseFog = ENV[curMap].fd; }
      var want = baseFog * (zoomed() ? SCOPE_FOG : 1);
      if (Math.abs(sc.fog.density - want) > 1e-5) sc.fog.density = want;
    } catch (e) { window.__p7e3 = e.message; }
    try {
      var sl = document.getElementById('bri');
      var b = sl ? (+sl.value || 1.12) : 1.12;
      var w = b * (zoomed() ? SCOPE_BRI : 1);
      if (Math.abs(brightness - w) > 0.01) brightness = w;
    } catch (e) { window.__p7e4 = e.message; }
    if ((tick++ % 120) === 0) boostAnimals();
    raf(frame);
  }

  function apply() {
    patchEnv();
    try { theme(curMap); } catch (e) { window.__p7e5 = e.message; }
    boostAnimals();
    baseFog = null;
  }
  apply();
  /* لو الأجواء بتتغير لوحدها، أعِد التطبيق بعد أي تغيير */
  try {
    var orig = theme;
    theme = function () { var r = orig.apply(this, arguments); try { baseFog = null; } catch (e) { } return r; };
  } catch (e) { window.__p7e6 = e.message; }
  raf(frame);
})();
