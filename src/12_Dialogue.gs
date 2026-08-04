/** DCL Companion | 12_Dialogue.gs | BUILD 1.4.0 */
REG('12_Dialogue.gs', '1.4.0');

function dialogue_handle(user, text, photoDesc) {
  var budget = budget_state(user.user_id);
  if (budget === 'hard') {
    dialogue_logEventFallback_(user, text, photoDesc);
    return T(user.lang, 'limit_hard');
  }

  var full = text || '';
  if (photoDesc) { full = (full ? full + '\n' : '') + '[фото: ' + photoDesc + ']'; }

  var card = memory_card(user);
  var todays = memory_todayEvents(user);
  var g = goals_active(user);
  var flags = {
    delayAllowed: rules_delayAllowed(user),
    edLang: safety_hasFlagRecent(user.user_id, 'RT_LANG_ED', 24),
    goalTitle: g ? g.title : ''
  };
  var histN = (budget === 'soft') ? 4 : 10;
  var hist = buffer_get(user.user_id, histN).map(function (m) {
    return { role: m.role === 'user' ? 'user' : 'assistant', content: String(m.text) };
  });
  hist.push({ role: 'user', content: full });

  var sys = prompt_L2(user, card, budget === 'soft' ? '' : todays, experiments_active(user), flags);
  var raw;
  try { raw = ai_call({ tier: 'L2', userId: user.user_id, system: sys, messages: hist, maxTokens: LIMITS.L2_MAX_TOKENS }); }
  catch (e) { LOGERR('dialogue', e); return T(user.lang, 'err'); }

  var parsed = dialogue_extractEvent_(raw);
  if (parsed.event) { dialogue_saveEvent_(user, parsed.event, photoDesc); }
  if (parsed.experiment && parsed.experiment.action) {
    experiments_register(user, parsed.experiment.trigger_state, parsed.experiment.action);
  }

  var reply = safety_postcheck(user, parsed.text);
  buffer_push(user.user_id, 'user', full);
  buffer_push(user.user_id, 'assistant', reply);
  return reply;
}

function dialogue_extractEvent_(raw) {
  var text = raw, ev = null, xp = null;
  var me = text.match(/<event>([\s\S]*?)<\/event>/);
  if (me) {
    text = text.replace(me[0], '');
    try { ev = JSON.parse(me[1].trim()); } catch (e) { LOGERR('extractEvent', e); }
  }
  var mx = text.match(/<experiment>([\s\S]*?)<\/experiment>/);
  if (mx) {
    text = text.replace(mx[0], '');
    try { xp = JSON.parse(mx[1].trim()); } catch (e) { LOGERR('extractExperiment', e); }
  }
  return { text: text.trim(), event: ev, experiment: xp };
}

function dialogue_saveEvent_(user, ev, photoDesc) {
  var id = uuid_();
  repo_insert(SHEETS.EVENTS, {
    event_id: id, user_id: user.user_id, ts: nowIso_(),
    kind: ev.kind || 'food', raw_text: String(ev.raw_text || '').slice(0, 300),
    context_tags: ev.context_tags || [],
    d_value: (ev.d_value === 0 || ev.d_value === 1) ? ev.d_value : '',
    c_value: (ev.c_value === 0 || ev.c_value === 1) ? ev.c_value : '',
    hunger_hypothesis: ev.hunger_hypothesis || 'unclear',
    hypothesis_confidence: ev.hypothesis_confidence || 0,
    need_guess: ev.need_guess || '', source: 'ai_inferred',
    has_photo: photoDesc ? true : false, photo_items: photoDesc || ''
  });
  if ((ev.kind || 'food') === 'food') { checkins_schedule(user, id); }
  return id;
}

/** Если LLM недоступен (лимит) — событие всё равно фиксируется. */
function dialogue_logEventFallback_(user, text, photoDesc) {
  repo_insert(SHEETS.EVENTS, {
    event_id: uuid_(), user_id: user.user_id, ts: nowIso_(), kind: 'food',
    raw_text: String(text || photoDesc || '').slice(0, 300), context_tags: [],
    hunger_hypothesis: 'unclear', hypothesis_confidence: 0, source: 'user',
    has_photo: photoDesc ? true : false, photo_items: photoDesc || ''
  });
}
