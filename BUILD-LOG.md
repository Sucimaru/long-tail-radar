# Build log: Long Tail Radar

Hackathon: Long Tail (CoinGecko API x Superteam), track Analytics, Data and Media.
Deadline submit: 15 Des 2026 23:59 UTC (16 Des 07:59 WITA).
Konsep: ~/workspace/tools/superteam-earn/LONG-TAIL-ANALYTICS-CONCEPT-2026-12-02.md

## Fase 1 (2 Des 2026)

- Scaffold Next.js 15 (App Router, plain JS) di ~/workspace/tools/superteam-earn/long-tail-radar/.
  npm install jalan normal kali ini (23 package, 54 detik), tidak perlu scaffold manual.
- Layer data CoinGecko di lib/coingecko.js: public API tanpa key, cache server
  side (markets 3 menit, spikes 10 menit), jeda antar call 1,1-1,2 detik.
- API route /api/momentum: scan rank 251-1000 (page 2-4, 250 per page),
  filter market cap di bawah 50 juta dolar. Verifikasi live: 750 coin di-scan,
  606 masuk long tail.
- API route /api/spikes: volume 24 jam vs rata-rata volume harian 30 hari,
  8 kandidat teratas berdasarkan volume/market cap. Verifikasi live: MEME
  26,4x volume rata-rata, VANA 9,0x.
- Halaman utama app/page.js: momentum board (2 tab: top movers 24h, top
  volume/market cap) dan volume spike detector dengan badge spike.
- `npm run build` sukses. Tes server lokal: /api/momentum 200, /api/spikes 200,
  halaman utama 200 dengan title Long Tail Radar.
- Repo GitHub publik: https://github.com/Sucimaru/long-tail-radar
- Deploy Vercel: https://long-tail-radar-sucimaru.vercel.app (production, READY,
  halaman 200, /api/momentum live: 750 coin di-scan, 606 long tail, 50 movers).
  Vercel Authentication (ssoProtection) awalnya aktif secara default dan
  memblokir akses publik (302); dimatikan lewat PATCH /v9/projects, lalu
  deploy bisa dibuka publik tanpa login.
- Spike detector: terverifikasi jalan LOKAL (MEME 26,4x, VANA 9,0x), tapi dari
  IP egress Vercel yang dipakai bersama, semua call /coins/{id}/market_chart
  kena HTTP 429 CoinGecko (terbukti dari field errors di response live: 6/6
  coin 429). Mitigasi yang sudah diterapkan: retry 1x per coin, kandidat 6,
  jeda 2 detik, cache spike 30 menit, UI menampilkan jumlah skipped dengan
  jujur. Perbaikan permanen: API key CoinGecko Analyst gratis lewat form
  hackathon, harus diisi Suci sebelum 12 Des (bukan bagian fase 1 ini).

## Fase 2, potongan 1: New listings feed (4 Des 2026, dikerjakan pelan-pelan)

- API route baru /api/listings + fungsi getNewListings() di lib/coingecko.js,
  mengikuti pola fase 1 (cache server side 10 menit, jeda antar call 1,1 detik,
  satu sumber gagal tidak mematikan yang lain).
- Sumber: /coins/list/new (coba dulu) + /search/trending (7 coin teratas).
  Temuan jujur saat tes lokal 4 Des: /coins/list/new adalah endpoint khusus
  PRO dan 401 dengan key Analyst hackathon (public API mengonfirmasi
  error 10005 "limited to PRO API subscribers"). Jadi fallback yang dipakai:
  diff /coins/list lengkap (21.083 coin) terhadap baseline id yang di-commit
  4 Des di lib/coins-baseline.json (373 KB) — coin yang tidak ada di baseline
  berarti terdaftar setelah 4 Des. Baseline akan menua dengan benar: daftar
  fresh terisi sendiri seiring coin baru masuk dalam beberapa hari ke depan.
- Section "New Listings" di halaman utama: tabel coin baru + tabel trending
  (rank market cap, trend score), lengkap dengan loading/error state.
- Verifikasi lokal 4 Des: npm run build sukses; homepage 200 dan ada teks
  "New listings"; /api/listings 200, trending 7 coin (ZEC, ALGO, BTC, STRK,
  EVAA, QRL, ETH), fresh 0 (benar: baseline baru dibuat menit sebelumnya),
  freshSource list-diff, errors.listNew tercatat.
