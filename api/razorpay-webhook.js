/**
 * POST /api/razorpay-webhook
 * Handles asynchronous Razorpay webhooks: payment.captured, payment.failed, refund.created.
 * Verifies X-Razorpay-Signature using RAZORPAY_WEBHOOK_SECRET.
 */
const crypto = require("crypto");
const { safeEqual } = require("./_lib/auth");
const { loadState, saveState } = require("./_lib/store");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(503).json({ error: "RAZORPAY_WEBHOOK_SECRET not configured." });
  }

  const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  const signature = (req.headers && (req.headers["x-razorpay-signature"] || req.headers["X-Razorpay-Signature"])) || "";
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");

  if (!safeEqual(signature, expected)) {
    return res.status(400).json({ error: "Invalid webhook signature." });
  }

  const event = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  const eventType = event.event || "";
  const paymentEntity = event.payload?.payment?.entity;
  const refundEntity = event.payload?.refund?.entity;

  const state = await loadState();

  if (eventType === "payment.captured" && paymentEntity) {
    const existing = state.payments.find((p) => p.paymentId === paymentEntity.id);
    if (existing) {
      existing.status = "captured";
      if (paymentEntity.fee != null) existing.fee = paymentEntity.fee;
    } else {
      state.payments.unshift({
        id: `pay_${Date.now()}`,
        orderId: paymentEntity.order_id || "",
        paymentId: paymentEntity.id,
        email: paymentEntity.email || paymentEntity.notes?.customerEmail || "",
        planId: paymentEntity.notes?.planId || "unknown",
        planName: paymentEntity.notes?.planName || "ClauseZero Plan",
        amount: paymentEntity.amount || 0,
        fee: paymentEntity.fee != null ? paymentEntity.fee : Math.round((paymentEntity.amount || 0) * 0.02),
        currency: paymentEntity.currency || "INR",
        status: "captured",
        source: "webhook",
        createdAt: new Date().toISOString()
      });
    }
    await saveState(state);
  } else if (eventType === "payment.failed" && paymentEntity) {
    const existing = state.payments.find((p) => p.paymentId === paymentEntity.id);
    if (!existing) {
      state.payments.unshift({
        id: `pay_${Date.now()}`,
        orderId: paymentEntity.order_id || "",
        paymentId: paymentEntity.id,
        email: paymentEntity.email || paymentEntity.notes?.customerEmail || "",
        planId: paymentEntity.notes?.planId || "unknown",
        planName: paymentEntity.notes?.planName || "ClauseZero Plan",
        amount: paymentEntity.amount || 0,
        fee: 0,
        currency: paymentEntity.currency || "INR",
        status: "failed",
        source: "webhook",
        createdAt: new Date().toISOString()
      });
      await saveState(state);
    }
  } else if (eventType === "refund.created" && refundEntity) {
    const existing = state.payments.find((p) => p.paymentId === refundEntity.payment_id);
    if (existing) {
      existing.status = "refunded";
      existing.refundId = refundEntity.id;
      await saveState(state);
    }
  }

  return res.status(200).json({ ok: true, received: eventType });
};
