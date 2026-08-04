/** DCL Companion — ЗАГРУЗЧИК | LOADER 1.4.0
 *
 *  Это ЕДИНСТВЕННЫЙ файл, который нужно вставить в Apps Script. Один раз.
 *  Дальше весь код живёт на GitHub, а обновление выглядит так:
 *      залили файл в репозиторий  ->  отправили боту /reload
 *  Ни копирования файлов, ни повторного развёртывания.
 *
 *  ВНИМАНИЕ, ЭТО ВАЖНО: загрузчик выполняет код из вашего репозитория.
 *  Кто получит доступ на запись в репозиторий — сможет выполнять код
 *  в вашем Google-аккаунте. Держите доступ к репозиторию закрытым
 *  и включите двухфакторную аутентификацию на GitHub.
 */

var LOADER_VERSION = '1.4.0';

function DCL_URL_() {
  var u = PropertiesService.getScriptProperties().getProperty('GITHUB_USER');
  var r = PropertiesService.getScriptProperties().getProperty('GITHUB_REPO');
  var b = PropertiesService.getScriptProperties().getProperty('GITHUB_BRANCH') || 'main';
  if (!u || !r) { throw new Error('Задайте GITHUB_USER и GITHUB_REPO в свойствах скрипта'); }
  return 'https://raw.githubusercontent.com/' + u + '/' + r + '/' + b + '/dist/bundle.gs';
}

var _DCL = null;

/** Загружает код (из кэша или с GitHub) и возвращает точки входа. */
function DCL() {
  if (_DCL) { return _DCL; }
  var code = DCL_source_();
  var factory = new Function(code + '\nreturn {' +
    'doPost:doPost, doGet:doGet, tick:scheduler_tick, weekly:scheduler_weekly,' +
    'closeStale:nudges_closeStale, setup:setup_all, check:build_check, version:BUILD_VERSION};');
  _DCL = factory();
  return _DCL;
}

function DCL_source_() {
  var cached = DCL_cacheRead_();
  if (cached) { return cached; }
  var res = UrlFetchApp.fetch(DCL_URL_() + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    var backup = DCL_backupRead_();
    if (backup) {
      console.warn('GitHub недоступен (HTTP ' + res.getResponseCode() + '), работаю на последней рабочей копии');
      return backup;
    }
    throw new Error('Не удалось загрузить код: HTTP ' + res.getResponseCode() + ' по адресу ' + DCL_URL_());
  }
  var code = res.getContentText();
  if (code.indexOf('BUILD_VERSION') === -1) { throw new Error('Загружен не тот файл: нет BUILD_VERSION'); }
  DCL_cacheWrite_(code);
  DCL_backupWrite_(code);
  return code;
}

/* ---------- кэш на 6 часов, кусками по 90 КБ ---------- */
function DCL_cacheRead_() {
  var c = CacheService.getScriptCache();
  var n = c.get('dcl_n');
  if (!n) { return null; }
  var parts = [];
  for (var i = 0; i < Number(n); i++) {
    var p = c.get('dcl_' + i);
    if (p === null) { return null; }
    parts.push(p);
  }
  return parts.join('');
}
function DCL_cacheWrite_(code) {
  var c = CacheService.getScriptCache(), size = 90000, n = Math.ceil(code.length / size);
  for (var i = 0; i < n; i++) { c.put('dcl_' + i, code.substr(i * size, size), 21600); }
  c.put('dcl_n', String(n), 21600);
}
function DCL_cacheClear_() {
  var c = CacheService.getScriptCache(), n = Number(c.get('dcl_n') || 0);
  var keys = ['dcl_n'];
  for (var i = 0; i < n; i++) { keys.push('dcl_' + i); }
  c.removeAll(keys);
}

/* ---------- резервная копия на случай недоступности GitHub ---------- */
function DCL_backupWrite_(code) {
  try {
    var p = PropertiesService.getScriptProperties(), size = 8000, n = Math.ceil(code.length / size);
    if (n > 60) { return; }
    var obj = { dcl_bak_n: String(n) };
    for (var i = 0; i < n; i++) { obj['dcl_bak_' + i] = code.substr(i * size, size); }
    p.setProperties(obj, false);
  } catch (e) { console.warn('backup skip: ' + e); }
}
function DCL_backupRead_() {
  try {
    var p = PropertiesService.getScriptProperties(), n = Number(p.getProperty('dcl_bak_n') || 0);
    if (!n) { return null; }
    var parts = [];
    for (var i = 0; i < n; i++) { parts.push(p.getProperty('dcl_bak_' + i) || ''); }
    return parts.join('');
  } catch (e) { return null; }
}

/* ---------- точки входа ---------- */
function doPost(e) { return DCL().doPost(e); }
function doGet(e) {
  if (e && e.parameter && e.parameter.reload === PropertiesService.getScriptProperties().getProperty('ADMIN_API_TOKEN')) {
    return ContentService.createTextOutput(dcl_reload());
  }
  return DCL().doGet(e);
}
function scheduler_tick() { DCL().tick(); }
function scheduler_weekly() { DCL().weekly(); }
function nudges_closeStale() { DCL().closeStale(); }

/** Запустить один раз после настройки свойств. */
function setup_all() { return 'LOADER ' + LOADER_VERSION + '\n' + DCL().setup(); }

/** Подтянуть свежий код с GitHub. Вызывается командой /reload в боте. */
function dcl_reload() {
  DCL_cacheClear_();
  _DCL = null;
  var v = DCL().version;
  return 'Код обновлён. LOADER ' + LOADER_VERSION + ', BUILD ' + v;
}

/** Диагностика: что именно загружено и откуда. */
function dcl_status() {
  var msg = 'LOADER ' + LOADER_VERSION + '\nИсточник: ' + DCL_URL_() +
    '\nКэш: ' + (DCL_cacheRead_() ? 'есть' : 'пуст') +
    '\nРезервная копия: ' + (DCL_backupRead_() ? 'есть' : 'нет');
  try { msg += '\nЗагруженная сборка: ' + DCL().version; }
  catch (e) { msg += '\nОШИБКА ЗАГРУЗКИ: ' + e.message; }
  console.log(msg);
  return msg;
}
