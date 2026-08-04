/** DCL Companion | 10_Vision.gs | BUILD 1.4.0
 *  Распознавание фото еды. Строго описательное: без калорий и оценок. */
REG('10_Vision.gs', '1.4.0');

function vision_describe(user, fileId) {
  try {
    var token = P_('TG_TOKEN');
    var meta = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getFile?file_id=' + fileId).getContentText());
    if (!meta.ok) { return null; }
    var path = meta.result.file_path;
    var blob = UrlFetchApp.fetch('https://api.telegram.org/file/bot' + token + '/' + path).getBlob();
    if (blob.getBytes().length > LIMITS.MAX_PHOTO_BYTES) { return null; }

    var mime = blob.getContentType() || 'image/jpeg';
    if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/webp') { mime = 'image/jpeg'; }
    var b64 = Utilities.base64Encode(blob.getBytes());

    var raw = ai_call({
      tier: 'VISION', userId: user.user_id, maxTokens: 300,
      system: prompt_VISION(),
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mime, data: b64 } },
        { type: 'text', text: 'JSON.' }
      ]}]
    });
    var m = raw.replace(/```json|```/g, '').trim();
    var parsed = JSON.parse(m);
    return parsed;
  } catch (e) {
    LOGERR('vision_describe', e);
    return null;
  }
}

/** Короткая строка для контекста диалога. */
function vision_toText(v) {
  if (!v) { return ''; }
  var s = (v.items || []).join(', ');
  if (v.prep) { s += ' (' + v.prep + ')'; }
  if (v.certainty !== undefined && Number(v.certainty) < 0.5) { s += ' [распознано неуверенно]'; }
  return s;
}
