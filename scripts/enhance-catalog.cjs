const fs=require('node:fs');
const file='題目總表.html';let html=fs.readFileSync(file,'utf8');
if(!html.includes('id="learningPortal"')){
 html=html.replace('<main><h1>','<main><p><a href="index.html">課程首頁</a> · <a id="learningPortal" href="apps-script/Index.html">學習紀錄介面預覽</a></p><h1>');
 html=html.replace('</html>','<script src="site-config.js"></script><script>const portalUrl=window.CHJS_CONFIG?.learningPortalUrl;if(typeof portalUrl==="string"&&/^https:\\/\\/script\\.google\\.com\\/macros\\/s\\/[A-Za-z0-9_-]+\\/exec$/.test(portalUrl)){const a=document.getElementById("learningPortal");a.href=portalUrl;a.textContent="學生繳交／教師學習紀錄";a.target="_blank";a.rel="noopener";}</script></html>');
 fs.writeFileSync(file,html);
}
