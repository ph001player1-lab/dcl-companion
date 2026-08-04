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
