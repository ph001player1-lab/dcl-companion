/** DCL Companion | 08_AiService.gs | BUILD 1.4.0
 *  Единственная точка обращения к Claude. Замена модели/провайдера — только здесь. */
REG('08_AiService.gs', '1.4.0');

function ai_call(opts) {
  // opts: {tier:'L2'|'L3'|'VISION', system, messages, maxTokens, userId}
  var model = MODELS[opts.tier] || MODELS.L2;
  var payload = {
    model: model,
    max_tokens: opts.maxTokens || LIMITS.L2_MAX_TOKENS,
    system: opts.system || '',
    messages: opts.messages
  };
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': P_('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  var body = JSON.parse(res.getContentText());
  if (code !== 200) {
    LOGERR('ai_call', 'HTTP ' + code + ' ' + res.getContentText().slice(0, 500));
    throw new Error('AI HTTP ' + code);
  }
  var text = (body.content || []).filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; }).join('\n');
  usage_track(opts.userId, opts.tier, model, body.usage || {});
  return text;
}

function usage_track(userId, tier, model, usage) {
  try {
    var p = PRICING[model] || { in: 1, out: 5 };
    var ti = usage.input_tokens || 0, to = usage.output_tokens || 0;
    var cost = (ti / 1e6) * p.in + (to / 1e6) * p.out;
    repo_insert(SHEETS.USAGE, { user_id: userId, ts: nowIso_(), tier: tier, model: model,
      tokens_in: ti, tokens_out: to, cost_usd: Math.round(cost * 100000) / 100000 });
  } catch (e) { LOGERR('usage_track', e); }
}

function usage_monthUsd(userId) {
  var m = new Date().toISOString().slice(0, 7);
  return repo_find(SHEETS.USAGE, function (u) {
    return u.user_id === userId && String(u.ts).slice(0, 7) === m;
  }).reduce(function (s, u) { return s + Number(u.cost_usd || 0); }, 0);
}

/** 'ok' | 'soft' (сжатый контекст) | 'hard' (без LLM) */
function budget_state(userId) {
  var spent = usage_monthUsd(userId);
  if (spent >= LIMITS.MONTHLY_HARD_USD) { return 'hard'; }
  if (spent >= LIMITS.MONTHLY_SOFT_USD) { return 'soft'; }
  return 'ok';
}
