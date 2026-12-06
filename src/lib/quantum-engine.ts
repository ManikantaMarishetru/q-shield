export type ScriptType =
  | "P2TR (Taproot)"
  | "P2WPKH / P2WSH (Native SegWit)"
  | "P2SH (Script Hash)"
  | "P2PKH (Legacy)";

export type RiskClassification =
  | "NO_FUNDS"
  | "EXPOSED_TAPROOT"
  | "EXPOSED_REUSED"
  | "SHIELDED";

export type RiskTone = "emerald" | "amber" | "crimson";

export interface MempoolAddressStats {
  funded_txo_count: number;
  funded_txo_sum: number;
  spent_txo_count: number;
  spent_txo_sum: number;
  tx_count: number;
}

export interface RecommendedFees {
  fastestFee: number;
  halfHourFee: number;
  hourFee: number;
  economyFee: number;
  minimumFee?: number;
}

export interface ValidateAddressResponse {
  isvalid: boolean;
  address?: string;
  scriptPubKey?: string;
  isscript?: boolean;
  iswitness?: boolean;
  witness_version?: number;
  witness_program?: string;
}

export interface ActionStep {
  step: number;
  title: string;
  detail: string;
}

export interface SweepCostOption {
  satPerVb: number | null;
  sats: number | null;
  usd: number | null;
}

export interface SweepEstimate {
  vbytes: number;
  inputCountAssumed: number;
  economy: SweepCostOption;
  priority: SweepCostOption;
}

export interface AuditMetrics {
  confirmedBalanceSats: number;
  pendingBalanceSats: number;
  totalBalanceSats: number;
  balanceBtc: number;
  balanceUsd: number | null;
  spentCount: number;
  txCount: number;
  utxoCount: number;
  utxoSource: "live" | "derived";
}

export interface QuantumAuditInput {
  address: string;
  scriptType: ScriptType;
  chainStats: MempoolAddressStats;
  mempoolStats: MempoolAddressStats;
  utxoCount: number;
  utxoSource: "live" | "derived";
  fees: RecommendedFees | null;
  btcUsdPrice: number | null;
  auditedAt?: string;
}

export interface AuditReport {
  address: string;
  scriptType: ScriptType;
  classification: RiskClassification;
  score: number;
  badge: string;
  tone: RiskTone;
  lockStatus: "Covered (Hash-Shielded)" | "Uncovered (Key-Exposed)" | "Unfunded";
  verdict: string;
  historicalExposureAdvisory: string | null;
  metrics: AuditMetrics;
  sweep: SweepEstimate;
  fees: RecommendedFees | null;
  btcUsdPrice: number | null;
  actionPlan: ActionStep[];
  auditedAt: string;
}

const SATS_PER_BTC = 100_000_000;

/**
 * Classifies a validated Bitcoin mainnet address into its exact script format.
 */
export function classifyScriptType(validation: ValidateAddressResponse): ScriptType {
  const isWitness = validation.iswitness === true;
  const isScript = validation.isscript === true;

  if (isWitness && validation.witness_version === 1) {
    return "P2TR (Taproot)";
  }
  if (isWitness && validation.witness_version === 0) {
    return "P2WPKH / P2WSH (Native SegWit)";
  }
  if (isScript && !isWitness) {
    return "P2SH (Script Hash)";
  }
  return "P2PKH (Legacy)";
}

/**
 * Estimates virtual bytes for sweeping all active UTXOs to a single Native SegWit (bc1q) output.
 */
export function estimateSweepVbytes(utxoCount: number): number {
  const effectiveInputs = Math.max(1, Math.floor(utxoCount));
  return Math.ceil(10.5 + effectiveInputs * 68 + 31);
}

function satsToUsd(sats: number, btcUsdPrice: number | null): number | null {
  if (btcUsdPrice === null || !Number.isFinite(btcUsdPrice) || btcUsdPrice <= 0) {
    return null;
  }
  return (sats / SATS_PER_BTC) * btcUsdPrice;
}

