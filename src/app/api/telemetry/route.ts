import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MEMPOOL_BASE_URL = "https://mempool.space/api";
const TIMEOUT_MS = 8_000;

async function fetchWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Q-Shield-Telemetry/1.0",
      },
      signal: controller.signal,
      next: { revalidate: 30 },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = checkRateLimit(`telemetry:${clientIp}`, 60, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many audits from this network. Please wait a few seconds and try again.",
        },
        {
          status: 429,
          headers: { "Retry-After": "60" },
        }
      );
    }

    const [feesResult, pricesResult] = await Promise.allSettled([
      fetchWithTimeout<{
        fastestFee?: number;
        economyFee?: number;
        halfHourFee?: number;
        hourFee?: number;
      }>(`${MEMPOOL_BASE_URL}/v1/fees/recommended`),
      fetchWithTimeout<{ USD?: number }>(`${MEMPOOL_BASE_URL}/v1/prices`),
    ]);

    const fees = feesResult.status === "fulfilled" ? feesResult.value : null;
    const prices = pricesResult.status === "fulfilled" ? pricesResult.value : null;

    return NextResponse.json(
      {
        btcUsd:
          typeof prices?.USD === "number" && Number.isFinite(prices.USD)
            ? prices.USD
            : null,
        economyFee:
          typeof fees?.economyFee === "number" &&
          Number.isFinite(fees.economyFee)
            ? fees.economyFee
            : null,
        fastestFee:
          typeof fees?.fastestFee === "number" &&
          Number.isFinite(fees.fastestFee)
            ? fees.fastestFee
            : null,
        fetchedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        btcUsd: null,
        economyFee: null,
        fastestFee: null,
        fetchedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  }
}
