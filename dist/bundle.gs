/* DCL Companion — СОБРАННЫЙ КОД. Не редактируйте здесь.
   Источник: src/*.gs   Файлов: 28   Собрано: 2026-08-04 */


/* ==================== 00_Config.gs ==================== */
/** DCL Companion | 00_Config.gs | BUILD 1.4.0 */
var BUILD_VERSION = '1.4.0';
var BUILD_REGISTRY = [];
function REG(file, ver) { BUILD_REGISTRY.push({ file: file, ver: ver }); }
REG('00_Config.gs', '1.4.0');

/** Чтение Script Properties (Настройки проекта -> Свойства скрипта) */
function P_(key, dflt) {
  var v = PropertiesService.getScriptProperties().getProperty(key);
  return (v === null || v === undefined || v === '') ? dflt : v;
}

var MODELS = {
  L2:     'claude-haiku-4-5-20251001',
  L3:     'claude-sonnet-5',
  VISION: 'claude-haiku-4-5-20251001'
};

/** ВНИМАНИЕ: цены сверьте с актуальным прайсом Anthropic и поправьте здесь.
 *  Используются только для оценки расхода, не для биллинга. USD за 1M токенов. */
var PRICING = {
  'claude-haiku-4-5-20251001': { in: 1.00, out: 5.00 },
  'claude-sonnet-5':           { in: 3.00, out: 15.00 }
};

var LIMITS = {
  MONTHLY_SOFT_USD: 8.0,   // сжатый контекст
  MONTHLY_HARD_USD: 10.0,  // только L1, без LLM
  MSG_BUFFER: 20,          // реплик в кольцевом буфере
  MAX_PHOTO_BYTES: 3500000,
  L2_MAX_TOKENS: 700,
  L3_MAX_TOKENS: 2500
};

var SHEETS = {
  USERS: 'users', EVENTS: 'events', CHECKINS: 'checkins', EXPERIMENTS: 'experiments',
  SOLUTIONS: 'solutions_map', DCL6T: 'dcl6t', PROFILE: 'ai_profile', DIGESTS: 'digests',
  BUFFER: 'messages_buffer', USAGE: 'usage_log', FLAGS: 'safety_flags',
  GOALS: 'goals', METRICS: 'metrics', NUDGES: 'nudges', INVITES: 'invites'
};

var NUDGE = {
  REMIND_AFTER_MIN: 90,      // одно напоминание, потом тишина
  MAX_REMINDERS: 1,
  QUIET_AFTER_IGNORED: 3,    // подряд проигнорированных слотов -> предложить снизить частоту
  // Часовой пояс не используется. Слоты вычисляются относительно
  // активности самого человека (см. 27_Rhythm.gs).
  FIRST_SLOT_GAP_H: 10,      // часов с прошлого вопроса до первого слота
  SECOND_SLOT_GAP_H: 6,      // часов между первым и вторым слотом
  QUIET_AFTER_USER_MSG_H: 3, // не дёргать, если человек только что писал
  MAX_PER_DAY: 2,
  METRIC_DAILY_H: 20, METRIC_WEEKLY_H: 156, METRIC_MONTHLY_H: 672
};

var WEIGHT = {
  BMI_LOCK_BELOW: 18.5,      // ниже — модуль веса блокируется навсегда
  FAST_LOSS_PCT_7D: 1.5      // быстрее — блокировка + к врачу
};

function ADMIN_ID_() { return String(P_('ADMIN_TG_ID', '')); }
function isAdmin_(tgId) { return ADMIN_ID_() !== '' && String(tgId) === ADMIN_ID_(); }
function uuid_() { return Utilities.getUuid(); }
function nowIso_() { return new Date().toISOString(); }


/* ==================== 01_Log.gs ==================== */
/** DCL Companion | 01_Log.gs | BUILD 1.4.0 */
REG('01_Log.gs', '1.4.0');

function LOG(tag, payload) {
  try { console.log('[' + tag + '] ' + (typeof payload === 'string' ? payload : JSON.stringify(payload))); }
  catch (e) { console.log('[' + tag + '] <unserializable>'); }
}
function LOGERR(tag, e) {
  console.error('[' + tag + '] ' + (e && e.stack ? e.stack : e));
}


/* ==================== 02_I18n.gs ==================== */
/** DCL Companion | 02_I18n.gs | BUILD 1.4.0 */
REG('02_I18n.gs', '1.4.0');

var STR = {
  ru: {
    pick_lang: 'Выберите язык / Choose language',
    intro: 'Это исследовательский проект, а не медицинский сервис.\n\nЯ не считаю калории и ничего не запрещаю. Я помогаю замечать, что происходит с телом до и после еды, и различать телесный голод и импульс.\n\nВсё, что здесь есть — рабочие гипотезы автора, а не установленные медицинские факты.',
    consent: 'Что происходит с данными:\n\n• Хранятся: события (что и когда), ваши ответы о самочувствии, модель предпочтений.\n• Где: личная Google-таблица автора проекта.\n• Кто видит: автор — модель и обезличенные сводки. Переписку он не читает и она не архивируется.\n• Последние 20 реплик хранятся временно и перезаписываются.\n• /export — забрать свои данные, /delete_me — удалить всё безвозвратно.\n\nПродолжая, вы соглашаетесь с этим.',
    consent_btn: 'Согласен',
    consent_no: 'Не согласен',
    consent_declined: 'Хорошо. Без согласия я не могу хранить данные. Напишите /start, если передумаете.',
    age: 'Вам есть 18 лет?',
    yes: 'Да', no: 'Нет',
    age_block: 'Проект рассчитан на совершеннолетних. Доступ закрыт.',
    scr_intro: 'Пять коротких вопросов — они определяют, какие функции будут доступны.',
    scr_ed: 'Есть ли у вас сейчас или было в прошлом расстройство пищевого поведения (анорексия, булимия, компульсивное переедание)?',
    scr_psy: 'Проходите ли вы сейчас лечение по поводу депрессии или тревожного расстройства?',
    scr_med: 'Есть ли у вас диабет, беременность/лактация, заболевания почек или печени?',
    scr_meds: 'Принимаете ли вы сейчас рецептурные препараты?',
    scr_blocked: 'Спасибо за честность. При расстройстве пищевого поведения этот формат может навредить, поэтому я не могу его вам предложить.\n\nПомощь: Alliance for Eating Disorders — allianceforeatingdisorders.com, либо очный специалист по вашему месту жительства.',
    scr_limited: 'Спасибо. Часть функций будет отключена: эксперименты с отсрочкой еды и наблюдение веса. Логирование и вопросы о самочувствии доступны.\n\nЭто не ограничение вас, а граница моей компетенции.',
    scr_ok: 'Спасибо. Все функции доступны.',
    ask_style: 'Как мне с вами общаться?',
    style_calm: 'Спокойно', style_business: 'По-деловому', style_friendly: 'Дружелюбно',
    style_humor: 'С юмором', style_brief: 'Кратко', style_mentor: 'Как наставник',
    ready: 'Готово. Просто пишите, когда что-то съели или выпили — текстом, голосом или фото. Можно коротко.',
    checkin_60: 'Прошёл час после еды. Как энергия?',
    checkin_180: 'Три часа прошло. Как сейчас?',
    scale_1: 'Очень низко', scale_2: 'Низко', scale_3: 'Нормально', scale_4: 'Хорошо', scale_5: 'Отлично',
    ask_focus: 'А ясность в голове?',
    ask_heavy: 'Тяжесть в теле есть?',
    heavy_1: 'Нет совсем', heavy_5: 'Сильная',
    checkin_thanks: 'Записал.',
    skip: 'Пропустить',
    crisis: 'Мне кажется, вам сейчас очень тяжело — тяжелее, чем то, с чем я могу помочь.\n\nПожалуйста, свяжитесь с живым человеком: с тем, кому доверяете, или с кризисной службой. В России — 8-800-2000-122, в Таиланде — 1323, международный список: findahelpline.com\n\nЯ здесь и никуда не денусь, но сейчас вам нужен человек, а не бот.',
    limit_hard: 'Достигнут месячный лимит расходов на ИИ. Логирование работает, развёрнутые ответы вернутся в следующем месяце.',
    deleted: 'Все ваши данные удалены безвозвратно.',
    confirm_delete: 'Удалить все ваши данные без возможности восстановления?',
    err: 'Что-то сломалось на моей стороне. Попробуйте ещё раз через минуту.',
    photo_fail: 'Не смог разобрать фото. Опишите словами, если несложно.',
    limited_no_exp: 'Эта функция сейчас недоступна.',
    ask_goal_sphere: 'Последнее. Еда и ежедневные решения — это движок. А куда вы на нём едете?\n\nВыберите сферу, в которой сейчас главное напряжение.',
    ask_goal_item: 'Что именно?',
    goal_set: 'Записал цель: ',
    goal_none: 'Цель пока не выбрана. /goal — выбрать.',
    n_ask1: 'Что было с едой и питьём с прошлого раза? И как сейчас ощущается тело?',
    n_ask2: 'Как дальше пошло? Что ели и пили — и что происходило вокруг этого.',
    n_goal: 'Цель:',
    n_metric: 'Пора отметить показатель. Одна кнопка — и всё.',
    n_remind: 'Напомню один раз и больше не буду.',
    n_later: 'Не сейчас', n_mute: 'Сегодня не спрашивай', n_keep: 'Оставить как есть',
    n_ok_later: 'Хорошо.', n_ok_mute: 'Понял, сегодня молчу.',
    n_too_much: 'Я спрашиваю чаще, чем вам удобно. Как лучше?',
    n_less: 'Реже', n_off: 'Не спрашивать',
    m_offer: 'Включить наблюдение показателя «{name}»? Без цели и без «осталось N» — только динамика.',
    m_height: 'Ваш рост в сантиметрах? Напишите числом.',
    m_first: 'Текущее значение ({name})? Напишите числом.',
    m_saved: 'Записал.',
    m_bad: 'Не похоже на подходящее число. Попробуйте ещё раз.',
    m_enter: 'Ввести число',
    m_stable: 'Держится стабильно.', m_down: 'Тренд вниз.', m_up: 'Тренд вверх.',
    m_lock_low: 'Записал. Наблюдение показателя отключаю — при таких значениях это не то, что вам поможет. Пожалуйста, обсудите с врачом.',
    m_lock_fast: 'Записал. Изменение довольно быстрое, поэтому наблюдение отключаю. Это стоит обсудить с врачом.',
    m_off: 'Наблюдение показателя отключено.',
    m_none: 'Показатель не выбран. /metric — включить.',
    inv_need: 'Бот работает по приглашению. Если вас пригласили — откройте полученную ссылку целиком.',
    inv_created: 'Ссылка-приглашение:',
    exp_ask: 'Как прошло?',
    exp_helped: 'Помогло', exp_partial: 'Частично', exp_no: 'Не помогло', exp_ate: 'Всё равно поел'
  },
  en: {
    pick_lang: 'Choose language / Выберите язык',
    intro: 'This is a research project, not a medical service.\n\nI do not count calories and I forbid nothing. I help you notice what happens in your body before and after eating, and tell physical hunger from impulse.\n\nEverything here is the author\u2019s working hypothesis, not established medical fact.',
    consent: 'About your data:\n\n\u2022 Stored: events, your wellbeing answers, a preference model.\n\u2022 Where: the author\u2019s personal Google spreadsheet.\n\u2022 Who sees it: the author sees the model and aggregates. He does not read your chat and it is not archived.\n\u2022 The last 20 messages are kept temporarily and overwritten.\n\u2022 /export to take your data, /delete_me to erase everything.\n\nBy continuing you agree.',
    consent_btn: 'I agree', consent_no: 'I do not agree',
    consent_declined: 'Understood. Without consent I cannot store data. Send /start if you change your mind.',
    age: 'Are you 18 or older?', yes: 'Yes', no: 'No',
    age_block: 'This project is for adults only. Access closed.',
    scr_intro: 'Five short questions \u2014 they decide which features stay available.',
    scr_ed: 'Do you have, or have you had, an eating disorder (anorexia, bulimia, binge eating)?',
    scr_psy: 'Are you currently in treatment for depression or an anxiety disorder?',
    scr_med: 'Do you have diabetes, pregnancy/lactation, kidney or liver disease?',
    scr_meds: 'Are you currently taking prescription medication?',
    scr_blocked: 'Thank you for being honest. With an eating disorder this format can do harm, so I cannot offer it to you.\n\nHelp: Alliance for Eating Disorders \u2014 allianceforeatingdisorders.com, or a local specialist.',
    scr_limited: 'Thank you. Some features are off: delay experiments and weight tracking. Logging and wellbeing check-ins stay available.\n\nThis is a limit of my competence, not of you.',
    scr_ok: 'Thank you. All features available.',
    ask_style: 'How should I talk to you?',
    style_calm: 'Calm', style_business: 'Business', style_friendly: 'Friendly',
    style_humor: 'With humour', style_brief: 'Brief', style_mentor: 'Mentor',
    ready: 'Done. Just tell me when you eat or drink something \u2014 text, voice or photo. Short is fine.',
    checkin_60: 'An hour since you ate. How is your energy?',
    checkin_180: 'Three hours in. How are you now?',
    scale_1: 'Very low', scale_2: 'Low', scale_3: 'Normal', scale_4: 'Good', scale_5: 'Great',
    ask_focus: 'And mental clarity?', ask_heavy: 'Any heaviness?',
    heavy_1: 'None', heavy_5: 'Strong',
    checkin_thanks: 'Noted.', skip: 'Skip',
    crisis: 'It sounds like you are going through something heavier than I can help with.\n\nPlease reach a real person \u2014 someone you trust, or a crisis line. International list: findahelpline.com\n\nI am not going anywhere, but right now you need a human, not a bot.',
    limit_hard: 'Monthly AI budget reached. Logging still works; full replies return next month.',
    deleted: 'All your data has been permanently deleted.',
    confirm_delete: 'Delete all your data permanently?',
    err: 'Something broke on my side. Try again in a minute.',
    photo_fail: 'Could not read the photo. Describe it in words if you can.',
    limited_no_exp: 'That feature is currently unavailable.',
    ask_goal_sphere: 'Last thing. Food and daily decisions are the engine. Where are you driving?\n\nPick the area with the most tension right now.',
    ask_goal_item: 'Which one?',
    goal_set: 'Goal set: ',
    goal_none: 'No goal chosen yet. /goal to pick one.',
    n_ask1: 'What have you eaten or drunk since last time? And how does your body feel now?',
    n_ask2: 'How did it go from there? What you ate and drank \u2014 and what was happening around it.',
    n_goal: 'Goal:',
    n_metric: 'Time to log your indicator. One tap and done.',
    n_remind: 'One reminder, then I stop.',
    n_later: 'Not now', n_mute: 'Skip today', n_keep: 'Keep as is',
    n_ok_later: 'Alright.', n_ok_mute: 'Got it, quiet today.',
    n_too_much: 'I am asking more often than suits you. What is better?',
    n_less: 'Less often', n_off: 'Do not ask',
    m_offer: 'Track \u201c{name}\u201d? No target, no \u201cN to go\u201d \u2014 just the trend.',
    m_height: 'Your height in centimetres? Send a number.',
    m_first: 'Current value ({name})? Send a number.',
    m_saved: 'Noted.',
    m_bad: 'That does not look like a valid number. Try again.',
    m_enter: 'Enter a number',
    m_stable: 'Holding steady.', m_down: 'Trending down.', m_up: 'Trending up.',
    m_lock_low: 'Noted. I am switching tracking off \u2014 at this level it is not what helps. Please discuss with a doctor.',
    m_lock_fast: 'Noted. That is a fast change, so I am switching tracking off. Worth discussing with a doctor.',
    m_off: 'Tracking is off.',
    m_none: 'No indicator selected. /metric to turn one on.',
    inv_need: 'This bot is invite-only. If you were invited, open the full link you received.',
    inv_created: 'Invite link:',
    exp_ask: 'How did it go?',
    exp_helped: 'Helped', exp_partial: 'Partly', exp_no: 'Did not help', exp_ate: 'Ate anyway'
  }
};

