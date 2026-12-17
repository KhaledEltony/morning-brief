/* fresh.js — شريط «آخر تحديث» واضح في أول كل قسم + تعليم الأقسام القديمة (أكتر من 24 ساعة).
   بيقرا نفس البيانات اللي الصفحة محمّلاها (D وwindow.__*) ومش بيعمل أي طلب جديد،
   فمفيش أرقام جديدة ولا تكلفة. القاعدة: لو القسم قديم، يبان عليه إنه قديم. */
(function () {
  'use strict';

  var MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAY = 86400000;

  function dt(iso) {
    if (!iso) return null;
    var d = new Date(iso);
    return isNaN(d) ? null : d;
  }
  function dFull(iso) {
    var d = dt(iso); if (!d) return null;
    return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear();
  }
  function tShort(iso) {
    var d = dt(iso); if (!d) return null;
    var h = d.getHours(), ap = h < 12 ? 'ص' : 'م', h12 = h % 12 || 12;
    var m = String(d.getMinutes()); if (m.length < 2) m = '0' + m;
    return h12 + ':' + m + ' ' + ap;
  }
  function ageStr(iso) {
    var d = dt(iso); if (!d) return '';
    var s = (Date.now() - d.getTime()) / 1000;
    if (s < 0) return 'الوقت لسه';
    if (s < 90) return 'الآن';
    if (s < 3600) return 'قبل ' + Math.round(s / 60) + ' دقيقة';
    if (s < DAY) { var h = Math.round(s / 3600); return 'قبل ' + h + (h === 1 ? ' ساعة' : ' ساعات'); }
    var dd = Math.floor(s / DAY);
    if (dd === 1) return 'قبل يوم';
    if (dd === 2) return 'قبل يومين';
    if (dd < 11) return 'قبل ' + dd + ' أيام';
    return 'قبل ' + dd + ' يوم';
  }
  function isOld(iso) {
    var d = dt(iso); if (!d) return false;
    return (Date.now() - d.getTime()) > DAY;
  }
  function pick() {
    var a = [];
    for (var i = 0; i < arguments.length; i++) { if (arguments[i]) a.push(arguments[i]); }
    if (!a.length) return null;
    return a.sort(function (x, y) { return new Date(y) - new Date(x); })[0];
  }

  function style() {
    if (document.getElementById('freshcss')) return;
    var s = document.createElement('style');
    s.id = 'freshcss';
    s.textContent = [
      '.fxbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;background:var(--card,#fff);border:1px solid var(--line,#d8d8dd);border-radius:14px;padding:9px 12px;margin:0 0 12px;font-size:12.5px;line-height:1.6;color:var(--ink,#1d1d1f)}',
      '.fxbar .fxb-t{font-weight:700}',
      '.fxbar .fxb-t b{font-variant-numeric:tabular-nums}',
      '.fxbar .fxb-age{color:var(--grey,#6e6e73)}',
      '.fxbar .fxb-tag{margin-inline-start:auto;font-size:11px;font-weight:800;padding:2px 9px;border-radius:999px;background:#e6f4ea;color:#0f7b3f;border:1px solid #bfe3cb;white-space:nowrap}',
      '.fxbar.old{background:#fff7e6;border-color:#f0d59a;color:#7a4d00}',
      '.fxbar.old .fxb-age{color:#7a4d00;font-weight:700}',
      '.fxbar.old .fxb-tag{background:#ffe6b3;color:#7a4d00;border-color:#e8c37a}',
      '.fxbar .fxb-note{flex-basis:100%;color:var(--grey,#6e6e73);font-size:11.5px}',
      '.fxbar.old .fxb-note{color:#7a4d00}'
    ].join('');
    document.head.appendChild(s);
  }

  /* بيانات الصفحة نفسها: app3.js بيعرّف D كـlet على مستوى السكربت، فبنقراه من غير ما نعمل نسخة */
  function appData() {
    try { if (typeof D !== 'undefined' && D) return D; } catch (e) {}
    try { if (window.D) return window.D; } catch (e) {}
    return null;
  }

  /* ---------- مصدر التاريخ لكل قسم ---------- */
  function info() {
    var h = (location.hash || '#home').replace('#', '') || 'home';
    var D = appData();
    var r = (D && D.rates) || {};
    var sec = (D && D.sections) || {};
    var liveAt = window.__ratesLive || null;

    if (h === 'home' || h === 'econ' || h === 'salary') {
      var upd = pick(r.iqUpd, r.egUpd, r.goldUpd, liveAt);
      var note = '';
      if (r.iqSrcOk === false) note = 'سعر السوق الموازي: آخر قيمة معروفة (' + (r.iqUsd ? Math.round(r.iqUsd).toLocaleString('en-US') : '—') + ' دينار) — المصدر مش متاح دلوقتي.';
      return { upd: upd, live: !!liveAt, note: note, what: 'أسعار العملات والذهب' };
    }
    if (h === 'news') {
      var g = (D && D.gnews) || {}, rd = (D && D.reddit) || {}, n = sec.news || {};
      return { upd: pick(n.upd, g.upd, rd.upd), what: 'الأخبار' };
    }
    if (h === 'cinema') {
      var c = (D && D.sections && D.sections.cinema) || {}, cc = window.__cinema || {};
      return { upd: pick(c.upd, cc.upd), what: 'السينما' };
    }
    if (h === 'jobs') {
      var j = sec.jobs || {}, jp = (D && D.jobs) || {};
      return { upd: pick(j.upd, jp.upd), what: 'الوظايف' };
    }
    if (h === 'flights') {
      var f = (D && D.flights) || {};
      return { upd: f.upd, what: 'الطيران', note: 'الأسعار دي من آخر بحث فعلي، مش أسعار النهاردة — مفيش تحديث تلقائي.' };
    }
    if (h === 'freelance') {
      var fr = window.__free || {};
      return { upd: fr.upd, what: 'العمل الحر' };
    }
    if (h === 'problems') {
      var p = window.__problems || {};
      return { upd: p.upd, what: 'مشاكل وحلول' };
    }
    if (h === 'shop') {
      var pr = (D && D.products) || {};
      return { upd: pr.upd, what: 'المنتجات' };
    }
    if (h === 'tasks') return { local: true, what: 'المهام' };
    if (h === 'overtime') return { local: true, what: 'سجل الأوفر تايم' };
    return null;
  }

  function build(i) {
    if (!i) return null;
    if (i.local) {
      return { cls: '', html: '<span class="fxb-t">بيانات على جهازك</span><span class="fxb-age">محفوظة في المتصفح، مفيش مصدر خارجي</span>' };
    }
    if (!i.upd) return null;
    var old = isOld(i.upd);
    var cls = old ? 'old' : '';
    var tag = i.live ? '<span class="fxb-tag">مباشر من المصدر</span>' : (old ? '<span class="fxb-tag">قديم</span>' : '');
    var html = '<span class="fxb-t">آخر تحديث: <b>' + dFull(i.upd) + ' · ' + tShort(i.upd) + '</b></span>' +
      '<span class="fxb-age">' + ageStr(i.upd) + '</span>' + tag +
      (i.note ? '<span class="fxb-note">' + i.note + '</span>' : '');
    return { cls: cls, html: html };
  }

  function inject() {
    var view = document.getElementById('view');
    if (!view) return;
    var old = view.querySelector(':scope > .fxbar');
    var b = build(info());
    if (!b) { if (old) old.remove(); return; }
    var el = old || document.createElement('div');
    el.className = 'fxbar' + (b.cls ? ' ' + b.cls : '');
    if (el.innerHTML !== b.html) el.innerHTML = b.html;
    if (!old) view.insertBefore(el, view.firstChild);
  }

  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(inject, 120); }

  function boot() {
    style();
    inject();
    try {
      new MutationObserver(soon).observe(document.getElementById('view') || document.body, { childList: true, subtree: false });
    } catch (e) {}
    window.addEventListener('hashchange', function () { setTimeout(inject, 200); });
    setInterval(soon, 5000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.FRESH = { refresh: inject, info: info };
})();
