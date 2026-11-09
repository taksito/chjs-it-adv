var NTPC_PROVIDER = 'https://openid.ntpc.edu.tw/OpenId/Provider';
function beginLogin() {
  if(props_().getProperty('OPENID_ENABLED')!=='true')throw new Error('新北OpenID尚未完成部署驗證，請老師先設定。');
  var allowed=cfg_('ALLOWED_SCHOOL_IDS');if(!allowed.trim())throw new Error('未設定學校代碼。');
  var url=ScriptApp.getService().getUrl();if(!url || !/\/exec$/.test(url))throw new Error('請使用已部署的正式網址。');
  var state=token_(),verifier=token_(),returnTo=url+'?auth_state='+encodeURIComponent(state);
  CacheService.getScriptCache().put('login:'+state,JSON.stringify({verifierHash:hash_(verifier),returnTo:returnTo,created:Date.now()}),600);
  var params={'openid.ns':'http://specs.openid.net/auth/2.0','openid.mode':'checkid_setup','openid.return_to':returnTo,'openid.realm':url,'openid.claimed_id':'http://specs.openid.net/auth/2.0/identifier_select','openid.identity':'http://specs.openid.net/auth/2.0/identifier_select','openid.ns.sreg':'http://openid.net/extensions/sreg/1.1','openid.sreg.required':'timezone','openid.sreg.optional':'language'};
  return {state:state,verifier:verifier,url:NTPC_PROVIDER+'?'+Object.keys(params).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(params[k]);}).join('&')};
}
function callback_(event) {
  try {
    if(props_().getProperty('OPENID_ENABLED')!=='true')throw new Error('登入未啟用。');
    var p=event.parameter||{},state=p.auth_state;
    if(!/^[a-f0-9]{64}$/.test(String(state||'')))throw new Error('登入狀態無效。');
    Object.keys(event.parameters||{}).forEach(function(k){if(event.parameters[k].length!==1)throw new Error('回呼參數重複。');});
    var cached=CacheService.getScriptCache().get('login:'+state);if(!cached)throw new Error('登入已過期，請關閉視窗並重試。');
    var login=JSON.parse(cached);if(login.subjectHash)throw new Error('此登入回應已使用。');
    var signed=validateAssertionShape_(p,login.returnTo,Date.now());
    // Direct verification goes to a fixed trusted endpoint, never a user supplied URL.
    var payload={};Object.keys(p).filter(function(k){return k.indexOf('openid.')===0;}).forEach(function(k){payload[k]=p[k];});payload['openid.mode']='check_authentication';
    var result=UrlFetchApp.fetch(NTPC_PROVIDER,{method:'post',payload:payload,followRedirects:false,muteHttpExceptions:true});
    if(result.getResponseCode()!==200 || !/^is_valid:true\s*$/m.test(result.getContentText().replace(/\r/g,'')))throw new Error('新北OpenID簽章驗證失敗。');
    var attr=signedSreg_(p,signed),school=allowedSchool_(attr.timezone,cfg_('ALLOWED_SCHOOL_IDS').split(',').map(function(s){return s.trim();}));
    locked_(function(){
      var nonceKey='nonce:'+hash_(p['openid.response_nonce']);if(props_().getProperty(nonceKey))throw new Error('登入回應重複使用。');
      props_().setProperty(nonceKey,String(Date.now()));
      var all=props_().getProperties();Object.keys(all).forEach(function(k){if(k.indexOf('nonce:')===0 && Date.now()-Number(all[k])>10*60*1000)props_().deleteProperty(k);});
      var hash=hash_(p['openid.claimed_id']);
      var student=rows_('Students').find(function(r){return r.subject_hash===hash;});
      var now=new Date().toISOString();
      if(student && !bool_(student.active))throw new Error('此帳號已停用。');
      if(student && student.school_id!==school)throw new Error('帳號學校已改變，請老師確認原學習紀錄。');
      if(!student){student={student_id:'stu_'+id_(),subject_hash:hash,school_id:school,school_year:cfg_('SCHOOL_YEAR'),class_code:'',seat:'',role:'student',active:true,created_at:now,updated_at:now};append_('Students',student);}
      login.studentId=student.student_id;login.subjectHash=hash;
      CacheService.getScriptCache().put('login:'+state,JSON.stringify(login),180);
    });
    return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><h2>登入完成</h2><p>請回到原本的學習紀錄頁面，此視窗可以關閉。</p>');
  }catch(err){return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><h2>登入未完成</h2><p>'+escapeHtml_(err.message)+'</p><p>請回原頁重試；若持續發生，請老師核對介接設定。</p>');}
}
function finishLogin(state,verifier) {
  if(!/^[a-f0-9]{64}$/.test(String(state||'')) || !/^[a-f0-9]{64}$/.test(String(verifier||'')))throw new Error('登入狀態無效。');
  return locked_(function(){
    var cache=CacheService.getScriptCache(),raw=cache.get('login:'+state);if(!raw)throw new Error('登入已逾時，請重試。');
    var login=JSON.parse(raw);if(login.verifierHash!==hash_(verifier))throw new Error('登入驗證不符。');
    if(!login.studentId)return {pending:true};
    var session=token_();cache.put('session:'+hash_(session),login.studentId,21600);cache.remove('login:'+state);
    var actor=actor_(session,false);return {pending:false,session:session,person:publicPerson_(actor),subjectHash:login.subjectHash};
  });
}
function escapeHtml_(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function doGet(e) { if(e && e.parameter && e.parameter.auth_state)return callback_(e);return HtmlService.createHtmlOutputFromFile('Index').setTitle('程式學習紀錄').addMetaTag('viewport','width=device-width, initial-scale=1'); }
function doPost(e) { if(e && e.parameter && e.parameter.auth_state)return callback_(e);return ContentService.createTextOutput('Unsupported request'); }
