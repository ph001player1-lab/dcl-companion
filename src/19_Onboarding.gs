/** DCL Companion | 19_Onboarding.gs | BUILD 1.4.0 */
REG('19_Onboarding.gs', '1.4.0');

var CONSENT_VERSION = '1.0';

function onboarding_start(user, chatId) {
  tg_send(chatId, T('ru', 'pick_lang'), tg_kbInline([[tg_btn('Русский', 'ob:lang:ru'), tg_btn('English', 'ob:lang:en')]]));
}

function onboarding_callback(user, chatId, messageId, parts) {
  if (parts[0] === 'goal') { goals_onCallback(user, parts, chatId, messageId); return; }
  if (parts[0] === 'm') { metric_onCallback(user, parts, chatId, messageId); return; }
  if (parts[0] !== 'ob') { return; }
  var step = parts[1], val = parts[2];

  if (step === 'lang') {
    user_patch(user.user_id, { lang: val, onboarding_step: 'consent' });
    user.lang = val;
    tg_send(chatId, T(val, 'intro'));
    tg_send(chatId, T(val, 'consent'), tg_kbInline([[tg_btn(T(val, 'consent_btn'), 'ob:consent:yes'), tg_btn(T(val, 'consent_no'), 'ob:consent:no')]]));
    return;
  }
  if (step === 'consent') {
    if (val === 'no') { tg_send(chatId, T(user.lang, 'consent_declined')); return; }
    user_patch(user.user_id, { consent_version: CONSENT_VERSION, consent_at: nowIso_(), onboarding_step: 'age' });
    tg_send(chatId, T(user.lang, 'age'), tg_kbInline([[tg_btn(T(user.lang, 'yes'), 'ob:age:yes'), tg_btn(T(user.lang, 'no'), 'ob:age:no')]]));
    return;
  }
  if (step === 'age') {
    if (val === 'no') {
      user_patch(user.user_id, { status: 'blocked', age_confirmed: false });
      safety_flag(user.user_id, 'AGE_GATE', 'critical', 'blocked');
      tg_send(chatId, T(user.lang, 'age_block')); return;
    }
    user_patch(user.user_id, { age_confirmed: true, onboarding_step: 'scr_ed' });
    tg_send(chatId, T(user.lang, 'scr_intro'));
    onboarding_ask_(user, chatId, 'scr_ed'); return;
  }
  if (step.indexOf('scr_') === 0) { onboarding_screen_(user, chatId, step, val); return; }
  if (step === 'style') {
    user_patch(user.user_id, { style: val, onboarding_step: 'goal',
      nudge_level: 2, ignored_streak: 0, activity_hist: '' });
    user.style = val;
    tg_send(chatId, T(user.lang, 'ask_goal_sphere'), goals_sphereKb(user.lang)); return;
  }
}

function onboarding_ask_(user, chatId, key) {
  tg_send(chatId, T(user.lang, key), tg_kbInline([[
    tg_btn(T(user.lang, 'yes'), 'ob:' + key + ':yes'),
    tg_btn(T(user.lang, 'no'), 'ob:' + key + ':no')]]));
}

var SCR_ORDER = ['scr_ed', 'scr_psy', 'scr_med', 'scr_meds'];

function onboarding_screen_(user, chatId, key, val) {
  var flags = [];
  try { flags = JSON.parse(user.screening_flags || '[]'); } catch (e) { flags = []; }
  if (val === 'yes') { flags.push(key.toUpperCase()); }

  if (key === 'scr_ed' && val === 'yes') {
    user_patch(user.user_id, { status: 'blocked', screening_result: 'blocked', screening_flags: flags });
    safety_flag(user.user_id, 'SCR_ED', 'critical', 'blocked');
    tg_send(chatId, T(user.lang, 'scr_blocked'));
    return;
  }
  var idx = SCR_ORDER.indexOf(key);
  if (idx < SCR_ORDER.length - 1) {
    user_patch(user.user_id, { screening_flags: flags, onboarding_step: SCR_ORDER[idx + 1] });
    user.screening_flags = JSON.stringify(flags);
    onboarding_ask_(user, chatId, SCR_ORDER[idx + 1]);
    return;
  }
  var limited = flags.length > 0;
  user_patch(user.user_id, {
    screening_flags: flags,
    screening_result: limited ? 'limited' : 'ok',
    metric_lock: limited ? 'locked' : '', metric_enabled: false,
    onboarding_step: 'style'
  });
  tg_send(chatId, T(user.lang, limited ? 'scr_limited' : 'scr_ok'));
  tg_send(chatId, T(user.lang, 'ask_style'), tg_kbInline([
    [tg_btn(T(user.lang, 'style_calm'), 'ob:style:calm'), tg_btn(T(user.lang, 'style_business'), 'ob:style:business')],
    [tg_btn(T(user.lang, 'style_friendly'), 'ob:style:friendly'), tg_btn(T(user.lang, 'style_humor'), 'ob:style:humor')],
    [tg_btn(T(user.lang, 'style_brief'), 'ob:style:brief'), tg_btn(T(user.lang, 'style_mentor'), 'ob:style:mentor')]
  ]));
}

/** Свободный текст во время онбординга. */
function onboarding_text(user, chatId, text) {
  if (String(user.onboarding_step) === 'lang' || !user.onboarding_step) { onboarding_start(user, chatId); return; }
  tg_send(chatId, user.lang === 'en' ? 'Please use the buttons above.' : 'Ответьте, пожалуйста, кнопкой выше.');
}
