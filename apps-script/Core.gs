/** Pure helpers shared by Apps Script and the Node tests. */
var DB_SCHEMA = {
  Questions: ['question_id','bdesigner_id','title','theme','difficulty','skills','source_url','question_version','active'],
  Students: ['student_id','subject_hash','school_id','school_year','class_code','seat','role','active','created_at','updated_at'],
  Submissions: ['submission_id','student_id','question_id','question_version','version','parent_submission_id','file_id','file_name','mime_type','bytes','sha256','submitted_at','note','idempotency_key'],
  Reviews: ['review_id','submission_id','reviewer_id','status','score','feedback','created_at'],
  Backups: ['backup_id','created_at','folder_id','snapshot_file_id','file_count','status','detail']
};
var ALLOWED_EXTENSIONS = ['m3','m5','sb3','xml','js','py','txt','json','hex'];
var MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function cleanText_(value, max) {
  var s = String(value == null ? '' : value).trim();
  if (s.length > max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s)) throw new Error('欄位太長或包含無效字元。');
  return s;
}
function literalCell_(value) {
  // Every text cell is literal. A student note must never become a Sheet formula.
  return typeof value === 'string' && /^[=+@\-]/.test(value) ? "'" + value : value;
}
function logicalCell_(value) {
  return typeof value === 'string' && /^'[=+@\-]/.test(value) ? value.slice(1) : value;
}
function bool_(value) { return value === true || String(value).toLowerCase() === 'true'; }
function safeFileName_(name) {
  var s = cleanText_(name, 160).replace(/[\\/<>:"|?*]/g, '_');
  var ext = s.split('.').pop().toLowerCase();
  if (s.indexOf('.') < 0 || ALLOWED_EXTENSIONS.indexOf(ext) < 0) throw new Error('檔案格式不支援。');
  return s;
}
function validateProfile_(p) {
  var year = cleanText_(p.school_year, 10), cls = cleanText_(p.class_code, 8), seat = String(p.seat || '').trim();
  if (!/^\d{3}$/.test(year) || !/^\d{3,4}$/.test(cls) || !/^\d{1,2}$/.test(seat) || +seat < 1 || +seat > 60) throw new Error('請輸入學年度、3到4位班級及1到60的座號。');
  return {school_year:year,class_code:cls,seat:String(+seat)};
}
function latestProgress_(submissions, reviews) {
  var reviewById = {}, latest = {};
  reviews.forEach(function(r) { var prior=reviewById[r.submission_id];if(!prior || String(r.created_at||'')>=String(prior.created_at||''))reviewById[r.submission_id] = r; });
  submissions.forEach(function(s) {
    var key = s.student_id + ':' + s.question_id;
    if (!latest[key] || Number(s.version) > Number(latest[key].version)) latest[key] = s;
  });
  return Object.keys(latest).map(function(key) {
    var s = latest[key], r = reviewById[s.submission_id];
    return Object.assign({}, s, {status:r ? r.status : 'submitted',score:r ? r.score : '',feedback:r ? r.feedback : ''});
  });
}
function validateAssertionShape_(p, expectedReturn, now) {
  if (p['openid.ns'] !== 'http://specs.openid.net/auth/2.0' || p['openid.mode'] !== 'id_res') throw new Error('登入回應格式不符OpenID 2.0。');
  if (p['openid.op_endpoint'] !== 'https://openid.ntpc.edu.tw/OpenId/Provider') throw new Error('登入來源不符。');
  if (p['openid.return_to'] !== expectedReturn) throw new Error('登入回呼網址不符。');
  var claimed = p['openid.claimed_id'] || '';
  if (!/^https?:\/\/openid\.ntpc\.edu\.tw\/[^\s?#]+$/.test(claimed) || p['openid.identity'] !== claimed) throw new Error('識別碼格式不符。');
  var signed = String(p['openid.signed'] || '').split(',');
  ['op_endpoint','claimed_id','identity','return_to','response_nonce','assoc_handle'].forEach(function(k) {
    if (signed.indexOf(k) < 0 || !p['openid.' + k]) throw new Error('登入簽章缺少必要欄位。');
  });
  var nonce = String(p['openid.response_nonce'] || '');
  var time = Date.parse(nonce.slice(0, 20));
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ.+$/.test(nonce) || nonce.length > 200 || !isFinite(time) || Math.abs(now - time) > 5*60*1000) throw new Error('登入回應已過期。');
  return signed;
}
function signedSreg_(p, signed) {
  var aliases = Object.keys(p).filter(function(k) { return /^openid\.ns\./.test(k) && p[k] === 'http://openid.net/extensions/sreg/1.1'; });
  if (!aliases.length) return {};
  if (aliases.length !== 1) throw new Error('授權資料命名空間不符。');
  var alias = aliases[0].slice('openid.ns.'.length);
  if (signed.indexOf('ns.' + alias) < 0) throw new Error('授權命名空間未簽署。');
  var attr = {};
  ['timezone','language'].forEach(function(k) {
    if (signed.indexOf(alias + '.' + k) >= 0) attr[k] = p['openid.' + alias + '.' + k] || '';
  });
  return attr;
}
function observedSchool_(timezone) {
  // School is optional profile metadata. Every verified NTPC identity may record work.
  if (!timezone) return '';
  var roles;
  try { roles = JSON.parse(timezone); } catch (_) { return ''; }
  if (!Array.isArray(roles)) return '';
  var matches = roles.filter(function(r) { return r && /^[A-Za-z0-9_-]{1,80}$/.test(String(r.id||'')); });
  if (!matches.length) return '';
  return String(matches[0].id);
}
