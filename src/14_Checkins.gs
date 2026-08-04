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
