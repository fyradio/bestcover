# 唱片牆・歌曲圖片搜尋

輸入歌名或歌手，搜尋專輯封面、舞台照、歌手照片（MV 劇照需開全網搜尋），點開看原圖，並一鍵裁成：

- IG 正方形 1:1（1080×1080）
- IG 直式 4:5（1080×1350）
- 手機直式 9:16（1080×1920）

網址：https://fyradio.github.io/bestcover/

## 圖片來源（免費）
iTunes、Deezer（專輯封面、歌手照片）、維基共享資源、Openverse（創用 CC 舞台照）。圖片轉存經過 wsrv.nl。

## 全網圖片（選配）
1. 到 https://brave.com/search/api/ 申請 API key（每月有免費額度）。
2. 依 `cloudflare/worker.js` 檔案開頭的步驟部署 Cloudflare Worker，金鑰放在 secret `BRAVE_KEY`。
3. 在網頁按「⚙ 全網圖片設定」貼上 Worker 網址。

圖片版權屬於原作者與原網站，本頁只顯示搜尋結果並連回出處。
