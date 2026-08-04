/** DCL Companion | 15_Profile.gs | BUILD 1.4.0
 *  L3-аналитик. Раз в неделю. */
REG('15_Profile.gs', '1.4.0');

function profile_weeklyRun(user) {
  if (budget_state(user.user_id) === 'hard') { return null; }
  var since = Date.now() - 7 * 86400000;
  var evs = repo_find(SHEETS.EVENTS, function (e) { return e.user_id === user.user_id && new Date(e.ts).getTime() > since; });
  if (evs.length < 5) { return null; }

  var cks = repo_find(SHEETS.CHECKINS, function (c) { return c.user_id === user.user_id && new Date(c.ts).getTime() > since; });
  var xs = repo_find(SHEETS.EXPERIMENTS, function (x) { return x.user_id === user.user_id && new Date(x.proposed_at).getTime() > since; });
  var dcl = repo_find(SHEETS.DCL6T, function (r) { return r.user_id === user.user_id; });

  var input = [
    'ТЕКУЩАЯ КАРТОЧКА:', memory_card(user), '',
    'СОБЫТИЯ ЗА НЕДЕЛЮ (' + evs.length + '):',
    evs.map(function (e) { return String(e.ts).slice(5, 16) + ' ' + e.kind + ' | ' + e.raw_text +
      ' | ' + e.hunger_hypothesis + ' | ' + (e.need_guess || '') + ' | ' + (e.context_tags || ''); }).join('\n'), '',
    'ЧЕК-ИНЫ (энергия/ясность/тяжесть):',
    cks.map(function (c) { return String(c.ts).slice(5, 16) + ' +' + c.offset_min + ': ' +
      c.energy + '/' + c.focus + '/' + c.heaviness; }).join('\n'), '',
    'ЭКСПЕРИМЕНТЫ:',
    xs.map(function (x) { return x.trigger_state + ' -> ' + x.action + ' = ' + (x.outcome || 'нет ответа'); }).join('\n'), '',
    'ТЕКУЩИЙ DCL-6T:', JSON.stringify(dcl)
  ].join('\n');

  var raw;
  try {
    raw = ai_call({ tier: 'L3', userId: user.user_id, system: prompt_L3(),
      messages: [{ role: 'user', content: input }], maxTokens: LIMITS.L3_MAX_TOKENS });
  } catch (e) { LOGERR('profile_weeklyRun', e); return null; }

  var data;
  try { data = JSON.parse(raw.replace(/```json|```/g, '').trim()); }
  catch (e) { LOGERR('profile_parse', raw.slice(0, 300)); return null; }

  var ver = repo_find(SHEETS.PROFILE, function (r) { return r.user_id === user.user_id; }).length + 1;
  repo_insert(SHEETS.PROFILE, { user_id: user.user_id, version: ver, card: data.profile_card || memory_buildCard(user),
    style_current: user.style, style_change_reason: (data.style_recommendation && data.style_recommendation.reason) || '',
    created_at: nowIso_() });

  (data.dcl6t_updates || []).forEach(function (u) {
    if (SPHERES.indexOf(u.sphere) === -1) { return; }
    var exists = repo_findOne(SHEETS.DCL6T, function (r) { return r.user_id === user.user_id && r.sphere === u.sphere; });
    var row = { user_id: user.user_id, sphere: u.sphere, value: u.value, confidence: u.confidence,
      evidence: u.evidence || [], updated_at: nowIso_(), updated_reason: u.reason || '' };
    if (exists) { repo_update(SHEETS.DCL6T, function (r) { return r.user_id === user.user_id && r.sphere === u.sphere; }, row); }
    else { repo_insert(SHEETS.DCL6T, row); }
  });

  repo_insert(SHEETS.DIGESTS, { digest_id: uuid_(), user_id: user.user_id, kind: 'weekly',
    period_start: new Date(since).toISOString(), period_end: nowIso_(),
    text: JSON.stringify({ patterns: data.patterns, self: data.self_assessment, safety: data.safety_observations }),
    created_at: nowIso_() });

  // Смена стиля — ТОЛЬКО с подтверждения пользователя.
  var rec = data.style_recommendation;
  if (rec && rec.style && rec.style !== user.style) {
    tg_send(user.tg_id,
      (user.lang === 'en' ? 'I think a different tone might suit you better: ' : 'Кажется, вам подошёл бы другой тон: ') + rec.style,
      { inline_keyboard: [[{ text: '✓', callback_data: 'style:' + rec.style }, { text: '✗', callback_data: 'style:keep' }]] });
  }
  return data;
}
