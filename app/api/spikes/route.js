import { NextResponse } from "next/server";
import { getVolumeSpikes } from "@/lib/coingecko";

export const maxDuration = 60;

export async function GET() {
  try {
    const data = await getVolumeSpikes();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e.message || "CoinGecko error" }, { status: e.code === 429 ? 429 : 502 });
  }
}
