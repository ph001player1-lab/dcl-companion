/** DCL Companion | 21_Main.gs | BUILD 1.4.0 — точка входа вебхука */
REG('21_Main.gs', '1.4.0');

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    var secret = P_('TG_SECRET', '');
    if (secret && e.parameter && e.parameter.secret && e.parameter.secret !== secret) {
      return ContentService.createTextOutput('forbidden');
    }
    var update = JSON.parse(e.postData.contents);
    if (update.message) { router_message(update.message); }
    else if (update.callback_query) { router_callback(update.callback_query); }
  } catch (err) {
    LOGERR('doPost', err);
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
  return ContentService.createTextOutput('ok');
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action) { return api_handle(e); }
  return ContentService.createTextOutput('DCL Companion build ' + BUILD_VERSION);
}

/** Ручная проверка целостности сборки. Запускать после каждой заливки. */
function build_check() {
  var bad = BUILD_REGISTRY.filter(function (r) { return r.ver !== BUILD_VERSION; });
  var loader = (typeof LOADER_VERSION !== 'undefined') ? ('LOADER ' + LOADER_VERSION + ' | ') : '';
  var msg = loader + 'BUILD ' + BUILD_VERSION + ' | файлов зарегистрировано: ' + BUILD_REGISTRY.length +
    (bad.length ? '\nНЕСОВПАДЕНИЕ: ' + bad.map(function (r) { return r.file + '=' + r.ver; }).join(', ')
                : '\nВсе файлы одной версии.');
  LOG('build_check', msg);
  return msg;
}

/** Первичная установка: запустить один раз, по порядку. */
function setup_all() {
  var out = [];
  out.push(schema_init());
  out.push(tg_setWebhook());
  out.push(scheduler_install());
  out.push(build_check());
  return out.join('\n');
}
