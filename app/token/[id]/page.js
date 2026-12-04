"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const fmtUsd = (n) => {
  if (n == null || isNaN(n)) return "-";
  if (Math.abs(n) >= 1) return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return "$" + n.toFixed(4);
};
const fmtCompact = (n) => {
  if (n == null || isNaN(n)) return "-";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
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
const fmtDate = (t) => {
  const d = new Date(t);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

function PriceChart({ points }) {
  if (!points || points.length < 2) return <p className="note">Not enough price history to draw a chart.</p>;
  const W = 640;
  const H = 180;
  const PAD = 8;
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || 1;
  const x = (i) => PAD + (i * (W - PAD * 2)) / (points.length - 1);
  const y = (p) => PAD + ((max - p) * (H - PAD * 2)) / span;
  const line = points.map((p, i) => (i === 0 ? "M" : "L") + x(i).toFixed(1) + "," + y(p.price).toFixed(1)).join(" ");
  const area = line + " L" + x(points.length - 1).toFixed(1) + "," + (H - PAD) + " L" + x(0).toFixed(1) + "," + (H - PAD) + " Z";
  const up = points[points.length - 1].price >= points[0].price;
  const color = up ? "#3fb950" : "#f85149";
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Price chart, last 30 days">
        <path d={area} fill={color} opacity="0.12" />
        <path d={line} fill="none" stroke={color} strokeWidth="2" />
      </svg>
      <p className="note" style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{fmtDate(points[0].t)} · {fmtUsd(points[0].price)}</span>
        <span>High {fmtUsd(max)} · Low {fmtUsd(min)}</span>
        <span>{fmtDate(points[points.length - 1].t)} · {fmtUsd(points[points.length - 1].price)}</span>
      </p>
    </div>
  );
}

export default function TokenDetail() {
  const params = useParams();
  const id = params.id;
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch("/api/token/" + encodeURIComponent(id))
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!alive) return;
        setLoading(false);
        if (!ok || j.error) setErr(j.error || "Could not load this token.");
        else setD(j);
      })
      .catch((e) => {
        if (!alive) return;
        setLoading(false);
        setErr(String(e));
      });
    return () => {
      alive = false;
    };
  }, [id]);

  return (
    <main className="wrap">
      <p className="note" style={{ paddingLeft: 0 }}>
        <a href="/">← Back to Long Tail Radar</a>
      </p>
      {loading ? (
        <p className="loading">Loading token detail…</p>
      ) : err ? (
        <div className="card">
          <p className="error">Could not load this token: {err}</p>
          <p className="note">
            <a href="/">Back to the radar</a>
          </p>
        </div>
      ) : (
        <>
          <header>
            <h1>
              {d.image ? <img src={d.image} alt="" style={{ width: 36, height: 36, borderRadius: "50%", verticalAlign: "-8px", marginRight: 10 }} /> : null}
              {d.name} <span style={{ color: "#8b949e", fontSize: 20 }}>{d.symbol}</span>
            </h1>
            <p className="sub">
              {d.rank ? "Market cap rank #" + d.rank + " · " : ""}
              Price {fmtUsd(d.price)} · 24h <span className={d.change24h > 0 ? "up" : d.change24h < 0 ? "down" : ""}>{fmtPct(d.change24h)}</span>
            </p>
          </header>

          <div className="stats">
            <div>
              <small>Market cap</small>
              <b>{fmtCompact(d.marketCap)}</b>
            </div>
            <div>
              <small>Volume 24h</small>
              <b>{fmtCompact(d.volume24h)}</b>
            </div>
            <div>
              <small>Change 7d</small>
              <b className={d.change7d > 0 ? "up" : d.change7d < 0 ? "down" : ""}>{fmtPct(d.change7d)}</b>
            </div>
            <div>
              <small>Change 30d</small>
              <b className={d.change30d > 0 ? "up" : d.change30d < 0 ? "down" : ""}>{fmtPct(d.change30d)}</b>
            </div>
            <div>
              <small>All-time high</small>
              <b>{fmtUsd(d.ath)}</b>
              <small>{d.athChange != null ? fmtPct(d.athChange) + " from ATH" : ""}</small>
            </div>
            <div>
              <small>All-time low</small>
              <b>{fmtUsd(d.atl)}</b>
            </div>
          </div>

          <div className="card">
            <h2>
              Price, last 30 days <small>daily closes in USD</small>
            </h2>
            <div style={{ padding: "14px 16px" }}>
              <PriceChart points={d.chart} />
              {d.errors && d.errors.chart ? <p className="error">Chart data failed to load: {d.errors.chart}</p> : null}
            </div>
          </div>

          {d.description ? (
            <div className="card">
              <h2>About {d.name}</h2>
              <p className="note" style={{ color: "#e6edf3" }}>{d.description}</p>
            </div>
          ) : null}

          <div className="card">
            <h2>Links</h2>
            <p className="note">
              {d.homepage ? (
                <>
                  <a href={d.homepage} target="_blank" rel="noreferrer">Official website</a> ·{" "}
                </>
              ) : null}
              <a href={"https://www.coingecko.com/en/coins/" + d.id} target="_blank" rel="noreferrer">CoinGecko page</a>
            </p>
            <p className="note">Updated {fmtTime(d.fetchedAt)} · data from the CoinGecko API, cached 10 minutes.</p>
          </div>
        </>
      )}

      <footer>
        Built for the Long Tail hackathon (CoinGecko API x Superteam), Analytics track.
        All data from the CoinGecko API (Analyst hackathon access). No paid or Enterprise data is used.
      </footer>
    </main>
  );
}
