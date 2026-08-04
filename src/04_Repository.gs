/** DCL Companion | 04_Repository.gs | BUILD 1.4.0
 *  ЕДИНСТВЕННЫЙ файл, который знает про Google Sheets.
 *  Никогда не вызывайте SpreadsheetApp вне этого файла — иначе миграция на БД сломается. */
REG('04_Repository.gs', '1.4.0');

var _SS = null, _HDR = {};

function repo_ss_() {
  if (!_SS) { _SS = SpreadsheetApp.openById(P_('SHEET_ID')); }
  return _SS;
}
function repo_sheet_(name) {
  var sh = repo_ss_().getSheetByName(name);
  if (!sh) { throw new Error('Нет вкладки: ' + name + '. Запустите schema_init().'); }
  return sh;
}
function repo_header_(name) {
  if (_HDR[name]) { return _HDR[name]; }
  var sh = repo_sheet_(name);
  _HDR[name] = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  return _HDR[name];
}
function repo_rowToObj_(hdr, row) {
  var o = {};
  for (var i = 0; i < hdr.length; i++) { o[hdr[i]] = row[i]; }
  return o;
}

function repo_insert(name, obj) {
  var hdr = repo_header_(name);
  var row = hdr.map(function (c) {
    var v = obj[c];
    if (v === undefined || v === null) { return ''; }
    return (typeof v === 'object') ? JSON.stringify(v) : v;
  });
  repo_sheet_(name).appendRow(row);
  return obj;
}

function repo_all(name) {
  var sh = repo_sheet_(name);
  if (sh.getLastRow() < 2) { return []; }
  var hdr = repo_header_(name);
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, hdr.length).getValues();
  return vals.map(function (r) { return repo_rowToObj_(hdr, r); });
}

function repo_find(name, fn) { return repo_all(name).filter(fn); }
function repo_findOne(name, fn) { var r = repo_find(name, fn); return r.length ? r[0] : null; }

/** Обновляет ПЕРВУЮ подходящую строку. Возвращает true/false. */
function repo_update(name, matchFn, patch) {
  var sh = repo_sheet_(name), hdr = repo_header_(name);
  if (sh.getLastRow() < 2) { return false; }
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, hdr.length).getValues();
  for (var i = 0; i < vals.length; i++) {
    var obj = repo_rowToObj_(hdr, vals[i]);
    if (matchFn(obj)) {
      Object.keys(patch).forEach(function (k) {
        var idx = hdr.indexOf(k);
        if (idx >= 0) {
          var v = patch[k];
          vals[i][idx] = (v !== null && typeof v === 'object') ? JSON.stringify(v) : v;
        }
      });
      sh.getRange(i + 2, 1, 1, hdr.length).setValues([vals[i]]);
      return true;
    }
  }
  return false;
}

function repo_deleteWhere(name, matchFn) {
  var sh = repo_sheet_(name), hdr = repo_header_(name);
  if (sh.getLastRow() < 2) { return 0; }
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, hdr.length).getValues();
  var n = 0;
  for (var i = vals.length - 1; i >= 0; i--) {
    if (matchFn(repo_rowToObj_(hdr, vals[i]))) { sh.deleteRow(i + 2); n++; }
  }
  return n;
}

/* ---------- Пользователи ---------- */
function user_byTg(tgId) { return repo_findOne(SHEETS.USERS, function (u) { return String(u.tg_id) === String(tgId); }); }
function user_create(tgId) {
  var u = { user_id: uuid_(), tg_id: String(tgId), lang: 'ru', created_at: nowIso_(),
    age_confirmed: false, consent_version: '', consent_at: '', screening_result: '', screening_flags: '[]',
    style: 'calm', status: 'onboarding', onboarding_step: 'lang', metric_enabled: false, metric_lock: '',
    graduated_at: '', last_seen_at: nowIso_() };
  repo_insert(SHEETS.USERS, u);
  return u;
}
function user_patch(userId, patch) {
  return repo_update(SHEETS.USERS, function (u) { return u.user_id === userId; }, patch);
}

/* ---------- Кольцевой буфер реплик ---------- */
function buffer_push(userId, role, text) {
  repo_insert(SHEETS.BUFFER, { user_id: userId, seq: Date.now(), ts: nowIso_(), role: role, text: String(text).slice(0, 1500) });
  var mine = repo_find(SHEETS.BUFFER, function (m) { return m.user_id === userId; })
    .sort(function (a, b) { return Number(a.seq) - Number(b.seq); });
  if (mine.length > LIMITS.MSG_BUFFER) {
    var cut = Number(mine[mine.length - LIMITS.MSG_BUFFER].seq);
    repo_deleteWhere(SHEETS.BUFFER, function (m) { return m.user_id === userId && Number(m.seq) < cut; });
  }
}
function buffer_get(userId, n) {
  return repo_find(SHEETS.BUFFER, function (m) { return m.user_id === userId; })
    .sort(function (a, b) { return Number(a.seq) - Number(b.seq); })
    .slice(-(n || 10));
}

/* ---------- Полное удаление ---------- */
function user_purge(userId) {
  var total = 0;
  [SHEETS.EVENTS, SHEETS.CHECKINS, SHEETS.EXPERIMENTS, SHEETS.SOLUTIONS, SHEETS.DCL6T,
   SHEETS.PROFILE, SHEETS.DIGESTS, SHEETS.BUFFER, SHEETS.USAGE, SHEETS.FLAGS, SHEETS.USERS]
  .forEach(function (s) {
    total += repo_deleteWhere(s, function (r) { return r.user_id === userId; });
  });
  return total;
}
