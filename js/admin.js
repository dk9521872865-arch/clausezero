/**
 * ClauseZero — Founder Admin Console Controller
 * Supports real authenticated Vercel API mode AND clearly-labeled local Sandbox Demo mode.
 */
(function () {
  const TOKEN_KEY = "cz_admin_token_mem";
  let authToken = "";
  let isDemo = false;
  let currentData = null;

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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

  function fmtInr(num) {
    return "₹" + Number(num || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }

  function fmtMoney(minor, currency) {
    const major = Number(minor || 0) / 100;
    return currency === "USD"
      ? `$${major.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `₹${major.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function buildDemoState() {
    const now = Date.now();
    const day = 86400000;
    return {
      mode: "demo",
      storage: "sandbox_demo",
      razorpayConfigured: false,
      razorpayMode: "demo",
      usdToInr: 84,
      payments: [
        { id: "d1", orderId: "order_Demo01", paymentId: "pay_Demo01A", email: "arjun.dev@example.com", planName: "Pro Guard (Monthly)", amount: 9900, fee: 198, currency: "INR", status: "captured", source: "checkout", createdAt: new Date(now - 1 * day).toISOString() },
        { id: "d2", orderId: "order_Demo02", paymentId: "pay_Demo02B", email: "sarah.studio@example.com", planName: "Pro Guard (Monthly)", amount: 900, fee: 27, currency: "USD", status: "captured", source: "checkout", createdAt: new Date(now - 2 * day).toISOString() },
        { id: "d3", orderId: "order_Demo03", paymentId: "pay_Demo03C", email: "ca.mehta@example.com", planName: "CA / Agency / Legal Desk", amount: 49900, fee: 998, currency: "INR", status: "captured", source: "webhook", createdAt: new Date(now - 3 * day).toISOString() },
        { id: "d4", orderId: "order_Demo04", paymentId: "pay_Demo04D", email: "kiran.jobs@example.com", planName: "7-Day Deep Pass", amount: 4900, fee: 98, currency: "INR", status: "captured", source: "checkout", createdAt: new Date(now - 4 * day).toISOString() },
        { id: "d5", orderId: "order_Demo05", paymentId: "pay_Demo05E", email: "liam.design@example.com", planName: "Pro Guard (Annual)", amount: 7900, fee: 237, currency: "USD", status: "captured", source: "checkout", createdAt: new Date(now - 6 * day).toISOString() },
        { id: "d6", orderId: "order_Demo06", paymentId: "pay_Demo06F", email: "neha.test@example.com", planName: "7-Day Deep Pass", amount: 4900, fee: 98, currency: "INR", status: "refunded", source: "checkout", createdAt: new Date(now - 7 * day).toISOString() }
      ],
      expenses: [
        { id: "e1", title: "Custom Domain (.app / .com)", category: "Domain / Hosting", amount: 899, currency: "INR", date: new Date(now - 10 * day).toISOString().slice(0, 10) },
        { id: "e2", title: "Optional API Test Budget", category: "AI / API", amount: 5, currency: "USD", date: new Date(now - 5 * day).toISOString().slice(0, 10) },
        { id: "e3", title: "Launch Reels Promotion", category: "Marketing / Ads", amount: 500, currency: "INR", date: new Date(now - 3 * day).toISOString().slice(0, 10) }
      ],
      analytics: {
        pageViews: 1420,
        scansTotal: 486,
        piiRedactedEvents: 391,
        checkoutOpens: 64,
        byDocType: {
          job_offer: 162,
          freelance: 98,
          rent_lease: 84,
          scam: 63,
          insurance: 44,
          tax_notice: 35
        },
        byRegion: { IN: 912, GLOBAL: 508 }
      }
    };
  }

  function recomputeDemoSummary(data) {
    const fx = data.usdToInr || 84;
    const toInr = (amt, curr) => (curr === "USD" ? amt * fx : amt);
    let grossInr = 0, grossUsd = 0, feesInr = 0, refundedInr = 0, expensesInr = 0;

    const captured = data.payments.filter((p) => p.status === "captured");
    const refunded = data.payments.filter((p) => p.status === "refunded");

    captured.forEach((p) => {
      const major = p.amount / 100;
      if (p.currency === "USD") grossUsd += major;
      else grossInr += major;
      feesInr += toInr((p.fee != null ? p.fee : major * 2) / 100, p.currency);
    });
    refunded.forEach((p) => {
      refundedInr += toInr(p.amount / 100, p.currency);
    });
    data.expenses.forEach((e) => {
      expensesInr += toInr(Number(e.amount || 0), e.currency || "INR");
    });

    const grossTotalInrEquiv = grossInr + grossUsd * fx;
    const totalOutInr = feesInr + expensesInr + refundedInr;
    const uniquePayers = new Set(captured.map((p) => p.email.toLowerCase())).size;
    const scans = data.analytics.scansTotal || 0;

    data.summary = {
      usdToInr: fx,
      grossInr: Number(grossInr.toFixed(2)),
      grossUsd: Number(grossUsd.toFixed(2)),
      grossTotalInrEquiv: Number(grossTotalInrEquiv.toFixed(2)),
      gatewayFeesInr: Number(feesInr.toFixed(2)),
      refundedInrEquiv: Number(refundedInr.toFixed(2)),
      expensesInr: Number(expensesInr.toFixed(2)),
      totalOutInr: Number(totalOutInr.toFixed(2)),
      netProfitInr: Number((grossTotalInrEquiv - totalOutInr).toFixed(2)),
      paidOrders: captured.length,
      refundedOrders: refunded.length,
      uniquePayers,
      conversionRatePct: scans ? Number(((captured.length / scans) * 100).toFixed(2)) : 0
    };
  }

  function renderDashboard() {
    if (!currentData) return;
    const s = currentData.summary;
    const a = currentData.analytics || { byDocType: {}, byRegion: { IN: 0, GLOBAL: 0 } };

    $("adminLoginView").style.display = "none";
    $("adminDashboardView").style.display = "block";
    $("btnAdminLogout").style.display = "inline-flex";

    const badge = $("adminModeBadge");
    badge.style.display = "inline-flex";
    badge.textContent = isDemo ? "SANDBOX DEMO DATA" : "LIVE LEDGER";

    const banner = $("adminBanner");
    if (isDemo) {
      banner.style.display = "block";
      banner.innerHTML =
        "<strong>Sandbox Demo Mode:</strong> Numbers below are sample preview data so you can test P&amp;L, expenses, refunds &amp; CSV export right now. Add <code>ADMIN_PASSWORD</code>, <code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code> &amp; Upstash KV env vars on Vercel for live tracking.";
    } else if (currentData.storage === "memory_ephemeral") {
      banner.style.display = "block";
      banner.innerHTML =
        "<strong>Storage Tip:</strong> Currently running in serverless memory (resets on cold start). Connect free <strong>Upstash Redis / Vercel KV</strong> env vars (<code>KV_REST_API_URL</code> &amp; <code>KV_REST_API_TOKEN</code>) for permanent payment history.";
    } else {
      banner.style.display = "none";
    }

    // KPIs
    $("kpiGross").textContent = fmtInr(s.grossTotalInrEquiv);
    $("kpiGrossSplit").textContent = `INR ${fmtInr(s.grossInr)} • USD $${Number(s.grossUsd).toFixed(2)}`;
    $("kpiOut").textContent = fmtInr(s.totalOutInr);
    $("kpiOutSplit").textContent = `Fees ${fmtInr(s.gatewayFeesInr)} • Exp ${fmtInr(s.expensesInr)} • Ref ${fmtInr(s.refundedInrEquiv)}`;

    const profitEl = $("kpiProfit");
    profitEl.textContent = fmtInr(s.netProfitInr);
    profitEl.className = `kpi-value ${s.netProfitInr >= 0 ? "positive" : "negative"}`;
    const margin = s.grossTotalInrEquiv > 0 ? ((s.netProfitInr / s.grossTotalInrEquiv) * 100).toFixed(1) : "0.0";
    $("kpiMargin").textContent = `Net margin: ${margin}%`;

    $("kpiOrders").textContent = s.paidOrders;
    $("kpiPayers").textContent = `${s.uniquePayers} unique payers • ${s.refundedOrders} refunded`;
    $("kpiScans").textContent = Number(a.scansTotal || 0).toLocaleString();
    $("kpiViews").textContent = `${Number(a.pageViews || 0).toLocaleString()} views • ${Number(a.piiRedactedEvents || 0).toLocaleString()} PII scrubs`;
    $("kpiConv").textContent = `${s.conversionRatePct}%`;
    $("kpiRegion").textContent = `India ${a.byRegion?.IN || 0} • Global ${a.byRegion?.GLOBAL || 0}`;

    $("statusStorage").textContent =
      currentData.storage === "kv_persistent"
        ? "Storage: Upstash KV (Persistent)"
        : isDemo
          ? "Storage: Sandbox Demo (Browser)"
          : "Storage: Memory (Set KV vars)";
    $("statusRazorpay").textContent = currentData.razorpayConfigured
      ? `Razorpay: ${String(currentData.razorpayMode || "test").toUpperCase()} Connected`
      : "Razorpay: Env Keys Needed";
    $("statusFx").textContent = `FX: $1 = ₹${s.usdToInr}`;

    renderCharts(s, a);
    renderPayments();
    renderExpenses();
  }

  function barRow(label, valueText, pct, colorClass) {
    return `<div class="chart-row">
      <div class="chart-row-top">
        <span>${esc(label)}</span>
        <span style="font-family:var(--font-mono);font-size:12px">${esc(valueText)}</span>
      </div>
      <div class="chart-track"><div class="chart-fill ${colorClass}" style="width:${Math.max(2, Math.min(100, pct))}%"></div></div>
    </div>`;
  }

  function renderCharts(s, a) {
    const maxVal = Math.max(s.grossTotalInrEquiv, s.totalOutInr, Math.abs(s.netProfitInr), 1);
    $("cashflowChart").innerHTML = [
      barRow("Gross Revenue (Aaya)", fmtInr(s.grossTotalInrEquiv), (s.grossTotalInrEquiv / maxVal) * 100, "fill-emerald"),
      barRow("Gateway Fees (est.)", fmtInr(s.gatewayFeesInr), (s.gatewayFeesInr / maxVal) * 100, "fill-amber"),
      barRow("Expenses Logged", fmtInr(s.expensesInr), (s.expensesInr / maxVal) * 100, "fill-crimson"),
      barRow("Refunds", fmtInr(s.refundedInrEquiv), (s.refundedInrEquiv / maxVal) * 100, "fill-crimson"),
      barRow("Net Profit (Bachha)", fmtInr(s.netProfitInr), (Math.max(0, s.netProfitInr) / maxVal) * 100, s.netProfitInr >= 0 ? "fill-ink" : "fill-crimson")
    ].join("");

    const entries = Object.entries(a.byDocType || {}).sort((x, y) => y[1] - x[1]);
    if (!entries.length) {
      $("docTypesChart").innerHTML = `<p style="font-size:13px;color:var(--ink-muted)">No anonymous scan events yet.</p>`;
      return;
    }
    const maxD = Math.max(...entries.map((e) => e[1]), 1);
    const labelMap = {
      job_offer: "Job Offer / Employment",
      freelance: "Freelance / Client",
      rent_lease: "Rent / Lease",
      scam: "WhatsApp / Loan Scam",
      insurance: "Health Insurance",
      tax_notice: "GST / Tax Notice",
      loan: "Loan / Credit",
      general: "General Contract"
    };
    $("docTypesChart").innerHTML = entries
      .map(([k, v]) => barRow(labelMap[k] || k, `${v} scans`, (v / maxD) * 100, "fill-emerald"))
      .join("");
  }

  function renderPayments() {
    const q = ($("paymentSearch").value || "").trim().toLowerCase();
    const st = $("paymentStatusFilter").value;
    const rows = (currentData.payments || []).filter((p) => {
      if (st !== "all" && p.status !== st) return false;
      if (q) {
        const hay = `${p.email} ${p.paymentId} ${p.orderId} ${p.planName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const tbody = $("paymentsBody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--ink-muted)">No matching transactions.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((p) => {
        const cls = p.status === "captured" ? "severity-good" : p.status === "refunded" ? "severity-warning" : "severity-critical";
        const dateStr = (p.createdAt || "").slice(0, 10);
        return `<tr>
          <td style="font-family:var(--font-mono);font-size:12px">${esc(dateStr)}</td>
          <td>${esc(p.email)}</td>
          <td>${esc(p.planName)}</td>
          <td style="font-family:var(--font-mono);font-size:11.5px">${esc(p.paymentId)}</td>
          <td style="font-weight:600">${esc(fmtMoney(p.amount, p.currency))}</td>
          <td style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted)">${esc(fmtMoney(p.fee || 0, p.currency))}</td>
          <td>${esc(p.source || "checkout")}</td>
          <td><span class="severity-tag ${cls}">${esc(p.status)}</span></td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-toggle-refund="${esc(p.paymentId)}">${p.status === "refunded" ? "Restore" : "Refund"}</button></td>
        </tr>`;
      })
      .join("");

    tbody.querySelectorAll("[data-toggle-refund]").forEach((btn) => {
      btn.addEventListener("click", () => toggleRefund(btn.getAttribute("data-toggle-refund")));
    });
  }

  function renderExpenses() {
    const rows = currentData.expenses || [];
    const tbody = $("expensesBody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--ink-muted)">No expenses logged yet (hosting on Vercel free tier = ₹0!).</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map((e) => {
        const amt = e.currency === "USD" ? `$${Number(e.amount).toFixed(2)}` : `₹${Number(e.amount).toLocaleString("en-IN")}`;
        return `<tr>
          <td style="font-family:var(--font-mono);font-size:12px">${esc(e.date)}</td>
          <td>${esc(e.title)}</td>
          <td>${esc(e.category)}</td>
          <td style="font-weight:600;color:var(--crimson)">${esc(amt)}</td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-del-exp="${esc(e.id)}">Delete</button></td>
        </tr>`;
      })
      .join("");

    tbody.querySelectorAll("[data-del-exp]").forEach((btn) => {
      btn.addEventListener("click", () => deleteExpense(btn.getAttribute("data-del-exp")));
    });
  }

  async function apiCall(method, body) {
    const res = await fetch("/api/admin-data", {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: authToken ? `Bearer ${authToken}` : ""
      },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function loadLive() {
    const data = await apiCall("GET");
    currentData = data;
    isDemo = false;
    renderDashboard();
  }

  async function toggleRefund(paymentId) {
    if (isDemo) {
      const target = currentData.payments.find((p) => p.paymentId === paymentId);
      if (target) target.status = target.status === "refunded" ? "captured" : "refunded";
      recomputeDemoSummary(currentData);
      renderDashboard();
      showToast("Updated refund status in Sandbox Demo.");
      return;
    }
    try {
      const res = await apiCall("POST", { action: "mark_refunded", paymentId });
      currentData.payments = res.payments;
      currentData.summary = res.summary;
      renderDashboard();
      showToast("Payment status updated.");
    } catch (err) {
      showToast(err.message);
    }
  }

  async function deleteExpense(id) {
    if (isDemo) {
      currentData.expenses = currentData.expenses.filter((e) => e.id !== id);
      recomputeDemoSummary(currentData);
      renderDashboard();
      showToast("Expense removed from Sandbox Demo.");
      return;
    }
    try {
      const res = await apiCall("POST", { action: "delete_expense", id });
      currentData.expenses = res.expenses;
      currentData.summary = res.summary;
      renderDashboard();
      showToast("Expense deleted.");
    } catch (err) {
      showToast(err.message);
    }
  }

  function exportCsv(filename, headers, rows) {
    const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const content = [headers.map(csvCell).join(",")]
      .concat(rows.map((r) => r.map(csvCell).join(",")))
      .join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${filename}`);
  }

  function init() {
    $("adminLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("adminLoginError").textContent = "";
      const password = $("adminPasswordInput").value;
      try {
        const res = await fetch("/api/admin-data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "login", password })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Sign-in failed.");
        authToken = data.token;
        try { sessionStorage.setItem(TOKEN_KEY, authToken); } catch {}
        $("adminPasswordInput").value = "";
        await loadLive();
        showToast("Signed in to Live Founder Ledger.");
      } catch (err) {
        $("adminLoginError").textContent = err.message;
      }
    });

    $("btnOpenDemoAdmin").addEventListener("click", () => {
      isDemo = true;
      currentData = buildDemoState();
      recomputeDemoSummary(currentData);
      renderDashboard();
      showToast("Opened Sandbox Demo preview (clearly labeled sample data).");
    });

    $("btnAdminLogout").addEventListener("click", () => {
      authToken = "";
      currentData = null;
      isDemo = false;
      try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
      $("adminDashboardView").style.display = "none";
      $("adminLoginView").style.display = "block";
      $("btnAdminLogout").style.display = "none";
      $("adminModeBadge").style.display = "none";
      showToast("Signed out.");
    });

    $("btnRefreshAdmin").addEventListener("click", () => {
      if (isDemo) {
        recomputeDemoSummary(currentData);
        renderDashboard();
        showToast("Demo data refreshed.");
      } else {
        loadLive().then(() => showToast("Live data refreshed.")).catch((e) => showToast(e.message));
      }
    });

    $("paymentSearch").addEventListener("input", renderPayments);
    $("paymentStatusFilter").addEventListener("change", renderPayments);

    $("expenseForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = $("expTitle").value.trim();
      const category = $("expCategory").value;
      const amount = Number($("expAmount").value);
      const currency = $("expCurrency").value;
      if (!title || !amount) return;

      if (isDemo) {
        currentData.expenses.unshift({
          id: `exp_demo_${Date.now()}`,
          title,
          category,
          amount,
          currency,
          date: new Date().toISOString().slice(0, 10)
        });
        recomputeDemoSummary(currentData);
        renderDashboard();
        $("expenseForm").reset();
        showToast("Expense logged — Net Profit updated!");
        return;
      }

      try {
        const res = await apiCall("POST", { action: "add_expense", title, category, amount, currency });
        currentData.expenses = res.expenses;
        currentData.summary = res.summary;
        renderDashboard();
        $("expenseForm").reset();
        showToast("Expense saved to ledger.");
      } catch (err) {
        showToast(err.message);
      }
    });

    $("manualPaymentForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = $("manPayEmail").value.trim();
      const planName = $("manPayPlan").value.trim();
      const amount = Number($("manPayAmount").value);
      const currency = $("manPayCurrency").value;
      if (!email || !amount) return;

      if (isDemo) {
        currentData.payments.unshift({
          id: `pay_man_${Date.now()}`,
          orderId: `manual_${Date.now()}`,
          paymentId: `man_${Date.now().toString(36)}`,
          email,
          planName,
          amount: Math.round(amount * 100),
          fee: 0,
          currency,
          status: "captured",
          source: "manual",
          createdAt: new Date().toISOString()
        });
        recomputeDemoSummary(currentData);
        renderDashboard();
        $("manualPaymentForm").reset();
        showToast("Manual payment logged — Gross & Net Profit updated!");
        return;
      }

      try {
        const res = await apiCall("POST", { action: "add_manual_payment", email, planName, amount, currency });
        currentData.payments = res.payments;
        currentData.summary = res.summary;
        renderDashboard();
        $("manualPaymentForm").reset();
        showToast("Manual payment saved.");
      } catch (err) {
        showToast(err.message);
      }
    });

    $("btnExportPaymentsCsv").addEventListener("click", () => {
      if (!currentData) return;
      exportCsv(
        "clausezero-payments.csv",
        ["Date", "Email", "Plan", "Order ID", "Payment ID", "Currency", "Amount", "Fee", "Source", "Status"],
        currentData.payments.map((p) => [
          (p.createdAt || "").slice(0, 10),
          p.email,
          p.planName,
          p.orderId,
          p.paymentId,
          p.currency,
          (p.amount / 100).toFixed(2),
          ((p.fee || 0) / 100).toFixed(2),
          p.source,
          p.status
        ])
      );
    });

    $("btnExportExpensesCsv").addEventListener("click", () => {
      if (!currentData) return;
      exportCsv(
        "clausezero-expenses.csv",
        ["Date", "Title", "Category", "Currency", "Amount"],
        currentData.expenses.map((e) => [e.date, e.title, e.category, e.currency, e.amount])
      );
    });

    // Resume live session if present
    try {
      const saved = sessionStorage.getItem(TOKEN_KEY);
      if (saved) {
        authToken = saved;
        loadLive().catch(() => {
          authToken = "";
          sessionStorage.removeItem(TOKEN_KEY);
        });
      }
    } catch {}
  }

  document.addEventListener("DOMContentLoaded", init);
})();
