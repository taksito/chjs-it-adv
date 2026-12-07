// Build the regional/national past-question page: node build-questions.cjs
// Data: 各縣市與全國貓咪盃國中組題目（整理摘要，非原文；全文以來源連結為準）
'use strict';
const fs = require('node:fs');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TP115 = '%E9%99%84%E4%BB%B6%E4%B8%80-%E8%87%BA%E5%8C%97%E5%B8%82115%E5%B9%B4%E5%9C%8B%E4%B8%AD%E5%B0%8F%E5%AD%B8%E7%94%9FScratch%E8%B2%93%E5%92%AA%E7%9B%83%E5%89%B5%E6%84%8F%E7%AB%B6%E8%B3%BD%E5%AF%A6%E6%96%BD%E8%A8%88%E7%95%AB%E5%88%9D%E8%B3%BD%E9%A1%8C%E7%9B%AE-';
const tp115 = name => `https://www.fhjh.tp.edu.tw/system/files/2026-09/${TP115}${name}.pdf`;

const questions = [
  {
    group: 'smart', region: '臺北市', year: '115 年市賽初賽（選拔 116 全國）', title: 'AI 聰明購物小幫手',
    tags: ['5 類含背景', '出示一次算一件', '移開才算下一件', '預算／必買判斷', '刪除商品'],
    summary: '購物時容易超支或買到不必要的東西。用商品圖卡辨識類別，加入購物車並累計金額，結帳時依預算與必買清單給建議。',
    req: [
      '訓練 5 類：主食、蔬果、生活用品、零食／非必要商品，加上「沒有商品（背景）」。',
      '同類商品單價相同、由程式預設；出示一次算一件，加入購物車並累計金額。',
      '開始前設定購物預算，以及至少 3 項「必須購買」的類別。',
      '結帳時判斷是否超出預算、必買類別是否都買到，並給出建議。',
      '辨識穩定後才加入；同一商品要買兩件，必須先移開圖卡再出示。',
      '即時顯示辨識結果、購物車內容與總金額，並提供刪除商品功能。',
    ],
    doc: '說明文件要寫：辨識類別與樣本蒐集方式、如何確認辨識穩定、如何避免同一張卡重複加入。',
    map: '智慧 AI 範本直接對應：「圖卡名稱」改成 4 類，加一個「單價」清單；「紀錄編號」就是購物車；開始畫面加輸入預算、必買類別（照生活 AI 範本的打字輸入）；「看統計」改成「結帳」，結語判斷超支與必買。刪除：在購物車畫面加按鈕，刪除最後一筆或指定第幾筆，同步扣回「統計數量」與總金額。',
    url: tp115('%E5%9C%8B%E4%B8%ADAI%20%E6%99%BA%E6%85%A7%E7%94%9F%E6%B4%BB%E7%B5%84'), src: '臺北市科技教育網（芳和國中轉載 PDF）', extra: '<p><a class="button" href="practice/shopping-helper-question.pdf" download>練習題 PDF ↓</a> <a class="button" href="practice/shopping-helper-cards.pdf" download>5 張練習圖卡 PDF ↓</a></p>',
  },
  {
    group: 'smart', region: '教育部工作坊範例', year: '116 年度工作坊（場次一）', title: '均衡飲食小營養師',
    tags: ['5 類食物圖卡', '記錄一餐份數', '穩定判定＋防重複', '缺少／偏多建議'],
    summary: '學生外食不清楚自己吃了什麼。依序出示食物圖卡，系統辨識類別並記錄一餐攝取份數，再依規則分析是否均衡並給建議。',
    req: [
      '訓練模式：五類自動取樣（含背景）。',
      '記錄一餐：穩定判定後才記錄，並防止同一張卡重複計入。',
      '均衡分析：逐類判斷缺少或偏多，給出建議。',
    ],
    doc: '範例說明文件列出：要解決的問題、主要功能、重要變數與自訂積木，以及辨識類別、提高穩定度、誤判時的處理流程圖。',
    map: '幾乎就是範本本身：「統計數量」＝每類份數，結語改成逐類比較「建議份數」清單，輸出缺少／偏多。',
    url: 'https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=24496', src: '教育部工作坊教材頁（範例說明文件由桃園市競賽網轉載）',
  },
  {
    group: 'life', region: '臺北市', year: '115 年市賽初賽（選拔 116 全國）', title: '防詐訊息分流系統',
    tags: ['0／1 輸入檢查', '加權風險值', '區間分流', '穩定排序', '手勢／臉部操作'],
    summary: '依訊息特徵計算風險值，把每則訊息分到一般、注意、高風險三區，最後產生處理清單。',
    req: [
      '每則訊息輸入 4 項，只接受 0 或 1，其他值要提示重新輸入：已知聯絡人、含網址、要求個資、要求付款。',
      '風險值：非已知聯絡人 +1、含網址 +2、要求個資 +3、要求付款 +4（例：0,1,1,0 → 6）。',
      '分流：0～2 一般區、3～5 注意區、6 以上高風險區。',
      '每則收到後立即顯示：編號、風險值、所屬區，以及三區目前累積數。',
      '全部輸入完產生處理清單：風險值高者優先，同分先輸入者優先。',
      'AI 互動：至少一項手勢或臉部位置操作（例：張開手掌確認下一則、左右轉頭查看各區）。',
    ],
    doc: '說明文件要寫：如何記錄每則訊息的資料、風險值與輸入順序；AI 動作如何避免連續重複觸發。',
    map: '生活 AI 範本：「打字人數」那段改成連續問 4 題並檢查 0／1；「計算結果」改成加權加總與三段判斷；紀錄清單存編號與風險值。排序用「從高分往低分掃描」或插入排序，同分保留輸入順序。手勢只廣播「下一則」，加冷卻時間防重複。',
    url: tp115('%E5%9C%8B%E4%B8%AD%E7%94%9F%E6%B4%BBAI%20%E4%BA%92%E5%8B%95%E7%B5%84'), src: '臺北市科技教育網（芳和國中轉載 PDF）',
  },
  {
    group: 'life', region: '臺北市', year: '114 年市賽初賽', title: '環境感測物聯網',
    tags: ['模擬感測', '即時更新', '危險警示', '情境切換'],
    summary: '沒有專業儀器，也能用模擬感測器蒐集環境數據（PM2.5、氣溫、濕度、水質酸鹼值），即時傳到平台並提醒使用者。',
    req: [
      '至少 3 種感測項目，數據要即時變化並顯示（數字、顏色或圖表）。',
      '數據達危險值時發出提示（文字、聲音或動畫），並提醒採取行動，例如戴口罩、開冷氣、啟動淨水器。',
      '可切換不同情境（例：空氣污染區與公園），感測器即時更新並回饋。',
    ],
    doc: '說明文件要寫：變數／自訂積木／串列／角色、「感測→傳輸→警示」流程圖或虛擬碼，以及測試內容。',
    map: '生活 AI 範本的「資訊面板」改成重複更新；各感測值用清單存（項目名稱、目前值、危險門檻），情境切換就是換一組「基準值」。',
    url: 'https://www.ccjh.tp.edu.tw/uploads/17592235155075900eWkF.pdf', src: '臺北市成淵高中轉載（含說明文件範例）',
  },
  {
    group: 'life', region: '屏東縣', year: '114 學年度縣賽初賽', title: '防疫守門員 2.0：校園健康通報系統',
    tags: ['學生／教師雙介面', '小數輸入', '門檻名單', '症狀統計圖'],
    summary: '幫導師做健康通報系統：學生快速填報健康狀況，老師一眼看出需要關注、請假或提醒早睡的學生。',
    req: [
      '學生端：座號／姓名（可事先建名單供點選）、頭痛／咳嗽／流鼻水（是或否）、特殊不適（肚子痛、拉肚子、喉嚨痛可勾選）、體溫（可到小數，如 36.8）。',
      '體溫 37.5 度以上自動列入「高體溫關懷名單」。',
      '教師端可切換顯示：今日通報總人數、全班症狀圖表、個人症狀清單、體溫警示名單（座號與體溫）。',
    ],
    doc: '縣賽評分比重：UI／UX 25%、功能完整性 50%、問題解決創意 25%。',
    map: '生活 AI 範本＋智慧 AI 範本的圖表：學生端用輸入畫面，症狀用平行清單；教師端借用「畫長條圖」畫症狀人數。',
    url: 'https://www.nptups.ptc.edu.tw/wp-content/uploads/sites/49/2025/11/%E5%B1%8F%E6%9D%B1%E7%B8%A3114%E5%AD%B8%E5%B9%B4%E5%BA%A6%E4%B8%AD%E5%B0%8F%E5%AD%B8%E8%B2%93%E5%92%AA%E7%9B%83%E7%AB%B6%E8%B3%BD%E5%AF%A6%E6%96%BD%E8%A8%88%E7%95%AB.pdf', src: '屏東縣實施計畫附件二',
  },
  {
    group: 'life', region: '臺北市', year: '113 年市賽初賽', title: '節能省電與乾淨能源',
    tags: ['開放題', '動畫＋互動', '至少 3 項任務'],
    summary: '臺灣能源缺乏又依賴電力。用動畫、遊戲或互動程式宣傳節能省電，至少完成三項任務。',
    req: ['任務 1：呈現缺電造成的問題。', '任務 2：呈現省電的具體作法。', '其餘任務見原文（乾淨能源相關）。'],
    doc: '舊制「生活應用組」開放題，現在的生活 AI 互動組更偏向輸入→處理→輸出的工具型題目。',
    map: '可當暖身：用範本的畫面切換做出 3 個任務畫面。',
    url: 'https://www.yphs.tp.edu.tw/wp-content/uploads/doc/yp1288/%E8%87%BA%E5%8C%97%E5%B8%82113%E5%B9%B4%E5%9C%8B%E4%B8%AD%E5%B0%8F%E5%AD%B8%E7%94%9FScratch%E8%B2%93%E5%92%AA%E7%9B%83%E5%89%B5%E6%84%8F%E7%AB%B6%E8%B3%BD%E5%88%9D%E8%B3%BD%E9%A1%8C%E7%9B%AE.pdf', src: '延平中學轉載 PDF',
  },
  {
    group: 'life', region: '全國賽', year: '115 年度（國中生活應用組）', title: '遊園列車',
    tags: ['人數輸入', '座位資料', '優先順序', '分配結果'],
    summary: '全國賽現場題，題目全文在官方 PDF。', req: ['詳細規則請看官方題目 PDF（本頁未能取得全文）。'],
    doc: '', map: '生活 AI 範本：人數輸入＋清單存座位，依優先順序分配。',
    url: 'https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=19858', src: '全國貓咪盃官網',
  },
  {
    group: 'life', region: '全國賽', year: '114 年度（國中生活應用組）', title: '智慧停車場',
    tags: ['車位狀態', '進出場', '計時計費'],
    summary: '全國賽現場題，題目全文在官方 PDF。', req: ['詳細規則請看官方題目 PDF（本頁未能取得全文）。'],
    doc: '', map: '生活 AI 範本：車位用清單存狀態，進場／出場是兩種輸入，計費放在「計算結果」。',
    url: 'https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=18118', src: '全國貓咪盃官網',
  },
];

