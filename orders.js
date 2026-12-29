/* orders.js — كارت «تطبيق الطلبيات» في الرئيسية.
   إضافة بس: بيحقن كارت بعرض الشبكة أول كروت الرئيسية، بنفس ستايل كروت البورتال (card/crow/ic/tt/sub/go)،
   بيشتغل في الوضع الفاتح والداكن، وبيفتح في تاب جديد. مش بيلمس ولا بيبدّل أي كارت موجود. */
(function () {
  'use strict';

  var HREF = 'https://khaledeltony.github.io/orders-form-x7k2m9/';

  function css() {
    if (document.getElementById('ordcss')) return;
    var s = document.createElement('style');
    s.id = 'ordcss';
    s.textContent = [
      '.ordcard .ic{background:linear-gradient(160deg,#0a84ff,#0057d9);color:#fff}',
      'html[data-theme="dark"] .ordcard .ic{background:linear-gradient(160deg,#0a84ff,#3f9bff);color:#fff}',
      '.ordcard .go .arr{color:var(--blue)}'
    ].join('');
    document.head.appendChild(s);
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 2.9 20.4 7v10L12 21.1 3.6 17V7z"></path>' +
    '<path d="M3.6 7 12 11.1 20.4 7"></path>' +
    '<path d="M12 11.1v10"></path>' +
    '<path d="M7.8 4.9 16.2 9"></path>' +
    '</svg>';

  function build() {
    var a = document.createElement('a');
    a.className = 'card ordcard';
    a.href = HREF;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'تطبيق الطلبيات — يفتح في تاب جديد');
    a.innerHTML =
      '<div class="crow">' +
        '<div class="ic" aria-hidden="true">' + ICON + '</div>' +
        '<div>' +
          '<p class="lastup" data-upd="2026-12-25" data-repo="KhaledEltony/orders-form-x7k2m9" data-path="index.html">آخر تحديث: 25/12/2026</p>' +
          '<p class="tt">تطبيق الطلبيات</p>' +
          '<p class="sub">تسجيل الطلبيات وتأكيدها والشحن والجرد</p>' +
        '</div>' +
      '</div>' +
      '<div class="go"><span>افتح التطبيق</span><span class="arr" aria-hidden="true">‹</span></div>';
    return a;
  }

  function grid() {
    var g = document.querySelector('main .grid') || document.querySelector('.grid');
    if (!g) return null;
    if (g.querySelector('.ordcard')) return null;
    return g;
  }

  function inject() {
    var g = grid();
    if (!g) return;
    var anchor = g.querySelector('.shipcard');
    if (anchor && anchor.parentNode === g) anchor.insertAdjacentElement('afterend', build());
    else g.insertBefore(build(), g.firstChild);
  }

  function boot() {
    css();
    inject();
    // لو الشبكة اتعملت بعدنا أو الصفحة أعادت الرسم
    var tries = [120, 400, 900, 1800];
    tries.forEach(function (d) { setTimeout(function () { css(); inject(); }, d); });
    try {
      var mo = new MutationObserver(function () {
        if (!document.querySelector('.ordcard')) inject();
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
