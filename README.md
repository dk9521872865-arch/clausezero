# ClauseZero — Zero-Leak Private AI Document & Trap Analyzer

**Founder:** Dharmendra  
Ecosystem: [Nuload](https://nuload.vercel.app) • [ATSPulse AI](https://atspulse-ai.vercel.app) • [DD BillBook](https://dd-billbook.vercel.app) • [RekonSheet](https://rekonsheet.vercel.app)

## Features Ready Out of the Box
- **Zero-Upload Local Inspection:** Parses `.pdf`, `.docx`, `.txt`, `.md`, `.csv` or pasted text strictly in browser RAM.
- **Browser-RAM PII Redaction Shield:** Auto-masks Aadhaar, PAN, GSTIN, UPI IDs, IFSC, US SSN, IBAN, Luhn-verified Cards, Bank Accounts, Phones, Emails, URLs, PIN/ZIP, and custom names.
- **40+ India + Global Trap & Scam Rules:** Fairness Score (0–100), quoted snippets, English + Hinglish explanations, missing protections, key facts, checklists, reply drafts, Print/PDF, `.txt` & `.json` exports.
- **Word-by-Word Redline Diff & Safe AI Prompt Pack (+ Optional BYOK).**
- **Razorpay Production Integration (`/api/razorpay-*`):** Server-side tamper-proof order creation, HMAC-SHA256 signature verification, and webhook handling (`payment.captured`, `payment.failed`, `refund.created`).
- **Founder Admin Console (`/admin.html`):** Authenticated P&L dashboard tracking INR + USD revenue (*kitna aaya*), gateway fees, refunds & expenses (*kitna gaya*), net profit, anonymous usage analytics, manual UPI entries, and CSV exports — **zero user documents ever visible.**

## Vercel Environment Variables (2-Minute Setup)
After importing the GitHub repo in Vercel, add these under **Project Settings → Environment Variables** (see `.env.example`):
1. `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` (same Razorpay account as your 4 other sites — test with `rzp_test_...` first, then switch to `rzp_live_...`)
2. `RAZORPAY_WEBHOOK_SECRET` (point Razorpay webhook to `https://<your-domain>/api/razorpay-webhook` with `payment.captured`, `payment.failed`, `refund.created`)
3. `ADMIN_PASSWORD` & `ADMIN_TOKEN_SECRET` (protects `/admin.html`)
4. `KV_REST_API_URL` & `KV_REST_API_TOKEN` (free Upstash Redis / Vercel KV for permanent ledger persistence)

## Google Search Console Checklist
1. Verify canonical URL (`https://clausezero-in.vercel.app`) matches your live Vercel domain across HTML files, `robots.txt`, and `sitemap.xml`.
2. Submit `/sitemap.xml` in Google Search Console (`/admin.html` and `/api/` are blocked via `robots.txt` + `noindex`).
3. Cross-link from **Nuload**, **ATSPulse AI**, **DD BillBook**, and **RekonSheet**.

See [EARNING_PLAN.md](./EARNING_PLAN.md) for the full dual-currency monetization & ₹1L+/month roadmap.
