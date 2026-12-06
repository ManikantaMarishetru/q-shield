"use client";

import { motion } from "motion/react";

interface ScanSequenceProps {
  targetAddress: string;
}

const TELEMETRY_LINES = [
  "> VALIDATING MAINNET SCRIPTPUBKEY...",
  "> QUERYING MEMPOOL UTXO SET...",
  "> INSPECTING ECDSA / SCHNORR EXPOSURE...",
  "> COMPUTING SWEEP VBYTES & FEE MATRIX...",
];

export function ScanSequence({ targetAddress }: ScanSequenceProps) {
  return (
    <motion.section
      key="scan-sequence"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      aria-label="Cryptographic scan in progress"
      className="border-b border-[#1F2229] bg-[#050608]"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="relative overflow-hidden border-x border-[#1F2229] bg-[#0B0D11] px-5 py-12 sm:px-8 sm:py-16">
          {/* Technical Hairline Background Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(to right, #1F2229 1px, transparent 1px), linear-gradient(to bottom, #1F2229 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          {/* Sweeping Bitcoin Amber Laser Scanline */}
          <motion.div
            aria-hidden="true"
            initial={{ top: "0%" }}
            animate={{ top: ["0%", "100%", "0%"] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute right-0 left-0 z-10 h-[2px] bg-[#F7931A]"
            style={{
              boxShadow: "0 0 14px rgba(247, 147, 26, 0.55)",
            }}
          />

          <div className="relative z-20 mx-auto max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2229] pb-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#F7931A]">
                CRYPTOGRAPHIC SCAN SEQUENCE // ACTIVE
              </span>
              <span className="tabular-nums-mono truncate max-w-xs text-[11px] text-zinc-400">
                {targetAddress}
              </span>
            </div>

            <div className="mt-5 space-y-2.5 font-mono text-xs sm:text-sm">
              {TELEMETRY_LINES.map((line, index) => (
                <motion.div
                  key={line}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: index * 0.19,
                    duration: 0.22,
                    ease: "easeOut",
                  }}
                  className="flex items-center justify-between gap-4 border border-[#1F2229] bg-[#050608]/90 px-3.5 py-2.5"
                >
                  <span className="text-[#F5F5F7]">{line}</span>
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.19 + 0.14 }}
                    className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-[#F7931A]"
                  >
                    EXEC
                  </motion.span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
