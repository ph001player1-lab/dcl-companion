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