- Push ke main (auto-deploy Vercel aktif); verifikasi live menyusul di bawah.

## Verifikasi ulang listings 4 Des ~08:52 WITA (sebelum potongan 2)
- /api/listings live dicek ulang: 200, fresh 20 coin, freshSource list-new,
  trending 7 coin, errors kosong (fetchedAt 2026-12-04T00:45:59Z, data cache
  dari verifikasi 08:45). Potongan listings dinyatakan selesai, lanjut ke
  tokenized stocks dan RWA watch.

## Fase 2, potongan 2: Tokenized stocks dan RWA watch (4 Des 2026)
- API route baru /api/tokenized + fungsi getTokenizedWatch() di
  lib/coingecko.js, mengikuti pola fase 1 dan listings (cache server side
  10 menit, jeda antar call 1,1 detik, satu sumber gagal tidak mematikan
  yang lain).
- Sumber: /coins/markets dengan category=tokenized-stock dan
  category=real-world-assets-rwa (id kategori diverifikasi dulu lewat
  /coins/categories/list di public API). Masing-masing top 25 by market cap,
  plus total market cap gabungan per kategori.
- Section "Tokenized stocks & RWA watch" di halaman utama: 2 tab (Tokenized
  stocks / Real world assets), tabel harga, market cap, volume 24h, 24h.
- Verifikasi lokal 4 Des: npm run build sukses; /api/tokenized 200, stocks
  25, rwa 25, errors kosong; stocks total mcap $1,63B (top NVIDIA bStocks,
  NVIDIA xStock, Circle bStocks), rwa total mcap $61,8B (top Figure Heloc,
  Chainlink, Stellar); homepage 200 dan ada teks "Tokenized stocks".
- Commit 3dbc278, push ke main (auto-deploy Vercel aktif); verifikasi live
  menyusul di bawah.

## Verifikasi live potongan 2, 4 Des ~08:55 WITA (commit 3dbc278)
- Homepage https://long-tail-radar-sucimaru.vercel.app 200 dan ada teks
  "Tokenized stocks".
- /api/tokenized 200: stocks 25, rwa 25, errors kosong,
  fetchedAt 2026-12-04T00:53:07Z. Top stocks NVDAB, NVDAX, CRCLB;
  top RWA FIGR_HELOC, LINK, XLM.

## Fase 2, potongan 3: Deep dive per token (4 Des 2026)
- API route baru /api/token/[id] + fungsi getTokenDetail() di
  lib/coingecko.js, mengikuti pola sebelumnya (cache server side 10 menit
  per id, chart gagal tidak mematikan detail). Sumber: /coins/{id} (market
  data, deskripsi, links) + /coins/{id}/market_chart 30 hari daily
  (downsample maks 60 titik). Validasi id slug ketat, id tidak valid
  dijawab HTTP 400.
- Halaman /token/[id]: header token + grid statistik (market cap, volume
  24h, 7d, 30d, ATH dan jarak dari ATH, ATL), grafik harga SVG 30 hari
  (tanpa dependensi), deskripsi, links (website resmi + halaman CoinGecko).
- Nama coin di semua tabel homepage (momentum, spike, listings, tokenized)
  sekarang link ke halaman deep dive-nya. CSS baru: grid .stats + link
  nama coin.
- Verifikasi lokal 4 Des: npm run build sukses; /api/token/bitcoin 200
  (Bitcoin, rank 1, chart 31 titik, deskripsi 900 karakter, errors kosong),
  /api/token/chainlink 200 (chart 31 titik), id tidak valid HTTP 400,
  /token/bitcoin 200, link /token/ ada di bundle homepage.
- Commit 94c1ba9, push ke main (auto-deploy Vercel aktif); verifikasi live
  menyusul di bawah.

## Fase 2, potongan 4: Poles UI (4 Des 2026)
- Nav section di header (Momentum, New listings, Tokenized & RWA, Spikes)
  dengan anchor ke id tiap card; tombol "Refresh data" yang memuat ulang
  keempat endpoint tanpa reload halaman (useEffect bergantung pada
  refreshKey); card "How it works" yang menjelaskan metodologi radar dan
  kejujuran soal rate limit; tabel bisa di-scroll horizontal di layar
  kecil (lebar di bawah 640px); footer sekarang link ke repo GitHub.
