/**
 * /api/admin-data
 * Protected Founder Admin API:
 * - POST { action: "login", password } -> returns signed HMAC Bearer token (12h TTL)
 * - GET (Bearer token) -> returns summary P&L, payments, expenses, analytics & config status
 * - POST (Bearer token) { action: "add_expense" | "delete_expense" | "mark_refunded" | "add_manual_payment" }
 */
const {
  isAdminConfigured,
  verifyAdminPassword,
  signToken,
  verifyToken,
  extractBearer
} = require("./_lib/auth");
const { isKvConfigured, loadState, saveState, computeSummary } = require("./_lib/store");

function parseBody(req) {
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return req.body || {};
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const token = extractBearer(req);
    const session = verifyToken(token);
    if (!session) {
      return res.status(401).json({
        error: isAdminConfigured()
          ? "Unauthorized. Please sign in with ADMIN_PASSWORD."
          : "ADMIN_PASSWORD is not configured in Vercel Environment Variables yet.",
        adminConfigured: isAdminConfigured()
      });
    }

    const state = await loadState();
    const summary = computeSummary(state);

    return res.status(200).json({
      ok: true,
      mode: "live",
      storage: isKvConfigured() ? "kv_persistent" : "memory_ephemeral",
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      razorpayMode: (process.env.RAZORPAY_KEY_ID || "").startsWith("rzp_live_") ? "live" : "test",
      summary,
      payments: state.payments,
      expenses: state.expenses,
      analytics: state.analytics
    });
  }

  if (req.method === "POST") {
    const body = parseBody(req);
    if (!body) return res.status(400).json({ error: "Invalid JSON body." });

    // Login flow
    if (body.action === "login") {
      if (!isAdminConfigured()) {
        return res.status(503).json({
          error: "ADMIN_PASSWORD env var is not set on Vercel yet (min 6 chars). Use Preview Mode below to inspect the dashboard.",
          code: "ADMIN_NOT_CONFIGURED"
        });
      }
      if (!verifyAdminPassword(body.password || "")) {
        return res.status(401).json({ error: "Invalid admin password." });
      }
      const token = signToken({
        role: "founder",
        exp: Date.now() + 12 * 60 * 60 * 1000
      });
      return res.status(200).json({ ok: true, token, expiresInHours: 12 });
    }

    // All mutating actions require verified admin Bearer token
    const session = verifyToken(extractBearer(req));
    if (!session) {
      return res.status(401).json({ error: "Unauthorized." });
    }

    const state = await loadState();

    if (body.action === "add_expense") {
      const title = String(body.title || "").trim().slice(0, 100);
      const category = String(body.category || "Infrastructure").trim().slice(0, 40);
      const amount = Number(body.amount);
      const currency = body.currency === "USD" ? "USD" : "INR";
      if (!title || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: "Valid expense title and positive amount required." });
      }
      state.expenses.unshift({
        id: `exp_${Date.now()}`,
        title,
        category,
        amount: Number(amount.toFixed(2)),
        currency,
        date: String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10)
      });
      await saveState(state);
      return res.status(200).json({ ok: true, summary: computeSummary(state), expenses: state.expenses });
    }

    if (body.action === "delete_expense") {
      const id = String(body.id || "");
      state.expenses = state.expenses.filter((e) => e.id !== id);
      await saveState(state);
      return res.status(200).json({ ok: true, summary: computeSummary(state), expenses: state.expenses });
    }

    if (body.action === "mark_refunded") {
      const paymentId = String(body.paymentId || "");
      const target = state.payments.find((p) => p.paymentId === paymentId);
      if (!target) return res.status(404).json({ error: "Payment not found." });
      target.status = target.status === "refunded" ? "captured" : "refunded";
      await saveState(state);
      return res.status(200).json({ ok: true, summary: computeSummary(state), payments: state.payments });
    }

    if (body.action === "add_manual_payment") {
      const email = String(body.email || "manual@entry").trim().slice(0, 120);
      const planName = String(body.planName || "Manual / UPI Direct").trim().slice(0, 80);
      const amountMajor = Number(body.amount);
      const currency = body.currency === "USD" ? "USD" : "INR";
      if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
        return res.status(400).json({ error: "Valid positive payment amount required." });
      }
      state.payments.unshift({
        id: `pay_man_${Date.now()}`,
        orderId: `manual_${Date.now()}`,
        paymentId: `man_${Date.now().toString(36)}`,
        email,
        planId: "manual",
        planName,
        amount: Math.round(amountMajor * 100),
        fee: 0,
        currency,
        status: "captured",
        source: "manual",
        createdAt: new Date().toISOString()
      });
      await saveState(state);
      return res.status(200).json({ ok: true, summary: computeSummary(state), payments: state.payments });
    }

    return res.status(400).json({ error: "Unknown action." });
  }

  return res.status(405).json({ error: "Method not allowed" });
};
