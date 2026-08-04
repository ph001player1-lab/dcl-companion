/** DCL Companion | 01_Log.gs | BUILD 1.4.0 */
REG('01_Log.gs', '1.4.0');

function LOG(tag, payload) {
  try { console.log('[' + tag + '] ' + (typeof payload === 'string' ? payload : JSON.stringify(payload))); }
  catch (e) { console.log('[' + tag + '] <unserializable>'); }
}
function LOGERR(tag, e) {
  console.error('[' + tag + '] ' + (e && e.stack ? e.stack : e));
}
