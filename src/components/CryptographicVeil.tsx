"use client";

import { motion } from "motion/react";
import type { AuditReport } from "@/lib/quantum-engine";

interface CryptographicVeilProps {
  report: AuditReport;
}

export function CryptographicVeil({ report }: CryptographicVeilProps) {
  const isShielded = report.classification === "SHIELDED";
  const isNoFunds = report.classification === "NO_FUNDS";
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

  const primitiveLabel =
    report.scriptType === "P2TR (Taproot)"
      ? "SCHNORR KEY-PATH (RAW PUBKEY)"
      : "SHA-256 / RIPEMD-160 HASH VEIL";

  const statusTag = isShielded
    ? "VEIL INTACT"
    : isExposed
      ? "VEIL BREACHED"
      : "UNFUNDED";

  return (
    <div className="flex flex-col justify-between bg-[#0B0D11] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="micro-label">CELL A // CRYPTOGRAPHIC VEIL</span>
        <span
          className="border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]"
          style={{
            borderColor: `${accent}55`,
            color: accent,
            backgroundColor: `${accent}12`,
          }}
        >
          {statusTag}
        </span>
      </div>

      {/* Technical SVG Schematic */}
      <div className="my-4 border border-[#1F2229] bg-[#050608] p-3">
        <svg
          viewBox="0 0 360 190"
          className="h-auto w-full"
          role="img"
          aria-label={
            isShielded
              ? "Cryptographic hash barrier shielding the secp256k1 public key node"
              : isExposed
                ? "Fractured barrier exposing the public key node to quantum key recovery"
                : "Unfunded address schematic"
          }
        >
          <defs>
            <pattern
              id="veil-grid"
              width="18"
              height="18"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 18 0 L 0 0 0 18"
                fill="none"
                stroke="#1F2229"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>

          <rect width="360" height="190" fill="url(#veil-grid)" opacity="0.65" />

          {/* Left Quantum Wave Emitter */}
          <text
            x="10"
            y="22"
            fill="#71717A"
            fontSize="7.5"
            fontFamily="monospace"
            letterSpacing="1.1"
          >
            Q-VECTOR
          </text>
          <circle cx="32" cy="95" r="4" fill={isExposed ? "#FF3B30" : "#F7931A"} />

          {/* Propagating Wave Arcs */}
          {[0, 1, 2].map((i) => (
            <motion.path
              key={`wave-${i}`}
              d="M 46 65 Q 64 95 46 125"
              fill="none"
              stroke={isExposed ? "#FF3B30" : isShielded ? "#F7931A" : "#52525B"}
              strokeWidth="1.5"
              initial={{ x: 0, opacity: 0.9 }}
              animate={
                isNoFunds
                  ? { opacity: 0.25 }
                  : {
                      x: isExposed ? [0, 195] : [0, 96],
                      opacity: [0.85, 0],
                    }
              }
              transition={{
                duration: isExposed ? 1.55 : 1.75,
                delay: i * 0.48,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
          ))}

          {/* Center Barrier: Intact Hash Lattice vs Fractured Exposed Gap */}
          <text
            x="164"
            y="22"
            textAnchor="middle"
            fill={accent}
            fontSize="7.5"
            fontFamily="monospace"
            letterSpacing="1.0"
          >
            {isShielded
              ? "SHA-256 / RIPEMD-160"
              : isExposed
                ? "NO HASH BARRIER"
                : "HASH SCRIPT LOCK"}
          </text>

          {isShielded ? (
            <g>
              {/* Solid Emerald Lattice Barrier */}
              <motion.line
                x1="164"
                y1="38"
                x2="164"
                y2="162"
                stroke="#00D084"
                strokeWidth="2.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
              />
              <line
                x1="154"
                y1="44"
                x2="154"
                y2="156"
                stroke="#00D084"
                strokeWidth="1"
                strokeDasharray="3 4"
                opacity="0.6"
              />
              {[52, 74, 96, 118, 140].map((cy, idx) => (
                <motion.rect
                  key={cy}
                  x="160"
                  y={cy - 3}
                  width="8"
                  height="6"
                  fill="#050608"
                  stroke="#00D084"
                  strokeWidth="1.2"
                  animate={{ opacity: [0.55, 1, 0.55] }}
                  transition={{
                    duration: 1.8,
                    delay: idx * 0.15,
                    repeat: Infinity,
                  }}
                />
              ))}
              {/* Deflection Line */}
              <path
                d="M 146 72 L 154 95 L 146 118"
                fill="none"
                stroke="#00D084"
                strokeWidth="1.2"
                opacity="0.7"
              />
            </g>
          ) : isExposed ? (
            <g>
              {/* Fractured Crimson Barrier with Open Center Breach */}
              <line
                x1="164"
                y1="38"
                x2="164"
                y2="70"
                stroke="#FF3B30"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <line
                x1="164"
                y1="120"
                x2="164"
                y2="162"
                stroke="#FF3B30"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <line
                x1="156"
                y1="70"
                x2="172"
                y2="78"
                stroke="#FF3B30"
                strokeWidth="1.5"
              />
              <line
                x1="172"
                y1="112"
                x2="156"
                y2="120"
                stroke="#FF3B30"
                strokeWidth="1.5"
              />
              {/* Exposed Trajectory Arrow */}
              <motion.line
                x1="60"
                y1="95"
                x2="256"
                y2="95"
                stroke="#FF3B30"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                animate={{ strokeDashoffset: [0, -16] }}
                transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
              />
            </g>
          ) : (
            <line
              x1="164"
              y1="42"
              x2="164"
              y2="158"
              stroke={accent}
              strokeWidth="1.5"
              strokeDasharray="3 5"
              opacity="0.75"
            />
          )}

          {/* Right Key Node: secp256k1 */}
          <text
            x="284"
            y="22"
            textAnchor="middle"
            fill="#71717A"
            fontSize="7.5"
            fontFamily="monospace"
            letterSpacing="1.1"
          >
            SECP256K1 NODE
          </text>

          <motion.circle
            cx="284"
            cy="95"
            r="32"
            fill="none"
            stroke={accent}
            strokeWidth="1.2"
            strokeDasharray={isExposed ? "4 3" : "none"}
            animate={
              isExposed
                ? { scale: [1, 1.09, 1], opacity: [0.95, 0.45, 0.95] }
                : { opacity: 0.7 }
            }
            transition={{ duration: 1.4, repeat: Infinity }}
          />
          <circle
            cx="284"
            cy="95"
            r="20"
            fill="#0B0D11"
            stroke={accent}
            strokeWidth="1.6"
          />
          <text
            x="284"
            y="98"
            textAnchor="middle"
            fill="#F5F5F7"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="600"
          >
            {isNoFunds ? "0 SAT" : isExposed ? "PUBKEY" : "HASHED"}
          </text>

          <text
            x="284"
            y="148"
            textAnchor="middle"
            fill={accent}
            fontSize="8.5"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            {isShielded
              ? "KEY CONCEALED"
              : isExposed
                ? "KEY EXPOSED"
                : "NO FUNDS AT RISK"}
          </text>
        </svg>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#1F2229] pt-3 font-mono text-[10px] uppercase tracking-[0.12em]">
        <span className="text-zinc-500">PRIMITIVE</span>
        <span className="truncate text-[#F5F5F7]">{primitiveLabel}</span>
      </div>
    </div>
  );
}
