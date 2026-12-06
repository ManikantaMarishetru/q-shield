"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import type { AuditReport } from "@/lib/quantum-engine";

interface SweepMatrixCellProps {
  report: AuditReport;
}

function formatUsd(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "USD N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

function formatBtc(btc: number): string {
  return `${btc.toLocaleString("en-US", {
    minimumFractionDigits: 8,
    maximumFractionDigits: 8,
  })} BTC`;
}

async function computeAuditHash(report: AuditReport): Promise<string> {
  const payload = JSON.stringify({
    address: report.address,
    classification: report.classification,
    score: report.score,
    totalBalanceSats: report.metrics.totalBalanceSats,
    spentCount: report.metrics.spentCount,
    utxoCount: report.metrics.utxoCount,
    auditedAt: report.auditedAt,
  });

  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  return `${report.address}:${report.classification}:${report.score}`;
}

export function SweepMatrixCell({ report }: SweepMatrixCellProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  async function handleCopyAuditHash() {
    try {
      const hash = await computeAuditHash(report);
      const summary = [
        `Q-SHIELD AUDIT HASH: ${hash}`,
        `ADDRESS: ${report.address}`,
        `STATUS: ${report.badge} (${report.score}/100)`,
        `SCRIPT: ${report.scriptType}`,
        `BALANCE: ${formatBtc(report.metrics.balanceBtc)} (${formatUsd(report.metrics.balanceUsd)})`,
        `SPENDS: ${report.metrics.spentCount} | UTXOS: ${report.metrics.utxoCount}`,
      ].join("\n");
      await navigator.clipboard.writeText(summary);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  }

  const economyText =
    report.sweep.economy.sats !== null
      ? `${report.sweep.economy.sats.toLocaleString("en-US")} sats (${formatUsd(report.sweep.economy.usd)})`
      : "Unavailable";
  const economySub =
    report.sweep.economy.satPerVb !== null
      ? `${report.sweep.economy.satPerVb} sat/vB · ${report.sweep.vbytes} vB`
      : `${report.sweep.vbytes} vB`;

  const priorityText =
    report.sweep.priority.sats !== null
      ? `${report.sweep.priority.sats.toLocaleString("en-US")} sats (${formatUsd(report.sweep.priority.usd)})`
      : "Unavailable";
  const prioritySub =
    report.sweep.priority.satPerVb !== null
      ? `${report.sweep.priority.satPerVb} sat/vB · ${report.sweep.vbytes} vB`
      : `${report.sweep.vbytes} vB`;

  const rows = [
    {
      label: "BALANCE (BTC / USD)",
      primary: formatBtc(report.metrics.balanceBtc),
      secondary: formatUsd(report.metrics.balanceUsd),
    },
    {
      label: "SCRIPT TYPE",
      primary: report.scriptType,
      secondary:
        report.metrics.pendingBalanceSats !== 0
          ? `${report.metrics.pendingBalanceSats > 0 ? "+" : ""}${report.metrics.pendingBalanceSats.toLocaleString("en-US")} sats mempool`
          : "Mainnet output format",
    },
    {
      label: "OUTGOING SPENDS",
      primary: report.metrics.spentCount.toLocaleString("en-US"),
      secondary: `${report.metrics.txCount.toLocaleString("en-US")} total tx(s)`,
    },
    {
      label: "ACTIVE UTXOS",
      primary: report.metrics.utxoCount.toLocaleString("en-US"),
      secondary:
        report.metrics.utxoSource === "live"
          ? "Live UTXO set"
          : "Derived from ledger",
    },
    {
      label: "ECONOMY SWEEP",
      primary: economyText,
      secondary: economySub,
    },
    {
      label: "PRIORITY SWEEP",
      primary: priorityText,
      secondary: prioritySub,
    },
  ];

  return (
    <div className="flex flex-col justify-between bg-[#0B0D11]">
      <div className="flex items-center justify-between gap-2 border-b border-[#1F2229] px-5 py-4 sm:px-6">
        <span className="micro-label">CELL C // FINANCIAL &amp; SWEEP MATRIX</span>
        <span
          title={report.address}
          className="tabular-nums-mono text-[10px] text-zinc-400"
        >
          {report.address.slice(0, 8)}...{report.address.slice(-6)}
        </span>
      </div>

      <dl className="flex-1 divide-y divide-[#1F2229]">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-4 px-5 py-3 sm:px-6"
          >
            <dt className="micro-label shrink-0">{row.label}</dt>
            <dd className="min-w-0 text-right">
              <div className="tabular-nums-mono truncate text-xs font-medium text-[#F5F5F7]">
                {row.primary}
              </div>
              <div className="tabular-nums-mono truncate text-[10px] text-zinc-500">
                {row.secondary}
              </div>
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-2 divide-x divide-[#1F2229] border-t border-[#1F2229] bg-[#050608]">
        <button
          type="button"
          onClick={handleCopyAuditHash}
          className="flex cursor-pointer items-center justify-center gap-2 px-3 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F5F5F7] transition-colors hover:bg-[#0B0D11]"
        >
          {copiedHash ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#00D084]" />
              <span className="text-[#00D084]">AUDIT HASH COPIED</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-zinc-400" />
              <span>Copy Audit Hash</span>
            </>
          )}
        </button>

        <a
          href={`https://mempool.space/address/${encodeURIComponent(report.address)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 px-3 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-300 transition-colors hover:bg-[#0B0D11] hover:text-[#F7931A]"
        >
          <span>Verify on mempool.space</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
