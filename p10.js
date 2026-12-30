/* p10 — تظبيط دقيق بعد الرن: صف الدوك فوق عنوان اللوبى، ورسالة اليوم تحت لوحة المعلومات */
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
    '@media (min-width:561px){#msg{top:22%!important}}'
  ].join('');
  /* لازم يفضل آخر ستايل في الصفحة عشان يتغلب على ستايل الدوك اللي بيتحط بعده */
  function keepLast() {
    try {
      var h = document.head || document.documentElement;
      if (h.lastElementChild !== st) h.appendChild(st);
    } catch (e) { }
  }
  keepLast();
  setInterval(keepLast, 800);
})();