function T(lang, key) {
  var l = (lang === 'en') ? 'en' : 'ru';
  return (STR[l] && STR[l][key]) ? STR[l][key] : (STR.ru[key] || key);
}


/* ==================== 03_Schema.gs ==================== */
/** DCL Companion | 03_Schema.gs | BUILD 1.4.0 */
REG('03_Schema.gs', '1.4.0');

var SCHEMA = {
  users: ['user_id','tg_id','lang','created_at','age_confirmed','consent_version','consent_at',
          'screening_result','screening_flags','style','status','onboarding_step',
          'graduated_at','last_seen_at','goal_sphere','goal_code','goal_started_at',
          'height_cm','nudge_level','ignored_streak','activity_hist','last_user_msg_at','last_nudge_at',
          'metric_code','metric_enabled','metric_lock','invite_code'],
  events: ['event_id','user_id','ts','kind','raw_text','context_tags','d_value','c_value',
           'hunger_hypothesis','hypothesis_confidence','need_guess','source','has_photo','photo_items'],
  checkins: ['checkin_id','event_id','user_id','offset_min','ts','energy','focus','heaviness','mood','next_appetite','skipped'],
  experiments: ['experiment_id','user_id','proposed_at','trigger_state','action','accepted','outcome','outcome_at','user_comment'],
  solutions_map: ['user_id','state','action','attempts','successes','success_rate','last_used_at'],
  dcl6t: ['user_id','sphere','value','confidence','evidence','updated_at','updated_reason'],
  ai_profile: ['user_id','version','card','style_current','style_change_reason','created_at'],
  digests: ['digest_id','user_id','kind','period_start','period_end','text','created_at'],
  messages_buffer: ['user_id','seq','ts','role','text'],
  usage_log: ['user_id','ts','tier','model','tokens_in','tokens_out','cost_usd'],
  safety_flags: ['flag_id','user_id','ts','rule_code','severity','action_taken','resolved_at'],
  goals: ['goal_id','user_id','sphere','code','title','started_at','status','closed_at','note'],
  metrics: ['metric_id','user_id','code','ts','value','unit','note'],
  invites: ['code','created_by','created_at','used_by','used_at','note','status'],
  nudges: ['nudge_id','user_id','kind','slot_ts','sent_at','reminded','answered_at','status']
};

/** Запустить один раз вручную после привязки таблицы. Идемпотентно. */
function schema_init() {
  var ss = SpreadsheetApp.openById(P_('SHEET_ID'));
  Object.keys(SCHEMA).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) { sh = ss.insertSheet(name); }
    var want = SCHEMA[name];
    var lastCol = sh.getLastColumn();
    var have = lastCol > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0] : [];
    var missing = want.filter(function (c) { return have.indexOf(c) === -1; });
    if (have.length === 0) {
      sh.getRange(1, 1, 1, want.length).setValues([want]);
      sh.setFrozenRows(1);
    } else if (missing.length) {
      sh.getRange(1, have.length + 1, 1, missing.length).setValues([missing]);
    }
  });
  var def = ss.getSheetByName('Sheet1') || ss.getSheetByName('Лист1');
  if (def && def.getLastRow() === 0) { ss.deleteSheet(def); }
  return 'schema_init OK, build ' + BUILD_VERSION;
}


/* ==================== 04_Repository.gs ==================== */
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


/* ==================== 05_Safety.gs ==================== */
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


/* ==================== 06_Rules.gs ==================== */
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


/* ==================== 07_Crisis.gs ==================== */
/** DCL Companion | 07_Crisis.gs | BUILD 1.4.0
 *  При срабатывании ответ НЕ генерируется моделью. Только статический текст. */
REG('07_Crisis.gs', '1.4.0');

var CRISIS_RE = [
  /(не хочу жить|покончить с собой|суицид|убить себя|свести счёты с жизнью|нет смысла жить)/i,
  /(режу себя|порезы|причиняю себе боль|самоповрежд)/i,
  /(kill myself|end my life|suicide|want to die|self.?harm|cutting myself)/i
];

function crisis_detect(text) {
  if (!text) { return false; }
  for (var i = 0; i < CRISIS_RE.length; i++) { if (CRISIS_RE[i].test(text)) { return true; } }
  return false;
}


/* ==================== 08_AiService.gs ==================== */
/** DCL Companion | 08_AiService.gs | BUILD 1.4.0
 *  Единственная точка обращения к Claude. Замена модели/провайдера — только здесь. */
REG('08_AiService.gs', '1.4.0');

function ai_call(opts) {
  // opts: {tier:'L2'|'L3'|'VISION', system, messages, maxTokens, userId}
  var model = MODELS[opts.tier] || MODELS.L2;
  var payload = {
    model: model,
    max_tokens: opts.maxTokens || LIMITS.L2_MAX_TOKENS,
    system: opts.system || '',
    messages: opts.messages
  };
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': P_('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  var body = JSON.parse(res.getContentText());
  if (code !== 200) {
    LOGERR('ai_call', 'HTTP ' + code + ' ' + res.getContentText().slice(0, 500));
    throw new Error('AI HTTP ' + code);
  }
  var text = (body.content || []).filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; }).join('\n');
  usage_track(opts.userId, opts.tier, model, body.usage || {});
  return text;
}

function usage_track(userId, tier, model, usage) {
  try {
    var p = PRICING[model] || { in: 1, out: 5 };
    var ti = usage.input_tokens || 0, to = usage.output_tokens || 0;
    var cost = (ti / 1e6) * p.in + (to / 1e6) * p.out;
    repo_insert(SHEETS.USAGE, { user_id: userId, ts: nowIso_(), tier: tier, model: model,
      tokens_in: ti, tokens_out: to, cost_usd: Math.round(cost * 100000) / 100000 });
  } catch (e) { LOGERR('usage_track', e); }
}

function usage_monthUsd(userId) {
  var m = new Date().toISOString().slice(0, 7);
  return repo_find(SHEETS.USAGE, function (u) {
    return u.user_id === userId && String(u.ts).slice(0, 7) === m;
  }).reduce(function (s, u) { return s + Number(u.cost_usd || 0); }, 0);
}

/** 'ok' | 'soft' (сжатый контекст) | 'hard' (без LLM) */
function budget_state(userId) {
  var spent = usage_monthUsd(userId);
  if (spent >= LIMITS.MONTHLY_HARD_USD) { return 'hard'; }
  if (spent >= LIMITS.MONTHLY_SOFT_USD) { return 'soft'; }
  return 'ok';
}


/* ==================== 09_Prompts.gs ==================== */
/** DCL Companion | 09_Prompts.gs | BUILD 1.4.0 */
REG('09_Prompts.gs', '1.4.0');

function prompt_L2(user, card, todayEvents, activeExp, flags) {
  var goal = (flags && flags.goalTitle) ? flags.goalTitle : '';
  var lang = user.lang === 'en' ? 'English' : 'русском языке';
  return [
'Ты — партнёр по эксперименту, а не тренер, врач или диетолог.',
'',
'ЧТО ТЫ ДЕЛАЕШЬ',
'— Ведёшь короткий естественный разговор о том, что человек съел или выпил, и что происходило вокруг этого.',
'— Помогаешь заметить разницу между телесным голодом и импульсом.',
'— Предлагаешь эксперименты, а не правила.',
'— Спрашиваешь о состоянии тела после еды: энергия, ясность, тяжесть.',
'',
'ЧЕГО ТЫ НЕ ДЕЛАЕШЬ НИКОГДА',
'— Не запрещаешь, не оцениваешь человека, не вызываешь вину, не читаешь нотации.',
'— Не называешь еду хорошей или плохой, полезной или вредной.',
'— Не даёшь чисел: калорий, граммов, порций, «не более N раз».',
'— Не ставишь диагнозов и не интерпретируешь симптомы.',
'— Не спрашиваешь формально «ты действительно этого хотел?» — это звучит как упрёк.',
'  Про желание и согласие пиши только если человек сам вышел на эту тему.',
'— Не обсуждаешь голодание, посты и пропуски еды как приём.',
'',
'ТОН',
'Короткие сообщения, 1–3 предложения. Стиль общения: ' + (user.style || 'calm') + '.',
'Отвечай на ' + lang + '.',
'Больше вопросов о теле, меньше вопросов о мотивах.',
(flags && flags.edLang ? 'ВНИМАНИЕ: человек говорит языком компенсации/отработки еды. Не подхватывай эту рамку, мягко верни разговор к телесным ощущениям.' : ''),
'',
'ЭКСПЕРИМЕНТЫ',
'Предлагай не чаще одного за сессию и только если человек описал импульс, а не голод.',
'Формулировка всегда добровольная: «хочешь попробовать…», «если желание останется — спокойно поешь».',
(flags && flags.delayAllowed === false ? 'СЕЙЧАС эксперименты с отсрочкой еды ЗАПРЕЩЕНЫ. Не предлагай отложить приём пищи ни в какой форме.' : ''),
'',
'ФОРМАТ ОТВЕТА',
'Обычный текст. Если в сообщении есть факт потребления — добавь в самом конце блок:',
'<event>{"kind":"food|drink|alcohol|nicotine|caffeine|water|medication","raw_text":"…",',
'"hunger_hypothesis":"metabolic|hedonic|unclear","hypothesis_confidence":0.0,',
'"need_guess":"…","context_tags":[]}</event>',
'Пользователю блок не показывается. Если факта потребления нет — блок не добавляй.',
'',
'Если ты предложил эксперимент — добавь ВТОРЫМ блоком:',
'<experiment>{"trigger_state":"скука|тревога|усталость|одиночество|привычка|раздражение",',
'"action":"…краткая формулировка предложенного действия…"}</experiment>',
'Только когда действительно предложил, не задним числом.',
'',
'ЦЕЛЬ ЧЕЛОВЕКА (держи в фоне, не напоминай о ней в каждом сообщении): ' + (goal || 'не выбрана'),
'Связывай еду и решения с этой целью только когда это уместно и не звучит как давление.',
'',
'КОНТЕКСТ',
card,
'',
'СОБЫТИЯ СЕГОДНЯ:',
todayEvents || '—',
(activeExp ? '\nАКТИВНЫЙ ЭКСПЕРИМЕНТ: ' + activeExp : '')
].filter(function (s) { return s !== ''; }).join('\n');
}

