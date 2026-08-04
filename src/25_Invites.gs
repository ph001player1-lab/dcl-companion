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
