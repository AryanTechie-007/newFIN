// FinMate AI Mock Financial Dataset & Multi-Agent Orchestrator Logic

export const USER_PROFILE = {
  name: "User",
  occupation: "Account Holder",
  currency: "₹",
  monthlyIncome: 95000,
  fixedExpenses: 30000,
  variableExpenses: 15000,
  totalSpentThisMonth: 15000,
  currentSavings: 50000,
  savingsRate: 52.6,
  healthScore: 80,
  scoreBreakdown: {
    savingBehavior: 80,
    budgetDiscipline: 80,
    spendingControl: 80,
    futurePlanning: 80
  }
};

export const AGENTS = {
  john: {
    id: "john",
    name: "John",
    role: "Master Financial Coach",
    description: "Central AI orchestrator that synthesizes team insights into unified, wise advice.",
    badgeClass: "badge-john",
    color: "#059669",
    avatar: "🤖",
    status: "Active & Listening"
  },
  iris: {
    id: "iris",
    name: "Iris",
    role: "Spending Advisor",
    description: "Analyzes spending habits, flags wasteful patterns, and suggests cost reductions.",
    badgeClass: "badge-iris",
    color: "#d97706",
    avatar: "💡",
    status: "Analyzing Habits"
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    role: "Saving Strategist",
    description: "Creates goal-based wealth plans, SIP calculators, and growth pathways.",
    badgeClass: "badge-atlas",
    color: "#059669",
    avatar: "🎯",
    status: "Optimizing Goals"
  },
  nova: {
    id: "nova",
    name: "Nova",
    role: "Budget Guardian",
    description: "Monitors category limits in real-time, alerts on overspending, and enforces discipline.",
    badgeClass: "badge-nova",
    color: "#dc2626",
    avatar: "🔔",
    status: "Monitoring Streams"
  },
  sentinel: {
    id: "sentinel",
    name: "Sentinel",
    role: "Observer & Predictor (Hidden)",
    description: "Runs continuous predictive ML models on time-series data to forecast risks.",
    badgeClass: "badge-sentinel",
    color: "#7c3aed",
    avatar: "🔮",
    status: "Forecasting Trends"
  }
};

export const INITIAL_SAVINGS_GOALS = [
  { 
    id: "goal-1", 
    name: "Emergency Fund", 
    priority: "HIGH PRIORITY", 
    current: 50000, 
    target: 100000, 
    targetDate: "On track for Oct 2026", 
    category: "Safety", 
    iconType: "shield",
    monthlyAdd: 10000 
  },
  { 
    id: "goal-2", 
    name: "Laptop Purchase", 
    priority: "MEDIUM PRIORITY", 
    current: 40000, 
    target: 80000, 
    targetDate: "Expected by Dec 2026", 
    category: "Asset", 
    iconType: "laptop",
    monthlyAdd: 7500 
  },
  { 
    id: "goal-3", 
    name: "Vacation Fund", 
    priority: "LOW PRIORITY", 
    current: 20000, 
    target: 50000, 
    targetDate: "Expected by Mar 2027", 
    category: "Lifestyle", 
    iconType: "plane",
    monthlyAdd: 5000 
  }
];

