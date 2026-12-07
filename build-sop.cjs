// Build the two competition SOP pages from templates/blocks.json:
//   node build-sb3.cjs && node build-sop.cjs
// Block pictures are drawn in the browser by scratchblocks from the same source as the .sb3 files.
'use strict';
const fs = require('node:fs');
const blocks = require('./templates/blocks.json');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RAW = 'https://raw.githubusercontent.com/taksito/chjs-it-adv/main/templates/';
const tw = f => `https://turbowarp.org/editor?project_url=${RAW}${f}`;

const nav = `<a class="skip" href="#main">跳至主要內容</a><header><a class="brand" href="index.html"><span class="brand-mark">⌘</span> 資訊競賽學習空間</a><nav aria-label="主要導覽"><a href="index.html">課程首頁</a><a href="scratch.html" aria-current="page">Scratch 競賽</a><a href="bdesigner.html">BDesigner 製作</a></nav></header>`;
const foot = `<footer>從讀題、實作到驗證，累積能說明的作品。<a href="https://github.com/taksito/chjs-it-adv">GitHub 教材庫 ↗</a></footer>`;
const renderScript = `<script src="https://cdn.jsdelivr.net/npm/scratchblocks@3.7.2/build/scratchblocks.min.js"></script><script src="https://cdn.jsdelivr.net/npm/scratchblocks@3.7.2/build/translations-all.js"></script><script src="sop.js"></script>`;
function page(title, body) {
  return `<!doctype html>\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}｜資訊競賽學習空間</title><link rel="stylesheet" href="teaching.css"><link rel="stylesheet" href="sop.css"></head><body class="scratch">${nav}<main id="main">${body}</main>${foot}${renderScript}</body></html>\n`;
}
const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const list = items => `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const olist = items => `<ol>${items.map(i => `<li>${i}</li>`).join('')}</ol>`;
const toc = items => `<nav class="lesson-index" aria-label="本頁目錄">${items.map(([id, t], i) => `<a href="#${id}">${i + 1}. ${t}</a>`).join('')}</nav>`;
function spriteBlocks(group, order, notes) {
  return order.map(name => {
    const scripts = blocks[group].sprites[name];
    if (!scripts) throw new Error(`No sprite ${name} in ${group}`);
    return `<details class="sprite-blocks"${notes[name]?.open ? ' open' : ''}><summary><b>${esc(name === 'Stage' ? '舞台' : name)}</b><span>${esc(notes[name]?.text || '')}</span></summary><div class="script-grid">${scripts.map(s => `<pre class="blocks">${esc(s.trim())}</pre>`).join('')}</div></details>`;
  }).join('');
}
const chips = arr => `<div class="chips">${arr.map(a => `<code>${esc(a)}</code>`).join('')}</div>`;
const downloadPanel = (file, label) => `<section id="template" class="panel download"><div><p class="eyebrow">標準範本 · 可直接匯入</p><h2>${label}</h2><p>下載後用 Scratch（含貓咪盃 Scratch3-AI 1.7.0）「檔案 → 從你的電腦挑選」開啟；不用攝影機就能先用按鍵／滑鼠把流程跑通。</p></div><div class="download-actions"><a class="button" href="templates/${file}" download>下載 .sb3 範本 ↓</a><a class="button ghost" href="${tw(file)}" target="_blank" rel="noopener">在 TurboWarp 線上開啟 ↗</a></div></section>`;
const screenFlow = (items) => `<ol class="architecture-flow">${items.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('')}</ol>`;
const switchRule = `<section id="switch" class="panel"><h2>畫面切換規則（兩組共用）</h2><p class="scene-flow">設定「下一畫面」→ 廣播「切換畫面」→ 舞台：<b>廣播「清除畫面」並等待</b> → 換背景 → 設定「畫面」→ 廣播「進入畫面」</p>${list([
  '每個角色都有兩段固定程式：收到「清除畫面」就隱藏；收到「進入畫面」時，<b>如果 畫面 = 自己的畫面</b>才顯示。',
  '畫筆圖表由舞台在「清除畫面」時清掉；<b>資料清單不在這裡清</b>，只有「重新開始」才重設。',
  '迴圈用「重複直到 畫面 ≠ 本畫面」，離開畫面後自動結束，不會有舊按鈕或舊迴圈殘留。',
  '新增畫面只要三步：舞台新增背景（名稱＝畫面名稱）→ 複製一個按鈕角色 → 改「如果 畫面 = …」與按下後的「下一畫面」。',
])}</section>`;
const officialNote = `<p class="muted">官方資料依 116 年度全國貓咪盃公告整理（2026-12 查閱）；每年規則與題目會變，比賽前請再核對<a href="https://proj.moe.edu.tw/cat/">全國官網</a>與<a href="https://scratch.ntpc.edu.tw/">新北市競賽網</a>。本頁範本與流程是課堂訓練架構，不是官方命題。</p>`;

/* =========================== 智慧 AI =========================== */
const smartBody = `
<nav class="group-nav" aria-label="Scratch 組別導覽"><a href="scratch-smart-ai.html">← 返回智慧 AI 架構</a><a href="scratch-smart-ai-sop.html" aria-current="page">智慧 AI SOP</a><a href="scratch-life-ai-sop.html">生活 AI SOP</a><a href="scratch-past-questions.html">歷屆題目</a></nav>
<section class="hero compact"><p class="eyebrow">國中 AI 智慧生活組 · 比賽 SOP</p><h1>2 小時，先把骨架跑通。</h1><p class="lead">打開範本 → 改圖卡資料 → 用按鍵模擬測完流程 → 接上 ML2Scratch → 補題目功能 → 交件。</p></section>
${toc([['official', '官方規定重點'], ['template', '下載範本'], ['timeline', '120 分鐘 SOP'], ['contract', '兩人約定表'], ['logic', '判斷審核邏輯'], ['blocks', '完整積木'], ['ai', '接上 ML2Scratch'], ['switch', '畫面切換'], ['test', '反例測試'], ['doc', '說明文件'], ['lessons', '訓練節次']])}
<section id="official" class="panel"><h2>官方規定重點（116 年度）</h2>${table(['項目', '內容'], [
  ['隊伍', '每隊 2 名學生＋1 名指導老師；學生只能報 1 隊、不得跨組'],
  ['繳交', '作品 <code>.sb3</code>＋程式說明文件 <code>.odt</code>＋<b>ML2Scratch 模型訓練檔 <code>.json</code></b>（本組獨有）'],
  ['AI 模組', 'ML2Scratch、Facemesh2Scratch、Handpose2Scratch（各組必用模組依題目公告）；另可用音樂、畫筆'],
  ['圖卡', 'A4 橫式；左右各 3 cm 手持區；中央約 148×105 mm 辨識區＋粗黑框；霧面紙；鏡頭距離約 30–50 cm'],
  ['評分', '說明文件 15%（任務規劃 5%、AI 應用流程規劃 10%）＋作品 85%（<b>模型及系統穩定度 30%</b>、應用完整性與創意 40%、辨識與互動體驗 15%）'],
  ['題目', '比賽當天現場公布；範圍含各領域、議題、生活與 AI'],
])}${officialNote}</section>
${downloadPanel('smart-ai-template.sb3', '智慧 AI 組標準範本')}
<section class="panel"><h2>範本已經做好的事</h2>${screenFlow([['開始', '說明＋開始按鈕'], ['辨識', '同編號 5 次 → 預覽'], ['審核', '錯了按重新辨識'], ['移除才記錄', '回到 0 穩定 3 次'], ['統計／結語', '長條圖、折線圖、摘要']])}
${list(['模擬操作：辨識畫面按鍵盤 <kbd>1</kbd>–<kbd>3</kbd>＝拿起圖卡，<kbd>0</kbd>＝移開。左下角顯示 目前標籤／連續次數／狀態／輪次，交件前可在變數區取消勾選。', '「重新辨識」只在預覽時出現；「下一輪」讓折線圖有資料；「看統計」在辨識途中會要求先完成目前這張。', '已用 Scratch 引擎實測：預覽→重新辨識不存、移除才存一筆、持續空白不重複存、第二輪資料正確進折線圖。'])}</section>
<section id="timeline" class="panel"><h2>120 分鐘 SOP（A＝圖卡資料與模型，B＝判斷審核與紀錄）</h2>${table(['時間', '學生 A｜JSON 圖卡資料', '學生 B｜判斷審核', '一起檢查'], [
  ['0–10', '讀題，列出類別編號表：<b>0＝空白</b>、1..N＝圖卡', '讀題，圈出題目要的判斷、統計、結語', '填好「約定表」：編號、名稱、畫面、圖表要比較什麼'],
  ['10–35', 'ML2Scratch 依序收集每類樣本（含空白 0），多角度、30–50 cm、不同光線；訓練後逐張測試', '開範本，改「圖卡名稱」清單、背景文字；用按鍵模擬跑完 5 次／重辨／移除', '35 分：B 的流程用按鍵可完整走到結語'],
  ['35–50', '下載模型 <code>.json</code>（存兩份）；把容易混淆的類別補樣本', '在「讀取辨識標籤」放入 <code>設定 目前標籤 為 (label)</code>，刪掉模擬按鍵', '<b>整合點</b>：真的拿卡測 10 次，調「取樣間隔」「空白門檻」'],
  ['50–80', '開始畫面、操作說明、結語建議文字、介面美化', '依題目加功能：分類規則、提示、得分或警示；檢查圖表', '每 15 分鐘存檔一次（另存新檔加版本號）'],
  ['80–95', '創意加分：音效、動畫回饋、說明更清楚', '反例測試表全部跑一遍並修正', '交換操作，對方當評審挑錯'],
  ['95–110', '說明文件：任務規劃、AI 流程（類別、樣本、門檻）', '說明文件：變數、廣播、自訂積木表', '截圖放進文件'],
  ['110–120', '重開 Scratch → 載入 .sb3＋.json 再測一次', '確認檔名、三個檔案都在', '<b>停止新增功能</b>，只修錯'],
])}</section>
<section id="contract" class="panel"><h2>兩人約定表：先講好名稱，最後才接得起來</h2><div class="intro-grid">
<div><h3>類別編號表（A 負責，B 照用）</h3>${table(['編號', '模型類別', '圖卡名稱（清單第幾項）'], [['0', '空白背景', '不記錄'], ['1', '類別 1', '圖卡名稱 第 1 項'], ['2', '類別 2', '圖卡名稱 第 2 項'], ['…', '…', '…']])}<p class="muted">圖卡背面寫編號，模型類別、清單順序、統計順序都用同一個編號。</p></div>
<div><h3>範本裡的名稱（不要改名）</h3><p><b>廣播</b>${chips(blocks.smart.broadcasts)}</p><p><b>變數</b>${chips(blocks.smart.variables)}</p><p><b>清單</b>${chips(blocks.smart.lists)}</p></div></div>
${table(['資料', '誰寫入', '意義'], [
  ['目前標籤', '讀取辨識標籤（A 的模型）', '鏡頭現在看到的編號，0＝空白'],
  ['候選編號／連續次數', '判斷審核', '正在累計哪一張、連續幾次'],
  ['狀態', '判斷審核、重新辨識', '等待 → 辨識中 → 預覽 → 等待'],
  ['待存編號', '判斷審核', '預覽時凍結的結果；記錄後清為 0'],
  ['紀錄編號／紀錄輪次', '<b>只有「記錄一筆」</b>', '正式資料，一筆一列，兩清單長度一定相同'],
  ['統計數量／每輪數量', '記錄一筆', '長條圖、折線圖直接讀這兩個清單'],
])}</section>
<section id="logic" class="panel"><h2>判斷審核邏輯：讀五次 → 預覽 → 移除才記錄</h2>${table(['狀態', '讀到 0（空白）', '讀到同一編號', '讀到別的編號', '按重新辨識'], [
  ['等待', '維持等待', '—', '候選＝它，次數＝1 → 辨識中', '—'],
  ['辨識中', '次數歸零 → 等待（不足 5 次不記錄）', '次數＋1；到 5 → <b>預覽</b>', '換候選，次數重算＝1', '—'],
  ['預覽', '空白次數＋1；到門檻 → <b>記錄一筆</b> → 等待', '空白次數歸零（還拿著）', '提示「請先移開圖卡」，不記錄', '<b>作廢</b>，回到等待重新累計'],
])}<p class="muted">「五次」是定時讀目前標籤五次（範本每 0.3 秒一次）。ML2Scratch 分類有自己的更新頻率，取樣間隔太短會讀到同一個舊結果，比賽現場要實測調整。</p></section>
<section id="blocks"><div class="section-heading"><div><p class="eyebrow">與 .sb3 範本同一份來源產生</p><h2>完整積木（點開各角色）</h2></div></div>
${spriteBlocks('smart', ['辨識核心', 'Stage', '重新辨識', '圖表', '結語', '開始按鈕', '下一輪', '看統計', '訊息', '繼續辨識', '看結語', '重新開始'], {
  辨識核心: { open: true, text: '學生 B 主力：主迴圈、判斷審核、記錄一筆、更新提示' },
  Stage: { text: '初始化資料、切換畫面、清除畫面、模擬按鍵 0–3' },
  重新辨識: { text: '只在預覽時出現的更正按鈕' },
  圖表: { text: '畫筆畫長條圖＋折線圖（不刷新執行）' },
  結語: { text: '依實際紀錄產生摘要' },
  開始按鈕: { text: '標準按鈕寫法：清除隱藏、進入畫面時判斷顯示' },
})}</section>
<section id="ai" class="panel"><h2>接上 ML2Scratch（A 與 B 的交接點）</h2>${olist([
  '比賽版 Scratch3-AI 開啟範本 → 左下「擴充功能」加入 <b>ML2Scratch</b>，開啟視訊。',
  '依編號表訓練：空白背景與每張圖卡分別按對應的訓練按鈕，每類樣本數量相近（建議 20 張以上，含不同角度與距離）。',
  '測試每張卡都能穩定得到正確 label 後，<b>下載模型 .json</b>（這是要交的模型訓練檔），立刻存一份備份。',
  '到「辨識核心」的 <code>定義 讀取辨識標籤</code>，放入 <code>設定 目前標籤 為 (label)</code>。若模型把空白訓練成別的編號（例如 10），在這裡加「如果 label = 10 就設 0」。',
  '刪除舞台上 0–3 的模擬按鍵程式，再用真卡跑反例測試。下次開啟時，先載入 .sb3 再上傳 .json 模型。',
])}</section>
${switchRule}
<section id="test" class="panel"><h2>反例測試清單（穩定度 30% 的分數在這裡）</h2>${table(['操作', '預期結果', '✓'], [
  ['拿卡不到 5 次就移開', '不記錄', ''], ['拿卡 1 → 1 → 2 → 2…', '次數重算，只有連續同編號才預覽', ''],
  ['預覽時按重新辨識', '舊結果作廢，不記錄', ''], ['預覽後移開圖卡', '只記錄 1 筆', ''], ['移開後一直保持空白', '不會再多記錄', ''],
  ['預覽時直接換另一張卡', '提示先移開，不記錄', ''], ['同一張卡再放一次', '重新累計 5 次，可記第二筆', ''],
  ['0 筆就看統計／結語', '圖表與結語不出錯', ''], ['切畫面來回三次', '沒有殘留按鈕、圖形或重複迴圈', ''],
  ['重開 Scratch，載入 .sb3＋.json', '一切照常', ''],
])}</section>
<section id="doc" class="panel"><h2>程式說明文件（.odt）大綱：對準評分項目</h2><div class="intro-grid"><div><h3>任務規劃（5%）</h3>${list(['生活情境與要解決的問題（一句話）', '使用者操作步驟（3–5 步）', '關鍵變數、清單、廣播、自訂積木表（可從上方約定表複製）', '兩人分工'])}</div><div><h3>AI 應用流程規劃（10%）</h3>${list(['使用的 AI 模組（ML2Scratch）與類別編號表', '樣本蒐集方式：每類數量、角度、距離、光線', '判斷門檻：連續 5 次、空白門檻、取樣間隔，以及為什麼', '流程圖：辨識 → 審核 → 移除記錄 → 統計 → 結語', '測試結果與誤判改善'])}</div></div></section>
<section id="lessons" class="panel"><h2>訓練節次建議（每節 45 分鐘）</h2>${table(['節', '主題', '產出'], [
  ['1', '讀範本：畫面切換、按鈕兩段固定程式', '新增一個畫面不出錯'], ['2', '狀態機：等待／辨識中／預覽，用按鍵模擬', '畫出狀態表，跑通 5 次'],
  ['3', 'ML2Scratch 樣本、訓練、匯出／重載 JSON', '一份可重載的模型'], ['4', '清單與統計，畫筆長條圖、折線圖', '自己改圖表顏色、刻度'],
  ['5', '結語依資料產生、提示文字、互動回饋', '結語不寫死'], ['6', '歷屆題目改編練習（限時 60 分）', '完成一個縮小版作品'],
  ['7', '說明文件與口頭報告', '一份 .odt'], ['8', '全真模擬 120 分鐘＋互評', '三個交件檔'],
])}</section>
<section class="panel sources"><h2>資料來源</h2>${list([
  '<a href="https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=24497">116 年創作工具、評分規準、程式說明文件格式、卡片規格 ↗</a>',
  '<a href="https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=24386">116 年度實施計畫 ↗</a>',
  '<a href="https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=24379">貓咪盃競賽軟體 Scratch3-AI 1.7.0 版 ↗</a>',
  '<a href="https://scratch.ntpc.edu.tw/">新北市 Scratch 競賽網（初賽題目、作品分享、評分規準資料夾）↗</a>',
  '<a href="https://proj.moe.edu.tw/cat/cl.aspx?n=2135">全國歷年成果 ↗</a>',
])}</section>`;

/* =========================== 生活 AI =========================== */
const lifeBody = `
<nav class="group-nav" aria-label="Scratch 組別導覽"><a href="scratch-life-ai.html">← 返回生活 AI 架構</a><a href="scratch-smart-ai-sop.html">智慧 AI SOP</a><a href="scratch-life-ai-sop.html" aria-current="page">生活 AI SOP</a><a href="scratch-past-questions.html">歷屆題目</a></nav>
<section class="hero compact"><p class="eyebrow">國中生活 AI 互動組 · 比賽 SOP</p><h1>介面只廣播，資料集中處理。</h1><p class="lead">開始 → 輸入（左右選擇／鍵盤打字）→ 檢查 → 處理 → 結果 → 結語。範本先跑通，再換成題目的資料與規則。</p></section>
${toc([['official', '官方規定重點'], ['template', '下載範本'], ['timeline', '120 分鐘 SOP'], ['plan', '讀題拆解表'], ['blocks', '完整積木'], ['input', '輸入三種寫法'], ['switch', '畫面切換'], ['test', '測試清單'], ['doc', '說明文件'], ['past', '歷屆題型']])}
<section id="official" class="panel"><h2>官方規定重點（116 年度）</h2>${table(['項目', '內容'], [
  ['隊伍', '每隊 2 名學生＋1 名指導老師'],
  ['繳交', '作品 <code>.sb3</code>＋程式說明文件 <code>.odt</code>'],
  ['AI 模組', 'ML2Scratch、Facemesh2Scratch、Handpose2Scratch 依題目指定；另可用音樂、畫筆'],
  ['評分', '說明文件 15%（問題描述與需求 5%、資料結構與設計 5%、程式設計與流程 5%）＋作品 85%（使用者介面與體驗 25%、<b>功能完整性 40%</b>、問題解決創意 20%）'],
  ['培養能力', '問題拆解與演算法思維'],
])}${officialNote}</section>
${downloadPanel('life-ai-template.sb3', '生活 AI 組標準範本')}
<section class="panel"><h2>範本已經做好的事</h2>${screenFlow([['開始', '情境說明＋開始'], ['輸入', '◀ ▶、方向鍵、打字'], ['檢查', '空白、範圍、格式'], ['處理與結果', '規則運算＋原因'], ['結語', '全部紀錄摘要、重新開始']])}
${list(['範例情境是「票種 × 人數」計算（滿 10 人 9 折），比賽時把清單與「計算結果」換成題目的規則即可。', '按鈕、方向鍵（← → 調人數、↑ ↓ 換票種）都只<b>廣播</b>；舞台收到後才改資料。以後加 AI 手勢，也只要廣播同一個訊息。', '已用 Scratch 引擎實測：沒填名稱會被擋、打字輸入「abc」會提示、12 人正確打折、結語統計正確。'])}</section>
<section id="timeline" class="panel"><h2>120 分鐘 SOP（A＝介面與互動，B＝資料與規則）</h2>${table(['時間', '學生 A｜操作介面', '學生 B｜資料與處理', '一起檢查'], [
  ['0–15', '讀題，畫畫面流程與每頁按鈕', '讀題，填「讀題拆解表」：輸入、規則、輸出', '約定變數、清單、廣播名稱'],
  ['15–40', '開範本，改背景文字、按鈕文字；增減畫面', '改清單資料（選項、單價、限制…），改「檢查輸入」', '40 分：用範本流程能輸入並送出'],
  ['40–65', '左右選擇、鍵盤輸入、題目指定的 AI 輸入', '改「計算結果」，結果文字寫出原因；手算 3 組對照', '<b>整合點</b>：每種輸入都測一次'],
  ['65–85', '結果畫面、結語畫面、操作提示、回饋效果', '紀錄清單、結語統計、例外情況', '每 15 分鐘另存新檔'],
  ['85–100', '介面一致性（字級、顏色、位置）', '測試清單全部跑完並修正', '交換操作找錯'],
  ['100–120', '說明文件：介面與流程截圖', '說明文件：資料結構、規則、流程', '<b>110 分停止新功能</b>，重開檔案驗證'],
])}</section>
<section id="plan" class="panel"><h2>讀題拆解表（第一個 15 分鐘就要寫完）</h2>${table(['欄位', '例：範本', '你的題目'], [
  ['輸入資料（名稱／型別／範圍）', '名稱 文字 必填；人數 整數 1–20；票種 3 選 1', ''],
  ['用什麼方式輸入', '名稱＝鍵盤；人數＝◀ ▶ 或打字；票種＝◀ ▶', ''],
  ['資料清單（平行清單）', '選項＋單價；紀錄名稱／選項／人數／金額', ''],
  ['處理規則（依優先順序）', '小計＝人數×單價；10 人以上 9 折並四捨五入', ''],
  ['不合法的情況', '名稱空白、人數 0、超過上限、非整數', ''],
  ['輸出（要顯示什麼、原因）', '金額與打折原因', ''],
  ['結語', '共幾筆、總金額、建議', ''],
])}<p><b>範本名稱</b>：廣播 ${chips(blocks.life.broadcasts)} 變數 ${chips(blocks.life.variables)} 清單 ${chips(blocks.life.lists)}</p></section>
<section id="blocks"><div class="section-heading"><div><p class="eyebrow">與 .sb3 範本同一份來源產生</p><h2>完整積木（點開各角色）</h2></div></div>
${spriteBlocks('life', ['Stage', '資訊面板', '打字人數', '打字名稱', '人數減', '送出', '開始按鈕', '人數加', '選項上', '選項下', '再輸入一筆', '看結語', '重新開始'], {
  Stage: { open: true, text: '學生 B 主力：初始化、切換畫面、資料改變、檢查輸入、計算結果' },
  資訊面板: { text: '依畫面顯示輸入狀態、結果、結語' },
  打字人數: { text: '鍵盤輸入＋格式檢查（整數、範圍）' },
  打字名稱: { text: '鍵盤輸入文字' },
  人數減: { text: '左右按鈕：只廣播，不直接改資料' },
  送出: { text: '送出 → 舞台檢查 → 結果或錯誤提示' },
})}</section>
<section id="input" class="panel"><h2>輸入的三種寫法</h2><div class="intro-grid"><div><h3>點選左右</h3>${list(['按鈕被點擊 → 廣播「人數加一」', '舞台檢查上下限再改變數', '清單選項用「序號」循環：超過長度回到 1'])}</div><div><h3>鍵盤打字</h3>${list(['詢問並等待 → 檢查 (答案) 再存', '整數檢查：答案 = 四捨五入(答案)', '範圍檢查：大於 0 且不大於上限'])}</div></div><p>題目若指定 AI 模組（例如手勢、臉部），把偵測結果當成第四種輸入：偵測到動作 → 廣播同一個訊息，<b>規則程式完全不用改</b>，再加冷卻時間避免一次觸發多下。</p></section>
${switchRule}
<section id="test" class="panel"><h2>測試清單（功能完整性 40%）</h2>${table(['操作', '預期結果', '✓'], [
  ['什麼都沒輸入就送出', '提示缺少的資料，留在輸入畫面', ''], ['人數減到 0／加到上限', '停在邊界，不會變負數或超過', ''],
  ['打字輸入 abc、3.5、空白', '提示格式錯誤，原值不變', ''], ['剛好在規則邊界（9 人、10 人）', '結果與手算相同', ''],
  ['結果頁 → 再輸入一筆', '輸入清空、紀錄保留', ''], ['結語 → 重新開始', '所有紀錄清空', ''],
  ['方向鍵在非輸入畫面按', '不改資料', ''], ['切畫面來回', '沒有殘留按鈕與文字', ''],
])}</section>
<section id="doc" class="panel"><h2>程式說明文件（.odt）大綱：對準評分項目</h2>${table(['評分項目', '要寫什麼'], [
  ['問題描述與需求 5%', '情境、使用者、要解決的問題；需求拆成條列（可直接用讀題拆解表）'],
  ['資料結構與設計 5%', '變數表、清單表（平行清單的意義）、廣播表'],
  ['程式設計與流程 5%', '畫面流程圖；檢查與計算的規則順序；測試結果'],
])}</section>
<section id="past" class="panel"><h2>歷屆國中題型（練習用）</h2>${table(['年度', '題目', '練習重點'], [
  ['115 全國', '遊園列車', '人數輸入、座位資料、優先順序、分配結果'], ['114 全國', '智慧停車場', '車位狀態、進出場、計時計費'],
  ['115 臺北市初賽', '防詐訊息分流系統（AI 智慧生活組）', '依辨識結果分類並統計'],
])}<p class="muted">題目全文請見<a href="https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=19858">115 年題目</a>、<a href="https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=18118">114 年題目</a>。練習方式：用範本在 60 分鐘內做出縮小版，再擴充。</p></section>
<section class="panel sources"><h2>資料來源</h2>${list([
  '<a href="https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=24497">116 年評分規準與程式說明文件格式 ↗</a>',
  '<a href="https://proj.moe.edu.tw/cat/News_Content.aspx?n=2108&s=24386">116 年度實施計畫 ↗</a>',
  '<a href="https://scratch.ntpc.edu.tw/">新北市 Scratch 競賽網 ↗</a>',
])}</section>`;

fs.writeFileSync('scratch-smart-ai-sop.html', page('智慧 AI 比賽 SOP', smartBody));
fs.writeFileSync('scratch-life-ai-sop.html', page('生活 AI 比賽 SOP', lifeBody));
fs.writeFileSync('sop.js', `'use strict';
// Draw Scratch blocks (English source → 繁體中文) with scratchblocks; leave the text if the library is unavailable.
(function(){
  if(!window.scratchblocks) return;
  var zh = scratchblocks.allLanguages && (scratchblocks.allLanguages.zh_tw || scratchblocks.allLanguages['zh-tw']);
  document.querySelectorAll('pre.blocks').forEach(function(pre){
    try{
      var doc = scratchblocks.parse(pre.textContent, {languages:['en']});
      if(zh) doc.translate(zh);
      var svg = scratchblocks.render(doc, {style:'scratch3', scale:0.7});
      var box = document.createElement('div'); box.className='blocks-svg'; box.appendChild(svg);
      pre.replaceWith(box);
    }catch(e){ console.error('scratchblocks', e); }
  });
})();
`);
fs.writeFileSync('sop.css', `.lesson-index{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 24px}.lesson-index a{background:#e8eae2;border-radius:6px;text-decoration:none;font-size:13px;padding:6px 12px}
.table-wrap{overflow-x:auto;margin:12px 0}table{border-collapse:collapse;width:100%;font-size:15px}th,td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}th{background:#eef2eb;white-space:nowrap}td:first-child{white-space:nowrap;font-weight:700}
.panel h3{font-size:18px;margin:4px 0 8px}.download{display:flex;justify-content:space-between;align-items:center;gap:24px;background:#fff4e7}.download-actions{display:flex;flex-direction:column;gap:10px;min-width:220px}.button.ghost{background:white;color:var(--ink);border:1px solid var(--ink)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}.chips code,td code,li code,p code{background:#eef2eb;border-radius:5px;padding:1px 6px;font-size:14px}kbd{border:1px solid #aaa;border-bottom-width:2px;border-radius:4px;padding:0 5px;font-size:14px;background:white}
.sprite-blocks{border:1px solid var(--line);border-radius:12px;background:white;margin-bottom:12px}.sprite-blocks>summary{cursor:pointer;padding:14px 20px;display:flex;gap:16px;align-items:baseline}.sprite-blocks>summary span{font-size:14px;color:var(--muted)}.script-grid{display:flex;flex-wrap:wrap;gap:22px;padding:6px 20px 20px;align-items:flex-start}.script-grid pre{font-size:13px;background:#f6f6f6;padding:10px;border-radius:8px;white-space:pre-wrap}.blocks-svg{overflow-x:auto;max-width:100%}
@media(max-width:760px){.download{flex-direction:column;align-items:stretch}.download-actions{min-width:0}td:first-child{white-space:normal}}
@media print{.sprite-blocks{break-inside:avoid}.sprite-blocks:not([open])>*:not(summary){display:block}}
`);
console.log('Built scratch-smart-ai-sop.html, scratch-life-ai-sop.html, sop.css, sop.js');
