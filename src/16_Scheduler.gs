/** DCL Companion | 16_Scheduler.gs | BUILD 1.4.0 */
REG('16_Scheduler.gs', '1.4.0');

/** Запустить один раз вручную. Создаёт триггеры. Идемпотентно. */
function scheduler_install() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('scheduler_tick').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('nudges_closeStale').timeBased().everyHours(6).create();
  ScriptApp.newTrigger('scheduler_weekly').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(20).create();
  return 'triggers installed, build ' + BUILD_VERSION;
}

/** Единый 15-минутный тик: чек-ины, активные вопросы, исходы экспериментов. */
function scheduler_tick() {
  try { checkins_tick(); } catch (e) { LOGERR('tick:checkins', e); }
  try { nudges_tick(); } catch (e) { LOGERR('tick:nudges', e); }
  try { experiments_followupTick(); } catch (e) { LOGERR('tick:experiments', e); }
}

function scheduler_weekly() {
  repo_find(SHEETS.USERS, function (u) { return String(u.status) === 'active'; }).forEach(function (u) {
    try { profile_weeklyRun(u); } catch (e) { LOGERR('weekly:' + u.user_id, e); }
  });
}
