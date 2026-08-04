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
