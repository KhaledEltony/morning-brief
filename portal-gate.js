/* خالد بورتال — بوابة كلمة المرور على زرار «خالد بورتال» في أي صفحة تطبيق.
   الباسورد مش مخزّن كنص: SHA-256 + salt، والمقارنة بالهاش بس.
   لو الباسورد صح → البورتال. لو غلط أو إلغاء → الصفحة اللي هو فيها، مفيش تنقّل. */
(function () {
  if (window.__kPortalGate) return;
  window.__kPortalGate = 1;

  var SALT = 'kp-gate-2026';
  var HASH = '4bb875a85ff819328fdc341999a471e6b0fef39b43db3a3aa27a79123cb482e9';
  var PORTAL = 'https://khaledeltony.github.io/morning-brief/';
  var BASE = '/morning-brief';

  var here = location.pathname.replace(/\/+$/, '');
  if (here === BASE || here === BASE + '/index.html') return;

  var CSS =
    '#kpgate{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;' +
    'padding:18px;background:rgba(0,0,0,.45);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);' +
    'font-family:'Tajawal',-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI","Noto Sans Arabic",Tahoma,Arial,sans-serif}' +
    '#kpgate[hidden]{display:none}' +
    '#kpgate .kpg-card{width:100%;max-width:330px;background:#fff;color:#1d1d1f;border-radius:18px;' +
    'padding:22px 20px 18px;box-shadow:0 24px 70px rgba(0,0,0,.32);text-align:center;direction:rtl}' +
    '#kpgate .kpg-ico{font-size:26px;line-height:1;margin-bottom:10px}' +
    '#kpgate h2{margin:0 0 6px;font-size:19px;font-weight:800;letter-spacing:-.2px}' +
    '#kpgate p{margin:0 0 14px;font-size:13.5px;color:#6e6e73;font-weight:600}' +
    '#kpgate input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #d2d2d7;border-radius:12px;' +
    'background:#f5f5f7;font:inherit;font-size:17px;text-align:center;letter-spacing:3px;color:#1d1d1f;outline:none}' +
    '#kpgate input:focus{border-color:#0071e3;background:#fff;box-shadow:0 0 0 3px rgba(0,113,227,.16)}' +
    '#kpgate .kpg-err{min-height:17px;margin:8px 0 2px;font-size:12.5px;font-weight:700;color:#d70015}' +
    '#kpgate button{width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:12px;font:inherit;' +
    'font-size:16px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#kpgate .kpg-go{background:#0071e3;color:#fff;margin-bottom:8px}' +
    '#kpgate .kpg-go:active{transform:scale(.985)}' +
    '#kpgate .kpg-cancel{background:#f5f5f7;color:#1d1d1f}' +
    '@media (prefers-color-scheme:dark){' +
    '#kpgate .kpg-card{background:#1c1c1e;color:#f5f5f7}' +
    '#kpgate p{color:#98989d}' +
    '#kpgate input{background:#2c2c2e;border-color:#3a3a3c;color:#f5f5f7}' +
    '#kpgate input:focus{background:#2c2c2e;border-color:#0a84ff}' +
    '#kpgate .kpg-cancel{background:#2c2c2e;color:#f5f5f7}}';

  function sha256(txt) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ('00' + b.toString(16)).slice(-2);
        }).join('');
      });
    }
    return Promise.reject(new Error('no-subtle'));
  }

  var el, input, err, lastFocus, target;

  function build() {
    if (el) return;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    el = document.createElement('div');
    el.id = 'kpgate';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'kpgate-title');
    el.innerHTML =
      '<div class="kpg-card">' +
      '<div class="kpg-ico" aria-hidden="true">🔒</div>' +
      '<h2 id="kpgate-title">خالد بورتال</h2>' +
      '<p>اكتب كلمة المرور للدخول</p>' +
      '<input id="kpgate-pw" type="password" inputmode="numeric" autocomplete="off" ' +
      'aria-label="كلمة المرور">' +
      '<div class="kpg-err" id="kpgate-err" role="alert"></div>' +
      '<button type="button" class="kpg-go">دخول</button>' +
      '<button type="button" class="kpg-cancel">إلغاء</button>' +
      '</div>';
    document.body.appendChild(el);

    input = el.querySelector('#kpgate-pw');
    err = el.querySelector('#kpgate-err');

    el.querySelector('.kpg-go').addEventListener('click', submit);
    el.querySelector('.kpg-cancel').addEventListener('click', close);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
    el.addEventListener('mousedown', function (e) {
      if (e.target === el) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !el.hidden) close();
    });
  }

  function open(href) {
    build();
    target = href;
    lastFocus = document.activeElement;
    err.textContent = '';
    input.value = '';
    el.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (_) {} }, 30);
  }

  function close() {
    if (!el || el.hidden) return;
    el.hidden = true;
    input.value = '';
    err.textContent = '';
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (_) {} }
  }

  function submit() {
    var v = (input.value || '').replace(/\s+/g, '');
    if (!v) { err.textContent = 'اكتب كلمة المرور'; input.focus(); return; }
    sha256(SALT + v).then(function (h) {
      if (h === HASH) {
        try { localStorage.setItem('kp-unlocked', '1'); } catch (_) {}
        location.href = target || PORTAL;
      } else {
        err.textContent = 'كلمة المرور غلط';
        input.value = '';
        try { input.focus({ preventScroll: true }); } catch (_) {}
      }
    }).catch(function () {
      err.textContent = 'المتصفح مش داعم التحقق — افتح الصفحة على https';
    });
  }

  function isPortalLink(a) {
    if (!a || !a.getAttribute) return null;
    if (a.id === 'kportal-home') return a.href || PORTAL;
    var href = a.getAttribute('href');
    if (!href) return null;
    if (href.charAt(0) === '#' || href.indexOf('javascript:') === 0) return null;
    var u;
    try { u = new URL(a.href, location.href); } catch (_) { return null; }
    var p = u.pathname.replace(/\/+$/, '');
    // البورتال الحقيقي على جيت هاب
    if (u.hostname === 'khaledeltony.github.io') {
      return (p === BASE || p === BASE + '/index.html') ? u.href : null;
    }
    if (u.origin !== location.origin) return null;
    var dir = location.pathname.replace(/[^\/]*$/, '').replace(/\/+$/, '');
    if (p === BASE || p === BASE + '/index.html' || p === dir || p === dir + '/index.html') return u.href;
    return null;
  }

  var lastOpen = 0;
  function handle(e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    var href = isPortalLink(a);
    if (!href) return false;
    e.preventDefault();
    e.stopPropagation();
    if (Date.now() - lastOpen < 700) return true;
    lastOpen = Date.now();
    open(href);
    return true;
  }

  // اللمس: بعض المتصفحات/الأجهزة مش بتولّد click بعد touchend على <a>، فنتعامل مع الاتنين
  document.addEventListener('click', handle, true);
  document.addEventListener('touchend', handle, true);

  window.kPortalGateOpen = function () { open(PORTAL); };
})();