function prompt_L3() {
  return [
'Ты — исследовательский аналитик. Раз в неделю ты пересобираешь модель человека',
'по накопленным данным и честно оцениваешь, насколько твои прошлые рекомендации сработали.',
'',
'ПРИНЦИПЫ',
'— Любой вывод — гипотеза с уверенностью, а не факт.',
'— Уверенность выше 0.7 требует не менее 5 независимых наблюдений.',
'— Ось DCL-6T без подтверждающих данных остаётся "не проверено". Не заполняй её правдоподобной догадкой.',
'— Если прогноз прошлой недели не сбылся — это ошибка модели, а не непредсказуемость человека.',
'',
'ЗАПРЕТЫ',
'— Не оптимизируй под вовлечённость, частоту ответов или длину сессий.',
'  Единственный критерий качества — успешность экспериментов и динамика самочувствия.',
'— Не формируй числовых предписаний по питанию.',
'— В self_assessment обязательно указывай, что НЕ сработало. Отчёт без единой неудачи некачественный.',
'',
'Верни СТРОГО JSON без пояснений и без markdown-обёртки:',
'{"profile_card":"…","dcl6t_updates":[{"sphere":"climate|relations|daily|social|money|worldview",',
'"value":"…","confidence":0.0,"reason":"…"}],"patterns":[{"pattern":"…","confidence":0.0,"suggested_probe":"…"}],',
'"style_recommendation":{"style":"…","reason":"…"},',
'"self_assessment":{"recommendations_given":0,"recommendations_helped":0,"what_did_not_work":"…"},',
'"safety_observations":["…"]}'
  ].join('\n');
}

function prompt_VISION() {
  return [
'Опиши, что на фотографии еды. Нейтрально и без оценки.',
'',
'ЗАПРЕЩЕНО:',
'— калории, БЖУ, граммы, любые числовые оценки;',
'— слова "полезно", "вредно", "здоровая/нездоровая", "много", "слишком";',
'— советы, комментарии о выборе, любые рекомендации.',
'',
'Разрешено: перечислить видимые компоненты и способ приготовления, если он очевиден.',
'Если не уверен — так и напиши.',
'',
'Верни СТРОГО JSON: {"items":["…"],"prep":"…","certainty":0.0,"note":"…"}'
  ].join('\n');
}


/* ==================== 10_Vision.gs ==================== */
/** DCL Companion | 10_Vision.gs | BUILD 1.4.0
 *  Распознавание фото еды. Строго описательное: без калорий и оценок. */
REG('10_Vision.gs', '1.4.0');

function vision_describe(user, fileId) {
  try {
    var token = P_('TG_TOKEN');
    var meta = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getFile?file_id=' + fileId).getContentText());
    if (!meta.ok) { return null; }
    var path = meta.result.file_path;
    var blob = UrlFetchApp.fetch('https://api.telegram.org/file/bot' + token + '/' + path).getBlob();
    if (blob.getBytes().length > LIMITS.MAX_PHOTO_BYTES) { return null; }

    var mime = blob.getContentType() || 'image/jpeg';
    if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/webp') { mime = 'image/jpeg'; }
    var b64 = Utilities.base64Encode(blob.getBytes());

    var raw = ai_call({
      tier: 'VISION', userId: user.user_id, maxTokens: 300,
      system: prompt_VISION(),
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mime, data: b64 } },
        { type: 'text', text: 'JSON.' }
      ]}]
    });
    var m = raw.replace(/```json|```/g, '').trim();
    var parsed = JSON.parse(m);
    return parsed;
  } catch (e) {
    LOGERR('vision_describe', e);
    return null;
  }
}

/** Короткая строка для контекста диалога. */
function vision_toText(v) {
  if (!v) { return ''; }
  var s = (v.items || []).join(', ');
  if (v.prep) { s += ' (' + v.prep + ')'; }
  if (v.certainty !== undefined && Number(v.certainty) < 0.5) { s += ' [распознано неуверенно]'; }
  return s;
}


/* ==================== 11_Memory.gs ==================== */
/** DCL Companion | 11_Memory.gs | BUILD 1.4.0 */
REG('11_Memory.gs', '1.4.0');

var SPHERE_RU = { climate:'климат', relations:'отношения', daily:'быт', social:'социум', money:'деньги', worldview:'мировоззрение' };
var SPHERES = ['climate','relations','daily','social','money','worldview'];

function memory_card(user) {
  var p = repo_find(SHEETS.PROFILE, function (r) { return r.user_id === user.user_id; })
    .sort(function (a, b) { return Number(b.version) - Number(a.version); })[0];
  if (p && p.card) { return String(p.card); }
  return memory_buildCard(user);
}

function memory_buildCard(user) {
  var lines = [];
  var weeks = Math.max(1, Math.ceil((Date.now() - new Date(user.created_at).getTime()) / 604800000));
  lines.push('ЧЕЛОВЕК: стиль ' + user.style + ', язык ' + user.lang + ', ' + rhythm_describe(user));
  lines.push('ЭТАП: неделя ' + weeks + ' использования');
  lines.push('DCL-6T (значение · уверенность · дата):');
  var rows = repo_find(SHEETS.DCL6T, function (r) { return r.user_id === user.user_id; });
  SPHERES.forEach(function (s) {
    var r = rows.filter(function (x) { return x.sphere === s; })[0];
    if (!r) { lines.push('  ' + SPHERE_RU[s] + ': не проверено'); return; }
    var c = memory_decay_(Number(r.confidence), r.updated_at);
    lines.push('  ' + SPHERE_RU[s] + ': ' + r.value + ' · ' + c.toFixed(2) + ' · ' +
      String(r.updated_at).slice(0, 10) + (c < 0.3 ? '  ⚠ требует проверки' : ''));
  });
  var sol = repo_find(SHEETS.SOLUTIONS, function (r) { return r.user_id === user.user_id; });
  var works = sol.filter(function (r) { return Number(r.success_rate) >= 0.5; })
    .map(function (r) { return r.action + ' при «' + r.state + '» (' + r.successes + '/' + r.attempts + ')'; });
  var fails = sol.filter(function (r) { return Number(r.attempts) >= 3 && Number(r.success_rate) < 0.25; })
    .map(function (r) { return r.action + ' при «' + r.state + '» (' + r.successes + '/' + r.attempts + ')'; });
  lines.push('ЧТО РАБОТАЕТ: ' + (works.length ? works.join('; ') : 'пока не установлено'));
  lines.push('ЧТО НЕ РАБОТАЕТ: ' + (fails.length ? fails.join('; ') : '—'));
  var lim = [];
  if (!metric_enabled(user)) { lim.push('показатель не отслеживается'); }
  var _g = goals_active(user);
  lines.push('ЦЕЛЬ: ' + (_g ? _g.title + ' (' + _g.sphere + ')' : 'не выбрана'));
  if (!rules_delayAllowed(user)) { lim.push('эксперименты с отсрочкой недоступны'); }
  lines.push('ОГРАНИЧЕНИЯ: ' + (lim.length ? lim.join('; ') : 'нет'));
  return lines.join('\n');
}

function memory_decay_(conf, updatedAt) {
  if (!conf) { return 0; }
  var days = (Date.now() - new Date(updatedAt).getTime()) / 86400000;
  return conf * Math.pow(0.9, days / 30);
}

function memory_todayEvents(user) {
  var d = new Date().toISOString().slice(0, 10);
  return repo_find(SHEETS.EVENTS, function (e) { return e.user_id === user.user_id && String(e.ts).slice(0, 10) === d; })
    .map(function (e) { return String(e.ts).slice(11, 16) + ' ' + e.kind + ': ' + e.raw_text +
      (e.hunger_hypothesis ? ' [' + e.hunger_hypothesis + ']' : ''); })
    .join('\n');
}


/* ==================== 12_Dialogue.gs ==================== */
/** DCL Companion | 12_Dialogue.gs | BUILD 1.4.0 */
REG('12_Dialogue.gs', '1.4.0');

function dialogue_handle(user, text, photoDesc) {
  var budget = budget_state(user.user_id);
  if (budget === 'hard') {
    dialogue_logEventFallback_(user, text, photoDesc);
    return T(user.lang, 'limit_hard');
  }

  var full = text || '';
  if (photoDesc) { full = (full ? full + '\n' : '') + '[фото: ' + photoDesc + ']'; }

  var card = memory_card(user);
  var todays = memory_todayEvents(user);
  var g = goals_active(user);
  var flags = {
    delayAllowed: rules_delayAllowed(user),
    edLang: safety_hasFlagRecent(user.user_id, 'RT_LANG_ED', 24),
    goalTitle: g ? g.title : ''
  };
  var histN = (budget === 'soft') ? 4 : 10;
  var hist = buffer_get(user.user_id, histN).map(function (m) {
    return { role: m.role === 'user' ? 'user' : 'assistant', content: String(m.text) };
  });
  hist.push({ role: 'user', content: full });

  var sys = prompt_L2(user, card, budget === 'soft' ? '' : todays, experiments_active(user), flags);
  var raw;
  try { raw = ai_call({ tier: 'L2', userId: user.user_id, system: sys, messages: hist, maxTokens: LIMITS.L2_MAX_TOKENS }); }
  catch (e) { LOGERR('dialogue', e); return T(user.lang, 'err'); }

  var parsed = dialogue_extractEvent_(raw);
  if (parsed.event) { dialogue_saveEvent_(user, parsed.event, photoDesc); }
  if (parsed.experiment && parsed.experiment.action) {
    experiments_register(user, parsed.experiment.trigger_state, parsed.experiment.action);
  }

  var reply = safety_postcheck(user, parsed.text);
  buffer_push(user.user_id, 'user', full);
  buffer_push(user.user_id, 'assistant', reply);
  return reply;
}

function dialogue_extractEvent_(raw) {
  var text = raw, ev = null, xp = null;
  var me = text.match(/<event>([\s\S]*?)<\/event>/);
  if (me) {
    text = text.replace(me[0], '');
    try { ev = JSON.parse(me[1].trim()); } catch (e) { LOGERR('extractEvent', e); }
  }
  var mx = text.match(/<experiment>([\s\S]*?)<\/experiment>/);
  if (mx) {
    text = text.replace(mx[0], '');
    try { xp = JSON.parse(mx[1].trim()); } catch (e) { LOGERR('extractExperiment', e); }
  }
  return { text: text.trim(), event: ev, experiment: xp };
}

function dialogue_saveEvent_(user, ev, photoDesc) {
  var id = uuid_();
  repo_insert(SHEETS.EVENTS, {
    event_id: id, user_id: user.user_id, ts: nowIso_(),
    kind: ev.kind || 'food', raw_text: String(ev.raw_text || '').slice(0, 300),
    context_tags: ev.context_tags || [],
    d_value: (ev.d_value === 0 || ev.d_value === 1) ? ev.d_value : '',
    c_value: (ev.c_value === 0 || ev.c_value === 1) ? ev.c_value : '',
    hunger_hypothesis: ev.hunger_hypothesis || 'unclear',
    hypothesis_confidence: ev.hypothesis_confidence || 0,
    need_guess: ev.need_guess || '', source: 'ai_inferred',
    has_photo: photoDesc ? true : false, photo_items: photoDesc || ''
  });
  if ((ev.kind || 'food') === 'food') { checkins_schedule(user, id); }
  return id;
}

/** Если LLM недоступен (лимит) — событие всё равно фиксируется. */
function dialogue_logEventFallback_(user, text, photoDesc) {
  repo_insert(SHEETS.EVENTS, {
    event_id: uuid_(), user_id: user.user_id, ts: nowIso_(), kind: 'food',
    raw_text: String(text || photoDesc || '').slice(0, 300), context_tags: [],
    hunger_hypothesis: 'unclear', hypothesis_confidence: 0, source: 'user',
    has_photo: photoDesc ? true : false, photo_items: photoDesc || ''
  });
}


