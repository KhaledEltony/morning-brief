/* خالد بورتال — زر الرجوع للبورتال في أي تطبيق (نسخة 2: أعلى الصفحة، أيقونة فقط) */
(function () {
  if (window.__kPortalNav) return;
  window.__kPortalNav = 1;
  var CSS =
    '#kportal-bar{position:relative;z-index:2147483000;display:flex;align-items:center;justify-content:flex-start;' +
    'padding:8px 12px 0;margin:0;box-sizing:border-box;width:100%}' +
    '#kportal-home{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;min-width:34px;' +
    'border-radius:11px;background:#fff;color:#0071e3;border:1px solid rgba(16,24,40,.10);text-decoration:none;' +
    'box-shadow:0 2px 6px rgba(16,24,40,.10),0 1px 2px rgba(16,24,40,.06),inset 0 1px 0 rgba(255,255,255,.9);' +
    'flex:0 0 auto;white-space:nowrap;overflow:hidden;line-height:1;font-size:0;-webkit-tap-highlight-color:transparent}' +
    '#kportal-home svg{width:17px;height:17px;display:block;flex:0 0 auto}' +
    '#kportal-home:active{transform:translateY(1px);box-shadow:inset 0 1px 3px rgba(16,24,40,.18)}' +
    '@media (prefers-color-scheme:dark){#kportal-home{background:#1c1c1e;color:#0a84ff;border-color:rgba(255,255,255,.14);' +
    'box-shadow:0 2px 6px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.08)}}' +
    '@media print{#kportal-bar,#kportal-home{display:none!important}}';
  function isArabic() {
    var l = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    return l.indexOf('ar') === 0;
  }
  function mount() {
    if (document.getElementById('kportal-home')) return;
    var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (/^(index\.html|portal2\.html|draft-portal\.html|draft-portal2\.html)$/.test(file)) return;
    if (document.querySelector('.kp-back,.kback,.pback')) return; /* الصفحة عندها الزر في الهيدر */
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    var ar = isArabic();
    var bar = document.createElement('div');
    bar.id = 'kportal-bar';
    var a = document.createElement('a');
    a.id = 'kportal-home';
    a.href = 'https://khaledeltony.github.io/morning-brief/';
    a.title = ar ? 'رجوع إلى خالد بورتال' : 'Back to Khaled Portal';
    a.setAttribute('aria-label', ar ? 'الرجوع إلى خالد بورتال' : 'Back to Khaled Portal');
    a.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M19 12H5M11 18l-6-6 6-6"/></svg>';
    bar.appendChild(a);
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
