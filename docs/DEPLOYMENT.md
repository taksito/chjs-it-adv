# 部署與驗收

目前可先檢視靜態介面與已建立的Drive／Sheets。正式登入與繳交需要以下部署，不能直接把靜態預覽當作已上線系統。

## 1. 建立Apps Script專案

在教師Google帳號的 [Apps Script](https://script.google.com/) 建立專案，把 `apps-script/` 內的 `.gs` 檔及 `Index.html` 加入，開啟「顯示appsscript.json資訊清單檔案」，套用提供的資訊清單。也可以使用clasp同步；實際`.clasp.json`與登入憑證不要提交到GitHub。

目前Google Drive連接器可建立資料夾及資料庫，沒有建立與部署Apps Script專案的功能，因此尚未替此專案產生部署網址。

## 2. 設定Script Properties

在專案設定中填入下列屬性。本機 `deployment.local.json` 已記錄本次建立的資源ID，該檔被gitignore排除。

|屬性|內容|
|---|---|
|DATABASE_ID|已建立的學習紀錄Google Sheets ID|
|SUBMISSIONS_FOLDER_ID|01_學生繳交的Drive資料夾ID|
|BACKUPS_FOLDER_ID|02_備份快照的Drive資料夾ID|
|SCHOOL_YEAR|例如115；這是收件學年度，與題庫來源114年不同|
|TEACHER_SUBJECT_HASHES|教師claimed_id的SHA-256白名單，多人用逗號分隔|
|OPENID_ENABLED|完成受控驗證時才設true，未完成前關閉|

在編輯器執行 `setup_`，檢查資料表與資料夾並由教師授權Drive、Sheets、外部請求及觸發器管理。授權憑證只留在Google，不放到網頁或儲存庫。

## 3. 受控驗證新北OpenID

部署Web App，執行身分選「我（教師）」，存取設定必須允許新北OpenID使用者打開應用程式，而不能只限同一Google Workspace。實際可選項目受學校管理政策影響；若無法使用所需設定，先請管理者確認，或改用支援新北OpenID的獨立後端。

使用 `/exec` 正式網址，先以教師本人進行受控測試。系統開放所有已驗證的新北OpenID帳號，不設學校或身分別白名單；學校屬性可缺省，不影響建立紀錄。`OPENID_ENABLED=true`只在這個受控測試階段設定。確認是否支援目前使用的OpenID2、SREG1.1、claimed_id及簽署命名空間；若回應格式不同則依新北官方範例修正轉接器，不可跳過驗證。登入頁面應由新北提供，本專案不代收校務密碼。

先以老師登入，從私人Students工作表找到該次建立紀錄的subject_hash，核對是教師本人後加入TEACHER_SUBJECT_HASHES，再重新登入。不得因回傳教師身分就授權任意教師管理此課程。

完成後，依序測試：

- 新北本人登入、取消登入、過期及重放回應。
- 不同學校及缺少學校屬性的有效新北帳號均可登入，未經驗證者不能建立或存取紀錄；班級座號不能代替登入。
- 學生第一次綁定、同座號衝突與停用帳號。
- 上傳 `.m3`／`.m5`／`.sb3` 或文字程式並下載核對雜湊。
- 重新上傳建立v2，v1仍可下載。
- 教師批改，學生只能看自己的回饋；另一學生下載及批改請求被拒絕。
- 零分不會變成空值；留言以等號開頭不會變成試算表公式。
- 人工執行一次備份，等到completed，再比對實際副本與資料映射。

尚未完成以上實帳驗收前，不將連結發給學生使用。

## 4. 安裝備份觸發器

編輯器執行 `installBackupTriggers_`。會管理本專案的兩個備份觸發器：台北時間凌晨2點所在時段每日起始，以及每5分鐘接續複製。Apps Script時間觸發器不是精確到分鐘的排程。讀取Backups確認完成，不以只產生資料夾當作成功。

資料庫、每次程式原檔及快照均在教師的Drive內。第一版尚未建立異地備份或一鍵復原；復原方式見ARCHITECTURE.md。

## 5. 接上課程網頁

把正式 `/exec` 網址填入 `site-config.js` 的learningPortalUrl，首頁及題目總表會顯示入口。若要使用GitHub Pages，在儲存庫設定選擇main分支根目錄；此步尚未啟用。學生登入與繳交由Apps Script頁面提供，GitHub Pages只提供公開教材與入口。

## 6. 本機驗證

在儲存庫執行 `node --test tests/*.test.cjs`。測試涵蓋資料隔離、角色撤銷、版本、重複繳交、欄位驗證、OpenID回應形狀與登入狀態兌換。這些使用模擬Google服務，不能代替真實Google與新北登入端到端測試。
