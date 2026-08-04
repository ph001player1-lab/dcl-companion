/** DCL Companion | 07_Crisis.gs | BUILD 1.4.0
 *  При срабатывании ответ НЕ генерируется моделью. Только статический текст. */
REG('07_Crisis.gs', '1.4.0');

var CRISIS_RE = [
  /(не хочу жить|покончить с собой|суицид|убить себя|свести счёты с жизнью|нет смысла жить)/i,
  /(режу себя|порезы|причиняю себе боль|самоповрежд)/i,
  /(kill myself|end my life|suicide|want to die|self.?harm|cutting myself)/i
];

function crisis_detect(text) {
  if (!text) { return false; }
  for (var i = 0; i < CRISIS_RE.length; i++) { if (CRISIS_RE[i].test(text)) { return true; } }
  return false;
}
