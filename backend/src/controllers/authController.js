const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Session = require('../models/Session');
const { createSession } = require('../middleware/auth');

const publicUser = (user) => ({
  id: user._id,
  username: user.username,
  displayName: user.displayName || '',
  monthlySalary: user.monthlySalary,
  monthlyFixedBills: user.monthlyFixedBills,
  monthlySavingsTarget: user.monthlySavingsTarget,
  startingBalance: user.startingBalance,
  currency: user.currency
});

const sessionCookieOptions = (req) => {
  const secure = process.env.NODE_ENV === 'production' || (req.get('origin') || '').startsWith('https://');
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax'
  };
};

const setSessionCookie = (req, res, token) => {
  res.cookie('finset_session', token, {
    ...sessionCookieOptions(req),
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
};

const signup = async (req, res) => {
  try {
    const { username, password, displayName } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedUsername = username.trim().toLowerCase();
    if (await User.exists({ username: normalizedUsername })) {
      return res.status(409).json({ error: 'Username already exists.' });
    }

    const user = await User.create({
      username: normalizedUsername,
      displayName: (displayName || '').trim(),
      passwordHash: await bcrypt.hash(password, 12),
      monthlySalary: 0,
      monthlyFixedBills: 0,
      monthlySavingsTarget: 0,
      startingBalance: 0
    });
    setSessionCookie(req, res, await createSession(user));
    res.status(201).json({ success: true, user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Username already exists.' });
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Could not create account.' });
  }
};

const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }
    const user = await User.findOne({ username: username.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    setSessionCookie(req, res, await createSession(user));
    res.status(200).json({ success: true, user: publicUser(user) });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Could not sign in.' });
  }
};

const logout = async (req, res) => {
  try {
    await Session.findByIdAndDelete(req.sessionId);
    res.clearCookie('finset_session', sessionCookieOptions(req));
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Could not sign out.' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.status(200).json({ success: true, user: publicUser(user) });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Could not load profile.' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { displayName, monthlySalary, monthlyFixedBills, monthlySavingsTarget, startingBalance } = req.body;
    const updates = {};
    for (const [field, value] of Object.entries({
      monthlySalary,
      monthlyFixedBills,
      monthlySavingsTarget,
      startingBalance
    })) {
      if (value !== undefined) {
        const amount = Number(value);
        if (!Number.isFinite(amount) || amount < 0) {
          return res.status(400).json({ error: `${field} must be a non-negative number.` });
        }
        updates[field] = amount;
      }
    }
    if (displayName !== undefined) updates.displayName = String(displayName).trim().slice(0, 60);
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.status(200).json({ success: true, user: publicUser(user) });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Could not update profile.' });
  }
};

module.exports = { signup, login, logout, getMe, updateProfile };
