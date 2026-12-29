/* ============================================================
   draft-design.js — طبقة السلوك الموحّدة لصفحات المسودة
   وضع فاتح/غامق بزر ظاهر، تذييل، شارة المسودة، أرقام لاتينية،
   أكورديون واحد مفتوح في المرة.
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'kpd-theme';

  /* ---------- الوضع الفاتح/الغامق ---------- */
  function preferred() {
    try {
      var q = new URLSearchParams(location.search).get('theme');
      if (q === 'dark' || q === 'light') return q;
      var s = localStorage.getItem(KEY);
      if (s === 'dark' || s === 'light') return s;
    } catch (e) {}
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  function apply(t) {
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.style.colorScheme = t;
    var b = document.querySelectorAll('.kpd-toggle');
    for (var i = 0; i < b.length; i++) {
      b[i].innerHTML = t === 'dark' ? ICON.sun : ICON.moon;
      b[i].setAttribute('aria-label', t === 'dark' ? 'الوضع الفاتح' : 'الوضع الغامق');
      b[i].setAttribute('title', t === 'dark' ? 'الوضع الفاتح' : 'الوضع الغامق');
    }
  }
  function toggle() {
    var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, t); } catch (e) {}
    apply(t);
  }

  /* ---------- بناء عناصر الواجهة ---------- */
  var ICON = {
    moon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a7 7 0 0 0 10.8 10.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
  };
  function makeToggle(float) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'kpd-toggle' + (float ? ' float' : '');
    b.setAttribute('aria-label', 'تبديل الوضع');
    b.innerHTML = ICON.moon;
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(); });
    return b;
  }

  function mountToggle() {
    if (document.querySelector('.kpd-toggle')) return;
    if (document.querySelector('#themeBtn,#themeIco,#theme,#__theme,.theme-toggle')) return;
    var hosts = ['.top', '.ahead', '.phead', 'header', '.appbar', '.toolbar'];
    for (var i = 0; i < hosts.length; i++) {
      var el = document.querySelector(hosts[i]);
      if (!el || el.offsetParent === null) continue;
      if (el.getBoundingClientRect().top > 150) continue;
      var cs = getComputedStyle(el);
      if (cs.flexWrap === 'wrap' || cs.flexWrap === 'wrap-reverse') continue;
      el.appendChild(makeToggle(false));
      return;
    }
    document.body.appendChild(makeToggle(true));
  }

  function hasCredit() {
    var t = document.body.innerText || '';
    if (/Design by Khaled Eltony/i.test(t)) return true;
    if (/خالد التوني/.test(t)) return true;
    return false;
  }
  function mountFooter() {
    if (!hasCredit()) {
      var f = document.createElement('div');
      f.className = 'kpd-foot';
      f.textContent = 'Design by Khaled Eltony';
      document.body.appendChild(f);
    }
    dedupeCredit();
  }
  /* لا يظهر سطر التصميم مرتين */
  function dedupeCredit() {
    var re = /^(design by khaled eltony|تصميم خالد التوني|خالد التوني)$/i;
    var hits = [];
    var all = document.body.querySelectorAll('div,p,span,footer,small,section');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.children.length) continue;
      if (re.test((el.textContent || '').trim())) hits.push(el);
    }
    for (var j = 0; j < hits.length - 1; j++) {
      if (hits[j].parentNode) hits[j].parentNode.removeChild(hits[j]);
    }
  }

  function mountBadge() {
    /* الشارة اتشالت نهائيًا: النسخ الحية معتمدة ومفيش أي وسم تجريبي */
    var olds = document.querySelectorAll('#draftbadge');
    for (var i = 0; i < olds.length; i++) if (olds[i].parentNode) olds[i].parentNode.removeChild(olds[i]);
  }

  /* لا تختلط الأزرار العائمة بشريط سفلي ثابت أو زر رجوع ثابت */
  function avoidBars() {
    var vh = window.innerHeight, vw = window.innerWidth;
    var bar = 0, leftBusy = false, rightBusy = false;
    var els = document.body.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.classList && (el.classList.contains('kpd-toggle') || el.id === 'draftbadge')) continue;
      var cs = getComputedStyle(el);
      if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.top > vh * 0.72 && r.height < 150 && r.bottom > vh - 40) {
        var centre = r.right > vw * 0.25 && r.left < vw * 0.75;
        if (r.width > vw * 0.6 || centre) bar = Math.max(bar, Math.round(vh - r.top));
        if (r.left < vw * 0.4) leftBusy = true;
        if (r.right > vw * 0.6) rightBusy = true;
      }
    }
    document.documentElement.style.setProperty('--kpd-bar', bar ? bar + 4 + 'px' : '0px');
    var t = document.querySelector('.kpd-toggle.float');
    if (t) {
      t.classList.toggle('right', leftBusy && !rightBusy);
      if (leftBusy && rightBusy) { t.classList.remove('right'); }
    }
  }

  /* ---------- أرقام لاتينية 0-9 ---------- */
  var AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE|SVG|NOSCRIPT)$/;
  var SKIPCLS = /(azkar|adhkar|hadith|quran|ayat|dua)/i;
  function latinize(root) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (SKIP.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest('[data-keep-digits]')) return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest('.azkar,.adhkar,.hadith,.quran,.ayat')) return NodeFilter.FILTER_REJECT;
        if (!/[٠-٩۰-۹]/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    for (var i = 0; i < nodes.length; i++) {
      var v = nodes[i].nodeValue.replace(/[٠-٩۰-۹]/g, function (c) {
        var k = AR.indexOf(c); if (k < 0) k = FA.indexOf(c);
        return k >= 0 ? String(k) : c;
      });
      nodes[i].nodeValue = v;
    }
  }

  /* ---------- أكورديون: واحد مفتوح في المرة ---------- */
  function accordion() {
    document.addEventListener('toggle', function (e) {
      var d = e.target;
      if (!d || d.tagName !== 'DETAILS' || !d.open) return;
      var group = d.closest('[data-acc],.acc,.accordion') || d.parentElement;
      var all = group ? group.querySelectorAll('details[open]') : [];
      for (var i = 0; i < all.length; i++) if (all[i] !== d) all[i].open = false;
    }, true);
  }

  /* ---------- الاتجاه ---------- */
  function dir() {
    var h = document.documentElement;
    if (!h.getAttribute('dir')) h.setAttribute('dir', 'rtl');
    if (!h.getAttribute('lang')) h.setAttribute('lang', 'ar');
  }

  function boot() {
    dir();
    apply(preferred());
    mountToggle();
    setTimeout(mountFooter, 900);
    mountBadge();
    latinize(document.body);
    accordion();
    avoidBars();
    setTimeout(avoidBars, 700);
    setTimeout(function () { dedupeCredit(); avoidBars(); }, 2400);
    window.addEventListener('resize', avoidBars);
    document.addEventListener('click', function () { setTimeout(avoidBars, 120); }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.kpdTheme = { set: apply, toggle: toggle, latinize: latinize };
})();

