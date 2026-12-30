/* p8 — تظبيط تاني للرؤية: الأجواء الغمقة (ليل، عاصفة، مطر) تفتح أكتر
   وبيقرا vis.json لو موجود عشان أي تظبيط بعد كده يبقى ملف صغير من غير كود جديد. */
(function () {
  'use strict';
  if (window.__p8) return; window.__p8 = 1;

  var EXTRA = {
    1: { ex: 1.15, hi: 1.12, si: 1.1 },   // مستنقع ممطر
    3: { ex: 1.4, hi: 1.18, si: 1.18 },   // ليل قمر
    6: { ex: 1.55, hi: 1.22, si: 1.4 }    // عاصفة رعد
  };

  function boost() {
    try {
      for (var i in EXTRA) {
        var E = ENV[i], x = EXTRA[i];
        if (!E || E.__p8) continue;
        E.__p8 = 1;
        E.ex = (E.ex || 1) * x.ex;
        E.hi = (E.hi || 1.55) * x.hi;
        E.si = (E.si || 2) * x.si;
        if (E.night) E.fc = 0x4a5d84;
        if (E.storm) E.fc = 0x6b7883;
      }
    } catch (e) { window.__p8e1 = e.message; }
  }

  function applyOverrides(o) {
    if (!o) return;
    try {
      for (var i = 0; i < ENV.length; i++) {
        var E = ENV[i];
        if (o.fd && o.fd[i]) E.fd = o.fd[i];
        if (o.hi && o.hi[i]) E.hi = o.hi[i];
        if (o.ex && o.ex[i]) E.ex = o.ex[i];
        if (o.si && o.si[i]) E.si = o.si[i];
      }
    } catch (e) { window.__p8e2 = e.message; }
  }

  function refresh() { try { theme(curMap); } catch (e) { window.__p8e3 = e.message; } }

  boost(); refresh();
  try {
    fetch('vis.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) { applyOverrides(j); refresh(); } })
      .catch(function () { });
  } catch (e) { window.__p8e4 = e.message; }
})();
