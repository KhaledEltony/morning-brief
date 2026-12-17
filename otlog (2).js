/* otlog.js — سجل الأوفر تايم (المرحلة 2)
   بيضيف زر «احفظ العملية» وزر «السجل» جوه كارت الأوفر تايم، وشاشة سجل كاملة:
   جدول بالأحدث، فلتر بالشهر، حذف سطر، إجمالي الشهر، تصدير CSV بترميز UTF-8، وطباعة/PDF من المتصفح.
   كل حاجة client-side: التخزين في localStorage على نفس الجهاز، مفيش أي سيرفر. */
(function () {
  'use strict';

  var KEY = 'khal-ot-log';
  var LASTNAME = 'khal-ot-log-name';
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var MONTHS_SHORT = MONTHS;

  /* ---------- تخزين ---------- */
  function readAll() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a.filter(function (e) { return e && e.at; }) : [];
    } catch (e) { return []; }
  }
  function writeAll(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {}
  }
  function push(entry) {
    var a = readAll();
    a.push(entry);
    writeAll(a);
    return a;
  }
  function remove(id) {
    var a = readAll().filter(function (e) { return e.id !== id; });
    writeAll(a);
    return a;
  }

  /* ---------- تنسيق ---------- */
  function nf(n, d) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }
  function two(n) { return String(n).padStart(2, '0'); }
  function dLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '—';
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function tLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '—';
    var h = d.getHours(), ap = h < 12 ? 'ص' : 'م', h12 = h % 12 || 12;
    return h12 + ':' + two(d.getMinutes()) + ' ' + ap;
  }
  function mKey(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '-' + two(d.getMonth() + 1);
  }
  function mLabel(k) {
    if (!k) return 'كل الشهور';
    var p = k.split('-');
    return MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function num(v) { var x = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[^0-9.]/g, '')); return isNaN(x) ? 0 : x; }

  /* ---------- حساب نفس معادلة الأداة ---------- */
  function calc(o) {
    var dayRate = o.md > 0 ? o.salary / o.md : null;
    var payable = dayRate === null ? null : dayRate * o.wd;
    var hourly = (dayRate === null || o.dh <= 0) ? null : dayRate / o.dh;
    var otHour = hourly === null ? null : hourly * o.m;
    var otVal = otHour === null ? null : o.oth * otHour;
    var total = (payable === null || otVal === null) ? null : payable + otVal;
    return { dayRate: dayRate, payable: payable, hourly: hourly, otHour: otHour, otVal: otVal, total: total };
  }
  function currentValues(card) {
    var root = card || document;
    var pick = function (k) { var el = root.querySelector('#ot_' + k); return el ? num(el.value) : 0; };
    var o = { salary: pick('salary'), md: pick('monthDays'), wd: pick('workDays'), dh: pick('dayHours'), oth: pick('otHours'), m: pick('mult') };
    o.res = calc(o);
    return o;
  }

  /* ---------- CSS ---------- */
  function printCSS(cls) {
    var p = 'body.' + cls + ' ';
    return [
      p + '> *:not(#otlogSheet){display:none!important}',
      p + '#otlogSheet{position:static!important;inset:auto!important;max-height:none!important;height:auto!important;overflow:visible!important;box-shadow:none!important;border:0!important;border-radius:0!important;background:#fff!important;color:#000!important;width:auto!important;margin:0!important;padding:0!important;z-index:auto!important}',
      p + '#otlogSheet .otl-tools,' + p + '#otlogSheet .otl-x,' + p + '#otlogSheet .otl-hint,' + p + '#otlogSheet .otl-del{display:none!important}',
      p + '#otlogSheet .otl-title{color:#000!important;font-size:16pt!important;margin:0 0 2mm!important}',
      p + '#otlogSheet .otl-head{display:grid!important;grid-template-columns:31mm 1fr 13mm 17mm 13mm 23mm!important;gap:2mm!important;font-size:9pt!important;color:#000!important;border-bottom:1pt solid #000!important;padding:0 0 1.5mm!important}',
      p + '#otlogSheet .otl-row{display:grid!important;grid-template-columns:31mm 1fr 13mm 17mm 13mm 23mm!important;gap:2mm!important;font-size:9pt!important;color:#000!important;border:0!important;border-bottom:.5pt solid #999!important;border-radius:0!important;padding:1.5mm 0!important;background:#fff!important;page-break-inside:avoid!important}',
      p + '#otlogSheet .otl-row:before{content:none!important}',
      p + '#otlogSheet .otl-row .c:first-child{white-space:nowrap!important}',
      p + '#otlogSheet .otl-foot{color:#000!important;border-top:1pt solid #000!important;font-size:10pt!important;margin:2mm 0 0!important;padding:1.5mm 0 0!important;flex-wrap:wrap!important;gap:2mm!important}',
      p + '#otlogSheet .otl-empty{color:#000!important}',
      '@page{size:A4;margin:14mm}'
    ].join('');
  }

  var CSS = [
    '#otlogSheet{position:fixed;inset:0;z-index:9999;background:var(--bg,#f5f5f7);color:var(--ink,#1d1d1f);overflow:auto;padding:14px 14px 40px;display:none;-webkit-overflow-scrolling:touch}',
    '#otlogSheet.on{display:block}',
    '#otlogSheet .otl-inner{max-width:820px;margin:0 auto}',
    '#otlogSheet .otl-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0 12px}',
    '#otlogSheet .otl-title{font-size:19px;font-weight:800;letter-spacing:-.2px}',
    '#otlogSheet .otl-x{border:1px solid var(--line,#d8d8dd);background:var(--card,#fff);color:var(--ink,#1d1d1f);border-radius:999px;padding:8px 14px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}',
    '#otlogSheet .otl-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}',
    '#otlogSheet .otl-tools label{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--grey,#6e6e73)}',
    '#otlogSheet select{font:inherit;font-size:13px;padding:8px 10px;border-radius:12px;border:1px solid var(--line,#d8d8dd);background:var(--card,#fff);color:var(--ink,#1d1d1f);max-width:200px}',
    '#otlogSheet .otl-btn{font:inherit;font-size:13px;font-weight:700;padding:9px 13px;border-radius:12px;border:1px solid var(--line,#d8d8dd);background:var(--card,#fff);color:var(--ink,#1d1d1f);cursor:pointer}',
    '#otlogSheet .otl-btn.blue{background:var(--blue,#0071e3);border-color:var(--blue,#0071e3);color:#fff}',
    '#otlogSheet .otl-head{display:grid;grid-template-columns:1.5fr 1fr .7fr .8fr .7fr 1fr;gap:6px;padding:0 4px 6px;font-size:11.5px;color:var(--grey,#6e6e73);font-weight:700;border-bottom:1px solid var(--line,#d8d8dd)}',
    '#otlogSheet .otl-row{display:grid;grid-template-columns:1.5fr 1fr .7fr .8fr .7fr 1fr;gap:6px;align-items:center;background:var(--card,#fff);border:1px solid var(--line,#d8d8dd);border-radius:14px;padding:9px 10px;margin:8px 0;font-size:12.5px}',
    '#otlogSheet .otl-row .num{font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;text-align:right}',
    '#otlogSheet .otl-row .tot{font-weight:800}',
    '#otlogSheet .otl-del{border:0;background:transparent;color:#c0392b;font:inherit;font-size:12px;font-weight:700;cursor:pointer;padding:2px 0;justify-self:start}',
    '#otlogSheet .otl-foot{background:var(--card,#fff);border:1px solid var(--line,#d8d8dd);border-radius:14px;padding:12px 14px;margin:14px 0 0;display:flex;justify-content:space-between;gap:10px;font-size:13px;font-weight:700;flex-wrap:wrap}',
    '#otlogSheet .otl-foot .v{font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}',
    '#otlogSheet .otl-empty{background:var(--card,#fff);border:1px dashed var(--line,#d8d8dd);border-radius:14px;padding:18px;text-align:center;color:var(--grey,#6e6e73);font-size:13px}',
    '#otlogSheet .otl-hint{font-size:11.5px;color:var(--grey,#6e6e73);margin:10px 0 0;line-height:1.7}',
    '@media(max-width:640px){',
    '#otlogSheet .otl-head{display:none}',
    '#otlogSheet .otl-row{display:block;padding:11px 12px}',
    '#otlogSheet .otl-row .c{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:2px 0}',
    '#otlogSheet .otl-row .c:before{content:attr(data-l);color:var(--grey,#6e6e73);font-size:11.5px;white-space:nowrap;flex:0 0 auto}',
    '#otlogSheet .otl-del{margin-top:8px}',
    '}',
    /* شريط الأزرار جوه كارت الأوفر تايم */
    '.otlog-bar{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}',
    '.otlog-bar .ob{font:inherit;font-size:13px;font-weight:700;padding:10px 14px;border-radius:12px;border:1px solid var(--line,#d8d8dd);background:var(--card,#fff);color:var(--ink,#1d1d1f);cursor:pointer;display:inline-flex;align-items:center;gap:6px}',
    '.otlog-bar .ob.pri{background:var(--blue,#0071e3);border-color:var(--blue,#0071e3);color:#fff}',
    '.otlog-bar .ob .cnt{background:rgba(0,0,0,.12);border-radius:999px;padding:1px 7px;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums}',
    '.otlog-bar .ob.pri .cnt{background:rgba(255,255,255,.24)}',
    /* نافذة الحفظ */
    '#otlogSave{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.32);display:none;align-items:center;justify-content:center;padding:16px}',
    '#otlogSave.on{display:flex}',
    '#otlogSave .box{background:var(--card,#fff);color:var(--ink,#1d1d1f);border-radius:18px;padding:16px;width:100%;max-width:380px;box-shadow:0 18px 60px rgba(0,0,0,.28)}',
    '#otlogSave h3{margin:0 0 10px;font-size:16px}',
    '#otlogSave .sum{font-size:12.5px;color:var(--grey,#6e6e73);line-height:1.9;margin:0 0 12px}',
    '#otlogSave .sum b{color:var(--ink,#1d1d1f);font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}',
    '#otlogSave input{width:100%;box-sizing:border-box;font:inherit;font-size:14px;padding:11px 12px;border-radius:12px;border:1px solid var(--line,#d8d8dd);background:var(--bg,#f5f5f7);color:var(--ink,#1d1d1f)}',
    '#otlogSave .acts{display:flex;gap:8px;margin-top:12px}',
    '#otlogSave .acts button{flex:1;font:inherit;font-size:13.5px;font-weight:800;padding:11px;border-radius:12px;border:1px solid var(--line,#d8d8dd);background:var(--bg,#f5f5f7);color:var(--ink,#1d1d1f);cursor:pointer}',
    '#otlogSave .acts button.pri{background:var(--blue,#0071e3);border-color:var(--blue,#0071e3);color:#fff}',
    '#otlogToast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1d1d1f;color:#fff;font-size:13px;font-weight:700;padding:11px 16px;border-radius:999px;z-index:10001;opacity:0;pointer-events:none;transition:opacity .2s}',
    '#otlogToast.on{opacity:1}',
    printCSS('otl-preview'),
    '@media print{' + printCSS('otl-print') + '}'
  ].join('');

  function ensureCSS() {
    if (document.getElementById('otlogcss')) return;
    var s = document.createElement('style');
    s.id = 'otlogcss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- واجهة السجل ---------- */
  var state = { month: '', open: false };

  function sheetHTML() {
    return '<div class="otl-inner">' +
      '<div class="otl-top"><div class="otl-title">سجل الأوفر تايم</div><button class="otl-x" type="button" data-otl="close">إغلاق</button></div>' +
      '<div class="otl-tools">' +
        '<label>الشهر <select id="otlMonth"></select></label>' +
        '<button class="otl-btn blue" type="button" data-otl="csv">تصدير CSV</button>' +
        '<button class="otl-btn" type="button" data-otl="print">طباعة / PDF</button>' +
      '</div>' +
      '<div id="otlBody"></div>' +
      '<div class="otl-foot" id="otlFoot"></div>' +
      '<div class="otl-hint">السجل محفوظ في المتصفح على الجهاز ده بس. تصدير CSV بيفتح في إكسل بالعربي، و«طباعة / PDF» بتطلع ورقة نضيفة فيها الجدول والإجمالي.</div>' +
      '</div>';
  }

  function ensureSheet() {
    var el = document.getElementById('otlogSheet');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'otlogSheet';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'سجل الأوفر تايم');
    el.innerHTML = sheetHTML();
    document.body.appendChild(el);
    return el;
  }
  function ensureSaveDialog() {
    var el = document.getElementById('otlogSave');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'otlogSave';
    el.innerHTML = '<div class="box"><h3>احفظ العملية في السجل</h3>' +
      '<div class="sum" id="otlogSum"></div>' +
      '<input id="otlogName" type="text" placeholder="اسم الشخص (اختياري)" autocomplete="off">' +
      '<div class="acts"><button type="button" class="pri" data-otl="save">احفظ</button><button type="button" data-otl="cancel">إلغاء</button></div></div>';
    document.body.appendChild(el);
    return el;
  }
  function toast(msg) {
    var t = document.getElementById('otlogToast');
    if (!t) { t = document.createElement('div'); t.id = 'otlogToast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('on'); }, 2000);
  }

  function monthOptions(entries) {
    var keys = [];
    entries.forEach(function (e) { var k = mKey(e.at); if (keys.indexOf(k) < 0) keys.push(k); });
    keys.sort().reverse();
    var html = '<option value="">كل الشهور (' + keys.length + ')</option>';
    keys.forEach(function (k) {
      var c = entries.filter(function (e) { return mKey(e.at) === k; }).length;
      html += '<option value="' + k + '">' + mLabel(k) + ' (' + c + ')</option>';
    });
    return html;
  }

  function filtered() {
    var all = readAll();
    var rows = state.month ? all.filter(function (e) { return mKey(e.at) === state.month; }) : all.slice();
    rows.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    return rows;
  }

  function paintLog() {
    var sheet = document.getElementById('otlogSheet');
    if (!sheet) return;
    var all = readAll();
    var sel = sheet.querySelector('#otlMonth');
    if (sel) {
      var keep = state.month;
      sel.innerHTML = monthOptions(all);
      sel.value = keep;
      if (sel.value !== keep) { state.month = sel.value || ''; }
    }
    var rows = filtered();
    var body = sheet.querySelector('#otlBody');
    var foot = sheet.querySelector('#otlFoot');
    if (!all.length) {
      body.innerHTML = '<div class="otl-empty">مفيش عمليات محفوظة لسه. افتح كارت الأوفر تايم واضغط «احفظ العملية في السجل».</div>';
      foot.innerHTML = '';
      return;
    }
    if (!rows.length) {
      body.innerHTML = '<div class="otl-empty">مفيش عمليات في الشهر ده.</div>';
      foot.innerHTML = '';
      return;
    }
    var h = '<div class="otl-head"><span>التاريخ</span><span>الاسم</span><span>أيام</span><span>ساعات أوفر</span><span>المعامل</span><span>الإجمالي (دينار)</span></div>';
    rows.forEach(function (e) {
      h += '<div class="otl-row" data-id="' + e.id + '">' +
        '<span class="c" data-l="التاريخ">' + dLabel(e.at) + ' · ' + tLabel(e.at) + '</span>' +
        '<span class="c" data-l="الاسم">' + (e.name ? esc(e.name) : '—') + '</span>' +
        '<span class="c num" data-l="أيام">' + nf(e.wd, 0) + '</span>' +
        '<span class="c num" data-l="ساعات أوفر">' + nf(e.oth, 0) + '</span>' +
        '<span class="c num" data-l="المعامل">' + nf(e.m, 2) + '</span>' +
        '<span class="c num tot" data-l="الإجمالي">' + nf(e.total, 0) + '</span>' +
        '<button class="otl-del" type="button" data-otl="del" data-id="' + e.id + '">حذف</button>' +
        '</div>';
    });
    body.innerHTML = h;
    var sum = rows.reduce(function (s, e) { return s + (+e.total || 0); }, 0);
    var hours = rows.reduce(function (s, e) { return s + (+e.oth || 0); }, 0);
    foot.innerHTML = '<span>إجمالي ' + (state.month ? mLabel(state.month) : 'كل الشهور') + ' · ' + rows.length + ' عملية · ' + nf(hours, 0) + ' ساعة أوفر</span>' +
      '<span class="v">' + nf(sum, 0) + ' دينار</span>';
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  var firstOpen = true;
  function openLog(month) {
    ensureCSS();
    var sheet = ensureSheet();
    if (month !== undefined) state.month = month || '';
    if (firstOpen) {
      firstOpen = false;
      var nowKey = mKey(new Date().toISOString());
      if (!state.month && readAll().some(function (e) { return mKey(e.at) === nowKey; })) state.month = nowKey;
    }
    paintLog();
    sheet.classList.add('on');
    state.open = true;
    document.documentElement.style.overflow = 'hidden';
  }
  function closeLog() {
    var sheet = document.getElementById('otlogSheet');
    if (sheet) sheet.classList.remove('on');
    state.open = false;
    document.documentElement.style.overflow = '';
  }

  /* ---------- تصدير CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n;]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function buildCSV(rows) {
    var head = ['التاريخ', 'الوقت', 'الاسم', 'أيام الشهر', 'أيام العمل', 'ساعات اليوم', 'ساعات الأوفر تايم', 'المعامل', 'قيمة الأوفر تايم (دينار)', 'الإجمالي (دينار)'];
    var lines = [head.map(csvCell).join(',')];
    rows.forEach(function (e) {
      lines.push([
        dLabel(e.at), tLabel(e.at), e.name || '',
        nf(e.md, 0), nf(e.wd, 0), nf(e.dh, 0), nf(e.oth, 0), nf(e.m, 2),
        nf(e.otVal, 2), nf(e.total, 2)
      ].map(csvCell).join(','));
    });
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }
  function exportCSV() {
    var rows = filtered();
    if (!rows.length) { toast('مفيش عمليات تتصدّر'); return; }
    var csv = buildCSV(rows);
    var name = 'overtime-log-' + (state.month || 'all') + '.csv';
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    toast('اتصدّر ' + name);
  }

  /* ---------- طباعة / PDF ---------- */
  function printLog() {
    if (!filtered().length) { toast('مفيش عمليات تتطبع'); return; }
    document.body.classList.add('otl-print');
    var done = false;
    var clean = function () { if (done) return; done = true; document.body.classList.remove('otl-print'); window.removeEventListener('afterprint', clean); };
    window.addEventListener('afterprint', clean);
    setTimeout(function () { try { window.print(); } catch (e) {} setTimeout(clean, 800); }, 60);
  }

  /* ---------- الحفظ ---------- */
  var pending = null;
  function openSave(card) {
    ensureCSS();
    var o = currentValues(card);
    if (o.res.total === null) { toast('كمّل الأرقام الأول: أيام الشهر وساعات اليوم لازم أكبر من صفر'); return; }
    pending = o;
    var dlg = ensureSaveDialog();
    var sum = dlg.querySelector('#otlogSum');
    sum.innerHTML = 'أيام العمل <b>' + nf(o.wd, 0) + '</b> · ساعات اليوم <b>' + nf(o.dh, 0) + '</b> · ساعات الأوفر <b>' + nf(o.oth, 0) + '</b> · المعامل <b>' + nf(o.m, 2) + '</b><br>' +
      'قيمة الأوفر <b>' + nf(o.res.otVal, 0) + '</b> دينار · الإجمالي <b>' + nf(o.res.total, 0) + '</b> دينار';
    var nameEl = dlg.querySelector('#otlogName');
    try { nameEl.value = localStorage.getItem(LASTNAME) || ''; } catch (e) { nameEl.value = ''; }
    dlg.classList.add('on');
    setTimeout(function () { try { nameEl.focus(); } catch (e) {} }, 60);
  }
  function closeSave() {
    var dlg = document.getElementById('otlogSave');
    if (dlg) dlg.classList.remove('on');
    pending = null;
  }
  function commitSave() {
    if (!pending) return;
    var dlg = document.getElementById('otlogSave');
    var nameEl = dlg ? dlg.querySelector('#otlogName') : null;
    var name = nameEl ? String(nameEl.value || '').trim().slice(0, 60) : '';
    try { if (name) localStorage.setItem(LASTNAME, name); } catch (e) {}
    var o = pending;
    var entry = {
      id: 'otl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
      at: new Date().toISOString(),
      name: name,
      salary: o.salary, md: o.md, wd: o.wd, dh: o.dh, oth: o.oth, m: o.m,
      dayRate: o.res.dayRate, payable: o.res.payable, hourly: o.res.hourly,
      otHour: o.res.otHour, otVal: o.res.otVal, total: o.res.total
    };
    push(entry);
    closeSave();
    refreshBar();
    if (state.open) paintLog();
    toast('اتحفظت العملية · ' + nf(entry.total, 0) + ' دينار');
  }

  /* ---------- الشريط جوه كارت الأوفر تايم ---------- */
  function refreshBar() {
    var n = readAll().length;
    document.querySelectorAll('.otlog-bar .cnt').forEach(function (el) { var v = String(n); if (el.textContent !== v) el.textContent = v; });
  }
  function injectBar() {
    var out = document.getElementById('otout');
    if (!out) return;
    var card = out.closest ? out.closest('.card') : null;
    if (!card || card.querySelector('.otlog-bar')) { refreshBar(); return; }
    var bar = document.createElement('div');
    bar.className = 'otlog-bar';
    bar.innerHTML = '<button class="ob pri" type="button" data-otl="save-open">احفظ العملية في السجل</button>' +
      '<button class="ob" type="button" data-otl="open">السجل <span class="cnt">' + readAll().length + '</span></button>';
    var anchor = card.querySelector('.otbtns');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    else card.appendChild(bar);
  }

  /* ---------- الأحداث ---------- */
  function onDocClick(ev) {
    var t = ev.target;
    var el = t && t.closest ? t.closest('[data-otl]') : null;
    if (!el) return;
    var act = el.getAttribute('data-otl');
    if (act === 'save-open') { ev.preventDefault(); openSave(el.closest('.card')); }
    else if (act === 'open') { ev.preventDefault(); openLog(''); }
    else if (act === 'close') { ev.preventDefault(); closeLog(); }
    else if (act === 'csv') { ev.preventDefault(); exportCSV(); }
    else if (act === 'print') { ev.preventDefault(); printLog(); }
    else if (act === 'del') {
      ev.preventDefault();
      var id = el.getAttribute('data-id');
      if (!id) return;
      if (el.getAttribute('data-armed') !== '1') {
        el.setAttribute('data-armed', '1');
        el.textContent = 'تأكيد الحذف؟';
        clearTimeout(el._h);
        el._h = setTimeout(function () { el.removeAttribute('data-armed'); el.textContent = 'حذف'; }, 2600);
        return;
      }
      clearTimeout(el._h);
      remove(id); paintLog(); refreshBar(); toast('اتحذف السطر');
    }
    else if (act === 'save') { ev.preventDefault(); commitSave(); }
    else if (act === 'cancel') { ev.preventDefault(); closeSave(); }
  }
  function onChange(ev) {
    var t = ev.target;
    if (t && t.id === 'otlMonth') { state.month = t.value || ''; paintLog(); }
  }
  function onKey(ev) {
    if (ev.key === 'Escape') {
      if (document.getElementById('otlogSave') && document.getElementById('otlogSave').classList.contains('on')) closeSave();
      else if (state.open) closeLog();
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; injectBar(); }, 120);
  }

  function boot() {
    ensureCSS();
    injectBar();
    document.addEventListener('click', onDocClick, true);
    document.addEventListener('change', onChange, true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', schedule);
    try {
      var mo = new MutationObserver(function () { schedule(); });
      var view = document.getElementById('view');
      if (view) mo.observe(view, { childList: true, subtree: true });
    } catch (e) {}
    setInterval(schedule, 4000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* واجهة للاختبار والاستخدام المتقدم */
  window.OTLOG = {
    entries: readAll,
    save: function (o, name) { var c = calc(o); push({ id: 'otl-' + Date.now().toString(36), at: new Date().toISOString(), name: name || '', salary: o.salary, md: o.md, wd: o.wd, dh: o.dh, oth: o.oth, m: o.m, dayRate: c.dayRate, payable: c.payable, hourly: c.hourly, otHour: c.otHour, otVal: c.otVal, total: c.total }); refreshBar(); return readAll().length; },
    clear: function () { writeAll([]); refreshBar(); if (state.open) paintLog(); },
    csv: function () { return buildCSV(filtered()); },
    open: openLog,
    close: closeLog,
    preview: function () { openLog(''); document.body.classList.add('otl-preview'); },
    unpreview: function () { document.body.classList.remove('otl-preview'); }
  };
})();
