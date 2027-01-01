/**
 * Quick Add Parser: Parses strings like "120 lunch swiggy" or "500 train pass" or "25000 salary"
 * Returns { amount, type, category, bucket, merchant, note }
 */

// Mapping of Categories to 3-Bucket System
const BUCKET_MAPPING = {
  // Fixed / Must-Pay
  Rent: 'Fixed/Must-Pay',
  Bills: 'Fixed/Must-Pay',
  Utilities: 'Fixed/Must-Pay',
  EMI: 'Fixed/Must-Pay',
  Insurance: 'Fixed/Must-Pay',
  Subscribed: 'Fixed/Must-Pay',
  Groceries: 'Fixed/Must-Pay',
  Education: 'Fixed/Must-Pay',
  Health: 'Fixed/Must-Pay',

  // Variable / Discretionary
  Food: 'Variable/Discretionary',
  Dining: 'Variable/Discretionary',
  Shopping: 'Variable/Discretionary',
  Commute: 'Variable/Discretionary',
  Travel: 'Variable/Discretionary',
  Entertainment: 'Variable/Discretionary',
  Fuel: 'Variable/Discretionary',
  Personal: 'Variable/Discretionary',
  Misc: 'Variable/Discretionary',

  // Savings / Wealth
  Savings: 'Savings/Wealth',
  Investment: 'Savings/Wealth',
  Stocks: 'Savings/Wealth',
  MF: 'Savings/Wealth',
  Crypto: 'Savings/Wealth',
  Emergency: 'Savings/Wealth',

  // Income categories
  Salary: 'Income',
  SideIncome: 'Income',
  Freelance: 'Income',
  Refund: 'Income'
};

const KEYWORD_RULES = [
  // Food & Dining
  { regex: /\b(lunch|dinner|breakfast|food|swiggy|zomato|dominos|pizza|burger|cafe|coffee|starbucks|tea|snack|restaurant|hotel|kfc|mcdonalds)\b/i, category: 'Food', merchantMatch: true },

  // Commute & Fuel
  { regex: /\b(uber|ola|rapido|cab|auto|taxi|train|metro|bus|pass|fuel|petrol|diesel|shell|hpcl|bpcl|flight)\b/i, category: 'Commute', merchantMatch: true },

  // Groceries
  { regex: /\b(groceries|grocery|blinkit|zepto|instamart|bigbasket|supermarket|dmart|milk|vegetables)\b/i, category: 'Groceries', merchantMatch: true },

  // Bills & Utilities
  { regex: /\b(rent|electricity|power|water|wifi|broadband|internet|recharge|mobile|jio|airtel|vi|dth|gas|cylinder)\b/i, category: 'Bills', merchantMatch: true },

  // Shopping & Entertainment
  { regex: /\b(amazon|flipkart|myntra|clothes|shoes|shopping|electronics|movie|netflix|prime|spotify|bookmyshow)\b/i, category: 'Shopping', merchantMatch: true },

  // Investment & Savings
  { regex: /\b(sip|mf|mutual\s*fund|stocks|zerodha|groww|indmoney|savings|fd|rd)\b/i, category: 'Investment', merchantMatch: true },

  // Income
  { regex: /\b(salary|paycheck|bonus)\b/i, category: 'Salary', type: 'income', merchantMatch: true },
  { regex: /\b(freelance|refund|dividend|cashback|stipend)\b/i, category: 'Side income', type: 'income', merchantMatch: true }
];

const parseQuickAddInput = (rawInput) => {
  if (!rawInput || typeof rawInput !== 'string') {
    return null;
  }

  const input = rawInput.trim();
  if (!input) return null;
  const isIncome = /^(?:\+|received\b|income\b)/i.test(input);
  const normalizedInput = input.replace(/^(?:\+|received\b|income\b)\s*/i, '').trim();

  // 1. Extract amount (looks for numbers, optionally with currency symbols or commas)
  const amountMatch = normalizedInput.match(/(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  let amount = 0;
  if (amountMatch) {
    amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  }

  // Remove the amount from the text to parse remaining tokens
  let remainingText = normalizedInput;
  if (amountMatch) {
    remainingText = input.replace(amountMatch[0], '').trim();
  }

  let category = isIncome ? 'Side income' : 'Misc';
  let type = isIncome ? 'income' : 'expense';
  const paymentMatch = remainingText.match(/\b(cash|card|upi)\b/i);
  const paymentMode = paymentMatch
    ? paymentMatch[1][0].toUpperCase() + paymentMatch[1].slice(1).toLowerCase()
    : 'UPI';
  if (paymentMatch) remainingText = remainingText.replace(paymentMatch[0], '').trim();
  let merchant = '';
  const tokens = remainingText.split(/\s+/).filter(Boolean);

  // 2. Keyword detection
  let matchedRule = null;
  for (const rule of KEYWORD_RULES) {
    if (rule.regex.test(remainingText)) {
      matchedRule = rule;
      category = rule.category;
      if (rule.type) type = rule.type;
      break;
    }
  }

  // 3. Infer merchant or sub-detail
  if (tokens.length > 0) {
    // If exact merchant found in token list, set it
    const knownMerchants = ['swiggy', 'zomato', 'uber', 'ola', 'rapido', 'amazon', 'flipkart', 'myntra', 'blinkit', 'zepto', 'jio', 'airtel', 'netflix', 'spotify', 'starbucks', 'shell', 'zerodha', 'groww'];
    const foundMerchant = tokens.find(t => knownMerchants.includes(t.toLowerCase()));
    if (foundMerchant) {
      merchant = foundMerchant.charAt(0).toUpperCase() + foundMerchant.slice(1).toLowerCase();
    } else if (tokens.length >= 2) {
      // e.g. "lunch swiggy" -> category: Food, merchant: Swiggy
      const nonCategoryTokens = tokens.filter(t => !matchedRule || !matchedRule.regex.test(t));
      if (nonCategoryTokens.length > 0) {
        merchant = nonCategoryTokens.map(t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()).join(' ');
      }
    } else {
      merchant = tokens[0].charAt(0).toUpperCase() + tokens[0].slice(1).toLowerCase();
    }
  }

  const bucket = type === 'income' ? 'Income' : (BUCKET_MAPPING[category] || 'Variable/Discretionary');

  return {
    rawInput: input,
    amount,
    type,
    category,
    bucket,
    merchant: merchant || (category === 'Misc' ? 'General' : category),
    paymentMode,
    date: new Date().toISOString().split('T')[0],
    note: `Quick added: "${input}"`
  };
};

module.exports = { parseQuickAddInput, BUCKET_MAPPING };
