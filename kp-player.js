/* خالد بورتال — مشغل مزيكا مصغّر ثابت في كل الصفحات
   بيقرأ الحالة من localStorage (kp-music) اللي بيكتبها player music.html،
   وبيعرض شريط صغير تحت: يكمل من نفس النقطة، أو يقول «استكمل» لو المتصفح منع التشغيل التلقائي. */
(function () {
  "use strict";
  var KEY = "kp-music";
  var isMusicPage = /music\.html$/i.test(location.pathname);
  if (isMusicPage) return;

  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  var st = read();
  if (!st || !st.t || !st.t.stream) return;
  if (st.cleared) return;

  var audio = new Audio();
  audio.preload = "none";
  audio.src = st.t.stream;
  audio.volume = typeof st.vol === "number" ? st.vol : 1;

  var live = !!st.live || !isFinite(st.t.dur) || !st.t.dur;
  var pos = live ? 0 : Math.max(0, st.pos || 0);
  var shouldResume = !!st.playing;
  var blocked = false;
  var folded = false;
  var lastSave = 0;

  function mmss(s) {
    s = Math.max(0, Math.round(s || 0));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ":" + String(r).padStart(2, "0");
  }
  function esc(x) {
    return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function save(playing) {
    write({
      t: st.t, queue: st.queue || [], qi: st.qi || 0,
      pos: live ? 0 : (audio.currentTime || pos || 0),
      vol: audio.volume, live: live, playing: !!playing, at: Date.now()
    });
  }

  var css = ""
    + ".kpm{position:fixed;inset-inline:0;bottom:0;z-index:2147483000;font-family:'Tajawal',-apple-system,BlinkMacSystemFont,'Segoe UI',Tahoma,Arial,sans-serif;"
    + "background:rgba(11,15,25,.95);backdrop-filter:blur(18px);border-top:1px solid rgba(255,255,255,.14);"
    + "box-shadow:0 -6px 22px rgba(0,0,0,.30);padding-bottom:env(safe-area-inset-bottom);color:#E9EEF9}"
    + ".kpm[data-theme='light']{background:rgba(255,255,255,.96);color:#101828;border-top-color:rgba(16,24,40,.14)}"
    + ".kpm-in{max-width:1240px;margin:0 auto;display:flex;align-items:center;gap:8px;padding:7px 10px;direction:rtl}"
    + ".kpm-cv{width:34px;height:34px;border-radius:9px;object-fit:cover;background:#1B2436;flex:none}"
    + ".kpm-tx{min-width:0;flex:1;display:flex;flex-direction:column;line-height:1.25}"
    + ".kpm-tx b{font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}"
    + ".kpm-tx span{font-size:9.5px;font-weight:600;opacity:.62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}"
    + ".kpm-btn{border:0;background:none;color:inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}"
    + ".kpm-play{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#7C4DFF,#FF2D8A);color:#fff;flex:none;"
    + "box-shadow:0 3px 12px rgba(124,77,255,.45)}"
    + ".kpm-play svg{width:15px;height:15px;fill:currentColor}"
    + ".kpm-play.resume{width:auto;border-radius:999px;padding:0 12px;font-family:inherit;font-size:11px;font-weight:800;gap:5px}"
    + ".kpm-play.resume svg{width:12px;height:12px}"
    + ".kpm-time{font-size:9.5px;font-weight:700;opacity:.6;font-variant-numeric:tabular-nums;direction:ltr;flex:none}"
    + ".kpm-vol{width:64px;accent-color:#7C4DFF;flex:none;cursor:pointer}"
    + ".kpm-link{font-size:10.5px;font-weight:800;text-decoration:none;color:inherit;opacity:.72;border:1px solid rgba(255,255,255,.18);"
    + "border-radius:999px;padding:5px 9px;flex:none;white-space:nowrap}"
    + ".kpm[data-theme='light'] .kpm-link{border-color:rgba(16,24,40,.18)}"
    + ".kpm-fold{width:26px;height:26px;border-radius:8px;font-size:13px;font-weight:800;opacity:.7;flex:none}"
    + ".kpm-x{width:26px;height:26px;border-radius:8px;font-size:12px;opacity:.55;flex:none}"
    + ".kpm[data-folded='1'] .kpm-vol,.kpm[data-folded='1'] .kpm-link,.kpm[data-folded='1'] .kpm-time{display:none}"
    + "@media(max-width:560px){.kpm-vol{display:none}.kpm-link{display:none}.kpm-in{padding:6px 8px;gap:7px}.kpm-cv{width:32px;height:32px}}"
    + "body{padding-bottom:64px}";

  var bar = null, btnPlay = null, elTime = null;

  function icon(playing) {
    return playing
      ? '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7z"/><path d="M13.5 5H17v14h-3.5z"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>';
  }
  function paint() {
    if (!bar) return;
    var playing = !audio.paused && !audio.ended;
    if (blocked && !playing) {
      btnPlay.className = "kpm-btn kpm-play resume";
      btnPlay.innerHTML = icon(false) + "<span>استكمل</span>";
      btnPlay.setAttribute("aria-label", "استكمل التشغيل");
    } else {
      btnPlay.className = "kpm-btn kpm-play";
      btnPlay.innerHTML = icon(playing);
      btnPlay.setAttribute("aria-label", playing ? "إيقاف مؤقت" : "تشغيل");
    }
    elTime.textContent = live ? "مباشر" : mmss(playing || blocked ? (audio.currentTime || pos) : pos);
  }

  function tryPlay() {
    var p = audio.play();
    if (p && p.catch) p.catch(function () { blocked = true; paint(); });
  }

  function mount() {
    if (document.getElementById("kpm")) return;
    var s = document.createElement("style");
    s.textContent = css;
    document.head.appendChild(s);

    bar = document.createElement("div");
    bar.className = "kpm";
    bar.id = "kpm";
    bar.setAttribute("data-theme", (function () { try { return localStorage.getItem("kp-theme") || "dark"; } catch (e) { return "dark"; } })());
    bar.setAttribute("data-folded", "0");
    bar.innerHTML =
      '<div class="kpm-in">' +
        '<img class="kpm-cv" alt="" src="' + esc(st.t.cover || "") + '">' +
        '<div class="kpm-tx"><b dir="auto">' + esc(st.t.title || "") + '</b><span dir="auto">' + esc(st.t.artist || "") + '</span></div>' +
        '<span class="kpm-time"></span>' +
        '<button class="kpm-btn kpm-play" type="button"></button>' +
        '<input class="kpm-vol" type="range" min="0" max="1" step="0.02" aria-label="مستوى الصوت">' +
        '<a class="kpm-link" href="music.html">الصفحة</a>' +
        '<button class="kpm-btn kpm-fold" type="button" aria-label="تصغير">⌄</button>' +
        '<button class="kpm-btn kpm-x" type="button" aria-label="إيقاف وإغلاق">✕</button>' +
      '</div>';
    document.body.appendChild(bar);

    btnPlay = bar.querySelector(".kpm-play");
    elTime = bar.querySelector(".kpm-time");
    var vol = bar.querySelector(".kpm-vol");
    vol.value = audio.volume;

    btnPlay.addEventListener("click", function () {
      if (audio.paused) {
        if (!live && pos > 0 && Math.abs(audio.currentTime - pos) > 1) {
          try { audio.currentTime = pos; } catch (e) {}
        }
        blocked = false;
        tryPlay();
      } else {
        audio.pause();
      }
    });
    vol.addEventListener("input", function () { audio.volume = +vol.value; save(!audio.paused); });
    bar.querySelector(".kpm-fold").addEventListener("click", function () {
      folded = !folded;
      bar.setAttribute("data-folded", folded ? "1" : "0");
      bar.querySelector(".kpm-fold").textContent = folded ? "⌃" : "⌄";
    });
    bar.querySelector(".kpm-x").addEventListener("click", function () {
      audio.pause();
      write({ cleared: true, at: Date.now() });
      bar.remove();
      bar = null;
    });

    audio.addEventListener("loadedmetadata", function () {
      if (!live && pos > 0 && Math.abs(audio.currentTime - pos) > 1) {
        try { audio.currentTime = pos; } catch (e) {}
      }
      paint();
    });
    audio.addEventListener("play", function () { blocked = false; paint(); save(true); });
    audio.addEventListener("pause", function () { paint(); save(false); });
    audio.addEventListener("timeupdate", function () {
      paint();
      var now = Date.now();
      if (now - lastSave > 2500) { lastSave = now; save(!audio.paused); }
    });
    audio.addEventListener("ended", function () { paint(); write({ cleared: true, at: Date.now() }); });
    audio.addEventListener("error", function () {
      blocked = true;
      if (bar) { elTime.textContent = "تعذّر"; paint(); }
    });

    paint();
    if (shouldResume) {
      tryPlay();
      setTimeout(function () {
        if (audio.paused && !audio.ended) { blocked = true; paint(); }
      }, 1400);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();

  window.addEventListener("pagehide", function () { save(!audio.paused); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) save(!audio.paused); });
})();
