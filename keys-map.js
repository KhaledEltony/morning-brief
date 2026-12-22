/* keys-map.js — خريطة اتجاهين بين مفاتيح البورتال ومفاتيح المزامنة.
   القاعدة: الأحدث وقتًا بيكسب، ووقت الكتابة بيتسجل في kmap-ts.
   المزامنة نفسها بتشيل مفاتيح khal-* للشيت؛ هنا بنخلّي كل جانب يشوف قيمة التاني. */
window.KMAP = (function () {
  'use strict';

  var TS_KEY = 'kmap-ts';
  var PAIRS = [
    ['kp-theme', 'khal-portal-theme'],
    ['kp-salary-cur', 'khal-cur'],
    ['homeCfg', 'homeCfg'],
    ['kp-per', 'khal-per'],
    ['kp-egp-manual', 'khal-egp']
  ];
  var WATCH = {};
  PAIRS.forEach(function (p) { WATCH[p[0]] = 1; WATCH[p[1]] = 1; });

  var proto = null, origSet = null, mirrorT = null, syncWait = null, pendingTouch = false;

  function now() { return Date.now(); }
  function lsget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function rawset(k, v) { try { origSet ? origSet.call(localStorage, k, v) : localStorage.setItem(k, v); } catch (e) {} }
  function tsmap() { try { return JSON.parse(lsget(TS_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function setts(m) { rawset(TS_KEY, JSON.stringify(m)); }
  function when(k, m) { m = m || tsmap(); return m[k] || 0; }

  function stamp(k, t) {
    var m = tsmap();
    m[k] = t || now();
    setts(m);
    return m[k];
  }

  /* المزامنة بتتحمّل بعدنا، فنستناها لو لسه ما وصلتش */
  function pushLater() {
    if (window.SYNC && SYNC.touch) { try { SYNC.touch(); } catch (e) {} return; }
    pendingTouch = true;
    if (syncWait) return;
    var n = 0;
    syncWait = setInterval(function () {
      if (window.SYNC && SYNC.touch) {
        clearInterval(syncWait); syncWait = null;
        if (pendingTouch) { pendingTouch = false; try { SYNC.touch(); } catch (e) {} }
      } else if (++n > 40) { clearInterval(syncWait); syncWait = null; }
    }, 250);
  }

  function wrap() {
    if (origSet) return;
    try {
      proto = Object.getPrototypeOf(localStorage);
      origSet = proto.setItem;
      proto.setItem = function (k, v) {
        origSet.call(this, k, v);
        if (WATCH[k]) {
          stamp(k, now());
          clearTimeout(mirrorT);
          mirrorT = setTimeout(function () { try { reconcile(); } catch (e) {} }, 120);
        }
      };
    } catch (e) { origSet = null; }
  }

  /* تزامن الاتجاهين. بيرجّع لستة المفاتيح اللي اتغيّرت فعليًا. */
  function reconcile() {
    wrap();
    var m = tsmap(), changed = [], pushed = false;

    PAIRS.forEach(function (p) {
      var a = p[0], b = p[1];
      if (a === b) return;
      var va = lsget(a), vb = lsget(b);
      if (va == null && vb == null) return;

      if (va === vb) {
        if (when(a, m) !== when(b, m)) {
          var t0 = Math.max(when(a, m), when(b, m)) || now();
          m[a] = t0; m[b] = t0;
        }
        return;
      }

      var win, lose, v, t;
      var ta = when(a, m), tb = when(b, m);
      if (ta > tb) { win = a; lose = b; v = va; t = ta; }
      else if (tb > ta) { win = b; lose = a; v = vb; t = tb; }
      else if (va != null && vb == null) { win = a; lose = b; v = va; t = ta || now(); }
      else if (vb != null && va == null) { win = b; lose = a; v = vb; t = tb || now(); }
      else { win = a; lose = b; v = va; t = now(); }   /* تعارض من غير وقت: البورتال هو اللي بيكسب */

      if (v == null) return;
      rawset(lose, v);
      m[lose] = t; m[win] = t;
      if (lose === b) pushed = true;                    /* اتكتب في جانب المزامنة */
      if (lose === a) changed.push(a);                  /* قيمة البورتال اتغيرت */
    });

    setts(m);
    if (pushed) pushLater();
    return changed;
  }

  function init() {
    wrap();
    reconcile();
    try {
      window.addEventListener('storage', function (e) {
        if (e && WATCH[e.key]) reconcile();
      });
    } catch (e) {}
    return true;
  }

  return {
    init: init,
    reconcile: reconcile,
    pairs: PAIRS,
    stamp: stamp,
    when: when,
    ready: true
  };
})();
