/**
 * GET /api/razorpay-config
 * Public safe config endpoint — returns ONLY keyId (never secret!).
 */
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const hasSecret = Boolean(process.env.RAZORPAY_KEY_SECRET);
  const configured = Boolean(keyId && hasSecret);
  const mode = !configured ? "unconfigured" : keyId.startsWith("rzp_live_") ? "live" : "test";

  return res.status(200).json({
    configured,
    mode,
    keyId: configured ? keyId : ""
  });
};
