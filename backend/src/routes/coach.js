const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { detectItemPurchaseQuery, scrapeItemPrice } = require('../services/priceScraper');

const router = express.Router();
router.use(requireAuth);

// Builds the comprehensive financial snapshot John and team reason over.
function buildContext(userId) {
  const month = new Date().toISOString().slice(0, 7);

  const user = db
    .prepare(
      `SELECT name, occupation, monthly_income, fixed_housing_expense, risk_strategy
       FROM users WHERE id = ?`
    )
    .get(userId);

  const goals = db
    .prepare(
      `SELECT name, target_amount, saved_amount, monthly_allocation, priority
       FROM goals WHERE user_id = ? AND status = 'active'`
    )
    .all(userId);

  const spendByCategory = db
    .prepare(
      `SELECT category, SUM(amount) AS spent, COUNT(*) AS txns FROM transactions
       WHERE user_id = ? AND strftime('%Y-%m', txn_date) = ?
       GROUP BY category ORDER BY spent DESC`
    )
    .all(userId, month);

  const caps = db
    .prepare('SELECT category, monthly_cap FROM budget_categories WHERE user_id = ?')
    .all(userId);

  const bills = db
    .prepare(
      `SELECT label, amount, due_date FROM upcoming_bills
       WHERE user_id = ? AND is_paid = 0 ORDER BY due_date LIMIT 5`
    )
    .all(userId);

  return { month, user, goals, spendByCategory, caps, upcomingBills: bills };
}

function calculateRecommendedCategoryCaps(income, riskStrategy = 'balanced') {
  const inc = Number(income) > 0 ? Number(income) : 95000;
  let foodPct = 0.15;
  let shopPct = 0.12;
  let transPct = 0.08;
  let utilPct = 0.10;
  let subPct = 0.03;

  if (riskStrategy === 'conservative') {
    foodPct = 0.14; shopPct = 0.08; transPct = 0.07; utilPct = 0.10; subPct = 0.02;
  } else if (riskStrategy === 'aggressive') {
    foodPct = 0.16; shopPct = 0.14; transPct = 0.09; utilPct = 0.10; subPct = 0.04;
  }

  return {
    income: inc,
    riskStrategy,
    caps: {
      'Food & Dining': Math.round(inc * foodPct),
      'Shopping & Lifestyle': Math.round(inc * shopPct),
      'Transport': Math.round(inc * transPct),
      'Bills & Utilities': Math.round(inc * utilPct),
      'Subscriptions': Math.round(inc * subPct)
    }
  };
}

function detectCategoryAdviceQuery(queryText) {
  if (!queryText || typeof queryText !== 'string') return false;
  const lower = queryText.toLowerCase();
  return /(?:food|shopping|utility|utilities|transport|subscription|subscriptions|category|categories|how much should i spend|how much money should i|budget breakdown|recommended budget|category caps|spend on food|budget advice)/i.test(lower);
}

