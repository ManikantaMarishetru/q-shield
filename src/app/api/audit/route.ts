import { NextResponse } from "next/server";
import {
  classifyScriptType,
  evaluateQuantumExposure,
  type MempoolAddressStats,
  type RecommendedFees,
  type ValidateAddressResponse,
} from "@/lib/quantum-engine";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MEMPOOL_BASE_URL = "https://mempool.space/api";
const UPSTREAM_TIMEOUT_MS = 8_000;
const BASE58_BECH32_CHARS_REGEX = /^[a-zA-Z0-9]+$/;
const BITCOIN_MAINNET_ADDRESS_REGEX =
  /^(?:[13][1-9A-HJ-NP-Za-km-z]{25,34}|(?:bc1|BC1)[02-9ac-hj-np-zAC-HJ-NP-Z]{23,87})$/;

interface MempoolAddressResponse {
  address: string;
  chain_stats: MempoolAddressStats;
  mempool_stats: MempoolAddressStats;
}

interface MempoolPricesResponse {
  USD?: number;
}

class UpstreamHttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fetchJsonWithTimeout<T>(
  url: string,
  revalidateSeconds?: number
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const fetchOptions: RequestInit & { next?: { revalidate: number } } = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "Q-Shield-WatchOnly-Audit/1.0",
      },
      signal: controller.signal,
    };

    if (typeof revalidateSeconds === "number") {
      fetchOptions.next = { revalidate: revalidateSeconds };
    } else {
      fetchOptions.cache = "no-store";
    }

    const response = await fetch(url, fetchOptions);

    if (response.status === 429) {
      throw new UpstreamHttpError(429, "Rate limited by upstream node");
    }

    if (!response.ok) {
      throw new UpstreamHttpError(
        response.status,
        `Upstream responded with HTTP ${response.status}`
      );
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

function isRateLimitedError(reason: unknown): boolean {
  return reason instanceof UpstreamHttpError && reason.status === 429;
}

function safeNonNegativeInt(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

function normalizeStats(raw?: Partial<MempoolAddressStats>): MempoolAddressStats {
  return {
    funded_txo_count: safeNonNegativeInt(raw?.funded_txo_count),
    funded_txo_sum: safeNonNegativeInt(raw?.funded_txo_sum),
    spent_txo_count: safeNonNegativeInt(raw?.spent_txo_count),
    spent_txo_sum: safeNonNegativeInt(raw?.spent_txo_sum),
    tx_count: safeNonNegativeInt(raw?.tx_count),
  };
}

function isMixedCaseBech32(address: string): boolean {
  if (!address.toLowerCase().startsWith("bc1")) return false;
  const hasLower = /[a-z]/.test(address);
  const hasUpper = /[A-Z]/.test(address);
  return hasLower && hasUpper;
}

function sanitizeAddressInput(raw: unknown): { address?: string; error?: string } {
  if (typeof raw !== "string") {
    return { error: "Please enter a valid Bitcoin mainnet address string." };
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { error: "Please enter a Bitcoin mainnet address to audit." };
  }

  if (trimmed.length < 26 || trimmed.length > 90) {
    return {
      error: "Invalid Bitcoin mainnet address. Please verify the address format.",
    };
  }

  if (!BASE58_BECH32_CHARS_REGEX.test(trimmed)) {
    return {
      error: "Invalid Bitcoin mainnet address. Please verify the address format.",
    };
  }

  if (
    !BITCOIN_MAINNET_ADDRESS_REGEX.test(trimmed) ||
    isMixedCaseBech32(trimmed)
  ) {
    return {
      error: "Invalid Bitcoin mainnet address. Please verify the address format.",
    };
  }

  return { address: trimmed };
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = checkRateLimit(`audit:${clientIp}`, 60, 60_000);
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

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const rawAddress =
      typeof body === "object" && body !== null && "address" in body
        ? (body as { address?: unknown }).address
        : undefined;

    const { address, error: sanitizationError } =
      sanitizeAddressInput(rawAddress);
    if (!address || sanitizationError) {
      return NextResponse.json(
        { error: sanitizationError ?? "Invalid Bitcoin mainnet address." },
        { status: 400 }
      );
    }

    const encodedAddress = encodeURIComponent(address);

    // Step 1: Validate mainnet address and inspect script witness flags
    let validation: ValidateAddressResponse;
    try {
      validation = await fetchJsonWithTimeout<ValidateAddressResponse>(
        `${MEMPOOL_BASE_URL}/v1/validate-address/${encodedAddress}`
      );
    } catch (err) {
      if (err instanceof UpstreamHttpError && err.status === 400) {
        return NextResponse.json(
          {
            error:
              "Invalid Bitcoin mainnet address. Please verify the address format.",
          },
          { status: 400 }
        );
      }

      if (isRateLimitedError(err)) {
        return NextResponse.json(
          {
            error:
              "Public blockchain node is temporarily rate-limited. Please retry in a few seconds.",
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error:
            "Unable to reach the public Bitcoin mainnet node. Please retry shortly.",
        },
        { status: 502 }
      );
    }

    if (validation.isvalid !== true) {
      return NextResponse.json(
        {
          error:
            "Invalid Bitcoin mainnet address. Please verify the address format.",
        },
        { status: 400 }
      );
    }

    const canonicalAddress = validation.address || address;
    const scriptType = classifyScriptType(validation);

    // Step 2: Fetch address stats, UTXOs, recommended fees (cached 30s), and USD price (cached 30s) in parallel
    const [addressResult, utxoResult, feesResult, pricesResult] =
      await Promise.allSettled([
        fetchJsonWithTimeout<MempoolAddressResponse>(
          `${MEMPOOL_BASE_URL}/address/${encodedAddress}`
        ),
        fetchJsonWithTimeout<unknown[]>(
          `${MEMPOOL_BASE_URL}/address/${encodedAddress}/utxo`
        ),
        fetchJsonWithTimeout<RecommendedFees>(
          `${MEMPOOL_BASE_URL}/v1/fees/recommended`,
          30
        ),
        fetchJsonWithTimeout<MempoolPricesResponse>(
          `${MEMPOOL_BASE_URL}/v1/prices`,
          30
        ),
      ]);

    const anyRateLimited = [
      addressResult,
      utxoResult,
      feesResult,
      pricesResult,
    ].some(
      (result) =>
        result.status === "rejected" && isRateLimitedError(result.reason)
    );
    if (anyRateLimited) {
      return NextResponse.json(
        {
          error:
            "Public blockchain node is temporarily rate-limited. Please retry in a few seconds.",
        },
        { status: 429 }
      );
    }

    if (addressResult.status !== "fulfilled") {
      return NextResponse.json(
        {
          error:
            "Unable to retrieve address ledger data from the public Bitcoin node. Please retry shortly.",
        },
        { status: 502 }
      );
    }

    const chainStats = normalizeStats(addressResult.value?.chain_stats);
    const mempoolStats = normalizeStats(addressResult.value?.mempool_stats);

    const derivedUtxoCount = Math.max(
      0,
      chainStats.funded_txo_count -
        chainStats.spent_txo_count +
        (mempoolStats.funded_txo_count - mempoolStats.spent_txo_count)
    );

    const hasLiveUtxos =
      utxoResult.status === "fulfilled" && Array.isArray(utxoResult.value);

    const utxoCount = hasLiveUtxos ? utxoResult.value.length : derivedUtxoCount;
    const utxoSource = hasLiveUtxos ? "live" : "derived";

    const fees =
      feesResult.status === "fulfilled" &&
      typeof feesResult.value?.economyFee === "number" &&
      Number.isFinite(feesResult.value.economyFee) &&
      typeof feesResult.value?.fastestFee === "number" &&
      Number.isFinite(feesResult.value.fastestFee)
        ? feesResult.value
        : null;

    const btcUsdPrice =
      pricesResult.status === "fulfilled" &&
      typeof pricesResult.value?.USD === "number" &&
      Number.isFinite(pricesResult.value.USD)
        ? pricesResult.value.USD
        : null;

    const report = evaluateQuantumExposure({
      address: canonicalAddress,
      scriptType,
      chainStats,
      mempoolStats,
      utxoCount,
      utxoSource,
      fees,
      btcUsdPrice,
    });

    return NextResponse.json(report, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected audit service error. Please retry shortly." },
      { status: 500 }
    );
  }
}
