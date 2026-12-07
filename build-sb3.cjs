// Build the two importable Scratch templates and their block listings:
//   node build-sb3.cjs
// Output: templates/smart-ai-template.sb3, templates/life-ai-template.sb3, templates/blocks.json
'use strict';
const fs = require('node:fs');
const S = require('./tools/sb3lib.cjs');
const { V, L, whenFlag, whenKey, whenClicked, whenReceive, broadcast, broadcastWait, setVar, changeVar, addList, clearList, replaceItem,
  ifThen, ifElse, repeat, repeatUntil, wait, say, sayFor, show, hide, goFront, switchBackdrop, gotoXY,
  penClear, penDown, penUp, penColor, penSize, ask, call, define, item, len, answer, join, add, sub, mul, div, mod, round, eq, gt, lt, and, or, not } = S;
const note = (b, text) => Object.assign(b, { comment: text });
fs.mkdirSync('templates', { recursive: true });

/* ---------- shared screen pattern ---------- */
// Stage: 切換畫面 = 先廣播並等待「清除畫面」→ 換背景 → 設定畫面 → 廣播「進入畫面」
const stageSwitchScript = [
  note(whenReceive('切換畫面'), '畫面切換的唯一入口：任何角色要換頁，只要設定「下一畫面」再廣播「切換畫面」'),
  broadcastWait('清除畫面'),
  switchBackdrop(V('下一畫面')),
  setVar('畫面', V('下一畫面')),
  broadcast('進入畫面'),
];
const stageClearScript = [whenReceive('清除畫面'), note(penClear(), '清掉畫筆畫的圖表；資料清單不在這裡清')];
const goTo = screen => [setVar('下一畫面', screen), broadcast('切換畫面')];
// A button that only appears on one screen
function button(name, label, color, screen, x, y, onClick, extraScripts = []) {
  return {
    name, costumes: [[name, S.buttonSvg(label, color)]], x, y,
    scripts: [
      [whenReceive('清除畫面'), hide()],
      [whenReceive('進入畫面'), ifThen(eq(V('畫面'), screen), [gotoXY(x, y), show(), goFront()])],
      [whenClicked(), ...onClick],
      ...extraScripts,
    ],
  };
}

/* =========================================================
 * 智慧 AI 組（國中 AI 智慧生活組）標準範本
 * 0 = 空白；同一編號連續 5 次 → 預覽（可重新辨識）→ 移除（回到 0 穩定）才記錄
 * ========================================================= */
