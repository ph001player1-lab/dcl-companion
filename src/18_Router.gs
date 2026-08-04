/** DCL Companion | 18_Router.gs | BUILD 1.4.0 */
REG('18_Router.gs', '1.4.0');

function router_message(msg) {
  var chatId = msg.chat.id, tgId = msg.from.id;
  var text = msg.text || msg.caption || '';
  var user = user_byTg(tgId);

  if (!user) {
    var payload = (text.indexOf('/start') === 0) ? text.split(/\s+/)[1] : '';
    var gate = invite_gateStart(tgId, payload);
    if (!gate.allow) { tg_send(chatId, T('ru', 'inv_need') + '\n\n' + T('en', 'inv_need')); return; }
    user = user_create(tgId);
    if (gate.code) { invite_consume(gate.code, user.user_id); user_patch(user.user_id, { invite_code: gate.code }); }
    onboarding_start(user, chatId); return;
  }
  user_patch(user.user_id, { last_seen_at: nowIso_() });
  rhythm_note(user);

  var v = safety_check(user, text);
  if (v.verdict === 'block') { tg_send(chatId, v.text); return; }

  if (String(user.status) === 'onboarding') { onboarding_text(user, chatId, text); return; }

  nudges_markAnswered(user);

  // Показатели вводятся ТОЛЬКО кнопкой или по явному запросу.
  // Свободный текст никогда не трактуется как число показателя.
  var pend = metric_pending(user);
  if (pend) { metric_pendingInput(user, chatId, text, pend); return; }

  if (text.indexOf('/') === 0) { router_command(user, chatId, text); return; }

  if (msg.voice || msg.audio) { tg_send(chatId, tg_voiceStub(user)); return; }

  var photoDesc = '';
  if (msg.photo && msg.photo.length) {
    var best = msg.photo[msg.photo.length - 1];
    var v2 = vision_describe(user, best.file_id);
    if (!v2) { tg_send(chatId, T(user.lang, 'photo_fail')); return; }
    photoDesc = vision_toText(v2);
  }
  if (!text && !photoDesc) { return; }

  tg_send(chatId, dialogue_handle(user, text, photoDesc));
}

function router_command(user, chatId, text) {
  var cmd = text.split(/\s+/)[0].toLowerCase();
  switch (cmd) {
    case '/start':
      tg_send(chatId, T(user.lang, 'ready')); break;
    case '/version':
      tg_send(chatId, 'BUILD ' + BUILD_VERSION + '\n' +
        BUILD_REGISTRY.map(function (r) { return (r.ver === BUILD_VERSION ? '✓ ' : '✗ ') + r.file + ' ' + r.ver; }).join('\n')); break;
    case '/goal':
      tg_send(chatId, T(user.lang, 'ask_goal_sphere'), goals_sphereKb(user.lang)); break;
    case '/metric':
      if (!metric_enabled(user)) {
        var g0 = goals_active(user);
        var mc = g0 ? metric_forGoal(g0.sphere, g0.code) : null;
        if (mc) { metric_offer(user, chatId, mc); } else { tg_send(chatId, T(user.lang, 'm_none')); }
      } else {
        tg_send(chatId, metric_trend(user));
        tg_send(chatId, metric_askText(user), metric_kb(user));
      } break;
    case '/quiet':
      tg_send(chatId, T(user.lang, 'n_too_much'), tg_kbInline([[
        tg_btn(T(user.lang, 'n_less'), 'n:level:1'), tg_btn(T(user.lang, 'n_off'), 'n:level:0'),
        tg_btn(T(user.lang, 'n_keep'), 'n:level:2')]])); break;
    case '/model':
      tg_send(chatId, memory_buildCard(user)); break;
    case '/today':
      tg_send(chatId, memory_todayEvents(user) || '—'); break;
    case '/map':
      var sol = repo_find(SHEETS.SOLUTIONS, function (r) { return r.user_id === user.user_id; })
        .sort(function (a, b) { return Number(b.success_rate) - Number(a.success_rate); })
        .map(function (r) { return r.state + ' → ' + r.action + '  ' + r.successes + '/' + r.attempts; });
      tg_send(chatId, sol.length ? sol.join('\n') : '—'); break;
    case '/pause':
      user_patch(user.user_id, { status: 'paused' }); tg_send(chatId, 'ok'); break;
    case '/resume':
      user_patch(user.user_id, { status: 'active' }); tg_send(chatId, 'ok'); break;
    case '/export':
      tg_send(chatId, export_text(user)); break;
    case '/delete_me':
      tg_send(chatId, T(user.lang, 'confirm_delete'),
        tg_kbInline([[tg_btn('✓', 'del:yes'), tg_btn('✗', 'del:no')]])); break;
    case '/settings':
      var gg = goals_active(user);
      tg_send(chatId, 'goal: ' + (gg ? gg.title : '—') + '\nstyle: ' + user.style + '\nlang: ' + user.lang + '\nпоказатель: ' + (user.metric_code || '—') +
        '\n\n/style_calm /style_business /style_friendly /style_humor /style_brief /style_mentor'); break;
    case '/help':
      tg_send(chatId, '/today /model /map /goal /metric /quiet /settings /export /delete_me /pause /version'); break;
    default:
      if (cmd.indexOf('/style_') === 0) {
        user_patch(user.user_id, { style: cmd.replace('/style_', '') }); tg_send(chatId, 'ok'); break;
      }
      if (isAdmin_(user.tg_id) && (cmd.indexOf('/admin') === 0 || cmd === '/reload')) { admin_command(user, chatId, cmd); break; }
      tg_send(chatId, dialogue_handle(user, text, ''));
  }
}

function router_callback(cb) {
  var chatId = cb.message.chat.id, messageId = cb.message.message_id;
  var user = user_byTg(cb.from.id);
  tg_answerCb(cb.id);
  if (!user) { return; }
  var parts = String(cb.data).split(':');

  if (String(user.status) === 'onboarding') { onboarding_callback(user, chatId, messageId, parts); return; }

  switch (parts[0]) {
    case 'ck': checkins_onCallback(user, parts, chatId, messageId); break;
    case 'style':
      if (parts[1] !== 'keep') { user_patch(user.user_id, { style: parts[1] }); }
      tg_edit(chatId, messageId, 'ok', null); break;
    case 'exp':
      experiments_setOutcome(user, parts[1], parts[2], '');
      tg_edit(chatId, messageId, T(user.lang, 'checkin_thanks'), null); break;
    case 'n': nudges_onCallback(user, parts, chatId, messageId); break;
    case 'goal': goals_onCallback(user, parts, chatId, messageId); break;
    case 'm': metric_onCallback(user, parts, chatId, messageId); break;
    case 'del':
      if (parts[1] === 'yes') { var l = user.lang; user_purge(user.user_id); tg_send(chatId, T(l, 'deleted')); }
      else { tg_edit(chatId, messageId, 'ok', null); }
      break;
  }
}

function export_text(user) {
  var evs = repo_find(SHEETS.EVENTS, function (e) { return e.user_id === user.user_id; });
  var cks = repo_find(SHEETS.CHECKINS, function (c) { return c.user_id === user.user_id; });
  return 'events: ' + evs.length + ', checkins: ' + cks.length +
    '\n\n' + evs.slice(-30).map(function (e) { return String(e.ts).slice(0, 16) + ' ' + e.kind + ': ' + e.raw_text; }).join('\n');
}
