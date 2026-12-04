"use client";

import { useEffect, useState } from "react";

const fmtUsd = (n) => {
  if (n == null || isNaN(n)) return "-";
  if (Math.abs(n) >= 1) return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return "$" + n.toFixed(4);
};
const fmtCompact = (n) => {
  if (n == null || isNaN(n)) return "-";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
  return "$" + n.toFixed(0);
};
const fmtPct = (n) => {
  if (n == null || isNaN(n)) return "-";
  const s = n > 0 ? "+" : "";
  return s + n.toFixed(1) + "%";
};
const fmtTime = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-US", { hour12: false });
};

function CoinRow({ c, extra }) {
  const chg = c.change24h;
  return (
    <tr>
      <td className="name">
        {c.image ? <img src={c.image} alt="" /> : null}
        <span>
          <a href={"/token/" + c.id}>
            {c.name} <small>{c.symbol}</small>
          </a>
          {extra}
        </span>
      </td>
      <td>{fmtUsd(c.price)}</td>
      <td>{fmtCompact(c.marketCap)}</td>
      <td>{fmtCompact(c.volume24h)}</td>
      <td>{c.volMcap ? c.volMcap.toFixed(2) + "x" : "-"}</td>
      <td className={chg > 0 ? "up" : chg < 0 ? "down" : ""}>{fmtPct(chg)}</td>
    </tr>
  );
}

