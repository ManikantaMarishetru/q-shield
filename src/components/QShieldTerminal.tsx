"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import type { AuditReport } from "@/lib/quantum-engine";
import { TelemetryStrip } from "./TelemetryStrip";
import { CommandHeader } from "./CommandHeader";
import { ScanSequence } from "./ScanSequence";
import { BentoDashboard } from "./BentoDashboard";
import { Footer } from "./Footer";

const MIN_SCAN_DURATION_MS = 950;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function QShieldTerminal() {
  const [addressInput, setAddressInput] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanTarget, setScanTarget] = useState("");
  const [activeTargetId, setActiveTargetId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);

  async function handleExecute(rawAddress: string, targetId?: string) {
    if (scanning) return;
    const trimmed = rawAddress.trim();

    if (targetId) {
      setAddressInput(trimmed);
    }

    if (!trimmed) {
      setError("Enter a Bitcoin mainnet address to execute an audit.");
      return;
    }

    setError(null);
    setScanTarget(trimmed);
    setActiveTargetId(targetId ?? null);
    setScanning(true);

    try {
      const [response] = await Promise.all([
        fetch("/api/audit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: trimmed }),
        }),
        sleep(MIN_SCAN_DURATION_MS),
      ]);

      let payload: (AuditReport & { error?: string }) | null = null;
      try {
        payload = (await response.json()) as AuditReport & {
          error?: string;
        };
      } catch {
        payload = null;
      }

      if (!response.ok || !payload) {
        setReport(null);
        setError(
          payload?.error ||
            (response.status === 429
              ? "Too many audits from this network. Please wait a few seconds and try again."
              : response.status === 502 || response.status === 504
                ? "Public blockchain node timed out. Please retry in a few seconds."
                : "Audit request could not be completed. Verify the address and retry.")
        );
        return;
      }

      setReport(payload);
    } catch {
      setReport(null);
      setError(
        "Network error reaching the audit endpoint. Verify connection and retry."
      );
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#050608] text-[#F5F5F7]">
      <TelemetryStrip />

      <main className="flex flex-1 flex-col">
        <CommandHeader
          addressInput={addressInput}
          onAddressChange={setAddressInput}
          onExecute={handleExecute}
          loading={scanning}
          activeTargetId={activeTargetId}
          error={error}
          onClearError={() => setError(null)}
        />

        <AnimatePresence mode="wait">
          {scanning ? (
            <ScanSequence key="scan-active" targetAddress={scanTarget} />
          ) : (
            <BentoDashboard key="bento-ready" report={report} />
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
