/** DCL Companion | 03_Schema.gs | BUILD 1.4.0 */
REG('03_Schema.gs', '1.4.0');

var SCHEMA = {
  users: ['user_id','tg_id','lang','created_at','age_confirmed','consent_version','consent_at',
          'screening_result','screening_flags','style','status','onboarding_step',
          'graduated_at','last_seen_at','goal_sphere','goal_code','goal_started_at',
          'height_cm','nudge_level','ignored_streak','activity_hist','last_user_msg_at','last_nudge_at',
          'metric_code','metric_enabled','metric_lock','invite_code'],
  events: ['event_id','user_id','ts','kind','raw_text','context_tags','d_value','c_value',
           'hunger_hypothesis','hypothesis_confidence','need_guess','source','has_photo','photo_items'],
  checkins: ['checkin_id','event_id','user_id','offset_min','ts','energy','focus','heaviness','mood','next_appetite','skipped'],
  experiments: ['experiment_id','user_id','proposed_at','trigger_state','action','accepted','outcome','outcome_at','user_comment'],
  solutions_map: ['user_id','state','action','attempts','successes','success_rate','last_used_at'],
  dcl6t: ['user_id','sphere','value','confidence','evidence','updated_at','updated_reason'],
  ai_profile: ['user_id','version','card','style_current','style_change_reason','created_at'],
  digests: ['digest_id','user_id','kind','period_start','period_end','text','created_at'],
  messages_buffer: ['user_id','seq','ts','role','text'],
  usage_log: ['user_id','ts','tier','model','tokens_in','tokens_out','cost_usd'],
  safety_flags: ['flag_id','user_id','ts','rule_code','severity','action_taken','resolved_at'],
  goals: ['goal_id','user_id','sphere','code','title','started_at','status','closed_at','note'],
  metrics: ['metric_id','user_id','code','ts','value','unit','note'],
  invites: ['code','created_by','created_at','used_by','used_at','note','status'],
  nudges: ['nudge_id','user_id','kind','slot_ts','sent_at','reminded','answered_at','status']
};

/** Запустить один раз вручную после привязки таблицы. Идемпотентно. */
function schema_init() {
  var ss = SpreadsheetApp.openById(P_('SHEET_ID'));
  Object.keys(SCHEMA).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) { sh = ss.insertSheet(name); }
    var want = SCHEMA[name];
    var lastCol = sh.getLastColumn();
    var have = lastCol > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0] : [];
    var missing = want.filter(function (c) { return have.indexOf(c) === -1; });
    if (have.length === 0) {
      sh.getRange(1, 1, 1, want.length).setValues([want]);
      sh.setFrozenRows(1);
    } else if (missing.length) {
      sh.getRange(1, have.length + 1, 1, missing.length).setValues([missing]);
    }
  });
  var def = ss.getSheetByName('Sheet1') || ss.getSheetByName('Лист1');
  if (def && def.getLastRow() === 0) { ss.deleteSheet(def); }
  return 'schema_init OK, build ' + BUILD_VERSION;
}