- Verifikasi lokal 4 Des: npm run build sukses; homepage 200 dan ada teks
  "How it works", "Refresh data", anchor #momentum, id tokenized, link
  repo; /api/momentum tetap jalan (scanned 750, long tail 613).
- Commit b41b70c, push ke main (auto-deploy Vercel aktif); verifikasi live
  menyusul di bawah.

## Fase 2, potongan 6: Naskah demo video + draf X (4 Des 2026)
- DEMO-VIDEO-SCRIPT.md: storyboard 6 scene, 60-90 detik, narasi lengkap,
  plus checklist rekaman untuk Suci (rekam layar sendiri, pakai situs live,
  tutup tab/notifikasi lain, landscape bila dari HP, 1080p, di bawah
  2 menit). Video generation tidak tersedia, jadi rekaman manual oleh Suci.
- X-POST-DRAFT.md: 2 draf postingan, keduanya di bawah 280 karakter
  (draf 1: 264 karakter, draf 2: 258 karakter; hitungan mentah, X sendiri
  menghitung link sebagai 23 karakter jadi masih ada ruang). Draf 1 versi
  pertama 307 karakter, diperpendek dan dihitung ulang sebelum commit.
  Tidak ada em dash di kedua file. Posting dari akun X Suci sendiri, dan
  URL postingan nanti dibutuhkan untuk submit Superteam Earn.
- Commit e413c27, push ke main.

## Regresi live akhir 4 Des ~09:10 WITA (commit e413c27)
- Homepage 200, /api/momentum 200 (scanned 750, long tail 613),
  /api/spikes 200, /api/listings 200, /api/tokenized 200,
  /api/token/bitcoin 200, /token/bitcoin 200. Semua endpoint dan halaman
  live jalan.

## Status akhir bagian VM, 4 Des ~09:10 WITA
- Semua bagian yang bisa dikerjakan dari VM SELESAI: fase 1, listings,
  tokenized stocks dan RWA watch, deep dive per token, poles UI, pitch
  deck (md + pdf), naskah demo video, draf X.
- TIDAK disubmit ke Superteam Earn. Masih butuh Suci: (1) alamat wallet
  Solana untuk hadiah, (2) rekam demo video dari layar mengikuti
  DEMO-VIDEO-SCRIPT.md, (3) posting draf X dari akunnya dan salin URL
  postingan untuk submit. Deadline submit 16 Des 2026 07:59 WITA.

## Fase 2, potongan 5: Pitch deck (4 Des 2026)
- PITCH-DECK.md (8 slide) + PITCH-DECK.pdf di repo. Isi: masalah, solusi
  (4 section + deep dive), cara kerja dan metodologi, angka live yang
  sudah terverifikasi (750 scan, 606-613 long tail, 5 spike dari 6, MEME
  27.9x, listings 20 fresh, tokenized $1.63B, RWA $61.8B), alasan pakai
  CoinGecko API, rencana lanjut, tim dan link.
- PDF dibuat dengan generator Python murni (tanpa dependensi), 8 halaman
  A4, satu slide per halaman. Percobaan pertama lewat LibreOffice hanya
  menghasilkan 3 halaman (page-break CSS diabaikan), jadi diganti dengan
  generator ini; teks PDF diverifikasi lewat pdftotext (halaman 1 dan 4
  benar). Tidak ada em dash di markdown maupun PDF.
- Commit f6f20a9, push ke main. Verifikasi: file ada di repo dan di GitHub
  (PITCH-DECK.pdf 9.294 byte, 8 halaman).

## Verifikasi live potongan 4, 4 Des ~09:07 WITA (commit b41b70c)
- Homepage live 200 dan ada teks "How it works", "Refresh data",
  anchor #tokenized.
- /api/momentum live tetap jalan: scanned 750, long tail 613.

## Verifikasi live potongan 3, 4 Des ~09:02 WITA (commit 94c1ba9)
- /api/token/bitcoin live 200: Bitcoin, price 52959, rank 1, chart 31
  titik, errors kosong.
- Halaman /token/bitcoin live 200. Id tidak valid live HTTP 400
  "Invalid token id".

