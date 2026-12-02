// CoinGecko data layer. Public API by default; when COINGECKO_API_KEY is set
// (Analyst plan, hackathon access), calls go to the Pro API with the key header.
// All calls go through this module so rate limits and caching stay in one place.
// Free tier is roughly 10-30 calls per minute, so every response is cached
// server side and the UI refreshes on a slow timer, never per render.

const API_KEY = process.env.COINGECKO_API_KEY || "";
const BASE = API_KEY
  ? "https://pro-api.coingecko.com/api/v3"
  : "https://api.coingecko.com/api/v3";
const UA = "LongTailRadar/0.1 (+https://github.com/Sucimaru/long-tail-radar)";

const cache = new Map();

function getCached(key, ttlMs) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data;
  return null;
}

function setCached(key, data) {
  cache.set(key, { at: Date.now(), data });
}

async function cg(path) {
  const headers = { Accept: "application/json", "User-Agent": UA };
  if (API_KEY) headers["x-cg-pro-api-key"] = API_KEY;
  const res = await fetch(BASE + path, {
    headers,
    next: { revalidate: 0 },
  });
  if (res.status === 429) {
    const err = new Error("CoinGecko rate limit (429)");
    err.code = 429;
    throw err;
  }
  if (!res.ok) {
    const err = new Error("CoinGecko HTTP " + res.status + " on " + path);
    err.code = res.status;
    throw err;
  }
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Markets, rank 251-1000 (pages 2-4 of 250). The long tail lives here:
// page 1 is the top 250, far above our 50M market cap ceiling.
export async function getLongTailMarkets() {
  const cached = getCached("markets", 180 * 1000);
  if (cached) return cached;

  const pages = [2, 3, 4];
  let all = [];
  for (const p of pages) {
    const rows = await cg(
      "/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=" +
        p +
        "&sparkline=false&price_change_percentage=24h"
    );
    all = all.concat(rows);
    await sleep(1100);
  }

  const filtered = all
    .filter((c) => c.market_cap && c.market_cap > 0 && c.market_cap < 50_000_000)
    .map((c) => ({
      id: c.id,
      symbol: (c.symbol || "").toUpperCase(),
      name: c.name,
      image: c.image,
      price: c.current_price,
      marketCap: c.market_cap,
      rank: c.market_cap_rank,
      volume24h: c.total_volume,
      volMcap: c.market_cap ? c.total_volume / c.market_cap : 0,
      change24h: c.price_change_percentage_24h,
      ath: c.ath,
      athChange: c.ath_change_percentage,
    }));

  const byChange = [...filtered].sort((a, b) => (b.change24h || 0) - (a.change24h || 0));
  const byVolMcap = [...filtered].sort((a, b) => b.volMcap - a.volMcap);

  const data = {
    fetchedAt: new Date().toISOString(),
    scanned: all.length,
    longTailCount: filtered.length,
    topMovers: byChange.slice(0, 50),
    topVolume: byVolMcap.slice(0, 50),
  };
  setCached("markets", data);
  return data;
}

// Volume spike: 24h volume vs the 30 day average daily volume, from
// /coins/{id}/market_chart?days=30&interval=daily. One call per coin, run
// sequentially with a gap, only for the top few by volume/market-cap ratio.
export async function getVolumeSpikes() {
  const cached = getCached("spikes", 1800 * 1000);
  if (cached) return cached;

  const markets = await getLongTailMarkets();
  const candidates = markets.topVolume.slice(0, 6);
  const out = [];
  let skipped = 0;
  const errors = {};

  for (const c of candidates) {
    let chart = null;
    let lastErr = "";
    // One retry: Vercel egress IPs are shared, CoinGecko 429s a cold start
    // more often than a local run. A failed coin is skipped, never fatal.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        chart = await cg("/coins/" + c.id + "/market_chart?vs_currency=usd&days=30&interval=daily");
        break;
      } catch (e) {
        lastErr = e.message || String(e);
        if (attempt === 2) chart = null;
        else await sleep(3000);
      }
    }
    if (chart) {
      const vols = (chart.total_volumes || []).map((v) => v[1]).filter((v) => v > 0);
      if (vols.length >= 7) {
        const recent = vols.slice(0, -1);
        const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const spike = avg > 0 ? c.volume24h / avg : 0;
        out.push({ ...c, avgVolume30d: avg, spike });
      } else {
        skipped++;
        errors[c.id] = "too few volume points";
      }
    } else {
      skipped++;
      errors[c.id] = lastErr;
    }
    await sleep(2000);
  }

  out.sort((a, b) => b.spike - a.spike);
  const data = { fetchedAt: new Date().toISOString(), spikes: out, checked: candidates.length, skipped, errors };
  setCached("spikes", data);
  return data;
}
