import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyScriptType,
  estimateSweepVbytes,
  evaluateQuantumExposure,
  type MempoolAddressStats,
  type RecommendedFees,
} from "../quantum-engine.ts";

const ZERO_STATS: MempoolAddressStats = {
  funded_txo_count: 0,
  funded_txo_sum: 0,
  spent_txo_count: 0,
  spent_txo_sum: 0,
  tx_count: 0,
};

const SAMPLE_FEES: RecommendedFees = {
  fastestFee: 18,
  halfHourFee: 14,
  hourFee: 10,
  economyFee: 6,
  minimumFee: 1,
};

test("classifyScriptType distinguishes P2TR, SegWit, P2SH, and P2PKH", () => {
  assert.equal(
    classifyScriptType({ isvalid: true, iswitness: true, witness_version: 1, isscript: true }),
    "P2TR (Taproot)"
  );
  assert.equal(
    classifyScriptType({ isvalid: true, iswitness: true, witness_version: 0, isscript: false }),
    "P2WPKH / P2WSH (Native SegWit)"
  );
  assert.equal(
    classifyScriptType({ isvalid: true, iswitness: false, isscript: true }),
    "P2SH (Script Hash)"
  );
  assert.equal(
    classifyScriptType({ isvalid: true, iswitness: false, isscript: false }),
    "P2PKH (Legacy)"
  );
});

test("evaluateQuantumExposure classifies SHIELDED correctly", () => {
  const report = evaluateQuantumExposure({
    address: "bc1qexample",
    scriptType: "P2WPKH / P2WSH (Native SegWit)",
    chainStats: {
      funded_txo_count: 2,
      funded_txo_sum: 150_000_000,
      spent_txo_count: 0,
      spent_txo_sum: 0,
      tx_count: 2,
    },
    mempoolStats: ZERO_STATS,
    utxoCount: 2,
    utxoSource: "live",
    fees: SAMPLE_FEES,
    btcUsdPrice: 100_000,
    auditedAt: "2026-12-06T00:00:00.000Z",
  });

  assert.equal(report.classification, "SHIELDED");
  assert.equal(report.score, 85);
  assert.equal(report.badge, "Hash-Shielded");
  assert.equal(report.metrics.totalBalanceSats, 150_000_000);
  assert.equal(report.metrics.balanceBtc, 1.5);
  assert.equal(report.metrics.balanceUsd, 150_000);
  assert.equal(report.sweep.vbytes, estimateSweepVbytes(2)); // ceil(10.5 + 136 + 31) = 178
  assert.equal(report.sweep.vbytes, 178);
  assert.equal(report.sweep.economy.sats, 178 * 6);
  assert.equal(report.sweep.priority.sats, 178 * 18);
  assert.equal(report.actionPlan.length, 3);
});

test("evaluateQuantumExposure classifies EXPOSED_TAPROOT even with zero outgoing spends", () => {
  const report = evaluateQuantumExposure({
    address: "bc1pexample",
    scriptType: "P2TR (Taproot)",
    chainStats: {
      funded_txo_count: 1,
      funded_txo_sum: 50_000_000,
      spent_txo_count: 0,
      spent_txo_sum: 0,
      tx_count: 1,
    },
    mempoolStats: ZERO_STATS,
    utxoCount: 1,
    utxoSource: "live",
    fees: SAMPLE_FEES,
    btcUsdPrice: null,
  });

  assert.equal(report.classification, "EXPOSED_TAPROOT");
  assert.equal(report.score, 25);
  assert.equal(report.badge, "Public Key Exposed");
  assert.equal(report.metrics.balanceUsd, null);
  assert.equal(report.sweep.economy.usd, null);
  assert.equal(report.sweep.vbytes, 110); // ceil(10.5 + 68 + 31) = 110
});

test("evaluateQuantumExposure classifies EXPOSED_REUSED when outgoing spends > 0", () => {
  const report = evaluateQuantumExposure({
    address: "1example",
    scriptType: "P2PKH (Legacy)",
    chainStats: {
      funded_txo_count: 3,
      funded_txo_sum: 30_000_000,
      spent_txo_count: 2,
      spent_txo_sum: 20_000_000,
      tx_count: 4,
    },
    mempoolStats: ZERO_STATS,
    utxoCount: 1,
    utxoSource: "derived",
    fees: SAMPLE_FEES,
    btcUsdPrice: 90_000,
  });

  assert.equal(report.classification, "EXPOSED_REUSED");
  assert.equal(report.score, 20);
  assert.equal(report.badge, "Public Key Exposed");
  assert.equal(report.metrics.totalBalanceSats, 10_000_000);
  assert.equal(report.metrics.spentCount, 2);
});

test("evaluateQuantumExposure classifies NO_FUNDS and emits historical advisory when spent > 0", () => {
  const report = evaluateQuantumExposure({
    address: "bc1qspent",
    scriptType: "P2WPKH / P2WSH (Native SegWit)",
    chainStats: {
      funded_txo_count: 1,
      funded_txo_sum: 100_000,
      spent_txo_count: 1,
      spent_txo_sum: 100_000,
      tx_count: 2,
    },
    mempoolStats: ZERO_STATS,
    utxoCount: 0,
    utxoSource: "live",
    fees: SAMPLE_FEES,
    btcUsdPrice: 90_000,
  });

  assert.equal(report.classification, "NO_FUNDS");
  assert.equal(report.score, 100);
  assert.equal(report.badge, "Zero Balance");
  assert.equal(
    report.historicalExposureAdvisory,
    "Historical public key exposure detected. Do not deposit new funds to this address."
  );
  assert.equal(report.sweep.vbytes, 110); // min 1 input assumed
});
