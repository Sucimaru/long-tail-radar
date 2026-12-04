# Long Tail Radar

Live radar for Solana's long tail. CoinGecko API x Superteam, Analytics track.
Live: https://long-tail-radar-sucimaru.vercel.app
Repo: https://github.com/Sucimaru/long-tail-radar
Built by Sucimaru. December 2026.

---

## 1. The problem

The long tail is where the action is, and where the noise is. Thousands of
small-cap tokens move every day, but most dashboards only show the top 100.
A trader or researcher has no fast way to answer one simple question: which
small tokens have real momentum right now, and which are just noise?

---

## 2. The solution

Long Tail Radar ranks the long tail by real momentum, not hype. One live
dashboard, four sections:

- Momentum board: tokens under $50M market cap, ranked by 24h move and by
  volume relative to market cap.
- Volume spike detector: 24h volume compared to the 30-day average daily
  volume, so a spike means something changed.
- New listings: the latest coins added to CoinGecko, plus what is trending
  right now.
- Tokenized stocks and RWA watch: the two CoinGecko categories where
  off-chain value meets on-chain tokens.
- Deep dive per token: click any token for its stats and a 30-day price chart.

---

## 3. How it works

Data flow: CoinGecko API, then a server-side cache, then the dashboard.
Methodology, in plain words:

1. Scan coins ranked 251 to 1000 by market cap (750 coins).
2. Keep only the long tail: market cap under $50M.
3. Momentum board: sort by 24h change, and by volume divided by market cap.
4. Spike detector: spike equals 24h volume divided by the 30-day average
   daily volume, checked for the top candidates by volume.
5. New listings: the latest coins added to CoinGecko, with a baseline diff as
   a fallback when the PRO-only endpoint is unavailable.
6. Tokenized watch: top 25 by market cap in the tokenized-stock and
   real-world-assets categories.

The CoinGecko free tier is rate limited, so every response is cached server
side and the page says so honestly when a source is rate limited, instead of
showing stale numbers as fresh. Analyst hackathon access (Pro API) keeps the
spike detector working in production.

---

## 4. Live numbers (verified 2 to 4 Dec 2026)

- Momentum scan: 750 coins scanned, 606 to 613 in the long tail under $50M.
- Spike detector: 5 spikes from 6 candidates checked, zero rate-limit errors
  with Analyst access. Top: MEME 27.9x, ANIME 8.2x, FIGHT 7.7x average
  volume (2 Dec).
- New listings: 20 fresh coins plus 7 trending (4 Dec).
- Tokenized stocks: top 25 combined market cap $1.63B (top: NVIDIA bStocks,
  NVIDIA xStock, Circle bStocks). RWA: top 25 combined $61.8B (top: Figure
  Heloc, Chainlink, Stellar) (4 Dec).
- Deep dive: any token, 30-day chart, stats, description, links.

---

## 5. Why the CoinGecko API

One source of truth for prices, volumes, listings, and categories. The
Analyst plan from the hackathon unlocks the Pro API, which is what makes the
30-day volume history reliable in production. Everything is read-only: the
app never moves funds and never asks for a wallet connection.

---

## 6. What is next

- Refresh the new-listings baseline regularly so the fresh list stays
  accurate.
- Watchlists and alerts: follow a token and get told when it spikes.
- More Solana-native context: which long-tail tokens are actually on Solana,
  and how their on-chain activity lines up with the price move.
- Keep the methodology honest: every number shows when it was fetched and
  what was skipped.

---

## 7. Team

Built by Sucimaru for the Long Tail hackathon (CoinGecko API x Superteam),
Analytics track. Live demo and source code at the links on the title slide.
