/**
 * Authoritative Server-Side Plan Catalog (Prevents client-side price tampering)
 * Amounts are in smallest currency unit: INR paise (₹1 = 100), USD cents ($1 = 100).
 */
const PLANS = {
  deep_pass: {
    id: "deep_pass",
    name: "7-Day Deep Pass",
    type: "one_time",
    INR: { amount: 4900, display: "₹49", label: "one-time pass" },
    USD: { amount: 500, display: "$5", label: "one-time pass" }
  },
  pro_monthly: {
    id: "pro_monthly",
    name: "Pro Guard (Monthly)",
    type: "subscription",
    INR: { amount: 9900, display: "₹99", label: "/month" },
    USD: { amount: 900, display: "$9", label: "/month" }
  },
  pro_yearly: {
    id: "pro_yearly",
    name: "Pro Guard (Annual)",
    type: "subscription",
    INR: { amount: 79900, display: "₹799", label: "/year (Save 33%)" },
    USD: { amount: 7900, display: "$79", label: "/year (Save 27%)" }
  },
  team_desk: {
    id: "team_desk",
    name: "CA / Agency / Legal Desk",
    type: "subscription",
    INR: { amount: 49900, display: "₹499", label: "/month" },
    USD: { amount: 2900, display: "$29", label: "/month" }
  }
};

function getPlan(planId, currency) {
  const plan = PLANS[planId];
  const curr = currency === "USD" ? "USD" : "INR";
  if (!plan || !plan[curr]) return null;
  return {
    id: plan.id,
    name: plan.name,
    type: plan.type,
    currency: curr,
    amount: plan[curr].amount,
    display: plan[curr].display,
    label: plan[curr].label
  };
}

module.exports = { PLANS, getPlan };
