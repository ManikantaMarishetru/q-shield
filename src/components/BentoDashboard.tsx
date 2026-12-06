"use client";

import { motion } from "motion/react";
import type { AuditReport } from "@/lib/quantum-engine";
import { CryptographicVeil } from "./CryptographicVeil";
import { ScoreCell } from "./ScoreCell";
import { SweepMatrixCell } from "./SweepMatrixCell";
import { IntelligenceDrawer } from "./IntelligenceDrawer";
import { GridCrosshair } from "./GridCrosshair";

interface BentoDashboardProps {
  report: AuditReport | null;
}

export function BentoDashboard({ report }: BentoDashboardProps) {
  return (
    <motion.section
      key={report ? `report-${report.address}-${report.auditedAt}` : "standby"}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      aria-label={report ? "Bento Audit Dashboard" : "Terminal Standby"}
      className="border-b border-[#1F2229] bg-[#050608]"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="relative border-x border-[#1F2229]">
          <GridCrosshair position="bottom-left" />
          <GridCrosshair position="bottom-right" />

          {report ? (
            <>
              {/* 12-Column Seamless 1px-Divided Bento Grid (Cells A, B, C) */}
              <div className="grid grid-cols-1 gap-px bg-[#1F2229] lg:grid-cols-12">
                <div className="lg:col-span-4 flex">
                  <div className="flex w-full flex-col [&>*]:flex-1">
                    <CryptographicVeil report={report} />
                  </div>
                </div>
                <div className="lg:col-span-4 flex">
                  <div className="flex w-full flex-col [&>*]:flex-1">
                    <ScoreCell report={report} />
                  </div>
                </div>
                <div className="lg:col-span-4 flex">
                  <div className="flex w-full flex-col [&>*]:flex-1">
                    <SweepMatrixCell report={report} />
                  </div>
                </div>
              </div>

              {/* Cell D (12 cols): Tabbed Intelligence Drawer */}
              <div className="relative border-t border-[#1F2229]">
                <GridCrosshair position="top-left" />
                <GridCrosshair position="top-right" />
                <IntelligenceDrawer report={report} />
              </div>
            </>
          ) : (
            <>
              {/* Compact Architectural Pre-Scan Telemetry Frame */}
              <div className="grid grid-cols-1 gap-px bg-[#1F2229] md:grid-cols-3">
                <div className="bg-[#0B0D11] p-5 sm:p-6">
                  <span className="micro-label">01 // SCRIPT INSPECTION</span>
                  <p className="mt-2.5 text-sm font-medium text-[#F5F5F7]">
                    P2TR vs. Hash-Committed Scripts
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    Detects whether an unspent locking script conceals the raw
                    public key behind SHA-256 + RIPEMD-160 or exposes it on
                    creation.
                  </p>
                </div>
                <div className="bg-[#0B0D11] p-5 sm:p-6">
                  <span className="micro-label">02 // REUSE DETECTION</span>
                  <p className="mt-2.5 text-sm font-medium text-[#F5F5F7]">
                    Outgoing Spend Telemetry
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    Audits confirmed and mempool spent outputs to catch
                    reused addresses whose public keys have already leaked.
                  </p>
                </div>
                <div className="bg-[#0B0D11] p-5 sm:p-6">
                  <span className="micro-label">03 // SWEEP MATRIX</span>
                  <p className="mt-2.5 text-sm font-medium text-[#F5F5F7]">
                    Live UTXO Migration Costing
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    Sizes virtual bytes across active UTXOs and prices economy
                    vs. priority sweeps into a fresh bc1q output.
                  </p>
                </div>
              </div>

              <div className="relative border-t border-[#1F2229]">
                <GridCrosshair position="top-left" />
                <GridCrosshair position="top-right" />
                <IntelligenceDrawer report={null} />
              </div>
            </>
          )}
        </div>
      </div>
    </motion.section>
  );
}
