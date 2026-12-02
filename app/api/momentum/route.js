import { NextResponse } from "next/server";
import { getLongTailMarkets } from "@/lib/coingecko";

export async function GET() {
  try {
    const data = await getLongTailMarkets();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e.message || "CoinGecko error" }, { status: e.code === 429 ? 429 : 502 });
  }
}