const upcoming = [
  ['新北市', '116 年度初賽題目（四組）', '已於 115/10/5 公布，放在新北競賽資料夾「1151005 初賽題目公布」', 'https://drive.google.com/drive/folders/1Y5MmaEznxL47xJj5NzlZ-ggpGfqAKiAg', '現場複賽 116/1/5–6（當天命題）'],
  ['新竹縣', '116 年度初賽題目', '放在新竹縣競賽網的雲端資料夾', 'https://docs.google.com/folderview?id=1VJk4ROxCJqzzdfNAqzdi0TJb9_UTj-Zv', ''],
  ['臺北市', '115 年市賽決賽', '國中組 115/12/11 現場競賽，題目賽後才可能公開', 'https://www.dcsh.tp.edu.tw/news/%E8%87%BA%E5%8C%97%E5%B8%82115%E5%B9%B4%E5%9C%8B%E4%B8%AD%E5%B0%8F%E5%AD%B8%E7%94%9Fscratch%E8%B2%93%E5%92%AA%E7%9B%83%E5%89%B5%E6%84%8F%E7%AB%B6%E8%B3%BD/', ''],
  ['新竹市', '115 學年度市賽', '115/12/12 現場命題', 'https://www.sggs.hc.edu.tw/news/115%E5%AD%B8%E5%B9%B4%E5%BA%A6%E6%96%B0%E7%AB%B9%E5%B8%82%E8%B2%93%E5%92%AA%E7%9B%83%E7%AB%B6%E8%B3%BD/', ''],
  ['桃園市', '115 年度市賽', '國中生活 AI 互動組 12/13 上午、AI 智慧生活組 12/13 下午，現場命題', 'https://game.tyc.edu.tw/scratch115/index.php?do=news&op=view&id=14', '競賽網另有圖卡規格與現場讀取說明'],
  ['彰化縣', '115 年縣賽初賽', '115/11/18 各校同步 210 分鐘，題目公布在 it.chc.edu.tw', 'https://it.chc.edu.tw/', ''],
  ['嘉義縣', '115 年度縣賽（挑戰賽含國中智慧生活組）', '題目公布在嘉義縣程式教育專題網站', 'https://coding.cyc.edu.tw/', ''],
];

