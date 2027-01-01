const crypto = require('crypto');
const Session = require('../models/Session');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies && req.cookies.finset_session;
    if (!token) {
      return res.status(401).json({ error: 'Please sign in to continue.' });
    }

    const session = await Session.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() }
    }).populate('userId', 'username displayName');

    if (!session || !session.userId) {
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }

    req.user = {
      id: session.userId._id.toString(),
      userId: session.userId._id.toString(),
      username: session.userId.username,
      displayName: session.userId.displayName
    };
    req.sessionId = session._id;
    next();
  } catch (error) {
    next(error);
  }
};

const createSession = async (user) => {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await Session.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt
  });
  return token;
};

module.exports = { verifyToken, createSession };
