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

/* p14 متشال: القعود بقى جوه p6 نفسه (npcStep) */
/* p15 — الانضمام: الكود اللى فى /players/<id> لازم نتأكد إن الغرفة بتاعته لسه موجودة قبل ما ننضم */
(function () {
  'use strict';
  if (window.__p15) return; window.__p15 = 1;
  try {
    var _fr = friendRoom;
    friendRoom = async function (id) {
      var p = await _fr.apply(this, arguments);
      try {
        if (p && p.room) {
          var r = await rtGet('/rooms/' + p.room);
          var alive = r && (r.h || r.j || r.rel || r.st);
          if (!alive) { window.__p15stale = p.room; p.room = ''; }
          else { window.__p15ok = p.room; }
        }
      } catch (e) { window.__p15e1 = e.message; }
      return p;
    };
  } catch (e) { window.__p15e1 = e.message; }
  try {
    var _close = closeRoom;
    closeRoom = function () {
      var r = _close.apply(this, arguments);
      try { rtSet('/players/' + ME.id, { id: ME.id, name: ME.name, room: '', t: Date.now() }); } catch (e) { }
      return r;
    };
  } catch (e) { window.__p15e2 = e.message; }
  /* رسالة أوضح بدل «مفيش غرفة بالكود ده» وهى لسه بتدوّر */
  try {
    var _join = joinRoom;
    joinRoom = function (code) {
      var t0 = Date.now(), orig = npSt, wrapped = function (m) {
        var a = [].slice.call(arguments);
        if (typeof m === 'string' && m.indexOf('مفيش غرفة') === 0 && Date.now() - t0 < 9000) a[0] = 'بدور على الغرفة ' + code + '…';
        return orig.apply(this, a);
      };
      npSt = wrapped;
      setTimeout(function () { if (npSt === wrapped) npSt = orig; }, 9500);
      return _join.apply(this, arguments);
    };
  } catch (e) { window.__p15e3 = e.message; }
})();
