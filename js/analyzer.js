/**
 * ClauseZero — Deterministic Clause, Trap & Scam Analysis Engine (India + Global)
 * 100% Client-Side. Zero hallucinations. Bilingual (English + Hinglish).
 */
(function () {
  const DOC_TYPES = {
    scam: {
      label: "Scam / Phishing / Fraud Message",
      labelHi: "Scam / Fraud / Fake Offer Alert",
      keywords: [
        "otp", "urgent", "pre-approved", "zero cibil", "processing fee",
        "telegram task", "work-from-home", "expires in", "sim will be blocked",
        "account will be blocked", "do not tell anyone", "guaranteed return",
        "zero risk", "bit.ly", "lottery", "kyc suspended", "refund deposit",
        "remote verification app", "anydesk", "teamviewer", "rbi scheme"
      ],
      eco: {
        title: "Need to verify a PDF safely without uploading it?",
        cta: "Open Nuload Zero-Upload Studio",
        url: "https://nuload.vercel.app"
      }
    },
    tax_notice: {
      label: "Tax / GST / Legal Notice",
      labelHi: "Tax / GST / Legal Notice",
      keywords: [
        "gstin", "gstr-3b", "gstr-2b", "gstr-1", "show cause notice", "cgst act",
        "drc-01", "asmt-10", "section 73", "section 74", "section 148", "income tax",
        "input tax credit", "itc", "ex-parte", "adjudication", "demand notice",
        "irs notice", "cp2000", "deficiency notice", "legal notice", "summons"
      ],
      eco: {
        title: "Convert bank statement PDFs to Excel, QuickBooks, Xero or Tally XML with RekonSheet",
        cta: "Open RekonSheet",
        url: "https://rekonsheet.vercel.app"
      }
    },
    insurance: {
      label: "Insurance Policy / Claim Terms",
      labelHi: "Insurance Policy / Claim Conditions",
      keywords: [
        "sum insured", "pre-existing", "waiting period", "room rent", "sub-limit",
        "co-payment", "co-pay", "deductible", "proportionate deduction", "policyholder",
        "hospitalization", "exclusions", "claim", "tpa", "cashless", "consumables"
      ],
      eco: {
        title: "Compress or merge hospital bills & policy PDFs privately on Nuload",
        cta: "Open Nuload PDF Studio",
        url: "https://nuload.vercel.app"
      }
    },
    rent_lease: {
      label: "Rent / Residential or Commercial Lease",
      labelHi: "Rent / Lease Agreement",
      keywords: [
        "landlord", "tenant", "lessor", "lessee", "monthly rent", "security deposit",
        "lock-in", "leave and license", "premises", "vacate", "eviction",
        "painting", "escalation", "sublet", "leased"
      ],
      eco: {
        title: "Running a shop or rented space? Track bills & rent digitally on DD BillBook",
        cta: "Open DD BillBook",
        url: "https://dd-billbook.vercel.app"
      }
    },
    job_offer: {
      label: "Job Offer / Employment Contract",
      labelHi: "Job Offer / Employment Agreement",
      keywords: [
        "offer of appointment", "employment", "ctc", "base salary", "variable",
        "bonus", "training bond", "service bond", "relieving letter", "notice period",
        "severance", "probation", "non-compete", "moonlighting", "experience certificate",
        "employee", "employer", "joining date"
      ],
      eco: {
        title: "Applying to more roles? Optimize your resume ATS score on ATSPulse AI",
        cta: "Check Resume on ATSPulse AI",
        url: "https://atspulse-ai.vercel.app"
      }
    },
    freelance: {
      label: "Freelance / Service / Client Contract",
      labelHi: "Freelance / Agency / Client Contract",
      keywords: [
        "independent contractor", "contractor", "scope of work", "deliverables",
        "revisions", "milestone", "net 30", "net 60", "net 90", "pay-when-paid",
        "kill fee", "retainer", "master service", "statement of work", "client",
        "invoice", "indemnify"
      ],
      eco: {
        title: "Generate clean GST invoices & track client payments with DD BillBook",
        cta: "Open DD BillBook",
        url: "https://dd-billbook.vercel.app"
      }
    },
    loan: {
      label: "Loan / Credit / Financing Agreement",
      labelHi: "Loan / EMI / Credit Terms",
      keywords: [
        "emi", "apr", "interest rate", "foreclosure", "prepayment penalty",
        "bounce charge", "default interest", "collateral", "guarantor", "repayment",
        "loan amount", "borrower", "lender", "penal interest"
      ],
      eco: {
        title: "Convert loan statements PDF to Excel CSV privately in your browser",
        cta: "Use Nuload PDF to CSV",
        url: "https://nuload.vercel.app"
      }
    },
    general: {
      label: "General Agreement / Terms / NDA",
      labelHi: "General Contract / Terms / NDA",
      keywords: [],
      eco: {
        title: "Prepare, merge, sign & scrub PDF metadata privately with Nuload",
        cta: "Open Nuload Studio",
        url: "https://nuload.vercel.app"
      }
    }
  };

  /**
   * 42 Weighted Real-World Rules (India + Global)
   * severity: critical (-18), warning (-9), info (-2), good (+6)
   */
  const RULES = [
    // --- SCAM & PHISHING RULES ---
    {
      id: "scam_advance_fee",
      category: "Scam Signal",
      severity: "critical",
      weight: 28,
      regex: /(?:processing\s+fee|registration\s+fee|verification\s+deposit|refundable\s+[^.\n]{0,30}(?:fee|deposit|charge)|gst\s+verification\s+deposit|pay\s+(?:₹|rs\.?|inr|\$)?\s*[\d,]+\s+to\s+release)/i,
      title: "Advance Fee / Deposit Trap",
      titleHi: "Pehle Paisa Maangne Wala Trap (Advance Fee Scam)",
      meaning: "Asks you to pay an upfront 'processing', 'GST', or 'refundable' deposit to receive a loan, job, or prize. Legitimate lenders deduct fees from the loan amount and real employers never ask for money.",
      meaningHi: "Loan ya job dene se pehle 'processing fee' ya 'refundable deposit' maang raha hai. Real banks fee loan se katte hain aur real company kabhi paisa nahi maangti.",
      fix: "Do NOT pay anything. Block the sender and report to cybercrime.gov.in (India: dial 1930) or reportfraud.ftc.gov (US)."
    },
    {
      id: "scam_otp_kyc",
      category: "Identity Theft",
      severity: "critical",
      weight: 30,
      regex: /(?:share\s+your\s+otp|send\s+otp|share\s+(?:your\s+)?(?:aadhaar|pan|cvv|pin)|otp\s+and\s+(?:aadhaar|pan)|anydesk|teamviewer|remote\s+verification\s+app)/i,
      title: "OTP / KYC / Remote Access Request",
      titleHi: "OTP, Aadhaar/PAN ya Remote App Maanga Ja Raha Hai",
      meaning: "Requests your OTP, ID photos on WhatsApp, or remote screen-control apps. This can empty your bank account or be used for identity theft within minutes.",
      meaningHi: "WhatsApp par OTP, Aadhaar/PAN photo ya AnyDesk jaisa remote app maangna seedha bank fraud ka sabse bada nishaan hai.",
      fix: "Never share OTPs, PINs, or install APK/remote access apps from links sent over SMS or WhatsApp."
    },
    {
      id: "scam_urgency",
      category: "Psychological Pressure",
      severity: "critical",
      weight: 18,
      regex: /(?:expires?\s+in\s+\d+\s*(?:min|hour)|act\s+immediately|account\s*(?:\/\s*sim)?\s*will\s+be\s+blocked|sim\s+will\s+be\s+blocked|do\s+not\s+tell\s+anyone|reply\s+yes\s+immediately|final\s+approval\s+notice)/i,
      title: "Extreme Urgency & Secrecy Pressure",
      titleHi: "Jaldi & Chhup Kar Kaam Karne Ka Pressure",
      meaning: "Uses fear (account/SIM block, expiring in hours) and secrecy ('do not tell anyone') to stop you from verifying with family or your bank.",
      meaningHi: "Darr aur jaldi dikhakar ('2 ghante mein expire', 'kisi ko mat batana') aapko sochne ka mauka nahi diya ja raha.",
      fix: "Pause immediately. Independently call your bank or official helpline using the number on the back of your card or official website."
    },
    {
      id: "scam_unrealistic_offer",
      category: "Fraud Indicator",
      severity: "critical",
      weight: 22,
      regex: /(?:zero\s+cibil|without\s+cibil|guaranteed\s+return|zero\s+risk|telegram\s+task|daily\s+payout|paying\s+(?:₹|rs\.?|\$)\s*[\d,]+\s+daily|2%\s+annual\s+interest|pre-approved[^.\n]{0,40}loan)/i,
      title: "Too-Good-To-Be-True Offer",
      titleHi: "Jhoota / Unrealistic Lalach (Zero Risk / Task Job)",
      meaning: "Promises guaranteed returns, Telegram task income, or 2% instant loans with zero credit check — classic signatures of organized task scams and fake loan traps.",
      meaningHi: "Zero risk, Telegram task se roz kamai, ya bina CIBIL 2% loan — yeh 100% fake loan aur task scams ke classic patterns hain.",
      fix: "Ignore and block. Verify every loan provider against official RBI-regulated NBFC/bank lists (or local financial regulator)."
    },
    {
      id: "scam_short_link",
      category: "Phishing Link",
      severity: "warning",
      weight: 12,
      regex: /(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|goo\.gl|\[LINK_REDACTED\]|\.apk\b)/i,
      title: "Shortened or Unverified Link Detected",
      titleHi: "Chhupa Hua / Suspicious Link Mila",
      meaning: "Uses shortened URLs or hidden links that mask the true destination domain, often leading to phishing pages or malicious apps.",
      meaningHi: "Short link ya unverified link asli website ka naam chhupa deta hai — isse malware ya fake login page khul sakta hai.",
      fix: "Never tap links in unexpected messages. Manually type the official organization URL into your browser."
    },

    // --- EMPLOYMENT / JOB OFFER RULES ---
    {
      id: "emp_bond",
      category: "Employment Lock-In",
      severity: "critical",
      weight: 20,
      regex: /(?:service\s+bond|training\s+bond|employment\s+bond|liquidated\s+damages|withhold[^.\n]{0,30}relieving\s+letter|before\s+receiving\s+your\s+relieving)/i,
      title: "Service / Training Bond & Penalty Trap",
      titleHi: "Training Bond aur Relieving Letter Rokne Ka Trap",
      meaning: "Locks you into staying for months/years under threat of heavy liquidated damages or withholding your relieving letter/experience certificate.",
      meaningHi: "Chhodne par bhaari jurmana (liquidated damages) ya relieving letter rokne ki shart hai. India mein reasonable actual training cost ke alawa arbitrary penalties challenge ho sakti hain.",
      fix: "Request removal of the bond OR cap reimbursement strictly to documented external training cost, pro-rated monthly, with a guarantee of relieving letter issuance."
    },
    {
      id: "emp_notice_asymmetry",
      category: "Notice Period",
      severity: "warning",
      weight: 11,
      regex: /(?:90[\s-]?day|three[\s-]?month|3[\s-]?month)[^.\n]{0,40}notice|without\s+early\s+buyout|without\s+notice\s+or\s+severance/i,
      title: "Long / One-Sided Notice Period",
      titleHi: "Lamba ya Ek-Tarfa Notice Period (Bina Buyout)",
      meaning: "A 90-day notice without buyout hurts future job switches, while letting the employer terminate immediately with zero severance creates asymmetric risk.",
      meaningHi: "Aapke liye 90 din ka notice bina buyout, aur company ke liye turant nikaalne ka haq — yeh unfair imbalance hai.",
      fix: "Negotiate mutual notice (30–60 days each side) and add a written notice-pay buyout option."
    },
    {
      id: "emp_variable_ctc",
      category: "Compensation",
      severity: "warning",
      weight: 10,
      regex: /(?:variable\s+(?:pay|bonus|performance)|at\s+management\s+discretion|discretionary\s+bonus|net\s+45\s+days\s+after\s+each\s+month)/i,
      title: "High Discretionary Variable CTC / Delayed Salary",
      titleHi: "Variable Pay / Salary Delay Ka Risk",
      meaning: "A large bonus marked 'purely at management discretion' is not guaranteed income. Also watch for delayed payroll cycles beyond standard monthly dates.",
      meaningHi: "Variable bonus ko company apni marzi se zero bhi kar sakti hai. Isse fixed in-hand salary kaafi kam ho jati hai.",
      fix: "Ask for a written CTC breakdown showing fixed monthly base pay, exact bonus criteria, and a guaranteed salary payout date (e.g., 1st–7th of each month)."
    },
    {
      id: "emp_non_compete",
      category: "Career Restriction",
      severity: "critical",
      weight: 16,
      regex: /(?:non[\s-]?compete|not\s+join,\s*advise,\s*or\s+start\s+any\s+competing|post[\s-]?termination[^.\n]{0,60}(?:competing|competitor))/i,
      title: "Broad Post-Termination Non-Compete",
      titleHi: "Job Chhodne Ke Baad Kaam Karne Par Rok (Non-Compete)",
      meaning: "Restricts you from working in your own industry or starting a project after leaving. (In India, Sec. 27 of the Indian Contract Act generally voids post-employment non-competes, and many US states also restrict them.)",
      meaningHi: "Job chhodne ke baad bhi competitor join karne ya side project par rok. India (Sec. 27) aur kayi deshon mein post-job non-compete legally enforceable nahi hota, par daraane ke liye daalte hain.",
      fix: "Strike out post-termination non-compete language or replace it with standard confidentiality + client non-solicitation only."
    },
    {
      id: "emp_ip_moonlight",
      category: "Intellectual Property",
      severity: "warning",
      weight: 12,
      regex: /(?:personal\s+devices|weekends,\s*or\s+outside\s+office\s+hours|all\s+code,\s*designs,\s*ideas[^.\n]{0,60}exclusive\s+perpetual\s+property)/i,
      title: "Overbroad IP Grab (Personal / Weekend Projects)",
      titleHi: "Weekend aur Personal Code Par Bhi Company Ka Haq",
      meaning: "Claims company ownership over ideas or code built on your own laptop, weekends, or personal time unrelated to your job.",
      meaningHi: "Office ke bahar, apne laptop par aur weekend mein banaye personal projects ka ownership bhi company maang rahi hai.",
      fix: "Limit IP assignment strictly to work created using Company resources OR directly related to the Company's business during assigned duties."
    },
    {
      id: "emp_one_sided_arbitration",
      category: "Dispute Resolution",
      severity: "warning",
      weight: 10,
      regex: /(?:sole\s+arbitrator\s+appointed\s+exclusively\s+by\s+the\s+(?:company|client)|waiv(?:e|er)\s+of\s+(?:class\s+action|jury\s+trial))/i,
      title: "One-Sided Arbitration / Unilateral Arbitrator",
      titleHi: "Arbitrator Sirf Company Chhunegi (Biased Dispute Clause)",
      meaning: "Giving one party sole power to pick the arbitrator creates an unfair dispute process. (Indian Supreme Court rulings also restrict unilateral arbitrator appointments.)",
      meaningHi: "Agar jhagda ho to faisla karne wala arbitrator akeli company chhunegi — yeh aapke against bias create karta hai.",
      fix: "Change to a mutually appointed neutral arbitrator or standard local civil/labor court jurisdiction."
    },

    // --- FREELANCE / CLIENT CONTRACT RULES ---
    {
      id: "free_unlimited_rev",
      category: "Scope Creep",
      severity: "critical",
      weight: 16,
      regex: /(?:unlimited\s+revisions|additional\s+work\s+as\s+requested[^.\n]{0,40}without\s+additional|final\s+written\s+satisfaction)/i,
      title: "Unlimited Revisions / Scope Creep Trap",
      titleHi: "Unlimited Revisions aur Free Extra Kaam Ka Trap",
      meaning: "Lets the client keep demanding free changes indefinitely with no cap and hold approval hostage based on subjective 'satisfaction'.",
      meaningHi: "Client bina extra paise diye kitne bhi changes maang sakta hai aur 'satisfy nahi hua' bolkar payment rok sakta hai.",
      fix: "Cap revisions to 2–3 rounds per milestone, define objective acceptance criteria, and price extra requests via a written Change Order."
    },
    {
      id: "free_net90_pwp",
      category: "Payment Risk",
      severity: "critical",
      weight: 18,
      regex: /(?:net\s*(?:60|90|120)|pay[\s-]?when[\s-]?paid|following\s+client'?s\s+own\s+collection|no\s+late\s+payment\s+interest|no\s+kill\s+fee)/i,
      title: "Delayed Payment / Pay-When-Paid / Zero Kill Fee",
      titleHi: "Net 60–90 Delay aur 'Client Ko Mile Tab Denge' Risk",
      meaning: "Pushes payout 60–90 days out or ties your payment to whether the client gets paid by their own customer — plus zero cancellation protection.",
      meaningHi: "60–90 din late payment, ya client ka end-customer na de to aapka paisa bhi gaya. Cancel hone par koi kill fee bhi nahi.",
      fix: "Negotiate 30–50% upfront deposit, Net 15 terms, 1.5%/month late fee, remove pay-when-paid, and add a 25–50% kill fee."
    },
    {
      id: "free_ip_before_pay",
      category: "IP Ownership",
      severity: "critical",
      weight: 18,
      regex: /(?:prior\s+to\s+and\s+regardless\s+of\s+whether\s+payment|transfer\s+in\s+full\s+to\s+client\s+upon\s+creation|underlying\s+reusable\s+tools\s+automatically\s+transfer)/i,
      title: "IP Transfers Before Full Payment",
      titleHi: "Payment Milne Se Pehle Hi Saara Rights Transfer",
      meaning: "Hands over full legal ownership of your work AND your reusable templates/tools even if the client never pays you.",
      meaningHi: "Agar client paise na de tab bhi aapke kaam, source files aur reusable tools ka maalik wo ban jayega.",
      fix: "Make IP transfer strictly conditional: 'Ownership transfers only upon receipt of full and final payment.' Retain rights to pre-existing/reusable tools."
    },
    {
      id: "free_uncapped_indemnity",
      category: "Liability Exposure",
      severity: "critical",
      weight: 19,
      regex: /(?:uncapped\s+(?:personal\s+)?liability|unlimited\s+liability|indemnify[^.\n]{0,80}(?:indirect\s+damages|lost\s+profits|any\s+and\s+all\s+claims))/i,
      title: "Uncapped Liability / Broad Indemnification",
      titleHi: "Unlimited Personal Liability (Bada Financial Risk)",
      meaning: "Exposes your personal savings to unlimited claims including indirect damages and lost profits far beyond the contract fee.",
      meaningHi: "Koi bhi problem hone par aap par contract value se hazaaron guna bada jurmana ya case lag sakta hai — aapki personal savings tak risk mein.",
      fix: "Cap total liability strictly to 'the fees actually paid by Client in the preceding 3–12 months' and exclude indirect/consequential damages."
    },
    {
      id: "gen_auto_renewal",
      category: "Renewal Trap",
      severity: "warning",
      weight: 10,
      regex: /(?:automatically\s+renew|auto[\s-]?renew|successive\s+12[\s-]?month\s+periods)/i,
      title: "Automatic Renewal Lock-In",
      titleHi: "Auto-Renewal (Yaad Na Rahe To Ek Saal Aur Cut Jayega)",
      meaning: "Automatically locks you into another billing term unless you cancel well in advance (often 30–60 days before renewal).",
      meaningHi: "Agar deadline se pehle cancel email nahi bheja to automatically agle term ke paise ya commitment lag jayega.",
      fix: "Switch to mutual written renewal OR require a 30-day advance email reminder before any renewal charge, with a 15-day cancellation window."
    },
    {
      id: "free_industry_ban",
      category: "Exclusivity",
      severity: "warning",
      weight: 12,
      regex: /(?:may\s+not\s+work\s+for\s+any\s+client\s+in\s+the\s+[^.\n]{0,40}industry|worldwide\s+exclusiv)/i,
      title: "Industry-Wide Client Ban",
      titleHi: "Poori Industry Mein Kaam Karne Par Rok",
      meaning: "Stops you from earning from any client in an entire sector (e.g., SaaS or e-commerce) worldwide after a single gig ends.",
      meaningHi: "Ek project ke baad 1–2 saal tak poori industry mein kisi aur client ke saath kaam nahi kar sakte — yeh aapki income band kar sakta hai.",
      fix: "Replace with narrow non-solicitation of named direct competitors only, or remove post-term exclusivity completely."
    },

    // --- RENT / LEASE RULES ---
    {
      id: "rent_deposit_forfeit",
      category: "Security Deposit",
      severity: "critical",
      weight: 18,
      regex: /(?:non[\s-]?refundable\s+(?:painting|cleaning|deposit|refurbishment)|automatically\s+deducted[^.\n]{0,50}regardless\s+of\s+actual\s+condition|entire\s+security\s+deposit\s+shall\s+be\s+forfeited|no\s+fixed\s+refund\s+timeline)/i,
      title: "Unfair Deposit Deduction / No Refund Timeline",
      titleHi: "Security Deposit Katne Ya Wapas Na Milne Ka Trap",
      meaning: "Lets the landlord deduct hefty painting/cleaning fees even if the home is spotless, forfeit the whole deposit during lock-in, or delay refund indefinitely.",
      meaningHi: "Ghar sahi rakhne par bhi 1–2 mahine ka deposit automatically kaatna aur refund ki koi fix date na hona sabse common rent trap hai.",
      fix: "Limit deductions to documented damages beyond normal wear & tear (with invoices). Mandate full refund within 15–30 days of handing back keys."
    },
    {
      id: "rent_hike_arbitrary",
      category: "Rent Escalation",
      severity: "warning",
      weight: 12,
      regex: /(?:revised\s+upward\s+by\s+(?:1[5-9]|[2-9]\d)%|at\s+the\s+landlord'?s\s+sole\s+discretion|15\s+days\s+verbal\s+notice)/i,
      title: "Steep or Arbitrary Rent Hike",
      titleHi: "Manmani Rent Increase (15%+ ya Verbal Notice)",
      meaning: "A 15%+ hike or arbitrary revision on short verbal notice can force you to move out unexpectedly. Standard escalation is usually 5–10% annually.",
      meaningHi: "Har saal 15%+ ya sirf bol kar (verbal) rent badhane ka haq. Standard annual increase 5–10% hi hona chahiye.",
      fix: "Fix rent escalation at 5–8% (or market standard) strictly after 11/12 months with written notice only."
    },
    {
      id: "rent_lockin_asymmetry",
      category: "Lock-In & Exit",
      severity: "warning",
      weight: 12,
      regex: /(?:lock[\s-]?in\s+period\s+for\s+the\s+tenant[^.\n]{0,120}(?:15\s+days\s+notice|vacate\s+with)|vacate\s+with\s+15\s+days\s+notice)/i,
      title: "One-Sided Lock-In Period",
      titleHi: "Sirf Tenant Par Lock-In, Landlord Kabhi Bhi Nikaal Sakta Hai",
      meaning: "You are locked in for 11 months, but the landlord can ask you to leave in just 15 days — unfair risk of sudden relocation.",
      meaningHi: "Aap 11 mahine se pehle nahi chhod sakte, par landlord 15 din bolkar ghar khali karwa sakta hai.",
      fix: "Make lock-in mutual for both parties and require at least 30–60 days written exit notice each way."
    },
    {
      id: "rent_no_notice_entry",
      category: "Privacy Rights",
      severity: "critical",
      weight: 15,
      regex: /(?:enter\s+the\s+(?:leased\s+)?premises\s+at\s+any\s+time\s+without\s+prior\s+notice|enter\s+without\s+notice)/i,
      title: "Landlord Entry Without Notice",
      titleHi: "Bina Bataye Ghar Mein Aane Ka Haq (Privacy Violation)",
      meaning: "Allows entry into your home anytime without notice, violating quiet enjoyment and family privacy.",
      meaningHi: "Landlord ya agents bina inform kiye kabhi bhi aapke ghar mein aa sakte hain — privacy aur safety ke liye unsafe hai.",
      fix: "Require at least 24 hours prior written notice for non-emergency inspections, scheduled at mutually convenient hours."
    },
    {
      id: "rent_major_repairs",
      category: "Maintenance Cost",
      severity: "warning",
      weight: 10,
      regex: /(?:major\s+structural[^.\n]{0,60}borne\s+solely\s+by\s+the\s+tenant|all\s+structural[^.\n]{0,40}repairs[^.\n]{0,20}tenant)/i,
      title: "Tenant Forced to Pay Major Structural Repairs",
      titleHi: "Badi Structural Repair Ka Kharcha Bhi Tenant Par",
      meaning: "Major plumbing, electrical wiring, leakage, and structural repairs belong to the property owner — not a temporary tenant.",
      meaningHi: "Deewar, seepage, wiring, ya pipeline ki badi repair ghar maalik ki zimmedari hoti hai, tenant ki nahi.",
      fix: "Clarify that tenants handle minor day-to-day wear (bulbs/taps) and landlord covers all major structural, plumbing, and electrical repairs."
    },

    // --- INSURANCE RULES ---
    {
      id: "ins_room_rent",
      category: "Claim Reduction Trap",
      severity: "critical",
      weight: 19,
      regex: /(?:room\s+rent\s+is\s+capped|proportionate\s+deduction|sub[\s-]?limit)/i,
      title: "Room Rent Sub-Limit & Proportionate Deduction",
      titleHi: "Room Rent Limit = Hospital Bill Ka Bada Hissa Aapke Jeb Se",
      meaning: "If your room costs even slightly above the cap (e.g., 1% of sum insured), insurers cut doctor, surgeon, and test bills in the same ratio — often slashing payouts by 40–50%.",
      meaningHi: "Agar room cap se mehnga hua to sirf room ka nahi — doctor, surgery aur ICU ka bill bhi proportionate kaat diya jata hai!",
      fix: "Prefer policies with 'No room rent capping / Any room category' before purchasing or porting."
    },
    {
      id: "ins_copay_deductible",
      category: "Out-of-Pocket Cost",
      severity: "warning",
      weight: 12,
      regex: /(?:co[\s-]?pay(?:ment)?\s+applies|mandatory\s+(?:1[5-9]|[2-9]\d)%\s+co[\s-]?pay|per[\s-]?claim\s+deductible)/i,
      title: "Mandatory Co-Payment / Deductible",
      titleHi: "Har Claim Mein Apni Jeb Se 20%+ Bharna Padega",
      meaning: "Forces you to pay a flat deductible and/or percentage of every hospital bill out-of-pocket, even at cashless network hospitals.",
      meaningHi: "Cashless hospital mein bhi bill ka pehla deductible + 20% hissa aapko apni jeb se dena padega.",
      fix: "Compare total lifetime out-of-pocket cost against a zero co-pay plan; verify exact deductible triggers."
    },
    {
      id: "ins_waiting_period",
      category: "Waiting Period",
      severity: "warning",
      weight: 10,
      regex: /(?:(?:36|48)[\s-]?month\s+waiting\s+period|waiting\s+period\s+applies\s+to\s+all\s+pre[\s-]?existing)/i,
      title: "Long Pre-Existing Disease Waiting Period (36–48 Months)",
      titleHi: "Pre-Existing Bimari Par 3–4 Saal Tak Claim Nahi Milega",
      meaning: "Declared existing conditions won't be covered for 3–4 years, and specific surgeries carry a separate 2-year wait.",
      meaningHi: "Pehle se jo bimari hai uspar 36–48 mahine tak koi claim nahi milega. Emergency mein shock lag sakta hai.",
      fix: "Check whether shorter waiting periods (12–24 months) or waiting-period reduction riders are available. Always declare all medical history honestly."
    },
    {
      id: "ins_intimation_window",
      category: "Claim Deadline",
      severity: "info",
      weight: 4,
      regex: /(?:intimated\s+within\s+24\s+hours|24\s+hours\s+of\s+emergency\s+admission|non[\s-]?payable\s*&\s*exclusions|consumables[^.\n]{0,40}excluded)/i,
      title: "Strict Claim Intimation & Consumables Exclusion",
      titleHi: "24 Ghante Mein Claim Batana Zaroori + Consumables Excluded",
      meaning: "Late intimation or excluded consumables (gloves, syringes, PPE — often 10–15% of hospital bills) can lead to surprises at discharge.",
      meaningHi: "Emergency mein 24 ghante ke andar inform karna zaroori hai, aur consumables (gloves/kit) alag se bill ho sakte hain.",
      fix: "Save the insurer's 24×7 toll-free number on family phones and consider a Consumables Cover add-on."
    },

    // --- TAX / GST / LEGAL NOTICE RULES ---
    {
      id: "tax_deadline",
      category: "Statutory Deadline",
      severity: "critical",
      weight: 18,
      regex: /(?:within\s+\d+\s+days\s+from\s+the\s+date\s+of\s+this\s+notice|ex[\s-]?parte|bank\s+account\s+attachment|recovery\s+proceedings|strict\s+response\s+deadline)/i,
      title: "Strict Notice Deadline & Ex-Parte Recovery Risk",
      titleHi: "Strict Reply Deadline — Miss Kiya To Ex-Parte Order / Account Freeze",
      meaning: "Ignoring or missing a tax/GST notice deadline allows authorities to pass an adverse ex-parte demand order, freeze bank accounts, or initiate recovery.",
      meaningHi: "Agar deadline tak jawab nahi diya to aapka paksh sune bina (ex-parte) tax order aur bank attachment tak ho sakta hai.",
      fix: "Note the deadline immediately, verify the notice DIN/ARN on the official government portal (to rule out fake notices), and reply with full reconciliation proof via a CA/tax professional."
    },
    {
      id: "tax_penalty_interest",
      category: "Financial Exposure",
      severity: "warning",
      weight: 12,
      regex: /(?:section\s+74|section\s+50|18%\s+per\s+annum|penalty\s+exposure|alleged\s+as\s+suppression)/i,
      title: "Interest (18% p.a.) & Penalty Exposure",
      titleHi: "18% Byaj Aur Penalty Ka Khatra (Section 74/50)",
      meaning: "Allegations of suppression (Section 74) carry much steeper penalties than genuine clerical mismatches (Section 73), and interest compounds daily.",
      meaningHi: "Section 74 (jaan-bujhkar chhupana) lagne par penalty bahut badi hoti hai. Genuine mistake ko evidence ke saath Section 73/reconciliation mein contest karna zaroori hai.",
      fix: "Check whether the notice carries a valid DIN on the official portal, prepare invoice-by-invoice GSTR-2B vs 3B reconciliation + payment proof, and seek adjournment if more time is needed."
    },

    // --- LOAN RULES ---
    {
      id: "loan_prepay_penalty",
      category: "Loan Trap",
      severity: "warning",
      weight: 12,
      regex: /(?:foreclosure\s+(?:charge|penalty)|prepayment\s+penalty|penal\s+interest|bounce\s+charge)/i,
      title: "Foreclosure / Prepayment / Penal Charges",
      titleHi: "Loan Jaldi Band Karne Ya Late EMI Par Bhaari Charges",
      meaning: "Penalizes you for paying off a loan early or adds steep compounding penal charges on a single missed EMI.",
      meaningHi: "Loan time se pehle chukane par bhi penalty aur ek EMI miss hone par heavy charges lag sakte hain.",
      fix: "Confirm total APR (not just flat rate), verify foreclosure fees in writing, and ensure auto-debit buffer funds exist."
    },

    // --- GENERAL LEGAL / PRIVACY / GOOD CLAUSES ---
    {
      id: "gen_unilateral_change",
      category: "Change Control",
      severity: "warning",
      weight: 10,
      regex: /(?:modify\s+these\s+terms\s+at\s+any\s+time\s+without\s+notice|sole\s+discretion\s+to\s+amend|change\s+pricing\s+without\s+prior\s+notice)/i,
      title: "Unilateral Terms Modification",
      titleHi: "Bina Bataye Rules Badalne Ka Haq",
      meaning: "One side can rewrite rules or pricing later without your consent.",
      meaningHi: "Saamne wala party bina aapse pooche terms ya price badal sakta hai.",
      fix: "Require written mutual agreement (or 30 days notice with penalty-free exit) for material changes."
    },
    {
      id: "good_mutual_term",
      category: "Protective Clause",
      severity: "good",
      weight: -6,
      regex: /(?:either\s+party\s+may\s+terminate|mutual\s+(?:written\s+)?notice|30\s+days\s+written\s+notice\s+by\s+either\s+party)/i,
      title: "Mutual Termination Notice",
      titleHi: "Dono Taraf Barabar Termination Haq (Achhi Clause)",
      meaning: "Gives both parties an equal right to exit cleanly with written notice.",
      meaningHi: "Dono sides ko barabar notice dekar exit karne ka fair option diya gaya hai.",
      fix: "Keep this clause intact."
    },
    {
      id: "good_liability_cap",
      category: "Protective Clause",
      severity: "good",
      weight: -7,
      regex: /(?:aggregate\s+liability\s+shall\s+not\s+exceed|liability\s+is\s+limited\s+to\s+fees\s+paid|cap\s+liability)/i,
      title: "Reasonable Liability Cap Present",
      titleHi: "Liability Limit Set Hai (Achhi Suraksha)",
      meaning: "Protects you from catastrophic unlimited claims beyond contract value.",
      meaningHi: "Aapka risk contract value tak limited rakha gaya hai.",
      fix: "Verify the cap applies symmetrically and excludes only fraud or willful misconduct."
    },
    {
      id: "good_confidentiality",
      category: "Protective Clause",
      severity: "good",
      weight: -4,
      regex: /(?:mutual\s+confidentiality|non[\s-]?disclosure|keep\s+confidential\s+all\s+proprietary)/i,
      title: "Confidentiality Protection Found",
      titleHi: "Confidentiality / Privacy Clause Maujood Hai",
      meaning: "Protects sensitive business or personal information from unauthorized disclosure.",
      meaningHi: "Sensitive jankari leak na ho iske liye privacy shart shaamil hai.",
      fix: "Confirm standard carve-outs exist for legally required disclosures and pre-existing knowledge."
    }
  ];

  const MISSING_CHECKS = {
    job_offer: [
      { test: /fixed\s+(?:base|salary|monthly)|break[\s-]?up|basic\s+pay/i, en: "Written Fixed vs Variable Salary Breakup", hi: "Fixed vs Variable Salary ka saaf breakdown nahi hai" },
      { test: /relieving\s+letter[^.\n]{0,30}(?:guarantee|within\s+\d+\s+days)/i, en: "Guaranteed Timeline for Relieving Letter & Full/Final Settlement", hi: "Exit par relieving letter & FnF settlement ki pakki date missing hai" },
      { test: /health\s+insurance|medical\s+cover|gratuity|provident\s+fund|\bpf\b/i, en: "Statutory Benefits (PF / Gratuity / Health Insurance)", hi: "PF, Gratuity ya Health Insurance ki clear detail nahi hai" },
      { test: /buyout/i, en: "Notice-Period Buyout Option", hi: "Notice period buyout ka option nahi diya gaya hai" }
    ],
    freelance: [
      { test: /late\s+(?:payment\s+)?(?:fee|interest)|1\.5%/i, en: "Late Payment Interest / Penalty Clause", hi: "Late payment par interest clause missing hai" },
      { test: /kill\s+fee|cancellation\s+fee/i, en: "Project Cancellation / Kill Fee", hi: "Project beech mein cancel hone par Kill Fee missing hai" },
      { test: /upon\s+(?:full\s+)?(?:and\s+final\s+)?payment|after\s+receipt\s+of\s+payment/i, en: "IP Transfer Conditional Upon Full Payment", hi: "Full payment milne ke baad hi IP transfer hone ki shart nahi hai" },
      { test: /liability\s+shall\s+not\s+exceed|cap\s+on\s+liability/i, en: "Maximum Liability Cap (Limited to Fees Paid)", hi: "Liability cap missing hai (unlimited risk ka khatra)" }
    ],
    rent_lease: [
      { test: /refund(?:ed)?\s+within\s+\d+\s+days|return\s+of\s+deposit\s+within/i, en: "Fixed Deposit Refund Deadline (15–30 Days)", hi: "Deposit wapas milne ki pakki date/deadline missing hai" },
      { test: /normal\s+wear\s+and\s+tear/i, en: "Normal Wear & Tear Protection", hi: "'Normal wear and tear' pe deduction na ho, yeh protection nahi hai" },
      { test: /24\s+hours\s+(?:prior\s+)?notice/i, en: "24-Hour Prior Notice Before Landlord Entry", hi: "Entry se pehle 24 ghante notice ki shart nahi hai" },
      { test: /inventory|fixture|appliance\s+list/i, en: "Signed Furniture/Meter Reading Inventory Annex", hi: "Move-in photos, meter reading aur appliance inventory annex missing hai" }
    ],
    insurance: [
      { test: /no\s+room\s+rent\s+cap|any\s+room/i, en: "No Room Rent Capping Confirmation", hi: "Room rent cap na hone ki confirmation missing hai" },
      { test: /free[\s-]?look/i, en: "15–30 Day Free-Look Cancellation Period", hi: "Policy pasand na aane par Free-Look cancellation window mention nahi hai" },
      { test: /restoration|refill/i, en: "Sum Insured Restoration Benefit", hi: "Same year dobara hospitalization par Restoration benefit mention nahi hai" }
    ],
    tax_notice: [
      { test: /\bdin\b|document\s+identification\s+number|arn/i, en: "Verifiable DIN / ARN Reference Number (Confirm Authenticity!)", hi: "DIN / Reference Number official portal par verify zaroor karein (fake notice check)" },
      { test: /personal\s+hearing|opportunity\s+of\s+hearing/i, en: "Opportunity of Personal Hearing Statement", hi: "Personal hearing ka haq clear check karein" }
    ],
    loan: [
      { test: /\bapr\b|annual\s+percentage\s+rate|key\s+fact\s+statement|\bkfs\b/i, en: "Total APR / Key Fact Statement (KFS)", hi: "All-in APR aur Key Fact Statement (KFS) nahi hai" },
      { test: /cooling[\s-]?off|look[\s-]?up\s+period/i, en: "Cooling-Off / Exit Window Without Penalty", hi: "Loan cancel karne ka cooling-off period missing hai" }
    ],
    scam: [
      { test: /rbi|sebi|official\s+domain|registered\s+office/i, en: "Verifiable Official Company Address, License & Domain", hi: "Asli registered office, RBI/govt license aur official email domain gayab hai" }
    ],
    general: [
      { test: /governing\s+law|jurisdiction/i, en: "Clear Governing Law & Dispute Jurisdiction", hi: "Governing law aur dispute jurisdiction saaf nahi likha" },
      { test: /termination|terminate/i, en: "Mutual Termination & Exit Clause", hi: "Saaf exit / termination clause missing hai" },
      { test: /liability\s+shall\s+not\s+exceed|limited\s+to/i, en: "Liability Cap", hi: "Liability limit (cap) mention nahi hai" }
    ]
  };

  const CHECKLISTS = {
    job_offer: [
      "Verify company CIN / GSTIN / LinkedIn employee count & reviews before sharing ID proofs.",
      "Calculate exact monthly in-hand salary after PF, tax & variable bonus exclusions.",
      "Ask HR in writing to clarify training bond, buyout option, and relieving letter guarantee.",
      "Check personal/weekend project IP exception if you build side projects.",
      "Never pay any 'laptop deposit' or 'onboarding fee' to a recruiter or Gmail account."
    ],
    freelance: [
      "Split payment into milestones (minimum 30–50% upfront before work starts).",
      "Confirm revision limits and change-order hourly rate in writing.",
      "Make sure IP ownership transfers ONLY after full invoice clearance.",
      "Verify client identity and cap your total liability to fees paid.",
      "Keep all scope approvals and deadline changes in written email."
    ],
    rent_lease: [
      "Verify landlord ownership proof (electricity bill / tax receipt / society NOC).",
      "Take timestamped photos & video of every wall, tap, switch, and meter reading on Day 1.",
      "Ensure deposit refund deadline (15–30 days) and 'normal wear & tear' clause are written.",
      "Confirm mutual lock-in & notice period and register the agreement if >= 11/12 months.",
      "Keep rent transfer receipts via bank/UPI only — avoid undocumented cash."
    ],
    insurance: [
      "Verify there is NO room-rent sub-limit and NO hidden co-payment trap.",
      "Check if your preferred nearby hospital is in the cashless network list.",
      "Declare all past conditions honestly so future claims aren't rejected for non-disclosure.",
      "Check consumables add-on and exact waiting period for PED & listed surgeries.",
      "Note your free-look cancellation date (typically 15–30 days after delivery)."
    ],
    tax_notice: [
      "Authenticate notice DIN / Reference No. ONLY on official government portal (gst.gov.in / incometax.gov.in / irs.gov).",
      "Mark the exact reply deadline 3 days early on your calendar.",
      "Match GSTR-2B / Form 26AS / bank records invoice-by-invoice before paying anything.",
      "Never transfer tax money to a personal UPI ID or WhatsApp number.",
      "Consult a qualified CA / CPA / enrolled tax advocate for final submission."
    ],
    scam: [
      "STOP immediately — do not click links, install apps, or transfer money.",
      "Never share OTP, Aadhaar/PAN selfies, ATM PIN, or CVV over chat/phone.",
      "If money was already sent, call cyber helpline IMMEDIATELY (India: 1930 / cybercrime.gov.in).",
      "Alert your bank to freeze affected card/UPI handle and change passwords.",
      "Take screenshots of phone number, UPI ID, and messages as evidence before blocking."
    ],
    loan: [
      "Verify lender is registered on official central bank / RBI NBFC list.",
      "Check Key Fact Statement (KFS): exact APR, processing fee, foreclosure charge & late fees.",
      "Avoid instant loan apps asking for phone contacts or gallery permissions.",
      "Calculate EMI comfort margin (keep total EMIs under 35% of take-home income)."
    ],
    general: [
      "Verify legal name & registration of the signing party.",
      "Confirm exact payment amounts, dates, taxes, and refund policy.",
      "Check auto-renewal cancellation window and set a calendar reminder.",
      "Never leave blank spaces or sign handwritten edits without initials from both sides.",
      "Keep a signed PDF copy securely on your own device."
    ]
  };

  function detectDocType(text) {
    const low = text.toLowerCase();
    let bestKey = "general";
    let bestScore = 0;

    Object.entries(DOC_TYPES).forEach(([key, def]) => {
      if (key === "general") return;
      let score = 0;
      def.keywords.forEach((kw) => {
        if (low.includes(kw)) score += kw.includes(" ") ? 2 : 1;
      });
      if (key === "scam" && score >= 3) score += 4;
      if (score > bestScore) {
        bestScore = score;
        bestKey = key;
      }
    });

    return bestScore >= 2 ? bestKey : "general";
  }

  function extractSnippet(text, index, length) {
    const start = Math.max(0, index - 55);
    const end = Math.min(text.length, index + length + 95);
    const prefix = start > 0 ? "…" : "";
    const suffix = end < text.length ? "…" : "";
    return prefix + text.slice(start, end).replace(/\s+/g, " ").trim() + suffix;
  }

  function extractFacts(text) {
    const unique = (arr, limit) => [...new Set(arr.map((s) => s.trim()))].slice(0, limit || 10);

    const money = unique(
      text.match(/(?:₹|Rs\.?\s?|INR\s?|USD\s?|\$|€|£)\s?[\d,]+(?:\.\d{1,2})?(?:\s?(?:lakh|lakhs|cr|crore|k|million))?/gi) || [],
      10
    );
    const percentages = unique(text.match(/\b\d{1,3}(?:\.\d{1,2})?\s?%/g) || [], 8);
    const durations = unique(
      text.match(/\b\d{1,3}[\s-]?(?:hour|hours|day|days|week|weeks|month|months|year|years)\b/gi) || [],
      10
    );
    const dates = unique(
      text.match(/\b(?:\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})\b/gi) || [],
      8
    );
    const laws = unique(
      text.match(/(?:laws\s+of\s+(?:the\s+State\s+of\s+)?[A-Za-z ,]+(?:India|United States|UK|Canada|Singapore)|CGST\s+Act[^.\n]{0,12}|Section\s+\d+(?:\s*\/\s*Section\s+\d+)?|Mumbai,\s*India|Bengaluru|Delaware|Maharashtra)/gi) || [],
      6
    );

    return { money, percentages, durations, dates, laws };
  }

  function analyzeDocument(maskedText, options) {
    const opts = options || {};
    const lang = opts.lang || "en";
    const text = String(maskedText || "").trim();

    if (!text) return null;

    const docTypeKey = detectDocType(text);
    const docTypeDef = DOC_TYPES[docTypeKey] || DOC_TYPES.general;

    const findings = [];
    let penaltySum = 0;
    let bonusSum = 0;

    RULES.forEach((rule) => {
      const match = rule.regex.exec(text);
      if (!match) return;
      const snippet = extractSnippet(text, match.index, match[0].length);
      findings.push({
        id: rule.id,
        category: rule.category,
        severity: rule.severity,
        title: rule.title,
        titleHi: rule.titleHi,
        meaning: rule.meaning,
        meaningHi: rule.meaningHi,
        fix: rule.fix,
        snippet
      });
      if (rule.weight > 0) penaltySum += rule.weight;
      else bonusSum += Math.abs(rule.weight);
    });

    // Sort: critical -> warning -> info -> good
    const order = { critical: 0, warning: 1, info: 2, good: 3 };
    findings.sort((a, b) => order[a.severity] - order[b.severity]);

    const criticalCount = findings.filter((f) => f.severity === "critical").length;
    const warningCount = findings.filter((f) => f.severity === "warning").length;
    const goodCount = findings.filter((f) => f.severity === "good").length;

    let score = 96 - penaltySum + bonusSum;
    if (criticalCount >= 3) score = Math.min(score, 32);
    if (docTypeKey === "scam" && criticalCount >= 2) score = Math.min(score, 12);
    const floor = docTypeKey === "scam" ? 4 : 14;
    score = Math.max(floor, Math.min(98, Math.round(score)));

    let verdict = { level: "safe", label: "Looks Reasonably Fair", labelHi: "Kaafi Balanced Lag Raha Hai" };
    if (score < 50 || criticalCount >= 2) {
      verdict = { level: "risk", label: "High Risk — Do Not Sign Blindly", labelHi: "High Risk — Bina Badle Sign Mat Karein" };
    } else if (score < 76 || criticalCount === 1 || warningCount >= 2) {
      verdict = { level: "warn", label: "Review & Negotiate Carefully", labelHi: "Dhyan Se Padhein & Clarify Karein" };
    }

    const missing = (MISSING_CHECKS[docTypeKey] || MISSING_CHECKS.general).filter((chk) => !chk.test.test(text));
    const facts = extractFacts(text);
    const checklist = CHECKLISTS[docTypeKey] || CHECKLISTS.general;

    // Executive Summary Bullets
    const bullets = [];
    if (docTypeKey === "scam" && criticalCount >= 1) {
      bullets.push(lang === "hi"
        ? `⚠️ Strong Fraud Alert: ${criticalCount} critical scam signals mile hain. Koi bhi paisa, OTP ya document bilkul share mat karein.`
        : `Strong Fraud Alert: Detected ${criticalCount} critical scam indicator(s). Do not pay, tap links, or share OTPs/IDs.`);
    } else {
      bullets.push(lang === "hi"
        ? `Detected Document: ${docTypeDef.labelHi} — Fairness Score ${score}/100.`
        : `Detected Document: ${docTypeDef.label} — Fairness Score ${score}/100.`);
    }
    if (criticalCount > 0) {
      const top = findings.filter((f) => f.severity === "critical").slice(0, 3).map((f) => (lang === "hi" ? f.titleHi : f.title));
      bullets.push((lang === "hi" ? "Sabse bade traps: " : "Top traps to resolve: ") + top.join(" • ") + ".");
    }
    if (missing.length > 0) {
      bullets.push(lang === "hi"
        ? `${missing.length} zaroori protection clause is document mein gayab (missing) hain.`
        : `${missing.length} standard protective clause(s) appear missing and should be added in writing.`);
    }
    if (facts.money.length > 0 || facts.durations.length > 0) {
      const parts = [];
      if (facts.money.length) parts.push(`Amounts: ${facts.money.slice(0, 3).join(", ")}`);
      if (facts.durations.length) parts.push(`Key periods: ${facts.durations.slice(0, 3).join(", ")}`);
      bullets.push(parts.join(" | ") + ".");
    }

    return {
      docTypeKey,
      docTypeLabel: docTypeDef.label,
      docTypeLabelHi: docTypeDef.labelHi,
      eco: docTypeDef.eco,
      score,
      verdict,
      counts: { critical: criticalCount, warning: warningCount, good: goodCount, missing: missing.length },
      bullets,
      findings,
      missing,
      facts,
      checklist,
      wordCount: text.split(/\s+/).filter(Boolean).length,
      timestamp: new Date().toISOString()
    };
  }

  function generateReplyDraft(result, tone) {
    if (!result) return "";
    const risky = result.findings.filter((f) => f.severity === "critical" || f.severity === "warning").slice(0, 5);
    const itemsEn = risky.map((f, i) => `${i + 1}. ${f.title}: ${f.fix}`).join("\n");
    const itemsHi = risky.map((f, i) => `${i + 1}. ${f.titleHi} — Please isko clarify/revise karein.`).join("\n");

    if (result.docTypeKey === "scam") {
      return tone === "hinglish"
        ? "Note: Is message mein serious fraud/scam signals mile hain. Reply BILKUL mat karein! Seedha sender ko block karein aur screenshot save kar ke cybercrime.gov.in (India: 1930) par report karein."
        : "SAFETY WARNING: Do NOT reply to suspected scam messages. Block the sender immediately, do not share any OTP/ID/payment, and report to cybercrime.gov.in (India: 1930) or reportfraud.ftc.gov (US).";
    }

    if (tone === "hinglish") {
      return `Namaste Ji,

Thank you for sharing the ${result.docTypeLabel}. Maine document carefully review kiya hai — overall cheezein clear hain, bas sign karne se pehle neeche diye points par written clarification/update chahiye:

${itemsHi || "1. Payment timelines, exit notice aur refund terms written confirm kar dijiye."}

Jaise hi updated copy milegi, main review karke sign kar dunga/dungi.

Regards,
[Aapka Naam]`;
    }

    if (tone === "firm") {
      return `Subject: Required Amendments Prior to Execution — ${result.docTypeLabel}

Hello,

Thank you for sending the ${result.docTypeLabel}. I cannot execute this document in its current form because several provisions create disproportionate risk and deviate from standard practice.

Before I can proceed, please issue a revised draft addressing the following points:

${itemsEn || "1. Add balanced mutual termination notice, a clear liability cap, and explicit payment/refund deadlines."}

${result.missing.length ? "Additionally, please include written language covering: " + result.missing.slice(0, 3).map((m) => m.en).join("; ") + ".\n\n" : ""}Once these amendments are incorporated in writing, I will be happy to finalize promptly.

Sincerely,
[Your Name]`;
    }

    // default polite
    return `Subject: Quick Questions Before Signing — ${result.docTypeLabel}

Hi Team,

Thank you for sharing the ${result.docTypeLabel} — I appreciate the opportunity and am excited to move forward.

After reviewing the terms carefully, could we please clarify or lightly adjust the points below so everything is clear and fair for both sides?

${itemsEn || "1. Confirm exact payment schedule, exit notice period, and written refund/settlement timeline."}

Happy to jump on a quick 10-minute call or receive an updated copy by email whenever convenient.

Warm regards,
[Your Name]`;
  }

  function buildSafeAiPrompt(result, maskedText) {
    const typeName = result ? result.docTypeLabel : "Document";
    return `You are a careful, practical contract & consumer-protection analyst.
NOTE: All personal identifiers (Aadhaar, PAN, SSN, bank accounts, emails, phone numbers, card numbers, URLs) have ALREADY been redacted locally in my browser. Do NOT attempt to guess redacted details.

Document Type Detected: ${typeName}
${result ? `Local Rule-Based Fairness Score: ${result.score}/100 (${result.counts.critical} critical, ${result.counts.warning} warnings)` : ""}

Please:
1. Summarize this document in 5 simple, jargon-free bullet points (no legal fluff).
2. List any subtle hidden traps, unfair obligations, or missing protections I should double-check.
3. Explain exact financial worst-case exposure if something goes wrong.
4. Draft 3 concise, polite negotiation questions I can send before signing.

--- REDACTED DOCUMENT START ---
${maskedText}
--- REDACTED DOCUMENT END ---`;
  }

  /**
   * Word-level Redline Diff (compact LCS with graceful fallback for very large texts)
   */
  function diffWords(oldText, newText) {
    const a = String(oldText || "").trim().split(/(\s+)/);
    const b = String(newText || "").trim().split(/(\s+)/);

    if (a.length * b.length > 250000) {
      return {
        fallback: true,
        added: 0,
        removed: 0,
        html: "Documents are very large for inline word-by-word diff. Please compare one section/clause at a time (up to ~500 words per side)."
      };
    }

    const n = a.length;
    const m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));

    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    const esc = window.ClauseZeroRedactor.escapeHtml;
    let i = 0;
    let j = 0;
    let added = 0;
    let removed = 0;
    const out = [];

    while (i < n && j < m) {
      if (a[i] === b[j]) {
        out.push(esc(a[i]));
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        if (a[i].trim()) removed++;
        out.push(`<span class="diff-del">${esc(a[i])}</span>`);
        i++;
      } else {
        if (b[j].trim()) added++;
        out.push(`<span class="diff-add">${esc(b[j])}</span>`);
        j++;
      }
    }
    while (i < n) {
      if (a[i].trim()) removed++;
      out.push(`<span class="diff-del">${esc(a[i])}</span>`);
      i++;
    }
    while (j < m) {
      if (b[j].trim()) added++;
      out.push(`<span class="diff-add">${esc(b[j])}</span>`);
      j++;
    }

    return { html: out.join(""), added, removed, fallback: false };
  }

  window.ClauseZeroAnalyzer = {
    DOC_TYPES,
    analyzeDocument,
    generateReplyDraft,
    buildSafeAiPrompt,
    diffWords
  };
})();