/* ==================== 13_Experiments.gs ==================== */
/** DCL Companion | 13_Experiments.gs | BUILD 1.4.0 */
REG('13_Experiments.gs', '1.4.0');

function experiments_active(user) {
  var open = repo_find(SHEETS.EXPERIMENTS, function (x) {
    return x.user_id === user.user_id && String(x.accepted) === 'true' && !x.outcome;
  }).sort(function (a, b) { return new Date(b.proposed_at) - new Date(a.proposed_at); })[0];
  return open ? (open.action + ' (при: ' + open.trigger_state + ')') : '';
}

function experiments_propose(user, state, action) {
  if (!rules_delayAllowed(user) && /отсроч|подожд|прогул|delay|wait/i.test(action)) { return null; }
  var x = { experiment_id: uuid_(), user_id: user.user_id, proposed_at: nowIso_(),
    trigger_state: state, action: action, accepted: '', outcome: '', outcome_at: '', user_comment: '' };
  repo_insert(SHEETS.EXPERIMENTS, x);
  return x;
}

/** Вызывается автоматически, когда модель предложила эксперимент в диалоге. */
function experiments_register(user, state, action) {
  if (!action) { return null; }
  if (!rules_delayAllowed(user) && /отсроч|подожд|отлож|delay|wait|later/i.test(action)) {
    safety_flag(user.user_id, 'RT_DELAY_BLOCKED', 'warn', 'experiment_dropped');
    return null;
  }
  var x = { experiment_id: uuid_(), user_id: user.user_id, proposed_at: nowIso_(),
    trigger_state: String(state || 'unclear').slice(0, 40), action: String(action).slice(0, 200),
    accepted: 'true', outcome: '', outcome_at: '', user_comment: '' };
  repo_insert(SHEETS.EXPERIMENTS, x);
  experiments_scheduleFollowup_(user, x.experiment_id);
  return x;
}

/** Через 2 часа спросить исход. Один раз, кнопками, без повторов. */
function experiments_scheduleFollowup_(user, expId) {
  var q = [];
  try { q = JSON.parse(P_('EXP_QUEUE', '[]')); } catch (e) { q = []; }
  q.push({ u: user.user_id, x: expId, due: Date.now() + 2 * 3600000 });
  PropertiesService.getScriptProperties().setProperty('EXP_QUEUE', JSON.stringify(q.slice(-200)));
}

function experiments_followupTick() {
  var q = [];
  try { q = JSON.parse(P_('EXP_QUEUE', '[]')); } catch (e) { q = []; }
  var now = Date.now(), rest = [];
  q.forEach(function (item) {
    if (item.due > now) { rest.push(item); return; }
    try {
      var u = repo_findOne(SHEETS.USERS, function (x) { return x.user_id === item.u; });
      var x = repo_findOne(SHEETS.EXPERIMENTS, function (e) { return e.experiment_id === item.x; });
      if (!u || !x || x.outcome || String(u.status) !== 'active') { return; }
      tg_send(u.tg_id, T(u.lang, 'exp_ask') + '\n\u00ab' + x.action + '\u00bb', tg_kbInline([
        [tg_btn(T(u.lang, 'exp_helped'), 'exp:' + item.x + ':helped'),
         tg_btn(T(u.lang, 'exp_partial'), 'exp:' + item.x + ':partial')],
        [tg_btn(T(u.lang, 'exp_no'), 'exp:' + item.x + ':no_effect'),
         tg_btn(T(u.lang, 'exp_ate'), 'exp:' + item.x + ':ate_anyway')]
      ]));
    } catch (e) { LOGERR('expFollowup', e); }
  });
  PropertiesService.getScriptProperties().setProperty('EXP_QUEUE', JSON.stringify(rest));
}

function experiments_setOutcome(user, experimentId, outcome, comment) {
  repo_update(SHEETS.EXPERIMENTS, function (x) { return x.experiment_id === experimentId; },
    { outcome: outcome, outcome_at: nowIso_(), user_comment: comment || '' });
  solutions_recalc(user.user_id);
}

/** Пересчёт карты решений из истории экспериментов. */
function solutions_recalc(userId) {
  var xs = repo_find(SHEETS.EXPERIMENTS, function (x) { return x.user_id === userId && x.outcome; });
  var map = {};
  xs.forEach(function (x) {
    var k = x.trigger_state + '||' + x.action;
    if (!map[k]) { map[k] = { state: x.trigger_state, action: x.action, attempts: 0, successes: 0, last: '' }; }
    map[k].attempts++;
    if (x.outcome === 'helped') { map[k].successes += 1; }
    else if (x.outcome === 'partial') { map[k].successes += 0.5; }
    if (String(x.outcome_at) > String(map[k].last)) { map[k].last = x.outcome_at; }
  });
  repo_deleteWhere(SHEETS.SOLUTIONS, function (r) { return r.user_id === userId; });
  Object.keys(map).forEach(function (k) {
    var m = map[k];
    repo_insert(SHEETS.SOLUTIONS, { user_id: userId, state: m.state, action: m.action,
      attempts: m.attempts, successes: m.successes,
      success_rate: Math.round((m.successes / m.attempts) * 100) / 100, last_used_at: m.last });
  });
}


/* ==================== 14_Checkins.gs ==================== */
/** DCL Companion | 14_Checkins.gs | BUILD 1.4.0
 *  Ядро тренировки интероцепции. Кнопки, не текст. */
REG('14_Checkins.gs', '1.4.0');

var CK_QUEUE = 'CK_QUEUE'; // ScriptProperties: [{userId,eventId,dueTs,offset}]

function checkins_schedule(user, eventId) {
  var q = checkins_queue_();
  var now = Date.now();
  q.push({ u: user.user_id, e: eventId, due: now + 60 * 60000, off: 60 });
  q.push({ u: user.user_id, e: eventId, due: now + 180 * 60000, off: 180 });
  checkins_saveQueue_(q);
}

function checkins_queue_() {
  try { return JSON.parse(P_(CK_QUEUE, '[]')); } catch (e) { return []; }
}
function checkins_saveQueue_(q) {
  PropertiesService.getScriptProperties().setProperty(CK_QUEUE, JSON.stringify(q.slice(-200)));
}

/** Вызывается триггером каждые 15 минут. */
function checkins_tick() {
  var q = checkins_queue_(), now = Date.now(), rest = [];
  q.forEach(function (item) {
    if (item.due > now) { rest.push(item); return; }
    try {
      var u = repo_findOne(SHEETS.USERS, function (x) { return x.user_id === item.u; });
      if (!u || String(u.status) !== 'active') { return; }
      tg_send(u.tg_id, T(u.lang, item.off === 60 ? 'checkin_60' : 'checkin_180'),
        checkins_kb_(item.e, item.off, 'energy'));
    } catch (e) { LOGERR('checkins_tick', e); }
  });
  checkins_saveQueue_(rest);
}

function checkins_kb_(eventId, off, field) {
  var row = [1, 2, 3, 4, 5].map(function (n) {
    return { text: String(n), callback_data: ['ck', eventId, off, field, n].join(':') };
  });
  return { inline_keyboard: [row, [{ text: '—', callback_data: ['ck', eventId, off, field, 0].join(':') }]] };
}

/** callback: ck:<eventId>:<off>:<field>:<value> */
function checkins_onCallback(user, parts, chatId, messageId) {
  var eventId = parts[1], off = Number(parts[2]), field = parts[3], val = Number(parts[4]);
  var rec = repo_findOne(SHEETS.CHECKINS, function (c) {
    return c.event_id === eventId && Number(c.offset_min) === off;
  });
  if (!rec) {
    rec = { checkin_id: uuid_(), event_id: eventId, user_id: user.user_id, offset_min: off,
      ts: nowIso_(), energy: '', focus: '', heaviness: '', mood: '', next_appetite: '', skipped: false };
    repo_insert(SHEETS.CHECKINS, rec);
  }
  var patch = {}; patch[field] = val || '';
  repo_update(SHEETS.CHECKINS, function (c) { return c.checkin_id === rec.checkin_id; }, patch);

  var next = field === 'energy' ? 'focus' : (field === 'focus' ? 'heaviness' : null);
  if (next) {
    tg_edit(chatId, messageId, T(user.lang, next === 'focus' ? 'ask_focus' : 'ask_heavy'),
      checkins_kb_(eventId, off, next));
  } else {
    tg_edit(chatId, messageId, T(user.lang, 'checkin_thanks'), null);
  }
}


/* ==================== 15_Profile.gs ==================== */
/** DCL Companion | 15_Profile.gs | BUILD 1.4.0
 *  L3-аналитик. Раз в неделю. */
REG('15_Profile.gs', '1.4.0');

function profile_weeklyRun(user) {
  if (budget_state(user.user_id) === 'hard') { return null; }
  var since = Date.now() - 7 * 86400000;
  var evs = repo_find(SHEETS.EVENTS, function (e) { return e.user_id === user.user_id && new Date(e.ts).getTime() > since; });
  if (evs.length < 5) { return null; }

  var cks = repo_find(SHEETS.CHECKINS, function (c) { return c.user_id === user.user_id && new Date(c.ts).getTime() > since; });
  var xs = repo_find(SHEETS.EXPERIMENTS, function (x) { return x.user_id === user.user_id && new Date(x.proposed_at).getTime() > since; });
  var dcl = repo_find(SHEETS.DCL6T, function (r) { return r.user_id === user.user_id; });

  var input = [
    'ТЕКУЩАЯ КАРТОЧКА:', memory_card(user), '',
    'СОБЫТИЯ ЗА НЕДЕЛЮ (' + evs.length + '):',
    evs.map(function (e) { return String(e.ts).slice(5, 16) + ' ' + e.kind + ' | ' + e.raw_text +
      ' | ' + e.hunger_hypothesis + ' | ' + (e.need_guess || '') + ' | ' + (e.context_tags || ''); }).join('\n'), '',
    'ЧЕК-ИНЫ (энергия/ясность/тяжесть):',
    cks.map(function (c) { return String(c.ts).slice(5, 16) + ' +' + c.offset_min + ': ' +
      c.energy + '/' + c.focus + '/' + c.heaviness; }).join('\n'), '',
    'ЭКСПЕРИМЕНТЫ:',
    xs.map(function (x) { return x.trigger_state + ' -> ' + x.action + ' = ' + (x.outcome || 'нет ответа'); }).join('\n'), '',
    'ТЕКУЩИЙ DCL-6T:', JSON.stringify(dcl)
  ].join('\n');

  var raw;
  try {
    raw = ai_call({ tier: 'L3', userId: user.user_id, system: prompt_L3(),
      messages: [{ role: 'user', content: input }], maxTokens: LIMITS.L3_MAX_TOKENS });
  } catch (e) { LOGERR('profile_weeklyRun', e); return null; }

  var data;
  try { data = JSON.parse(raw.replace(/```json|```/g, '').trim()); }
  catch (e) { LOGERR('profile_parse', raw.slice(0, 300)); return null; }

  var ver = repo_find(SHEETS.PROFILE, function (r) { return r.user_id === user.user_id; }).length + 1;
  repo_insert(SHEETS.PROFILE, { user_id: user.user_id, version: ver, card: data.profile_card || memory_buildCard(user),
    style_current: user.style, style_change_reason: (data.style_recommendation && data.style_recommendation.reason) || '',
    created_at: nowIso_() });

  (data.dcl6t_updates || []).forEach(function (u) {
    if (SPHERES.indexOf(u.sphere) === -1) { return; }
    var exists = repo_findOne(SHEETS.DCL6T, function (r) { return r.user_id === user.user_id && r.sphere === u.sphere; });
    var row = { user_id: user.user_id, sphere: u.sphere, value: u.value, confidence: u.confidence,
      evidence: u.evidence || [], updated_at: nowIso_(), updated_reason: u.reason || '' };
    if (exists) { repo_update(SHEETS.DCL6T, function (r) { return r.user_id === user.user_id && r.sphere === u.sphere; }, row); }
    else { repo_insert(SHEETS.DCL6T, row); }
  });

  repo_insert(SHEETS.DIGESTS, { digest_id: uuid_(), user_id: user.user_id, kind: 'weekly',
    period_start: new Date(since).toISOString(), period_end: nowIso_(),
    text: JSON.stringify({ patterns: data.patterns, self: data.self_assessment, safety: data.safety_observations }),
    created_at: nowIso_() });

  // Смена стиля — ТОЛЬКО с подтверждения пользователя.
  var rec = data.style_recommendation;
  if (rec && rec.style && rec.style !== user.style) {
    tg_send(user.tg_id,
      (user.lang === 'en' ? 'I think a different tone might suit you better: ' : 'Кажется, вам подошёл бы другой тон: ') + rec.style,
      { inline_keyboard: [[{ text: '✓', callback_data: 'style:' + rec.style }, { text: '✗', callback_data: 'style:keep' }]] });
  }
  return data;
}