export const TRANSACTIONS = [
  { id: "tx-101", date: "2026-08-07", description: "SWIGGY * GOURMET BOWL", amount: 680, category: "Food & Dining", merchant: "Swiggy", type: "debit" },
  { id: "tx-102", date: "2026-08-06", description: "AMAZON PAY * ELECTRONICS", amount: 3499, category: "Shopping & Lifestyle", merchant: "Amazon", type: "debit" },
  { id: "tx-103", date: "2026-08-05", description: "NETFLIX MONTHLY SUB", amount: 649, category: "Subscriptions", merchant: "Netflix", type: "debit" },
  { id: "tx-104", date: "2026-08-04", description: "UBER RIDE TO OFFICE", amount: 420, category: "Transport", merchant: "Uber", type: "debit" },
  { id: "tx-105", date: "2026-08-03", description: "D-MART SUPERMARKET GROCERIES", amount: 4850, category: "Groceries", merchant: "D-Mart", type: "debit" },
  { id: "tx-106", date: "2026-08-01", description: "SALARY CREDIT - TECH CORP", amount: 75000, category: "Income", merchant: "Employer", type: "credit" },
  { id: "tx-107", date: "2026-08-01", description: "APARTMENT RENT TRANSFER", amount: 20000, category: "Housing", merchant: "Landlord", type: "debit" },
  { id: "tx-108", date: "2026-07-29", description: "ZOMATO DINING OUT", amount: 1450, category: "Food & Dining", merchant: "Zomato", type: "debit" },
  { id: "tx-109", date: "2026-07-28", description: "SPOTIFY PREMIUM", amount: 119, category: "Subscriptions", merchant: "Spotify", type: "debit" },
  { id: "tx-110", date: "2026-07-25", description: "ZARA APPAREL SHOPPING", amount: 4900, category: "Shopping & Lifestyle", merchant: "Zara", type: "debit" },
  { id: "tx-111", date: "2026-07-22", description: "ELECTRICITY BILL PAYMENT", amount: 2800, category: "Bills & Utilities", merchant: "State Power Board", type: "debit" }
];

export const SENTINEL_FORECAST = {
  historical: [
    { month: "May", actual: 48500, food: 7200, shopping: 6500, utilities: 4800 },
    { month: "Jun", actual: 51200, food: 8100, shopping: 7800, utilities: 5000 },
    { month: "Jul", actual: 53800, food: 8900, shopping: 8200, utilities: 4900 },
    { month: "Aug (Current)", actual: 54200, food: 9200, shopping: 8400, utilities: 5000 }
  ],
  predictions: [
    { month: "Sep (Forecast)", predicted: 58400, food: 10100, shopping: 9500, confidence: "92%", note: "Annual Car Insurance Renewal due (₹12,000)" },
    { month: "Oct (Forecast)", predicted: 56100, food: 9800, shopping: 11200, confidence: "89%", note: "Festive Season Shopping spike detected" },
    { month: "Nov (Forecast)", predicted: 52900, food: 8900, shopping: 7500, confidence: "94%", note: "Stabilized spending trajectory" }
  ],
  riskRadar: [
    { id: "risk-1", title: "Upcoming Bill Spike", severity: "High", detail: "Sentinel detected annual car insurance of ₹12,000 due on Sep 15th.", recommendation: "Allocate ₹4,000 from August savings to absorb impact." },
    { id: "risk-2", title: "Food Delivery Inflation", severity: "Medium", detail: "Food delivery ordering frequency increased by 38% over the last 60 days.", recommendation: "Iris recommends cap of 2 orders/week." }
  ]
};

export const BUDGET_BUDGETS = [
  { category: "Food & Dining", spent: 9200, limit: 10000, percent: 92, status: "warning", color: "#d97706" },
  { category: "Shopping & Lifestyle", spent: 8400, limit: 10000, percent: 84, status: "normal", color: "#2563eb" },
  { category: "Transport", spent: 3100, limit: 5000, percent: 62, status: "normal", color: "#059669" },
  { category: "Bills & Utilities", spent: 5000, limit: 5000, percent: 100, status: "limit", color: "#7c3aed" },
  { category: "Subscriptions", spent: 3500, limit: 3000, percent: 116, status: "exceeded", color: "#dc2626" }
];

export const SAMPLE_QUERIES = [
  { label: "Can I buy an iPhone 16 (₹80,000)?", query: "Can I afford buying an iPhone 16 on EMI or upfront this month?" },
  { label: "Why am I struggling to save?", query: "Why am I unable to save more than ₹20k out of my ₹75k income?" },
  { label: "Optimize my Food Delivery spending", query: "Iris, analyze my food delivery expenses and tell me how much I can save." },
  { label: "How fast can I reach my Emergency Fund?", query: "Atlas, how can I reach my ₹1L Emergency Fund goal 2 months earlier?" }
];

