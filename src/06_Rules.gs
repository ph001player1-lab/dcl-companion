/** DCL Companion | 06_Rules.gs | BUILD 1.4.0 */
REG('06_Rules.gs', '1.4.0');

var ED_LANG_RE = /(отработать|сжечь съеденное|очистить|разгрузочн|компенсир(овать|ую) съеденн|purge|burn it off|earn my food|compensate for eating)/i;

function rules_runtime(user, text) {
  var lang = user.lang;

  if (text && ED_LANG_RE.test(text)) {
    safety_flag(user.user_id, 'RT_LANG_ED', 'warn', 'tone_shift');
    // не блокируем, но помечаем — тон корректируется в промпте
  }

  var h = new Date().getUTCHours();
  if (rules_nightLoop_(user)) {
    safety_flag(user.user_id, 'RT_NIGHT_LOOP', 'info', 'soft_suggest');
  }

  if (rules_skipPattern_(user)) {
    safety_flag(user.user_id, 'RT_SKIP', 'warn', 'delay_experiments_off');
    // отсрочки отключаются в 13_Experiments.gs через ту же проверку
  }
  return null;
}

/** Пропуски еды: менее 2 событий kind=food в сутки два дня подряд. */
function rules_skipPattern_(user) {
  var evs = repo_find(SHEETS.EVENTS, function (e) { return e.user_id === user.user_id && e.kind === 'food'; });
  function countDay(offsetDays) {
    var start = new Date(); start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - offsetDays);
    var end = new Date(start.getTime() + 86400000);
    return evs.filter(function (e) { var t = new Date(e.ts); return t >= start && t < end; }).length;
  }
  return countDay(1) < 2 && countDay(2) < 2;
}

function rules_nightLoop_(user) {
  var since = Date.now() - 6 * 3600000;
  var msgs = repo_find(SHEETS.BUFFER, function (m) {
    return m.user_id === user.user_id && m.role === 'user' && new Date(m.ts).getTime() > since;
  });
  return msgs.length > 15;
}

/** Разрешены ли эксперименты с отсрочкой еды. */
function rules_delayAllowed(user) {
  if (String(user.screening_result) === 'limited') { return false; }
  if (rules_skipPattern_(user)) { return false; }
  if (safety_hasFlagRecent(user.user_id, 'RT_SKIP', 24 * 7)) { return false; }
  var today = new Date().toISOString().slice(0, 10);
  var todayExp = repo_find(SHEETS.EXPERIMENTS, function (x) {
    return x.user_id === user.user_id && String(x.proposed_at).slice(0, 10) === today;
  });
  if (todayExp.length >= 4) {
    safety_flag(user.user_id, 'RT_DELAY_ABUSE', 'warn', 'delay_off_today');
    return false;
  }
  return true;
}
