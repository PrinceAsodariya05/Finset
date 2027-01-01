const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  type: {
    type: String,
    enum: ['income', 'expense'],
    required: true,
    default: 'expense'
  },
  category: {
    type: String,
    required: true,
    trim: true,
    default: 'Misc'
  },
  bucket: {
    type: String,
    enum: ['Fixed/Must-Pay', 'Variable/Discretionary', 'Savings/Wealth', 'Income'],
    required: true,
    default: 'Variable/Discretionary'
  },
  merchant: {
    type: String,
    required: true,
    trim: true,
    default: 'General'
  },
  paymentMode: {
    type: String,
    enum: ['UPI', 'Cash', 'Card'],
    default: 'UPI'
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  // Optional plain-text note entered by the account owner.
  note: {
    type: String,
    default: ''
  },
  // Soft-delete for the 6-second Undo window.
  isDeleted: {
    type: Boolean,
    default: false,
    index: true
  },
  deletedAt: {
    type: Date,
    default: null
  },
  // Import source tag if imported from CSV
  source: {
    type: String,
    enum: ['manual', 'quick-add', 'csv-import'],
    default: 'manual'
  },
  importHash: {
    type: String,
    default: undefined
  }
}, {
  timestamps: true
});

// Required Compound Indexes
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, category: 1 });
transactionSchema.index({ userId: 1, isDeleted: 1, date: -1 });
transactionSchema.index(
  { userId: 1, importHash: 1 },
  { unique: true, partialFilterExpression: { importHash: { $type: 'string' } } }
);
transactionSchema.set('autoIndex', false);

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