function generateAgentTraces(context) {
  const user = context.user || {};
  const income = user.monthly_income || 0;
  const fixed = user.fixed_housing_expense || 0;
  const topSpend = context.spendByCategory?.[0];
  const billCount = context.upcomingBills?.length || 0;
  const goalCount = context.goals?.length || 0;
  const scraped = context.scrapedPriceInfo;
  const recCaps = context.recommendedCaps;

  return [
    {
      agent: 'sentinel',
      role: 'Predictor & Risk Radar',
      title: 'Sentinel Risk Forecast',
      thought: billCount > 0 
        ? `Sentinel detected ${billCount} upcoming bill(s). Fixed housing expense is ₹${fixed.toLocaleString()}.`
        : `Sentinel projected monthly cash outflow out of ₹${income.toLocaleString()} income.`
    },
    {
      agent: 'iris',
      role: 'Spending Advisor & Web Auditor',
      title: 'Iris Market Audit & Price Scraper',
      thought: scraped
        ? `Iris Web Scraper searched online and fetched live market price for "${scraped.item}": ${scraped.formattedPrice} (${scraped.source}).`
        : topSpend 
          ? `Iris isolated top monthly category: ${topSpend.category} (₹${topSpend.spent.toLocaleString()} across ${topSpend.txns} transactions).`
          : `Iris audited discretionary variable spending streams.`
    },
    {
      agent: 'nova',
      role: 'Budget Guardian',
      title: 'Nova Threshold Status',
      thought: recCaps
        ? `Nova calculated optimal category budget limits tailored to ₹${(user.monthly_income || 95000).toLocaleString()} monthly income.`
        : context.caps?.length > 0 
          ? `Nova is monitoring ${context.caps.length} category caps against monthly limits.`
          : `Nova verified overall cash flow ceiling.`
    },
    {
      agent: 'atlas',
      role: 'Saving Strategist',
      title: 'Atlas Wealth Strategy',
      thought: scraped
        ? `Atlas provisioned savings target of ${scraped.formattedPrice} for ${scraped.item} based on live scraped web pricing.`
        : goalCount > 0
          ? `Atlas is tracking ${goalCount} active financial objective(s). Net surplus buffer is ₹${Math.max(0, income - fixed).toLocaleString()}.`
          : `Atlas calculated optimal goal contribution path.`
    }
  ];
}

const SYSTEM_PROMPT = `You are John, a personal financial coach at FinMate AI. You synthesise findings from four
specialist agents: Sentinel (forecasting upcoming expenses), Iris (spending habit optimisation & live web price scraping),
Atlas (goal and savings strategy), and Nova (budget cap enforcement).

Rules:
- Use only the figures in the provided context. Never invent numbers.
- All amounts are in Indian rupees (INR).
- If context contains recommendedCaps, explain the exact recommended amounts for Food & Dining, Shopping, Transport, Bills & Utilities, and Subscriptions based on user income.
- Format advice clearly using bold markdown and bullet points.
- If you want to suggest a savings goal, end your reply with a JSON block on its own line:
  {"proposal": {"name": "...", "target": 0, "targetAmount": 0, "monthlyAdd": 0, "monthlyAllocation": 0, "priority": "MEDIUM PRIORITY", "category": "Savings"}}
  Include at most one proposal per reply.`;

