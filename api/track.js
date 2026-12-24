/**
 * POST /api/track
 * Privacy-preserving aggregate usage counter.
 * STRICT ZERO-LEAK GUARANTEE: Only accepts allowlisted event enums & IN/GLOBAL region.
 * Never accepts, reads, or stores document text, emails, filenames, IPs, or PII.
 */
const { loadState, saveState, todayKey } = require("./_lib/store");

const ALLOWED_EVENTS = new Set([
  "page_view",
  "scan_job_offer",
  "scan_freelance",
  "scan_rent_lease",
  "scan_insurance",
  "scan_tax_notice",
  "scan_scam",
  "scan_loan",
  "scan_general",
  "redact_pii",
  "checkout_open"
]);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON" });
    }
  }
  body = body || {};

  // Explicitly reject unexpected payload keys to prove zero-document-content design
  const keys = Object.keys(body);
  if (keys.some((k) => k !== "event" && k !== "region")) {
    return res.status(400).json({ error: "Only 'event' and 'region' fields are permitted." });
  }

  const ev = String(body.event || "");
  if (!ALLOWED_EVENTS.has(ev)) {
    return res.status(400).json({ error: "Event not in privacy allowlist." });
  }

  const region = body.region === "GLOBAL" ? "GLOBAL" : "IN";

  try {
    const state = await loadState();
    const a = state.analytics;
    const dk = todayKey();
    a.daily[dk] = a.daily[dk] || { scans: 0, paid: 0 };

    if (ev === "page_view") {
      a.pageViews = (a.pageViews || 0) + 1;
      a.byRegion[region] = (a.byRegion[region] || 0) + 1;
    } else if (ev.startsWith("scan_")) {
      const docType = ev.replace("scan_", "");
      a.scansTotal = (a.scansTotal || 0) + 1;
      a.byDocType[docType] = (a.byDocType[docType] || 0) + 1;
      a.daily[dk].scans = (a.daily[dk].scans || 0) + 1;
    } else if (ev === "redact_pii") {
      a.piiRedactedEvents = (a.piiRedactedEvents || 0) + 1;
    } else if (ev === "checkout_open") {
      a.checkoutOpens = (a.checkoutOpens || 0) + 1;
    }

    await saveState(state);
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "Counter storage unavailable." });
  }
};
