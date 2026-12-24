/**
 * ClauseZero — 100% Local Browser-RAM PII Redaction Engine
 * Zero network calls. Escapes all HTML cleanly to prevent XSS.
 */
(function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function luhnCheck(numStr) {
    const digits = numStr.replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = parseInt(digits[i], 10);
      if (alt) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /**
   * Ordered carefully so specific patterns (GSTIN, IBAN, Cards, Email, URL)
   * mask before broader numeric patterns (phone, Aadhaar).
   */
  const PATTERNS = [
    {
      key: "email",
      label: "Email",
      token: "[EMAIL_REDACTED]",
      regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g
    },
    {
      key: "url",
      label: "URL / Link",
      token: "[LINK_REDACTED]",
      regex: /\bhttps?:\/\/[^\s<>"{}|\\^`[\]]+/gi
    },
    {
      key: "gstin",
      label: "GSTIN",
      token: "[GSTIN_REDACTED]",
      regex: /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g
    },
    {
      key: "pan",
      label: "PAN",
      token: "[PAN_REDACTED]",
      regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g
    },
    {
      key: "ifsc",
      label: "IFSC",
      token: "[IFSC_REDACTED]",
      regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g
    },
    {
      key: "upi",
      label: "UPI ID",
      token: "[UPI_REDACTED]",
      regex: /\b[a-zA-Z0-9._-]{2,64}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi|apl|fbl|kotak|icici|sbi|hdfcbank|barodampay|jio|airtel)\b/gi
    },
    {
      key: "iban",
      label: "IBAN",
      token: "[IBAN_REDACTED]",
      regex: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g
    },
    {
      key: "ssn",
      label: "US SSN",
      token: "[SSN_REDACTED]",
      regex: /\b(?!000|666|9\d{2})\d{3}-\d{2}-\d{4}\b/g
    },
    {
      key: "card",
      label: "Card No.",
      token: "[CARD_REDACTED]",
      regex: /\b(?:\d[ -]*?){13,19}\b/g,
      validate: (match) => luhnCheck(match)
    },
    {
      key: "aadhaar",
      label: "Aadhaar",
      token: "[AADHAAR_REDACTED]",
      regex: /\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b|\b[2-9]\d{11}\b/g
    },
    {
      key: "phone",
      label: "Phone",
      token: "[PHONE_REDACTED]",
      regex: /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b|\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{4}\b/g
    },
    {
      key: "bank_acc",
      label: "Bank Account",
      token: "[BANK_ACC_REDACTED]",
      regex: /(?:account\s*(?:no|number|#)?\s*[:.-]?\s*)(\d{9,18})/gi,
      captureGroup: 1
    },
    {
      key: "postal",
      label: "PIN / ZIP",
      token: "[POSTAL_REDACTED]",
      regex: /(?:PIN|Pincode|ZIP|Postal\s*Code)\s*[:.-]?\s*(\d{5,6}(?:-\d{4})?)/gi,
      captureGroup: 1
    }
  ];

  function redactText(rawText, options) {
    const opts = options || {};
    const enabled = opts.enabled || {};
    const customRaw = (opts.customTerms || "").trim();

    let masked = String(rawText || "");
    const counts = {};
    let total = 0;

    function bump(label, n) {
      if (!n) return;
      counts[label] = (counts[label] || 0) + n;
      total += n;
    }

    // 1. Custom user-entered names / companies / terms first
    if (customRaw) {
      const terms = customRaw
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
        .sort((a, b) => b.length - a.length);

      terms.forEach((term) => {
        const re = new RegExp(`\\b${escapeRegExp(term)}\\b`, "gi");
        let hits = 0;
        masked = masked.replace(re, () => {
          hits++;
          return "[CUSTOM_REDACTED]";
        });
        bump("Custom", hits);
      });
    }

    // 2. Built-in high-precision PII patterns
    PATTERNS.forEach((rule) => {
      if (enabled[rule.key] === false) return;
      let hits = 0;
      const re = new RegExp(rule.regex.source, rule.regex.flags);

      masked = masked.replace(re, function (full, group1) {
        if (typeof rule.validate === "function" && !rule.validate(full)) {
          return full;
        }
        hits++;
        if (rule.captureGroup === 1 && group1) {
          return full.replace(group1, rule.token);
        }
        return rule.token;
      });
      bump(rule.label, hits);
    });

    return {
      maskedText: masked,
      counts,
      total,
      highlightedHtml: formatMaskedHtml(masked)
    };
  }

  function formatMaskedHtml(maskedText) {
    const escaped = escapeHtml(maskedText);
    return escaped.replace(
      /\[([A-Z_]+_REDACTED)\]/g,
      '<span class="redacted-token">[$1]</span>'
    );
  }

  window.ClauseZeroRedactor = {
    escapeHtml,
    redactText,
    formatMaskedHtml,
    PATTERNS
  };
})();
