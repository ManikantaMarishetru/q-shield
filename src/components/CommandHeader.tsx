"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { motion } from "motion/react";
import { AlertTriangle, ArrowRight, X } from "lucide-react";
import { GridCrosshair } from "./GridCrosshair";

export interface QuickInspectTarget {
  id: string;
  label: string;
  tag: string;
  address: string;
}

export const QUICK_INSPECT_TARGETS: QuickInspectTarget[] = [
  {
    id: "01",
    label: "Exposed Reused",
    tag: "P2WPKH REUSE",
    address: "bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97",
  },
  {
    id: "02",
    label: "Taproot (bc1p)",
    tag: "SCHNORR KEY-PATH",
    address: "bc1pgg0vcjy3htddlp6jsr988czuyet8atv7aw5uj7rxjx7xj8dr736sa88ppc",
  },
  {
    id: "03",
    label: "Shielded (bc1q)",
    tag: "UNSPENT HASH",
    address: "bc1q8cmfc5zet26vrdjec50w3xj4atudr93qpyr0xl",
  },
];

interface CommandHeaderProps {
  addressInput: string;
  onAddressChange: (value: string) => void;
  onExecute: (address: string, targetId?: string) => void;
  loading: boolean;
  activeTargetId: string | null;
  error: string | null;
  onClearError: () => void;
}

function truncateMiddle(addr: string): string {
  if (addr.length <= 22) return addr;
  return `${addr.slice(0, 10)}...${addr.slice(-8)}`;
}

export function CommandHeader({
  addressInput,
  onAddressChange,
  onExecute,
  loading,
  activeTargetId,
  error,
  onClearError,
}: CommandHeaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      if (!isEditable && event.key === "/") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onExecute(addressInput);
  }

  return (
    <section
      aria-label="Command Terminal"
      className="relative border-b border-[#1F2229] bg-[#050608]"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="relative grid grid-cols-1 border-x border-[#1F2229] lg:grid-cols-12">
          <GridCrosshair position="bottom-left" />
          <GridCrosshair position="bottom-right" />

          {/* Left 60% (7 cols): Brand, Editorial Headline & Command Bar */}
          <div className="relative flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <path
                      d="M12 2.5L4.5 5.6V11.4C4.5 16.35 7.7 20.85 12 22.25C16.3 20.85 19.5 16.35 19.5 11.4V5.6L12 2.5Z"
                      stroke="#F5F5F7"
                      strokeWidth="1.5"
                      strokeLinejoin="miter"
                    />
                    <path
                      d="M12 7L8.5 8.5V11.4C8.5 13.9 10 16.2 12 17.1C14 16.2 15.5 13.9 15.5 11.4V8.5L12 7Z"
                      stroke="#F7931A"
                      strokeWidth="1.4"
                      strokeLinejoin="miter"
                    />
                  </svg>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#F5F5F7]">
                    Q-SHIELD
                  </span>
                  <span className="border border-[#1F2229] bg-[#0B0D11] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                    V1.0
                  </span>
                </div>

                <span className="micro-label">
                  NODE // MEMPOOL.SPACE MAINNET
                </span>
              </div>

              <h1 className="mt-6 text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl sm:leading-[1.08]">
                Bitcoin Quantum Exposure Terminal
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-400">
                Inspect public key visibility, script hash protection, and
                full-UTXO sweep costs directly against Bitcoin mainnet.
              </p>
            </div>

            <div className="mt-7">
              <form onSubmit={handleFormSubmit} noValidate>
                <label htmlFor="terminal-address-input" className="sr-only">
                  Bitcoin mainnet address
                </label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                  <div className="group relative flex flex-1 items-center rounded-sm border border-[#1F2229] bg-[#0B0D11] transition-colors focus-within:border-[#F7931A]">
                    <span
                      aria-hidden="true"
                      className="flex shrink-0 items-center gap-1 pl-3 font-mono text-xs text-[#F7931A]"
                    >
                      <span>&gt;</span>
                      {addressInput.length === 0 && (
                        <span className="animate-terminal-cursor inline-block h-3.5 w-[6px] bg-[#F7931A]" />
                      )}
                    </span>

                    <input
                      ref={inputRef}
                      id="terminal-address-input"
                      type="text"
                      value={addressInput}
                      onChange={(e) => {
                        onAddressChange(e.target.value);
                        if (error) onClearError();
                      }}
                      placeholder="Enter mainnet address (bc1q..., bc1p..., 3..., 1...)"
                      spellCheck={false}
                      autoComplete="off"
                      autoCapitalize="none"
                      className="tabular-nums-mono h-11 w-full bg-transparent px-2.5 text-xs text-[#F5F5F7] placeholder-zinc-600 outline-none sm:text-sm"
                    />

                    <div className="flex shrink-0 items-center gap-1.5 pr-2.5">
                      {addressInput.length > 0 && (
                        <button
                          type="button"
                          aria-label="Clear address input"
                          onClick={() => {
                            onAddressChange("");
                            onClearError();
                            inputRef.current?.focus();
                          }}
                          className="rounded-sm p-1 text-zinc-500 transition-colors hover:text-[#F5F5F7]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <kbd className="hidden items-center gap-1 rounded-sm border border-[#1F2229] bg-[#050608] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline-flex">
                        ⌘K / /
                      </kbd>
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={loading}
                    whileTap={{ scale: 0.985 }}
                    className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm bg-[#F7931A] px-5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#050608] transition-colors hover:bg-[#ff9f2e] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{loading ? "SCANNING..." : "EXECUTE AUDIT"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </form>

              {error && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 flex items-start gap-2.5 rounded-sm border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-3.5 py-2.5 font-mono text-xs text-[#F5F5F7]"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF3B30]" />
                  <span>{error}</span>
                </motion.div>
              )}
            </div>
          </div>

          {/* Right 40% (5 cols): Quick Inspect Interactive Terminal Rows */}
          <div className="flex flex-col border-t border-[#1F2229] bg-[#0B0D11] lg:col-span-5 lg:border-t-0 lg:border-l">
            <div className="flex items-center justify-between border-b border-[#1F2229] px-5 py-3">
              <span className="micro-label">
                QUICK INSPECT // LIVE MAINNET TARGETS
              </span>
              <span className="font-mono text-[10px] text-zinc-500">
                03 PRESETS
              </span>
            </div>

            <div className="flex flex-1 flex-col divide-y divide-[#1F2229]">
              {QUICK_INSPECT_TARGETS.map((item) => {
                const isActive = activeTargetId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={loading}
                    onClick={() => onExecute(item.address, item.id)}
                    className={`group relative flex flex-1 cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      isActive
                        ? "bg-[#11141B]"
                        : "bg-[#0B0D11] hover:bg-[#10131A]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="quick-inspect-active"
                        className="absolute inset-y-0 left-0 w-[2px] bg-[#F7931A]"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5">
                        <span className="tabular-nums-mono text-[10px] text-[#F7931A]">
                          {item.id}
                        </span>
                        <span className="text-sm font-medium text-[#F5F5F7]">
                          {item.label}
                        </span>
                        <span className="hidden border border-[#1F2229] bg-[#050608] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-zinc-400 sm:inline-block">
                          {item.tag}
                        </span>
                      </div>
                      <p className="tabular-nums-mono mt-1 truncate text-xs text-zinc-500 group-hover:text-zinc-300">
                        {truncateMiddle(item.address)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100 sm:inline">
                        INSPECT
                      </span>
                      <ArrowRight className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#F7931A]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