## Verifikasi live 4 Des 08:45 WITA (commit c38ceff)
- Homepage https://long-tail-radar-sucimaru.vercel.app 200 dan ada teks "New listings".
- /api/listings 200: fresh 20 coin, freshSource list-new, trending 7 coin,
  errors kosong. Contoh fresh: VerityAI, OSHI, xmas inu, Lendr, WEIRDCORE,
  Jellykit, LiquidManzana, ARMY, Z.AI (bStocks Tokenized Stock).
- Catatan jujur: live /coins/list/new ternyata JALAN, padahal tes lokal
  401. Kemungkinan penyebab: key di env Vercel (dipasang Suci 2 Des) berbeda
  dari .env.local di VM, atau gating CoinGecko tidak konsisten. Fallback
  list-diff tetap dipertahankan sebagai pengaman.

## Belum (sisa fase)

- New listings feed (endpoint /coins/list dan /search/trending).
- Tokenized stocks dan RWA watch (endpoint /coins/markets dengan category).
- Halaman deep dive per token (endpoint /coins/{id} dan /coins/{id}/market_chart).
- Poles UI.
- Demo video, pitch deck, draf postingan X (butuh Suci).
- Form Analyst gratis CoinGecko sebelum 12 Des (butuh Suci).
- Submit ke Superteam Earn sebelum 16 Des 07:59 WITA (butuh Suci).

## 22:27 - Key Analyst dipasang di kode, env var Vercel butuh Suci
- Email key sampai 22:13 WITA (Brian from Coingecko, "Your Coingecko API key for the Long Tail hackathon"). Babu baca emailnya, key TIDAK ditulis di mana pun kecuali env var Vercel.
- Kode diupdate (commit 8c48e0f, sudah push ke main): lib/coingecko.js sekarang pakai Pro API https://pro-api.coingecko.com/api/v3 + header x-cg-pro-api-key kalau COINGECKO_API_KEY ter-set, fallback ke public API kalau tidak ada. Vercel auto-deploy dari push sudah jalan.
- BLOKIR: set env var via konektor Vercel gagal 2x, 403 forbidden scope tim "sucimaru" (team_uUzoFiDBIefZJprVN2ifTAmV). Tool authorize_team_access yang disarankan tidak ada di server MCP ini. Retry dengan teamId eksplisit tetap 403. Jadi env var harus diisi Suci sendiri dari dashboard Vercel, lalu redeploy, lalu Babu verifikasi spike detector live.
- Cron cek key besok 08:00 DIHAPUS karena tugasnya sudah dikerjakan langsung malam ini; sisanya tinggal langkah Suci di dashboard.

## 2 Dec 22:52 WITA, deploy via CLI, key VERIFIED working
- Root cause found: the repo was never git-connected to Vercel, so pushes never triggered deploys. Live site was still the 22:06 phase 1 code (no Pro API support). The Vercel MCP connector is fully blocked for team sucimaru (403 on env read/write, list deployments, create deployment); authorize_team_access does not exist in that MCP server.
- Fix: Vercel CLI 68.2.0 via npx, device-flow login by Suci (logged in as sucimaru), `vercel link --project long-tail-radar --scope sucimaru --yes`, then `vercel deploy --prod --yes`. Ready in 38s, production https://long-tail-radar.vercel.app (deployment long-tail-radar-fvoaa619l-sucimaru.vercel.app).
- Verification live 22:52: /api/spikes fresh, 5 spikes from 6 checked, ZERO 429 errors. Top: MEME 27.9x, ANIME 8.2x, FIGHT 7.7x, USDCV 1.4x, ANTB 1.0x. Only skip: super-inu, too few volume points. /api/momentum fresh: 750 scanned, 606 long tail, 50+50 rows.
- Note: CLI suggests `vercel git connect` for auto-deploy on push. Not run yet; every future deploy currently needs a manual `vercel deploy --prod` from this VM.

## 2 Dec 23:04 WITA, auto-deploy CONFIRMED working
- `vercel git connect` run 22:54 (CLI said Connected). Test: footer changed to mention Analyst hackathon access, pushed 22:59:53 (65d23d6). Live homepage now shows the new footer, verified 23:04. Pushes to main now auto-deploy. (Note: the first poll looked like a failure only because the page subtitle still contains the old phrase "free public CoinGecko API"; the footer itself had already updated.)
