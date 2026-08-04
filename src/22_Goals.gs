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
