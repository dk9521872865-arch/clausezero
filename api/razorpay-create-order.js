/**
 * POST /api/razorpay-create-order
 * Creates an authoritative Razorpay order using server-side plan amounts (anti-tampering).
 */
const { getPlan } = require("./_lib/plans");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(503).json({
      error: "Razorpay keys not configured in Vercel Environment Variables yet.",
      code: "RAZORPAY_NOT_CONFIGURED"
    });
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

  const plan = getPlan(body.planId, body.currency);
  if (!plan) {
    return res.status(400).json({ error: "Invalid planId or currency." });
  }

  const email = String(body.email || "").trim().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address for receipt & access." });
  }

  const receipt = `cz_${plan.id}_${Date.now()}`.slice(0, 40);
  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  try {
    const rpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: plan.amount,
        currency: plan.currency,
        receipt,
        notes: {
          product: "ClauseZero",
          planId: plan.id,
          planName: plan.name,
          customerEmail: email
        }
      })
    });

    const data = await rpRes.json();
    if (!rpRes.ok) {
      return res.status(rpRes.status).json({
        error: (data.error && data.error.description) || "Failed to create Razorpay order."
      });
    }

    return res.status(200).json({
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      keyId,
      plan
    });
  } catch (err) {
    return res.status(502).json({ error: "Could not reach Razorpay API.", detail: err.message });
  }
};
