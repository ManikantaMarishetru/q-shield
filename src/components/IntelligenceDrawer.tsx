"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Terminal } from "lucide-react";
import type { AuditReport } from "@/lib/quantum-engine";

interface IntelligenceDrawerProps {
  report: AuditReport | null;
}

type DrawerTab = "remediation" | "radar" | "pro";

const TABS: { id: DrawerTab; code: string; label: string }[] = [
  { id: "remediation", code: "01", label: "Remediation Protocol" },
  { id: "radar", code: "02", label: "Bitcoin PQ Upgrade Radar" },
  { id: "pro", code: "03", label: "Q-Shield Pro (xpub & PSBT)" },
];

const PQ_TIMELINE = [
  {
    code: "BIP-360",
    title: "Pay-to-Merkle-Root",
    status: "Draft",
    tone: "#F7931A",
    detail:
      "Removes vulnerable Taproot key-path spends so unspent outputs commit strictly to script trees without raw public key exposure.",
  },
  {
    code: "BIP-361",
    title: "Legacy Migration",
    status: "Draft",
    tone: "#F7931A",
    detail:
      "Formal framework governing the transition of legacy ECDSA/Schnorr outputs into quantum-resistant verification regimes.",
  },
  {
    code: "CORE DEV TARGET",
    title: "Post-Quantum Signature Drafts",
    status: "Jan 2027",
    tone: "#F5F5F7",
    detail:
      "Nine Bitcoin protocol developers targeting formal post-quantum signature standardization and migration readiness milestones.",
  },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function IntelligenceDrawer({ report }: IntelligenceDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("remediation");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  async function handleProSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError("Enter an email address to request access.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError("Invalid email format.");
      return;
    }

    setEmailError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      let payload: { ok?: boolean; email?: string; error?: string } | null =
        null;
      try {
        payload = (await response.json()) as {
          ok?: boolean;
          email?: string;
          error?: string;
        };
      } catch {
        payload = null;
      }

      if (!response.ok || !payload?.ok) {
        setEmailError(
          payload?.error ||
            "Unable to record waitlist request. Please retry shortly."
        );
        return;
      }

      setSubmittedEmail(payload.email ?? trimmed);
      setEmail("");
    } catch {
      setEmailError("Network error submitting request. Please retry shortly.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-[#0B0D11]">
      {/* Tab Bar with Motion layoutId Active Underline */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2229] bg-[#050608] px-4 sm:px-6">
        <div
          role="tablist"
          aria-label="Intelligence Drawer"
          className="flex flex-wrap items-center gap-1 sm:gap-4"
        >
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`relative cursor-pointer px-2.5 py-3.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  isSelected
                    ? "text-[#F5F5F7]"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <span className="mr-1.5 text-[#F7931A]">{tab.code}</span>
                <span>{tab.label}</span>
                {isSelected && (
                  <motion.span
                    layoutId="intel-tab-underline"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#F7931A]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500 lg:inline">
          CELL D // INTELLIGENCE DRAWER
        </span>
      </div>

      {/* Tab Panels */}
      <div className="min-h-[196px]">
        <AnimatePresence mode="wait">
          {activeTab === "remediation" && (
            <motion.div
              key="tab-remediation"
              role="tabpanel"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              {report ? (
                <div className="grid grid-cols-1 divide-y divide-[#1F2229] md:grid-cols-3 md:divide-x md:divide-y-0">
                  {report.actionPlan.map((step) => (
                    <div key={step.step} className="p-5 sm:p-6">
                      <div className="flex items-center gap-2.5">
                        <span className="tabular-nums-mono border border-[#1F2229] bg-[#050608] px-1.5 py-0.5 text-[10px] font-semibold text-[#F7931A]">
                          0{step.step}
                        </span>
                        <h3 className="text-sm font-medium text-[#F5F5F7]">
                          {step.title}
                        </h3>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                        {step.detail}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-[#F7931A]" />
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#F5F5F7]">
                        STANDBY // NO ACTIVE ADDRESS TARGET
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        Execute an address audit or select a Quick Inspect
                        preset above to generate a deterministic 3-step
                        remediation protocol.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                    PRESS ⌘K OR / TO INPUT
                  </span>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "radar" && (
            <motion.div
              key="tab-radar"
              role="tabpanel"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="p-5 sm:p-6"
            >
              <div className="relative grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-0">
                {/* Horizontal Timeline Rail on Desktop */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[11px] right-6 left-6 hidden h-[1px] bg-[#1F2229] md:block"
                />

                {PQ_TIMELINE.map((node, idx) => (
                  <div
                    key={node.code}
                    className={`relative flex flex-col justify-between ${
                      idx > 0 ? "md:pl-6" : ""
                    } ${idx < PQ_TIMELINE.length - 1 ? "md:pr-6" : ""}`}
                  >
                    <div>
                      <div className="relative z-10 flex items-center justify-between gap-2 bg-[#0B0D11] pr-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 border bg-[#050608]"
                            style={{ borderColor: node.tone }}
                          />
                          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                            {node.code}
                          </span>
                        </div>
                        <span
                          className="border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]"
                          style={{
                            borderColor: `${node.tone}55`,
                            color: node.tone,
                            backgroundColor: "#050608",
                          }}
                        >
                          {node.status}
                        </span>
                      </div>

                      <h3 className="mt-4 text-sm font-medium text-[#F5F5F7]">
                        {node.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                        {node.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "pro" && (
            <motion.div
              key="tab-pro"
              role="tabpanel"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="grid grid-cols-1 divide-y divide-[#1F2229] lg:grid-cols-12 lg:divide-x lg:divide-y-0"
            >
              <div className="p-5 sm:p-6 lg:col-span-7">
                <span className="micro-label">
                  INSTITUTIONAL &amp; SELF-CUSTODY MODULES
                </span>
                <h3 className="mt-2 text-base font-medium text-[#F5F5F7]">
                  Client-Side xpub Descriptor Audits &amp; Unsigned PSBT Sweeps
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="border border-[#1F2229] bg-[#050608] p-3.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#F7931A]">
                      HOLDER PRO
                    </span>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                      Local browser xpub/zpub derivation scans with zero
                      server key visibility and unsigned PSBT consolidation into
                      fresh bc1q custody.
                    </p>
                  </div>
                  <div className="border border-[#1F2229] bg-[#050608] p-3.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#00D084]">
                      TREASURY DESK
                    </span>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                      Signed PDF fiduciary compliance attestations, multi-quorum
                      vault tracking, and automated UTXO exposure telemetry.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center p-5 sm:p-6 lg:col-span-5">
                <span className="micro-label">REQUEST CREDENTIALS</span>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Register for onboarding when xpub and PSBT workspace access
                  opens.
                </p>

                {submittedEmail ? (
                  <div
                    role="status"
                    className="mt-4 flex items-center gap-2.5 rounded-sm border border-[#00D084]/45 bg-[#00D084]/10 px-3.5 py-2.5 font-mono text-xs text-[#F5F5F7]"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#00D084]" />
                    <span>
                      ACCESS REQUEST LOGGED:{" "}
                      <span className="text-[#00D084]">{submittedEmail}</span>
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleProSubmit}
                    noValidate
                    className="mt-4 space-y-2"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <label htmlFor="pro-email-input" className="sr-only">
                        Institutional email address
                      </label>
                      <input
                        id="pro-email-input"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (emailError) setEmailError(null);
                        }}
                        placeholder="desk@familyoffice.ch"
                        className="tabular-nums-mono h-10 flex-1 rounded-sm border border-[#1F2229] bg-[#050608] px-3 text-xs text-[#F5F5F7] placeholder-zinc-600 outline-none transition-colors focus:border-[#F7931A]"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="h-10 shrink-0 cursor-pointer rounded-sm bg-[#F7931A] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#050608] transition-colors hover:bg-[#ff9f2e] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submitting ? "SAVING..." : "REQUEST ACCESS"}
                      </button>
                    </div>
                    {emailError && (
                      <p
                        role="alert"
                        className="font-mono text-[11px] text-[#FF3B30]"
                      >
                        {emailError}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