/* ===== kp-back v2 — أيقونة رجوع للبورتال ثابتة أعلى كل صفحة تطبيق ===== */
(function () {
  var CSS =
    '#kpTopBar{position:sticky;top:0;z-index:2147482900;display:flex;align-items:center;gap:8px;' +
    'padding:calc(8px + env(safe-area-inset-top,0px)) 12px 8px;margin:0;box-sizing:border-box;width:100%;' +
    'background:color-mix(in srgb,var(--bg,#f5f5f7) 86%,transparent);' +
    '-webkit-backdrop-filter:saturate(180%) blur(14px);backdrop-filter:saturate(180%) blur(14px);' +
    'border-bottom:1px solid rgba(16,24,40,.06)}' +
    '#kpTopBar a{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;min-width:38px;' +
    'border-radius:12px;background:#0071e3;color:#fff;text-decoration:none;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 2px 5px rgba(0,113,227,.28),0 8px 18px rgba(0,113,227,.20);' +
    'flex:0 0 auto;line-height:1;font-size:0;overflow:hidden;-webkit-tap-highlight-color:transparent}' +
    '#kpTopBar a svg{width:19px;height:19px;display:block}' +
    '#kpTopBar a:active{transform:translateY(1px);box-shadow:inset 0 2px 5px rgba(0,0,0,.22)}' +
    '#kpTopBar .kpTopLbl{font-size:12px;font-weight:800;color:var(--grey,#6e6e73);margin-inline-start:2px}' +
    '@media print{#kpTopBar{display:none!important}}';
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>';
  function boot() {
    var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (/^(index\.html|portal2\.html|draft-portal\.html|draft-portal2\.html)$/.test(file)) return;
    if (document.getElementById('kpTopBar')) return;
    /* مفيش أي زر رجوع مكرر */
    var dup = document.querySelectorAll('.kback,.pback,.kp-back,#kportal-bar,#kportal-home');
    for (var i = 0; i < dup.length; i++) { if (dup[i].id === 'kportal-bar') { dup[i].style.display = 'none'; } else { dup[i].style.display = 'none'; } }
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var bar = document.createElement('div'); bar.id = 'kpTopBar';
    var a = document.createElement('a');
    a.href = 'https://khaledeltony.github.io/morning-brief/index.html';
    a.title = 'رجوع إلى البورتال';
    a.setAttribute('aria-label', 'رجوع إلى البورتال');
    a.innerHTML = ARROW;
    bar.appendChild(a);
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
