/* test.js — واجهة صفحة الاختبار. بتستخدم نفس مفاتيح البورتال ونفس شكل كروت المهام. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var THEME_KEY = 'khal-portal-theme';

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function clock(ms) {
    if (!ms) return '—';
    var d = new Date(ms);
    return two(d.getHours()) + ':' + two(d.getMinutes());
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- الثيم ---------- */
  function applyTheme() {
    var t = 'light';
    try { t = localStorage.getItem(THEME_KEY) || 'light'; } catch (e) {}
    t = String(t).replace(/"/g, '');
    document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
    var v = $('#themeVal'); if (v) v.textContent = (t === 'dark' ? 'غامق' : 'فاتح');
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, JSON.stringify(next)); } catch (e) {}
    applyTheme();
    log('theme', next);
    SYNC.touch();
  }

  /* ---------- سجل محلي للعمليات ---------- */
  function log(op, note) {
    var a = [];
    try { a = JSON.parse(localStorage.getItem('st-log') || '[]') || []; } catch (e) {}
    a.unshift(clock(Date.now()) + ' · ' + op + (note ? ' · ' + note : ''));
    try { localStorage.setItem('st-log', JSON.stringify(a.slice(0, 30))); } catch (e) {}
  }

  /* ---------- حالة المزامنة ---------- */
  var LABEL = {
    'no-client-id': 'محتاج Client ID الأول',
    'gis-missing': 'مكتبة جوجل لسه بتحمّل، جرّب تاني',
    'auth-cancelled': 'ما كملتش الموافقة',
    'popup_closed': 'نافذة الموافقة اتقفلت',
    'popup_failed_to_open': 'المتصفح منع النافذة، جرّب تاني',
    'access_denied': 'رفضت الموافقة',
    'gis-missing-lib': 'مكتبة جوجل مش محمّلة'
  };
  function friendly(err) {
    if (!err) return '';
    if (LABEL[err]) return LABEL[err];
    if (err.indexOf('403') === 0) return 'جوجل رفضت القراءة — اتأكد إن Sheets API و Drive API مفعّلين في المشروع';
    if (err.indexOf('http-404') === 0) return 'الشيت مش موجود في درايفه';
    if (err === 'no-client-id') return LABEL['no-client-id'];
    return err;
  }

  function renderState(s) {
    var dot = $('#stDot'), title = $('#stTitle'), sub = $('#stSub'), msg = $('#stMsg');
    dot.className = 'stdot';
    if (s.busy) { dot.className = 'stdot wait'; title.textContent = 'بيزامن…'; }
    else if (s.err) { dot.className = 'stdot err'; title.textContent = 'فيه مشكلة'; }
    else if (s.token) { dot.className = 'stdot on'; title.textContent = 'مربوط'; }
    else if (s.linked) { dot.className = 'stdot wait'; title.textContent = 'مربوط — محتاج دوسة تجديد'; }
    else { title.textContent = 'مش مربوط'; }

    if (s.token) sub.textContent = 'المهام والإعدادات بتتزامن مع الشيت في درايفك.';
    else if (s.linked) sub.textContent = 'الربط محفوظ، بس صلاحية جوجل خلصت. دوس «زامن دلوقتي» وهي تجدد لوحدها.';
    else sub.textContent = 'المهام على الجهاز ده بس لحد ما تربط جوجل.';

    $('#stLast').textContent = s.last ? clock(s.last) : '—';
    $('#stPend').textContent = String(s.pending);
    $('#stSheet').textContent = s.sheet ? 'موجود' : '—';
    msg.textContent = s.err ? friendly(s.err) : '';
    msg.className = 'stmsg' + (s.err ? ' bad' : '');
    $('#btnConnect').textContent = s.linked ? 'إعادة الربط' : 'ربط جوجل';
    $('#btnConnect').disabled = !!s.busy || !s.clientId;
    $('#btnSync').disabled = !!s.busy || !s.clientId;
    if (!s.clientId) {
      msg.textContent = 'الصفحة محتاجة Client ID من مشروع جوجل. مفيش ربط قبل كده.';
      msg.className = 'stmsg bad';
    }
  }

  /* ---------- الإعدادات ---------- */
  function renderHome() {
    var el = $('#homeVal'); if (!el) return;
    var v = null;
    try { v = JSON.parse(localStorage.getItem('homeCfg') || 'null'); } catch (e) {}
    if (!v || !Object.keys(v).length) { el.textContent = 'لسه ما اتحددش'; el.className = 'muted'; return; }
    var parts = [];
    if (Array.isArray(v.order)) parts.push(v.order.length + ' كارت');
    if (v.widths) parts.push('عروض');
    if (v.hidden && v.hidden.length) parts.push(v.hidden.length + ' مخفي');
    el.textContent = parts.length ? parts.join(' · ') : 'محفوظ';
    el.className = '';
  }

  /* ---------- المهام ---------- */
  var COLS = ['', '#fff3cd', '#d7f0e0', '#dbe7ff', '#f6d9e0'];

  function card(x) {
    var steps = (x.steps || []).map(function (s, i) {
      return '<li class="' + (s.done ? 'on' : '') + '"><input type="checkbox" data-step="' + x.id + '" data-i="' + i + '"' + (s.done ? ' checked' : '') + '>' +
        '<span>' + esc(s.t) + '</span><button class="tkmini" data-delstep="' + x.id + '" data-i="' + i + '">✕</button></li>';
    }).join('');
    return '<div class="tkcard' + (x.pin ? ' pin' : '') + (x.done ? ' done' : '') + '" data-id="' + x.id + '" style="' + (x.col ? 'background:' + x.col : '') + '">' +
      '<div class="tkt">' + esc(x.t) + '</div>' +
      (steps ? '<ul class="tksteps">' + steps + '</ul>' : '') +
      '<div class="tkrow">' +
      '<button class="tkmini" data-addstep="' + x.id + '">+ خطوة</button>' +
      '<input class="tkdue" type="date" value="' + esc(x.due || '') + '" data-due="' + x.id + '">' +
      '<div class="tkcolors">' + COLS.map(function (c) {
        return '<span class="tkc" data-col="' + x.id + '" data-c="' + c + '" style="background:' + (c || 'var(--card)') + '"></span>';
      }).join('') + '</div>' +
      '<button class="tkmini" data-pin="' + x.id + '">' + (x.pin ? '📌' : '📍') + '</button>' +
      '<button class="tkmini" data-done="' + x.id + '">' + (x.done ? '↩' : '✓') + '</button>' +
      '<button class="tkmini" data-del="' + x.id + '">🗑</button>' +
      '</div></div>';
  }

  function renderTasks() {
    var a = SYNC.loadTasks().slice();
    var open = a.filter(function (x) { return !x.done; }).length;
    $('#tkCount').innerHTML = a.length ? '<b>' + open + '</b><span>' + (open === 1 ? 'مهمة لسه مفتوحة' : 'مهام لسه مفتوحة') + '</span>' : '';
    a.sort(function (p, q) {
      if (!!q.pin !== !!p.pin) return q.pin ? 1 : -1;
      if (!!q.done !== !!p.done) return q.done ? 1 : -1;
      return (q.at || 0) - (p.at || 0);
    });
    $('#tkGrid').innerHTML = a.length ? a.map(card).join('') : '<div class="card"><div class="empty">مفيش مهام لسه. اكتب أول واحدة فوق.</div></div>';
  }

  function save(a) { SYNC.saveTasks(a); renderTasks(); SYNC.touch(); }

  function bind() {
    $('#tkAdd').onclick = add;
    $('#tkNew').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } };

    $('#tkGrid').onclick = function (ev) {
      var t = ev.target;
      var a = SYNC.loadTasks();
      function find(id) { for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
      if (t.dataset.addstep) {
        var s = prompt('الخطوة:'); if (s && s.trim()) { var c = find(t.dataset.addstep); if (c) { c.steps = c.steps || []; c.steps.push({ t: s.trim(), done: 0 }); save(a); } }
        return;
      }
      if (t.dataset.delstep) { var c2 = find(t.dataset.delstep); if (c2 && c2.steps) c2.steps.splice(+t.dataset.i, 1); save(a); return; }
      if (t.dataset.col) { var c3 = find(t.dataset.col); if (c3) c3.col = t.dataset.c || ''; save(a); return; }
      if (t.dataset.pin) { var c4 = find(t.dataset.pin); if (c4) c4.pin = c4.pin ? 0 : 1; save(a); return; }
      if (t.dataset.done) { var c5 = find(t.dataset.done); if (c5) c5.done = c5.done ? 0 : 1; save(a); return; }
      if (t.dataset.del) {
        if (!confirm('تحذف المهمة دي؟')) return;
        SYNC.remove(t.dataset.del); renderTasks(); log('delete', t.dataset.del);
        return;
      }
    };
    $('#tkGrid').onchange = function (ev) {
      var t = ev.target, a = SYNC.loadTasks();
      for (var i = 0; i < a.length; i++) {
        if (t.dataset.step && a[i].id === t.dataset.step && a[i].steps && a[i].steps[+t.dataset.i]) {
          a[i].steps[+t.dataset.i].done = t.checked ? 1 : 0; save(a); return;
        }
        if (t.dataset.due && a[i].id === t.dataset.due) { a[i].due = t.value; save(a); return; }
      }
    };
  }

  function add() {
    var inp = $('#tkNew'), v = (inp.value || '').trim();
    if (!v) return;
    var a = SYNC.loadTasks();
    a.push({ id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: v, steps: [], due: '', col: '', pin: 0, done: 0, at: Date.now() });
    inp.value = '';
    save(a); inp.focus();
  }

  /* ---------- أزرار ---------- */
  function bindTop() {
    $('#themeBtn').onclick = toggleTheme;
    $('#btnTheme').onclick = toggleTheme;

    $('#btnConnect').onclick = function () {
      var m = $('#stMsg'); m.className = 'stmsg'; m.textContent = 'بفتح نافذة جوجل…';
      SYNC.connect().then(function (p) {
        log('connect', p && p.add ? p.add.length + ' مهمة اترفعت' : '');
        renderTasks(); renderHome();
      }).catch(function (e) { m.className = 'stmsg bad'; m.textContent = friendly(e && e.message); });
    };

    $('#btnSync').onclick = function () {
      SYNC.syncNow().then(function (p) {
        log('sync', p && p.add ? p.add.length + ' اترفع' : 'تم');
        renderTasks(); renderHome();
      }).catch(function (e) { $('#stMsg').className = 'stmsg bad'; $('#stMsg').textContent = friendly(e && e.message); });
    };

    $('#btnLog').onclick = function () {
      var c = $('#logCard'), b = $('#logBody');
      var a = [];
      try { a = JSON.parse(localStorage.getItem('st-log') || '[]') || []; } catch (e) {}
      b.textContent = a.length ? a.join('\n') : 'مفيش عمليات لسه.';
      c.style.display = c.style.display === 'none' ? 'block' : 'none';
    };
  }

  /* ---------- نسخة احتياطية ---------- */
  function backup() {
    try {
      if (localStorage.getItem('st-bak') === '1') return;
      var raw = localStorage.getItem(SYNC.tasksKey);
      if (raw) localStorage.setItem('st-bak-tasks', raw);
      localStorage.setItem('st-bak', '1');
    } catch (e) {}
  }

  /* ---------- تشغيل ---------- */
  function boot() {
    backup();
    applyTheme();
    bindTop();
    bind();
    renderTasks();
    renderHome();
    SYNC.init(renderState);
    setInterval(function () { renderState(SYNC.status()); }, 15000);
    window.addEventListener('online', function () { if (SYNC.status().token) SYNC.syncNow().catch(function () {}); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