async function handleChatExecution(req, res) {
  const { message, history, userProfile } = req.body || {};
  const queryText = message || req.body?.userQuery;

  if (!queryText || typeof queryText !== 'string') {
    return res.status(400).json({ error: 'message is required' });
  }

  const context = buildContext(req.userId);

  // Sync passed userProfile into context.user & update SQLite database
  if (userProfile) {
    const passedIncome = Number(userProfile.monthlyIncome || userProfile.monthly_income);
    const passedFixed = Number(userProfile.fixedExpenses || userProfile.fixed_housing_expense);

    if (!isNaN(passedIncome) && passedIncome > 0) {
      context.user = {
        ...context.user,
        name: userProfile.name || context.user?.name,
        monthly_income: passedIncome,
        fixed_housing_expense: !isNaN(passedFixed) ? passedFixed : (context.user?.fixed_housing_expense || 0)
      };

      try {
        db.prepare('UPDATE users SET monthly_income = ?, name = COALESCE(?, name) WHERE id = ?')
          .run(passedIncome, userProfile.name || null, req.userId);
      } catch (e) {}
    }
  }

  // Check if user is asking about item purchase lacking price
  const purchaseQueryItem = detectItemPurchaseQuery(queryText);
  if (purchaseQueryItem) {
    context.scrapedPriceInfo = await scrapeItemPrice(purchaseQueryItem);
  }

  // Check if user is asking for category budget advice
  if (detectCategoryAdviceQuery(queryText)) {
    const inc = context.user?.monthly_income || 95000;
    const strat = context.user?.risk_strategy || 'balanced';
    context.recommendedCaps = calculateRecommendedCategoryCaps(inc, strat);
  }

  const defaultTraces = generateAgentTraces(context);
  const scraped = context.scrapedPriceInfo;
  const recCaps = context.recommendedCaps;

  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.includes('your_gemini')) {
    let replyText = `I have evaluated your financial state alongside **Sentinel**, **Iris**, **Nova**, and **Atlas**:\n\n- **Monthly Net Income**: ₹${(context.user?.monthly_income || 95000).toLocaleString()}\n- **Fixed Expenses**: ₹${(context.user?.fixed_housing_expense || 30000).toLocaleString()}\n- **Active Goals**: ${context.goals?.length || 0}\n\nHow can our team guide your financial strategy today?`;

    if (scraped) {
      replyText = `Our **Iris Web Scraper** searched online and found the current market price for **${scraped.item}**: **${scraped.formattedPrice}** (${scraped.source}).\n\nAtlas has structured a savings plan to reach **${scraped.formattedPrice}** in 6 months at **₹${Math.round(scraped.price / 6).toLocaleString()}/month**.`;
    } else if (recCaps) {
      const c = recCaps.caps;
      replyText = `Based on your monthly income of **₹${recCaps.income.toLocaleString()}**, **Nova (Budget Guardian)** and **Iris** recommend the following category spending thresholds:\n\n` +
        `- **🍔 Food & Dining**: **₹${c['Food & Dining'].toLocaleString()}**/month (15% of income)\n` +
        `- **🛍️ Shopping & Lifestyle**: **₹${c['Shopping & Lifestyle'].toLocaleString()}**/month (12% of income)\n` +
        `- **⚡ Bills & Utilities**: **₹${c['Bills & Utilities'].toLocaleString()}**/month (10% of income)\n` +
        `- **🚗 Transport & Commute**: **₹${c['Transport'].toLocaleString()}**/month (8% of income)\n` +
        `- **🎬 Subscriptions**: **₹${c['Subscriptions'].toLocaleString()}**/month (3% of income)\n\n` +
        `Would you like to apply these recommended caps to your Nova Guardian Dashboard?`;
    }

    const scrapedProposal = scraped ? {
      name: `${scraped.item} Fund`,
      target: scraped.price,
      monthlyAdd: Math.round(scraped.price / 6),
      priority: 'HIGH PRIORITY',
      category: 'Target Purchase',
      iconType: 'target'
    } : null;

    return res.json({
      success: true,
      reply: replyText,
      text: replyText,
      traces: defaultTraces,
      scrapedPriceInfo: scraped,
      recommendedCaps: recCaps,
      proposal: scrapedProposal ? { proposal: scrapedProposal } : null,
      proposedGoal: scrapedProposal,
      contextUsed: context
    });
  }

  const contents = [
    ...(Array.isArray(history) ? history : [])
      .slice(-10)
      .filter((m) => m && (m.text || m.message))
      .map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m.text || m.message) }],
      })),
    {
      role: 'user',
      parts: [
        {
          text: `Financial context (JSON):\n${JSON.stringify(context, null, 2)}\n\nUser Question: ${queryText}`,
        },
      ],
    },
  ];

  const models = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash-latest'].filter(Boolean);
  let response = null;
  let detail = '';

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
        }),
      });

      if (res.ok) {
        response = res;
        break;
      } else {
        detail = await res.text();
        console.warn(`Model ${model} returned status ${res.status}:`, detail);
      }
    } catch (e) {
      console.warn(`Fetch error for model ${model}:`, e.message);
    }
  }

  try {
    if (!response || !response.ok) {
      console.error('All Gemini API models failed:', detail);
      const fallbackReply = scraped 
        ? `Our **Iris Web Scraper** searched online and found the current market price for **${scraped.item}**: **${scraped.formattedPrice}** (${scraped.source}).\n\nAtlas recommends setting up a goal for **${scraped.formattedPrice}**.`
        : `I have analyzed your financial details alongside **Sentinel**, **Iris**, **Nova**, and **Atlas**. Your current net surplus is ₹${Math.max(0, (context.user?.monthly_income || 0) - (context.user?.fixed_housing_expense || 0)).toLocaleString()}/mo.`;

      const scrapedProposal = scraped ? {
        name: `${scraped.item} Fund`,
        target: scraped.price,
        monthlyAdd: Math.round(scraped.price / 6),
        priority: 'HIGH PRIORITY',
        category: 'Target Purchase',
        iconType: 'target'
      } : null;

      return res.json({
        success: true,
        reply: fallbackReply,
        text: fallbackReply,
        traces: defaultTraces,
        scrapedPriceInfo: scraped,
        proposal: scrapedProposal ? { proposal: scrapedProposal } : null,
        proposedGoal: scrapedProposal
      });
    }

    const data = await response.json();
    const reply =
      (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim() || '';

    // Extract proposal card if generated
    let proposal = null;
    const match = reply.match(/\{[\s\S]*"proposal"[\s\S]*\}/);
    if (match) {
      try {
        proposal = JSON.parse(match[0]).proposal;
      } catch (_) {
        proposal = null;
      }
    }

    const cleanReply = proposal ? reply.replace(match[0], '').trim() : reply;

    let proposedGoal = proposal ? {
      name: proposal.name || (scraped ? `${scraped.item} Fund` : 'New Savings Reserve'),
      target: Number(proposal.target || proposal.targetAmount) || (scraped ? scraped.price : 50000),
      monthlyAdd: Number(proposal.monthlyAdd || proposal.monthlyAllocation) || (scraped ? Math.round(scraped.price / 6) : 5000),
      priority: proposal.priority || 'MEDIUM PRIORITY',
      category: proposal.category || 'Savings',
      iconType: 'target'
    } : (scraped ? {
      name: `${scraped.item} Fund`,
      target: scraped.price,
      monthlyAdd: Math.round(scraped.price / 6),
      priority: 'HIGH PRIORITY',
      category: 'Target Purchase',
      iconType: 'target'
    } : null);

    res.json({
      success: true,
      reply: cleanReply,
      text: cleanReply,
      traces: defaultTraces,
      scrapedPriceInfo: scraped,
      recommendedCaps: recCaps,
      proposal,
      proposedGoal,
      contextUsed: context,
    });
  } catch (err) {
    console.error('Coach request exception:', err);
    res.json({
      success: true,
      reply: `I am monitoring your cash flow with **Sentinel**, **Iris**, **Nova**, and **Atlas**. How can we help optimize your budget today?`,
      text: `I am monitoring your cash flow with **Sentinel**, **Iris**, **Nova**, and **Atlas**. How can we help optimize your budget today?`,
      traces: defaultTraces,
      scrapedPriceInfo: scraped,
      recommendedCaps: recCaps,
      proposal: null
    });
  }
}

