/* p9 — تظبيط اللوبى والرسايل على الشاشات الصغيرة (320px)
   ١) منيو QR/غرفة/كود + سويتش الموديلات: صف واحد تحت الشريط العلوى بدل ما يتداخل مع العنوان
   ٢) صندوق اختيار الجو كان أبيض بنص فاتح — بقى غامق زى باقى الزراير
   ٣) رسالة اليوم كانت بتدخل فى لوحة المعلومات فوق يمين
   ٤) أيقونة الموقع: رابط .ico + .json عشان مفيش 404 */
(function () {
  'use strict';
  if (window.__p9) return; window.__p9 = 1;
  try {
    var st = document.createElement('style');
    st.id = 'p9css';
    st.textContent = [
      /* ٢) صندوق اختيار الجو */
      '#start select{background:#1d281fdd!important;color:#fff3e0!important;border:2px solid #ffd08a99!important;',
      'border-radius:14px!important;padding:9px 12px!important;font-size:15px!important;font-family:system-ui!important;',
      'max-width:88vw!important;text-align:center!important;appearance:none;-webkit-appearance:none}',
      '#start select option{background:#1d281f;color:#fff3e0}',
      /* ٣) رسالة اليوم تحت لوحة المعلومات */
      '#msg{top:24%!important;font-size:19px!important;line-height:1.35!important;padding:0 12px!important;',
      'text-shadow:0 2px 8px #000,0 0 14px #000!important}',
      '@media (max-width:560px){',
      '#msg{top:30%!important;font-size:15px!important;max-width:94vw!important;margin:0 auto!important}',
      /* ١) الدوك صف واحد تحت الشريط العلوى */
      '#netDock{position:fixed!important;top:36px!important;left:6px!important;right:6px!important;bottom:auto!important;',
      'flex-direction:row!important;flex-wrap:nowrap!important;gap:4px!important;align-items:stretch!important;width:auto!important}',
      '#netDock>*,#netDock button{flex:1 1 0!important;min-width:0!important;width:auto!important;height:auto!important;',
      'padding:5px 2px!important;font-size:9.5px!important;line-height:1.15!important;border-radius:9px!important;',
      'white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;position:relative!important;',
      'left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;margin:0!important;',
      'gap:2px!important;justify-content:center!important;box-shadow:none!important;border-width:1px!important}',
      '}'
    ].join('');
    (document.head || document.documentElement).appendChild(st);
  } catch (e) { window.__p9e1 = e.message; }

  /* ١ب) اختصار نص سويتش الموديلات عشان يمشى فى الصف */
  function shortToggle() {
    try {
      var b = document.getElementById('scultaToggle');
      if (!b) return;
      var t = b.textContent || '';
      var on = t.indexOf('ON') >= 0;
      var want = 'موديلات 3D: ' + (on ? 'ON' : 'OFF');
      if (t !== want) b.textContent = want;
      if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', 'موديلات 3D جديدة');
    } catch (e) { }
  }
  shortToggle(); setInterval(shortToggle, 1000);

  /* ٤) أيقونة الموقع */
  try {
    if (!document.querySelector('link[rel="shortcut icon"]')) {
      var l = document.createElement('link');
      l.rel = 'shortcut icon'; l.href = 'favicon.ico';
      (document.head || document.documentElement).appendChild(l);
    }
  } catch (e) { window.__p9e2 = e.message; }
})();
