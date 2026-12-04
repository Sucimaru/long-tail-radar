import { NextResponse } from "next/server";
import { getNewListings } from "@/lib/coingecko";

export const maxDuration = 30;

export async function GET() {
  try {
    const data = await getNewListings();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e.message || "CoinGecko error" }, { status: e.code === 429 ? 429 : 502 });
  }
}
