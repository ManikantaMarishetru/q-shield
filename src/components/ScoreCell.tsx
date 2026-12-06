"use client";

import { useEffect, useState } from "react";
import { animate } from "motion/react";
import { AlertTriangle, ShieldAlert, ShieldCheck } from "lucide-react";
import type { AuditReport } from "@/lib/quantum-engine";

interface ScoreCellProps {
  report: AuditReport;
}

function formatUtc(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toISOString().slice(0, 19).replace("T", " ")} UTC`;
}

export function ScoreCell({ report }: ScoreCellProps) {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const controls = animate(0, report.score, {
      duration: 0.72,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayScore(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [report.score, report.address, report.auditedAt]);

  const isShielded = report.classification === "SHIELDED";
  const isExposed =
    report.classification === "EXPOSED_TAPROOT" ||
    report.classification === "EXPOSED_REUSED";

  const accent = isShielded
    ? "#00D084"
    : isExposed
      ? "#FF3B30"
      : report.metrics.spentCount > 0
        ? "#F7931A"
        : "#00D084";

  const stampLabel = isShielded
    ? "HASH-SHIELDED"
    : isExposed
      ? "KEY EXPOSED"
      : "ZERO BALANCE";

  const StampIcon = isShielded
    ? ShieldCheck
    : isExposed
      ? ShieldAlert
      : AlertTriangle;

  return (
    <div className="flex flex-col justify-between bg-[#0B0D11] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="micro-label">CELL B // SCORE &amp; VERDICT</span>
        <time
          dateTime={report.auditedAt}
          className="tabular-nums-mono text-[10px] text-zinc-500"
        >
          {formatUtc(report.auditedAt)}
        </time>
      </div>

      <div className="my-5 flex items-end justify-between gap-4 border-y border-[#1F2229] py-5">
        <div>
          <span className="micro-label block">READINESS INDEX</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              className="tabular-nums-mono text-5xl font-semibold tracking-tight sm:text-6xl"
              style={{ color: "#F5F5F7" }}
            >
              {displayScore}
            </span>
            <span className="tabular-nums-mono text-sm text-zinc-500">
              / 100
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{
              borderColor: `${accent}66`,
              backgroundColor: `${accent}14`,
              color: accent,
            }}
          >
            <StampIcon className="h-3.5 w-3.5" />
            <span>{stampLabel}</span>
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
            {report.lockStatus}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <span className="micro-label block">CRYPTOGRAPHIC VERDICT</span>
          <p className="mt-1.5 text-sm leading-relaxed text-[#F5F5F7]">
            {report.verdict}
          </p>
        </div>

        {report.historicalExposureAdvisory && (
          <div className="flex items-start gap-2 rounded-sm border border-[#F7931A]/45 bg-[#F7931A]/10 px-3 py-2.5 font-mono text-xs leading-relaxed text-[#F5F5F7]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F7931A]" />
            <span>{report.historicalExposureAdvisory}</span>
          </div>
        )}
      </div>
    </div>
  );
}
