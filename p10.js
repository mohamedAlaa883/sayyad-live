/* p10 — تظبيط 320px: صف الدوك فوق عنوان اللوبى، رسالة اليوم تحت لوحة المعلومات،
   نص سويتش الموديلات «3D: ON/OFF»، وتفريق زراير تحت يمين (منظار / اضرب / اضرب٢) */
(function () {
  'use strict';
  if (window.__p10) return; window.__p10 = 1;
  var st = document.createElement('style');
  st.id = 'p10css';
  st.textContent = [
    '@media (max-width:560px){',
    '#netDock{top:30px!important;gap:4px!important;left:6px!important;right:6px!important}',
    '#netDock>*, #netDock button{padding:4px 2px!important;font-size:9.5px!important;line-height:1.1!important}',
    '#msg{top:34%!important;font-size:15px!important}',
    '}',
    '@media (min-width:561px){#msg{top:22%!important}}',
    'body #scultaToggle{font-size:0!important;letter-spacing:0!important}',
    'body #scultaToggle::before{content:"3D: " attr(data-s);font-size:9.5px;font-weight:700;letter-spacing:0}',
    '@media (max-width:380px){',
    'body #fire{right:14px!important;bottom:78px!important;width:74px!important;height:74px!important;font-size:13px!important}',
    'body #fire2{left:auto!important;right:96px!important;bottom:92px!important;width:56px!important;height:56px!important;font-size:11px!important}',
    'body #scope{right:96px!important;bottom:162px!important;width:52px!important;height:52px!important;font-size:11px!important;left:auto!important;top:auto!important}',
    '}'
  ].join('');
  function keepLast() {
    try {
      var b = document.body || document.documentElement;
      if (b.lastElementChild !== st) b.appendChild(st);
    } catch (e) { }
  }
  keepLast(); setInterval(keepLast, 800);
  function tag() {
    try {
      var t = document.getElementById('scultaToggle');
      if (!t) return;
      t.setAttribute('data-s', (t.textContent || '').indexOf('ON') >= 0 ? 'ON' : 'OFF');
    } catch (e) { }
  }
  tag(); setInterval(tag, 700);
})();
