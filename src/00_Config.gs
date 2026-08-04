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
