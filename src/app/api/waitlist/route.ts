import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const UPSTREAM_TIMEOUT_MS = 8_000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = checkRateLimit(`waitlist:${clientIp}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many requests from this network. Please wait a few seconds and try again.",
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

    const rawEmail =
      typeof body === "object" && body !== null && "email" in body
        ? (body as { email?: unknown }).email
        : undefined;

    if (typeof rawEmail !== "string") {
      return NextResponse.json(
        { error: "Enter an email address to request access." },
        { status: 400 }
      );
    }

    const normalizedEmail = rawEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      return NextResponse.json(
        { error: "Enter an email address to request access." },
        { status: 400 }
      );
    }

    if (
      normalizedEmail.length < 5 ||
      normalizedEmail.length > 254 ||
      !EMAIL_REGEX.test(normalizedEmail)
    ) {
      return NextResponse.json(
        { error: "Invalid email format." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Waitlist service is temporarily unavailable." },
        { status: 503 }
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: supabaseKey,
      Prefer: "return=minimal",
    };

    // Legacy JWT keys require Authorization Bearer; modern sb_* keys use apikey header only
    if (supabaseKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${supabaseKey}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(`${supabaseUrl}/rest/v1/pro_waitlist`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          email: normalizedEmail,
          source: "q-shield-terminal",
        }),
        signal: controller.signal,
        cache: "no-store",
      });
    } finally {
      clearTimeout(timeoutId);
    }

    // 409 Conflict indicates duplicate email on unique lower(email) index; treat idempotently
    if (upstreamRes.status === 409) {
      return NextResponse.json(
        { ok: true, email: normalizedEmail, alreadyRegistered: true },
        { status: 200 }
      );
    }

    if (!upstreamRes.ok) {
      return NextResponse.json(
        { error: "Unable to record waitlist request. Please retry shortly." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { ok: true, email: normalizedEmail },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unexpected waitlist service error. Please retry shortly." },
      { status: 500 }
    );
  }
}