const card = q => `<article class="q-card ${q.group}"><header><span class="badge">${q.group === 'smart' ? 'AI 智慧生活' : '生活 AI 互動'}</span><span class="where">${esc(q.region)}｜${esc(q.year)}</span></header><h3>${esc(q.title)}</h3><div class="chips">${q.tags.map(t => `<code>${esc(t)}</code>`).join('')}</div><p>${esc(q.summary)}</p><details${q.group === 'smart' ? ' open' : ''}><summary>功能要求</summary><ol>${q.req.map(r => `<li>${esc(r)}</li>`).join('')}</ol>${q.doc ? `<p class="muted">${esc(q.doc)}</p>` : ''}</details><div class="map"><b>用範本怎麼改</b><p>${esc(q.map)}</p></div>${q.extra || ''}<a href="${q.url}" target="_blank" rel="noopener">看原始題目 ↗</a><span class="muted"> ${esc(q.src)}</span></article>`;

const html = `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>各縣市歷屆題目｜資訊競賽學習空間</title><link rel="stylesheet" href="teaching.css"><link rel="stylesheet" href="sop.css"><style>
.q-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:28px}.q-card{background:white;border:1px solid var(--line);border-radius:16px;padding:22px}.q-card.smart{border-top:6px solid #855cd6}.q-card.life{border-top:6px solid #4c97ff}.q-card header{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--muted)}.badge{font-weight:700;color:var(--ink)}.q-card h3{font-size:22px;margin:10px 0 6px}.q-card p{color:var(--muted)}.q-card ol{padding-left:22px;font-size:15px}.q-card details{margin:8px 0}.q-card summary{cursor:pointer;font-weight:700}.map{background:#fff4e7;border-radius:10px;padding:10px 14px;margin:10px 0}.map p{margin:4px 0 0;color:var(--ink)!important;font-size:15px}.filter{display:flex;gap:8px;margin:0 0 18px}.filter button{background:white;color:var(--ink);border:1px solid var(--ink);font-size:14px;padding:6px 14px}.filter button[aria-pressed=true]{background:var(--ink);color:white}
@media(max-width:760px){.q-grid{grid-template-columns:1fr}}</style></head><body class="scratch">
<a class="skip" href="#main">跳至主要內容</a><header><a class="brand" href="index.html"><span class="brand-mark">⌘</span> 資訊競賽學習空間</a><nav aria-label="主要導覽"><a href="index.html">課程首頁</a><a href="scratch.html" aria-current="page">Scratch 競賽</a><a href="bdesigner.html">BDesigner 製作</a></nav></header>
<main id="main"><nav class="group-nav" aria-label="Scratch 導覽"><a href="scratch.html">← 返回組別選擇</a><a href="scratch-smart-ai-sop.html">智慧 AI SOP</a><a href="scratch-life-ai-sop.html">生活 AI SOP</a><a href="scratch-past-questions.html" aria-current="page">歷屆題目</a></nav>
<section class="hero compact"><p class="eyebrow">各縣市 × 全國 · 國中組</p><h1>歷屆題目彙整</h1><p class="lead">把各縣市公開的國中組題目整理成「功能要求＋用範本怎麼改」，練習時先挑一題，60 分鐘做出縮小版。</p></section>
<section class="panel"><h2>先看出題規律</h2><ul>
<li><b>AI 智慧生活組</b>都是「圖卡辨識 → 穩定判定 → 移開才算下一筆 → 統計／判斷 → 建議」，題目會明寫要說明「如何確認穩定」「如何避免重複加入」。範本的五次判斷＋移開才記錄正是這個核心。</li>
<li><b>生活 AI 互動組</b>都是「多欄位輸入＋輸入檢查 → 規則計算（加權、區間、門檻）→ 即時顯示 → 清單排序或統計」，再加一項手勢／臉部 AI 操作，並要求說明如何避免連續觸發。</li>
<li>臺北市 114 年的命題重點就寫明：國中題可出「可以輸入及輸出的應用工具」，例如幣別轉換計算機。</li>
</ul></section>
<div class="filter" role="group" aria-label="篩選組別"><button type="button" data-f="all" aria-pressed="true">全部</button><button type="button" data-f="smart" aria-pressed="false">AI 智慧生活組</button><button type="button" data-f="life" aria-pressed="false">生活 AI 互動組</button></div>
<section class="q-grid" aria-label="題目列表">${questions.map(card).join('')}</section>
<section id="pending" class="panel"><h2>還沒整理進來、可以自己去看的題目</h2>${'<div class="table-wrap"><table><thead><tr><th>縣市</th><th>賽事</th><th>狀態</th><th>備註</th></tr></thead><tbody>' + upcoming.map(([r, n, s, u, note]) => `<tr><td>${r}</td><td><a href="${u}" target="_blank" rel="noopener">${n} ↗</a></td><td>${s}</td><td>${note}</td></tr>`).join('') + '</tbody></table></div>'}<p class="muted">新北、新竹縣題目放在 Google 雲端資料夾，需在瀏覽器開啟；現場命題的縣市要等賽後公告。</p></section>
<section class="panel sources"><h2>說明</h2><p>本頁是教學用的摘要與改寫，不是題目原文；比賽與練習請以各縣市公告的原始檔為準。整理日期：2026-12-07。</p></section>
</main><footer>從讀題、實作到驗證，累積能說明的作品。<a href="https://github.com/taksito/chjs-it-adv">GitHub 教材庫 ↗</a></footer>
<script>function pick(f){document.querySelectorAll('.filter button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.f===f));document.querySelectorAll('.q-card').forEach(c=>{c.hidden=f!=='all'&&!c.classList.contains(f);});}
document.querySelectorAll('.filter button').forEach(b=>b.addEventListener('click',()=>{pick(b.dataset.f);history.replaceState(null,'',b.dataset.f==='all'?location.pathname:'#'+b.dataset.f);}));
const h=location.hash.slice(1);if(h==='smart'||h==='life')pick(h);</script>
</body></html>
`;
fs.writeFileSync('scratch-past-questions.html', html);
console.log(`Built scratch-past-questions.html (${questions.length} questions, ${upcoming.length} pending sources)`);
