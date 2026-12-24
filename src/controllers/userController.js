const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, RefreshToken } = require('../models');
const { fail, id, text } = require('../utils');
const attributes = ['id', 'name', 'username', 'role'];
const data = async (b, needPassword) => {
  const d = { name: text(b.name, 'Nama'), username: text(b.username, 'Username').toLowerCase(), role: b.role };
  if (!['admin', 'kasir'].includes(d.role)) fail(400, 'Role tidak valid');
  if (needPassword || b.password) {
    if (typeof b.password !== 'string' || b.password.length < 6) fail(400, 'Password minimal 6 karakter');
    d.passwordHash = await bcrypt.hash(b.password, 10);
  }
  return d;
};
const find = async (v) => (await User.findByPk(id(v))) || fail(404, 'User tidak ditemukan');
const view = (pk) => User.findByPk(pk, { attributes });

exports.list = async (req, res) => {
  const like = { [Op.iLike]: `%${req.query.q || ''}%` };
  res.json(await User.findAll({ attributes, where: { [Op.or]: [{ name: like }, { username: like }] }, order: [['id', 'ASC']] }));
};
exports.create = async (req, res) => res.status(201).json(await view((await User.create(await data(req.body, true))).id));
exports.update = async (req, res) => {
  const u = await find(req.params.id);
  const d = await data(req.body);
  if (u.id === req.user.id && d.role !== 'admin') fail(400, 'Tidak bisa menurunkan role akun sendiri');
  await u.update(d);
  await RefreshToken.destroy({ where: { userId: u.id } });
  res.json(await view(u.id));
};
exports.remove = async (req, res) => {
  const u = await find(req.params.id);
  if (u.id === req.user.id) fail(400, 'Tidak bisa menghapus akun sendiri');
  await u.destroy();
  res.json({ message: 'User dihapus' });
};