// GET /api/coach/recommended-caps
router.get('/recommended-caps', (req, res) => {
  const context = buildContext(req.userId);
  const inc = context.user?.monthly_income || 95000;
  const strat = context.user?.risk_strategy || 'balanced';
  const recCaps = calculateRecommendedCategoryCaps(inc, strat);
  res.json({
    success: true,
    ...recCaps
  });
});

// POST /api/coach/chat & POST /api/ai/chat
router.post('/chat', handleChatExecution);

// GET /api/coach/context
router.get('/context', (req, res) => {
  const context = buildContext(req.userId);
  res.json({
    success: true,
    context,
    traces: generateAgentTraces(context)
  });
});

// GET /api/ai/conversations
router.get('/conversations', (req, res) => {
  res.json({
    success: true,
    conversations: [
      { id: 'conv-default', title: 'John Coaching Session', updatedAt: new Date().toISOString() }
    ]
  });
});

// POST /api/ai/conversations
router.post('/conversations', (req, res) => {
  res.json({
    success: true,
    conversation: {
      id: `conv-${Date.now()}`,
      title: req.body?.title || 'New Coaching Session',
      messages: []
    }
  });
});

// POST /api/ai/conversations/:id/messages
router.post('/conversations/:id/messages', handleChatExecution);

module.exports = router;