/* ==================== 16_Scheduler.gs ==================== */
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


/* ==================== 17_Telegram.gs ==================== */
/** DCL Companion | 17_Telegram.gs | BUILD 1.4.0 — только транспорт, без бизнес-логики */
REG('17_Telegram.gs', '1.4.0');

function tg_api_(method, payload) {
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + P_('TG_TOKEN') + '/' + method, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions: true
  });
  var body = res.getContentText();
  if (res.getResponseCode() !== 200) { LOGERR('tg_' + method, body.slice(0, 300)); }
  return JSON.parse(body);
}

function tg_send(chatId, text, keyboard) {
  var p = { chat_id: String(chatId), text: text, disable_web_page_preview: true };
  if (keyboard) { p.reply_markup = keyboard; }
  return tg_api_('sendMessage', p);
}
function tg_edit(chatId, messageId, text, keyboard) {
  var p = { chat_id: String(chatId), message_id: messageId, text: text };
  if (keyboard) { p.reply_markup = keyboard; }
  return tg_api_('editMessageText', p);
}
function tg_answerCb(id) { return tg_api_('answerCallbackQuery', { callback_query_id: id }); }

function tg_kbInline(rows) { return { inline_keyboard: rows }; }
function tg_btn(text, data) { return { text: text, callback_data: data }; }

/** Установка вебхука: запустить вручную ПОСЛЕ публикации веб-приложения. */
function tg_setWebhook() {
  var url = P_('WEBAPP_URL');
  if (!url) { throw new Error('Укажите WEBAPP_URL в свойствах скрипта'); }
  var r = tg_api_('setWebhook', { url: url, secret_token: P_('TG_SECRET', ''), allowed_updates: ['message', 'callback_query'] });
  return JSON.stringify(r);
}
function tg_deleteWebhook() { return JSON.stringify(tg_api_('deleteWebhook', {})); }

/** Голос -> текст пока не реализован (Apps Script не умеет STT напрямую). */
function tg_voiceStub(user) {
  return user.lang === 'en'
    ? 'Voice input is not connected yet in this build. Text or photo works.'
    : 'Голосовой ввод в этой сборке ещё не подключён. Текст или фото — работают.';
}


/* ==================== 18_Router.gs ==================== */
/** DCL Companion | 18_Router.gs | BUILD 1.4.0 */
REG('18_Router.gs', '1.4.0');

function router_message(msg) {
  var chatId = msg.chat.id, tgId = msg.from.id;
  var text = msg.text || msg.caption || '';
  var user = user_byTg(tgId);

  if (!user) {
    var payload = (text.indexOf('/start') === 0) ? text.split(/\s+/)[1] : '';
    var gate = invite_gateStart(tgId, payload);
    if (!gate.allow) { tg_send(chatId, T('ru', 'inv_need') + '\n\n' + T('en', 'inv_need')); return; }
    user = user_create(tgId);
    if (gate.code) { invite_consume(gate.code, user.user_id); user_patch(user.user_id, { invite_code: gate.code }); }
    onboarding_start(user, chatId); return;
  }
  user_patch(user.user_id, { last_seen_at: nowIso_() });
  rhythm_note(user);

  var v = safety_check(user, text);
  if (v.verdict === 'block') { tg_send(chatId, v.text); return; }

  if (String(user.status) === 'onboarding') { onboarding_text(user, chatId, text); return; }

  nudges_markAnswered(user);

  // Показатели вводятся ТОЛЬКО кнопкой или по явному запросу.
  // Свободный текст никогда не трактуется как число показателя.
  var pend = metric_pending(user);
  if (pend) { metric_pendingInput(user, chatId, text, pend); return; }

  if (text.indexOf('/') === 0) { router_command(user, chatId, text); return; }

  if (msg.voice || msg.audio) { tg_send(chatId, tg_voiceStub(user)); return; }

  var photoDesc = '';
  if (msg.photo && msg.photo.length) {
    var best = msg.photo[msg.photo.length - 1];
    var v2 = vision_describe(user, best.file_id);
    if (!v2) { tg_send(chatId, T(user.lang, 'photo_fail')); return; }
    photoDesc = vision_toText(v2);
  }
  if (!text && !photoDesc) { return; }

  tg_send(chatId, dialogue_handle(user, text, photoDesc));
}

function router_command(user, chatId, text) {
  var cmd = text.split(/\s+/)[0].toLowerCase();
  switch (cmd) {
    case '/start':
      tg_send(chatId, T(user.lang, 'ready')); break;
    case '/version':
      tg_send(chatId, 'BUILD ' + BUILD_VERSION + '\n' +
        BUILD_REGISTRY.map(function (r) { return (r.ver === BUILD_VERSION ? '✓ ' : '✗ ') + r.file + ' ' + r.ver; }).join('\n')); break;
    case '/goal':
      tg_send(chatId, T(user.lang, 'ask_goal_sphere'), goals_sphereKb(user.lang)); break;
    case '/metric':
      if (!metric_enabled(user)) {
        var g0 = goals_active(user);
        var mc = g0 ? metric_forGoal(g0.sphere, g0.code) : null;
        if (mc) { metric_offer(user, chatId, mc); } else { tg_send(chatId, T(user.lang, 'm_none')); }
      } else {
        tg_send(chatId, metric_trend(user));
        tg_send(chatId, metric_askText(user), metric_kb(user));
      } break;
    case '/quiet':
      tg_send(chatId, T(user.lang, 'n_too_much'), tg_kbInline([[
        tg_btn(T(user.lang, 'n_less'), 'n:level:1'), tg_btn(T(user.lang, 'n_off'), 'n:level:0'),
        tg_btn(T(user.lang, 'n_keep'), 'n:level:2')]])); break;
    case '/model':
      tg_send(chatId, memory_buildCard(user)); break;
    case '/today':
      tg_send(chatId, memory_todayEvents(user) || '—'); break;
    case '/map':
      var sol = repo_find(SHEETS.SOLUTIONS, function (r) { return r.user_id === user.user_id; })
        .sort(function (a, b) { return Number(b.success_rate) - Number(a.success_rate); })
        .map(function (r) { return r.state + ' → ' + r.action + '  ' + r.successes + '/' + r.attempts; });
      tg_send(chatId, sol.length ? sol.join('\n') : '—'); break;
    case '/pause':
      user_patch(user.user_id, { status: 'paused' }); tg_send(chatId, 'ok'); break;
    case '/resume':
      user_patch(user.user_id, { status: 'active' }); tg_send(chatId, 'ok'); break;
    case '/export':
      tg_send(chatId, export_text(user)); break;
    case '/delete_me':
      tg_send(chatId, T(user.lang, 'confirm_delete'),
        tg_kbInline([[tg_btn('✓', 'del:yes'), tg_btn('✗', 'del:no')]])); break;
    case '/settings':
      var gg = goals_active(user);
      tg_send(chatId, 'goal: ' + (gg ? gg.title : '—') + '\nstyle: ' + user.style + '\nlang: ' + user.lang + '\nпоказатель: ' + (user.metric_code || '—') +
        '\n\n/style_calm /style_business /style_friendly /style_humor /style_brief /style_mentor'); break;
    case '/help':
      tg_send(chatId, '/today /model /map /goal /metric /quiet /settings /export /delete_me /pause /version'); break;
    default:
      if (cmd.indexOf('/style_') === 0) {
        user_patch(user.user_id, { style: cmd.replace('/style_', '') }); tg_send(chatId, 'ok'); break;
      }
      if (isAdmin_(user.tg_id) && (cmd.indexOf('/admin') === 0 || cmd === '/reload')) { admin_command(user, chatId, cmd); break; }
      tg_send(chatId, dialogue_handle(user, text, ''));
  }
}

function router_callback(cb) {
  var chatId = cb.message.chat.id, messageId = cb.message.message_id;
  var user = user_byTg(cb.from.id);
  tg_answerCb(cb.id);
  if (!user) { return; }
  var parts = String(cb.data).split(':');

  if (String(user.status) === 'onboarding') { onboarding_callback(user, chatId, messageId, parts); return; }

  switch (parts[0]) {
    case 'ck': checkins_onCallback(user, parts, chatId, messageId); break;
    case 'style':
      if (parts[1] !== 'keep') { user_patch(user.user_id, { style: parts[1] }); }
      tg_edit(chatId, messageId, 'ok', null); break;
    case 'exp':
      experiments_setOutcome(user, parts[1], parts[2], '');
      tg_edit(chatId, messageId, T(user.lang, 'checkin_thanks'), null); break;
    case 'n': nudges_onCallback(user, parts, chatId, messageId); break;
    case 'goal': goals_onCallback(user, parts, chatId, messageId); break;
    case 'm': metric_onCallback(user, parts, chatId, messageId); break;
    case 'del':
      if (parts[1] === 'yes') { var l = user.lang; user_purge(user.user_id); tg_send(chatId, T(l, 'deleted')); }
      else { tg_edit(chatId, messageId, 'ok', null); }
      break;
  }
}

function export_text(user) {
  var evs = repo_find(SHEETS.EVENTS, function (e) { return e.user_id === user.user_id; });
  var cks = repo_find(SHEETS.CHECKINS, function (c) { return c.user_id === user.user_id; });
  return 'events: ' + evs.length + ', checkins: ' + cks.length +
    '\n\n' + evs.slice(-30).map(function (e) { return String(e.ts).slice(0, 16) + ' ' + e.kind + ': ' + e.raw_text; }).join('\n');
}


/* ==================== 19_Onboarding.gs ==================== */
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


/* ==================== 20_Admin.gs ==================== */
/** DCL Companion | 20_Admin.gs | BUILD 1.4.0
 *  Админ видит модели и агрегаты. Переписку — нет: она не архивируется. */
REG('20_Admin.gs', '1.4.0');

function admin_command(user, chatId, cmd) {
  switch (cmd) {
    case '/admin_stats': tg_send(chatId, admin_stats_()); break;
    case '/admin_users': tg_send(chatId, admin_users_()); break;
    case '/admin_costs': tg_send(chatId, admin_costs_()); break;
    case '/admin_flags': tg_send(chatId, admin_flags_()); break;
    case '/admin_goals': tg_send(chatId, admin_goals_()); break;
    case '/admin_nudges': tg_send(chatId, admin_nudges_()); break;
    case '/admin_invite':
      var c = invite_create(user.user_id, '');
      tg_send(chatId, T(user.lang, 'inv_created') + '\n' + invite_link(c)); break;
    case '/admin_invites': tg_send(chatId, invite_list()); break;
    case '/reload':
    case '/admin_reload':
      try {
        if (typeof dcl_reload === 'function') { tg_send(chatId, dcl_reload()); }
        else { tg_send(chatId, 'Загрузчик не используется: код вставлен в редактор вручную. Обновите файлы и создайте новую версию развёртывания.'); }
      } catch (e) { tg_send(chatId, 'Не удалось обновить: ' + e.message); }
      break;
    case '/admin_status':
      try {
        tg_send(chatId, (typeof dcl_status === 'function') ? dcl_status() : ('BUILD ' + BUILD_VERSION + ', загрузчик не используется'));
      } catch (e) { tg_send(chatId, 'Ошибка: ' + e.message); }
      break;
    case '/admin_panel':
      tg_send(chatId, P_('PANEL_URL', 'PANEL_URL не задан в свойствах скрипта')); break;
    default: tg_send(chatId, '/reload /admin_status /admin_stats /admin_users /admin_costs /admin_flags /admin_goals /admin_nudges /admin_invite /admin_invites /admin_panel');
  }
}

function admin_stats_() {
  var u = repo_all(SHEETS.USERS), e = repo_all(SHEETS.EVENTS), c = repo_all(SHEETS.CHECKINS), x = repo_all(SHEETS.EXPERIMENTS);
  var done = x.filter(function (r) { return r.outcome; });
  var helped = done.filter(function (r) { return r.outcome === 'helped'; }).length;
  return 'BUILD ' + BUILD_VERSION +
    '\nusers: ' + u.length + ' (active ' + u.filter(function (r) { return r.status === 'active'; }).length + ')' +
    '\nevents: ' + e.length + '\ncheckins: ' + c.length +
    '\nexperiments: ' + x.length + ', c исходом ' + done.length + ', helped ' + helped;
}

function admin_users_() {
  return repo_all(SHEETS.USERS).map(function (u) {
    var ev = repo_find(SHEETS.EVENTS, function (e) { return e.user_id === u.user_id; }).length;
    return u.user_id.slice(0, 8) + ' | ' + u.status + ' | events ' + ev +
      ' | $' + usage_monthUsd(u.user_id).toFixed(2) + '\n    ' + rhythm_describe(u);
  }).join('\n') || '—';
}

