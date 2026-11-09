/** Immutable snapshots plus resumable file copies. No retention deletion. */
function startBackup(session){actor_(session,true);var result=startBackup_();backupTick_();return result;}
function startBackup_(){return locked_(function(){
  if(props_().getProperty('BACKUP_JOB'))throw new Error('已有備份工作執行中。');
  var now=new Date().toISOString(),bid='bak_'+id_(),folder=DriveApp.getFolderById(cfg_('BACKUPS_FOLDER_ID')).createFolder(now.replace(/[:.]/g,'-')+'_'+bid);
  var snapshot={schema_version:1,backup_id:bid,created_at:now,tables:{},files:[],copies:[]};
  Object.keys(DB_SCHEMA).forEach(function(n){snapshot.tables[n]=rows_(n);});
  snapshot.files=snapshot.tables.Submissions.map(function(s){return {submission_id:s.submission_id,file_id:s.file_id,sha256:s.sha256};});
  var sf=folder.createFile('snapshot.json',JSON.stringify(snapshot),'application/json');
  DriveApp.getFileById(cfg_('DATABASE_ID')).makeCopy('學習紀錄資料庫快照',folder);
  append_('Backups',{backup_id:bid,created_at:now,folder_id:folder.getId(),snapshot_file_id:sf.getId(),file_count:0,status:'running',detail:'資料表快照完成，程式檔分批複製中'});
  props_().setProperty('BACKUP_JOB',JSON.stringify({backup_id:bid,folder_id:folder.getId(),snapshot_id:sf.getId(),cursor:0}));
  return {backup_id:bid,status:'running'};
});}
function backupTick_(){return locked_(function(){
  var raw=props_().getProperty('BACKUP_JOB');if(!raw)return;
  var job=JSON.parse(raw),folder=DriveApp.getFolderById(job.folder_id),manifest=DriveApp.getFileById(job.snapshot_id),snapshot=JSON.parse(manifest.getBlob().getDataAsString());
  var row=rows_('Backups').find(function(r){return r.backup_id===job.backup_id;}),start=Date.now();
  try {
    var stop=Math.min(snapshot.files.length,job.cursor+15);
    while(job.cursor<stop && Date.now()-start<90000){
      var source=snapshot.files[job.cursor],file=DriveApp.getFileById(source.file_id);
      if(hashBytes_(file.getBlob().getBytes())!==source.sha256)throw new Error('來源檔案校驗不符：'+source.submission_id);
      var copy=file.makeCopy(file.getName(),folder);
      if(hashBytes_(copy.getBlob().getBytes())!==source.sha256)throw new Error('備份檔案校驗不符：'+source.submission_id);
      snapshot.copies.push({submission_id:source.submission_id,source_file_id:source.file_id,backup_file_id:copy.getId(),sha256:source.sha256});job.cursor++;
      // Persist after each file, so a timed-out job can resume safely.
      manifest.setContent(JSON.stringify(snapshot));props_().setProperty('BACKUP_JOB',JSON.stringify(job));
    }
    row.file_count=job.cursor;row.status=job.cursor===snapshot.files.length?'completed':'running';row.detail='已複製 '+job.cursor+' / '+snapshot.files.length+' 個程式檔';
    replace_('Backups','backup_id',row.backup_id,row);
    if(row.status==='completed')props_().deleteProperty('BACKUP_JOB');
  }catch(err){row.status='failed';row.file_count=job.cursor;row.detail=cleanText_(err.message,1000);replace_('Backups','backup_id',row.backup_id,row);props_().deleteProperty('BACKUP_JOB');throw err;}
});}
function scheduledBackup_(){if(!props_().getProperty('BACKUP_JOB'))startBackup_();backupTick_();}
function installBackupTriggers_(){
  ['scheduledBackup_','backupTick_'].forEach(function(name){ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction()===name;}).forEach(function(t){ScriptApp.deleteTrigger(t);});});
  ScriptApp.newTrigger('scheduledBackup_').timeBased().everyDays(1).atHour(2).inTimezone('Asia/Taipei').create();
  ScriptApp.newTrigger('backupTick_').timeBased().everyMinutes(5).create();
}
