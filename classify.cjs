const fs=require('fs');
const rows=JSON.parse(fs.readFileSync('catalog.json','utf8').replace(/^\uFEFF/,''));
// 教學初評；並非官方難度或唯一解法。
const specs=`
1|2|累加與統計|容量累加、提早停止、清單走訪|零人、恰好滿額、容量不足
2|2|累加與統計|總和、條件判斷、找零|付款恰好與不足
3|2|區間與序列|連續座位計數、加總|max(0,區段長度-K+1)
4|3|模擬與狀態|環狀索引、餘數、金額下限|起點不結算；移動後才結算
5|3|查找與分類|次數表、自訂順序輸出|先統計再依指定編號展開
6|3|區間與序列|固定長度區間、滑動視窗|小資料可先用雙迴圈
7|3|數學與規律|最大公因數、輾轉相除、逐項合併|多個數的GCD；先確認零值條件
8|3|模擬與狀態|環狀索引、餘數、迴圈終止|輸出須包含首尾的1
9|3|最佳化與搜尋|有限庫存找零、貪婪策略驗證|須同時檢查庫存、剛好找足與枚數最少
10|2|查找與分類|次數統計、最大值、平手判斷|僅最高票並列時重投
11|2|數學與規律|分區定位、整數商與餘數|座號從1開始；先扣前區座數
12|3|區間與序列|多目標計數、滑動視窗、平手規則|相同次數選最早起始日
13|3|模擬與狀態|環狀索引、狀態更新、歷史最大值|更新能量後處理上限與危機規則
14|4|最佳化與搜尋|有限庫存、組合搜尋、背包建模|優先花最多金額還是買最多件，題意需確認
15|3|最佳化與搜尋|子集合枚舉、最少件數、依序輸出|三件道具最多8種子集合；零件與同件數平手待確認
16|2|字串與解析|字元對照、數字轉換、餘數檢查|字母對照表與檢查碼
17|2|累加與統計|逐項判斷、替換數值、總和|庫存恰好10不補貨
18|1|數學與規律|奇偶判斷、區間累加|可比較迴圈與等差級數解法
19|1|公式與條件|三角形不等式、邏輯且|兩邊和等於第三邊不成立
20|1|公式與條件|計數、多分支對照|只領最高獎金
21|2|公式與條件|配對、最小值、票價公式|先配親子套票再計剩餘票
22|2|累加與統計|總和、最大最小、平均|僅扣掉各一個極值；不必完整排序
23|3|數學與規律|質數判定、篩法、區間總和|1不是質數
24|2|公式與條件|數量折扣、免運門檻|先折扣後判斷免運
25|2|公式與條件|單位換算、公式、多分支、四捨五入|先後取位與分類次序需一致
26|2|累加與統計|總和、最大最小|各扣一個最高與最低分
27|2|查找與分類|集合比對、命中計數、獎金查表|先計命中數再對照獎金
28|2|公式與條件|跨界判斷、複合條件、折扣|測試剛好12歲，以及起終站為10的情況
29|2|查找與分類|集合比對、命中計數、獎金查表|與27是相似策略的不同版本
30|2|公式與條件|代入公式、數值取整、分級|取整數未明示方式，對照42版本
31|2|查找與分類|商品查表、哨兵值、金額累加|-1是結帳標記，不是商品
32|2|數學與規律|遞推、前兩項狀態|N為1或2的初始條件
33|2|累加與統計|乘加累積、逐筆輸出|輸出每一步累積值，不只最終總和
34|3|模擬與狀態|等待人數、有限容量、條件加班|先固定班再判斷是否加班；每小時最多一次
35|3|模擬與狀態|組合判斷、連續無效計數、重置|有效組合後連續無效計數的處理需確認
36|3|模擬與狀態|區間狀態轉移、事件計數、趨勢追蹤|零變化對連續趨勢的處理需確認
37|2|公式與條件|單位換算、BMI公式、分級|與25近似；仍保留來源與措辭差異
38|2|累加與統計|總和、最大最小|與26近似
39|2|查找與分類|集合比對、命中計數、查表|與27近似
40|1|數學與規律|奇偶判斷、區間總和|包含起訖端點
41|2|公式與條件|嚴格跨界、複合條件、折扣|起終站等於10不跨越；重量未滿12
42|2|公式與條件|公式、四捨五入、分級|比30明確要求四捨五入；2100邊界措辭需核對
43|3|模擬與狀態|尺寸分類、庫存扣減、替代分配|30與80的包含關係在文字、符號間不一致
44|4|最佳化與搜尋|排列枚舉、最小成本|最多5選4排列共120種，毋須先教複雜演算法
45|1|公式與條件|體積公式、固定小數位輸出|π固定3.14；兩位小數
46|2|公式與條件|單位換算、BMI公式、取位與分類|與25/37的分級標準及小數位不同
47|2|數學與規律|面積換算、無條件進位|可切割拼鋪；買包而非買片
48|2|公式與條件|分時折扣、多次四捨五入、利潤|制定售價與折後價各自取整
49|2|累加與統計|容量累加、提早停止、失敗輸出|與1同策略但容量不足時輸出不同
50|3|公式與條件|累進費率、四捨五入、最大最小戶號|超出部分分段計費，不是整筆套單一費率
51|3|模擬與狀態|相鄰比較、例外規則、加總|連續滿分優先於一般相同分數
52|3|查找與分類|位置比對、集合交集、雙迴圈|A/B不可重複計數
53|3|查找與分類|分類加總、首次出現順序、去重|名稱與數量需同步管理
54|3|字串與解析|方向指令解析、座標、邊界限制|確認越界按每一步阻擋的規則
55|3|排序與排名|名稱分數配對、降冪排序、取前半|資料同步交換；人數四捨五入
56|4|最佳化與搜尋|動態規劃、跳階計數、初始條件|ways[0]=1；推廣32的遞推
57|2|查找與分類|互斥分級、分組計數|題首寫三獎但輸出明列含佳作共四類
58|2|數學與規律|間隔問題、端點、整數商|四模式；不可整除時終點規則待釐清
59|3|排序與排名|穩定排序、插入、配對資料|密度相同保持輸入順序
60|3|最佳化與搜尋|二分搜尋、範圍縮減、過程輸出|除總次數外需輸出猜測序列
61|3|排序與排名|泡沫排序、每輪追蹤、交換次數|需固定N-1輪輸出
62|3|模擬與狀態|多狀態轉移、無效指令、提早結束|Idle的E規則與總則可能衝突
63|3|查找與分類|次數表、自訂順序展開|可接續5的情境遷移
64|2|查找與分類|互斥分級、分組計數|與57題幹一致
65|2|數學與規律|間隔問題、端點、整數除法|兩模式且保證整除；可作58的前導
66|3|排序與排名|配對資料排序、密度比較|四筆且密度相異；可作59的前導
67|3|最佳化與搜尋|二分搜尋、範圍縮減、次數統計|先學此題再加60的過程輸出
68|3|排序與排名|相鄰交換、泡沫排序、交換次數|固定四筆；輸出分行措辭需核對
69|2|模擬與狀態|兩狀態切換、轉移事件計數|重複O不重複計數
70|2|公式與條件|累進計費、分段公式|適合在50之前教
71|3|查找與分類|年齡分類、配對優惠、方案比較|同價時輸出未明示
72|2|數學與規律|整數商、位移補償、正負號|瞄準方向需抵銷風向
73|3|字串與解析|字母查表、檢查碼、分類計數、平手|可由16延伸
74|3|排序與排名|降冪排序、分組、指定序號免費|免費杯依排序後序號
75|3|最佳化與搜尋|子集合枚舉、最少選取、倍數判定|紅球必選；白球0到3個
76|2|數學與規律|一維編號轉二維、商與餘數|先用K-1消除從1開始的偏移
77|2|累加與統計|最大最小、全距、初始化|含負數；不能把最大最小都設0
78|3|排序與排名|奇偶分組、複合排序鍵|奇數升冪在前，偶數降冪在後
79|3|排序與排名|計算衍生欄位、排名、配對資料|保證戰力不同；但N允許1與找第二高有衝突
80|4|最佳化與搜尋|間隔成本比較、貪婪或狀態DP|比較維持開機成本與再次啟動成本
81|3|最佳化與搜尋|有限枚舉、查表、前導零限制|最多兩位數；數字不可重複
82|2|累加與統計|逐日扣款、首次失敗、提早停止|剛好0仍足夠
83|3|查找與分類|兩兩比較、巢狀迴圈、分數清單|平手不加分；保留輸入順序
84|2|字串與解析|字元走訪、數字辨識、逐位加總|12應算1+2，不是十二
85|3|最佳化與搜尋|絕對距離、枚舉或中位數、平手|偶數個人取較小的最佳座標
86|2|數學與規律|時間轉分鐘、餘數、週期|06:00以前到站的條件需確認
87|2|區間與序列|相鄰比較、連續計數、最大長度|計進步次數；首日不算
88|2|區間與序列|連續相同字元、分段計數、平手|平手保留最早出現
89|4|最佳化與搜尋|依結束時間排序、區間排程、貪婪|結束等於下一開始可接；零長度與平手排序要留意
90|4|最佳化與搜尋|位置狀態、最短時間、動態規劃|不同步法比較總成本；範例3文字有筆誤
91|4|網格與圖形|二維索引、曼哈頓距離、最大訊號|重疊取最大而非相加；可先暴力再談效率
92|3|模擬與狀態|週期分組、累積點數、資格判斷|比較前後週五，且每週最多換一次
93|3|排序與排名|同分分組、容量限制、原序輸出|需核對高分組放不下時是否停止
94|3|模擬與狀態|正負位移、環狀索引、清單更新|離開後翻號；最多進入11次
95|4|最佳化與搜尋|0/1背包、容量狀態、最大價值|每任務選或不選；電力上限100
96|4|區間與序列|門檻過濾、端點與跨度、題意建模|公式寫k但範例回傳區間跨度，先釐清勿直接當LIS
97|4|網格與圖形|有向圖、可達性、分輪傳遞、起點集合|六小題，後段比前段進階
98|4|區間與序列|一維前綴和、二維前綴和、區間查詢|五小題由累積表延伸；需搭配圖片
99|3|模擬與狀態|先到先服務、容量分批、排序策略、裝箱比較|五小題；最後重排最佳化較難
100|2|網格與圖形|重複、角度、旋轉對稱、程式閱讀|五小題，適合不插電及Scratch繪圖
101|3|模擬與狀態|條件判斷、濕度更新、計數、追蹤與除錯|五小題；必須保留積木圖片
102|3|區間與序列|前綴累加、分割點枚舉、最小差|分的是連續兩群，不是任意分組
`.trim().split('\n').map(l=>l.split('|'));
const prerequisites={
'公式與條件':'輸入輸出、變數、四則運算、比較與邏輯',
'數學與規律':'變數、整數運算、條件、基本迴圈',
'累加與統計':'變數初始化、迴圈、條件判斷',
'查找與分類':'清單索引、迴圈、比較、計數器',
'字串與解析':'字串字元、索引、迴圈、型別轉換',
'模擬與狀態':'迴圈、清單、更新順序、條件分支',
'排序與排名':'清單索引、雙層迴圈、交換、資料配對',
'區間與序列':'清單走訪、累加、索引、相鄰比較',
'最佳化與搜尋':'清單、迴圈、候選解比較；依題補搜尋或DP',
'網格與圖形':'座標或表格、索引、方向、迴圈與狀態'
};
for(const [id,level,theme,skills,note] of specs){
 const r=rows.find(x=>x.id===+id); Object.assign(r,{level:+level,theme,skills,prerequisites:prerequisites[theme],note,classification:'教學初評；未完成解題驗證'});
 if(r.id>=97&&r.id<=101)r.subquestions=(r.text.match(/第 \d+ 題/g)||[]).length;
}
const counts=Object.fromEntries([1,2,3,4].map(k=>[k,rows.filter(r=>r.level===k).length]));
const groups=Object.keys(prerequisites).map(t=>({theme:t,count:rows.filter(r=>r.theme===t).length}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={1:'L1 入門',2:'L2 基礎',3:'L3 進階',4:'L4 挑戰'};
let md='# 題目總表與教學初評\n\n整理日期：2026-11-09。來源為 bDesigner 公開題庫，年度篩選114。共102筆，包含97題程式實作與5組素養題（共26個小題）。首頁標題115年與年度選項114不一致，年度依分類原樣記錄。\n\n難度是教學初評，未依學生作答數據校準，也不是官方難度。素養題採整組最高主要負荷初評，組內有較簡單的小題。\n\n'+
'|等級|判準|筆數|\n|---|---|---:|\n'+[1,2,3,4].map(k=>`|${names[k]}|${['','單一公式、簡單條件或基本計數','單層走訪、累加、查表及明確邊界','多項技巧整合、雙層迴圈、排序或狀態模擬','搜尋策略、最佳化、DP、圖論或複雜建模'][k]}|${counts[k]}|`).join('\n')+'\n\n'+
'|ID|題目|來源分類|型態|難度|知識類別|技巧|先備知識|教學提醒|\n|---:|---|---|---|---|---|---|---|---|\n'+rows.map(r=>`|${r.id}|[${r.title}](questions/${r.id}.html)|${r.categories.join('、')}|${r.type}${r.subquestions?`（${r.subquestions}小題）`:''}|${names[r.level]}|${r.theme}|${r.skills}|${r.prerequisites}|${r.note}|`).join('\n');
fs.writeFileSync('題目總表.md',md);
fs.writeFileSync('catalog-classified.json',JSON.stringify(rows,null,2));
const table=rows.map(r=>`<tr data-level="${r.level}" data-theme="${esc(r.theme)}"><td>${r.id}</td><td><a href="${r.local}">${esc(r.title)}</a><small><a href="${r.source}">原題</a>${r.scratch?` · <a href="${r.scratch}">Scratch</a>`:''}</small></td><td>${esc(r.categories.join('、'))}<small>${r.type}${r.subquestions?` · ${r.subquestions}小題`:''}</small></td><td><span class="level l${r.level}">${names[r.level]}</span></td><td>${r.theme}</td><td>${esc(r.skills)}<small>先備：${esc(r.prerequisites)}</small></td><td>${esc(r.note)}</td></tr>`).join('\n');
fs.writeFileSync('題目總表.html',`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>bDesigner 題庫｜教學分類初評</title><style>body{font-family:"Microsoft JhengHei",sans-serif;background:#f4f6fa;color:#202e42;margin:0;padding:28px}main{max-width:1550px;margin:auto}h1{font-size:28px;margin-bottom:8px}p{line-height:1.8}a{color:#1762a2}small{display:block;color:#526071;line-height:1.7;margin-top:5px}.stats{display:flex;gap:12px;flex-wrap:wrap}.card{background:white;border:1px solid #dce2eb;border-radius:9px;padding:14px 20px}input,select{padding:11px;border:1px solid #b5c2d2;border-radius:6px;margin:5px;font:inherit}input{min-width:300px}table{width:100%;border-collapse:collapse;background:white;font-size:14px}th,td{padding:12px;border-bottom:1px solid #dee4eb;text-align:left;vertical-align:top;line-height:1.7}th{background:#e6edf6;position:sticky;top:0}td:first-child{width:30px}.level{white-space:nowrap;padding:3px 7px;border-radius:5px}.l1{background:#d9eee4}.l2{background:#deebff}.l3{background:#fff0cf}.l4{background:#f8dfe5}.wrap{overflow:auto}footer{margin:24px 0;color:#526071}</style><main><h1>bDesigner 題庫與教學分類</h1><p>102筆題目 · 97題程式實作 · 5組素養題（26個小題） · 整理日期 2026-11-09<br>已保存題幹、範例及必要圖片，可離線閱讀；原互動評測環境仍需連線。年度依網站分類記為114，首頁115年標題與選項不一致。<br><b>難度與解題技巧為教學初評，尚未逐題完成解題驗證。題意疑點請先核對再納入正式教材。</b></p><div class="stats">${[1,2,3,4].map(k=>`<div class="card">${names[k]}<br><b>${counts[k]} 筆</b></div>`).join('')}</div><p><a href="觀察與教材建議.md">觀察與教材建議</a> · <a href="題目總表.md">Markdown總表</a> · <a href="catalog-classified.json">完整結構資料</a></p><div><input id="q" placeholder="搜尋題名、技巧、縣市、教學提醒" aria-label="搜尋題目"><select id="level" aria-label="難度"><option value="">所有難度</option>${[1,2,3,4].map(k=>`<option value="${k}">${names[k]}</option>`).join('')}</select><select id="theme" aria-label="知識類別"><option value="">所有知識類別</option>${groups.map(g=>`<option>${g.theme}</option>`).join('')}</select><span id="count"></span></div><div class="wrap"><table><thead><tr><th>ID</th><th>題目與連結</th><th>原分類／型態</th><th>初評難度</th><th>知識類別</th><th>技巧與先備知識</th><th>教學提醒／待確認</th></tr></thead><tbody>${table}</tbody></table></div><footer>原題內容歸原作者及相關主辦單位；保留來源供教學整理追溯。此清單涵蓋指定入口目前可見的題庫，不代表各競賽歷年官方全集。</footer></main><script>const q=document.getElementById('q'),l=document.getElementById('level'),t=document.getElementById('theme');function filter(){let n=0;document.querySelectorAll('tbody tr').forEach(r=>{const ok=(!l.value||r.dataset.level===l.value)&&(!t.value||r.dataset.theme===t.value)&&r.textContent.toLowerCase().includes(q.value.toLowerCase());r.hidden=!ok;if(ok)n++});document.getElementById('count').textContent='顯示 '+n+' / 102 筆'}[q,l,t].forEach(e=>e.addEventListener('input',filter));filter();</script></html>`);
console.log(JSON.stringify({records:rows.length,levels:counts,groups,subquestions:rows.reduce((s,r)=>s+(r.subquestions||0),0)},null,2));
