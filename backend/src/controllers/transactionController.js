const Transaction = require('../models/Transaction');
const User = require('../models/User');
const mongoose = require('mongoose');
const crypto = require('crypto');
const csvParser = require('csv-parser');
const { Readable } = require('stream');
const { parseQuickAddInput } = require('../utils/quickAddParser');

// In-memory TTL cache for month-comparison analytics (30-60s)
const analyticsCache = new Map();
const ANALYTICS_TTL_MS = 45000; // 45 seconds

const getCacheKey = (userId, month) => `${userId}:${month || 'current'}`;

const invalidateAnalyticsCache = (userId) => {
  if (!userId) {
    analyticsCache.clear();
    return;
  }
  for (const key of analyticsCache.keys()) {
    if (key.startsWith(`${userId}:`)) {
      analyticsCache.delete(key);
    }
  }
};

/**
 * @desc    Get transactions for the authenticated user (with pagination & field projection)
 * @route   GET /api/transactions
 */
const getTransactions = async (req, res) => {
  try {
    const { userId } = req.user;

    // Build query with soft-delete filter
    const query = { userId, isDeleted: false };

    // Optional filters
    const { category, startDate, endDate, bucket, type, q, month, page = 1, limit = 50 } = req.query;
    if (!startDate && !endDate && typeof month === 'string' && /^\d{4}-\d{2}$/.test(month)) {
      const [year, value] = month.split('-').map(Number);
      query.date = {
        $gte: new Date(year, value - 1, 1),
        $lte: new Date(year, value, 0, 23, 59, 59, 999)
      };
    }

    if (category && category !== 'all') {
      query.category = category;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    if (bucket && bucket !== 'all') {
      query.bucket = bucket;
    }
    if (type && type !== 'all') query.type = type;
    if (q) {
      const safeSearch = String(q).trim().slice(0, 100);
      query.$or = [
        { merchant: { $regex: safeSearch, $options: 'i' } },
        { category: { $regex: safeSearch, $options: 'i' } },
        { note: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    // Field projection: only required fields
    const projection = 'amount type category bucket merchant paymentMode date note source isDeleted deletedAt';

    const [transactions, totalCount] = await Promise.all([
      Transaction.find(query, projection)
        .sort({ date: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Transaction.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      count: transactions.length,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      data: transactions
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * @desc    Add a new transaction (manual, quick-add, or CSV-import)
 * @route   POST /api/transactions
 */
const addTransaction = async (req, res) => {
  try {
    const { userId } = req.user;
    const { rawInput, amount, category, bucket, merchant, paymentMode, date, note } = req.body;
    const allowedTypes = ['expense', 'income'];
    const allowedBuckets = ['Fixed/Must-Pay', 'Variable/Discretionary', 'Savings/Wealth'];
    const allowedPaymentModes = ['UPI', 'Cash', 'Card'];
    if (req.body.type && !allowedTypes.includes(req.body.type)) {
      return res.status(400).json({ error: 'Transaction type is invalid.' });
    }
    if (bucket && !allowedBuckets.includes(bucket) && bucket !== 'Income') {
      return res.status(400).json({ error: 'Budget bucket is invalid.' });
    }
    if (paymentMode && !allowedPaymentModes.includes(paymentMode)) {
      return res.status(400).json({ error: 'Payment method is invalid.' });
    }

    let transactionData = {
      userId,
      amount,
      type: req.body.type || 'expense',
      category: category || 'Misc',
      bucket: req.body.type === 'income' ? 'Income' : (bucket || 'Variable/Discretionary'),
      merchant: merchant || 'General',
      paymentMode: paymentMode || 'UPI',
      date: date || new Date().toISOString().split('T')[0],
      source: 'manual',
      note: note || ''
    };

    if (rawInput) {
      const parsed = parseQuickAddInput(rawInput);
      if (!parsed) return res.status(400).json({ error: 'Enter an amount and description.' });
      const type = req.body.type || parsed.type;
      transactionData = {
        ...transactionData,
        ...parsed,
        type,
        bucket: type === 'income' ? 'Income' : (bucket || parsed.bucket),
        paymentMode: paymentMode || parsed.paymentMode,
        userId,
        source: 'quick-add'
      };
    }

    if (!Number.isFinite(Number(transactionData.amount)) || Number(transactionData.amount) <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than zero.' });
    }
    transactionData.amount = Number(transactionData.amount);
    if (transactionData.type === 'income') transactionData.bucket = 'Income';

    const transaction = new Transaction(transactionData);
    await transaction.save();

    // Invalidate analytics TTL cache for this user
    invalidateAnalyticsCache(userId);

    res.status(201).json({
      success: true,
      data: transaction
    });
  } catch (error) {
    console.error('Add transaction error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;
    const allowed = ['amount', 'type', 'category', 'bucket', 'merchant', 'paymentMode', 'date', 'note'];
    const updates = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (updates.amount !== undefined) {
      updates.amount = Number(updates.amount);
      if (!Number.isFinite(updates.amount) || updates.amount <= 0) {
        return res.status(400).json({ error: 'Amount must be greater than zero.' });
      }
    }
    if (updates.type && !['income', 'expense'].includes(updates.type)) {
      return res.status(400).json({ error: 'Transaction type is invalid.' });
    }
    if (updates.type === 'income') updates.bucket = 'Income';
    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, userId, isDeleted: false },
      updates,
      { new: true, runValidators: true }
    );
    if (!transaction) return res.status(404).json({ error: 'Transaction not found.' });

    // Invalidate analytics TTL cache for this user
    invalidateAnalyticsCache(userId);

    res.status(200).json({ success: true, data: transaction });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ error: 'Could not update transaction.' });
  }
};

/**
 * @desc    Soft-delete a transaction (marks isDeleted: true, sets deletedAt)
 * @route   DELETE /api/transactions/:id
 */
const softDeleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, userId },
      { isDeleted: true, deletedAt: new Date() },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    // Invalidate analytics TTL cache for this user
    invalidateAnalyticsCache(userId);

    res.status(200).json({
      success: true,
      message: 'Transaction deleted. You can restore it for six seconds.',
      undoable: true
    });
  } catch (error) {
    console.error('Soft delete error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * @desc    Restore a soft-deleted transaction within the six-second window
 * @route   PATCH /api/transactions/:id/restore
 */
const restoreTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, userId, isDeleted: true, deletedAt: { $gte: new Date(Date.now() - 6000) } },
      { isDeleted: false, deletedAt: null },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found or restore window expired.' });
    }

    // Invalidate analytics TTL cache for this user
    invalidateAnalyticsCache(userId);

    res.status(200).json({
      success: true,
      data: transaction,
      message: 'Transaction restored successfully.'
    });
  } catch (error) {
    console.error('Restore transaction error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * @desc    Get "Safe to Spend Today" calculator figure
 * @route   GET /api/transactions/safe-to-spend
 */
const getSafeToSpend = async (req, res) => {
  try {
    const { userId } = req.user;
    const userObjectId = new mongoose.Types.ObjectId(userId);

    const now = new Date();
    const selected = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
      ? req.query.month.split('-').map(Number)
      : [now.getFullYear(), now.getMonth() + 1];
    const selectedYear = selected[0];
    const selectedMonth = selected[1] - 1;
    const firstOfMonth = new Date(selectedYear, selectedMonth, 1);
    const lastOfMonth = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const [sideIncome, spentSoFar, savingsSaved, balanceTotals, user] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId: userObjectId, type: 'income', date: { $gte: firstOfMonth, $lte: lastOfMonth }, isDeleted: false } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjectId, type: 'expense', bucket: { $ne: 'Income' }, date: { $gte: firstOfMonth, $lte: lastOfMonth }, isDeleted: false } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjectId, type: 'expense', bucket: 'Savings/Wealth', date: { $gte: firstOfMonth, $lte: lastOfMonth }, isDeleted: false } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { userId: userObjectId, isDeleted: false, date: { $lte: endOfToday } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } }
      ]),
      User.findById(userId).select('username displayName monthlySalary monthlyFixedBills monthlySavingsTarget startingBalance')
    ]);

    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const isCurrentMonth = selectedYear === now.getFullYear() && selectedMonth === now.getMonth();
    const daysRemaining = isCurrentMonth ? daysInMonth - now.getDate() + 1 : 0;

    const salary = user ? Number(user.monthlySalary) || 0 : 0;
    const additionalIncome = sideIncome[0] ? sideIncome[0].total : 0;
    const totalIncome = salary + additionalIncome;
    const totalFixed = user ? Number(user.monthlyFixedBills) || 0 : 0;
    const totalSpent = spentSoFar[0] ? spentSoFar[0].total : 0;
    const targetSavings = user ? Number(user.monthlySavingsTarget) || 0 : 0;
    const currentSavings = savingsSaved[0] ? savingsSaved[0].total : 0;
    const startingBalance = user ? Number(user.startingBalance) || 0 : 0;
    const recordedIncome = balanceTotals.find(({ _id }) => _id === 'income')?.total || 0;
    const recordedExpenses = balanceTotals.find(({ _id }) => _id === 'expense')?.total || 0;
    const currentBalance = startingBalance + recordedIncome - recordedExpenses;

    const safeToSpend = daysRemaining
      ? Math.max(0, (totalIncome - totalFixed - targetSavings - totalSpent) / daysRemaining)
      : 0;

    res.status(200).json({
      success: true,
      data: {
        amount: Math.max(0, parseFloat(safeToSpend.toFixed(2))),
        breakdown: {
          salary,
          additionalIncome,
          monthlyIncome: totalIncome,
          fixedBills: totalFixed,
          savingsTarget: targetSavings,
          currentSavings,
          startingBalance,
          recordedIncome,
          recordedExpenses,
          currentBalance,
          spentSoFar: totalSpent,
          daysRemaining,
          daysInMonth
        }
      },
      user: user ? {
        id: user._id,
        username: user.username,
        displayName: user.displayName || ''
      } : null
    });
  } catch (error) {
    console.error('Safe to spend error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * @desc    Month-vs-Month Comparison (with in-memory 30s TTL cache & ETag support)
 * @route   GET /api/transactions/compare-month
 */
const compareMonths = async (req, res) => {
  try {
    const { userId } = req.user;
    const monthQuery = req.query.month || '';
    const cacheKey = getCacheKey(userId, monthQuery);

    const cached = analyticsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < ANALYTICS_TTL_MS) {
      res.setHeader('Cache-Control', 'private, max-age=30');
      res.setHeader('ETag', cached.etag);
      if (req.headers['if-none-match'] === cached.etag) {
        return res.status(304).end();
      }
      return res.status(200).json(cached.payload);
    }

    const now = new Date();
    const selected = typeof monthQuery === 'string' && /^\d{4}-\d{2}$/.test(monthQuery)
      ? monthQuery.split('-').map(Number)
      : [now.getFullYear(), now.getMonth() + 1];
    const selectedYear = selected[0];
    const selectedMonth = selected[1] - 1;
    const dayInSelectedMonth = Math.min(now.getDate(), new Date(selectedYear, selectedMonth + 1, 0).getDate());
    const currentMonthStart = new Date(selectedYear, selectedMonth, 1);
    const currentMonthEnd = new Date(selectedYear, selectedMonth, dayInSelectedMonth, 23, 59, 59, 999);

    const lastMonthStart = new Date(selectedYear, selectedMonth - 1, 1);
    const lastMonthDay = Math.min(dayInSelectedMonth, new Date(selectedYear, selectedMonth, 0).getDate());
    const lastMonthWindowEnd = new Date(selectedYear, selectedMonth - 1, lastMonthDay, 23, 59, 59, 999);

    const [currentMonthTransactions, lastMonthTransactions] = await Promise.all([
      Transaction.find({
        userId,
        type: { $in: ['expense', 'income'] },
        date: { $gte: currentMonthStart, $lte: currentMonthEnd },
        isDeleted: false
      }).lean(),
      Transaction.find({
        userId,
        type: { $in: ['expense', 'income'] },
        date: { $gte: lastMonthStart, $lte: lastMonthWindowEnd },
        isDeleted: false
      }).lean()
    ]);
    const currentMonthTxns = currentMonthTransactions.filter(transaction => transaction.type === 'expense');
    const lastMonthTxns = lastMonthTransactions.filter(transaction => transaction.type === 'expense');

    const dailyTotals = (transactions, dayCount) => {
      const days = Array.from({ length: dayCount }, (_, index) => ({
        day: index + 1,
        income: 0,
        expenses: 0
      }));
      transactions.forEach(transaction => {
        const day = new Date(transaction.date).getDate();
        const totals = days[day - 1];
        if (!totals) return;
        const field = transaction.type === 'income' ? 'income' : 'expenses';
        totals[field] += Number(transaction.amount) || 0;
      });
      return days;
    };

    const calculateCategorySpend = (txns) => {
      const categories = {};
      txns.forEach(t => {
        const cat = t.category || 'Misc';
        categories[cat] = (categories[cat] || 0) + t.amount;
      });
      return categories;
    };

    const currentCategories = calculateCategorySpend(currentMonthTxns);
    const lastCategories = calculateCategorySpend(lastMonthTxns);

    const allCategories = Object.keys({ ...currentCategories, ...lastCategories });

    const categoryDeltas = allCategories.map(cat => ({
      category: cat,
      current: currentCategories[cat] || 0,
      previous: lastCategories[cat] || 0,
      change: (currentCategories[cat] || 0) - (lastCategories[cat] || 0),
      changePercent: (lastCategories[cat] || 0) === 0
        ? currentCategories[cat] > 0 ? 100 : 0
        : ((currentCategories[cat] - lastCategories[cat]) / (lastCategories[cat] || 1)) * 100
    }));

    const merchantSpend = {};
    currentMonthTxns.forEach(t => {
      const mer = t.merchant || 'General';
      merchantSpend[mer] = (merchantSpend[mer] || 0) + t.amount;
    });
    const top5Merchants = Object.entries(merchantSpend)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, amount]) => ({ name, amount }));

    const currentTotal = currentMonthTxns.reduce((sum, t) => sum + t.amount, 0);
    const lastTotal = lastMonthTxns.reduce((sum, t) => sum + t.amount, 0);
    const totalDelta = currentTotal - lastTotal;
    const totalDeltaPercent = lastTotal === 0
      ? currentTotal > 0 ? 100 : 0
      : (totalDelta / lastTotal) * 100;

    const responsePayload = {
      success: true,
      data: {
        currentMonth: {
          start: currentMonthStart.toISOString().split('T')[0],
          end: currentMonthEnd.toISOString().split('T')[0],
          totalSpend: currentTotal,
          transactionCount: currentMonthTxns.length,
          dailyTotals: dailyTotals(currentMonthTransactions, dayInSelectedMonth)
        },
        lastMonth: {
          start: lastMonthStart.toISOString().split('T')[0],
          end: lastMonthWindowEnd.toISOString().split('T')[0],
          totalSpend: lastTotal,
          transactionCount: lastMonthTxns.length,
          dailyTotals: dailyTotals(lastMonthTransactions, lastMonthDay)
        },
        totalDelta,
        totalDeltaPercent: Math.round(totalDeltaPercent * 100) / 100,
        categoryDeltas: categoryDeltas.map(c => ({
          ...c,
          changePercent: Math.round(c.changePercent * 100) / 100
        })),
        top5Merchants
      }
    };

    const etag = `W/"${crypto.createHash('md5').update(JSON.stringify(responsePayload)).digest('hex')}"`;

    // Store in cache
    analyticsCache.set(cacheKey, {
      timestamp: Date.now(),
      etag,
      payload: responsePayload
    });

    res.setHeader('Cache-Control', 'private, max-age=30');
    res.setHeader('ETag', etag);

    res.status(200).json(responsePayload);
  } catch (error) {
    console.error('Month comparison error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const importCSV = async (req, res) => {
  try {
    const { userId } = req.user;
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded.' });
    }
    const rows = await new Promise((resolve, reject) => {
      const parsed = [];
      Readable.from([req.file.buffer])
        .pipe(csvParser({ mapHeaders: ({ header }) => header.trim().toLowerCase() }))
        .on('data', row => parsed.push(row))
        .on('error', reject)
        .on('end', () => resolve(parsed));
    });
    if (!rows.length) return res.status(400).json({ error: 'CSV has no transaction rows.' });

    const records = [];
    for (const row of rows) {
      const rawDescription = String(row.description || row.narration || row.merchant || '').trim();
      const amountValue = String(row.amount || '').replace(/[₹,\s]/g, '');
      const signedAmount = Number(amountValue);
      if (!rawDescription || !Number.isFinite(signedAmount) || signedAmount === 0) continue;

      const cleanMerchant = rawDescription
        .replace(/^upi\/[^/]*\//i, '')
        .replace(/@(?:icici|hdfc|sbi|axis|yesbank|kotak|okaxis|okhdfcbank)\b.*$/i, '')
        .replace(/[\/_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const merchant = cleanMerchant
        .split(' ')
        .map(part => part ? part[0].toUpperCase() + part.slice(1).toLowerCase() : '')
        .join(' ') || 'General';
      const parsed = parseQuickAddInput(`${Math.abs(signedAmount)} ${merchant}`);
      const date = row.date ? new Date(row.date) : new Date();
      if (Number.isNaN(date.getTime())) continue;

      const type = signedAmount < 0 ? 'income' : 'expense';
      const importHash = crypto.createHash('sha256')
        .update(`${date.toISOString().slice(0, 10)}|${Math.abs(signedAmount)}|${rawDescription.toLowerCase()}`)
        .digest('hex');
      records.push({
        userId,
        amount: Math.abs(signedAmount),
        type,
        category: type === 'income' ? 'Other income' : (parsed ? parsed.category : 'Misc'),
        bucket: type === 'income' ? 'Income' : (parsed ? parsed.bucket : 'Variable/Discretionary'),
        merchant,
        paymentMode: 'UPI',
        date,
        source: 'csv-import',
        note: rawDescription,
        importHash
      });
    }

    let imported = 0;
    for (const record of records) {
      const result = await Transaction.updateOne(
        { userId, importHash: record.importHash },
        { $setOnInsert: record },
        { upsert: true }
      );
      if (result.upsertedCount) imported += 1;
    }

    // Invalidate analytics TTL cache for this user
    invalidateAnalyticsCache(userId);

    res.status(201).json({
      success: true,
      count: imported,
      skipped: records.length - imported,
      message: `${imported} imported${records.length > imported ? `, ${records.length - imported} duplicates skipped` : ''}.`
    });
  } catch (error) {
    console.error('CSV import error:', error);
    res.status(500).json({ error: 'Internal server error during CSV import.' });
  }
};

module.exports = {
  getTransactions,
  addTransaction,
  updateTransaction,
  softDeleteTransaction,
  restoreTransaction,
  getSafeToSpend,
  compareMonths,
  importCSV
};