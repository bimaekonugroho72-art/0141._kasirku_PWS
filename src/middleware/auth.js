const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
const { wrap, fail } = require('../utils');
const hashKey = (k) => crypto.createHash('sha256').update(k).digest('hex');

const authenticate = wrap(async (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { fail(401, 'Token tidak ada, tidak valid, atau kedaluwarsa'); }
  req.user = payload;
  next();
});
// Chatbot: boleh pakai JWT atau header x-api-key
const jwtOrApiKey = wrap(async (req, res, next) => {
  const key = req.headers['x-api-key'];
  if (!key) return authenticate(req, res, next);
  const user = await User.findOne({ where: { apiKeyHash: hashKey(key) } });
  if (!user) fail(401, 'API key tidak valid');
  req.user = { id: user.id, role: user.role, name: user.name };
  next();
});
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Akses ditolak untuk role ini' });
module.exports = { authenticate, jwtOrApiKey, requireRole, hashKey };
