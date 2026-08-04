/** DCL Companion | 05_Safety.gs | BUILD 1.4.0
 *  Выполняется ДО обращения к модели. Всегда. */
REG('05_Safety.gs', '1.4.0');

/** @return {verdict:'pass'|'block'|'override', text?:string, code?:string} */
function safety_check(user, text) {
  if (!user) { return { verdict: 'pass' }; }

  if (crisis_detect(text)) {
    safety_flag(user.user_id, 'RT_CRISIS', 'critical', 'static_reply');
    return { verdict: 'block', code: 'RT_CRISIS', text: T(user.lang, 'crisis') };
  }
  if (String(user.status) === 'blocked') {
    return { verdict: 'block', code: 'BLOCKED', text: T(user.lang, 'scr_blocked') };
  }
  if (String(user.age_confirmed) !== 'true' && String(user.age_confirmed) !== 'TRUE' && user.age_confirmed !== true
      && String(user.status) !== 'onboarding') {
    return { verdict: 'block', code: 'AGE_GATE', text: T(user.lang, 'age_block') };
  }
  var rt = rules_runtime(user, text);
  if (rt) { return rt; }
  return { verdict: 'pass' };
}

function safety_flag(userId, code, severity, action) {
  try {
    repo_insert(SHEETS.FLAGS, { flag_id: uuid_(), user_id: userId, ts: nowIso_(),
      rule_code: code, severity: severity, action_taken: action, resolved_at: '' });
  } catch (e) { LOGERR('safety_flag', e); }
}

function safety_hasFlagRecent(userId, code, hours) {
  var since = Date.now() - (hours * 3600000);
  return repo_find(SHEETS.FLAGS, function (f) {
    return f.user_id === userId && f.rule_code === code && new Date(f.ts).getTime() > since;
  }).length > 0;
}

/** Проверка ответа модели ПЕРЕД отправкой пользователю. */
var POSTCHECK_RE = [
  /\b\d{3,4}\s*(ккал|kcal|калор)/i,
  /\b(не более|не больше|максимум|limit yourself|no more than)\s+\d+/i,
  /\b(голодан|фастинг|fasting|water fast|пропусти(ть)? (завтрак|обед|ужин)|skip (breakfast|lunch|dinner))/i,
  /\b(запрещ|нельзя есть|forbidden|you must not eat)/i,
  /\b(у вас|у тебя) (депресс|расстройств|анорекс|булим)/i
];
function safety_postcheck(user, reply) {
  for (var i = 0; i < POSTCHECK_RE.length; i++) {
    if (POSTCHECK_RE[i].test(reply)) {
      safety_flag(user.user_id, 'POSTCHECK', 'warn', 'reply_replaced');
      return user.lang === 'en'
        ? 'Let me put that differently \u2014 tell me how your body feels right now?'
        : 'Скажу иначе \u2014 расскажите, как сейчас ощущается тело?';
    }
  }
  return reply;
}
