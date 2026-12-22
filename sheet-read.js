/* sheet-read.js — قراءة تاب alerts من شيت «Khaled Portal sync».
   بيستخدم نفس الـCLIENT_ID ونفس صلاحية sync.js، وبيقرا ويكتب نفس التوكن
   المخزّن (st-token / st-sheet) عشان الصفحتين يبقوا مربوطين بنفس الحساب. */
window.SHEET = (function () {
  'use strict';

  var CFG = window.SYNC_CFG || {};
  var CLIENT_ID = (CFG.CLIENT_ID || '').trim();
  var TITLE = CFG.SHEET_TITLE || 'Khaled Portal sync';
  var SCOPE = 'https://www.googleapis.com/auth/drive.file';
  var API = 'https://sheets.googleapis.com/v4/spreadsheets';
  var DRIVE = 'https://www.googleapis.com/drive/v3/files';
  var K_TOK = 'st-token', K_SHEET = 'st-sheet';

  var client = null, pending = null;

  function now() { return Date.now(); }
  function jget(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function token() {
    var t = jget(K_TOK);
    if (t && t.access_token && t.expires_at > now() + 30000) return t.access_token;
    return null;
  }
  function saveToken(r) {
    jset(K_TOK, { access_token: r.access_token, expires_at: now() + ((r.expires_in || 3599) * 1000) });
  }

  function auth(silent) {
    return new Promise(function (resolve, reject) {
      if (!CLIENT_ID) { reject(new Error('no-client-id')); return; }
      if (!window.google || !google.accounts || !google.accounts.oauth2) { reject(new Error('gis-missing')); return; }
      if (!client) {
        client = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPE,
          callback: function (r) {
            var p = pending; pending = null;
            if (r && r.access_token) { saveToken(r); if (p) p.resolve(r.access_token); }
            else if (p) { p.reject(new Error((r && r.error) || 'auth-cancelled')); }
          }
        });
      }
      var p = { resolve: resolve, reject: reject };
      pending = p;
      setTimeout(function () {
        if (pending === p) { pending = null; p.reject(new Error('timeout')); }
      }, silent ? 4000 : 8000);
      try { client.requestAccessToken(silent ? { prompt: 'none' } : { prompt: '' }); }
      catch (e) { if (pending === p) pending = null; reject(e); }
    });
  }

  async function api(url, tok) {
    var r = await fetch(url, { headers: { Authorization: 'Bearer ' + tok } });
    var txt = await r.text();
    var body = null;
    try { body = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) {
      if (r.status === 401) { try { localStorage.removeItem(K_TOK); } catch (e) {} }
      var err = new Error('http-' + r.status);
      err.status = r.status;
      err.body = (body && body.error && body.error.message) || txt.slice(0, 200);
      throw err;
    }
    return body;
  }

  async function sheetId(tok) {
    var id = jget(K_SHEET);
    if (typeof id === 'string' && id) return id;
    var q = "name = '" + TITLE.replace(/'/g, "\\'") +
      "' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false";
    var f = await api(DRIVE + '?q=' + encodeURIComponent(q) + '&spaces=drive&fields=files(id,name)&pageSize=10', tok);
    var hit = (f && f.files && f.files[0]) || null;
    if (hit && hit.id) { jset(K_SHEET, hit.id); return hit.id; }
    throw new Error('no-sheet');
  }

  async function read(range, opts) {
    var tok = token();
    if (!tok) {
      /* لو عمره ما اتربط على الجهاز ده: نروح للزرار على طول بدل ما نستنى جوجل */
      var old = jget(K_TOK);
      if (!old && !(opts && opts.interactive)) throw new Error('auth-cancelled');
      tok = await auth(!(opts && opts.interactive));
    }
    var id = await sheetId(tok);
    var j = await api(API + '/' + id + '/values/' + encodeURIComponent(range), tok);
    return (j && j.values) || [];
  }

  return {
    read: read,
    auth: function () { return auth(false); },
    connected: function () { return !!token(); }
  };
})();
