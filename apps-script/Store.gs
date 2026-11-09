function props_() { return PropertiesService.getScriptProperties(); }
function cfg_(name) { var v=props_().getProperty(name); if (!v) throw new Error('尚未設定 '+name+'，請聯絡老師。'); return v; }
function id_() { return Utilities.getUuid().replace(/-/g,''); }
function token_() { return id_()+id_(); }
function hash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function(b){return ('0'+((b+256)%256).toString(16)).slice(-2);}).join(''); }
function hashBytes_(bytes) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(function(b){return ('0'+((b+256)%256).toString(16)).slice(-2);}).join(''); }
function locked_(fn) { var lock=LockService.getScriptLock();lock.waitLock(25000);try{return fn();}finally{lock.releaseLock();} }
function db_() { return SpreadsheetApp.openById(cfg_('DATABASE_ID')); }
function sheet_(name) {
  var sh=db_().getSheetByName(name), expected=DB_SCHEMA[name];
  if (!sh || !expected || JSON.stringify(sh.getRange(1,1,1,expected.length).getValues()[0])!==JSON.stringify(expected)) throw new Error('資料表欄位不符：'+name);
  return sh;
}
function rows_(name) {
  var sh=sheet_(name), headers=DB_SCHEMA[name];
  if(sh.getLastRow()<2)return [];
  return sh.getRange(2,1,sh.getLastRow()-1,headers.length).getValues().filter(function(row){return row[0]!=='';}).map(function(row){var obj={};headers.forEach(function(k,i){var v=logicalCell_(row[i]);obj[k]=v instanceof Date?v.toISOString():['bdesigner_id','difficulty','question_version','version','bytes','file_count','score','active'].indexOf(k)>=0?v:String(v==null?'':v);});return obj;});
}
function append_(name,obj) { var sh=sheet_(name);sh.getRange(sh.getLastRow()+1,1,1,DB_SCHEMA[name].length).setValues([DB_SCHEMA[name].map(function(k){return literalCell_(obj[k]==null?'':obj[k]);})]); }
function replace_(name,key,value,obj) {
  var sh=sheet_(name), col=DB_SCHEMA[name].indexOf(key), raw=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,DB_SCHEMA[name].length).getValues():[],index=raw.findIndex(function(r){return logicalCell_(r[col])===value;});
  if(index<0)throw new Error('找不到紀錄。');
  sh.getRange(index+2,1,1,DB_SCHEMA[name].length).setValues([DB_SCHEMA[name].map(function(k){return literalCell_(obj[k]==null?'':obj[k]);})]);
}
function actor_(session,teacher) {
  if(!/^[a-f0-9]{64}$/.test(String(session||'')))throw new Error('請先登入。');
  var studentId=CacheService.getScriptCache().get('session:'+hash_(session));
  var person=rows_('Students').find(function(r){return r.student_id===studentId && bool_(r.active);});
  if(!person)throw new Error('登入已過期，請重新登入。');
  // Teacher privileges are always read server-side, never from the browser.
  person.role=role_(person.subject_hash);
  if(teacher && person.role!=='teacher')throw new Error('此功能僅供教師使用。');
  return person;
}
function role_(hash){return (props_().getProperty('TEACHER_SUBJECT_HASHES')||'').split(',').map(function(s){return s.trim();}).indexOf(hash)>=0?'teacher':'student';}
function publicPerson_(p) { return {student_id:p.student_id,school_id:p.school_id,school_year:p.school_year,class_code:p.class_code,seat:p.seat,role:p.role}; }
function summary_(person) {
  var all=rows_('Submissions'), review=rows_('Reviews');
  var visible=person.role==='teacher'?all:all.filter(function(s){return s.student_id===person.student_id;});
  return {person:publicPerson_(person),questions:rows_('Questions').filter(function(q){return bool_(q.active);}),submissions:visible,reviews:review.filter(function(r){return visible.some(function(s){return s.submission_id===r.submission_id;});}),progress:latestProgress_(visible,review),students:person.role==='teacher'?rows_('Students').map(function(s){s.role=role_(s.subject_hash);return publicPerson_(s);}):[],backups:person.role==='teacher'?rows_('Backups'):[]};
}
function getWorkspace(session) { return summary_(actor_(session,false)); }
function saveProfile(session,profile) {
  return locked_(function(){var p=actor_(session,false), fields=validateProfile_(profile);
    if(p.class_code && (p.class_code!==fields.class_code || String(p.seat)!==fields.seat || p.school_year!==fields.school_year))throw new Error('已綁定的班級座號請由老師更正。');
    var conflict=rows_('Students').some(function(r){return r.student_id!==p.student_id && bool_(r.active) && r.school_id===p.school_id && r.school_year===fields.school_year && r.class_code===fields.class_code && String(r.seat)===fields.seat;});
    if(conflict)throw new Error('此學年度班級座號已有帳號綁定，請老師協助確認。');
    Object.assign(p,fields,{updated_at:new Date().toISOString()});replace_('Students','student_id',p.student_id,p);return publicPerson_(p);});
}
function logout(session) { if(/^[a-f0-9]{64}$/.test(String(session||'')))CacheService.getScriptCache().remove('session:'+hash_(session)); return true; }

/** Editor-only initializer. All functions ending in _ are hidden from google.script.run. */
function setup_() {
  // Set these Script Properties before running: DATABASE_ID, SUBMISSIONS_FOLDER_ID,
  // BACKUPS_FOLDER_ID, ALLOWED_SCHOOL_IDS, SCHOOL_YEAR. Deployment URL is read from ScriptApp.
  Object.keys(DB_SCHEMA).forEach(sheet_);
  ['SUBMISSIONS_FOLDER_ID','BACKUPS_FOLDER_ID'].forEach(function(k){DriveApp.getFolderById(cfg_(k)).getName();});
  cfg_('ALLOWED_SCHOOL_IDS');cfg_('SCHOOL_YEAR');
  return {status:'configured',database:db_().getUrl()};
}
