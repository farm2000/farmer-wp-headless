export interface WpPost {
  id: number;
  slug: string;
  titleHtml: string;
  excerptHtml: string;
  contentHtml: string;
  date: string;
  authorName: string;
  categories: string[];
  featuredImageUrl: string | null;
  featuredImageAlt: string;
}

export interface PostsResult {
  posts: WpPost[];
  source: 'wordpress' | 'demo';
  apiUrl: string | null;
  note: string;
}

interface RawWpPost {
  id: number;
  slug: string;
  date: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  _embedded?: {
    author?: Array<{ name?: string }>;
    'wp:featuredmedia'?: Array<{ source_url?: string; alt_text?: string }>;
    'wp:term'?: Array<Array<{ name?: string; taxonomy?: string }>>;
  };
}

const DEMO_POSTS: WpPost[] = [
  {
    id: 1,
    slug: 'hello-headless-wordpress',
    titleHtml: '歡迎來到 farmer-wp-headless',
    excerptHtml:
      '<p>這是前端內建的示範文章。設定好 <code>frontend/.env</code> 並啟動 WordPress 後，這裡就會自動顯示你真正的文章。</p>',
    contentHtml: `
      <p>你目前看到的是<strong>示範資料（Demo Fallback）</strong>，代表 Astro 前端已經順利啟動，只是尚未連上 WordPress REST API。</p>
      <h2>接上真實 WordPress 只要 3 步</h2>
      <ol>
        <li>在專案根目錄執行 <code>docker compose up -d</code>（或使用 LocalWP 啟動站台）。</li>
        <li>進 WordPress 後台 → 設定 → 固定網址，改成「<strong>文章名稱</strong>」。</li>
        <li>把 <code>frontend/.env.example</code> 複製成 <code>frontend/.env</code>，填入你的 <code>WP_API_URL</code> 後重啟 <code>npm run dev</code>。</li>
      </ol>
    `,
    date: '2026-12-28T00:00:00',
    authorName: 'Demo Author',
    categories: ['入門教學'],
    featuredImageUrl: null,
    featuredImageAlt: '',
  },
  {
    id: 2,
    slug: 'why-embed-matters',
    titleHtml: '為什麼呼叫 WP REST API 一定要加 ?_embed？',
    excerptHtml:
      '<p>不加 <code>?_embed</code> 時，WordPress 只會給你圖片與作者的數字 ID；加上去就能一次拉回完整資料。</p>',
    contentHtml: `
      <p>WordPress 內建的 <code>/wp-json/wp/v2/posts</code> 端點預設回傳很精簡的關聯欄位，例如 <code>author: 1</code>、<code>featured_media: 12</code>。</p>
      <p>只要在查詢字串加上 <code>?_embed</code>，WordPress 就會把作者名稱、精選圖片網址（<code>source_url</code>）與分類名稱一併包進 <code>_embedded</code> 物件裡，減少前端發送額外請求的次數。</p>
      <p>你可以直接打開 <code>frontend/src/lib/wp.ts</code> 看看實際的解析寫法。</p>
    `,
    date: '2026-12-27T12:00:00',
    authorName: 'Demo Author',
    categories: ['API 筆記'],
    featuredImageUrl: null,
    featuredImageAlt: '',
  },
  {
    id: 3,
    slug: 'git-sync-workflow',
    titleHtml: '雲端與 Windows Antigravity 的同步原則',
    excerptHtml:
      '<p>Repo 只放程式碼與設定範例（<code>docker-compose.yml</code>、<code>frontend/</code>），不要把資料庫或上傳圖片推上 GitHub。</p>',
    contentHtml: `
      <p>為了讓你的 repo 保持輕量又安全，<code>.gitignore</code> 已經幫你排除了 <code>node_modules/</code>、<code>.env</code>、建置輸出、資料庫檔案與 <code>wp-content/uploads/</code>。</p>
      <p>之後在雲端與 Windows 本機之間切換開發時，只要遵守「<strong>開工先 <code>git pull</code>，收工記得 <code>git push</code></strong>」就能順暢同步。</p>
    `,
    date: '2026-12-26T09:00:00',
    authorName: 'Demo Author',
    categories: ['工作流'],
    featuredImageUrl: null,
    featuredImageAlt: '',
  },
];

function normalizeApiUrl(raw?: string): string | null {
  const value = raw?.trim();
  if (!value) return null;
  return value.replace(/\/+$/, '');
}

function mapRawPost(raw: RawWpPost): WpPost {
  const authorName = raw._embedded?.author?.[0]?.name || '未知作者';
  const media = raw._embedded?.['wp:featuredmedia']?.[0];
  const categoryTerms = raw._embedded?.['wp:term']?.flat() ?? [];
  const categories = categoryTerms
    .filter((t) => t.taxonomy === 'category' && Boolean(t.name))
    .map((t) => t.name as string);

  return {
    id: raw.id,
    slug: raw.slug,
    titleHtml: raw.title?.rendered || '(未命名文章)',
    excerptHtml: raw.excerpt?.rendered || '',
    contentHtml: raw.content?.rendered || '',
    date: raw.date,
    authorName,
    categories,
    featuredImageUrl: media?.source_url || null,
    featuredImageAlt: media?.alt_text || '',
  };
}

export async function fetchPosts(): Promise<PostsResult> {
  const apiUrl = normalizeApiUrl(
    import.meta.env.WP_API_URL ?? process.env.WP_API_URL
  );

  if (!apiUrl) {
    return {
      posts: DEMO_POSTS,
      source: 'demo',
      apiUrl: null,
      note: '尚未設定 WP_API_URL，目前顯示示範資料。請複製 frontend/.env.example 為 frontend/.env 以連接你的 WordPress。',
    };
  }

  const endpoint = `${apiUrl}/posts?_embed&per_page=20`;

  try {
    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as RawWpPost[];
    if (!Array.isArray(data)) {
      throw new Error('回傳格式不是文章陣列');
    }

    return {
      posts: data.map(mapRawPost),
      source: 'wordpress',
      apiUrl: endpoint,
      note: `已連線至 WordPress REST API（共 ${data.length} 篇文章）。`,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : '連線失敗';
    return {
      posts: DEMO_POSTS,
      source: 'demo',
      apiUrl: endpoint,
      note: `無法連線至 ${endpoint}（${reason}），已暫時退回示範資料。`,
    };
  }
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}