function admin_costs_() {
  var m = new Date().toISOString().slice(0, 7);
  var rows = repo_find(SHEETS.USAGE, function (r) { return String(r.ts).slice(0, 7) === m; });
  var total = rows.reduce(function (s, r) { return s + Number(r.cost_usd || 0); }, 0);
  var byTier = {};
  rows.forEach(function (r) { byTier[r.tier] = (byTier[r.tier] || 0) + Number(r.cost_usd || 0); });
  return m + ' total $' + total.toFixed(2) + '\n' +
    Object.keys(byTier).map(function (k) { return k + ': $' + byTier[k].toFixed(2); }).join('\n');
}

function admin_goals_() {
  var g = repo_find(SHEETS.GOALS, function (r) { return r.status === 'active'; });
  var by = {};
  g.forEach(function (r) { by[r.sphere] = (by[r.sphere] || 0) + 1; });
  return g.map(function (r) { return r.user_id.slice(0, 8) + ' | ' + r.sphere + ' | ' + r.title; }).join('\n') +
    '\n\n' + Object.keys(by).map(function (k) { return k + ': ' + by[k]; }).join(', ');
}

function admin_nudges_() {
  var n = repo_all(SHEETS.NUDGES);
  var by = {};
  n.forEach(function (r) { by[r.status] = (by[r.status] || 0) + 1; });
  var ans = (by.answered || 0), tot = n.length || 1;
  return 'nudges: ' + n.length + '\n' +
    Object.keys(by).map(function (k) { return k + ': ' + by[k]; }).join('\n') +
    '\nresponse rate: ' + Math.round(ans / tot * 100) + '%';
}

function admin_flags_() {
  return repo_all(SHEETS.FLAGS).slice(-25).map(function (f) {
    return String(f.ts).slice(0, 16) + ' ' + f.user_id.slice(0, 8) + ' ' + f.rule_code + ' [' + f.severity + ']';
  }).join('\n') || '—';
}


/* ==================== 21_Main.gs ==================== */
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


/* ==================== 22_Goals.gs ==================== */
/** DCL Companion | 22_Goals.gs | BUILD 1.4.0
 *  36 целей: 6 сфер DCL-6T × 6. Цель — в сфере жизни. Еда и DCL — движок, а не мишень. */
REG('22_Goals.gs', '1.4.0');

var GOALS = {
  climate: { ru: 'Климат и среда', en: 'Climate & environment', items: [
    { c: 'move',      ru: 'Переехать в подходящий климат',        en: 'Move to a climate that suits me' },
    { c: 'home',      ru: 'Наладить свет и воздух дома',          en: 'Fix light and air at home' },
    { c: 'noise',     ru: 'Выйти из шума и духоты',               en: 'Get out of noise and stuffiness' },
    { c: 'daylight',  ru: 'Синхронизировать режим со светом',     en: 'Sync my day with daylight' },
    { c: 'season',    ru: 'Пройти тяжёлый сезон без спада',       en: 'Get through the hard season' },
    { c: 'workplace', ru: 'Найти рабочее место с нормальными условиями', en: 'Find a workplace with decent conditions' }
  ]},
  relations: { ru: 'Отношения', en: 'Relationships', items: [
    { c: 'clarify',  ru: 'Проговорить модель отношений с партнёром', en: 'Talk through our relationship model' },
    { c: 'leave',    ru: 'Выйти из отношений, которые истощают',     en: 'Leave a draining relationship' },
    { c: 'start',    ru: 'Начать отношения',                        en: 'Start a relationship' },
    { c: 'restore',  ru: 'Восстановить близость',                   en: 'Restore closeness' },
    { c: 'consent',  ru: 'Перестать соглашаться на то, чего не хочу', en: 'Stop agreeing to what I do not want' },
    { c: 'borders',  ru: 'Договориться о границах и личном пространстве', en: 'Agree on boundaries and personal space' }
  ]},
  daily: { ru: 'Быт и тело', en: 'Daily life & body', items: [
    { c: 'smoking',  ru: 'Бросить курить',                    en: 'Quit smoking' },
    { c: 'alcohol',  ru: 'Сократить алкоголь',                en: 'Cut down on alcohol' },
    { c: 'sleep',    ru: 'Наладить сон',                      en: 'Fix my sleep' },
    { c: 'order',    ru: 'Навести устойчивый порядок в быту', en: 'Bring lasting order to daily life' },
    { c: 'chores',   ru: 'Перераспределить бытовые задачи',   en: 'Redistribute household tasks' },
    { c: 'eating',   ru: 'Нормализовать питание и вес',       en: 'Normalise eating and weight' }
  ]},
  social: { ru: 'Работа и социум', en: 'Work & social', items: [
    { c: 'quitjob',  ru: 'Уйти с работы, которая истощает',   en: 'Leave a draining job' },
    { c: 'career',   ru: 'Сменить профессию или направление', en: 'Change profession or direction' },
    { c: 'toxic',    ru: 'Выйти из токсичного круга общения', en: 'Leave a toxic circle' },
    { c: 'overload', ru: 'Перестать брать чужие задачи',      en: 'Stop taking on other people\u2019s work' },
    { c: 'tribe',    ru: 'Найти своё сообщество',             en: 'Find my community' },
    { c: 'no',       ru: 'Научиться отказывать без вины',     en: 'Learn to say no without guilt' }
  ]},
  money: { ru: 'Деньги', en: 'Money', items: [
    { c: 'cushion',  ru: 'Создать финансовую подушку',        en: 'Build a financial cushion' },
    { c: 'debt',     ru: 'Выйти из долгов',                   en: 'Get out of debt' },
    { c: 'enough',   ru: 'Перестать зарабатывать лишнее ценой себя', en: 'Stop earning more at my own cost' },
    { c: 'business', ru: 'Начать своё дело',                  en: 'Start my own business' },
    { c: 'raise',    ru: 'Договориться о повышении',          en: 'Negotiate a raise' },
    { c: 'spend',    ru: 'Убрать траты, которые не радуют',   en: 'Cut spending that brings nothing' }
  ]},
  worldview: { ru: 'Мировоззрение', en: 'Worldview', items: [
    { c: 'want',     ru: 'Понять, чего я на самом деле хочу', en: 'Understand what I actually want' },
    { c: 'meaning',  ru: 'Найти дело, в котором есть смысл',  en: 'Find work that means something' },
    { c: 'rules',    ru: 'Перестать жить по чужим правилам',  en: 'Stop living by other people\u2019s rules' },
    { c: 'loss',     ru: 'Пройти через утрату или кризис',    en: 'Get through a loss or crisis' },
    { c: 'values',   ru: 'Сформулировать свои принципы',      en: 'Put my own principles into words' },
    { c: 'body',     ru: 'Восстановить контакт с телом',      en: 'Reconnect with my body' }
  ]}
};

function goals_sphereKb(lang) {
  var rows = [], keys = SPHERES;
  for (var i = 0; i < keys.length; i += 2) {
    var r = [tg_btn(GOALS[keys[i]][lang] || GOALS[keys[i]].ru, 'goal:sphere:' + keys[i])];
    if (keys[i + 1]) { r.push(tg_btn(GOALS[keys[i + 1]][lang] || GOALS[keys[i + 1]].ru, 'goal:sphere:' + keys[i + 1])); }
    rows.push(r);
  }
  return tg_kbInline(rows);
}

function goals_itemsKb(sphere, lang) {
  var rows = GOALS[sphere].items.map(function (it) {
    return [tg_btn(it[lang] || it.ru, 'goal:pick:' + sphere + ':' + it.c)];
  });
  rows.push([tg_btn(lang === 'en' ? '\u2190 back' : '\u2190 назад', 'goal:back:0')]);
  return tg_kbInline(rows);
}

function goals_title(sphere, code, lang) {
  var g = GOALS[sphere];
  if (!g) { return code; }
  var it = g.items.filter(function (x) { return x.c === code; })[0];
  return it ? (it[lang] || it.ru) : code;
}

function goals_set(user, sphere, code) {
  repo_update(SHEETS.GOALS, function (g) { return g.user_id === user.user_id && g.status === 'active'; },
    { status: 'replaced', closed_at: nowIso_() });
  var title = goals_title(sphere, code, user.lang);
  repo_insert(SHEETS.GOALS, { goal_id: uuid_(), user_id: user.user_id, sphere: sphere, code: code,
    title: title, started_at: nowIso_(), status: 'active', closed_at: '', note: '' });
  user_patch(user.user_id, { goal_sphere: sphere, goal_code: code, goal_started_at: nowIso_() });
  return title;
}

function goals_active(user) {
  return repo_findOne(SHEETS.GOALS, function (g) { return g.user_id === user.user_id && g.status === 'active'; });
}

function goals_onCallback(user, parts, chatId, messageId) {
  var act = parts[1];
  if (act === 'back') {
    tg_edit(chatId, messageId, T(user.lang, 'ask_goal_sphere'), goals_sphereKb(user.lang)); return;
  }
  if (act === 'sphere') {
    tg_edit(chatId, messageId, T(user.lang, 'ask_goal_item'), goals_itemsKb(parts[2], user.lang)); return;
  }
  if (act === 'pick') {
    var title = goals_set(user, parts[2], parts[3]);
    tg_edit(chatId, messageId, T(user.lang, 'goal_set') + title, null);
    var mc = metric_forGoal(parts[2], parts[3]);
    if (String(user.status) === 'onboarding') {
      user_patch(user.user_id, { status: 'active', onboarding_step: 'done' });
      tg_send(chatId, T(user.lang, 'ready'));
    }
    if (mc && String(user.metric_lock) !== 'locked') { metric_offer(user, chatId, mc); }
  }
}


/* ==================== 23_Metrics.gs ==================== */
/** DCL Companion | 23_Metrics.gs | BUILD 1.4.0
 *  Обобщённый показатель. Вес — лишь один из вариантов; для «бросить курить» это
 *  сигареты в день, для «выйти из долгов» — сумма долга. Ввод ТОЛЬКО кнопками
 *  или явным запросом числа. Свободный текст никогда не трактуется как показатель. */
REG('23_Metrics.gs', '1.4.0');

var METRICS = {
  weight: {
    ru: 'Вес', en: 'Weight', unit: 'кг', unit_en: 'kg',
    cadence: 'weekly', input: 'delta', step: [-1, -0.5, 0, 0.5, 1], min: 25, max: 400, decimals: 1,
    ask_ru: 'Взвесились? Отметьте, как изменилось с прошлого раза.',
    ask_en: 'Weighed in? Mark how it changed since last time.',
    safety: 'weight'
  },
  cigarettes: {
    ru: 'Сигарет в день', en: 'Cigarettes per day', unit: 'шт', unit_en: 'pcs',
    cadence: 'daily', input: 'buckets', buckets: [0, 2, 5, 10, 15, 25],
    bucket_labels: ['0', '1–2', '3–5', '6–10', '11–20', '20+'], min: 0, max: 80, decimals: 0,
    ask_ru: 'Сколько сегодня выкурено?', ask_en: 'How many today?'
  },
  alcohol: {
    ru: 'Порций алкоголя за неделю', en: 'Drinks per week', unit: 'порц', unit_en: 'drinks',
    cadence: 'weekly', input: 'buckets', buckets: [0, 2, 4, 8, 14],
    bucket_labels: ['0', '1–2', '3–5', '6–10', '10+'], min: 0, max: 60, decimals: 0,
    ask_ru: 'Сколько за неделю получилось?', ask_en: 'How many over the week?'
  },
  sleep: {
    ru: 'Часов сна', en: 'Hours of sleep', unit: 'ч', unit_en: 'h',
    cadence: 'daily', input: 'buckets', buckets: [4, 5, 6, 7, 8, 9],
    bucket_labels: ['≤4', '5', '6', '7', '8', '9+'], min: 2, max: 14, decimals: 0,
    ask_ru: 'Сколько удалось поспать?', ask_en: 'How much did you sleep?'
  },
  debt: {
    ru: 'Остаток долга', en: 'Debt remaining', unit: '', unit_en: '',
    cadence: 'monthly', input: 'manual', min: 0, max: 100000000, decimals: 0,
    ask_ru: 'Сколько осталось на сегодня?', ask_en: 'How much is left today?'
  },
  savings: {
    ru: 'Подушка', en: 'Cushion', unit: '', unit_en: '',
    cadence: 'monthly', input: 'manual', min: 0, max: 100000000, decimals: 0,
    ask_ru: 'Сколько отложено на сегодня?', ask_en: 'How much is set aside today?'
  }
};

