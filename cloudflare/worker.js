// 唱片牆 Cloudflare Worker：幫網頁保管 Brave API 金鑰、轉接圖片（讓裁切輸出可以存檔）
// 部署步驟：
// 1. https://dash.cloudflare.com → Workers & Pages → Create → Hello World → 名稱 song-pics → Deploy
// 2. Edit code → 把這整個檔案貼上 → Deploy
// 3. Settings → Variables and Secrets → Add → Type 選 Secret，名稱 BRAVE_KEY，值貼上 Brave 的 API key → Deploy
// 4. 把 https://song-pics.你的帳號.workers.dev 貼到網頁的「⚙ 全網圖片設定」

const ALLOWED = ['https://fyradio.github.io', 'null']; // null = 直接在電腦上打開 html 檔

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOWED.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : ALLOWED[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    const url = new URL(req.url);

    // 圖片轉接：/img?u=圖片網址
    if (url.pathname === '/img') {
      const u = url.searchParams.get('u') || '';
      if (!/^https?:\/\//.test(u)) return new Response('bad url', { status: 400, headers: cors });
      const cache = caches.default;
      const key = new Request('https://cache.song-pics/img?u=' + encodeURIComponent(u));
      let res = await cache.match(key);
      if (!res) {
        const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 song-pics' }, cf: { cacheTtl: 86400 } });
        const type = r.headers.get('Content-Type') || '';
        if (!r.ok || !type.startsWith('image/')) return new Response('not image', { status: 502, headers: cors });
        res = new Response(r.body, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' } });
        ctx.waitUntil(cache.put(key, res.clone()));
      }
      const out = new Response(res.body, res);
      for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
      out.headers.set('Access-Control-Allow-Origin', '*'); // 圖片給 canvas 用，全部開放
      return out;
    }

    // 圖片搜尋：/?q=關鍵字&count=100
    if (!ok) return json({ error: 'origin not allowed: ' + origin }, 403, cors);
    if (!env.BRAVE_KEY) return json({ error: '還沒設定 BRAVE_KEY' }, 500, cors);
    const q = (url.searchParams.get('q') || '').trim().slice(0, 200);
    if (!q) return json({ error: 'missing q' }, 400, cors);
    const count = Math.min(200, Math.max(1, parseInt(url.searchParams.get('count') || '100', 10) || 100));

    const cache = caches.default;
    const key = new Request(`https://cache.song-pics/search?q=${encodeURIComponent(q)}&count=${count}`);
    let res = await cache.match(key);
    if (!res) {
      const api = `https://api.search.brave.com/res/v1/images/search?q=${encodeURIComponent(q)}&count=${count}&safesearch=strict`;
      const r = await fetch(api, { headers: { 'Accept': 'application/json', 'X-Subscription-Token': env.BRAVE_KEY } });
      const body = await r.text();
      res = new Response(body, { status: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
      if (r.ok) ctx.waitUntil(cache.put(key, res.clone())); // 同一個關鍵字一天內只算一次額度
    }
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    return out;
  }
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
}
