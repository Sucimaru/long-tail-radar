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