export default function Home() {
  const [tab, setTab] = useState("movers");
  const [mom, setMom] = useState(null);
  const [momErr, setMomErr] = useState("");
  const [spikes, setSpikes] = useState(null);
  const [spikeErr, setSpikeErr] = useState("");
  const [spikeLoading, setSpikeLoading] = useState(true);
  const [listings, setListings] = useState(null);
  const [listingsErr, setListingsErr] = useState("");
  const [listingsLoading, setListingsLoading] = useState(true);
  const [tok, setTok] = useState(null);
  const [tokErr, setTokErr] = useState("");
  const [tokLoading, setTokLoading] = useState(true);
  const [tokTab, setTokTab] = useState("stocks");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setSpikeLoading(true);
    setListingsLoading(true);
    setTokLoading(true);
    setMomErr("");
    setSpikeErr("");
    setListingsErr("");
    setTokErr("");
    fetch("/api/momentum")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (d.error) setMomErr(d.error);
        else setMom(d);
      })
      .catch((e) => alive && setMomErr(String(e)));
    fetch("/api/spikes")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setSpikeLoading(false);
        if (d.error) setSpikeErr(d.error);
        else setSpikes(d);
      })
      .catch((e) => {
        if (!alive) return;
        setSpikeLoading(false);
        setSpikeErr(String(e));
      });
    fetch("/api/listings")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setListingsLoading(false);
        if (d.error) setListingsErr(d.error);
        else setListings(d);
      })
      .catch((e) => {
        if (!alive) return;
        setListingsLoading(false);
        setListingsErr(String(e));
      });
    fetch("/api/tokenized")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setTokLoading(false);
        if (d.error) setTokErr(d.error);
        else setTok(d);
      })
      .catch((e) => {
        if (!alive) return;
        setTokLoading(false);
        setTokErr(String(e));
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  const rows = mom ? (tab === "movers" ? mom.topMovers : mom.topVolume) : [];

  return (
    <main className="wrap">
      <header>
        <h1>
          Long Tail <span>Radar</span>
        </h1>
        <p className="sub">
          Live radar for the long tail: small-cap tokens under $50M market cap,
          ranked by real momentum, not hype. Data: free public CoinGecko API.
        </p>
        <nav className="nav">
          <a href="#momentum">Momentum</a>
          <a href="#listings">New listings</a>
          <a href="#tokenized">Tokenized &amp; RWA</a>
          <a href="#spikes">Spikes</a>
          <button className="refresh" onClick={() => setRefreshKey((k) => k + 1)}>
            Refresh data
          </button>
        </nav>
      </header>

      <div className="card">
        <h2>How it works</h2>
        <p className="note" style={{ color: "#e6edf3" }}>
          The radar scans coins ranked 251-1000 and keeps only the long tail
          under $50M market cap. The momentum board ranks them by 24h price
          move and by volume relative to market cap. The spike detector
          compares 24h volume against the 30-day average daily volume. New
          listings shows the latest coins added to CoinGecko, and the
          tokenized watch tracks tokenized stocks and real world assets. Click
          any token name for a deep dive with its 30-day price chart. Data is
          cached server side for a few minutes because the CoinGecko free tier
          is rate limited; when a source is rate limited the page says so
          instead of showing stale numbers as fresh.
        </p>
      </div>

      <div className="meta">
        {mom ? (
          <>
            <span>
              Scanned <b>{mom.scanned}</b> coins (rank 251-1000)
            </span>
            <span>
              Long tail under $50M: <b>{mom.longTailCount}</b>
            </span>
            <span>Updated {fmtTime(mom.fetchedAt)}</span>
          </>
        ) : (
          <span>Loading market data from CoinGecko…</span>
        )}
      </div>

      <div className="card" id="momentum">
        <h2>
          Momentum board <small>tokens under $50M market cap</small>
        </h2>
        <div className="tabs" style={{ padding: "12px 16px 0" }}>
          <button className={tab === "movers" ? "on" : ""} onClick={() => setTab("movers")}>
            Top movers 24h
          </button>
          <button className={tab === "volume" ? "on" : ""} onClick={() => setTab("volume")}>
            Top volume / market cap
          </button>
        </div>
        {momErr ? (
          <p className="error">Could not load market data: {momErr}. CoinGecko free tier is rate limited, try again in a minute.</p>
        ) : !mom ? (
          <p className="loading">Scanning the long tail…</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Token</th>
                <th>Price</th>
                <th>Market cap</th>
                <th>Volume 24h</th>
                <th>Vol / Mcap</th>
                <th>24h</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 25).map((c) => (
                <CoinRow key={c.id} c={c} />
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card" id="listings">
        <h2>
          New listings <small>recently added on CoinGecko, plus trending now</small>
        </h2>
        {listingsLoading ? (
          <p className="loading">Checking for newly listed coins…</p>
        ) : listingsErr ? (
          <p className="error">Could not load new listings: {listingsErr}. Try again in a minute.</p>
        ) : (
          <>
            {listings && listings.fresh.length > 0 ? (
              <table>
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.fresh.map((c) => (
                    <tr key={c.id}>
                      <td className="name">
                        <span>
                          <a href={"/token/" + c.id}>
                            {c.name} <small>{c.symbol}</small>
                          </a>
                        </span>
                      </td>
                      <td>New on CoinGecko</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="note">No newly listed coins returned right now.</p>
            )}
            {listings && listings.trending.length > 0 ? (
              <>
                <p className="note" style={{ borderTop: "1px solid #30363d" }}>
                  <b style={{ color: "#e6edf3" }}>Trending now</b> · top searched coins on CoinGecko
                </p>
                <table>
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Market cap rank</th>
                      <th>Trend score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listings.trending.map((c) => (
                      <tr key={c.id}>
                        <td className="name">
                          {c.image ? <img src={c.image} alt="" /> : null}
                          <span>
                            <a href={"/token/" + c.id}>
                              {c.name} <small>{c.symbol}</small>
                            </a>
                          </span>
                        </td>
                        <td>{c.marketCapRank != null ? "#" + c.marketCapRank : "-"}</td>
                        <td>{c.score != null ? c.score : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : null}
            {listings ? (
              <p className="note">
                Updated {fmtTime(listings.fetchedAt)} · new listings are the latest coins added to CoinGecko; trending is the top searched coins right now. Data refreshes every 10 minutes.
              </p>
            ) : null}
          </>
        )}
      </div>

      <div className="card" id="tokenized">
        <h2>
          Tokenized stocks &amp; RWA watch <small>top 25 by market cap in each CoinGecko category</small>
        </h2>
        <div className="tabs" style={{ padding: "12px 16px 0" }}>
          <button className={tokTab === "stocks" ? "on" : ""} onClick={() => setTokTab("stocks")}>
            Tokenized stocks
          </button>
          <button className={tokTab === "rwa" ? "on" : ""} onClick={() => setTokTab("rwa")}>
            Real world assets
          </button>
        </div>
        {tokLoading ? (
          <p className="loading">Loading tokenized stocks and RWA data…</p>
        ) : tokErr ? (
          <p className="error">Could not load tokenized data: {tokErr}. Try again in a minute.</p>
        ) : (
          <>
            <p className="note">
              {tokTab === "stocks" ? (
                <>
                  Top 25 tokenized stocks · combined market cap <b style={{ color: "#e6edf3" }}>{fmtCompact(tok.stocksTotalMcap)}</b>
                </>
              ) : (
                <>
                  Top 25 real world assets · combined market cap <b style={{ color: "#e6edf3" }}>{fmtCompact(tok.rwaTotalMcap)}</b>
                </>
              )}
            </p>
            {((tokTab === "stocks" ? tok.stocks : tok.rwa) || []).length > 0 ? (
              <table>
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Price</th>
                    <th>Market cap</th>
                    <th>Volume 24h</th>
                    <th>24h</th>
                  </tr>
                </thead>
                <tbody>
                  {(tokTab === "stocks" ? tok.stocks : tok.rwa).map((c) => (
                    <tr key={c.id}>
                      <td className="name">
                        {c.image ? <img src={c.image} alt="" /> : null}
                        <span>
                          <a href={"/token/" + c.id}>
                            {c.name} <small>{c.symbol}</small>
                          </a>
                        </span>
                      </td>
                      <td>{fmtUsd(c.price)}</td>
                      <td>{fmtCompact(c.marketCap)}</td>
                      <td>{fmtCompact(c.volume24h)}</td>
                      <td className={c.change24h > 0 ? "up" : c.change24h < 0 ? "down" : ""}>{fmtPct(c.change24h)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="note">No {tokTab === "stocks" ? "tokenized stocks" : "RWA"} returned right now.</p>
            )}
            {tok ? (
              <p className="note">
                Updated {fmtTime(tok.fetchedAt)} · tokenized stocks and RWA are the two CoinGecko categories where off-chain value meets on-chain tokens. Data refreshes every 10 minutes.
              </p>
            ) : null}
          </>
        )}
      </div>

      <div className="card" id="spikes">
        <h2>
          Volume spike detector <small>24h volume vs 30-day average</small>
        </h2>
        {spikeLoading ? (
          <p className="loading">Checking 30-day volume history for the top candidates… (takes ~15s on first load, then cached)</p>
        ) : spikeErr ? (
          <p className="error">Could not load spike data: {spikeErr}. Try again in a minute.</p>
        ) : spikes && spikes.spikes.length === 0 ? (
          <p className="note">No spikes detected right now. The detector re-checks every 10 minutes.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Token</th>
                <th>Price</th>
                <th>Market cap</th>
                <th>Volume 24h</th>
                <th>Vol / Mcap</th>
                <th>24h</th>
              </tr>
            </thead>
            <tbody>
              {(spikes?.spikes || []).map((c) => (
                <CoinRow
                  key={c.id}
                  c={c}
                  extra={<span className="badge">{c.spike.toFixed(1)}x avg volume</span>}
                />
              ))}
            </tbody>
          </table>
        )}
        {spikes ? <p className="note">Updated {fmtTime(spikes.fetchedAt)} · spike = 24h volume divided by the 30-day average daily volume. Checked {spikes.checked} candidates, {spikes.skipped} skipped (CoinGecko rate limit).</p> : null}
      </div>

      <footer>
        Built for the Long Tail hackathon (CoinGecko API x Superteam), Analytics track.
        All data from the CoinGecko API (Analyst hackathon access). No paid or Enterprise data is used.
        <br />
        Open source: <a href="https://github.com/Sucimaru/long-tail-radar">github.com/Sucimaru/long-tail-radar</a>
      </footer>
    </main>
  );
}