const smart = {
  variables: {
    畫面: '開始', 下一畫面: '開始', 目前標籤: 0, 候選編號: 0, 連續次數: 0, 狀態: '等待', 待存編號: 0, 空白次數: 0, 輪次: 1,
    需要次數: 5, 空白門檻: 3, 取樣間隔: 0.3, i: 1, 最大值: 1, 單位高度: 1, x座標: 0, 總筆數: 0, 最多編號: 0, 圖例: '',
  },
  lists: { 圖卡名稱: ['課本', '水杯', '手機'], 統計數量: [], 每輪數量: [], 紀錄編號: [], 紀錄輪次: [] },
  monitors: [{ name: '目前標籤', x: 5, y: 290 }, { name: '連續次數', x: 5, y: 317 }, { name: '狀態', x: 130, y: 317 }, { name: '輪次', x: 130, y: 290 }],
  stage: {
    costumes: [
      ['開始', S.backdropSvg('智慧 AI 組｜作品名稱', '開始畫面：說明情境、圖卡用法與操作步驟（請改成你們的題目）', '#855cd6',
        '<rect x="40" y="120" width="400" height="120" rx="12" fill="#fff" stroke="#d8d2e8"/><text x="60" y="155" font-size="15" fill="#333" font-family="Microsoft JhengHei, sans-serif">1. 把圖卡正面對準鏡頭</text><text x="60" y="185" font-size="15" fill="#333" font-family="Microsoft JhengHei, sans-serif">2. 結果出現後：有錯按「重新辨識」</text><text x="60" y="215" font-size="15" fill="#333" font-family="Microsoft JhengHei, sans-serif">3. 沒錯就移開圖卡，系統才記錄一筆</text>')],
      ['辨識', S.backdropSvg('辨識與審核', '模擬：按鍵 1–3 = 拿圖卡，0 = 移開（比賽改接 ML2Scratch）', '#855cd6',
        '<rect x="120" y="110" width="240" height="160" rx="10" fill="none" stroke="#855cd6" stroke-width="4" stroke-dasharray="10 8"/><text x="240" y="196" text-anchor="middle" font-size="16" fill="#855cd6" font-family="Microsoft JhengHei, sans-serif">圖卡放這裡</text>')],
      ['統計', S.backdropSvg('統計圖表', '左：長條圖（各類數量）　右：折線圖（各輪數量）', '#0fbd8c')],
      ['結語', S.backdropSvg('結語', '依實際紀錄產生摘要與建議', '#ff8c1a')],
    ],
    scripts: [
      [note(whenFlag(), '綠旗只做一件事：廣播重新開始'), broadcast('重新開始')],
      [whenReceive('重新開始'), call('初始化資料'), ...goTo('開始')],
      define('初始化資料', [
        setVar('目前標籤', 0), setVar('狀態', '等待'), setVar('輪次', 1),
        clearList('紀錄編號'), clearList('紀錄輪次'), clearList('統計數量'), clearList('每輪數量'),
        repeat(len('圖卡名稱'), [addList(0, '統計數量')]),
        addList(0, '每輪數量'),
      ]),
      stageSwitchScript,
      stageClearScript,
      [note(whenKey('0'), '【模擬】0 = 空白（移開圖卡）。接上 ML2Scratch 後刪除這四段按鍵程式'), setVar('目前標籤', 0)],
      [whenKey('1'), setVar('目前標籤', 1)],
      [whenKey('2'), setVar('目前標籤', 2)],
      [whenKey('3'), setVar('目前標籤', 3)],
    ],
  },
  sprites: [
    button('開始按鈕', '開始', '#855cd6', '開始', 0, -120, goTo('辨識')),
    {
      name: '辨識核心', costumes: [['AI', S.badgeSvg('AI 審核')]], x: 0, y: 140,
      scripts: [
        [whenReceive('清除畫面'), hide()],
        [note(whenReceive('進入畫面'), '只在辨識畫面跑主迴圈；離開畫面時迴圈自動結束'),
          ifThen(eq(V('畫面'), '辨識'), [
            gotoXY(-170, 135), show(),
            setVar('狀態', '等待'), setVar('候選編號', 0), setVar('連續次數', 0), setVar('待存編號', 0), setVar('空白次數', 0),
            repeatUntil(not(eq(V('畫面'), '辨識')), [call('讀取辨識標籤'), call('判斷審核'), call('更新提示'), wait(V('取樣間隔'))]),
          ])],
        Object.assign(define('讀取辨識標籤', []), { comment: '【比賽時改這裡】放入：設定 目前標籤 為 (label)（ML2Scratch）。若模型的空白類別不是 0，在這裡轉成 0。模擬時由舞台按鍵 0–3 設定。' }),
        Object.assign(define('判斷審核', [
          ifElse(eq(V('狀態'), '預覽'), [
            ifElse(eq(V('目前標籤'), 0), [
              changeVar('空白次數', 1),
              ifThen(not(lt(V('空白次數'), V('空白門檻'))), [call('記錄一筆')]),
            ], [setVar('空白次數', 0)]),
          ], [
            ifElse(eq(V('目前標籤'), 0), [
              setVar('連續次數', 0), setVar('候選編號', 0), setVar('狀態', '等待'),
            ], [
              ifElse(eq(V('目前標籤'), V('候選編號')), [changeVar('連續次數', 1)], [
                setVar('候選編號', V('目前標籤')), setVar('連續次數', 1), setVar('狀態', '辨識中'),
              ]),
              ifThen(not(lt(V('連續次數'), V('需要次數'))), [
                setVar('待存編號', V('候選編號')), setVar('狀態', '預覽'), setVar('空白次數', 0), broadcast('顯示預覽'),
              ]),
            ]),
          ]),
        ]), { comment: '學生 B 的核心：等待/辨識中 → 同一編號連續 5 次 → 預覽；預覽時回到 0 並穩定（空白門檻）才記錄' }),
        Object.assign(define('記錄一筆', [
          addList(V('待存編號'), '紀錄編號'),
          addList(V('輪次'), '紀錄輪次'),
          replaceItem(V('待存編號'), '統計數量', add(item(V('待存編號'), '統計數量'), 1)),
          replaceItem(V('輪次'), '每輪數量', add(item(V('輪次'), '每輪數量'), 1)),
          broadcast('已記錄'),
          setVar('狀態', '等待'), setVar('候選編號', 0), setVar('連續次數', 0), setVar('待存編號', 0),
        ]), { comment: '唯一寫入正式紀錄的地方' }),
        define('更新提示', [
          ifThen(eq(V('狀態'), '等待'), [say('請把圖卡放到鏡頭前')]),
          ifThen(eq(V('狀態'), '辨識中'), [say(join('辨識中：', item(V('候選編號'), '圖卡名稱'), ' ', V('連續次數'), '/', V('需要次數')))]),
          ifThen(eq(V('狀態'), '預覽'), [
            ifElse(and(not(eq(V('目前標籤'), 0)), not(eq(V('目前標籤'), V('待存編號')))),
              [say('換了另一張卡？請先移開圖卡')],
              [say(join('結果：', item(V('待存編號'), '圖卡名稱'), '。正確就移開圖卡；錯了按重新辨識'))]),
          ]),
        ]),
      ],
    },
    button('重新辨識', '重新辨識', '#ff6680', '__不自動顯示__', 150, -60, [
      setVar('待存編號', 0), setVar('候選編號', 0), setVar('連續次數', 0), setVar('空白次數', 0), setVar('狀態', '等待'), hide(),
    ], [
      [note(whenReceive('顯示預覽'), '只有在預覽時出現：這就是「錯了可以更正」的時機'), ifThen(eq(V('畫面'), '辨識'), [gotoXY(150, -60), show(), goFront()])],
      [whenReceive('已記錄'), hide()],
    ]),
    {
      name: '訊息', costumes: [['點', S.dotSvg()]], x: 0, y: -110,
      scripts: [
        [whenReceive('清除畫面'), hide()],
        [whenReceive('已記錄'), gotoXY(-40, -120), show(), sayFor(join('已記錄：', item(item(len('紀錄編號'), '紀錄編號'), '圖卡名稱')), 1.5), hide()],
      ],
    },
    button('下一輪', '下一輪', '#4c97ff', '辨識', -150, -140, [
      ifElse(eq(V('狀態'), '等待'), [changeVar('輪次', 1), addList(0, '每輪數量'), sayFor(join('第 ', V('輪次'), ' 輪開始'), 1)],
        [sayFor('請先完成目前這張圖卡', 1)]),
    ]),
    button('看統計', '看統計', '#0fbd8c', '辨識', 150, -140, [
      ifElse(eq(V('狀態'), '等待'), goTo('統計'), [sayFor('請先完成目前這張圖卡', 1)]),
    ]),
    {
      name: '圖表', costumes: [['畫筆', S.dotSvg()]], x: 0, y: 150,
      scripts: [
        [whenReceive('清除畫面'), hide()],
        [whenReceive('進入畫面'), ifThen(eq(V('畫面'), '統計'), [call('畫長條圖'), call('畫折線圖'), gotoXY(-200, 125), show(), say(V('圖例'))])],
        define('畫長條圖', [
          setVar('最大值', 1), setVar('i', 1),
          repeat(len('統計數量'), [ifThen(gt(item(V('i'), '統計數量'), V('最大值')), [setVar('最大值', item(V('i'), '統計數量'))]), changeVar('i', 1)]),
          setVar('單位高度', div(130, V('最大值'))),
          penSize(2), penColor('#333333'), gotoXY(-220, -60), penDown(), gotoXY(-20, -60), penUp(), gotoXY(-220, -60), penDown(), gotoXY(-220, 75), penUp(),
          penSize(22), penColor('#4c97ff'), setVar('i', 1), setVar('圖例', '長條'),
          repeat(len('統計數量'), [
            setVar('x座標', add(-220, mul(V('i'), div(200, add(len('統計數量'), 1))))),
            gotoXY(V('x座標'), -60), penDown(), gotoXY(V('x座標'), add(-60, mul(item(V('i'), '統計數量'), V('單位高度')))), penUp(),
            setVar('圖例', join(V('圖例'), join(' ', join(item(V('i'), '圖卡名稱'), item(V('i'), '統計數量'))))),
            changeVar('i', 1),
          ]),
        ], true),
        define('畫折線圖', [
          setVar('最大值', 1), setVar('i', 1),
          repeat(len('每輪數量'), [ifThen(gt(item(V('i'), '每輪數量'), V('最大值')), [setVar('最大值', item(V('i'), '每輪數量'))]), changeVar('i', 1)]),
          setVar('單位高度', div(130, V('最大值'))),
          penSize(2), penColor('#333333'), gotoXY(20, -60), penDown(), gotoXY(220, -60), penUp(), gotoXY(20, -60), penDown(), gotoXY(20, 75), penUp(),
          penSize(4), penColor('#ff8c1a'), setVar('i', 1), setVar('圖例', join(V('圖例'), '｜每輪')),
          repeat(len('每輪數量'), [
            gotoXY(add(20, mul(V('i'), div(200, add(len('每輪數量'), 1)))), add(-60, mul(item(V('i'), '每輪數量'), V('單位高度')))),
            penDown(),
            setVar('圖例', join(V('圖例'), join(' ', item(V('i'), '每輪數量')))),
            changeVar('i', 1),
          ]),
          penUp(), penSize(12), setVar('i', 1),
          repeat(len('每輪數量'), [
            gotoXY(add(20, mul(V('i'), div(200, add(len('每輪數量'), 1)))), add(-60, mul(item(V('i'), '每輪數量'), V('單位高度')))),
            penDown(), penUp(), changeVar('i', 1),
          ]),
        ], true),
      ],
    },
    button('繼續辨識', '繼續辨識', '#855cd6', '統計', -110, -150, goTo('辨識')),
    button('看結語', '看結語', '#ff8c1a', '統計', 110, -150, goTo('結語')),
    {
      name: '結語', costumes: [['點', S.dotSvg()]], x: -150, y: 60,
      scripts: [
        [whenReceive('清除畫面'), hide()],
        [whenReceive('進入畫面'), ifThen(eq(V('畫面'), '結語'), [gotoXY(-170, 40), show(), call('產生結語')])],
        Object.assign(define('產生結語', [
          setVar('總筆數', len('紀錄編號')), setVar('最多編號', 1), setVar('i', 1),
          repeat(len('統計數量'), [ifThen(gt(item(V('i'), '統計數量'), item(V('最多編號'), '統計數量')), [setVar('最多編號', V('i'))]), changeVar('i', 1)]),
          ifElse(eq(V('總筆數'), 0),
            [say('這次還沒有任何紀錄，按重新開始再試一次。')],
            [say(join('本次共記錄 ', V('總筆數'), ' 筆，最多的是 ', item(V('最多編號'), '圖卡名稱'), '（', item(V('最多編號'), '統計數量'), ' 筆）。建議：（依題目寫出行動建議）'))]),
        ]), { comment: '結語要依「實際紀錄」產生，不要寫死文字' }),
      ],
    },
    button('重新開始', '重新開始', '#ff8c1a', '結語', 0, -140, [broadcast('重新開始')]),
  ],
};

