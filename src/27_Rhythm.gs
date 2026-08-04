/** DCL Companion | 27_Rhythm.gs | BUILD 1.4.0
 *  Определение суточного ритма человека по его собственной активности.
 *  Часовой пояс НЕ используется нигде: бот наблюдает, когда человек пишет,
 *  и сам находит окно сна. Никаких настроек от пользователя не требуется. */
REG('27_Rhythm.gs', '1.4.0');

var RHYTHM = {
  MIN_MESSAGES: 15,     // до этого порога ритм считается неизвестным
  MIN_QUIET_RUN: 5,     // часов подряд тишины, чтобы счесть это сном
  CAP: 250              // при переполнении гистограмма делится пополам
};

function rhythm_parse_(str) {
  var a = String(str || '').split(',').map(Number);
  if (a.length !== 24 || a.some(isNaN)) { a = []; for (var i = 0; i < 24; i++) { a.push(0); } }
  return a;
}

/** Вызывается при каждом входящем сообщении. */
function rhythm_note(user) {
  var h = new Date().getUTCHours();
  var a = rhythm_parse_(user.activity_hist);
  a[h] = (a[h] || 0) + 1;
  var total = a.reduce(function (s, x) { return s + x; }, 0);
  if (total > RHYTHM.CAP) { a = a.map(function (x) { return Math.round(x / 2); }); }
  user_patch(user.user_id, { activity_hist: a.join(','), last_user_msg_at: nowIso_() });
  user.activity_hist = a.join(',');
}

/** Самый длинный круговой промежуток тишины. null — данных пока мало. */
function rhythm_quiet(user) {
  var a = rhythm_parse_(user.activity_hist);
  var total = a.reduce(function (s, x) { return s + x; }, 0);
  if (total < RHYTHM.MIN_MESSAGES) { return null; }
  var thr = Math.max(1, total * 0.02);

  var best = null, run = null;
  for (var i = 0; i < 48; i++) {
    var h = i % 24;
    if (a[h] <= thr) {
      if (run === null) { run = { start: h, len: 1 }; }
      else { run.len++; }
      if (run.len <= 24 && (!best || run.len > best.len)) { best = { start: run.start, len: run.len }; }
    } else { run = null; }
  }
  if (!best || best.len < RHYTHM.MIN_QUIET_RUN) { return null; }
  return { start: best.start, end: (best.start + best.len) % 24, len: best.len };
}

/** Можно ли сейчас писать человеку. Пока ритм неизвестен — считаем, что можно. */
function rhythm_isAwake(user) {
  var q = rhythm_quiet(user);
  if (!q) { return true; }
  var h = new Date().getUTCHours();
  var d = (h - q.start + 24) % 24;
  return d >= q.len;
}

/** Человекочитаемое описание для карточки профиля и панели. */
function rhythm_describe(user) {
  var q = rhythm_quiet(user);
  if (!q) { return 'ритм ещё не определён'; }
  return 'тишина примерно с ' + q.start + ':00 до ' + q.end + ':00 UTC (' + q.len + ' ч)';
}