function buildSweepOption(
  vbytes: number,
  satPerVb: number | undefined,
  btcUsdPrice: number | null
): SweepCostOption {
  if (typeof satPerVb !== "number" || !Number.isFinite(satPerVb) || satPerVb < 0) {
    return { satPerVb: null, sats: null, usd: null };
  }
  const sats = Math.ceil(vbytes * satPerVb);
  return {
    satPerVb,
    sats,
    usd: satsToUsd(sats, btcUsdPrice),
  };
}

function buildActionPlan(
  classification: RiskClassification,
  scriptType: ScriptType,
  spentCount: number,
  utxoCount: number
): ActionStep[] {
  switch (classification) {
    case "NO_FUNDS":
      if (spentCount > 0) {
        return [
          {
            step: 1,
            title: "Retire Exposed Address",
            detail:
              "Mark this address as permanently retired in your custody ledger. Prior outgoing spends have already published its public key on-chain.",
          },
          {
            step: 2,
            title: "Rotate Receiving Policy",
            detail:
              "Generate a fresh, single-use Native SegWit (bc1q) address from your hardware signer or multi-sig policy for any future inflows.",
          },
          {
            step: 3,
            title: "Audit Related Derivation Paths",
            detail:
              "Review neighboring addresses in your wallet descriptor or xpub to ensure no funded UTXOs sit on previously spent keys.",
          },
        ];
      }
      return [
        {
          step: 1,
          title: "Confirm Address Origin",
          detail:
            "Verify that this address was derived directly from your verified hardware signer or institutional custody quorum before receiving capital.",
        },
        {
          step: 2,
          title: "Prefer Native SegWit (bc1q)",
          detail: `Current format is ${scriptType}. For long-term cold storage prior to BIP-360 activation, single-use P2WPKH or P2WSH outputs preserve hash shielding.`,
        },
        {
          step: 3,
          title: "Enforce Single-Use Hygiene",
          detail:
            "Never reuse an address after spending from it. Always route change and new deposits to unspent hash-shielded addresses.",
        },
      ];

    case "EXPOSED_TAPROOT":
      return [
        {
          step: 1,
          title: "Migrate Funds to Hash-Shielded Cold Storage",
          detail:
            "Taproot (P2TR) embeds a tweaked Schnorr public key directly in the output script. Sweep this balance to a fresh, single-use Native SegWit (bc1q) address.",
        },
        {
          step: 2,
          title: "Consolidate UTXOs During Low-Fee Windows",
          detail: `This address holds ${Math.max(1, utxoCount)} active UTXO(s). Execute a single consolidated sweep at the economy fee rate when time-sensitivity permits.`,
        },
        {
          step: 3,
          title: "Track Post-Quantum Taproot Proposals",
          detail:
            "Monitor BIP-360 (Pay-to-Merkle-Root) progression before adopting Taproot-class scripts for multi-year treasury custody.",
        },
      ];

    case "EXPOSED_REUSED":
      return [
        {
          step: 1,
          title: "Sweep Remaining Balance Immediately",
          detail: `This address has ${spentCount} outgoing spend(s), permanently exposing its public key on Bitcoin mainnet. Transfer the full balance to a fresh Native SegWit (bc1q) address.`,
        },
        {
          step: 2,
          title: "Retire Address From Incoming Whitelists",
          detail:
            "Remove this address from exchange withdrawal whitelists, counterparty settlement instructions, and automated treasury sweeps.",
        },
        {
          step: 3,
          title: "Adopt Strict Non-Reuse Controls",
          detail:
            "Ensure future custody workflows derive a new receiving address per deposit so unspent outputs remain protected behind a cryptographic hash.",
        },
      ];

    case "SHIELDED":
      return [
        {
          step: 1,
          title: "Maintain Non-Spend Cold Posture",
          detail: `Your public key remains concealed behind a cryptographic hash on ${scriptType}. Avoid any partial outgoing spends until you are ready to sweep the entire balance.`,
        },
        {
          step: 2,
          title: "Plan Full-Sweep Transitions Only",
          detail:
            "When spending from this address in the future, always send 100% of the UTXO value and route any change to a newly generated bc1q address.",
        },
        {
          step: 3,
          title: "Monitor Protocol Upgrade Milestones",
          detail:
            "Review BIP-360 and BIP-361 milestones periodically so your custody committee is prepared to migrate when post-quantum signature standards finalize.",
        },
      ];
  }
}

