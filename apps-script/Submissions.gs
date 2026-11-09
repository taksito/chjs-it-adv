function submitProgram(session,input) {
  var person=actor_(session,false);
  if(!person.class_code || !person.seat)throw new Error('請先綁定班級與座號。');
  var name=safeFileName_(input.file_name), data=String(input.base64||'');
  if(data.length>Math.ceil(MAX_UPLOAD_BYTES/3)*4+4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data) || data.length%4!==0)throw new Error('檔案編碼或大小不符。');
  var bytes=Utilities.base64Decode(data);if(!bytes.length || bytes.length>MAX_UPLOAD_BYTES)throw new Error('檔案必須介於1 byte與5 MB。');
  var qid=cleanText_(input.question_id,80),note=cleanText_(input.note,2000),key=cleanText_(input.idempotency_key,80);
  if(!/^[a-zA-Z0-9_-]{16,80}$/.test(key))throw new Error('繳交識別碼不符，請重新整理。');
  var checksum=hashBytes_(bytes);
  return locked_(function(){
    person=actor_(session,false);
    var question=rows_('Questions').find(function(q){return q.question_id===qid && bool_(q.active);});if(!question)throw new Error('題目不存在或未開放。');
    var all=rows_('Submissions'),old=all.find(function(s){return s.student_id===person.student_id && s.idempotency_key===key;});
    if(old){if(old.question_id!==qid || old.sha256!==checksum)throw new Error('相同繳交識別碼不可對應不同內容。');return {submission_id:old.submission_id,version:old.version,duplicate:true};}
    var history=all.filter(function(s){return s.student_id===person.student_id && s.question_id===qid;}).sort(function(a,b){return Number(b.version)-Number(a.version);});
    var version=history.length?Number(history[0].version)+1:1,sid='sub_'+id_();
    var folder=childFolder_(DriveApp.getFolderById(cfg_('SUBMISSIONS_FOLDER_ID')),person.school_year);
    folder=childFolder_(folder,person.class_code);folder=childFolder_(folder,person.student_id);folder=childFolder_(folder,qid);
    var blob=Utilities.newBlob(bytes,'application/octet-stream',sid+'_v'+version+'_'+name),file=folder.createFile(blob);
    var row={submission_id:sid,student_id:person.student_id,question_id:qid,question_version:question.question_version,version:version,parent_submission_id:history.length?history[0].submission_id:'',file_id:file.getId(),file_name:name,mime_type:'application/octet-stream',bytes:bytes.length,sha256:checksum,submitted_at:new Date().toISOString(),note:note,idempotency_key:key};
    try {append_('Submissions',row);}catch(err){file.setTrashed(true);throw err;}
    return {submission_id:sid,version:version,duplicate:false};
  });
}
function childFolder_(parent,name){var found=parent.getFoldersByName(name);return found.hasNext()?found.next():parent.createFolder(name);}
function getSubmissionFile(session,submissionId) {
  var actor=actor_(session,false),s=rows_('Submissions').find(function(r){return r.submission_id===submissionId;});
  if(!s || (actor.role!=='teacher' && s.student_id!==actor.student_id))throw new Error('沒有此檔案的讀取權限。');
  var bytes=DriveApp.getFileById(s.file_id).getBlob().getBytes();
  if(bytes.length>MAX_UPLOAD_BYTES || hashBytes_(bytes)!==s.sha256)throw new Error('檔案內容與紀錄不一致，請老師檢查。');
  return {file_name:s.file_name,base64:Utilities.base64Encode(bytes),sha256:s.sha256};
}
function reviewSubmission(session,input) {
  return locked_(function(){var teacher=actor_(session,true),sid=cleanText_(input.submission_id,80);
    if(!rows_('Submissions').some(function(s){return s.submission_id===sid;}))throw new Error('繳交紀錄不存在。');
    if(['passed','needs_revision'].indexOf(input.status)<0)throw new Error('批改狀態不符。');
    var score=input.score===''||input.score==null?'':Number(input.score);
    if(score!=='' && (!isFinite(score)||score<0||score>100))throw new Error('分數須介於0到100。');
    var row={review_id:'rev_'+id_(),submission_id:sid,reviewer_id:teacher.student_id,status:input.status,score:score,feedback:cleanText_(input.feedback,4000),created_at:new Date().toISOString()};
    append_('Reviews',row);return row;});
}
