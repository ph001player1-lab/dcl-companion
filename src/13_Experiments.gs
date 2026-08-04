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
