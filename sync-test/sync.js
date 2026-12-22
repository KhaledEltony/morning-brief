/* sync.js — محرك مزامنة البورتال: جوجل شيت في درايفه + دخول بجوجل.
   مستقل عن الواجهة: بيشتغل على نفس مفاتيح localStorage اللي البورتال بيستخدمها.
   الشيت: tasks / settings / log / meta. القاعدة: اللي عليه تعديل لسه ما اترفعش بيكسب. */
(function (global) {
  'use strict';

  var CFG = global.SYNC_CFG || {};
  var CLIENT_ID = (CFG.CLIENT_ID || '').trim();
  var SCOPE = 'https://www.googleapis.com/auth/drive.file';
  var SHEET_TITLE = CFG.SHEET_TITLE || 'Khaled Portal sync';
  var TASKS_KEY = 'khal-tasks';
  var SETTINGS_KEYS = ['khal-portal-theme', 'homeCfg', 'khal-cur', 'khal-music', 'khal-cinema-likes', 'khal-ot', 'khal-mvol'];
  var LS = { tok: 'st-token', sheet: 'st-sheet', synced: 'st-synced', tomb: 'st-tomb', state: 'st-state', dev: 'st-dev' };
  var API = 'https://sheets.googleapis.com/v4/spreadsheets';
  var DRIVE = 'https://www.googleapis.com/drive/v3/files';

  var DEV = (function () {
    var d = null;
    try { d = localStorage.getItem(LS.dev); } catch (e) {}
    if (!d) {
      var phone = ('ontouchstart' in global) && global.innerWidth < 820;
      d = (phone ? 'phone' : 'laptop') + '-' + Math.random().toString(36).slice(2, 6);
      try { localStorage.setItem(LS.dev, d); } catch (e) {}
    }
    return d;
  })();

  var listeners = [];
  var syncing = null;
  var timer = null;
  var pendingAuth = null;
  var tokenClient = null;

  /* ---------- صغيرة ---------- */
  function now() { return Date.now(); }
  function jget(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setRaw(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function hash(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length; }
  function sig(x) { return JSON.stringify([x.id, x.t || '', x.steps || [], x.due || '', x.col || '', x.pin ? 1 : 0, x.done ? 1 : 0, x.at || 0]); }
  function loadTasks() { var a = jget(TASKS_KEY, []); return Array.isArray(a) ? a : []; }
  function saveTasks(a) { jset(TASKS_KEY, a); }
  function emit() { var s = status(); listeners.forEach(function (f) { try { f(s); } catch (e) {} }); }

  function state() { var s = jget(LS.state, {}); return s && typeof s === 'object' ? s : {}; }
  function setState(patch) {
    var s = state();
    for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) s[k] = patch[k];
    jset(LS.state, s);
    emit();
    return s;
  }

  /* ---------- التوكن ---------- */
  function getToken() {
    var t = jget(LS.tok, null);
    if (t && t.access_token && t.expires_at > now() + 30000) return t.access_token;
    return null;
  }
  function saveToken(r) { jset(LS.tok, { access_token: r.access_token, expires_at: now() + ((r.expires_in || 3599) * 1000) }); }
  function clearToken() { try { localStorage.removeItem(LS.tok); } catch (e) {} }

  function ensureClient() {
    if (tokenClient) return tokenClient;
    if (!global.google || !google.accounts || !google.accounts.oauth2) throw new Error('gis-missing');
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: function (r) {
        var p = pendingAuth; pendingAuth = null;
        if (r && r.access_token) { saveToken(r); if (p) p.resolve(r.access_token); }
        else if (p) p.reject(new Error((r && r.error) || 'auth-cancelled'));
      }
    });
    return tokenClient;
  }

  /* لازم ضغطة من المستخدم */
  function auth() {
    return new Promise(function (resolve, reject) {
      if (!CLIENT_ID) { reject(new Error('no-client-id')); return; }
      try { ensureClient(); } catch (e) { reject(e); return; }
      pendingAuth = { resolve: resolve, reject: reject };
      try { tokenClient.requestAccessToken({ prompt: '' }); } catch (e) { pendingAuth = null; reject(e); }
    });
  }

  /* ---------- API ---------- */
  async function api(url, opts, tok) {
    opts = opts || {};
    opts.headers = Object.assign({ Authorization: 'Bearer ' + tok }, opts.headers || {});
    var r = await fetch(url, opts);
    var txt = await r.text();
    var body = null;
    try { body = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) {
      if (r.status === 401) clearToken();
      var err = new Error('http-' + r.status);
      err.status = r.status; err.body = (body && (body.error && body.error.message)) || txt.slice(0, 300);
      throw err;
    }
    return body;
  }

  function valuesRows(vr) {
    var v = (vr && vr.values) || [];
    return v.slice(1).filter(function (r) { return r && String(r[0] || '').trim(); });
  }

  function rowToTask(r) {
    var steps = [];
    try { steps = JSON.parse(r[2] || '[]') || []; } catch (e) {}
    return {
      id: String(r[0]), t: String(r[1] || ''), steps: steps, due: String(r[3] || ''), col: String(r[4] || ''),
      pin: +r[5] || 0, done: +r[6] || 0, at: +r[7] || 0, updated: +r[8] || 0, deleted: +r[9] || 0,
      dev: String(r[10] || ''), rev: +r[11] || 0
    };
  }
  function taskToRow(x) {
    return [x.id, x.t || '', JSON.stringify(x.steps || []), x.due || '', x.col || '',
      String(x.pin ? 1 : 0), String(x.done ? 1 : 0), String(x.at || 0), String(x.updated || 0),
      String(x.deleted ? 1 : 0), x.dev || '', String(x.rev || 0)];
  }

  function writeRanges(tok, id, data) {
    return api(API + '/' + id + '/values:batchUpdate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ valueInputOption: 'RAW', data: data })
    }, tok);
  }
  function appendRows(tok, id, range, rows) {
    return api(API + '/' + id + '/values/' + encodeURIComponent(range) + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: rows })
    }, tok);
  }

  async function ensureSheet(tok) {
    var id = jget(LS.sheet, null);
    if (id) {
      try { await api(API + '/' + id + '?fields=spreadsheetId', {}, tok); return id; }
      catch (e) { if (e.status !== 404) throw e; }
    }
    var q = "name = '" + SHEET_TITLE.replace(/'/g, "\\'") + "' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false";
    var found = await api(DRIVE + '?q=' + encodeURIComponent(q) + '&spaces=drive&fields=files(id,name,createdTime)&orderBy=createdTime&pageSize=10', {}, tok);
    var f = (found && found.files && found.files[0]) || null;
    if (f && f.id) { jset(LS.sheet, f.id); return f.id; }
    return createSheet(tok);
  }

  async function createSheet(tok) {
    var body = {
      properties: { title: SHEET_TITLE, locale: 'ar_EG' },
      sheets: [{ properties: { title: 'tasks' } }, { properties: { title: 'settings' } },
               { properties: { title: 'log' } }, { properties: { title: 'meta' } }]
    };
    var j = await api(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, tok);
    var id = j.spreadsheetId;
    jset(LS.sheet, id);
    await writeRanges(tok, id, [
      { range: 'tasks!A1:L1', values: [['id', 'title', 'steps', 'due', 'col', 'pin', 'done', 'created', 'updated', 'deleted', 'device', 'rev']] },
      { range: 'settings!A1:E1', values: [['key', 'value', 'updated', 'device', 'rev']] },
      { range: 'log!A1:F1', values: [['ts', 'device', 'op', 'item', 'note', 'snapshot']] },
      { range: 'meta!A1:B2', values: [['k', 'v'], ['schema', '1']] }
    ]);
    return id;
  }

  async function readAll(tok, id) {
    var q = ['tasks!A1:L3000', 'settings!A1:E600'].map(function (r) { return 'ranges=' + encodeURIComponent(r); }).join('&');
    var j = await api(API + '/' + id + '/values:batchGet?' + q, {}, tok);
    var vr = (j && j.valueRanges) || [];
    return { tasks: valuesRows(vr[0]), settings: valuesRows(vr[1]) };
  }

  /* ---------- الدمج ---------- */
  function buildPlan(remote) {
    var tasks = loadTasks();
    var store = jget(LS.synced, null);
    var firstRun = !store;
    store = store || {};
    var sT = store.t || {}, sS = store.s || {};
    var tomb = jget(LS.tomb, {}) || {};

    var localById = {};
    tasks.forEach(function (t) { if (t && t.id) localById[t.id] = t; });

    var remoteById = {}, remoteRow = {};
    remote.tasks.forEach(function (r, i) {
      var t = rowToTask(r);
      remoteById[t.id] = t; remoteRow[t.id] = i + 2;
    });

    var out = [], upd = [], add = [], logs = [], nT = {};
    var ids = {}, k;
    for (k in localById) ids[k] = 1;
    for (k in remoteById) ids[k] = 1;

    for (var id in ids) {
      if (!Object.prototype.hasOwnProperty.call(ids, id)) continue;
      var L = localById[id], R = remoteById[id], T = tomb[id];

      /* محذوفة محليًا */
      if (T) {
        if (R && R.deleted) continue;
        if (R && R.updated > T) {          /* اتعدلت على الجهاز التاني بعد الحذف → ترجع */
          delete tomb[id];
          out.push(R); nT[id] = hash(sig(R)); logs.push(['resurrect', id, '']);
          continue;
        }
        var rowD = remoteRow[id];
        var dead = { id: id, t: (L && L.t) || (R && R.t) || '', steps: [], due: '', col: '', pin: 0, done: 1, at: (L && L.at) || 0, updated: T, deleted: 1, dev: DEV, rev: ((R && R.rev) || 0) + 1 };
        if (rowD) upd.push({ range: 'tasks!A' + rowD + ':L' + rowD, values: [taskToRow(dead)] });
        else add.push(taskToRow(dead));
        logs.push(['delete', id, '']);
        continue;
      }

      if (R && R.deleted) { tomb[id] = R.updated || now(); continue; }

      if (L && !R) {
        L.updated = L.updated || L.at || now(); L.rev = (L.rev || 0) + 1; L.dev = DEV;
        add.push(taskToRow(L)); out.push(L); nT[id] = hash(sig(L)); logs.push(['push-new', id, '']);
        continue;
      }
      if (!L && R) {
        out.push(R); nT[id] = hash(sig(R)); logs.push(['pull-new', id, '']);
        continue;
      }

      var dirty = sT[id] !== hash(sig(L));
      if (!dirty) {
        if ((R.updated || 0) > (L.updated || 0)) { out.push(R); nT[id] = hash(sig(R)); logs.push(['pull', id, '']); }
        else { out.push(L); nT[id] = hash(sig(L)); }
        continue;
      }
      if (firstRun) {                      /* أول ربط: الشيت هو الحقيقة */
        out.push(R); nT[id] = hash(sig(R)); logs.push(['first-run-remote', id, '']);
        continue;
      }
      /* تعديل محلي لسه ما اترفعش → بيكسب */
      L.updated = now(); L.rev = (L.rev || 0) + 1; L.dev = DEV;
      var row = remoteRow[id];
      if (row) upd.push({ range: 'tasks!A' + row + ':L' + row, values: [taskToRow(L)] });
      else add.push(taskToRow(L));
      out.push(L); nT[id] = hash(sig(L));
      logs.push(['push', id, (R.updated || 0) > 0 ? 'over:' + R.updated : '']);
    }

    /* الإعدادات */
    var sUpd = [], sAdd = [], nS = {};
    var rSet = {};
    remote.settings.forEach(function (r, i) { rSet[String(r[0])] = { v: r[1] == null ? '' : String(r[1]), u: +r[2] || 0, rev: +r[4] || 0, row: i + 2 }; });

    SETTINGS_KEYS.forEach(function (key) {
      var lv = raw(key), R = rSet[key], h = hash(lv == null ? '\u0000' : lv);
      var dirty = sS[key] !== h;
      if (!R) {
        if (lv == null) { nS[key] = h; return; }
        if (sS[key] === undefined && firstRun) { /* محلي بس → ارفعه */ }
        sAdd.push([key, lv, String(now()), DEV, '1']); nS[key] = h; logs.push(['set-push-new', key, '']);
        return;
      }
      if (!dirty) {
        if (R.u > (sS[key + ':u'] || 0)) { setRaw(key, R.v); nS[key] = hash(R.v); nS[key + ':u'] = R.u; logs.push(['set-pull', key, '']); }
        else { nS[key] = h; nS[key + ':u'] = R.u; }
        return;
      }
      if (firstRun) { setRaw(key, R.v); nS[key] = hash(R.v); nS[key + ':u'] = R.u; logs.push(['set-first-run-remote', key, '']); return; }
      var u = now();
      sUpd.push({ range: 'settings!A' + R.row + ':E' + R.row, values: [[key, lv, String(u), DEV, String((R.rev || 0) + 1)]] });
      nS[key] = h; nS[key + ':u'] = u; logs.push(['set-push', key, '']);
    });

    return { out: out, upd: upd, add: add, logs: logs, sUpd: sUpd, sAdd: sAdd, nT: nT, nS: nS, tomb: tomb, firstRun: firstRun };
  }

  async function applyPlan(tok, id, p) {
    if (p.upd.length) await writeRanges(tok, id, p.upd);
    if (p.add.length) await appendRows(tok, id, 'tasks!A1', p.add);
    if (p.sUpd.length) await writeRanges(tok, id, p.sUpd);
    if (p.sAdd.length) await appendRows(tok, id, 'settings!A1', p.sAdd);
    if (p.logs.length) {
      var t = now();
      await appendRows(tok, id, 'log!A1', p.logs.slice(-40).map(function (l) { return [String(t), DEV, l[0], l[1], l[2] || '', '']; }));
    }
  }

  function commit(p) {
    saveTasks(p.out);
    jset(LS.synced, { t: p.nT, s: p.nS });
    jset(LS.tomb, p.tomb);
  }

  /* ---------- الحالة ---------- */
  function pendingCount() {
    var store = jget(LS.synced, null) || {};
    var sT = store.t || {}, sS = store.s || {};
    var n = 0;
    loadTasks().forEach(function (t) { if (t && t.id && sT[t.id] !== hash(sig(t))) n++; });
    SETTINGS_KEYS.forEach(function (k) { var v = raw(k); if (v == null) return; if (sS[k] !== hash(v)) n++; });
    return n;
  }

  function status() {
    var st = state();
    return {
      clientId: !!CLIENT_ID,
      linked: !!getToken() || !!jget(LS.sheet, null),
      token: !!getToken(),
      sheet: jget(LS.sheet, null),
      last: st.last || 0,
      err: st.err || '',
      busy: !!syncing,
      pending: pendingCount(),
      dev: DEV
    };
  }

  /* ---------- المزامنة ---------- */
  async function runSync(opts) {
    var tok = opts.token || getToken();
    if (!tok) {
      if (!opts.interactive) { setState({ err: '' }); return { skipped: true }; }
      tok = await auth();
    }
    setState({ busy: true, err: '' });
    var id = await ensureSheet(tok);
    var remote = await readAll(tok, id);
    var plan = buildPlan(remote);
    await applyPlan(tok, id, plan);
    commit(plan);
    setState({ last: now(), err: '', busy: false });
    return plan;
  }

  function syncNow(opts) {
    opts = opts || {};
    if (syncing) return syncing;
    syncing = runSync(opts).then(
      function (r) { syncing = null; emit(); return r; },
      function (e) {
        syncing = null;
        var msg = (e && e.message) ? e.message : 'error';
        if (e && e.status === 403) msg = '403: ' + (e.body || '');
        setState({ err: msg, busy: false });
        throw e;
      }
    );
    return syncing;
  }

  function touch() {          /* اتصل بعد أي تعديل */
    emit();
    if (!getToken()) return;
    clearTimeout(timer);
    timer = setTimeout(function () { syncNow().catch(function () {}); }, 2500);
  }

  function removeTask(id) {
    var tomb = jget(LS.tomb, {}) || {};
    tomb[id] = now();
    jset(LS.tomb, tomb);
    saveTasks(loadTasks().filter(function (x) { return x.id !== id; }));
    touch();
  }

  global.SYNC = {
    init: function (cb) { if (cb) listeners.push(cb); emit(); },
    onChange: function (cb) { listeners.push(cb); },
    connect: function () { return syncNow({ interactive: true }); },
    syncNow: function (o) { return syncNow(o || {}); },
    touch: touch,
    remove: removeTask,
    status: status,
    pending: pendingCount,
    loadTasks: loadTasks,
    saveTasks: saveTasks,
    tasksKey: TASKS_KEY,
    settingsKeys: SETTINGS_KEYS,
    dev: DEV
  };
})(window);
