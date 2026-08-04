/** DCL Companion | 17_Telegram.gs | BUILD 1.4.0 — только транспорт, без бизнес-логики */
REG('17_Telegram.gs', '1.4.0');

function tg_api_(method, payload) {
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + P_('TG_TOKEN') + '/' + method, {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions: true
  });
  var body = res.getContentText();
  if (res.getResponseCode() !== 200) { LOGERR('tg_' + method, body.slice(0, 300)); }
  return JSON.parse(body);
}

function tg_send(chatId, text, keyboard) {
  var p = { chat_id: String(chatId), text: text, disable_web_page_preview: true };
  if (keyboard) { p.reply_markup = keyboard; }
  return tg_api_('sendMessage', p);
}
function tg_edit(chatId, messageId, text, keyboard) {
  var p = { chat_id: String(chatId), message_id: messageId, text: text };
  if (keyboard) { p.reply_markup = keyboard; }
  return tg_api_('editMessageText', p);
}
function tg_answerCb(id) { return tg_api_('answerCallbackQuery', { callback_query_id: id }); }

function tg_kbInline(rows) { return { inline_keyboard: rows }; }
function tg_btn(text, data) { return { text: text, callback_data: data }; }

/** Установка вебхука: запустить вручную ПОСЛЕ публикации веб-приложения. */
function tg_setWebhook() {
  var url = P_('WEBAPP_URL');
  if (!url) { throw new Error('Укажите WEBAPP_URL в свойствах скрипта'); }
  var r = tg_api_('setWebhook', { url: url, secret_token: P_('TG_SECRET', ''), allowed_updates: ['message', 'callback_query'] });
  return JSON.stringify(r);
}
function tg_deleteWebhook() { return JSON.stringify(tg_api_('deleteWebhook', {})); }

/** Голос -> текст пока не реализован (Apps Script не умеет STT напрямую). */
function tg_voiceStub(user) {
  return user.lang === 'en'
    ? 'Voice input is not connected yet in this build. Text or photo works.'
    : 'Голосовой ввод в этой сборке ещё не подключён. Текст или фото — работают.';
}
