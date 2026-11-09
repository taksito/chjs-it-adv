# 學生程式學習紀錄：第一版架構

本機第一版已完成介面與服務程式；Drive資料夾與Google Sheets已建立。Apps Script尚未部署，OpenID尚未以真實帳號驗證。GitHub遠端同步狀態另見專案首頁。

## 分工

|部分|用途|保存內容|
|---|---|---|
|GitHub|教材、題庫索引、系統程式版本|題目與圖片、教學分類、介面、Apps Script及測試|
|新北OpenID|確認登入帳號及學校歸屬|系統不接觸學生密碼；資料庫僅存識別碼雜湊|
|Google Drive|教師管理的檔案空間|每次繳交的程式檔、備份與教師匯出|
|Google Sheets|小型資料庫|題庫、學生、繳交、批改、備份索引|
|Apps Script Web App|登入、上傳、查詢與權限判斷|以教師權限存檔，依應用程式身分限制資料存取|

```mermaid
flowchart LR
  U[學生／教師] --> A[Apps Script學習紀錄頁]
  A --> O[新北OpenID登入]
  O --> V[伺服器驗證登入簽章]
  V --> S[學生身分與個人紀錄]
  A --> D[(Google Sheets)]
  A --> F[Google Drive程式檔]
  D --> B[備份快照與檔案副本]
  F --> B
  G[GitHub題庫與教材] --> A
```

## 學生使用流程

1. 從課程網頁進入學習紀錄頁，點新北OpenID登入。
2. 由新北登入頁驗證帳密；系統驗證回應後建立穩定student_id。
3. 首次填寫學年度、班級與座號。有已驗證學校資料時，同一學校同年度班級座號不可綁定兩個帳號；缺少學校資料時不以相同班級座號拒絕其他學校的使用者。手填資料不是官方學籍驗證，老師需檢查名冊。已綁定資料由老師更正，升級換班時沿用student_id。
4. 選題上傳原始程式檔及解題說明；每次新增版本，不覆蓋舊版。
5. 查看自己的歷次檔案、老師回饋與最新完成狀態。

## 教師使用流程

完成登入後，由伺服器端教師識別碼白名單決定權限。新北回傳「教師」身分也不會自動取得本課程管理權。教師可看全班各生通過的題目、待批改及待修正題次，下載程式並新增批改紀錄。

完成定義是「該題最新繳交版本經教師標記passed」。單純上傳記為submitted；需修正記為needs_revision。重交後新版本回到submitted，舊版批改留存。未來可另加「曾經通過」指標，目前不混用兩種定義。

## Drive目錄

```text
chjs-it-adv｜學生程式學習紀錄/     教師管理，不整包分享給學生
  學習紀錄資料庫                 Google Sheets
  01_學生繳交/
    學年度/班級/student_id/question_id/
      submission_id_v1_原始檔名
      submission_id_v2_原始檔名
  02_備份快照/
    時間_backup_id/
      snapshot.json              資料表及原檔／備份檔對照
      學習紀錄資料庫快照         原生試算表副本
      每個程式檔的副本
  03_題庫與教材/                  已建立，供未來匯出教材
  04_教師匯出/                    已建立，供未來匯出報表
```

繳交檔以應用程式提供下載；不因上傳而把整個Drive或同班他人的程式公開。學年度與班級資料夾是便於管理的收件位置，紀錄關聯始終以穩定ID為準。

## 資料表

實際欄位唯一來源為 `apps-script/Core.gs` 的 `DB_SCHEMA`，Apps Script會檢查標題列，避免欄位漂移造成寫錯欄。

|資料表|一列代表什麼|關鍵關聯|
|---|---|---|
|Questions|一筆目前開放題目|question_id、question_version、bdesigner_id|
|Students|一個已驗證帳號在本系統的身分|student_id、subject_hash、school_id|
|Submissions|一次完整繳交|submission_id、student_id、question_id、version、parent_submission_id|
|Reviews|一次對特定版本的批改|review_id、submission_id、reviewer_id|
|Backups|一次備份作業|backup_id、狀態、快照與資料夾位置|

Submissions保存Drive檔案ID、位元組數、SHA-256、原檔名與繳交時間。資料不依檔名或座號猜測歸屬。時間欄位存ISO 8601 UTC字串，畫面顯示台北時間；Apps Script與試算表時區皆設Asia/Taipei。

