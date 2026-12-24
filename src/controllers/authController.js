const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User, RefreshToken } = require('../models');
const { hashKey } = require('../middleware/auth');
const { fail, text } = require('../utils');
const pub = (u) => ({ id: u.id, name: u.name, username: u.username, role: u.role });

async function issueTokens(u) {
  const accessToken = jwt.sign({ id: u.id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: process.env.ACCESS_TTL || '15m' });
  const refreshToken = jwt.sign({ id: u.id, jti: crypto.randomUUID() }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  await RefreshToken.create({ userId: u.id, token: refreshToken, expiresAt: new Date(jwt.decode(refreshToken).exp * 1000) });
  return { accessToken, refreshToken };
}
exports.register = async (req, res) => {
  const name = text(req.body.name, 'Nama');
  const username = text(req.body.username, 'Username').toLowerCase();
  const password = text(req.body.password, 'Password') && req.body.password;
  if (password.length < 6) fail(400, 'Password minimal 6 karakter');
  const role = (await User.count()) === 0 ? 'admin' : 'kasir'; // akun pertama = admin
  const user = await User.create({ name, username, role, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ ...(await issueTokens(user)), user: pub(user) });
};
exports.login = async (req, res) => {
  const username = text(req.body.username, 'Username').toLowerCase();
  text(req.body.password, 'Password');
  const user = await User.findOne({ where: { username } });
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) fail(401, 'Username atau password salah');
  res.json({ ...(await issueTokens(user)), user: pub(user) });
};
exports.refresh = async (req, res) => {
  const token = text(req.body.refreshToken, 'Refresh token');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET); } catch { fail(401, 'Refresh token tidak valid'); }
  // rotasi: token lama dihapus dulu, hanya bisa dipakai sekali
  if (!(await RefreshToken.destroy({ where: { token, userId: payload.id } }))) fail(401, 'Refresh token sudah dicabut');
  res.json(await issueTokens(await User.findByPk(payload.id)));
};
exports.logout = async (req, res) => {
  await RefreshToken.destroy({ where: { token: String(req.body.refreshToken || '') } });
  res.json({ message: 'Berhasil logout' });
};
exports.apiKey = async (req, res) => {
  const apiKey = 'ksk_' + crypto.randomBytes(24).toString('hex');
  await User.update({ apiKeyHash: hashKey(apiKey) }, { where: { id: req.user.id } });
  res.status(201).json({ apiKey, message: 'Simpan sekarang, key hanya ditampilkan sekali' });
};
