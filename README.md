# Long Tail Radar

Live radar for the long tail: small-cap tokens under $50M market cap, tokenized
stocks and RWAs, ranked by real momentum, not hype. Built for the **Long Tail
hackathon** (CoinGecko API x Superteam), **Analytics, Data and Media** track.

## What it does

- **Momentum board.** Tokens under $50M market cap (rank 251-1000), sortable by
  24h price change or by volume / market-cap ratio. Endpoint: `/coins/markets`.
- **Volume spike detector.** 24h volume vs the 30-day average daily volume, with
  a spike badge per token. Endpoint: `/coins/{id}/market_chart?days=30`.

All data comes from the **free public CoinGecko API**. No paid or Enterprise data
is used, no API key is needed.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy

Deployed on Vercel. The project is a standard Next.js (App Router) app, no
environment variables needed.

## CoinGecko API endpoints used

| Endpoint | Used for |
|---|---|
| `/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=2,3,4` | Momentum board (rank 251-1000, filtered to market cap under $50M) |
| `/coins/{id}/market_chart?vs_currency=usd&days=30&interval=daily` | Volume spike detector (30-day average daily volume) |

Responses are cached server side (3 min for markets, 10 min for spikes) to stay
well inside the free-tier rate limits.

## Roadmap

- [x] Momentum board (phase 1)
- [x] Volume spike detector (phase 1)
- [ ] New listings feed
- [ ] Tokenized stocks and RWA watch
- [ ] Token deep-dive page
- [ ] UI polish, demo video, pitch deck

## Disclosure

This project was built during the Long Tail hackathon window (1-15 Dec 2026).
The code was written with the assistance of AI coding tools, and reviewed and
tested by the project owner. The project is owned and managed by Sucimaru.
