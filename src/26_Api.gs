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
