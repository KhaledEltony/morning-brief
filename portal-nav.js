/* خالد بورتال — زر الرجوع للبورتال في أي تطبيق */
(function () {
  if (window.__kPortalNav) return;
  window.__kPortalNav = 1;
  var CSS =
    '#kportal-home{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));left:14px;z-index:2147483000;' +
    'display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border-radius:999px;' +
    'background:#0071e3;color:#fff;font:800 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans Arabic",Tahoma,Arial,sans-serif;' +
    'text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.25);-webkit-tap-highlight-color:transparent;opacity:.96}' +
    '#kportal-home:hover{opacity:1}' +
    '#kportal-home:active{transform:scale(.97)}' +
    '#kportal-home svg{width:15px;height:15px;flex:none}' +
    '@media print{#kportal-home{display:none!important}}';
  function mount() {
    if (document.getElementById('kportal-home')) return;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    var a = document.createElement('a');
    a.id = 'kportal-home';
    a.href = 'https://khaledeltony.github.io/morning-brief/';
    a.title = 'خالد بورتال';
    a.setAttribute('aria-label', 'الرجوع إلى خالد بورتال');
    a.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 11.5 12 5l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/></svg>' +
      '<span>خالد بورتال</span>';
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
