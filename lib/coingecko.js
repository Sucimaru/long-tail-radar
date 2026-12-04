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

import baseline from "./coins-baseline.json";

const baselineSet = new Set(baseline.ids || []);

// New listings feed: recently added coins plus what is trending right now.
// /coins/list/new returns the latest ~200 recently added coins (newest first),
// but it needs a higher CoinGecko plan than the Analyst hackathon key, so it
// 401s for us. Fallback: diff the full /coins/list against the baseline of
// coin ids committed 4 Dec 2026 (lib/coins-baseline.json) — anything not in
// the baseline was listed after that date. /search/trending returns the top 7
// trending coins. Results are cached 10 minutes and capped so the UI stays
// small. A failed source is recorded, never fatal: the other list still renders.
export async function getNewListings() {
  const cached = getCached("listings", 600 * 1000);
  if (cached) return cached;

  let fresh = [];
  let freshSource = "none";
  let trending = [];
  const errors = {};

  try {
    const list = await cg("/coins/list/new");
    fresh = (Array.isArray(list) ? list : []).slice(0, 20).map((c) => ({
      id: c.id,
      symbol: (c.symbol || "").toUpperCase(),
      name: c.name,
    }));
    freshSource = "list-new";
  } catch (e) {
    errors.listNew = e.message || String(e);
    try {
      const all = await cg("/coins/list");
      fresh = (Array.isArray(all) ? all : [])
        .filter((c) => c.id && !baselineSet.has(c.id))
        .slice(0, 20)
        .map((c) => ({
          id: c.id,
          symbol: (c.symbol || "").toUpperCase(),
          name: c.name,
        }));
      freshSource = "list-diff";
    } catch (e2) {
      errors.list = e2.message || String(e2);
    }
  }
  await sleep(1100);
  try {
    const tr = await cg("/search/trending");
    trending = (tr.coins || []).slice(0, 7).map((w) => {
      const it = w.item || {};
      return {
        id: it.id,
        symbol: (it.symbol || "").toUpperCase(),
        name: it.name,
        image: it.thumb || it.large || null,
        marketCapRank: it.market_cap_rank ?? null,
        score: typeof it.score === "number" ? it.score : null,
      };
    });
  } catch (e) {
    errors.trending = e.message || String(e);
  }

  const data = { fetchedAt: new Date().toISOString(), fresh, freshSource, trending, errors };
  setCached("listings", data);
  return data;
}

// Tokenized stocks and RWA watch: top coins of the CoinGecko categories
// "tokenized-stock" and "real-world-assets-rwa", via /coins/markets with a
// category filter. One call per category, run sequentially with a gap.
// Results are cached 10 minutes. A failed source is recorded, never fatal:
// the other list still renders.
export async function getTokenizedWatch() {
  const cached = getCached("tokenized", 600 * 1000);
  if (cached) return cached;

  const errors = {};
  const shape = (c) => ({
    id: c.id,
    symbol: (c.symbol || "").toUpperCase(),
    name: c.name,
    image: c.image,
    price: c.current_price,
    marketCap: c.market_cap,
    rank: c.market_cap_rank,
    volume24h: c.total_volume,
    change24h: c.price_change_percentage_24h,
  });
  const sumMcap = (rows) => rows.reduce((a, c) => a + (c.marketCap || 0), 0);

  async function fetchCategory(category) {
    const rows = await cg(
      "/coins/markets?vs_currency=usd&category=" +
        category +
        "&order=market_cap_desc&per_page=25&page=1&sparkline=false&price_change_percentage=24h"
    );
    return (Array.isArray(rows) ? rows : []).map(shape);
  }

  let stocks = [];
  let rwa = [];
  try {
    stocks = await fetchCategory("tokenized-stock");
  } catch (e) {
    errors.stocks = e.message || String(e);
  }
  await sleep(1100);
  try {
    rwa = await fetchCategory("real-world-assets-rwa");
  } catch (e) {
    errors.rwa = e.message || String(e);
  }

  const data = {
    fetchedAt: new Date().toISOString(),
    stocks,
    rwa,
    stocksTotalMcap: sumMcap(stocks),
    rwaTotalMcap: sumMcap(rwa),
    errors,
  };
  setCached("tokenized", data);
  return data;
}

// Deep dive per token: /coins/{id} (market data, description, links) plus
// /coins/{id}/market_chart 30 days daily (price + volume series, downsampled
// to at most 60 points). Cached 10 minutes per id. The id is validated to a
// safe slug so it can never escape into another path. A failed chart is
// recorded, never fatal: the detail still renders without the chart.
export async function getTokenDetail(id) {
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(id || "")) {
    const err = new Error("Invalid token id");
    err.code = 400;
    throw err;
  }
  const key = "detail:" + id;
  const cached = getCached(key, 600 * 1000);
  if (cached) return cached;

  const errors = {};
  const detail = await cg(
    "/coins/" + id + "?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false"
  );
  const md = detail.market_data || {};
  const rawDesc = (detail.description && detail.description.en) || "";
  const description = rawDesc
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 900);

  let chart = [];
  try {
    const mc = await cg("/coins/" + id + "/market_chart?vs_currency=usd&days=30&interval=daily");
    const prices = Array.isArray(mc.prices) ? mc.prices : [];
    const vols = Array.isArray(mc.total_volumes) ? mc.total_volumes : [];
    const step = Math.max(1, Math.floor(prices.length / 60));
    for (let i = 0; i < prices.length; i += step) {
      chart.push({ t: prices[i][0], price: prices[i][1], volume: vols[i] ? vols[i][1] : null });
    }
    if (prices.length > 0) {
      const last = prices.length - 1;
      const lp = chart[chart.length - 1];
      if (!lp || lp.t !== prices[last][0]) {
        chart.push({ t: prices[last][0], price: prices[last][1], volume: vols[last] ? vols[last][1] : null });
      }
    }
  } catch (e) {
    errors.chart = e.message || String(e);
  }

  const data = {
    fetchedAt: new Date().toISOString(),
    id: detail.id,
    symbol: (detail.symbol || "").toUpperCase(),
    name: detail.name,
    image: (detail.image && detail.image.large) || (detail.image && detail.image.small) || null,
    price: md.current_price ? md.current_price.usd : null,
    marketCap: md.market_cap ? md.market_cap.usd : null,
    rank: detail.market_cap_rank ?? null,
    volume24h: md.total_volume ? md.total_volume.usd : null,
    change24h: md.price_change_percentage_24h ?? null,
    change7d: md.price_change_percentage_7d ?? null,
    change30d: md.price_change_percentage_30d ?? null,
    ath: md.ath ? md.ath.usd : null,
    athChange: md.ath_change_percentage ? md.ath_change_percentage.usd : null,
    atl: md.atl ? md.atl.usd : null,
    description,
    homepage: (detail.links && detail.links.homepage && detail.links.homepage[0]) || null,
    chart,
    errors,
  };
  setCached(key, data);
  return data;
}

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