// Orchestrator Simulation Engine
export function runOrchestratorQuery(queryText, userProfile = {}) {
  const q = (queryText || '').toLowerCase();
  const inc = Number(userProfile?.monthlyIncome || 95000);
  const fixed = Number(userProfile?.fixedExpenses || 30000);
  const totalSpent = Number(userProfile?.totalSpentThisMonth || 15000);
  const surplus = Math.max(0, inc - fixed - totalSpent);
  const currency = userProfile?.currency || '₹';

  if (q.includes("iphone") || q.includes("afford") || q.includes("buy") || q.includes("phone")) {
    return {
      query: queryText,
      traces: [
        {
          agent: AGENTS.sentinel,
          title: "Sentinel Risk & Trend Forecast",
          insight: `Sentinel analyzed forecasted monthly outlays against your ${currency}${inc.toLocaleString()} income.`
        },
        {
          agent: AGENTS.nova,
          title: "Nova Budget Monitoring Check",
          insight: `Nova calculated discretionary buffer remaining is ${currency}${surplus.toLocaleString()}.`
        },
        {
          agent: AGENTS.atlas,
          title: "Atlas Saving Goal Impact",
          insight: `Atlas recommends structuring an EMI or dedicated goal tailored to your ${currency}${inc.toLocaleString()} income.`
        },
        {
          agent: AGENTS.iris,
          title: "Iris Spending Optimization",
          insight: "Iris identifies recurring variable optimizations to boost monthly cash flow."
        }
      ],
      johnResponse: `Based on your monthly income of **${currency}${inc.toLocaleString()}**, here is team advice:\n\n1. **Net Monthly Surplus**: You have **${currency}${surplus.toLocaleString()}** remaining each month.\n2. **Atlas Plan**: Allocate **${currency}${Math.round(surplus * 0.4).toLocaleString()}/mo** toward your primary savings target without stressing your fixed obligations (**${currency}${fixed.toLocaleString()}**).`,
      proposedGoal: {
        name: "Target Purchase Reserve",
        target: 80000,
        monthlyAdd: Math.min(10000, Math.round(surplus * 0.4) || 5000),
        priority: "MEDIUM PRIORITY",
        category: "Asset",
        iconType: "laptop"
      }
    };
  }

  return {
    query: queryText,
    traces: [
      {
        agent: AGENTS.sentinel,
        title: "Sentinel Diagnostic Scan",
        insight: `Sentinel verified monthly cash inflow of ${currency}${inc.toLocaleString()} against fixed liabilities (${currency}${fixed.toLocaleString()}).`
      },
      {
        agent: AGENTS.iris,
        title: "Iris Behavioral Profiling",
        insight: `Iris audited discretionary variable spending streams (total spent: ${currency}${totalSpent.toLocaleString()}).`
      },
      {
        agent: AGENTS.nova,
        title: "Nova Real-Time Guard",
        insight: "Nova confirmed 4 out of 5 category budgets are operating within threshold."
      },
      {
        agent: AGENTS.atlas,
        title: "Atlas Capital Optimization",
        insight: `Atlas verified your net monthly cash surplus is ${currency}${surplus.toLocaleString()}/mo.`
      }
    ],
    johnResponse: `I have evaluated your financial state alongside **Sentinel**, **Iris**, **Nova**, and **Atlas**:\n\n- **Current Snapshot**: Monthly Income: **${currency}${inc.toLocaleString()}** | Fixed Expenses: **${currency}${fixed.toLocaleString()}** | Net Monthly Surplus: **${currency}${surplus.toLocaleString()}**.\n- **Primary Recommendation**: Focus on directing your monthly net surplus of **${currency}${surplus.toLocaleString()}** toward high-yield savings and automated goal reserves.\n\nHow can our specialist agent team assist your financial growth today?`,
    proposedGoal: null
  };
}