/**
 * Evaluates deterministic Bitcoin quantum exposure metrics, risk score, sweep costs, and action plan.
 */
export function evaluateQuantumExposure(input: QuantumAuditInput): AuditReport {
  const {
    address,
    scriptType,
    chainStats,
    mempoolStats,
    utxoCount,
    utxoSource,
    fees,
    btcUsdPrice,
    auditedAt = new Date().toISOString(),
  } = input;

  const confirmedBalanceSats = chainStats.funded_txo_sum - chainStats.spent_txo_sum;
  const pendingBalanceSats = mempoolStats.funded_txo_sum - mempoolStats.spent_txo_sum;
  const totalBalanceSats = confirmedBalanceSats + pendingBalanceSats;
  const spentCount = chainStats.spent_txo_count + mempoolStats.spent_txo_count;
  const txCount = chainStats.tx_count + mempoolStats.tx_count;

  let classification: RiskClassification;
  let score: number;
  let badge: string;
  let tone: RiskTone;
  let lockStatus: AuditReport["lockStatus"];
  let verdict: string;
  let historicalExposureAdvisory: string | null = null;

  if (totalBalanceSats === 0) {
    classification = "NO_FUNDS";
    score = 100;
    badge = "Zero Balance";
    tone = spentCount > 0 ? "amber" : "emerald";
    lockStatus = "Unfunded";
    verdict =
      "No funds currently reside at this address, so zero capital is exposed to quantum key-recovery attacks.";
    if (spentCount > 0) {
      historicalExposureAdvisory =
        "Historical public key exposure detected. Do not deposit new funds to this address.";
    }
  } else if (scriptType === "P2TR (Taproot)") {
    classification = "EXPOSED_TAPROOT";
    score = 25;
    badge = "Public Key Exposed";
    tone = "crimson";
    lockStatus = "Uncovered (Key-Exposed)";
    verdict =
      "Uncovered lock status: P2TR (Taproot) embeds the tweaked public key directly inside the output script on-chain without a hash veil, making it visible prior to spending.";
  } else if (spentCount > 0) {
    classification = "EXPOSED_REUSED";
    score = 20;
    badge = "Public Key Exposed";
    tone = "crimson";
    lockStatus = "Uncovered (Key-Exposed)";
    verdict = `Uncovered lock status: ${spentCount.toLocaleString("en-US")} prior outgoing spend(s) permanently revealed this address's raw public key on the blockchain while funds remain locked here.`;
  } else {
    classification = "SHIELDED";
    score = 85;
    badge = "Hash-Shielded";
    tone = "emerald";
    lockStatus = "Covered (Hash-Shielded)";
    verdict = `Covered lock status: Funds sit on an unspent ${scriptType} output with zero outgoing spends. The raw public key remains hidden behind a cryptographic hash until spent.`;
  }

  const effectiveUtxoCount = Math.max(0, utxoCount);
  const vbytes = estimateSweepVbytes(effectiveUtxoCount);

  const sweep: SweepEstimate = {
    vbytes,
    inputCountAssumed: Math.max(1, Math.floor(effectiveUtxoCount)),
    economy: buildSweepOption(vbytes, fees?.economyFee, btcUsdPrice),
    priority: buildSweepOption(vbytes, fees?.fastestFee, btcUsdPrice),
  };

  return {
    address,
    scriptType,
    classification,
    score,
    badge,
    tone,
    lockStatus,
    verdict,
    historicalExposureAdvisory,
    metrics: {
      confirmedBalanceSats,
      pendingBalanceSats,
      totalBalanceSats,
      balanceBtc: totalBalanceSats / SATS_PER_BTC,
      balanceUsd: satsToUsd(totalBalanceSats, btcUsdPrice),
      spentCount,
      txCount,
      utxoCount: effectiveUtxoCount,
      utxoSource,
    },
    sweep,
    fees,
    btcUsdPrice,
    actionPlan: buildActionPlan(classification, scriptType, spentCount, effectiveUtxoCount),
    auditedAt,
  };
}
