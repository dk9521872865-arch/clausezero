/**
 * Lightweight Storage Adapter (Upstash Redis / Vercel KV REST API + safe memory fallback)
 * Stores ONLY billing metadata, expenses & anonymous aggregate counters — NEVER user documents.
 */
const STORE_KEY = "clausezero:admin:state:v1";

// Approximate FX rate for unified INR P&L reporting (override via USD_TO_INR env var)
const USD_TO_INR = Number(process.env.USD_TO_INR || 84);

function defaultState() {
  return {
    payments: [],
    expenses: [],
    analytics: {
      pageViews: 0,
      scansTotal: 0,
      piiRedactedEvents: 0,
      checkoutOpens: 0,
      byDocType: {},
      byRegion: { IN: 0, GLOBAL: 0 },
      daily: {}
    }
  };
}

let memoryState = defaultState();

function isKvConfigured() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return Boolean(url && token);
}

function getKvCreds() {
  return {
    url: (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/$/, ""),
    token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ""
  };
}

async function loadState() {
  if (!isKvConfigured()) {
    return memoryState;
  }
  const { url, token } = getKvCreds();
  const res = await fetch(`${url}/get/${encodeURIComponent(STORE_KEY)}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(`KV read failed: HTTP ${res.status}`);
  const data = await res.json();
  if (!data || !data.result) return defaultState();
  try {
    const parsed = typeof data.result === "string" ? JSON.parse(data.result) : data.result;
    return Object.assign(defaultState(), parsed, {
      analytics: Object.assign(defaultState().analytics, parsed.analytics || {})
    });
  } catch {
    return defaultState();
  }
}

async function saveState(state) {
  if (!isKvConfigured()) {
    memoryState = state;
    return true;
  }
  const { url, token } = getKvCreds();
  const res = await fetch(`${url}/set/${encodeURIComponent(STORE_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "text/plain"
    },
    body: JSON.stringify(state)
  });
  if (!res.ok) throw new Error(`KV write failed: HTTP ${res.status}`);
  return true;
}

function toInr(amountMajor, currency) {
  return currency === "USD" ? amountMajor * USD_TO_INR : amountMajor;
}

function computeSummary(state) {
  const captured = state.payments.filter((p) => p.status === "captured");
  const refunded = state.payments.filter((p) => p.status === "refunded");

  let grossInr = 0;
  let grossUsd = 0;
  let feesInr = 0;
  let refundedInrEquiv = 0;

  captured.forEach((p) => {
    const major = Number(p.amount) / 100;
    if (p.currency === "USD") {
      grossUsd += major;
    } else {
      grossInr += major;
    }
    const feeMajor = p.fee != null ? Number(p.fee) / 100 : major * (p.currency === "USD" ? 0.03 : 0.02);
    feesInr += toInr(feeMajor, p.currency);
  });

  refunded.forEach((p) => {
    refundedInrEquiv += toInr(Number(p.amount) / 100, p.currency);
  });

  let expensesInr = 0;
  state.expenses.forEach((e) => {
    expensesInr += toInr(Number(e.amount || 0), e.currency || "INR");
  });

  const grossTotalInrEquiv = grossInr + grossUsd * USD_TO_INR;
  const totalOutInr = feesInr + expensesInr + refundedInrEquiv;
  const netProfitInr = grossTotalInrEquiv - totalOutInr;

  const uniquePayers = new Set(captured.map((p) => (p.email || p.paymentId || "").toLowerCase()).filter(Boolean)).size;
  const scans = state.analytics.scansTotal || 0;
  const convRate = scans > 0 ? Number(((captured.length / scans) * 100).toFixed(2)) : 0;

  return {
    usdToInr: USD_TO_INR,
    grossInr: Number(grossInr.toFixed(2)),
    grossUsd: Number(grossUsd.toFixed(2)),
    grossTotalInrEquiv: Number(grossTotalInrEquiv.toFixed(2)),
    gatewayFeesInr: Number(feesInr.toFixed(2)),
    refundedInrEquiv: Number(refundedInrEquiv.toFixed(2)),
    expensesInr: Number(expensesInr.toFixed(2)),
    totalOutInr: Number(totalOutInr.toFixed(2)),
    netProfitInr: Number(netProfitInr.toFixed(2)),
    paidOrders: captured.length,
    refundedOrders: refunded.length,
    uniquePayers,
    conversionRatePct: convRate
  };
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function resetMemoryStateForTests() {
  memoryState = defaultState();
}

module.exports = {
  isKvConfigured,
  loadState,
  saveState,
  computeSummary,
  todayKey,
  USD_TO_INR,
  resetMemoryStateForTests
};