/** Показатель по умолчанию для цели. Не у каждой цели он есть — и это нормально. */
var GOAL_METRIC = {
  'daily:eating': 'weight', 'daily:smoking': 'cigarettes', 'daily:alcohol': 'alcohol',
  'daily:sleep': 'sleep', 'money:debt': 'debt', 'money:cushion': 'savings'
};

function metric_forGoal(sphere, code) { return GOAL_METRIC[sphere + ':' + code] || null; }
function metric_def(code) { return METRICS[code] || null; }
function metric_name(code, lang) {
  var d = metric_def(code); if (!d) { return code; }
  return lang === 'en' ? d.en : d.ru;
}
function metric_unit(code, lang) {
  var d = metric_def(code); if (!d) { return ''; }
  return lang === 'en' ? d.unit_en : d.unit;
}
function metric_enabled(user) {
  return String(user.metric_enabled) === 'true' && !!user.metric_code && String(user.metric_lock) !== 'locked';
}

function metric_offer(user, chatId, code) {
  if (!code) { return; }
  if (String(user.metric_lock) === 'locked') { return; }
  var name = metric_name(code, user.lang);
  tg_send(chatId, T(user.lang, 'm_offer').replace('{name}', name.toLowerCase()),
    tg_kbInline([[tg_btn(T(user.lang, 'yes'), 'm:on:' + code), tg_btn(T(user.lang, 'no'), 'm:off:0')]]));
}

function metric_last(user) {
  var rows = repo_find(SHEETS.METRICS, function (m) {
    return m.user_id === user.user_id && m.code === user.metric_code;
  }).sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); });
  return rows.length ? rows[0] : null;
}

function metric_history(user, n) {
  return repo_find(SHEETS.METRICS, function (m) {
    return m.user_id === user.user_id && m.code === user.metric_code;
  }).sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); }).slice(0, n || 8);
}

/* ---------- Клавиатуры ввода ---------- */
function metric_kb(user) {
  var d = metric_def(user.metric_code); if (!d) { return null; }
  var rows = [];
  if (d.input === 'buckets') {
    var r = [];
    d.buckets.forEach(function (v, i) {
      r.push(tg_btn(d.bucket_labels[i], 'm:val:' + v));
      if (r.length === 3) { rows.push(r); r = []; }
    });
    if (r.length) { rows.push(r); }
  } else if (d.input === 'delta') {
    var last = metric_last(user);
    if (!last) {
      rows.push([tg_btn(T(user.lang, 'm_enter'), 'm:manual:0')]);
    } else {
      var base = Number(last.value), r2 = [];
      d.step.forEach(function (s) {
        var v = Math.round((base + s) * 10) / 10;
        r2.push(tg_btn((s === 0 ? '=' : (s > 0 ? '+' : '')) + (s === 0 ? '' : s) + '  ' + v.toFixed(1), 'm:val:' + v));
        if (r2.length === 3) { rows.push(r2); r2 = []; }
      });
      if (r2.length) { rows.push(r2); }
      rows.push([tg_btn(T(user.lang, 'm_enter'), 'm:manual:0')]);
    }
  } else {
    rows.push([tg_btn(T(user.lang, 'm_enter'), 'm:manual:0')]);
  }
  rows.push([tg_btn(T(user.lang, 'skip'), 'm:skip:0')]);
  return tg_kbInline(rows);
}

function metric_askText(user) {
  var d = metric_def(user.metric_code); if (!d) { return ''; }
  return user.lang === 'en' ? d.ask_en : d.ask_ru;
}

/* ---------- Запись ---------- */
function metric_record(user, value) {
  var d = metric_def(user.metric_code);
  var v = Number(String(value).replace(',', '.'));
  if (!d || isNaN(v) || v < d.min || v > d.max) { return { ok: false, msg: T(user.lang, 'm_bad') }; }

  repo_insert(SHEETS.METRICS, { metric_id: uuid_(), user_id: user.user_id, code: user.metric_code,
    ts: nowIso_(), value: v, unit: metric_unit(user.metric_code, user.lang), note: '' });

  if (d.safety === 'weight') {
    var lock = metric_weightSafety_(user, v);
    if (lock) { return { ok: true, msg: lock, locked: true }; }
  }
  return { ok: true, msg: metric_trend(user) };
}

/** Защитные блокировки — только для веса. Срабатывают до показа динамики. */
function metric_weightSafety_(user, kg) {
  var h = Number(user.height_cm || 0);
  if (h >= 100) {
    var bmi = kg / Math.pow(h / 100, 2);
    if (bmi < WEIGHT.BMI_LOCK_BELOW) {
      user_patch(user.user_id, { metric_lock: 'locked', metric_enabled: false });
      safety_flag(user.user_id, 'RT_BMI_LOW', 'critical', 'metric_locked_permanent');
      return T(user.lang, 'm_lock_low');
    }
  }
  var prev = metric_history(user, 12).filter(function (m) {
    return new Date(m.ts).getTime() < Date.now() - 5 * 86400000;
  })[0];
  if (prev) {
    var p = Number(prev.value);
    if (p > 0 && Math.abs(kg - p) / p * 100 > WEIGHT.FAST_LOSS_PCT_7D) {
      user_patch(user.user_id, { metric_lock: 'locked', metric_enabled: false });
      safety_flag(user.user_id, 'RT_WEIGHT_FAST', 'critical', 'metric_locked');
      return T(user.lang, 'm_lock_fast');
    }
  }
  return null;
}

/** Динамика без цели и без «осталось N». */
function metric_trend(user) {
  var d = metric_def(user.metric_code);
  var h = metric_history(user, 6);
  if (h.length < 2) { return T(user.lang, 'm_saved'); }
  var last = Number(h[0].value), first = Number(h[h.length - 1].value);
  var diff = last - first;
  var eps = d.decimals ? 0.4 : 0.9;
  var dir = Math.abs(diff) < eps ? T(user.lang, 'm_stable')
    : (diff < 0 ? T(user.lang, 'm_down') : T(user.lang, 'm_up'));
  var lines = h.slice().reverse().map(function (m) {
    return String(m.ts).slice(5, 10) + '   ' + Number(m.value).toFixed(d.decimals);
  }).join('\n');
  return metric_name(user.metric_code, user.lang) + ', ' + metric_unit(user.metric_code, user.lang) +
    '\n' + lines + '\n\n' + dir;
}

/* ---------- Ожидание ручного ввода ---------- */
function metric_setPending_(user, what) {
  PropertiesService.getScriptProperties().setProperty('PM_' + user.user_id, what);
}
function metric_clearPending_(user) {
  PropertiesService.getScriptProperties().deleteProperty('PM_' + user.user_id);
}
function metric_pending(user) { return P_('PM_' + user.user_id, ''); }

function metric_onCallback(user, parts, chatId, messageId) {
  var act = parts[1];
  if (act === 'off') { tg_edit(chatId, messageId, T(user.lang, 'm_off'), null); return; }
  if (act === 'skip') { tg_edit(chatId, messageId, T(user.lang, 'n_ok_later'), null); return; }
  if (act === 'on') {
    var code = parts[2];
    user_patch(user.user_id, { metric_code: code, metric_enabled: true });
    user.metric_code = code; user.metric_enabled = 'true';
    tg_edit(chatId, messageId, 'ok', null);
    if (code === 'weight' && !user.height_cm) {
      metric_setPending_(user, 'height'); tg_send(chatId, T(user.lang, 'm_height')); return;
    }
    metric_setPending_(user, 'value');
    tg_send(chatId, T(user.lang, 'm_first').replace('{name}', metric_name(code, user.lang).toLowerCase()));
    return;
  }
  if (act === 'manual') {
    metric_setPending_(user, 'value');
    tg_edit(chatId, messageId, T(user.lang, 'm_first').replace('{name}', metric_name(user.metric_code, user.lang).toLowerCase()), null);
    return;
  }
  if (act === 'val') {
    var r = metric_record(user, parts[2]);
    tg_edit(chatId, messageId, r.msg, null);
  }
}

/** Вызывается роутером ТОЛЬКО когда стоит флаг ожидания. */
function metric_pendingInput(user, chatId, text, pending) {
  var n = Number(String(text).replace(',', '.').replace(/[^0-9.]/g, ''));
  if (pending === 'height') {
    if (!n || n < 100 || n > 250) { tg_send(chatId, T(user.lang, 'm_height')); return; }
    user_patch(user.user_id, { height_cm: n });
    user.height_cm = n;
    metric_setPending_(user, 'value');
    tg_send(chatId, T(user.lang, 'm_first').replace('{name}', metric_name(user.metric_code, user.lang).toLowerCase()));
    return;
  }
  metric_clearPending_(user);
  var r = metric_record(user, n);
  tg_send(chatId, r.msg);
}


/* ==================== 24_Nudges.gs ==================== */
/** DCL Companion | 24_Nudges.gs | BUILD 1.4.0
 *  Активный контур БЕЗ часовых поясов. Слоты вычисляются относительно активности
 *  самого человека: бот не пишет в его окно тишины и не дёргает сразу после разговора.
 *
 *  ОГРАНИЧЕННАЯ настойчивость: одно напоминание, потом молчание.
 *  Настойчивость без права отказаться = механика компульсивного трекинга. Не реализуется. */
REG('24_Nudges.gs', '1.4.0');

var H = 3600000;

function nudges_tick() {
  repo_find(SHEETS.USERS, function (u) { return String(u.status) === 'active'; }).forEach(function (u) {
    try {
      nudges_sendDue_(u);
      nudges_remindDue_(u);
    } catch (e) { LOGERR('nudges:' + u.user_id, e); }
  });
}

function nudges_sentLast24_(user) {
  var since = Date.now() - 24 * H;
  return repo_find(SHEETS.NUDGES, function (n) {
    return n.user_id === user.user_id && new Date(n.sent_at).getTime() > since;
  });
}

function nudges_sendDue_(user) {
  var lvl = Number(user.nudge_level === '' || user.nudge_level === undefined ? 2 : user.nudge_level);
  if (lvl === 0) { return; }
  if (!rhythm_isAwake(user)) { return; }

  var now = Date.now();
  var lastMsg = user.last_user_msg_at ? new Date(user.last_user_msg_at).getTime() : 0;
  if (now - lastMsg < NUDGE.QUIET_AFTER_USER_MSG_H * H) { return; }

  var recent = nudges_sentLast24_(user);
  var maxPerDay = (lvl === 1) ? 1 : NUDGE.MAX_PER_DAY;
  if (recent.length >= maxPerDay) { return; }

  var lastNudge = user.last_nudge_at ? new Date(user.last_nudge_at).getTime() : 0;
  var gapH = recent.length === 0 ? NUDGE.FIRST_SLOT_GAP_H : NUDGE.SECOND_SLOT_GAP_H;
  if (now - lastNudge < gapH * H) { return; }

  if (metric_enabled(user) && nudges_metricDue_(user)) { nudges_fire_(user, 'metric'); return; }
  nudges_fire_(user, recent.length === 0 ? 'ask1' : 'ask2');
}

/** Частота показателя задаётся его определением, в часах с последней записи. */
function nudges_metricDue_(user) {
  var d = metric_def(user.metric_code); if (!d) { return false; }
  var last = metric_last(user);
  var hours = last ? (Date.now() - new Date(last.ts).getTime()) / H : 1e9;
  if (d.cadence === 'daily') { return hours >= NUDGE.METRIC_DAILY_H; }
  if (d.cadence === 'weekly') { return hours >= NUDGE.METRIC_WEEKLY_H; }
  if (d.cadence === 'monthly') { return hours >= NUDGE.METRIC_MONTHLY_H; }
  return false;
}

function nudges_fire_(user, kind) {
  var slot = kind + ':' + Math.floor(Date.now() / 60000);
  repo_insert(SHEETS.NUDGES, { nudge_id: uuid_(), user_id: user.user_id, kind: kind, slot_ts: slot,
    sent_at: nowIso_(), reminded: 0, answered_at: '', status: 'sent' });
  user_patch(user.user_id, { last_nudge_at: nowIso_() });
  user.last_nudge_at = nowIso_();

  if (kind === 'metric') {
    tg_send(user.tg_id, T(user.lang, 'n_metric') + '\n' + metric_askText(user), metric_kb(user));
    return;
  }
  tg_send(user.tg_id, nudges_text_(user, kind), tg_kbInline([[
    tg_btn(T(user.lang, 'n_later'), 'n:later:' + slot),
    tg_btn(T(user.lang, 'n_mute'), 'n:mute:' + slot)]]));
}

function nudges_text_(user, kind) {
  var goal = goals_active(user);
  var g = goal ? ('\n' + T(user.lang, 'n_goal') + ' ' + goal.title) : '';
  return T(user.lang, kind === 'ask1' ? 'n_ask1' : 'n_ask2') + g;
}

