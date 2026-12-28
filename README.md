# farmer-wp-headless

Headless WordPress 練習專案骨架：**WordPress（後台 CMS） + 內建 REST API（`?_embed`） + Astro（解耦前端）**。

> 此專案內建**示範資料退回機制（Demo Fallback）**：就算你還沒啟動 WordPress，直接跑 `npm run dev` 或 `npm run build` 也能立刻看到完整畫面；等你連上真實 WordPress 後，就會自動切換成你的文章。

---

## 目錄結構

```text
farmer-wp-headless/
├── docker-compose.yml   # 一鍵啟動本地 WordPress + MariaDB（選擇性）
├── .gitignore           # 排除 node_modules、.env、DB 與 uploads
├── README.md
└── frontend/            # Astro 前端專案
    ├── .env.example     # WP_API_URL 設定範例
    └── src/
        ├── layouts/Layout.astro
        ├── lib/wp.ts    # WP REST API 串接與型別定義
        ├── pages/
        │   ├── index.astro
        │   └── posts/[slug].astro
        └── styles/global.css
```

---

## Windows 本機同步與啟動步驟

### 1. Clone 這個 Repo

在 Windows 終端機（PowerShell）執行：

```powershell
git clone https://github.com/farm2000/farmer-wp-headless.git
cd farmer-wp-headless
```

接著在 **Antigravity Windows 桌面版** 開啟 `farmer-wp-headless` 資料夾即可接續開發。

### 2. 先把前端跑起來（免 WordPress 也能看）

需要安裝 Node.js 20+（建議 LTS）：

```powershell
cd frontend
npm install
npm run dev
```

打開終端機顯示的網址（通常是 `http://localhost:4321`），你會看到示範文章畫面，代表前端已經正常運作。

### 3. 啟動 WordPress 後台（兩種方式擇一）

#### 方式 A：Docker Desktop（推薦，搭配本 repo）

在專案根目錄（有 `docker-compose.yml` 的那層）執行：

```powershell
docker compose up -d
```

瀏覽器打開 `http://localhost:8080` 完成 WordPress 初始化。

#### 方式 B：Local（LocalWP）

不用跑 Docker，直接用 Local 建立新站台，記下你的站台網址（例如 `http://my-wp.local`）。

### 4. 設定固定網址（非常重要！）

進 WordPress 後台：

1. 到 **設定 → 固定網址（Permalinks）**
2. 改成 **「文章名稱（Post name）」** 並儲存
3. 在瀏覽器打開以下網址確認能看到 JSON：
   - Docker：`http://localhost:8080/wp-json/wp/v2/posts?_embed`
   - LocalWP：`http://my-wp.local/wp-json/wp/v2/posts?_embed`

### 5. 連接前端與 WordPress

把 `frontend/.env.example` 複製成 `frontend/.env`：

```powershell
cd frontend
Copy-Item .env.example .env
```

編輯 `frontend/.env`：

```env
WP_API_URL=http://localhost:8080/wp-json/wp/v2
```

（如果用 LocalWP，就改成 `http://你的站名.local/wp-json/wp/v2`）

重新啟動 `npm run dev`，頁面頂端提示就會從「示範資料」變成「已連線至 WordPress REST API」，你在後台發佈的文章就會直接出現在前台！

---

## Git 同步小提醒

- **要 push 的**：前端程式碼、`docker-compose.yml`、`.env.example`、`README.md`
- **不要 push 的**：`.env`、資料庫檔案、`wp-content/uploads/`、`node_modules/`（已在 `.gitignore` 排除）
- 在雲端與 Windows 本機之間切換時，先 `git pull` 再開始改，改完記得 `git commit` + `git push`。

---

## 下一步可以玩什麼？

- 安裝 **WPGraphQL** 外掛，把 `src/lib/wp.ts` 改寫成 GraphQL 查詢
- 安裝 **ACF（Advanced Custom Fields）**，練習讀取自訂欄位
- 加上 WordPress **Application Password**，練習草稿預覽（Preview Mode）
- 把 `frontend/` 部署到 **Vercel / Netlify / Cloudflare Pages**
