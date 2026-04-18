# Google Sheets 記帳工具

這是一個純前端的記帳工具，使用 HTML、CSS、JavaScript 建立，資料直接讀寫你的 Google 試算表。你只需要補上 Google OAuth Client ID 與試算表資訊，就能登入自己的 Google 帳號、每日記帳、查看每月收支與支出分類分析。

## 檔案放置位置

- `index.html`: 主頁面，直接在瀏覽器中載入整個介面。
- `styles/main.css`: 全域樣式、表單、報表、表格與回應式版型。
- `scripts/config.js`: 放置你要自行填入的 Google OAuth Client ID、Spreadsheet ID 或 Spreadsheet URL。
- `scripts/auth.js`: Google Identity Services 授權流程。
- `scripts/sheets.js`: Google Sheets API 讀寫封裝。
- `scripts/fields.js`: 解析「欄位表」工作表的選項資料。
- `scripts/transactions.js`: 記帳驗證、timestamp ID 與資料標準化。
- `scripts/reports.js`: 月報與分類分析運算。
- `scripts/ui.js`: 畫面渲染與圖表更新。
- `scripts/app.js`: 主流程控制與事件綁定。

## Google Cloud 設定

1. 到 Google Cloud Console 建立專案。
2. 啟用 Google Sheets API。
3. 建立 OAuth 2.0 Client ID，類型選 Web application。
4. 在 Authorized JavaScript origins 加入你要開啟此頁面的來源，例如：
   - `http://127.0.0.1:5500`
   - `http://localhost:5500`
5. 將你的 Google OAuth Client ID 填入 `scripts/config.js`。

## 試算表設定

你的 Google 試算表需要有兩個工作表：

- `記帳紀錄`
- `欄位表`

### 記帳紀錄格式

請維持以下欄位順序：

| ID | Date | Type | Category | Amount | Description | Payment |
| --- | --- | --- | --- | --- | --- | --- |

### 欄位表格式

請維持以下欄位順序：

| Type | Category | Payment |
| --- | --- | --- |

備註：

- Type 在前端固定限制為「收入」與「支出」。
- Category 與 Payment 會從 `欄位表` 讀取並灌入表單。
- `記帳紀錄` 新增資料時，ID 會自動用 timestamp 建立。

## 設定變數

請編輯 `scripts/config.js`：

```js
export const APP_CONFIG = {
  googleClientId: "PASTE_YOUR_GOOGLE_OAUTH_CLIENT_ID_HERE",
  spreadsheetId: "PASTE_YOUR_GOOGLE_SPREADSHEET_ID_HERE",
  spreadsheetUrl: "",
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  sheetNames: {
    transactions: "記帳紀錄",
    fields: "欄位表",
  },
  maxRecentTransactions: 12,
};
```

你可以二擇一填寫：

- `spreadsheetId`
- `spreadsheetUrl`

如果你只填試算表完整網址，程式會自動解析 Spreadsheet ID。

## 啟動方式

這是靜態網站，請使用本機靜態伺服器開啟，不要直接雙擊檔案。

如果你有 VS Code Live Server，可以直接用它開啟專案根目錄。

也可以用任何本機靜態伺服器，只要網址有加進 Google OAuth 的 Authorized JavaScript origins 即可。

## 功能內容

- Google OAuth 登入
- 讀取欄位表選項
- 新增記帳資料到 Google 試算表
- 顯示近期記帳紀錄
- 顯示每月收入／支出表
- 顯示指定月份的支出分類分析圖表

## 注意事項

- 這個版本是單一使用者、純前端方案。
- 不包含編輯既有資料與刪除資料。
- 如果畫面顯示 403，通常代表你的 Google 帳號沒有該試算表權限。
- 如果畫面顯示 404，通常代表 Spreadsheet ID 或工作表名稱錯誤。