import { NextResponse } from "next/server";
import { getTokenDetail } from "@/lib/coingecko";

export const maxDuration = 30;

export async function GET(_req, { params }) {
  try {
    const { id } = await params;
    const data = await getTokenDetail(id);
    return NextResponse.json(data);
  } catch (e) {
    const status = e.code === 400 ? 400 : e.code === 429 ? 429 : e.code === 404 ? 404 : 502;
    return NextResponse.json({ error: e.message || "CoinGecko error" }, { status });
  }
}
