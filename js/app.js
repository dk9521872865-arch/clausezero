/**
 * ClauseZero — Main Interactive Workspace Controller
 * Strict security: Zero innerHTML from raw user text, zero auto-uploads, zero localStorage tracking.
 */
(function () {
  const R = window.ClauseZeroRedactor;
  const A = window.ClauseZeroAnalyzer;
  const SAMPLES = window.CZ_SAMPLES || {};

  const state = {
    lang: "en",
    currency: "INR",
    replyTone: "polite",
    docBytesSent: 0,
    lastRedaction: null,
    lastResult: null,
    checkedItems: {}
  };

  function $(id) {
    return document.getElementById(id);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function updateIntegrityMeter() {
    const el = $("integrityText");
    if (!el) return;
    if (state.docBytesSent === 0) {
      el.textContent = "0 KB uploaded • local RAM";
    } else {
      const kb = (state.docBytesSent / 1024).toFixed(1);
      el.textContent = `${kb} KB masked → BYOK AI`;
    }
  }

  function getEnabledRedactions() {
    const enabled = {};
    document.querySelectorAll("[data-redact-key]").forEach((cb) => {
      enabled[cb.getAttribute("data-redact-key")] = cb.checked;
    });
    return enabled;
  }

  function updateInputMeta() {
    const ta = $("docInput");
    if (!ta) return;
    const text = ta.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    if ($("inputStats")) {
      $("inputStats").textContent = `${words.toLocaleString()} words • ${chars.toLocaleString()} chars`;
    }
  }

  function setFileStatus(msg, isError) {
    const el = $("fileStatus");
    if (!el) return;
    el.textContent = msg || "";
    el.classList.toggle("error", Boolean(isError));
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.crossOrigin = "anonymous";
      s.referrerPolicy = "no-referrer";
      s.onload = resolve;
      s.onerror = () => reject(new Error("Could not load optional local parser library."));
      document.head.appendChild(s);
    });
  }

  async function handleFile(file) {
    if (!file) return;
    const name = file.name || "document";
    const ext = name.split(".").pop().toLowerCase();
    const maxBytes = 12 * 1024 * 1024;
    if (file.size > maxBytes) {
      setFileStatus("File exceeds 12 MB local RAM safety limit. Please split it or use Nuload first.", true);
      return;
    }

    setFileStatus(`Reading "${name}" privately in browser RAM…`, false);

    try {
      let extracted = "";
      if (["txt", "md", "csv", "log", "json", "html"].includes(ext)) {
        extracted = await file.text();
      } else if (ext === "pdf") {
        await loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
        if (!window.pdfjsLib) throw new Error("PDF engine unavailable.");
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        const buf = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
        const pages = [];
        for (let p = 1; p <= Math.min(pdf.numPages, 40); p++) {
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          pages.push(content.items.map((it) => it.str).join(" "));
        }
        extracted = pages.join("\n\n").trim();
        if (!extracted) {
          throw new Error("This PDF appears to be a scanned image with no selectable text. Copy/paste the text manually or run OCR first.");
        }
      } else if (ext === "docx") {
        await loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js");
        if (!window.mammoth) throw new Error("DOCX engine unavailable.");
        const buf = await file.arrayBuffer();
        const res = await window.mammoth.extractRawText({ arrayBuffer: buf });
        extracted = (res.value || "").trim();
      } else {
        throw new Error(`Unsupported file type (.${ext}). Use PDF, DOCX, TXT, MD, or CSV — or paste text below.`);
      }

      $("docInput").value = extracted;
      updateInputMeta();
      setFileStatus(`Loaded "${name}" locally (${(file.size / 1024).toFixed(1)} KB • 0 bytes uploaded). Running analysis…`, false);
      runAnalysis();
    } catch (err) {
      setFileStatus(
        err && err.message
          ? `${err.message} (You can also paste the text directly below.)`
          : "Could not read file locally. Please paste text directly.",
        true
      );
    }
  }

  function runAnalysis() {
    const raw = ($("docInput") && $("docInput").value) || "";
    if (!raw.trim()) {
      showToast("Paste text, upload a file, or pick a sample document first.");
      return;
    }

    const enabled = getEnabledRedactions();
    const customTerms = ($("customRedactInput") && $("customRedactInput").value) || "";
    const redaction = R.redactText(raw, { enabled, customTerms });
    const result = A.analyzeDocument(redaction.maskedText, { lang: state.lang });

    state.lastRedaction = redaction;
    state.lastResult = result;
    state.checkedItems = {};

    renderResults();
    syncAiPromptPack();
    if (result && result.docTypeKey) {
      trackAnon(`scan_${result.docTypeKey}`);
    }
    if (redaction && redaction.total > 0) {
      trackAnon("redact_pii");
    }

    const anchor = $("resultsArea");
    if (anchor) {
      anchor.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    showToast(`Analyzed locally • ${redaction.total} sensitive item(s) masked • 0 KB uploaded`);
  }

  function renderResults() {
    const container = $("resultsArea");
    if (!container) return;
    const res = state.lastResult;
    const red = state.lastRedaction;
    if (!res || !red) {
      container.innerHTML = `<div class="results-empty">Paste any contract, job offer, lease, insurance clause, tax notice, or suspicious message above — or click a sample preset — to run a <strong>zero-upload local audit</strong>.</div>`;
      return;
    }

    const esc = R.escapeHtml;
    const isHi = state.lang === "hi";
    const verdictText = isHi ? res.verdict.labelHi : res.verdict.label;
    const docLabel = isHi ? res.docTypeLabelHi : res.docTypeLabel;

    const findingsHtml = res.findings.length
      ? res.findings
          .map((f) => {
            const title = isHi ? f.titleHi : f.title;
            const meaning = isHi ? f.meaningHi : f.meaning;
            return `<article class="finding-item">
              <div class="finding-head">
                <div class="finding-title-wrap">
                  <span class="severity-tag severity-${esc(f.severity)}">${esc(f.severity)}</span>
                  <h3 class="finding-title">${esc(title)}</h3>
                </div>
                <span class="finding-category">${esc(f.category)}</span>
              </div>
              <div class="finding-quote">${esc(f.snippet)}</div>
              <p class="finding-meaning"><strong>${isHi ? "Asli matlab:" : "What it means:"}</strong> ${esc(meaning)}</p>
              <p class="finding-fix"><strong>${isHi ? "Kya karein:" : "Recommended fix:"}</strong> ${esc(f.fix)}</p>
            </article>`;
          })
          .join("")
      : `<div class="results-empty">No high-risk rule triggers matched in this text. Still inspect the <strong>Missing Protections</strong> and <strong>Checklist</strong> tabs before signing!</div>`;

    const redactionChips = Object.keys(red.counts).length
      ? Object.entries(red.counts)
          .map(([k, v]) => `<span class="pii-chip">${esc(k)}: ${v} masked</span>`)
          .join("")
      : `<span class="fact-tag">No standard PII patterns detected (0 masked)</span>`;

    const missingHtml = res.missing.length
      ? res.missing
          .map(
            (m) => `<div class="finding-item">
              <div class="finding-title-wrap">
                <span class="severity-tag severity-warning">missing</span>
                <h3 class="finding-title">${esc(isHi ? m.hi : m.en)}</h3>
              </div>
              <p class="finding-meaning" style="margin-top:8px;margin-bottom:0">${esc(
                isHi ? "Sign karne se pehle is protection ko written add karwana recommended hai." : "Consider requesting written language covering this standard protection before signing."
              )}</p>
            </div>`
          )
          .join("")
      : `<div class="callout-box">All core protections checked for this document type appear present.</div>`;

    const factBox = (title, items) =>
      `<div class="fact-box">
        <h4>${esc(title)}</h4>
        <div class="fact-tags">${
          items.length
            ? items.map((x) => `<span class="fact-tag">${esc(x)}</span>`).join("")
            : `<span class="fact-tag" style="color:var(--ink-subtle)">None detected</span>`
        }</div>
      </div>`;

    const checklistHtml = res.checklist
      .map(
        (item, idx) => `<label class="checklist-row ${state.checkedItems[idx] ? "checked" : ""}">
          <input type="checkbox" data-check-idx="${idx}" ${state.checkedItems[idx] ? "checked" : ""}/>
          <span>${esc(item)}</span>
        </label>`
      )
      .join("");

    const draftText = A.generateReplyDraft(res, state.replyTone);

    container.innerHTML = `
      <div class="results-summary-grid">
        <div class="score-card">
          <div>
            <div class="eyebrow" style="margin-bottom:6px">${isHi ? "Safety / Fairness Score" : "Fairness & Safety Score"}</div>
            <div class="score-number-row">
              <span class="score-number">${res.score}</span>
              <span class="score-denom">/100</span>
            </div>
          </div>
          <span class="verdict-badge verdict-${esc(res.verdict.level)}">${esc(verdictText)}</span>
          <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted)">
            ${red.total} PII masked • ${res.wordCount} words (masked)
          </div>
        </div>

        <div class="overview-card">
          <div class="overview-top">
            <h3 class="doc-type-heading">${esc(docLabel)}</h3>
            <div class="counts-row">
              <span class="stat-chip critical">${res.counts.critical} Critical</span>
              <span class="stat-chip warning">${res.counts.warning} Warnings</span>
              <span class="stat-chip good">${res.counts.good} Protective</span>
              <span class="stat-chip">${res.counts.missing} Missing</span>
            </div>
          </div>
          <ul class="summary-bullets">
            ${res.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
          </ul>
          <div class="export-bar">
            <button type="button" class="btn btn-primary btn-sm" id="btnCopyMasked">Copy Safe Masked Text</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btnPrintReport">Print / Save PDF Report</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadTxt">Download Masked .txt</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadJson">Export Audit .json</button>
          </div>
        </div>
      </div>

      <div class="result-subtabs" role="tablist" aria-label="Audit Report Views">
        <button type="button" class="subtab-btn active" data-subtab="findings">Clauses & Traps (${res.findings.length})</button>
        <button type="button" class="subtab-btn" data-subtab="redacted">Redacted Safe Copy (${red.total})</button>
        <button type="button" class="subtab-btn" data-subtab="missing">Missing Protections (${res.missing.length})</button>
        <button type="button" class="subtab-btn" data-subtab="facts">Key Facts & Deadlines</button>
        <button type="button" class="subtab-btn" data-subtab="reply">Negotiation / Reply Draft</button>
        <button type="button" class="subtab-btn" data-subtab="checklist">Pre-Sign Checklist</button>
      </div>

      <div class="result-subpanel active" id="subpanel-findings">
        <div class="findings-list">${findingsHtml}</div>
      </div>

      <div class="result-subpanel" id="subpanel-redacted">
        <div class="redaction-stats-grid">${redactionChips}</div>
        <p style="font-size:13px;color:var(--ink-muted);margin:0 0 10px">
          Safe to paste into external AI tools, share with a mentor, or email for a second opinion — personal identifiers below were replaced directly inside your browser RAM.
        </p>
        <div class="masked-preview">${red.highlightedHtml}</div>
      </div>

      <div class="result-subpanel" id="subpanel-missing">
        <div class="findings-list">${missingHtml}</div>
      </div>

      <div class="result-subpanel" id="subpanel-facts">
        <div class="facts-grid">
          ${factBox("Money / Fees / Penalties", res.facts.money)}
          ${factBox("Percentages / Rates", res.facts.percentages)}
          ${factBox("Notice / Lock-In / Periods", res.facts.durations)}
          ${factBox("Dates & Deadlines", res.facts.dates)}
          ${factBox("Law / Section / Jurisdiction", res.facts.laws)}
        </div>
      </div>

      <div class="result-subpanel" id="subpanel-reply">
        <div class="tone-row">
          <div class="lang-toggle" role="group" aria-label="Reply tone">
            <button type="button" data-tone="polite" class="${state.replyTone === "polite" ? "active" : ""}">Polite Email</button>
            <button type="button" data-tone="firm" class="${state.replyTone === "firm" ? "active" : ""}">Firm / Formal</button>
            <button type="button" data-tone="hinglish" class="${state.replyTone === "hinglish" ? "active" : ""}">Hinglish WhatsApp</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btnCopyDraft">Copy Draft Message</button>
        </div>
        <textarea class="draft-textarea" id="replyDraftBox" aria-label="Generated reply or negotiation draft">${esc(draftText)}</textarea>
      </div>

      <div class="result-subpanel" id="subpanel-checklist">
        <div class="checklist-items">${checklistHtml}</div>
      </div>

      <div class="smart-eco-callout">
        <span><strong>Ecosystem tip:</strong> ${esc(res.eco.title)}</span>
        <a href="${esc(res.eco.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">${esc(res.eco.cta)} ↗</a>
      </div>
    `;

    bindResultEvents();
  }

  function bindResultEvents() {
    document.querySelectorAll(".subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-subtab");
        document.querySelectorAll(".subtab-btn").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".result-subpanel").forEach((p) => {
          p.classList.toggle("active", p.id === `subpanel-${target}`);
        });
      });
    });

    document.querySelectorAll("[data-tone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.replyTone = btn.getAttribute("data-tone");
        document.querySelectorAll("[data-tone]").forEach((b) => b.classList.toggle("active", b === btn));
        const box = $("replyDraftBox");
        if (box && state.lastResult) {
          box.value = A.generateReplyDraft(state.lastResult, state.replyTone);
        }
      });
    });

    document.querySelectorAll("[data-check-idx]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const idx = cb.getAttribute("data-check-idx");
        state.checkedItems[idx] = cb.checked;
        cb.closest(".checklist-row").classList.toggle("checked", cb.checked);
      });
    });

    const copyBtn = $("btnCopyMasked");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => copyText(state.lastRedaction.maskedText, "Safe redacted text copied!"));
    }

    const copyDraftBtn = $("btnCopyDraft");
    if (copyDraftBtn) {
      copyDraftBtn.addEventListener("click", () => copyText($("replyDraftBox").value, "Negotiation draft copied!"));
    }

    const printBtn = $("btnPrintReport");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }

    const dlTxt = $("btnDownloadTxt");
    if (dlTxt) {
      dlTxt.addEventListener("click", () => {
        downloadFile("clausezero-redacted-safe.txt", state.lastRedaction.maskedText, "text/plain;charset=utf-8");
        showToast("Downloaded safe redacted .txt");
      });
    }

    const dlJson = $("btnDownloadJson");
    if (dlJson) {
      dlJson.addEventListener("click", () => {
        const payload = {
          tool: "ClauseZero (Zero-Upload Local Audit)",
          generatedAt: state.lastResult.timestamp,
          privacyGuarantee: "Raw document stayed in browser RAM; only redacted findings exported.",
          redactionCounts: state.lastRedaction.counts,
          totalRedactedItems: state.lastRedaction.total,
          report: state.lastResult
        };
        downloadFile("clausezero-audit-report.json", JSON.stringify(payload, null, 2), "application/json");
        showToast("Downloaded audit .json");
      });
    }
  }

  function copyText(text, successMsg) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg || "Copied!"),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const t = document.createElement("textarea");
    t.value = text;
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    document.body.removeChild(t);
    showToast(successMsg || "Copied!");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function syncAiPromptPack() {
    const box = $("safeAiPromptBox");
    if (!box) return;
    if (state.lastRedaction) {
      box.value = A.buildSafeAiPrompt(state.lastResult, state.lastRedaction.maskedText);
    } else {
      box.value = "";
    }
  }

  function runByokAi() {
    const consent = $("byokConsent").checked;
    const key = ($("byokKey").value || "").trim();
    const provider = $("byokProvider").value;
    const prompt = ($("safeAiPromptBox").value || "").trim();
    const out = $("byokOutput");

    if (!consent) {
      showToast("Please tick the explicit consent box first.");
      return;
    }
    if (!prompt) {
      showToast("Run a local scan in Tab 1 first to generate a scrubbed prompt.");
      return;
    }
    if (!key) {
      showToast("Enter your own API key (stays in RAM only) or click Copy Prompt instead.");
      return;
    }

    const bytes = new TextEncoder().encode(prompt).length;
    out.textContent = "Calling your chosen AI provider directly from your browser with ONLY the masked text…";

    if (provider === "openai") {
      state.docBytesSent += bytes;
      updateIntegrityMeter();
      fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2
        })
      })
        .then(async (r) => {
          const data = await r.json();
          if (!r.ok) throw new Error((data.error && data.error.message) || `HTTP ${r.status}`);
          out.textContent = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "No response.";
        })
        .catch((err) => {
          out.textContent = `Request failed: ${err.message}. Tip: use "Copy Scrubbed Prompt" to paste safely into any AI chat for free.`;
        });
    } else {
      state.docBytesSent += bytes;
      updateIntegrityMeter();
      fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      })
        .then(async (r) => {
          const data = await r.json();
          if (!r.ok) throw new Error((data.error && data.error.message) || `HTTP ${r.status}`);
          const txt = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response.";
          out.textContent = txt;
        })
        .catch((err) => {
          out.textContent = `Request failed: ${err.message}. Tip: use "Copy Scrubbed Prompt" to paste safely into any AI chat for free.`;
        });
    }
  }

  function runRedlineDiff() {
    const a = ($("diffOld").value || "").trim();
    const b = ($("diffNew").value || "").trim();
    const out = $("diffOutput");
    const stats = $("diffStats");
    if (!a && !b) {
      showToast("Paste both Original and Revised text to compare.");
      return;
    }
    const diff = A.diffWords(a, b);
    out.innerHTML = diff.html;
    stats.textContent = diff.fallback
      ? "Text too large for inline word diff"
      : `${diff.added} word(s) added • ${diff.removed} word(s) removed`;
  }

  function wipeAllMemory() {
    state.lastRedaction = null;
    state.lastResult = null;
    state.checkedItems = {};
    state.docBytesSent = 0;

    if ($("docInput")) $("docInput").value = "";
    if ($("customRedactInput")) $("customRedactInput").value = "";
    if ($("diffOld")) $("diffOld").value = "";
    if ($("diffNew")) $("diffNew").value = "";
    if ($("diffOutput")) $("diffOutput").innerHTML = "";
    if ($("diffStats")) $("diffStats").textContent = "";
    if ($("safeAiPromptBox")) $("safeAiPromptBox").value = "";
    if ($("byokKey")) $("byokKey").value = "";
    if ($("byokOutput")) $("byokOutput").textContent = "Run a scan first, then either copy the safe scrubbed prompt (free) or run with your own API key.";
    if ($("byokConsent")) $("byokConsent").checked = false;
    setFileStatus("", false);
    updateInputMeta();
    updateIntegrityMeter();
    renderResults();
    showToast("Session memory completely wiped (0 bytes retained).");
  }

  function updateCurrencyUI() {
    const isInr = state.currency === "INR";
    document.querySelectorAll("[data-currency-btn]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-currency-btn") === state.currency);
    });
    if ($("priceFree")) $("priceFree").textContent = isInr ? "₹0" : "$0";
    if ($("pricePro")) $("pricePro").textContent = isInr ? "₹99" : "$9";
    if ($("priceTeam")) $("priceTeam").textContent = isInr ? "₹499" : "$29";
    if ($("priceProNote")) {
      $("priceProNote").textContent = isInr
        ? "per month • UPI / Card (early access)"
        : "per month • Card / Apple Pay (early access)";
    }
  }

  const PLAN_DISPLAY = {
    deep_pass: { INR: "₹49 one-time", USD: "$5 one-time" },
    pro_monthly: { INR: "₹99 / month", USD: "$9 / month" },
    pro_yearly: { INR: "₹799 / year", USD: "$79 / year" },
    team_desk: { INR: "₹499 / month", USD: "$29 / month" }
  };

  let activePlanId = "pro_monthly";

  function trackAnon(eventName) {
    try {
      const region = state.currency === "USD" ? "GLOBAL" : "IN";
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: eventName, region }),
        keepalive: true
      }).catch(() => {});
    } catch {}
  }

  function updateCheckoutAmount() {
    const curr = ($("checkoutCurrency") && $("checkoutCurrency").value) || state.currency;
    const label = (PLAN_DISPLAY[activePlanId] && PLAN_DISPLAY[activePlanId][curr]) || "";
    if ($("checkoutAmountLabel")) $("checkoutAmountLabel").textContent = label;
  }

  function openModal(planName, planId) {
    const m = $("waitlistModal");
    if (!m) return;
    activePlanId = planId || "pro_monthly";
    $("modalPlanName").textContent = planName || "Pro Guard";
    if ($("checkoutCurrency")) $("checkoutCurrency").value = state.currency;
    if ($("checkoutStatusBox")) {
      $("checkoutStatusBox").style.display = "none";
      $("checkoutStatusBox").textContent = "";
    }
    updateCheckoutAmount();
    m.classList.add("open");
    trackAnon("checkout_open");
    $("waitlistEmail").focus();
  }

  function closeModal() {
    const m = $("waitlistModal");
    if (m) m.classList.remove("open");
  }

  async function handleRazorpayCheckout(e) {
    e.preventDefault();
    const email = ($("waitlistEmail").value || "").trim();
    const currency = ($("checkoutCurrency") && $("checkoutCurrency").value) || state.currency;
    const statusBox = $("checkoutStatusBox");
    const submitBtn = $("btnProceedRazorpay");
    if (!email) return;

    const showStatus = (msg) => {
      if (!statusBox) return;
      statusBox.style.display = "block";
      statusBox.textContent = msg;
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating Order…";

    try {
      const orderRes = await fetch("/api/razorpay-create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: activePlanId, currency, email })
      });
      const orderData = await orderRes.json().catch(() => ({}));

      if (!orderRes.ok) {
        if (orderRes.status === 503 || orderRes.status === 404 || orderRes.status === 501) {
          showStatus(
            "Razorpay live keys are not added on Vercel yet (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET). No card was charged. Founder Dharmendra can enable live UPI/Card checkout in 2 minutes by adding those keys in Vercel Env Vars."
          );
          return;
        }
        throw new Error(orderData.error || "Could not create Razorpay order.");
      }

      await loadScriptOnce("https://checkout.razorpay.com/v1/checkout.js");
      if (typeof window.Razorpay !== "function") {
        throw new Error("Razorpay Checkout script failed to load.");
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "ClauseZero",
        description: orderData.plan.name,
        order_id: orderData.orderId,
        prefill: { email },
        theme: { color: "#0F6B54" },
        handler: async function (response) {
          try {
            const verifyRes = await fetch("/api/razorpay-verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planId: activePlanId,
                currency,
                email
              })
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok || !verifyData.verified) {
              throw new Error(verifyData.error || "Payment verification failed.");
            }
            closeModal();
            showToast(`Payment verified! ID: ${verifyData.paymentId} • Thank you!`);
          } catch (vErr) {
            showStatus(`Verification alert: ${vErr.message}`);
          }
        }
      });

      rzp.on("payment.failed", function (resp) {
        showStatus(`Payment failed: ${(resp.error && resp.error.description) || "Cancelled or declined."}`);
      });

      rzp.open();
    } catch (err) {
      showStatus(err.message || "Could not launch Razorpay checkout.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Continue to Razorpay";
    }
  }

  function init() {
    // Mobile nav toggle
    const menuBtn = $("mobileMenuBtn");
    const nav = $("siteNav");
    if (menuBtn && nav) {
      menuBtn.addEventListener("click", () => nav.classList.toggle("open"));
      nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));
    }

    // Studio main tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab");
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".studio-panel").forEach((p) => {
          p.classList.toggle("active", p.id === `panel-${target}`);
        });
        if (target === "ai") syncAiPromptPack();
      });
    });

    // Global EN / Hinglish toggle
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.getAttribute("data-lang-btn");
        document.querySelectorAll("[data-lang-btn]").forEach((b) => b.classList.toggle("active", b === btn));
        if (state.lastResult && state.lastRedaction) {
          state.lastResult = A.analyzeDocument(state.lastRedaction.maskedText, { lang: state.lang });
          renderResults();
        }
        showToast(state.lang === "hi" ? "Switched to Hinglish explanations" : "Switched to English explanations");
      });
    });

    // Currency toggle
    document.querySelectorAll("[data-currency-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.currency = btn.getAttribute("data-currency-btn");
        updateCurrencyUI();
      });
    });

    // Sample document chips
    document.querySelectorAll("[data-sample]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-sample");
        const sample = SAMPLES[key];
        if (!sample) return;
        $("docInput").value = sample.text;
        if ($("jurisdictionSelect")) $("jurisdictionSelect").value = sample.jurisdiction || "auto";
        updateInputMeta();
        setFileStatus(`Loaded dummy sample: "${sample.label}" (zero real user data).`, false);
        // Switch back to main Analyzer tab if clicked from SEO guide section
        document.querySelector('.tab-btn[data-tab="analyze"]')?.click();
        runAnalysis();
        $("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Input stats + analyze
    $("docInput")?.addEventListener("input", updateInputMeta);
    $("btnAnalyze")?.addEventListener("click", runAnalysis);
    $("btnRedactOnly")?.addEventListener("click", () => {
      runAnalysis();
      setTimeout(() => document.querySelector('.subtab-btn[data-subtab="redacted"]')?.click(), 60);
    });
    $("btnWipe")?.addEventListener("click", wipeAllMemory);
    $("btnWipeHeader")?.addEventListener("click", wipeAllMemory);

    // Drag & drop + file picker
    const dz = $("dropzone");
    const fi = $("fileInput");
    if (dz && fi) {
      $("btnBrowseFile")?.addEventListener("click", () => fi.click());
      fi.addEventListener("change", () => {
        if (fi.files && fi.files[0]) handleFile(fi.files[0]);
        fi.value = "";
      });
      ["dragenter", "dragover"].forEach((ev) => {
        dz.addEventListener(ev, (e) => {
          e.preventDefault();
          dz.classList.add("dragover");
        });
      });
      ["dragleave", "drop"].forEach((ev) => {
        dz.addEventListener(ev, (e) => {
          e.preventDefault();
          dz.classList.remove("dragover");
        });
      });
      dz.addEventListener("drop", (e) => {
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleFile(f);
      });
    }

    // Compare revisions (redline diff)
    $("btnRunDiff")?.addEventListener("click", runRedlineDiff);
    $("btnSampleDiff")?.addEventListener("click", () => {
      $("diffOld").value =
        "Payment of $4,000 shall be made Net 15 after invoice. Revisions are capped at 2 rounds. Ownership transfers upon full and final payment.";
      $("diffNew").value =
        "Payment of $4,000 shall be made Net 60 following client collection. Revisions are unlimited until satisfaction. Ownership transfers immediately upon creation regardless of payment.";
      runRedlineDiff();
    });

    // Safe AI prompt & BYOK
    $("btnCopyPrompt")?.addEventListener("click", () => {
      const val = $("safeAiPromptBox").value;
      if (!val) {
        showToast("Run a local scan in Analyzer tab first.");
        return;
      }
      copyText(val, "Zero-leak scrubbed prompt copied! Safe to paste into any AI.");
    });
    $("btnRunByok")?.addEventListener("click", runByokAi);

    // Razorpay Checkout modal
    document.querySelectorAll("[data-open-waitlist]").forEach((btn) => {
      btn.addEventListener("click", () =>
        openModal(btn.getAttribute("data-open-waitlist"), btn.getAttribute("data-plan-id"))
      );
    });
    $("checkoutCurrency")?.addEventListener("change", updateCheckoutAmount);
    $("btnCloseModal")?.addEventListener("click", closeModal);
    $("waitlistModal")?.addEventListener("click", (e) => {
      if (e.target === $("waitlistModal")) closeModal();
    });
    $("waitlistForm")?.addEventListener("submit", handleRazorpayCheckout);

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        if (document.activeElement === $("docInput")) runAnalysis();
      }
      if (e.key === "Escape") closeModal();
    });

    updateInputMeta();
    updateCurrencyUI();
    updateIntegrityMeter();
    renderResults();
    trackAnon("page_view");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
