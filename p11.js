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