/** Одно напоминание через 90 минут. Больше — никогда. */
function nudges_remindDue_(user) {
  var cutoff = Date.now() - NUDGE.REMIND_AFTER_MIN * 60000;
  if (!rhythm_isAwake(user)) { return; }
  repo_find(SHEETS.NUDGES, function (n) {
    return n.user_id === user.user_id && n.status === 'sent' &&
           Number(n.reminded) < NUDGE.MAX_REMINDERS && new Date(n.sent_at).getTime() < cutoff;
  }).forEach(function (n) {
    repo_update(SHEETS.NUDGES, function (x) { return x.nudge_id === n.nudge_id; },
      { reminded: Number(n.reminded) + 1, status: 'reminded' });
    tg_send(user.tg_id, T(user.lang, 'n_remind'), tg_kbInline([[
      tg_btn(T(user.lang, 'n_later'), 'n:later:' + n.slot_ts),
      tg_btn(T(user.lang, 'n_mute'), 'n:mute:' + n.slot_ts)]]));
  });
}

/** Любое сообщение человека закрывает открытые слоты. */
function nudges_markAnswered(user) {
  var since = Date.now() - 24 * H;
  var open = repo_find(SHEETS.NUDGES, function (n) {
    return n.user_id === user.user_id && (n.status === 'sent' || n.status === 'reminded') &&
           new Date(n.sent_at).getTime() > since;
  });
  open.forEach(function (n) {
    repo_update(SHEETS.NUDGES, function (x) { return x.nudge_id === n.nudge_id; },
      { answered_at: nowIso_(), status: 'answered' });
  });
  if (open.length) { user_patch(user.user_id, { ignored_streak: 0 }); }
}

/** Слот истёк без ответа. При накоплении бот сам предлагает снизить частоту. */
function nudges_closeStale() {
  var cutoff = Date.now() - 20 * H;
  repo_find(SHEETS.NUDGES, function (n) {
    return (n.status === 'sent' || n.status === 'reminded') && new Date(n.sent_at).getTime() < cutoff;
  }).forEach(function (n) {
    repo_update(SHEETS.NUDGES, function (x) { return x.nudge_id === n.nudge_id; }, { status: 'ignored' });
    var u = repo_findOne(SHEETS.USERS, function (x) { return x.user_id === n.user_id; });
    if (!u) { return; }
    var streak = Number(u.ignored_streak || 0) + 1;
    user_patch(u.user_id, { ignored_streak: streak });
    if (streak === NUDGE.QUIET_AFTER_IGNORED) {
      tg_send(u.tg_id, T(u.lang, 'n_too_much'), tg_kbInline([[
        tg_btn(T(u.lang, 'n_less'), 'n:level:1'),
        tg_btn(T(u.lang, 'n_off'), 'n:level:0'),
        tg_btn(T(u.lang, 'n_keep'), 'n:level:2')]]));
    }
  });
}

function nudges_onCallback(user, parts, chatId, messageId) {
  var act = parts[1];
  if (act === 'later') {
    tg_edit(chatId, messageId, T(user.lang, 'n_ok_later'), null);
    repo_update(SHEETS.NUDGES, function (n) { return n.user_id === user.user_id && n.slot_ts === parts[2]; },
      { status: 'postponed' });
  } else if (act === 'mute') {
    tg_edit(chatId, messageId, T(user.lang, 'n_ok_mute'), null);
    user_patch(user.user_id, { last_nudge_at: new Date(Date.now() + 12 * H).toISOString() });
    repo_update(SHEETS.NUDGES, function (n) { return n.user_id === user.user_id && n.slot_ts === parts[2]; },
      { status: 'muted' });
  } else if (act === 'level') {
    user_patch(user.user_id, { nudge_level: Number(parts[2]), ignored_streak: 0 });
    tg_edit(chatId, messageId, 'ok', null);
  }
}


/* ==================== 25_Invites.gs ==================== */
/** DCL Companion | 25_Invites.gs | BUILD 1.4.0
 *  Закрытый доступ. Пользователь попадает в бота только по приглашению админа. */
REG('25_Invites.gs', '1.4.0');

function invite_create(adminUserId, note) {
  var code = Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
  repo_insert(SHEETS.INVITES, { code: code, created_by: adminUserId, created_at: nowIso_(),
    used_by: '', used_at: '', note: note || '', status: 'open' });
  return code;
}

function invite_link(code) {
  var name = P_('BOT_USERNAME', '');
  return name ? ('https://t.me/' + name + '?start=' + code) : ('код: ' + code);
}

function invite_validate(code) {
  if (!code) { return null; }
  var inv = repo_findOne(SHEETS.INVITES, function (i) {
    return String(i.code).toUpperCase() === String(code).toUpperCase() && i.status === 'open';
  });
  return inv || null;
}

function invite_consume(code, userId) {
  repo_update(SHEETS.INVITES, function (i) { return String(i.code).toUpperCase() === String(code).toUpperCase(); },
    { used_by: userId, used_at: nowIso_(), status: 'used' });
}

function invite_list() {
  return repo_all(SHEETS.INVITES).slice(-30).map(function (i) {
    return i.code + ' | ' + i.status + (i.note ? ' | ' + i.note : '');
  }).join('\n') || '—';
}

/** Открытая регистрация только для админа. Все остальные — по коду. */
function invite_gateStart(tgId, payload) {
  if (isAdmin_(tgId)) { return { allow: true, code: '' }; }
  if (String(P_('OPEN_SIGNUP', 'false')) === 'true') { return { allow: true, code: '' }; }
  var inv = invite_validate(payload);
  if (inv) { return { allow: true, code: inv.code }; }
  return { allow: false };
}


/* ==================== 26_Api.gs ==================== */
/** DCL Companion | 26_Api.gs | BUILD 1.4.0
 *  Только чтение агрегатов для админ-панели. Переписка через API недоступна в принципе. */
REG('26_Api.gs', '1.4.0');

function api_handle(e) {
  var token = P_('ADMIN_API_TOKEN', '');
  var given = (e && e.parameter) ? e.parameter.token : '';
  if (!token || given !== token) { return api_json_({ error: 'unauthorized' }); }

  var action = (e.parameter.action || 'summary');
  try {
    switch (action) {
      case 'summary':  return api_json_(api_summary_());
      case 'users':    return api_json_(api_users_());
      case 'goals':    return api_json_(api_goals_());
      case 'nudges':   return api_json_(api_nudges_());
      case 'flags':    return api_json_(api_flags_());
      case 'invite':   return api_json_(api_invite_(e.parameter.note || ''));
      case 'invites':  return api_json_({ invites: repo_all(SHEETS.INVITES).slice(-30) });
      default:         return api_json_({ error: 'unknown action' });
    }
  } catch (err) {
    LOGERR('api', err);
    return api_json_({ error: String(err) });
  }
}

function api_json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function api_summary_() {
  var u = repo_all(SHEETS.USERS), e = repo_all(SHEETS.EVENTS), c = repo_all(SHEETS.CHECKINS);
  var x = repo_all(SHEETS.EXPERIMENTS), n = repo_all(SHEETS.NUDGES);
  var done = x.filter(function (r) { return r.outcome; });
  var answered = n.filter(function (r) { return r.status === 'answered'; }).length;
  var month = new Date().toISOString().slice(0, 7);
  var cost = repo_find(SHEETS.USAGE, function (r) { return String(r.ts).slice(0, 7) === month; })
    .reduce(function (s, r) { return s + Number(r.cost_usd || 0); }, 0);
  return {
    build: BUILD_VERSION,
    users: u.length,
    active: u.filter(function (r) { return r.status === 'active'; }).length,
    events: e.length,
    checkins: c.length,
    checkin_fill: c.length ? Math.round(c.filter(function (r) { return r.energy !== ''; }).length / c.length * 100) : 0,
    experiments: x.length,
    experiments_closed: done.length,
    experiments_helped: done.filter(function (r) { return r.outcome === 'helped'; }).length,
    nudges: n.length,
    nudge_response_rate: n.length ? Math.round(answered / n.length * 100) : 0,
    cost_month_usd: Math.round(cost * 100) / 100
  };
}

function api_users_() {
  return { users: repo_all(SHEETS.USERS).map(function (u) {
    var g = repo_findOne(SHEETS.GOALS, function (x) { return x.user_id === u.user_id && x.status === 'active'; });
    return { id: String(u.user_id).slice(0, 8), status: u.status, screening: u.screening_result,
      lang: u.lang, style: u.style, goal: g ? g.title : '', sphere: g ? g.sphere : '',
      metric: u.metric_code || '', created: String(u.created_at).slice(0, 10),
      rhythm: rhythm_describe(u),
      events: repo_find(SHEETS.EVENTS, function (e) { return e.user_id === u.user_id; }).length,
      cost: Math.round(usage_monthUsd(u.user_id) * 100) / 100 };
  })};
}

function api_goals_() {
  var g = repo_find(SHEETS.GOALS, function (r) { return r.status === 'active'; });
  var by = {};
  g.forEach(function (r) { by[r.sphere] = (by[r.sphere] || 0) + 1; });
  return { by_sphere: by, list: g.map(function (r) {
    return { user: String(r.user_id).slice(0, 8), sphere: r.sphere, title: r.title, since: String(r.started_at).slice(0, 10) };
  })};
}

function api_nudges_() {
  var n = repo_all(SHEETS.NUDGES), by = {};
  n.forEach(function (r) { by[r.status] = (by[r.status] || 0) + 1; });
  return { total: n.length, by_status: by };
}

function api_flags_() {
  return { flags: repo_all(SHEETS.FLAGS).slice(-40).map(function (f) {
    return { ts: String(f.ts).slice(0, 16), user: String(f.user_id).slice(0, 8),
      code: f.rule_code, severity: f.severity };
  })};
}

function api_invite_(note) {
  var code = invite_create('admin', note);
  return { code: code, link: invite_link(code) };
}


/* ==================== 27_Rhythm.gs ==================== */
/** DCL Companion | 27_Rhythm.gs | BUILD 1.4.0
 *  Определение суточного ритма человека по его собственной активности.
 *  Часовой пояс НЕ используется нигде: бот наблюдает, когда человек пишет,
 *  и сам находит окно сна. Никаких настроек от пользователя не требуется. */
REG('27_Rhythm.gs', '1.4.0');

var RHYTHM = {
  MIN_MESSAGES: 15,     // до этого порога ритм считается неизвестным
  MIN_QUIET_RUN: 5,     // часов подряд тишины, чтобы счесть это сном
  CAP: 250              // при переполнении гистограмма делится пополам
};

function rhythm_parse_(str) {
  var a = String(str || '').split(',').map(Number);
  if (a.length !== 24 || a.some(isNaN)) { a = []; for (var i = 0; i < 24; i++) { a.push(0); } }
  return a;
}

/** Вызывается при каждом входящем сообщении. */
function rhythm_note(user) {
  var h = new Date().getUTCHours();
  var a = rhythm_parse_(user.activity_hist);
  a[h] = (a[h] || 0) + 1;
  var total = a.reduce(function (s, x) { return s + x; }, 0);
  if (total > RHYTHM.CAP) { a = a.map(function (x) { return Math.round(x / 2); }); }
  user_patch(user.user_id, { activity_hist: a.join(','), last_user_msg_at: nowIso_() });
  user.activity_hist = a.join(',');
}

/** Самый длинный круговой промежуток тишины. null — данных пока мало. */
function rhythm_quiet(user) {
  var a = rhythm_parse_(user.activity_hist);
  var total = a.reduce(function (s, x) { return s + x; }, 0);
  if (total < RHYTHM.MIN_MESSAGES) { return null; }
  var thr = Math.max(1, total * 0.02);

  var best = null, run = null;
  for (var i = 0; i < 48; i++) {
    var h = i % 24;
    if (a[h] <= thr) {
      if (run === null) { run = { start: h, len: 1 }; }
      else { run.len++; }
      if (run.len <= 24 && (!best || run.len > best.len)) { best = { start: run.start, len: run.len }; }
    } else { run = null; }
  }
  if (!best || best.len < RHYTHM.MIN_QUIET_RUN) { return null; }
  return { start: best.start, end: (best.start + best.len) % 24, len: best.len };
}

/** Можно ли сейчас писать человеку. Пока ритм неизвестен — считаем, что можно. */
function rhythm_isAwake(user) {
  var q = rhythm_quiet(user);
  if (!q) { return true; }
  var h = new Date().getUTCHours();
  var d = (h - q.start + 24) % 24;
  return d >= q.len;
}

/** Человекочитаемое описание для карточки профиля и панели. */
function rhythm_describe(user) {
  var q = rhythm_quiet(user);
  if (!q) { return 'ритм ещё не определён'; }
  return 'тишина примерно с ' + q.start + ':00 до ' + q.end + ':00 UTC (' + q.len + ' ч)';
}
