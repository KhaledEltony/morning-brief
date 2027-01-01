/* prices-core.js — shared data layer for the "Arkhas Feen" price app.
   Prices come live from the free Arkhas Feen API (no key):
   https://arkhasfeen.com/api/v1/search?q=...&limit=10
   Nothing here invents a number: every price carries its own checked time. */
(function (global) {
  var API = 'https://arkhasfeen.com/api/v1/search';
  var STORES_API = 'https://arkhasfeen.com/api/v1/stores';
  var TTL = 20 * 60 * 1000;          // keep a result for 20 minutes
  var NS = 'af-cache-v2';
  var REG = 'af-prods-v2';
  var SAVED = 'af-saved-v2';
  var RECENT = 'af-recent-v2';

  /* ---------- cache ---------- */
  var mem = {};
  function readAll() { try { return JSON.parse(localStorage.getItem(NS) || '{}'); } catch (e) { return {}; } }
  function writeAll(o) { try { localStorage.setItem(NS, JSON.stringify(o)); } catch (e) {} }
  function key(q, limit) { return limit + '|' + String(q).trim().toLowerCase(); }
  function fromCache(k) {
    if (mem[k]) return mem[k];
    var c = readAll()[k];
    if (c && Date.now() - c.t < TTL) { mem[k] = c.d; return c.d; }
    return null;
  }
  function toCache(k, d) {
    mem[k] = d;
    var c = readAll(); c[k] = { t: Date.now(), d: d };
    var keys = Object.keys(c);
    if (keys.length > 40) {
      keys.sort(function (a, b) { return c[a].t - c[b].t; });
      for (var i = 0; i < keys.length - 40; i++) delete c[keys[i]];
    }
    writeAll(c);
  }

  var inflight = {};
  function search(q, limit) {
    q = String(q == null ? '' : q).trim();
    limit = Math.min(10, Math.max(1, limit || 10));
    if (q.length < 2) return Promise.reject(new Error('Type at least 2 characters to search prices.'));
    var k = key(q, limit), hit = fromCache(k);
    if (hit) return Promise.resolve(hit);
    if (inflight[k]) return inflight[k];
    var url = API + '?limit=' + limit + '&q=' + encodeURIComponent(q);
    inflight[k] = fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (r.status === 429) throw new Error('The price service is rate-limiting right now (60 lookups a minute). Wait a minute, then try again.');
        if (!r.ok) throw new Error('Arkhas Feen did not answer (HTTP ' + r.status + ').');
        return r.json();
      })
      .then(function (j) {
        if (!j || !Array.isArray(j.products)) throw new Error('Arkhas Feen sent a reply we could not read.');
        toCache(k, j); remember(j.products); delete inflight[k]; return j;
      }, function (e) {
        delete inflight[k];
        throw (e && e.message ? e : new Error('Could not reach Arkhas Feen. Check the connection and try again.'));
      });
    return inflight[k];
  }

  function stores() {
    var k = 'stores|';
    var hit = fromCache(k); if (hit) return Promise.resolve(hit);
    return fetch(STORES_API, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { toCache(k, j); return j; });
  }

  /* ---------- formatting ---------- */
  function num(n) {
    if (n == null || isNaN(n)) return '—';
    return Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
  function egp(n) { return (n == null || isNaN(n)) ? '—' : 'EGP ' + num(n); }
  function agoMinutes(m) {
    if (m == null || isNaN(m)) return 'checked time not given';
    if (m < 1) return 'checked just now';
    if (m < 60) return 'checked ' + Math.round(m) + ' min ago';
    var h = m / 60;
    if (h < 24) return 'checked ' + Math.round(h) + ' h ago';
    var d = h / 24;
    if (d < 2) return 'checked yesterday';
    return 'checked ' + Math.round(d) + ' days ago';
  }
  function agoFrom(iso, minutesHint) {
    if (minutesHint != null && !isNaN(minutesHint)) return agoMinutes(minutesHint);
    var t = iso ? Date.parse(iso) : NaN;
    if (isNaN(t)) return 'checked time not given';
    return agoMinutes((Date.now() - t) / 60000);
  }
  function stamp(iso) {
    var t = iso ? Date.parse(iso) : NaN;
    if (isNaN(t)) return '—';
    var d = new Date(t);
    return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  }
  function dateOnly(iso) {
    var t = iso ? Date.parse(iso) : NaN;
    if (isNaN(t)) return '—';
    return new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- product helpers ---------- */
  function byPrice(a, b) { return (a.price_egp || 0) - (b.price_egp || 0); }
  function isIn(o) { return o && o.in_stock !== false; }
  function offers(p) { return (p && p.offers ? p.offers : []).slice(); }

  function stats(p) {
    var all = offers(p);
    var ins = all.filter(isIn).sort(byPrice);
    var outs = all.filter(function (o) { return !isIn(o); }).sort(byPrice);
    var storesIn = {};
    ins.forEach(function (o) { storesIn[o.store] = 1; });
    /* Arkhas Feen publishes its own "cheapest in stock" (the price with the phone tax paid).
       We headline that figure rather than the lowest row in the list, because the list can
       include listings the store itself marks as tax-not-paid. */
    var head = (p && p.cheapest_in_stock && p.cheapest_in_stock.price_egp != null) ? p.cheapest_in_stock : null;
    if (!head && ins.length) head = { price_egp: ins[0].price_egp, store: ins[0].store };
    var headOffer = null;
    if (head) {
      for (var i = 0; i < ins.length; i++) {
        if (ins[i].store === head.store && ins[i].price_egp === head.price_egp) { headOffer = ins[i]; break; }
      }
    }
    var cheapestRow = ins.length ? ins[0] : null;
    var maxIn = ins.length ? ins[ins.length - 1] : null;
    var cheaperThanHead = (cheapestRow && head && cheapestRow.price_egp < head.price_egp) ? cheapestRow : null;
    return {
      best: headOffer,
      head: head,
      cheapestRow: cheapestRow,
      cheaperThanHead: cheaperThanHead,
      worst: maxIn,
      cheapestOut: outs.length ? outs[0] : null,
      inStock: ins,
      outOfStock: outs,
      inStockStores: Object.keys(storesIn).length,
      offersShown: all.length,
      storeCount: p && p.store_count != null ? p.store_count : all.length,
      spread: (head && maxIn) ? (maxIn.price_egp - head.price_egp) : null,
      lastChecked: all.reduce(function (m, o) {
        var v = o.checked_minutes_ago;
        if (v == null) return m;
        return m == null || v < m ? v : m;
      }, null)
    };
  }

  function verdict(p, s) {
    var pc = (p && p.price_check) || null;
    var st = s || stats(p);
    var best = st.head ? st.head.price_egp : null;
    if (!pc || pc.typical_price_30d_egp == null || best == null) return null;
    var typical = pc.typical_price_30d_egp;
    var diff = best - typical;
    var pct = typical ? (diff / typical) * 100 : 0;
    var label = pc.label || (diff < -1 ? 'good' : diff > 1 ? 'high' : 'fair');
    if (label === 'low') label = 'good';
    var text = label === 'good' ? 'Good deal'
      : label === 'high' ? 'Above its usual price'
      : 'Around its usual price';
    return {
      label: label, text: text, typical: typical, lowest: pc.lowest_recorded_egp,
      diff: diff, pct: pct, historyDays: pc.history_days,
      saving: diff < 0 ? -diff : 0
    };
  }

  /* keep every product we have seen, so a detail page opens with its full offer list */
  function remember(list) {
    try {
      var reg = JSON.parse(localStorage.getItem(REG) || '{}');
      var n = 0;
      (list || []).forEach(function (p) {
        var key = p.model_code || p.name;
        if (!key) return;
        reg[key] = p; n++;
      });
      var keys = Object.keys(reg);
      if (keys.length > 220) {
        for (var i = 0; i < keys.length - 220; i++) delete reg[keys[i]];
      }
      localStorage.setItem(REG, JSON.stringify(reg));
    } catch (e) {}
  }
  function fromRegistry(key) {
    try {
      var reg = JSON.parse(localStorage.getItem(REG) || '{}');
      return reg[key] || null;
    } catch (e) { return null; }
  }

  function findProduct(modelCode) {
    var reg = fromRegistry(modelCode);
    if (reg) return reg;
    var c = readAll(), k;
    for (k in c) {
      var j = c[k] && c[k].d;
      if (!j || !j.products) continue;
      for (var i = 0; i < j.products.length; i++) {
        var pp = j.products[i];
        if (pp.model_code === modelCode || pp.name === modelCode) return pp;
      }
    }
    return null;
  }

  /* ---------- saved / recent ---------- */
  function readJSON(k, dflt) { try { return JSON.parse(localStorage.getItem(k) || dflt); } catch (e) { return JSON.parse(dflt); } }
  function saved() { return readJSON(SAVED, '[]'); }
  function isSaved(code) { return saved().some(function (x) { return x.code === code; }); }
  function toggleSaved(p) {
    var s = stats(p);
    var list = saved();
    var i = list.findIndex(function (x) { return x.code === p.model_code; });
    if (i >= 0) list.splice(i, 1);
    else list.unshift({
      code: p.model_code, name: p.name,
      price: s.best ? s.best.price_egp : null,
      store: s.best ? s.best.store : null,
      page: p.page_url || null, at: Date.now()
    });
    try { localStorage.setItem(SAVED, JSON.stringify(list.slice(0, 60))); } catch (e) {}
    return i < 0;
  }
  function recent() { return readJSON(RECENT, '[]'); }
  function pushRecent(q) {
    q = String(q || '').trim(); if (q.length < 2) return;
    var l = recent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); });
    l.unshift(q);
    try { localStorage.setItem(RECENT, JSON.stringify(l.slice(0, 8))); } catch (e) {}
  }

  /* ---------- categories ---------- */
  var CATS = [
    { id: 'iphone', name: 'iPhone', q: 'iphone', glyph: 'phone' },
    { id: 'infinix', name: 'Infinix', q: 'infinix', glyph: 'phone' },
    { id: 'realme', name: 'Realme', q: 'realme', glyph: 'phone' },
    { id: 'tv', name: 'TVs', q: 'تلفزيون', glyph: 'tv' },
    { id: 'ac', name: 'Air conditioners', q: 'تكييف', glyph: 'ac' },
    { id: 'fridge', name: 'Fridges', q: 'ثلاجة', glyph: 'fridge' },
    { id: 'washer', name: 'Washing machines', q: 'غسالة', glyph: 'washer' },
    { id: 'cooker', name: 'Cookers', q: 'بوتاجاز', glyph: 'cooker' },
    { id: 'microwave', name: 'Microwaves', q: 'ميكروويف', glyph: 'microwave' },
    { id: 'laptop', name: 'Laptops', q: 'لابتوب', glyph: 'laptop' },
    { id: 'tablet', name: 'Tablets', q: 'تابلت', glyph: 'tablet' },
    { id: 'watch', name: 'Smart watches', q: 'ساعة ذكية', glyph: 'watch' }
  ];

  var PATHS = {
    phone: '<rect x="7" y="2.6" width="10" height="18.8" rx="2.6"/><path d="M10.6 18.6h2.8"/>',
    tv: '<rect x="2.8" y="4.4" width="18.4" height="12" rx="2"/><path d="M8.4 20h7.2M12 16.4V20"/>',
    ac: '<rect x="2.8" y="5" width="18.4" height="7.4" rx="2"/><path d="M6.4 9h.02M9.6 9h.02M12.8 9h.02"/><path d="M7.6 15.4c0 2 -1.4 2.6 -1.4 4M12 15.4c0 2 -1.4 2.6 -1.4 4M16.4 15.4c0 2 -1.4 2.6 -1.4 4"/>',
    fridge: '<rect x="6" y="2.8" width="12" height="18.4" rx="2.4"/><path d="M6 9.4h12M9 6h.02M9 12.4h.02"/>',
    washer: '<rect x="4.4" y="2.8" width="15.2" height="18.4" rx="2.6"/><circle cx="12" cy="14.4" r="4.2"/><path d="M7.6 6.4h.02"/>',
    cooker: '<rect x="3.6" y="4" width="16.8" height="16.4" rx="2.2"/><circle cx="8.4" cy="9.4" r="1.6"/><circle cx="15.6" cy="9.4" r="1.6"/><path d="M3.6 14.2h16.8"/>',
    microwave: '<rect x="2.6" y="5.4" width="18.8" height="13.2" rx="2.2"/><rect x="5.6" y="8.4" width="9.6" height="7.2" rx="1.2"/><path d="M18.2 9.4h.02M18.2 12h.02M18.2 14.6h.02"/>',
    laptop: '<rect x="4.4" y="4.4" width="15.2" height="10.4" rx="1.8"/><path d="M2.4 18.4h19.2l-1.4-2.4H3.8Z"/>',
    tablet: '<rect x="4.4" y="2.8" width="15.2" height="18.4" rx="2.4"/><path d="M10.6 18.4h2.8"/>',
    watch: '<rect x="7" y="6.4" width="10" height="11.2" rx="3"/><path d="M9.4 6.4 10 2.8h4l.6 3.6M9.4 17.6 10 21.2h4l.6-3.6"/>',
    kettle: '<path d="M6.6 8.4h9.2l1.2 9.2a2 2 0 0 1-2 2.2H7.4a2 2 0 0 1-2-2.2Z"/><path d="M15.8 9.6l3-3.4M6.6 8.4 4.4 6.4"/>',
    tag: '<path d="M12.6 3.4H20v7.4l-9 9-7.4-7.4Z"/><path d="M16.6 7.4h.02"/>',
    search: '<circle cx="11" cy="11" r="6.6"/><path d="M16 16l4.4 4.4"/>',
    arrow: '<path d="M5 12h13M13 6.6 18.4 12 13 17.4"/>',
    star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-2.9-5.3 2.9 1.1-5.8L3.5 9.8l5.9-.8Z"/>',
    back: '<path d="M19 12H6M11 6.6 5.6 12 11 17.4"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3.2 2"/>'
  };
  function glyph(name, size) {
    var p = PATHS[name] || PATHS.tag;
    return '<svg viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) + '" fill="none" ' +
      'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  function catFor(q) {
    q = String(q || '').toLowerCase();
    for (var i = 0; i < CATS.length; i++) if (CATS[i].q.toLowerCase() === q) return CATS[i];
    return { id: 'search', name: 'Results', q: q, glyph: 'tag' };
  }

  /* ---------- router ---------- */
  function route() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!h || h === '/') return { view: 'home' };
    var m = h.match(/^\/q\/(.*)$/);
    if (m) return { view: 'search', q: decodeURIComponent(m[1]) };
    m = h.match(/^\/p\/(.*)$/);
    if (m) return { view: 'product', code: decodeURIComponent(m[1]) };
    if (h === '/saved') return { view: 'saved' };
    return { view: 'home' };
  }
  function go(hash) { if (('#' + hash) === location.hash) render(); else location.hash = hash; }
  function render() { if (typeof global.AF_RENDER === 'function') global.AF_RENDER(route()); }

  global.AF = {
    search: search, stores: stores, stats: stats, verdict: verdict, findProduct: findProduct,
    offers: offers, isIn: isIn, byPrice: byPrice,
    egp: egp, num: num, agoFrom: agoFrom, agoMinutes: agoMinutes, stamp: stamp, dateOnly: dateOnly, esc: esc,
    saved: saved, isSaved: isSaved, toggleSaved: toggleSaved, recent: recent, pushRecent: pushRecent,
    CATS: CATS, catFor: catFor, glyph: glyph,
    route: route, go: go, render: render,
    SAVED_KEY: SAVED
  };
  window.addEventListener('hashchange', render);
})(window);
