import "./globals.css";

export const metadata = {
  title: "Long Tail Radar",
  description:
    "Live radar for Solana long-tail tokens, tokenized stocks and RWAs, powered by the free public CoinGecko API.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
