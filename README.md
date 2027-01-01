# 公司記帳簿（雲端同步版）

香港有限公司日常記帳 APP：記收入、支出、資金往來，拍單據、上傳公司文件，匯出 Excel 和全套 ZIP 交給會計師。
不用登入 Claude；資料存在你自己的 Supabase 雲端資料庫，手機和電腦同步，用你自己的電郵和密碼登入（每部裝置一次）。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | APP 本身 |
| `config.js` | 填上 Supabase 網址和 key |
| `supabase/schema.sql` | 建立資料表、私人檔案空間和權限規則 |
| `manifest.webmanifest`、`icon*` | 加到手機主畫面時用的名稱和圖示 |

## 設定步驟（約 20 至 30 分鐘）

### 一、Supabase（存放帳目和單據）

1. 到 <https://supabase.com> 註冊（可以直接用 GitHub 帳戶登入）。
2. 按 **New project**：名稱例如 `lucky-shine-books`，設定一個資料庫密碼（自己保存好），Region 揀 **Singapore**（最接近香港）。等一兩分鐘建立完成。
3. 左邊選單 **SQL Editor** → **New query**，把 `supabase/schema.sql` 全部內容貼上，按 **Run**。看到 Success 即可。
4. 左邊 **Authentication** → **Users** → **Add user** → **Create new user**：填你的電郵和登入密碼，剔選 **Auto Confirm User**，按建立。這就是你登入 APP 的帳戶。
5. **Authentication** → **Sign In / Providers**（或 Settings）：關閉 **Allow new users to sign up**，這樣其他人不能自行註冊。
6. **Project Settings** → **API Keys**（或 Data API）：複製 **Project URL** 和 **anon / publishable key**。這兩個值本身是公開的，可以直接傳給 Claude，由 Claude 填入 `config.js`。⚠️ 不要複製或傳送 **service_role / secret key**。

### 二、GitHub Pages（放 APP 網頁）

1. 打開這個儲存庫 → **Settings** → **General** → 最底 **Danger Zone** → **Change visibility** → **Public**。
   公開的只是程式碼，帳目和單據都在 Supabase，受密碼和權限規則保護。
2. **Settings** → **Pages** → Source 揀 **Deploy from a branch**，Branch 揀 `main`、資料夾 `/ (root)`，按 **Save**。
3. 一兩分鐘後，APP 網址會是 `https://<你的 GitHub 用戶名>.github.io/<儲存庫名稱>/`。

### 三、手機

用 Safari（iPhone）或 Chrome（Android）打開 APP 網址，登入一次，再按「分享 → 加入主畫面」，以後就像普通 APP 一樣使用。

## 注意事項

- **免費 Supabase 專案如果一週內使用量太低會被暫停**。`.github/workflows/keep-database-awake.yml` 會每 6 小時自動查詢資料庫幾次，減低被暫停的機會（在 GitHub 的 **Actions** 頁可查看結果）。萬一仍被暫停，資料不會刪除，到 Supabase 網站按 Resume project 就可以恢復。詳情：<https://supabase.com/docs/guides/platform/free-project-pausing>
- 免費額度：資料庫 500 MB、檔案 1 GB。單據相片會自動壓縮，一般可存數千張。
- 建議每季在「報表」下載一次全套 ZIP 作備份。香港公司的帳目和單據一般需要保存 7 年。
- 雲端版沒有「AI 讀取單據」功能（那需要 Claude 帳戶），其他功能和 Claude 版本相同。
