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