/* =========================================================
 * 生活 AI 組（國中生活 AI 互動組）標準範本
 * 開始 → 輸入（左右按鈕／方向鍵／鍵盤打字）→ 檢查 → 處理 → 結果 → 結語
 * ========================================================= */
const life = {
  variables: { 畫面: '開始', 下一畫面: '開始', 名稱: '', 人數: 1, 人數上限: 20, 選項序號: 1, 錯誤訊息: '', 小計: 0, 總計: 0, 結果: '', i: 1 },
  lists: { 選項: ['一般', '學生', '長者'], 單價: [100, 80, 50], 紀錄名稱: [], 紀錄選項: [], 紀錄人數: [], 紀錄金額: [] },
  monitors: [],
  stage: {
    costumes: [
      ['開始', S.backdropSvg('生活 AI 組｜作品名稱', '開始畫面：說明情境、使用者與操作方式（請改成你們的題目）', '#4c97ff')],
      ['輸入', S.backdropSvg('輸入資料', '◀ ▶ 或方向鍵調整　｜　按鈕可用鍵盤打字輸入', '#4c97ff',
        '<rect x="30" y="110" width="420" height="150" rx="12" fill="#fff" stroke="#cfd9e8"/>')],
      ['結果', S.backdropSvg('處理結果', '顯示結果與原因（為什麼是這個結果）', '#0fbd8c')],
      ['結語', S.backdropSvg('結語', '依所有紀錄做摘要與建議', '#ff8c1a')],
    ],
    scripts: [
      [whenFlag(), broadcast('重新開始')],
      [whenReceive('重新開始'), call('初始化資料'), ...goTo('開始')],
      define('初始化資料', [
        call('清空輸入'), setVar('總計', 0),
        clearList('紀錄名稱'), clearList('紀錄選項'), clearList('紀錄人數'), clearList('紀錄金額'),
      ]),
      define('清空輸入', [setVar('名稱', ''), setVar('人數', 1), setVar('選項序號', 1), setVar('錯誤訊息', '')]),
      [whenReceive('再輸入一筆'), call('清空輸入'), ...goTo('輸入')],
      stageSwitchScript,
      stageClearScript,
      // 資料處理集中在舞台：介面只負責「廣播」，這裡負責「改資料」
      [note(whenReceive('人數減一'), '介面（按鈕、方向鍵、AI 手勢）都只廣播；資料只在這裡改'), ifThen(gt(V('人數'), 0), [changeVar('人數', -1)]), setVar('錯誤訊息', ''), broadcast('更新面板')],
      [whenReceive('人數加一'), ifThen(lt(V('人數'), V('人數上限')), [changeVar('人數', 1)]), setVar('錯誤訊息', ''), broadcast('更新面板')],
      [whenReceive('選項上一個'), changeVar('選項序號', -1), ifThen(lt(V('選項序號'), 1), [setVar('選項序號', len('選項'))]), broadcast('更新面板')],
      [whenReceive('選項下一個'), changeVar('選項序號', 1), ifThen(gt(V('選項序號'), len('選項')), [setVar('選項序號', 1)]), broadcast('更新面板')],
      [note(whenKey('left arrow'), '方向鍵＝另一種輸入方式。AI 手勢（Handpose2Scratch 等）也照這樣只廣播同一個訊息'), ifThen(eq(V('畫面'), '輸入'), [broadcast('人數減一')])],
      [whenKey('right arrow'), ifThen(eq(V('畫面'), '輸入'), [broadcast('人數加一')])],
      [whenKey('up arrow'), ifThen(eq(V('畫面'), '輸入'), [broadcast('選項上一個')])],
      [whenKey('down arrow'), ifThen(eq(V('畫面'), '輸入'), [broadcast('選項下一個')])],
      [whenReceive('送出資料'), call('檢查輸入'),
        ifElse(eq(V('錯誤訊息'), ''), [call('計算結果'), ...goTo('結果')], [broadcast('更新面板')])],
      Object.assign(define('檢查輸入', [
        setVar('錯誤訊息', ''),
        ifThen(eq(V('名稱'), ''), [setVar('錯誤訊息', '請先輸入名稱')]),
        ifThen(lt(V('人數'), 1), [setVar('錯誤訊息', '人數至少 1 人')]),
        ifThen(gt(V('人數'), V('人數上限')), [setVar('錯誤訊息', join('人數不能超過 ', V('人數上限')))]),
      ]), { comment: '檢查順序：空白 → 範圍 → 題目限制。錯誤訊息空白才算通過' }),
      Object.assign(define('計算結果', [
        setVar('小計', mul(V('人數'), item(V('選項序號'), '單價'))),
        ifElse(gt(V('人數'), 9),
          [setVar('小計', round(mul(V('小計'), 0.9))), setVar('結果', join(V('名稱'), '：', item(V('選項序號'), '選項'), ' ', V('人數'), ' 人，滿 10 人打 9 折，共 ', V('小計'), ' 元'))],
          [setVar('結果', join(V('名稱'), '：', item(V('選項序號'), '選項'), ' ', V('人數'), ' 人 × ', item(V('選項序號'), '單價'), ' 元 = ', V('小計'), ' 元'))]),
        changeVar('總計', V('小計')),
        addList(V('名稱'), '紀錄名稱'), addList(item(V('選項序號'), '選項'), '紀錄選項'), addList(V('人數'), '紀錄人數'), addList(V('小計'), '紀錄金額'),
      ]), { comment: '【比賽時改這裡】換成題目的規則。結果文字要寫出「原因」' }),
    ],
  },
  sprites: [
    button('開始按鈕', '開始', '#4c97ff', '開始', 0, -120, goTo('輸入')),
    {
      name: '資訊面板', costumes: [['點', S.dotSvg()]], x: -210, y: 10,
      scripts: [
        [whenReceive('清除畫面'), hide()],
        [whenReceive('進入畫面'), ifThen(not(eq(V('畫面'), '開始')), [gotoXY(-210, 10), show()]), broadcast('更新面板')],
        [whenReceive('更新面板'),
          ifThen(eq(V('畫面'), '輸入'), [say(join('名稱：', V('名稱'), '　票種：', item(V('選項序號'), '選項'), '　人數：', V('人數'), '　', V('錯誤訊息')))]),
          ifThen(eq(V('畫面'), '結果'), [say(V('結果'))]),
          ifThen(eq(V('畫面'), '結語'), [say(join('今天共處理 ', len('紀錄名稱'), ' 筆，總金額 ', V('總計'), ' 元。建議：（依題目寫出提醒或建議）'))]),
        ],
      ],
    },
    button('人數減', '◀ 人數', '#4c97ff', '輸入', -150, -40, [broadcast('人數減一')]),
    button('人數加', '人數 ▶', '#4c97ff', '輸入', 150, -40, [broadcast('人數加一')]),
    button('選項上', '◀ 票種', '#855cd6', '輸入', -150, -95, [broadcast('選項上一個')]),
    button('選項下', '票種 ▶', '#855cd6', '輸入', 150, -95, [broadcast('選項下一個')]),
    button('打字名稱', '打字：名稱', '#ffab19', '輸入', 0, -40, [
      ask('請輸入名稱'), setVar('名稱', answer()), setVar('錯誤訊息', ''), broadcast('更新面板'),
    ]),
    button('打字人數', '打字：人數', '#ffab19', '輸入', 0, -95, [
      ask(join('請輸入人數（1~', V('人數上限'), '）')),
      ifElse(and(eq(answer(), round(answer())), and(gt(answer(), 0), not(gt(answer(), V('人數上限'))))),
        [setVar('人數', answer()), setVar('錯誤訊息', '')],
        [setVar('錯誤訊息', '人數格式不對，請輸入整數')]),
      broadcast('更新面板'),
    ]),
    button('送出', '送出', '#0fbd8c', '輸入', 0, -150, [broadcast('送出資料')]),
    button('再輸入一筆', '再輸入一筆', '#4c97ff', '結果', -110, -140, [broadcast('再輸入一筆')]),
    button('看結語', '看結語', '#ff8c1a', '結果', 110, -140, goTo('結語')),
    button('重新開始', '重新開始', '#ff8c1a', '結語', 0, -140, [broadcast('重新開始')]),
  ],
};

const out = {};
for (const [key, spec, file] of [['smart', smart, 'templates/smart-ai-template.sb3'], ['life', life, 'templates/life-ai-template.sb3']]) {
  const { project, sbText } = S.writeSb3(file, spec);
  out[key] = { sprites: sbText, variables: Object.keys(spec.variables), lists: Object.keys(spec.lists), broadcasts: Object.values(project.targets[0].broadcasts) };
  fs.writeFileSync('/tmp/' + file.split('/').pop().replace('.sb3', '.project.json'), JSON.stringify(project, null, 1));
  const count = project.targets.reduce((a, t) => a + Object.keys(t.blocks).length, 0);
  console.log(`${file}: ${project.targets.length - 1} sprites, ${count} blocks`);
}
fs.writeFileSync('templates/blocks.json', JSON.stringify(out, null, 1));
