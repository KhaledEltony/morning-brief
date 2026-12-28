/* projects-map.js — خريطة المشاريع التفاعلية (خالد بورتال)
   البيانات من مشروع واحد: projects.json (التطبيقات الحية) + projects-map.json (الفروع والروابط).
   أي تغيير في projects.json يظهر هنا لوحده — مفيش رسم تاني. */
(function () {
  "use strict";

  var MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  var STATUS = { live: "شغال", paused: "متوقف", idea: "فكرة", cancelled: "ملغي" };
  var COLORS = { blue: "var(--blue)", orange: "var(--orange)", green: "var(--green)", purple: "var(--purple)",
                 teal: "var(--teal)", indigo: "#5e5ce6", pink: "#ff2d55", grey: "var(--grey)" };
  var G = { leafW: 202, leafH: 70, leafGap: 12, hubW: 178, hubH: 58, colGap: 54,
            centerW: 238, centerH: 112, groupGap: 44, pad: 46, arm: 58,
            kidW: 196, kidH: 62, kidGap: 9, kidCol: 46 };
  var MIN_S = 0.22, MAX_S = 3.2;

  var root = document.documentElement;
  var canvas = document.getElementById("canvas");
  var stage = document.getElementById("stage");
  var svg = document.getElementById("edges");
  var sheet = document.getElementById("sheet");
  // اللوحة لازم تكون ابن مباشر لـ body — أي transform على أب بيكسر position:fixed
  if (sheet && sheet.parentElement !== document.body) { try { document.body.appendChild(sheet); } catch (e) {} }
  // v8: اللوحة الجانبية اتلغت من التفاعل — التفاصيل بتتفتح على الخريطة نفسها
  if (sheet) { sheet.classList.remove("open"); sheet.setAttribute("aria-hidden", "true"); sheet.hidden = true; }

  var state = { branches: [], nodes: [], links: [], byId: {}, sel: null, q: "", branch: "all",
                linkMode: 1, s: 1, tx: 0, ty: 0, W: 0, H: 0, el: {} };

  /* ---------------- أدوات ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function normUrl(u) { return String(u || "").split("#")[0].replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase(); }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso.length <= 10 ? iso + "T12:00:00" : iso);
    if (isNaN(d.getTime())) return "";
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function fmtShort(iso) {
    if (!iso) return "";
    var d = new Date(iso.length <= 10 ? iso + "T12:00:00" : iso);
    if (isNaN(d.getTime())) return "";
    return d.getDate() + " " + MONTHS[d.getMonth()];
  }

  /* ---------------- الوضع الفاتح/الداكن ---------------- */
  var tBtn = document.getElementById("themeBtn"), tIcon = document.getElementById("themeIcon");
  var SUN = '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path>';
  var MOON = '<path d="M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a7 7 0 0 0 10.8 10.8z"></path>';
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    tIcon.innerHTML = (t === "dark") ? MOON : SUN;
    var m = document.querySelector("meta[name=theme-color]:not([media])");
    if (!m) { m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
    m.setAttribute("content", t === "dark" ? "#000000" : "#f5f5f7");
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem("kp-theme"); } catch (e) {}
  var sysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(savedTheme || (sysDark ? "dark" : "light"));
  tBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("kp-theme", next); } catch (e) {}
  });

  /* ---------------- رابط مباشر لأي تطبيق: ?app=APP-005 أو #app-5 ---------------- */
  function openFromUrl() {
    var nk = null;
    try { nk = new URLSearchParams(location.search).get("node"); } catch (e) {}
    if (nk && state.byId[nk]) {
      var target = state.byId[nk], chain = [], cur = target;
      while (cur && cur.parent) { chain.unshift(cur); cur = state.byId[cur.parent] || null; }
      if (cur) chain.unshift(cur);
      chain.forEach(function (x) { if (x.kids && x.kids.length) x.open = true; });
      layout(); render(); apply();
      if (measurePrompts()) { layout(); render(); apply(); }
      setTimeout(function () {
        toggleNode(target);
        var v = viewSize();
        var s = clamp(Math.max(state.s, 0.92), MIN_S, 1.2);
        var cx = target.x + target.w / 2, cy = target.y + target.h / 2;
        tween(s, v.w / 2 - cx * s, v.h / 2 - cy * s, 240);
      }, 140);
      return true;
    }
    var key = null;
    var m = location.search.match(/[?&]app=([^&]+)/);
    if (m) key = decodeURIComponent(m[1]);
    if (!key) { var h = location.hash.match(/^#app-([0-9A-Za-z-]+)$/); if (h) key = h[1]; }
    if (!key) return false;
    var nd = null;
    if (/^[0-9]+$/.test(key)) { var num = Number(key); state.nodes.forEach(function (n) { if (!nd && n.num === num) nd = n; }); }
    if (!nd) state.nodes.forEach(function (n) { if (!nd && (n.code === key || n.id === key)) nd = n; });
    if (!nd) return false;
    setTimeout(function () { openNode(nd); centerOn(nd); }, 80);
    return true;
  }

  /* ---------------- تحميل البيانات ---------------- */
  function load() {
    var t = "?t=" + Date.now();
    return Promise.all([
      fetch("apps-map-v16.json" + t, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("map"); return r.json(); }),
      fetch("projects.json" + t, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
    ]).then(function (res) {
      build(res[0], Array.isArray(res[1]) ? res[1] : []);
      openFromUrl();
    }).catch(function (err) {
      document.getElementById("hint").textContent = "مش قادر أحمّل بيانات الخريطة دلوقتي — جرّب زر التحديث.";
      document.getElementById("hint").classList.add("on");
      var eb = document.getElementById("errBox");
      if (eb) { eb.hidden = false; eb.textContent = "خطأ: " + (err && err.message ? err.message : err); }
      try { console.error(err); } catch (e) {}
    });
  }

  function build(map, projects) {
    var branches = (map.branches || []).map(function (b) {
      return { id: b.id, title: b.title, detail: b.detail || "", color: COLORS[b.color] || "var(--blue)",
               side: b.side === "L" ? "L" : "R", nodes: [] };
    });
    var byBranch = {};
    branches.forEach(function (b) { byBranch[b.id] = b; });

    var nodes = (map.nodes || []).map(function (n) {
      return { id: n.id, code: n.code || "", num: n.num || 0, short: n.short || n.name, branch: n.branch, name: n.name,
               detail: n.detail || "", url: n.url || "",
               gh: n.gh || "", updated: n.updated || "", status: n.status || "live", kind: n.kind || "",
               wait: n.wait || "", portal: false, prompts: n.prompts || [] };
    });

    // دمج تطبيقات البورتال (projects.json) — المصدر الحقيقي لحالة التطبيقات
    var byUrl = {};
    nodes.forEach(function (n) { if (n.url) byUrl[normUrl(n.url)] = n; });
    var fresh = [];
    var nextNum = Number(map.next) || 0;
    if (!nextNum) { nodes.forEach(function (n) { nextNum = Math.max(nextNum, Number(n.num) || 0); }); nextNum += 1; }
    projects.forEach(function (p, i) {
      if (!p || !p.url) return;
      var n = byUrl[normUrl(p.url)];
      if (n) {
        if (p.name) n.name = p.name;
        if (p.desc) n.detail = p.desc;
        if (p.status) n.status = p.status;
        if (p.wait) n.wait = p.wait;
        n.portal = true;
      } else {
        fresh.push({ id: "auto-" + i, num: nextNum++, short: p.name || "مشروع", branch: "auto", name: p.name || "مشروع", detail: p.desc || "",
                     url: p.url, gh: "", updated: "", status: p.status || "live",
                     kind: "تطبيق", wait: p.wait || "", portal: true });
      }
    });
    if (fresh.length) {
      var auto = { id: "auto", title: "مشاريع جديدة", detail: "ظهرت في البورتال ولسه مش متصنّفة", color: COLORS.blue,
                   side: "R", nodes: [] };
      branches.push(auto); byBranch.auto = auto;
      nodes = nodes.concat(fresh);
    }

    // عقد التفاصيل (kids) — كل عقدة يتيمه
    function normKids(list, parentId) {
      if (!Array.isArray(list)) return [];
      return list.map(function (k, i) {
        var id = k.id || (parentId + "-" + i);
        return { id: id, name: k.name || "تفصيلة", short: k.short || k.name || "تفصيلة",
                 detail: k.detail || "", kind: k.kind || "تفصيلة", status: k.status || "",
                 updated: k.updated || "", url: k.url || "", gh: "", num: 0, wait: "", ref: k.ref || "",
                 open: false, portal: false, kids: normKids(k.kids, id) };
      });
    }
    (map.nodes || []).forEach(function (src, i) {
      var n = nodes[i];
      if (n && src.kids) n.kids = normKids(src.kids, n.id);
    });

    // آخر فرع في كل تطبيق: عقدة «البروميت الأصلي» بنصه على الخريطة
    nodes.forEach(function (n) {
      var p0 = (n.prompts && n.prompts[0]) || null;
      var txt = p0 && p0.text ? p0.text : "";
      if (!n.kids) n.kids = [];
      n.kids.push({
        id: n.id + "-prompt", name: "البروميت الأصلي", short: "البروميت الأصلي",
        detail: "", kind: "بروميت", status: "", updated: "", url: n.url || "", gh: "", num: 0, wait: "",
        open: false, portal: false, kids: [], isPrompt: true,
        ptext: txt || "مش مسجّل", pdate: (p0 && p0.date) || "", psource: (p0 && p0.source) || "",
        appUrl: n.url || "", appCode: n.code || ""
      });
    });

    nodes.forEach(function (n) {
      var b = byBranch[n.branch];
      if (!b) { b = byBranch.auto || branches[0]; n.branch = b.id; }
      n.branchTitle = b.title; n.color = b.color;
      b.nodes.push(n);
    });
    state.branches = branches.filter(function (b) { return b.nodes.length; });
    state.nodes = nodes;
    state.links = (map.links || []).map(function (l) {
      return { from: l.from, to: l.to, label: l.label || "", type: l.type === "probable" ? "probable" : "confirmed" };
    }).filter(function (l) { return l.from !== l.to; });
    state.byId = {};
    nodes.forEach(function (n) { state.byId[n.id] = n; });
    function colorKids(n) {
      if (!n.kids) return;
      n.kids.forEach(function (k) { k.color = n.color; k.branchTitle = n.branchTitle; k.branch = n.branch; k.parent = n.id; colorKids(k); state.byId[k.id] = k; });
    }
    nodes.forEach(function (n) { if (n.kids) n.kids.forEach(function (k) { k.color = n.color; k.branchTitle = n.branchTitle; k.parent = n.id; colorKids(k); state.byId[k.id] = k; }); });
    // أكواد المراجع الثابتة: رقم التطبيق + مسار الفرع (5.3) من مسار العقدة في الداتا
    function assignRefs(list, prefix) {
      list.forEach(function (k, i) {
        if (!k.ref) k.ref = k.isPrompt ? (prefix + ".P") : (prefix + "." + (i + 1));
        if (k.kids && k.kids.length) assignRefs(k.kids, k.ref);
      });
    }
    nodes.forEach(function (n) {
      if (!n.ref) n.ref = String(n.num || "");
      if (n.kids && n.kids.length) assignRefs(n.kids, n.ref);
    });
    state.center = map.center || { title: "خالد", detail: "" };

    layout();
    render();
    buildChips();
    fitInitial();
    loadDates();
    stamp();
    initIntro();
    setTimeout(function () { if (!state.collapsed) document.getElementById("hint").classList.add("on"); }, 500);
    var hintEl = document.getElementById("hint");
    setTimeout(function () { hintEl.classList.remove("on"); }, 4000);
    var hideHint = function () { hintEl.classList.remove("on"); document.removeEventListener("pointerdown", hideHint, true); };
    document.addEventListener("pointerdown", hideHint, true);
  }

  /* ---------------- التخطيط ---------------- */
  function subH(n) {
    if (n.isPrompt) return n.open ? (n.mh || 150) : G.kidH;
    if (n.open && !(n.kids && n.kids.length) && n.mh) return n.mh;
    if (!n.open || !n.kids || !n.kids.length) return G.leafH;
    var t = 0;
    n.kids.forEach(function (k, i) { t += subH(k) + (i ? G.kidGap : 0); });
    return Math.max(G.leafH, t);
  }
  function walkAll(fn) {
    function rec(n, d) { fn(n, d); if (n.kids) n.kids.forEach(function (k) { rec(k, d + 1); }); }
    state.branches.forEach(function (b) { b.nodes.forEach(function (n) { rec(n, 0); }); });
  }

  function layout() {
    var sides = { R: [], L: [] };
    state.branches.forEach(function (b) { sides[b.side].push(b); });
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    function grow(x, y, w, h) {
      if (x < minX) minX = x; if (y < minY) minY = y;
      if (x + w > maxX) maxX = x + w; if (y + h > maxY) maxY = y + h;
    }
    function place(n, x, y, allotted, depth, side) {
      var vw = (typeof window !== "undefined" ? window.innerWidth : 1000);
      var pw = vw < 560 ? 246 : 300;
      var leafCard = n.open && !(n.kids && n.kids.length) && !n.isPrompt;
      var lw = vw < 560 ? 226 : 258;
      var w = depth === 0 ? G.leafW : (n.isPrompt && n.open ? pw : G.kidW);
      var h = depth === 0 ? G.leafH : (n.isPrompt && n.open ? (n.mh || 150) : G.kidH);
      if (leafCard) { w = lw; h = n.mh || (depth === 0 ? G.leafH : G.kidH); }
      n.x = x; n.y = y + (allotted - h) / 2; n.w = w; n.h = h; n.depth = depth; n.side = side;
      grow(n.x, n.y, w, h);
      if (!n.open || !n.kids || !n.kids.length) return;
      var total = 0;
      n.kids.forEach(function (k, i) { total += subH(k) + (i ? G.kidGap : 0); });
      var cy = y + (allotted - total) / 2;
      n.kids.forEach(function (k) {
        var al = subH(k);
        var kx = side === "R" ? x + w + G.kidCol : x - G.kidCol - G.kidW;
        place(k, kx, cy, al, depth + 1, side);
        cy += al + G.kidGap;
      });
    }

    ["R", "L"].forEach(function (side) {
      var list = sides[side];
      var total = 0;
      list.forEach(function (b, i) {
        var t = 0;
        b.nodes.forEach(function (nd, j) { t += subH(nd) + (j ? G.leafGap : 0); });
        b.gh = Math.max(t, G.hubH);
        total += b.gh + (i < list.length - 1 ? G.groupGap : 0);
      });
      var y = -total / 2;
      var hubX = side === "R" ? G.centerW / 2 + G.arm : -(G.centerW / 2 + G.arm + G.hubW);
      var leafX = side === "R" ? G.centerW / 2 + G.arm + G.hubW + G.colGap
                               : -(G.centerW / 2 + G.arm + G.hubW + G.colGap + G.leafW);
      list.forEach(function (b) {
        var t = 0;
        b.nodes.forEach(function (nd, j) { t += subH(nd) + (j ? G.leafGap : 0); });
        var cy = y + (b.gh - t) / 2;
        b.nodes.forEach(function (nd) {
          var al = subH(nd);
          place(nd, leafX, cy, al, 0, side);
          cy += al + G.leafGap;
        });
        b.x = hubX; b.y = y + (b.gh - G.hubH) / 2; b.w = G.hubW; b.h = G.hubH;
        grow(b.x, b.y, b.w, b.h);
        y += b.gh + G.groupGap;
      });
    });

    state.cx = 0; state.cy = 0;
    grow(-G.centerW / 2, -G.centerH / 2, G.centerW, G.centerH);

    var dx = -minX + G.pad, dy = -minY + G.pad;
    walkAll(function (n) { n.x += dx; n.y += dy; });
    state.branches.forEach(function (b) { b.x += dx; b.y += dy; });
    state.cx = -minX + G.pad; state.cy = -minY + G.pad;
    state.W = maxX - minX + G.pad * 2;
    state.H = maxY - minY + G.pad * 2;
    stage.style.width = state.W + "px";
    stage.style.height = state.H + "px";
    svg.setAttribute("width", state.W);
    svg.setAttribute("height", state.H);
    svg.setAttribute("viewBox", "0 0 " + state.W + " " + state.H);
  }

  /* ---------------- الرسم ---------------- */
  function edgePoint(r, tx, ty) {
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    var dx = tx - cx, dy = ty - cy;
    if (!dx && !dy) return [cx, cy];
    var sx = dx ? (r.w / 2) / Math.abs(dx) : 1e9;
    var sy = dy ? (r.h / 2) / Math.abs(dy) : 1e9;
    var k = Math.min(sx, sy);
    return [cx + dx * k, cy + dy * k];
  }
  function curve(a, b) {
    var p0 = edgePoint(a, b.x + b.w / 2, b.y + b.h / 2);
    var p1 = edgePoint(b, a.x + a.w / 2, a.y + a.h / 2);
    var mx = (p0[0] + p1[0]) / 2;
    return "M" + p0[0].toFixed(1) + "," + p0[1].toFixed(1) +
           " C" + mx.toFixed(1) + "," + p0[1].toFixed(1) + " " + mx.toFixed(1) + "," + p1[1].toFixed(1) +
           " " + p1[0].toFixed(1) + "," + p1[1].toFixed(1);
  }

  function promptEl(nd, depth) {
    var e = document.createElement("div");
    e.className = "node prompt" + (nd.open ? " popen" : "") + (nd.side === "L" ? " side-L" : " side-R");
    e.style.cssText = "left:" + nd.x + "px;top:" + nd.y + "px;width:" + nd.w + "px;height:" + nd.h + "px";
    e.style.setProperty("--c", nd.color || "var(--blue)");
    e.dataset.id = nd.id;
    e.setAttribute("role", "button");
    e.setAttribute("tabindex", "0");
    e.innerHTML = '<div class="phead"><b class="ref big">' + esc(nd.ref || "") + "</b><span>البروميت الأصلي</span>" +
      (nd.pdate ? '<b>' + esc(nd.pdate) + (nd.psource ? " · " + esc(nd.psource) : "") + "</b>" : "") +
      '<button class="pcopy" type="button">نسخ</button></div>' +
      '<div class="ptx">' + esc(nd.ptext) + "</div>" +
            (nd.appUrl ? '<a class="pgo" href="' + esc(nd.appUrl) + '" target="_blank" rel="noopener">افتح التطبيق \u2039</a>'
                 : '<span class="pnolink">مفيش لينك</span>');
    var rl2 = document.createElement("div");
    rl2.className = "refline"; rl2.textContent = refLine(nd);
    e.appendChild(rl2);
    var refBtn = document.createElement("button");
    refBtn.type = "button";
    refBtn.className = "refcopy";
    refBtn.textContent = "انسخ المرجع";
    refBtn.addEventListener("click", function (ev) { ev.stopPropagation(); ev.preventDefault(); copyRef(nd, refBtn); });
    e.appendChild(refBtn);
    e.addEventListener("click", function (ev) {
      if (ev.target.closest(".pcopy") || ev.target.closest(".pgo") || ev.target.closest(".refcopy")) return;
      ev.stopPropagation(); ev.preventDefault();
      if (Date.now() - lastPointerTap < 700) return;   // الفتح حصل من pointerup
      if (dragMoved > 9) return;
      toggleNode(nd);
    });
    var cp = e.querySelector(".pcopy");
    cp.addEventListener("click", function (ev) {
      ev.stopPropagation(); ev.preventDefault();
      var txt = nd.ptext;
      var done = function (ok) { cp.textContent = ok ? "اتنسخ ✓" : "تعذّر النسخ"; setTimeout(function () { cp.textContent = "نسخ"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); });
      } else {
        try {
          var ta = document.createElement("textarea");
          ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          var ok = document.execCommand("copy"); ta.remove(); done(ok);
        } catch (err) { done(false); }
      }
    });
    e.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      ev.preventDefault(); toggleNode(nd);
    });
    state.el[nd.id] = e;
    return e;
  }

  function nodeEl(nd, depth) {
    if (nd.isPrompt) return promptEl(nd, depth);
    var e = document.createElement("div");
    e.className = "node " + (depth === 0 ? "leaf" : depth === 1 ? "kid" : "gk") + (nd.side === "L" ? " side-L" : " side-R");
    e.style.cssText = "left:" + nd.x + "px;top:" + nd.y + "px;width:" + nd.w + "px;height:" + nd.h + "px";
    e.style.setProperty("--c", nd.color);
    e.dataset.id = nd.id;
    e.setAttribute("role", "button");
    e.setAttribute("tabindex", "0");
    var num = nd.num ? '<b class="num">' + nd.num + "</b>" : "";
    var car = "";
    var isEnd = !(nd.kids && nd.kids.length);
    if (isEnd) e.classList.add("endleaf");
    var leafOpen = isEnd && nd.open && !nd.isPrompt;
    if (isEnd && nd.open) {
      e.classList.add("leafcard");
      e.innerHTML = '<div class="lchead"><b class="ref big">' + esc(nd.ref || "") + "</b><span>" + esc(nd.name) + "</span>" +
        (nd.updated ? "<b>" + esc(fmtDate(nd.updated)) + "</b>" : "") + "</div>" +
        '<div class="lctx">' + esc(nd.detail || "مش مسجّل") + "</div>" +
        "";
      var rl = document.createElement("div");
      rl.className = "refline"; rl.textContent = refLine(nd);
      e.appendChild(rl);
      var rb = document.createElement("button");
      rb.type = "button"; rb.className = "refcopy"; rb.textContent = "انسخ المرجع";
      rb.addEventListener("click", function (ev) { ev.stopPropagation(); ev.preventDefault(); copyRef(nd, rb); });
      e.appendChild(rb);
    } else {
      var refB = (nd.ref && String(nd.ref) !== String(nd.num || "")) ? '<b class="ref">' + esc(nd.ref) + "</b>" : "";
      e.innerHTML = '<div class="nm">' + num + refB + "<span>" + esc(nd.name) + "</span>" + car + "</div>" +
        (nd.detail ? '<div class="dt">' + esc(nd.detail) + "</div>" : "") +
        '<div class="dtx" data-date></div>';
    }
    if (leafOpen) {
      // الكارت مفتوح: مفيش طبقة زر فوقه عشان أزرار «انسخ المرجع» والنص تشتغل
      e.addEventListener("click", function (ev) {
        if (ev.target.closest(".refcopy")) return;
        ev.stopPropagation(); ev.preventDefault();
        if (Date.now() - lastPointerTap < 700) return;
        if (dragMoved > 9) return;
        toggleNode(nd);
      });
    } else {
      var nb = document.createElement("button");
      nb.type = "button";
      nb.className = "nodebtn";
      nb.setAttribute("aria-label", "فتح تفاصيل " + nd.name);
      nb.dataset.app = String(nd.code || nd.num || nd.id);
      nb.addEventListener("click", function (ev) {
        ev.stopPropagation(); ev.preventDefault();
        if (Date.now() - lastPointerTap < 700) return;   // الفتح حصل من pointerup — ما نكررش
        if (dragMoved > 9) return;
        toggleNode(nd);
      });
      e.appendChild(nb);
    }
    nd.el = e;
    state.el[nd.id] = e;
    return e;
  }

  function render() {
    Object.keys(state.el).forEach(function (k) { var e = state.el[k]; if (e && e.parentNode) e.parentNode.removeChild(e); });
    state.el = {};
    // الفروع والمركز بيترسموا من جديد مع كل توسيع — لازم نشيل القديم الأول
    state.branches.forEach(function (b) { if (b.el && b.el.parentNode) { b.el.parentNode.removeChild(b.el); } b.el = null; });
    var oldCenter = document.getElementById("centerNode");
    if (oldCenter && oldCenter.parentNode) oldCenter.parentNode.removeChild(oldCenter);
    var frag = document.createDocumentFragment();
    var links = [];
    function walk(n, parent, depth) {
      frag.appendChild(nodeEl(n, depth));
      if (parent) links.push({ a: parent, b: n, color: n.color, w: depth === 0 ? 2 : 1.6, op: depth === 0 ? 0.42 : 0.36 });
      if (n.open && n.kids) n.kids.forEach(function (k) { walk(k, n, depth + 1); });
    }
    state.branches.forEach(function (b) {
      var h = document.createElement("div");
      h.className = "node hub" + (b.side === "L" ? " side-L" : " side-R");
      h.style.cssText = "left:" + b.x + "px;top:" + b.y + "px;width:" + b.w + "px;height:" + b.h + "px";
      h.style.setProperty("--c", b.color);
      h.setAttribute("role", "button");
      h.setAttribute("tabindex", "0");
      h.innerHTML = '<div class="nm">' + esc(b.title) + "</div>" + (b.detail ? '<div class="dt">' + esc(b.detail) + "</div>" : "");
      h.addEventListener("click", function (ev) { ev.stopPropagation(); if (dragMoved > 9) return; pickBranch(b); });
      b.el = h; frag.appendChild(h);
      b.nodes.forEach(function (nd) { walk(nd, null, 0); });
    });
    var c = document.createElement("div");
    c.className = "node center";
    c.id = "centerNode";
    c.addEventListener("click", function (ev) { ev.stopPropagation(); if (state.collapsed) explodeAll(); });
    c.style.cssText = "left:" + (state.cx - G.centerW / 2) + "px;top:" + (state.cy - G.centerH / 2) + "px;width:" + G.centerW + "px;height:" + G.centerH + "px";
    c.innerHTML = '<div class="nm">' + esc(state.center.title) + "</div>" + (state.center.detail ? '<div class="dt">' + esc(state.center.detail) + "</div>" : "");
    frag.appendChild(c);
    stage.appendChild(frag);
    paintDates();

    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var paths = [];
    state.branches.forEach(function (b) {
      paths.push({ d: curve({ x: state.cx - G.centerW / 2, y: state.cy - G.centerH / 2, w: G.centerW, h: G.centerH }, b),
                   color: b.color, cls: "eb", w: 2, op: 0.32 });
      b.nodes.forEach(function (nd) {
        paths.push({ d: curve(b, nd), color: b.color, cls: "eb", w: 2, op: 0.3 });
      });
    });
    links.forEach(function (l) {
      paths.push({ d: curve(l.a, l.b), color: l.color, cls: "eb", w: l.w, op: l.op });
    });
    state.links.forEach(function (l) {
      var a = state.byId[l.from], b = state.byId[l.to];
      if (!a || !b) return;
      l.d = curve(a, b);
      paths.push({ d: l.d, color: "var(--grey)", cls: "ex" + (l.type === "probable" ? " probable" : ""), link: l, w: 1.4, op: 0.12 });
    });
    paths.forEach(function (p) {
      var el = document.createElementNS("http://www.w3.org/2000/svg", "path");
      el.setAttribute("d", p.d);
      el.setAttribute("class", p.cls);
      el.setAttribute("stroke-width", p.w || 2);
      if (p.op != null) el.style.opacity = p.op;
      el.style.color = p.color;
      if (p.link) { el.dataset.from = p.link.from; el.dataset.to = p.link.to; p.link.el = el; }
      svg.appendChild(el);
    });
    state.links.forEach(function (l) {
      if (!l.d) return;
      var t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      var a = state.byId[l.from], b = state.byId[l.to];
      var x = (a.x + a.w / 2 + b.x + b.w / 2) / 2, y = (a.y + a.h / 2 + b.y + b.h / 2) / 2;
      t.setAttribute("x", x.toFixed(1)); t.setAttribute("y", (y - 5).toFixed(1));
      t.setAttribute("text-anchor", "middle");
      t.textContent = l.label;
      t.dataset.from = l.from; t.dataset.to = l.to;
      l.txt = t;
      svg.appendChild(t);
    });
    applyLinksMode();
    if (state.selId && state.el[state.selId]) state.el[state.selId].classList.add("sel");
    dimPass();
  }

  function paintDates() {
    walkAll(function (n) {
      if (!n.el) return;
      var box = n.el.querySelector("[data-date]");
      if (!box) return;
      var d = n.live || n.updated;
      box.textContent = d ? fmtShort(d) : "";
    });
  }
  /* ---------------- الحركة والزووم ---------------- */
  function apply() {
    stage.style.transform = "translate(" + state.tx.toFixed(2) + "px," + state.ty.toFixed(2) + "px) scale(" + state.s.toFixed(4) + ")";
  }
  function viewSize() {
    var r = canvas.getBoundingClientRect();
    return { w: r.width, h: r.height };
  }
  function usable() {
    var v = viewSize(), sx = 0, sy = 0;
    if (sheet.classList.contains("open")) {
      if (v.w >= 900) sx = 368; else sy = Math.min(v.h * 0.62, 460);
    }
    return { w: v.w - sx, h: v.h - sy, cx: (v.w - sx) / 2, cy: (v.h - sy) / 2 };
  }
  function tween(toS, toX, toY, ms) {
    var s0 = state.s, x0 = state.tx, y0 = state.ty, t0 = null;
    if (ms === 0 || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      state.s = toS; state.tx = toX; state.ty = toY; apply(); return;
    }
    var done = false;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      state.s = s0 + (toS - s0) * e;
      state.tx = x0 + (toX - x0) * e;
      state.ty = y0 + (toY - y0) * e;
      apply();
      if (k < 1) requestAnimationFrame(step); else done = true;
    }
    requestAnimationFrame(step);
    setTimeout(function () {
      if (done) return;
      done = true;
      state.s = toS; state.tx = toX; state.ty = toY; apply();
    }, ms + 140);
  }
  function fitAll(ms) {
    var v = viewSize();
    var s = Math.min(v.w / state.W, v.h / state.H) * 0.96;
    s = clamp(s, MIN_S, MAX_S);
    tween(s, (v.w - state.W * s) / 2, (v.h - state.H * s) / 2, ms == null ? 260 : ms);
  }
  function fitInitial() {
    var v = viewSize();
    var fit = Math.min(v.w / state.W, v.h / state.H) * 0.96;
    var forced = 0;
    try { forced = parseFloat(new URLSearchParams(location.search).get("z")) || 0; } catch (e) {}
    var s;
    if (forced) s = clamp(forced, MIN_S, MAX_S);
    else if (v.w >= 700) s = clamp(Math.max(fit * 1.9, 0.55), MIN_S, 0.8);
    else s = clamp(fit * 0.94, MIN_S, 1);
    tween(s, v.w / 2 - state.cx * s, v.h / 2 - state.cy * s, 0);
    var open = "";
    try { open = new URLSearchParams(location.search).get("open") || ""; } catch (e) {}
    if (open && state.byId[open]) setTimeout(function () { openNode(state.byId[open]); centerOn(state.byId[open]); }, 120);
  }
  function zoomAt(newS, clientX, clientY, ms) {
    newS = clamp(newS, MIN_S, MAX_S);
    var r = canvas.getBoundingClientRect();
    var px = clientX - r.left, py = clientY - r.top;
    var k = newS / state.s;
    tween(newS, px - (px - state.tx) * k, py - (py - state.ty) * k, ms == null ? 0 : ms);
  }
  function centerOn(nd, ms) {
    var u = usable();
    var s = state.s < 0.55 ? 0.75 : state.s;
    var x = nd.x + nd.w / 2, y = nd.y + nd.h / 2;
    tween(s, u.cx - x * s, u.cy - y * s, ms == null ? 300 : ms);
  }
  function fitRect(x, y, w, h, ms) {
    var u = usable();
    var s = clamp(Math.min(u.w / w, u.h / h) * 0.9, 0.45, 1.15);
    tween(s, u.cx - (x + w / 2) * s, u.cy - (y + h / 2) * s, ms == null ? 320 : ms);
  }

  /* ---------------- السحب واللمس ---------------- */
  var pts = new Map(), panning = false, dragMoved = 0, tapEl = null, pinch = null, lastPointerTap = 0;
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  canvas.addEventListener("pointerdown", function (e) {
    if (e.target.closest("#zoomctl,#legend,#hint,#sheet")) return;
    // أزرار ونصوص الكروت مش جزء من سحب/دوس الخريطة
    if (e.target.closest(".refcopy,.pcopy,.pgo,.refline,input,textarea,a")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      panning = true; dragMoved = 0; tapEl = e.target.closest(".node");
      canvas.classList.add("drag");
    } else if (pts.size === 2) {
      panning = false; tapEl = null;
      var p = Array.from(pts.values());
      pinch = { d: dist(p[0], p[1]), s: state.s };
    }
  });

  canvas.addEventListener("pointermove", function (e) {
    if (!pts.has(e.pointerId)) return;
    var prev = pts.get(e.pointerId);
    var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1 && panning) {
      dragMoved += Math.abs(dx) + Math.abs(dy);
      state.tx += dx; state.ty += dy; apply();
    } else if (pts.size === 2 && pinch) {
      var p = Array.from(pts.values());
      var d = dist(p[0], p[1]);
      if (pinch.d > 0) {
        var m = mid(p[0], p[1]);
        zoomAt(pinch.s * (d / pinch.d), m.x, m.y, 0);
      }
    }
  });

  function endPointer(e) {
    if (!pts.has(e.pointerId)) return;
    var wasSingle = pts.size === 1;
    pts.delete(e.pointerId);
    if (pts.size === 0) {
      canvas.classList.remove("drag");
      // الفتح بيحصل هنا من pointerup (بيشتغل بالماوس واللمس)، والـclick محمي بـlastPointerTap
      if (wasSingle && panning && dragMoved < 9) {
        if (tapEl) {
          var nd = state.byId[tapEl.dataset.id];
          if (nd) { lastPointerTap = Date.now(); toggleNode(nd); }
        } else { closeSheet(); }
      }
      panning = false; tapEl = null; pinch = null;
    } else if (pts.size === 1) {
      var p = Array.from(pts.values())[0];
      pts.set(Array.from(pts.keys())[0], { x: p.x, y: p.y });
      panning = true; pinch = null; dragMoved = 0; tapEl = null;
    }
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  canvas.addEventListener("wheel", function (e) {
    e.preventDefault();
    zoomAt(state.s * Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY, 0);
  }, { passive: false });

  canvas.addEventListener("dblclick", function (e) {
    zoomAt(state.s * 1.6, e.clientX, e.clientY, 220);
  });

  document.getElementById("zin").addEventListener("click", function () {
    var r = canvas.getBoundingClientRect();
    zoomAt(state.s * 1.3, r.left + r.width / 2, r.top + r.height / 2, 180);
  });
  document.getElementById("zout").addEventListener("click", function () {
    var r = canvas.getBoundingClientRect();
    zoomAt(state.s / 1.3, r.left + r.width / 2, r.top + r.height / 2, 180);
  });
  document.getElementById("zfit").addEventListener("click", function () { setBranch("all"); fitAll(); });

  /* ---------------- الفلاتر والبحث ---------------- */
  var chipsEl = document.getElementById("chips");
  function buildChips() {
    chipsEl.innerHTML = "";
    var all = document.createElement("button");
    all.type = "button"; all.className = "chip on"; all.dataset.b = "all";
    all.textContent = "الكل · " + state.nodes.length;
    chipsEl.appendChild(all);
    state.branches.forEach(function (b) {
      var c = document.createElement("button");
      c.type = "button"; c.className = "chip"; c.dataset.b = b.id;
      c.innerHTML = '<i style="background:' + b.color + '"></i><span>' + esc(b.title) + " · " + b.nodes.length + "</span>";
      chipsEl.appendChild(c);
    });
    chipsEl.addEventListener("click", function (e) {
      var c = e.target.closest(".chip");
      if (!c) return;
      setBranch(c.dataset.b);
    });
  }
  function setBranch(id) {
    state.branch = id;
    Array.prototype.forEach.call(chipsEl.children, function (c) { c.classList.toggle("on", c.dataset.b === id); });
    applyFilter();
    if (id !== "all") {
      var b = state.branches.filter(function (x) { return x.id === id; })[0];
      if (b) {
        var x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
        b.nodes.forEach(function (n) {
          x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y);
          x1 = Math.max(x1, n.x + n.w); y1 = Math.max(y1, n.y + n.h);
        });
        fitRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
      }
    } else { fitAll(); }
  }
  function pickBranch(b) { setBranch(b.id); }

  var qEl = document.getElementById("q"), qClear = document.getElementById("qclear");
  function dimPass() {
    var q = state.q.toLowerCase();
    var hits = [];
    walkAll(function (n) {
      var inBranch = state.branch === "all" || n.branch === state.branch;
      var hay = (n.name + " " + (n.short || "") + " " + n.detail + " " + (n.branchTitle || "") + " " + (n.kind || "") + " " + (n.num || "")).toLowerCase();
      var match = !q || (/^\d+$/.test(q) ? (n.num ? String(n.num) === q : false) : hay.indexOf(q) >= 0);
      var on = inBranch && match;
      if (n.el) {
        n.el.classList.toggle("dim", !on);
        n.el.classList.toggle("hit", !!q && on);
      }
      if (on && q) hits.push(n);
    });
    state.branches.forEach(function (b) {
      var on = state.branch === "all" || b.id === state.branch;
      if (b.el) b.el.classList.toggle("dim", !on);
    });
    state.links.forEach(function (l) {
      var a = state.byId[l.from], b = state.byId[l.to];
      if (!a || !b || !l.el) return;
      var on = !a.el.classList.contains("dim") && !b.el.classList.contains("dim");
      l.el.style.opacity = on ? "" : "0.04";
      if (l.txt) l.txt.style.display = on ? "" : "none";
    });
    qClear.classList.toggle("on", !!state.q);
    return hits;
  }
  function applyFilter() {
    if (state.q) {
      var opened = false;
      walkAll(function (n) {
        if (!n.parent || !n.el) return;
        var hay = (n.name + " " + (n.short || "") + " " + n.detail + " " + (n.kind || "")).toLowerCase();
        var q = state.q.toLowerCase();
        var match = /^\d+$/.test(q) ? false : hay.indexOf(q) >= 0;
        if (!match) return;
        var p = state.byId[n.parent];
        while (p) {
          if (!p.open) { p.open = true; opened = true; }
          p = p.parent ? state.byId[p.parent] : null;
        }
      });
      if (opened) { layout(); render(); }
    }
    return dimPass();
  }
  qEl.addEventListener("input", function () {
    state.q = this.value.trim().replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).trim();
    applyFilter();
  });
  qClear.addEventListener("click", function () { qEl.value = ""; state.q = ""; applyFilter(); qEl.focus(); });
  qEl.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var hits = applyFilter();
    if (hits.length) { openNode(hits[0]); centerOn(hits[0]); }
  });

  var linkBtn = document.getElementById("linksBtn"), linkTxt = document.getElementById("linksTxt");
  function applyLinksMode() {
    var modes = [0, 1, 2];
    linkTxt.textContent = ["الروابط: مخفية", "الروابط: باهتة", "الروابط: واضحة"][state.linkMode];
    state.links.forEach(function (l) {
      if (!l.el) return;
      if (state.linkMode === 0) { l.el.style.display = "none"; if (l.txt) l.txt.style.display = "none"; }
      else {
        l.el.style.display = "";
        l.el.style.opacity = state.linkMode === 2 ? "0.55" : "";
      }
    });
    if (state.linkMode === 2) state.links.forEach(function (l) { if (l.txt) l.txt.style.display = ""; });
  }
  linkBtn.addEventListener("click", function () {
    state.linkMode = (state.linkMode + 1) % 3;
    applyLinksMode();
    if (state.sel) highlightLinks(state.sel);
  });

  /* ---------------- لوحة التفاصيل ---------------- */
  var shKind = document.getElementById("shKind"), shBranch = document.getElementById("shBranch"),
      shNum = document.getElementById("shNum"),
      shName = document.getElementById("shName"), shDesc = document.getElementById("shDesc"),
      shMeta = document.getElementById("shMeta"), shUpd = document.getElementById("shUpd"),
      shStateRow = document.getElementById("shStateRow"), shState = document.getElementById("shState"),
      shGo = document.getElementById("shGo"), shRel = document.getElementById("shRel"),
      shRelList = document.getElementById("shRelList");

  function highlightLinks(nd) {
    state.links.forEach(function (l) {
      var on = l.from === nd.id || l.to === nd.id;
      if (l.el) l.el.classList.toggle("hl", on);
      if (l.txt) { l.txt.classList.toggle("hl", on); if (state.linkMode !== 0) l.txt.style.display = ""; }
    });
  }
  function clearHL() {
    state.links.forEach(function (l) {
      if (l.el) l.el.classList.remove("hl");
      if (l.txt) { l.txt.classList.remove("hl"); if (state.linkMode !== 2) l.txt.style.display = "none"; }
    });
  }

  function copyText(txt, btn) {
    function done(ok) { if (btn) btn.textContent = ok ? "تم النسخ" : "مش قادر"; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt;
        ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        ta.remove();
        done(ok);
      } catch (e) { done(false); }
    }
  }

  function nodeUrl(nd) {
    return location.origin + location.pathname + "?node=" + encodeURIComponent(nd.id);
  }
  function refLine(nd) {
    return (nd.ref ? nd.ref + " \u00b7 " : "") + (nd.name || "") + " \u2014 " + nodeUrl(nd);
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0.01;height:1px;width:1px;padding:0;border:0;";
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      ta.parentNode.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function showCopyFallback(anchor, text) {
    var old = document.getElementById("copyFallback");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement("div");
    box.id = "copyFallback";
    box.className = "copybox";
    var inp = document.createElement("input");
    inp.type = "text"; inp.value = text; inp.readOnly = true;
    inp.setAttribute("dir", "ltr");
    var tip = document.createElement("p");
    tip.textContent = "اضغط مطوّلاً على النص وانسخه";
    box.appendChild(inp); box.appendChild(tip);
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
    setTimeout(function () { try { inp.focus(); inp.select(); inp.setSelectionRange(0, text.length); } catch (e) {} }, 30);
  }
  function copyRef(nd, btn) {
    var line = refLine(nd);
    var settled = false;
    var finish = function (ok, how) {
      if (settled) return;
      settled = true;
      btn.dataset.lastCopy = ok ? how : "failed";
      btn.textContent = ok ? "اتنسخ \u2713" : "انسخ يدوي \u2193";
      if (!ok) showCopyFallback(btn, line);
      setTimeout(function () { btn.textContent = "انسخ المرجع"; }, 2000);
    };
    // 1) المسار القديم بشكل متزامن جوه نفس اللمسة (iOS)
    var legacyOk = legacyCopy(line);
    // 2) Clipboard API كأولوية لو موجود
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(line).then(function () { finish(true, "clipboard"); },
        function () { finish(legacyOk, legacyOk ? "legacy" : "failed"); });
    } else {
      finish(legacyOk, legacyOk ? "legacy" : "failed");
    }
  }

  function toggleNode(nd) {
    if (!nd) return;
    state.sel = nd; state.selId = nd.id;
    nd.open = !nd.open;
    layout(); render(); apply();
    // نقيس الطول الحقيقي لنص البروميت بعد الرسم ونعيد التخطيط لو اتغير
    if (measurePrompts()) { layout(); render(); apply(); }
    fitSubtree(nd);
  }
  function measurePrompts() {
    var changed = false;
    walkAll(function (n) {
      if (!n.open) return;
      if (!(n.isPrompt || !(n.kids && n.kids.length))) return;
      var el = state.el[n.id];
      if (!el) return;
      var h = Math.ceil(el.offsetHeight || 0);
      if (h > 0 && Math.abs(h - (n.mh || 0)) > 2) { n.mh = h; changed = true; }
    });
    return changed;
  }
  function subtreeBounds(nd) {
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    (function rec(n) {
      minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w); maxY = Math.max(maxY, n.y + n.h);
      if (n.open && n.kids) n.kids.forEach(rec);
    })(nd);
    return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
  }
  function fitSubtree(nd) {
    var b = subtreeBounds(nd), pad = 46;
    fitRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, 240);
  }

  function playIntro() {
    var els = [];
    walkAll(function (n) { if (n.el) els.push(n); });
    var maxD = 1;
    els.forEach(function (n) {
      var dx = (n.x + n.w / 2) - state.cx, dy = (n.y + n.h / 2) - state.cy;
      n._d = Math.sqrt(dx * dx + dy * dy);
      if (n._d > maxD) maxD = n._d;
    });
    els.forEach(function (n) {
      n.el.style.animationDelay = (n._d / maxD * 0.38).toFixed(2) + "s";
      n.el.classList.remove("pop");
      void n.el.offsetWidth;
      n.el.classList.add("pop");
    });
    setTimeout(function () { els.forEach(function (n) { n.el.style.animationDelay = ""; }); }, 1400);
  }

  function openNode(nd) {
    if (!nd) return;
    if (!nd.open) { toggleNode(nd); return; }
    fitSubtree(nd);
  }
  function fillSheet(nd) {
    state.sel = nd;
    state.selId = nd.id;
    Object.keys(state.el).forEach(function (k) { state.el[k].classList.toggle("sel", k === nd.id); });
    shKind.textContent = nd.kind || "مشروع";
    shBranch.style.setProperty("--c", nd.color);
    shBranch.querySelector("span").textContent = nd.branchTitle;
    shNum.innerHTML = "رقم <b>" + (nd.num || "—") + "</b> · " + esc(nd.short || nd.name);
    shName.textContent = nd.name;
    shDesc.textContent = nd.detail || "—";
    shMeta.innerHTML = '<span class="pill2 ' + esc(nd.status) + '">' + esc(STATUS[nd.status] || "شغال") + "</span>" +
      (nd.portal ? '<span class="pill2">من البورتال</span>' : "");
    var d = nd.live || nd.updated;
    shUpd.textContent = d ? fmtDate(d) : "—";
    if (nd.wait) {
      shStateRow.hidden = false;
      shStateRow.querySelector("b").textContent = /^شغال/.test(nd.wait) ? "الحالة" : "واقف على";
      shState.textContent = nd.wait;
    } else { shStateRow.hidden = true; }
    if (nd.url) { shGo.hidden = false; shGo.href = nd.url; }
    else { shGo.hidden = true; shGo.removeAttribute("href"); }
    var rel = state.links.filter(function (l) { return l.from === nd.id || l.to === nd.id; });
    shRelList.innerHTML = "";
    var head = shRel.querySelector("h3");
    if (nd.kids && nd.kids.length) {
      head.textContent = "التفاصيل جواه · " + nd.kids.length;
      nd.kids.forEach(function (k) {
        var kb = document.createElement("button");
        kb.type = "button";
        kb.style.setProperty("--c", nd.color);
        kb.innerHTML = "<i></i><span>" + esc(k.name) + '</span><span class="lb">' +
          esc((k.kids && k.kids.length) ? k.kids.length + " عناصر" : (k.kind || "")) + "</span>";
        kb.addEventListener("click", function () { openNode(k); centerOn(k); });
        shRelList.appendChild(kb);
      });
      if (nd.open) {
        var cb = document.createElement("button");
        cb.type = "button";
        cb.style.setProperty("--c", "var(--grey)");
        cb.innerHTML = "<i></i><span>طي الفروع</span>";
        cb.addEventListener("click", function () {
          nd.open = false;
          layout(); render();
          openNode(nd);
          centerOn(nd);
        });
        shRelList.appendChild(cb);
      }
    } else if (rel.length) {
      head.textContent = "مرتبط بـ";
    }
    rel.forEach(function (l) {
      var other = state.byId[l.from === nd.id ? l.to : l.from];
      if (!other) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.style.setProperty("--c", other.color);
      btn.innerHTML = "<i></i><span>" + esc(other.name) + '</span><span class="lb">' +
        esc(l.type === "probable" ? (l.label || "احتمال") : (l.label || "رابط مؤكد")) + "</span>";
      btn.addEventListener("click", function () { openNode(other); centerOn(other); });
      shRelList.appendChild(btn);
    });
    shRel.hidden = !rel.length && !(nd.kids && nd.kids.length);

    // البروميت الأصلي
    var pl = document.getElementById("shPromptList");
    pl.innerHTML = "";
    var pr = nd.prompts || [];
    if (pr.length) {
      pr.forEach(function (x) {
        var w = document.createElement("div");
        w.className = "pm";
        w.innerHTML = '<div class="ptx">\u00ab' + esc(x.text) + '\u00bb</div><div class="pmeta"><span>' +
          esc(fmtDate(x.date) || "") + (x.source ? " \u00b7 " + esc(x.source) : "") +
          '</span><button class="cpy" type="button">نسخ</button></div>';
        var btn = w.querySelector(".cpy");
        btn.addEventListener("click", function () { copyText(x.text, btn); });
        pl.appendChild(w);
      });
    } else {
      pl.innerHTML = '<div class="pm"><div class="ptx nomem">البروميت الأصلي مش مسجّل</div>' +
        '<div class="pmeta"><span>أقرب ملخص من الميموري: ' + esc(nd.detail || "—") + "</span></div></div>";
    }

    var dl = document.getElementById("dlPrompt");
    dl.onclick = function () {
      var lines = ["التطبيق رقم " + (nd.num || (nd.parent ? ((state.byId[nd.parent] || {}).num || "—") : "—")) + " · " + nd.name, ""];
      if (pr.length) {
        pr.forEach(function (x) {
          lines.push("\u00ab" + x.text + "\u00bb");
          lines.push((fmtDate(x.date) || "") + (x.source ? " \u00b7 " + x.source : ""));
          lines.push("");
        });
      } else {
        lines.push("البروميت الأصلي مش مسجّل");
        lines.push("أقرب ملخص من الميموري: " + (nd.detail || "—"));
      }
      lines.push("— من خريطة المشاريع · خالد بورتال · " + fmtDate(new Date().toISOString().slice(0, 10)));
      try {
        var blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "prompt-" + (nd.num || "app") + ".txt";
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      } catch (e) {}
    };

    // التالي/السابق بين التطبيقات بالترتيب الرقمي
    var apps = state.nodes.slice().sort(function (a, b) { return (a.num || 0) - (b.num || 0); });
    var cur = nd.num ? nd : null;
    if (!cur && nd.parent) {
      var p2 = state.byId[nd.parent];
      while (p2 && !p2.num && p2.parent) p2 = state.byId[p2.parent];
      cur = p2 && p2.num ? p2 : null;
    }
    var idx = cur ? apps.indexOf(cur) : -1;
    var navPos = document.getElementById("navPos");
    var prevB = document.getElementById("prevApp");
    var nextB = document.getElementById("nextApp");
    navPos.textContent = cur ? "تطبيق " + cur.num + " من " + apps.length : "";
    prevB.disabled = idx <= 0;
    nextB.disabled = idx < 0 || idx >= apps.length - 1;
    prevB.onclick = function () { if (idx > 0) { var t = apps[idx - 1]; openNode(t); centerOn(t); } };
    nextB.onclick = function () { if (idx >= 0 && idx < apps.length - 1) { var t = apps[idx + 1]; openNode(t); centerOn(t); } };
    sheet.classList.add("open");
    highlightLinks(nd);
  }
  function closeSheet() {
    sheet.classList.remove("open");
    state.sel = null;
    state.selId = null;
    Object.keys(state.el).forEach(function (k) { state.el[k].classList.remove("sel"); });
    clearHL();
  }
  document.getElementById("shClose").addEventListener("click", closeSheet);
  var scb = document.getElementById("sheetCollapse");
  if (scb) scb.addEventListener("click", closeSheet);
  var rpb = document.getElementById("replayBtn");
  if (rpb) rpb.addEventListener("click", function () { playIntro(); });
  setTimeout(playIntro, 260);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
  sheet.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  stage.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var el = e.target.closest(".node");
    if (!el) return;
    e.preventDefault();
    var knd = el.dataset.id ? state.byId[el.dataset.id] : null;
    if (knd) {
      if (state.selId === knd.id) { closeSheet(); }
      else { openNode(knd); centerOn(knd); }
    }
  });

  /* ---------------- آخر تحديث لكل تطبيق (من GitHub) ---------------- */
  function loadDates() {
    var cache = null;
    try { cache = JSON.parse(sessionStorage.getItem("kp-ghdates") || "null"); } catch (e) {}
    if (cache && cache.d && Date.now() - cache.ts < 30 * 60 * 1000) { applyDates(cache.d); return; }
    var targets = state.nodes.filter(function (n) { return n.gh; });
    if (!targets.length) return;
    var out = {}, left = targets.length;
    targets.forEach(function (n) {
      var parts = n.gh.split("/");
      var url = parts.length > 1
        ? "https://api.github.com/repos/KhaledEltony/" + parts[0] + "/commits?path=" + encodeURIComponent(parts.slice(1).join("/")) + "&per_page=1"
        : "https://api.github.com/repos/KhaledEltony/" + parts[0] + "/commits?per_page=1";
      fetch(url, { headers: { Accept: "application/vnd.github+json" } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (Array.isArray(d) && d[0] && d[0].commit && d[0].commit.committer) out[n.id] = d[0].commit.committer.date;
        })
        .catch(function () {})
        .then(function () {
          if (--left === 0) {
            try { sessionStorage.setItem("kp-ghdates", JSON.stringify({ ts: Date.now(), d: out })); } catch (e) {}
            applyDates(out);
          }
        });
    });
  }
  function applyDates(map) {
    var any = false;
    state.nodes.forEach(function (n) { if (map[n.id]) { n.live = map[n.id]; any = true; } });
    if (!any) return;
    paintDates();
    if (state.sel) {
      var d = state.sel.live || state.sel.updated;
      shUpd.textContent = d ? fmtDate(d) : "—";
    }
  }

  /* ---------------- الشريط العلوي ---------------- */
  function stamp() {
    var lab = document.getElementById("updAt");
    var d = new Date(), h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? "ص" : "م", h12 = h % 12; if (h12 === 0) h12 = 12;
    lab.textContent = "آخر تحديث " + h12 + ":" + (m < 10 ? "0" + m : m) + " " + ap;
  }
  var rb = document.getElementById("refreshBtn");
  rb.addEventListener("click", function () {
    if (rb.classList.contains("spin")) return;
    rb.classList.add("spin");
    try { sessionStorage.removeItem("kp-ghdates"); } catch (e) {}
    location.replace(location.pathname + "?r=" + Date.now());
  });

  /* ---------------- مقدمة الانفجار ---------------- */
  function eachVisible(fn) {
    walkAll(function (n) { if (n.el) fn(n); });
    state.branches.forEach(function (b) { if (b.el) fn(b); });
  }
  function collapseAll() {
    if (state.collapsed) return;
    state.collapsed = true;
    var maxD = 1;
    eachVisible(function (n) {
      var dx = state.cx - (n.x + n.w / 2), dy = state.cy - (n.y + n.h / 2);
      n.el.style.setProperty("--ix", dx.toFixed(0) + "px");
      n.el.style.setProperty("--iy", dy.toFixed(0) + "px");
      n.el.style.transitionDelay = "0s";
      maxD = Math.max(maxD, Math.sqrt(dx * dx + dy * dy));
    });
    state._maxD = maxD;
    document.body.classList.add("intro");
    var cn = document.getElementById("centerNode");
    if (cn) cn.dataset.hint = "1";
    document.getElementById("hint").classList.remove("on");
  }
  function explodeAll() {
    if (!state.collapsed) return;
    state.collapsed = false;
    var maxD = state._maxD || 1;
    eachVisible(function (n) {
      var dx = parseFloat(n.el.style.getPropertyValue("--ix")) || 0;
      var dy = parseFloat(n.el.style.getPropertyValue("--iy")) || 0;
      n.el.style.transitionDelay = (Math.min(0.32, Math.sqrt(dx * dx + dy * dy) / maxD * 0.32)).toFixed(2) + "s";
    });
    document.body.classList.remove("intro");
    setTimeout(function () { eachVisible(function (n) { n.el.style.transitionDelay = ""; }); }, 1300);
    try { localStorage.setItem("kp-map-intro", "1"); } catch (e) {}
  }
  var allCollapsed = false;
  function expandEverything() {
    walkAll(function (n) { if (n.kids && n.kids.length) n.open = true; });
    layout(); render(); apply();
    if (measurePrompts()) { layout(); render(); apply(); }
  }
  function bindCollapseAll() {
    var ca = document.getElementById("collapseAllBtn");
    if (!ca || ca.dataset.bound) return;
    ca.dataset.bound = "1";
    var label = ca.querySelector("span") || ca;
    var paint = function () {
      label.textContent = allCollapsed ? "توسيع الكل" : "طوي الكل";
      ca.setAttribute("aria-label", allCollapsed ? "توسيع الكل" : "طوي الكل");
      ca.title = allCollapsed ? "توسيع الكل" : "طوي الكل";
    };
    paint();
    ca.addEventListener("click", function (ev) {
      ev.stopPropagation(); ev.preventDefault();
      if (allCollapsed) { allCollapsed = false; expandEverything(); fitAll(300); }
      else { allCollapsed = true; collapseEverything(); }
      paint();
    });
  }

  function collapseEverything() {
    walkAll(function (n) { n.open = false; });
    closeSheet();
    layout();
    render();
    fitAll(320);
  }

  function initIntro() {
    // مقدمة بسيطة: fade على نفس العقد — مفيش نسخ ولا إخفاء ولا أي عنصر بيحجب اللمس
    document.body.classList.remove("intro");
    state.collapsed = false;
    /* binding «طوي الكل / توسيع الكل» بقى تحت، مرة واحدة */
    var btn = document.getElementById("boomBtn");
    if (btn) btn.hidden = true;
    document.body.classList.add("mapfade");
    setTimeout(function () { document.body.classList.remove("mapfade"); }, 700);
    try { localStorage.setItem("kp-map-intro", "1"); } catch (e) {}
  }

  window.addEventListener("resize", function () { apply(); });
  bindCollapseAll();

  load();
})();