## 登入介接與目前限制

新北官方頁列出OpenID的sreg資料規格：timezone包含單位代碼與身分資訊，language代表年班座號。這和一般OAuth/OIDC的client_id流程不同。第一版以OpenID 2.0、SREG 1.1與伺服器check_authentication設計，實際協定版本、端點、識別網址及簽署欄位仍需用官方範例和實帳回應核對。

程式採固定提供者端點、回呼網址與簽署欄位驗證、限時nonce防重播、一次性登入狀態及瀏覽器verifier配對。開放所有已驗證的新北OpenID帳號，不限制學校或回傳的身分別；有簽署的學校資料只作紀錄歸屬，缺少時仍可登入。登入失敗時不降級為只填班級座號。教師管理權限仍以老師指定的識別雜湊白名單決定。學生紀錄以登入識別碼雜湊連結，不儲存身分證字號、生日、帳號密碼或整包登入回應。

目前官方站首頁及Provider直接存取回傳錯誤頁，尚無法從可取得的官方範例完成實際登入往返驗證，因此OPENID_ENABLED預設未設定／關閉。若正式回應不是目前嚴格接受的陣列或簽章格式，應依官方實例修改轉接器並補測試，不可放寬來源或略過簽章檢查。

## 備份與復原

老師手動啟動，或安裝Apps Script觸發器後每日台北時間凌晨2點所在時段啟動。建立時凍結當時的資料表與檔案清單，再每批最多15檔複製；每5分鐘觸發器接續處理。原始程式檔及副本均比對SHA-256，所有檔案完成才標記completed；失敗會保留可查的failed紀錄。未安裝觸發器時，不應宣稱已啟用自動備份。

重試中斷時可能留下重複副本，正式索引以snapshot.json的copies對照為準。第一版不自動刪除歷史備份。這是同一Drive帳號內的快照，另存到其他帳號或離線媒體的異地備份可在下一階段加入。

復原時應先建立新的私人測試資料庫，把snapshot.tables重建為相同資料表，將Submissions.file_id依copies的source_file_id／backup_file_id對照改成備份檔ID，驗證筆數與SHA-256後再切換DATABASE_ID。不要直接覆寫運作中的資料庫。第一版提供快照與映射，尚無一鍵復原介面。

## 網頁整合

GitHub Pages可放公開教材與入口，學生紀錄頁由Apps Script提供。部署完成後，只需在 `site-config.js` 填入正式Web App網址，首頁和題目總表會出現「學習紀錄／繳交」入口。第一版採開新頁登入，以免Google與OpenID登入受到iframe限制；不把學生資料寫到公開HTML或JSON。

`apps-script/Index.html` 直接以靜態檔開啟時，只顯示清楚標註的虛構範例；透過Apps Script服務時才使用google.script.run載入真實資料。靜態預覽的所有寫入功能均關閉。

## 分階段擴充bDesigner

1. 現階段：原檔繳交、教師人工批改、保留版本與修正說明。
2. 自製題目：建立QuestionVersions，保存題幹、範例、技巧與題目版本，增加教師編題介面。
3. 編輯器整合：以官方可用的bDesigner來源及授權確認匯入／匯出格式，讓編輯器直接載入題目及保存積木版本。
4. 評測：分離公開範例、隱藏測資及Evaluation紀錄。JavaScript、Python等學生程式須在隔離的評測服務執行，保留時間、記憶體及輸入輸出限制；不在有Drive教師權限的Apps Script內eval學生程式。
5. 修正循環：測試結果、教師回饋、前後版本與學生修改說明關聯，再做概念掌握統計。

本版尚未包含自製題目編輯器、bDesigner內嵌作答、程式自動執行或自動評測。Google Sheets適合先讓少量班級試用，資料量增加後可依這些穩定ID遷移到正式資料庫。

## 技術來源

- [新北身分識別服務與sreg資料規格](https://openid.ntpc.edu.tw/)
- [新北教育局認證服務入口](https://mis.ntpc.edu.tw/p/412-1001-337.php)
- [Apps Script Web Apps](https://developers.google.com/apps-script/guides/web)
- [HTML Service與google.script.run](https://developers.google.com/apps-script/guides/html/communication)
- [Apps Script服務配額](https://developers.google.com/apps-script/guides/services/quotas)
