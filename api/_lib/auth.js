/**
 * Admin Authentication Helpers (Constant-time check + HMAC-SHA256 session tokens)
 * Zero hardcoded secrets: requires ADMIN_PASSWORD in Vercel Environment Variables.
 */
const crypto = require("crypto");

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getSigningSecret() {
  return process.env.ADMIN_TOKEN_SECRET || process.env.RAZORPAY_KEY_SECRET || process.env.ADMIN_PASSWORD || "";
}

function signToken(payloadObj) {
  const secret = getSigningSecret();
  if (!secret) throw new Error("Server signing secret not configured.");
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  try {
    const secret = getSigningSecret();
    if (!secret || !token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    if (!safeEqual(sig, expected)) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function isAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 6);
}

function verifyAdminPassword(candidate) {
  const configured = process.env.ADMIN_PASSWORD || "";
  if (!configured || configured.length < 6) return false;
  return safeEqual(candidate, configured);
}

function extractBearer(req) {
  const hdr = (req.headers && (req.headers.authorization || req.headers.Authorization)) || "";
  if (hdr.startsWith("Bearer ")) return hdr.slice(7).trim();
  return "";
}

module.exports = {
  safeEqual,
  signToken,
  verifyToken,
  isAdminConfigured,
  verifyAdminPassword,
  extractBearer
};
