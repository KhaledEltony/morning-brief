/* orders.js — كارت «تطبيق الطلبيات» في الرئيسية.
   إضافة بس: بيحقن كارت بعرض الصفحة أول شبكة كروت الرئيسية، بنفس ألوان ومسافات البورتال،
   وبيشتغل في الوضع الليلي، وبيفتح في تاب جديد. مش بيلمس أي كارت موجود. */
(function () {
  'use strict';

  var HREF = 'https://khaledeltony.github.io/orders-form-x7k2m9/';

  function style() {
    if (document.getElementById('ordcss')) return;
    var s = document.createElement('style');
    s.id = 'ordcss';
    s.textContent = [
      '.home1 > .ordcard{grid-column:span 2;min-width:0;display:block;text-decoration:none;color:inherit;margin:0 0 12px}',
      '.home1 > .ordcard .card{padding:14px 16px;transition:transform .15s ease, box-shadow .15s ease}',
      '.home1 > .ordcard:active .card{transform:scale(.995)}',
      '@media(hover:hover){.home1 > .ordcard:hover .card{box-shadow:0 6px 24px rgba(0,0,0,.08)}}',
      '.ordrow{display:flex;align-items:center;gap:12px;min-width:0}',
      '.ordico{flex:0 0 auto;width:44px;height:44px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:22px;background:linear-gradient(180deg,#0071e3,#0a58c9);color:#fff;box-shadow:0 2px 8px rgba(0,113,227,.28)}',
      'html[data-theme=dark] .ordico{background:linear-gradient(180deg,#0a84ff,#0060df);box-shadow:0 2px 10px rgba(10,132,255,.32)}',
      '.ordtxt{flex:1 1 auto;min-width:0}',
      '.ordt{font-size:15.5px;font-weight:800;letter-spacing:-.2px;line-height:1.4}',
      '.ords{font-size:12px;color:var(--grey,#6e6e73);margin-top:2px;line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ordgo{flex:0 0 auto;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;color:var(--blue,#0071e3);background:var(--bg,#f5f5f7);border:1px solid var(--line,#d8d8dd)}',
      'html[data-theme=dark] .ordgo{color:#0a84ff}',
      '@media(max-width:420px){.ordt{font-size:14.5px}.ords{font-size:11.5px}.ordico{width:40px;height:40px;font-size:20px}}'
    ].join('');
    document.head.appendChild(s);
  }

  function card() {
    var a = document.createElement('a');
    a.className = 'hcard ordcard';
    a.href = HREF;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'تطبيق الطلبيات — يفتح في تاب جديد');
    a.innerHTML = '<div class="card"><div class="ordrow">' +
      '<div class="ordico" aria-hidden="true">📦</div>' +
      '<div class="ordtxt"><div class="ordt">تطبيق الطلبيات</div>' +
      '<div class="ords">تسجيل وتأكيد وشحن وجرد — يفتح في تاب جديد</div></div>' +
      '<div class="ordgo" aria-hidden="true">↗</div>' +
      '</div></div>';
    return a;
  }

  function inject() {
    var home = document.querySelector('.home1');
    if (!home) {
      var old = document.querySelector('.ordcard');
      if (old) old.remove();
      return;
    }
    var existing = home.querySelector(':scope > .ordcard');
    if (existing) return;
    home.insertBefore(card(), home.firstChild);
  }

  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(inject, 120); }

  function boot() {
    style();
    inject();
    try { new MutationObserver(soon).observe(document.getElementById('view') || document.body, { childList: true, subtree: true }); } catch (e) {}
    window.addEventListener('hashchange', function () { setTimeout(inject, 200); });
    setInterval(inject, 5000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
