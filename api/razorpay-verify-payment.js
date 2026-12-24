/**
 * POST /api/razorpay-verify-payment
 * Cryptographically verifies Razorpay HMAC-SHA256 signature & logs payment to Admin ledger.
 */
const crypto = require("crypto");
const { getPlan } = require("./_lib/plans");
const { safeEqual } = require("./_lib/auth");
const { loadState, saveState, todayKey } = require("./_lib/store");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(503).json({ error: "Razorpay secret not configured." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
  }
  body = body || {};

  const orderId = String(body.razorpay_order_id || "").trim();
  const paymentId = String(body.razorpay_payment_id || "").trim();
  const signature = String(body.razorpay_signature || "").trim();
  const plan = getPlan(body.planId, body.currency);
  const email = String(body.email || "").trim().slice(0, 120);

  if (!orderId || !paymentId || !signature || !plan) {
    return res.status(400).json({ error: "Missing required Razorpay verification fields." });
  }

  const expectedSig = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  if (!safeEqual(signature, expectedSig)) {
    return res.status(400).json({ verified: false, error: "Invalid payment signature. Verification rejected." });
  }

  // Record verified payment in Admin ledger (idempotent by paymentId)
  const state = await loadState();
  const exists = state.payments.find((p) => p.paymentId === paymentId);
  if (!exists) {
    const estimatedFee = Math.round(plan.amount * (plan.currency === "USD" ? 0.03 : 0.02));
    state.payments.unshift({
      id: `pay_${Date.now()}`,
      orderId,
      paymentId,
      email,
      planId: plan.id,
      planName: plan.name,
      amount: plan.amount,
      fee: estimatedFee,
      currency: plan.currency,
      status: "captured",
      source: "checkout",
      createdAt: new Date().toISOString()
    });
    const dk = todayKey();
    state.analytics.daily[dk] = state.analytics.daily[dk] || { scans: 0, paid: 0 };
    state.analytics.daily[dk].paid = (state.analytics.daily[dk].paid || 0) + 1;
    await saveState(state);
  }

  return res.status(200).json({
    verified: true,
    orderId,
    paymentId,
    plan: { id: plan.id, name: plan.name, display: plan.display, currency: plan.currency },
    verifiedAt: new Date().toISOString()
  });
};
