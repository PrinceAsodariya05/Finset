const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    minlength: 3,
    maxlength: 30
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: 60,
    default: ''
  },
  passwordHash: {
    type: String,
    required: true
  },
  tokenVersion: {
    type: Number,
    default: 0
  },
  // Financial profile settings for Safe-to-Spend calculator
  monthlySalary: {
    type: Number,
    default: 0,
    min: 0
  },
  monthlyFixedBills: {
    type: Number,
    default: 0,
    min: 0
  },
  monthlySavingsTarget: {
    type: Number,
    default: 0,
    min: 0
  },
  startingBalance: {
    type: Number,
    default: 0,
    min: 0
  },
  currency: {
    type: String,
    default: '₹'
  }
}, {
  timestamps: true
});

const User = mongoose.model('User', userSchema);

module.exports = User;
