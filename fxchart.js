/* fxchart.js — بلوك «الدولار والذهب» (المرحلة 3)
   بيقرا currency-history.json (نقطة يومية) ويرسم خط زمني بـChart.js.
   لو الملف فيه نقطة واحدة، بيقول بوضوح إن السجل لسه بيتبني بدل ما يرسم خط مكسور. */
(function () {
  'use strict';

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var RANGES = [{ k: 30, n: 'شهر' }, { k: 90, n: '3 شهور' }, { k: 0, n: 'سنة' }];
  var state = { data: null, days: 90, chart: null, card: null };

  function nf(n, d) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }
  function dParts(iso) {
    var p = String(iso || '').split('-');
    return { y: +p[0], m: +p[1], d: +p[2] };
  }
  function dLabel(iso) { var p = dParts(iso); return p.d + ' ' + MONTHS[p.m - 1]; }
  function dFull(iso) { var p = dParts(iso); return p.d + ' ' + MONTHS[p.m - 1] + ' ' + p.y; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function css(name, fb) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name);
      return (v || '').trim() || fb;
    } catch (e) { return fb; }
  }

  function style() {
    if (document.getElementById('fxcss')) return;
    var s = document.createElement('style');
    s.id = 'fxcss';
    s.textContent = [
      '.fxcard{grid-column:span 2;min-width:0}',
      '.fxcard .fxtop{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.fxcard .fxt{font-size:15px;font-weight:800}',
      '.fxcard .fxs{font-size:11.5px;color:var(--grey,#6e6e73);margin-top:3px;line-height:1.7}',
      '.fxcard .fxseg{display:flex;gap:4px;background:var(--bg,#f5f5f7);border:1px solid var(--line,#d8d8dd);border-radius:999px;padding:3px}',
      '.fxcard .fxseg button{font:inherit;font-size:11.5px;font-weight:700;border:0;background:transparent;color:var(--grey,#6e6e73);padding:5px 10px;border-radius:999px;cursor:pointer;white-space:nowrap}',
      '.fxcard .fxseg button.on{background:var(--card,#fff);color:var(--ink,#1d1d1f);box-shadow:0 1px 3px rgba(0,0,0,.12)}',
      '.fxcard .fxwrap{position:relative;height:210px;margin:12px 0 0}',
      '.fxcard .fxempty{background:var(--bg,#f5f5f7);border:1px dashed var(--line,#d8d8dd);border-radius:14px;padding:16px;font-size:12.5px;line-height:1.9;color:var(--ink,#1d1d1f);margin:12px 0 0}',
      '.fxcard .fxfoot{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:11.5px;color:var(--grey,#6e6e73);margin:10px 0 0;line-height:1.8}',
      '.fxcard .fxfoot b{color:var(--ink,#1d1d1f);font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}',
      '.fxcard .fxpar{font-size:11.5px;color:var(--grey,#6e6e73);margin:6px 0 0}'
    ].join('');
    document.head.appendChild(s);
  }

  function cardHTML() {
    var seg = RANGES.map(function (r) {
      return '<button type="button" data-fx="' + r.k + '"' + (r.k === state.days ? ' class="on"' : '') + '>' + r.n + '</button>';
    }).join('');
    return '<div class="card fxcard">' +
      '<div class="fxtop"><div><div class="fxt">الدولار والذهب</div><div class="fxs" id="fxmeta">بيت حمّل…</div></div>' +
      '<div class="fxseg">' + seg + '</div></div>' +
      '<div id="fxbody"></div>' +
      '<div class="fxfoot" id="fxfoot"></div>' +
      '</div>';
  }

  function ensureCard() {
    var existing = document.querySelector('.fxcard');
    if (existing) { state.card = existing; return existing; }
    var home = document.querySelector('.home1');
    if (!home) return null;
    var wrap = document.createElement('div');
    wrap.className = 'hcard fxhost';
    wrap.innerHTML = cardHTML();
    var foot = home.querySelector('.hfoot');
    if (foot && foot.parentNode) foot.parentNode.insertBefore(wrap, foot);
    else home.appendChild(wrap);
    state.card = wrap.querySelector('.fxcard');
    return state.card;
  }

  function cutoffDate(days) {
    var d = new Date();
    d.setDate(d.getDate() - days);
    var m = d.getMonth() + 1, dd = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  }
  function points() {
    var pts = (state.data && state.data.points) || [];
    if (!state.days) return pts;
    var from = cutoffDate(state.days);
    var out = pts.filter(function (p) { return p.d >= from; });
    return out.length > 1 ? out : pts.slice(-2);
  }

  function draw() {
    var card = state.card;
    if (!card) return;
    var pts = points();
    var meta = card.querySelector('#fxmeta');
    var body = card.querySelector('#fxbody');
    var foot = card.querySelector('#fxfoot');
    var all = (state.data && state.data.points) || [];

    if (!all.length) {
      meta.textContent = 'المصدر غير متاح';
      body.innerHTML = '<div class="fxempty">ملف السجل مش موجود أو مش مقروء. الرسم مش هيظهر غير لما البيانات توصل.</div>';
      foot.innerHTML = '';
      return;
    }
    if (all.length < 2) {
      meta.textContent = 'السجل لسه بيتبني';
      body.innerHTML = '<div class="fxempty">أول نقطة اتسجلت في <b>' + dFull(all[0].d) + '</b>. الرسم محتاج يومين على الأقل، فالخط هيظهر بكرة بعد أول تحديث تلقائي.</div>';
      foot.innerHTML = '<span>الدولار النهارده <b>' + nf(all[0].usd, 0) + '</b> دينار</span>' +
        (all[0].gold ? '<span>جرام الذهب <b>' + nf(all[0].gold, 0) + '</b> دينار</span>' : '');
      return;
    }

    var first = pts[0], last = pts[pts.length - 1];
    meta.textContent = 'البيانات من ' + dFull(first.d) + ' إلى ' + dFull(last.d) + ' · ' + pts.length + ' نقطة';

    if (!body.querySelector('canvas')) body.innerHTML = '<div class="fxwrap"><canvas id="fxcanvas"></canvas></div>';
    var canvas = body.querySelector('canvas');
    if (state.chart) { state.chart.destroy(); state.chart = null; }

    var ink = css('--ink', '#1d1d1f');
    var grey = css('--grey', '#6e6e73');
    var line = css('--line', '#d8d8dd');
    var hasGold = pts.some(function (p) { return p.gold; });

    state.chart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: pts.map(function (p) { return dLabel(p.d); }),
        datasets: [
          {
            label: 'الدولار (دينار)',
            data: pts.map(function (p) { return p.usd; }),
            borderColor: '#0071e3',
            backgroundColor: 'rgba(0,113,227,.10)',
            borderWidth: 2,
            pointRadius: 0,
            pointHitRadius: 12,
            tension: .28,
            fill: true,
            yAxisID: 'y'
          }
        ].concat(hasGold ? [{
          label: 'جرام الذهب عيار 21 (دينار)',
          data: pts.map(function (p) { return p.gold || null; }),
          borderColor: '#b8860b',
          backgroundColor: 'rgba(184,134,11,.08)',
          borderWidth: 2,
          pointRadius: 0,
          pointHitRadius: 12,
          tension: .28,
          fill: false,
          yAxisID: 'y1'
        }] : [])
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, color: ink, font: { size: 10.5 } } },
          tooltip: {
            rtl: true,
            titleFont: { size: 11.5 },
            bodyFont: { size: 11.5 },
            callbacks: {
              title: function (items) { return items.length ? dFull(pts[items[0].dataIndex].d) : ''; },
              label: function (item) {
                var p = pts[item.dataIndex];
                if (item.datasetIndex === 0) return 'الدولار: ' + nf(p.usd, 1) + ' دينار';
                return 'جرام الذهب: ' + nf(p.gold, 0) + ' دينار';
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: grey, maxTicksLimit: 4, font: { size: 9.5 }, maxRotation: 0, autoSkip: true, padding: 4 }
          },
          y: {
            position: 'right',
            grid: { color: line, drawTicks: false },
            border: { display: false },
            ticks: { color: '#0071e3', maxTicksLimit: 4, font: { size: 9.5 }, callback: function (v) { return nf(v, 0); } }
          }
        }
      }
    });

    if (hasGold) {
      state.chart.options.scales.y1 = {
        position: 'left',
        grid: { display: false },
        border: { display: false },
        ticks: { color: '#b8860b', maxTicksLimit: 4, font: { size: 9.5 }, callback: function (v) { return nf(v, 0); } }
      };
      state.chart.update('none');
    }

    var chg = (pts.length > 1 && pts[0].usd) ? ((last.usd - pts[0].usd) / pts[0].usd) * 100 : null;
    foot.innerHTML = '<span>آخر نقطة ' + dFull(last.d) + ' · الدولار <b>' + nf(last.usd, 0) + '</b>' +
      (chg === null ? '' : ' · التغيّر <b>' + (chg >= 0 ? '+' : '') + nf(chg, 1) + '%</b>') + '</span>' +
      (last.gold ? '<span>جرام الذهب <b>' + nf(last.gold, 0) + '</b> دينار</span>' : '');

    var par = null;
    for (var i = all.length - 1; i >= 0; i--) { if (all[i].par) { par = all[i]; break; } }
    var parCount = all.filter(function (p) { return p.par; }).length;
    var parEl = card.querySelector('.fxpar');
    if (par) {
      if (!parEl) { parEl = document.createElement('div'); parEl.className = 'fxpar'; card.appendChild(parEl); }
      parEl.innerHTML = 'السوق الموازي: <b>' + nf(par.par, 0) + '</b> دينار (' + dFull(par.d) + ')' +
        (parCount < 2 ? ' · بيتسجل يوميًا من النهارده، والخط هيظهر بعد يومين' : '');
    } else if (parEl) { parEl.remove(); }
  }

  function load() {
    return fetch('currency-history.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) { state.data = j; return j; })
      .catch(function () { state.data = { points: [] }; return state.data; });
  }

  function render() {
    style();
    var card = ensureCard();
    if (!card) return;
    draw();
  }

  function bind() {
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-fx]') : null;
      if (!b) return;
      ev.preventDefault();
      state.days = parseInt(b.getAttribute('data-fx'), 10) || 0;
      document.querySelectorAll('.fxcard .fxseg button').forEach(function (x) { x.classList.toggle('on', x === b); });
      draw();
    }, true);
    try {
      new MutationObserver(function () { if (state.card) draw(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) {}
    window.addEventListener('hashchange', function () { setTimeout(render, 200); });
  }

  function boot() {
    style();
    bind();
    load().then(render);
    setTimeout(render, 800);
    setTimeout(render, 2500);
    setInterval(function () { if (!document.querySelector('.fxcard')) render(); }, 4000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.FXCHART = {
    reload: function () { return load().then(render); },
    render: render,
    state: state,
    testOnePoint: function () {
      state.data = { points: [{ d: '2026-12-17', usd: 1511, gold: 157171, par: 1683 }] };
      render();
    }
  };
})();
