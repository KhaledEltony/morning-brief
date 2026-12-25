/* SQL جاهز لـSAP — مكوّن مشترك لكل صفحات التقارير
   الاستخدام: <script src="…/sap-sql.js" data-ref="STOCK-1" defer></script>
   أكتر من كود: data-ref="STOCK-1,SALES-2"  */
(function () {
  if (window.SAPSQL) return;
  var ORDER = ["select", "from", "where", "sort", "group"];
  var LABELS = { select: "Select", from: "From", where: "Where", sort: "Sort By", group: "Group By" };
  var FEEDBACK_MS = 180000;
  var script = document.currentScript || (function () {
    var s = document.querySelectorAll('script[src*="sap-sql.js"]');
    return s.length ? s[s.length - 1] : null;
  })();
  var base = script && script.src ? script.src.replace(/[^\/]*$/, "") : "https://khaledeltony.github.io/morning-brief/";
  var refs = ((script && script.getAttribute("data-ref")) || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
  var cache = null, current = 0, root = null;

  var CSS =
    "#sapsql-ov{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;padding:0}" +
    "@media(min-width:720px){#sapsql-ov{align-items:center;padding:24px}}" +
    "#sapsql-box{background:#fff;width:100%;max-width:960px;max-height:92vh;border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans Arabic',Tahoma,Arial,sans-serif;direction:rtl}" +
    "@media(min-width:720px){#sapsql-box{border-radius:18px}}" +
    ".sapsql-hd{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #E6EAEF;background:#F7F9FB}" +
    ".sapsql-hd b{font-size:15px;color:#111}" +
    ".sapsql-hd .sp{flex:1}" +
    ".sapsql-x{border:1px solid #DDE3EA;background:#fff;color:#111;border-radius:10px;width:34px;height:34px;font-size:16px;cursor:pointer;line-height:1}" +
    ".sapsql-tabs{display:flex;gap:6px;padding:10px 16px 0;flex-wrap:wrap}" +
    ".sapsql-tab{border:1px solid #DDE3EA;background:#fff;color:#425466;border-radius:999px;font:inherit;font-size:12px;font-weight:800;padding:6px 12px;cursor:pointer}" +
    ".sapsql-tab.on{background:#0071e3;border-color:#0071e3;color:#fff}" +
    ".sapsql-body{overflow:auto;padding:12px 16px 20px;display:flex;flex-direction:column;gap:10px}" +
    ".sapsql-sec{border:1px solid #E6EAEF;border-radius:12px;overflow:hidden;background:#fff}" +
    ".sapsql-sh{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#F2F5F9;border-bottom:1px solid #E6EAEF}" +
    ".sapsql-sh b{font-size:12.5px;font-weight:800;color:#111}" +
    ".sapsql-sh .sp{flex:1}" +
    ".sapsql-cp{border:1px solid #DDE3EA;background:#fff;color:#0A5BFF;border-radius:9px;font:inherit;font-size:11.5px;font-weight:800;padding:4px 9px;cursor:pointer;white-space:nowrap}" +
    ".sapsql-cp.ok{color:#1a7f37;border-color:rgba(26,127,55,.45);background:rgba(26,127,55,.08)}" +
    ".sapsql-sec pre{margin:0;padding:10px;direction:ltr;text-align:left;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;font-size:11.5px;line-height:1.55;color:#111;white-space:pre-wrap;word-break:break-word;max-height:240px;overflow:auto;background:#fff}" +
    ".sapsql-note{padding:0 16px 12px;font-size:11.5px;color:#6B7684;line-height:1.6}" +
    ".sapsql-err{padding:16px;color:#B42318;font-size:13px}" +
    ".sapsql-pick{border:1px solid #E6EAEF;border-radius:12px;background:#F7F9FB;padding:10px 12px;display:flex;flex-direction:column;gap:8px}" +
    ".sapsql-pick .row{display:flex;gap:14px;flex-wrap:wrap;align-items:center}" +
    ".sapsql-pick label{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#111;cursor:pointer}" +
    ".sapsql-pick input{width:16px;height:16px;accent-color:#0071e3}" +
    ".sapsql-pick .val{display:flex;align-items:center;gap:8px}" +
    ".sapsql-pick code{flex:1;direction:ltr;text-align:left;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;background:#fff;border:1px solid #E6EAEF;border-radius:8px;padding:7px 9px;color:#0A5BFF;overflow:auto;white-space:nowrap}" +
    ".sapsql-pick .hint{font-size:11.5px;color:#6B7684;line-height:1.6}" +
    ".sapsql-qm{border:1px solid #0071e3;border-radius:12px;background:#fff;padding:10px 12px;display:flex;flex-direction:column;gap:6px}" +
    ".sapsql-qm .row{display:flex;align-items:center;gap:8px}" +
    ".sapsql-qm .qmbtn{flex:1;border:0;border-radius:9px;background:#0071e3;color:#fff;font:inherit;font-size:13px;font-weight:800;padding:10px 12px;cursor:pointer}" +
    ".sapsql-qm .qmbtn.ok{background:#1a7f37}" +
    ".sapsql-qm .hint{font-size:11.5px;color:#6B7684;line-height:1.6}";

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }

  function load() {
    if (cache) return Promise.resolve(cache);
    return fetch(base + "sap-codes.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { cache = d; return d; });
  }

  function pick(data, ref) {
    var codes = (data && data.codes) || [];
    var c = codes.filter(function (x) { return String(x.ref || "").toUpperCase() === ref.toUpperCase(); })[0];
    if (!c) return null;
    var vs = (c.versions || []).filter(function (v) { return v && v.sections; });
    return { code: c, version: vs[0] || (c.versions || [])[0] || null };
  }

  function copy(text, btn) {
    var finished = false;
    var done = function () {
      if (finished) return; finished = true;
      btn.classList.add("ok");
      btn.textContent = "تم النسخ ✓";
      clearTimeout(btn.__t);
      btn.__t = setTimeout(function () { btn.classList.remove("ok"); btn.textContent = "نسخ"; }, FEEDBACK_MS);
    };
    var viaFallback = function () { if (finished) return; fb(text, done); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        var p = navigator.clipboard.writeText(text);
        if (p && p.then) p.then(done, viaFallback);
        setTimeout(viaFallback, 1200);
      } catch (e) { viaFallback(); }
    } else viaFallback();
  }
  function fb(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta); done();
  }

  function fullQuery(sections) {
    var parts = [];
    var sel = String(sections.select || "").trim();
    var frm = String(sections.from || "").trim();
    var whr = String(sections.where || "").trim();
    var grp = String(sections.group || "").trim();
    var srt = String(sections.sort || "").trim();
    if (sel) parts.push("SELECT\n" + sel);
    if (frm) parts.push("FROM\n" + frm);
    if (whr) parts.push("WHERE\n" + whr);
    if (grp) parts.push("GROUP BY\n" + grp);
    if (srt) parts.push("ORDER BY\n" + srt);
    return parts.join("\n") + ";";
  }

  function statusPicker() {
    var wrap = el("div", "sapsql-pick");
    var opts = ["Active", "Canceled", "Related to Canceled"];
    var state = { Active: true, Canceled: false, "Related to Canceled": false };
    var row = el("div", "row");
    var valRow = el("div", "val");
    var codeEl = el("code", null, "");
    var cp = el("button", "sapsql-cp", "نسخ");
    cp.type = "button";
    function value() {
      var picked = opts.filter(function (o) { return state[o]; }).map(function (o) { return "'" + o + "'"; });
      if (!picked.length) picked = ["'Active'"];
      return picked.join(",");
    }
    function sync() {
      codeEl.textContent = value();
    }
    opts.forEach(function (o) {
      var lab = el("label", null, "");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = state[o];
      cb.addEventListener("change", function () { state[o] = cb.checked; sync(); });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(o));
      row.appendChild(lab);
    });
    cp.addEventListener("click", function () { copy(codeEl.textContent, cp); });
    valRow.appendChild(codeEl);
    valRow.appendChild(cp);
    wrap.appendChild(el("div", "hint", "حالة المستند — [%2]: اختار حالة أو أكتر، وانسخ القيمة والصقها في خانة الباراميتر التالتة (Parameter 3)."));
    wrap.appendChild(row);
    wrap.appendChild(valRow);
    wrap.appendChild(el("div", "hint", "لو مختارتش حاجة، القيمة الافتراضية 'Active' = نفس نتيجة الفلتر القديم."));
    sync();
    return wrap;
  }

  function renderBody(data) {
    var body = root.querySelector(".sapsql-body");
    var note = root.querySelector(".sapsql-note");
    body.innerHTML = "";
    var ref = refs[current];
    var hit = pick(data, ref);
    if (!hit) {
      body.appendChild(el("div", "sapsql-err", "مش لاقي الكود " + esc(ref) + " في مكتبة الأكواد."));
      note.textContent = "";
      return;
    }
    var sections = (hit.version && hit.version.sections) || {};
    var qm = el("div", "sapsql-qm");
    var qmRow = el("div", "row");
    var qmBtn = el("button", "qmbtn", "نسخ الاستعلام كامل — Query Manager");
    qmBtn.type = "button";
    qmBtn.addEventListener("click", function () { copy(fullQuery(sections), qmBtn); });
    qmRow.appendChild(qmBtn);
    qm.appendChild(qmRow);
    qm.appendChild(el("div", "hint", "الصقه في Query Manager — Extras ← Queries ← Query Manager. الاستعلام كامل ببارامتراته [%0] [%1] [%2]."));
    body.appendChild(qm);
    var whereCode = String(sections.where || "");
    if (whereCode.indexOf("[%2]") >= 0) body.appendChild(statusPicker());
    ORDER.forEach(function (k) {
      var code = sections[k];
      if (!code || !String(code).trim()) return;
      var sec = el("div", "sapsql-sec");
      var head = el("div", "sapsql-sh");
      head.appendChild(el("b", null, LABELS[k]));
      head.appendChild(el("span", "sp"));
      var btn = el("button", "sapsql-cp", "نسخ");
      btn.type = "button";
      btn.addEventListener("click", function () { copy(String(code), btn); });
      head.appendChild(btn);
      sec.appendChild(head);
      var pre = el("pre", null, esc(code));
      sec.appendChild(pre);
      body.appendChild(sec);
    });
    var meta = [];
    if (hit.code && hit.code.name) meta.push(hit.code.name);
    if (hit.version && hit.version.label) meta.push(hit.version.label);
    note.textContent = (ref ? ref + " · " : "") + meta.join(" · ") + " — من مكتبة أكواد الساب. الصق كل قسم في خانته في Query Generator.";
  }

  function close() {
    if (!root) return;
    root.remove();
    root = null;
    document.removeEventListener("keydown", onKey);
  }
  function onKey(e) { if (e.key === "Escape") close(); }

  function open() {
    if (root) { close(); }
    load().then(function (data) {
      root = el("div", null);
      root.id = "sapsql-ov";
      var box = el("div");
      box.id = "sapsql-box";
      var hd = el("div", "sapsql-hd", '<b>SQL جاهز لـSAP</b><span class="sp"></span>');
      var x = el("button", "sapsql-x", "✕");
      x.type = "button"; x.setAttribute("aria-label", "إغلاق");
      x.addEventListener("click", close);
      hd.appendChild(x);
      box.appendChild(hd);
      if (refs.length > 1) {
        var tabs = el("div", "sapsql-tabs");
        refs.forEach(function (r, i) {
          var t = el("button", "sapsql-tab" + (i === current ? " on" : ""), esc(r));
          t.type = "button";
          t.addEventListener("click", function () {
            current = i;
            [].forEach.call(tabs.children, function (c, j) { c.className = "sapsql-tab" + (j === i ? " on" : ""); });
            renderBody(data);
          });
          tabs.appendChild(t);
        });
        box.appendChild(tabs);
      }
      box.appendChild(el("div", "sapsql-body"));
      box.appendChild(el("div", "sapsql-note"));
      root.appendChild(box);
      var st = document.createElement("style"); st.textContent = CSS; root.appendChild(st);
      document.body.appendChild(root);
      root.addEventListener("click", function (e) { if (e.target === root) close(); });
      document.addEventListener("keydown", onKey);
      renderBody(data);
    }).catch(function () {
      alert("مش قادر أحمّل مكتبة الأكواد دلوقتي.");
    });
  }

  window.SAPSQL = { open: open, close: close, refs: refs };

  function bind() {
    [].forEach.call(document.querySelectorAll("[data-sapsql]"), function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); open(); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
