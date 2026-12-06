"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

interface TelemetryData {
  btcUsd: number | null;
  economyFee: number | null;
  fastestFee: number | null;
}

export function TelemetryStrip() {
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    btcUsd: null,
    economyFee: null,
    fastestFee: null,
  });

  useEffect(() => {
    let active = true;

    async function loadTelemetry() {
      try {
        const res = await fetch("/api/telemetry", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as TelemetryData;
        if (active) {
          setTelemetry({
            btcUsd: typeof data.btcUsd === "number" ? data.btcUsd : null,
            economyFee:
              typeof data.economyFee === "number" ? data.economyFee : null,
            fastestFee:
              typeof data.fastestFee === "number" ? data.fastestFee : null,
          });
        }
      } catch {
        // Degrade silently to "--" when telemetry node is unreachable
      }
    }

    void loadTelemetry();
    const timer = setInterval(() => {
      void loadTelemetry();
    }, 60_000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const btcUsdLabel =
    telemetry.btcUsd !== null
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }).format(telemetry.btcUsd)
      : "--";

  const economyLabel =
    telemetry.economyFee !== null ? `${telemetry.economyFee} sat/vB` : "--";
  const priorityLabel =
    telemetry.fastestFee !== null ? `${telemetry.fastestFee} sat/vB` : "--";

  return (
    <div className="border-b border-[#1F2229] bg-[#050608]">
      <div className="mx-auto flex min-h-[36px] max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 sm:px-6">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em]">
          <span className="inline-flex items-center gap-2 text-[#F5F5F7]">
            <span className="relative flex h-2 w-2">
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.9, 1], opacity: [0.75, 0, 0.75] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inline-flex h-full w-full rounded-full bg-[#00D084]"
              />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00D084]" />
            </span>
            <span>MAINNET</span>
          </span>
          <span className="text-zinc-700">|</span>
          <span className="text-zinc-400">WATCH-ONLY / ZERO KEYS</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">BTC/USD</span>
            <span className="text-[#F5F5F7]">{btcUsdLabel}</span>
          </div>
          <span className="hidden text-zinc-700 sm:inline">/</span>
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">ECON</span>
            <span className="text-[#F5F5F7]">{economyLabel}</span>
          </div>
          <span className="hidden text-zinc-700 sm:inline">/</span>
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">PRIO</span>
            <span className="text-[#F7931A]">{priorityLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
