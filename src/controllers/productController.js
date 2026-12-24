const { Op } = require('sequelize');
const { Product, Category } = require('../models');
const { fail, id, text } = require('../utils');
const shape = (p) => ({ id: p.id, name: p.name, price: p.price, stock: p.stock, categoryId: p.categoryId, categoryName: p.category?.name ?? null });
const findOne = (pk) => Product.findByPk(pk, { include: Category });
const data = (b) => {
  const name = text(b.name, 'Nama produk');
  if (!Number.isInteger(b.price) || b.price < 0) fail(400, 'Harga harus angka >= 0');
  if (!Number.isInteger(b.stock) || b.stock < 0) fail(400, 'Stok harus angka >= 0');
  return { name, price: b.price, stock: b.stock, categoryId: b.categoryId ?? null };
};
const get = async (v) => (await findOne(id(v))) || fail(404, 'Produk tidak ditemukan');

exports.list = async (req, res) => {
  const where = { name: { [Op.iLike]: `%${req.query.q || ''}%` } };
  if (req.query.categoryId) where.categoryId = id(req.query.categoryId);
  res.json((await Product.findAll({ where, include: Category, order: [['name', 'ASC']] })).map(shape));
};
exports.create = async (req, res) => {
  const p = await Product.create(data(req.body));
  res.status(201).json(shape(await findOne(p.id)));
};
exports.update = async (req, res) => {
  const p = await get(req.params.id);
  await p.update(data(req.body));
  res.json(shape(await findOne(p.id)));
};
exports.remove = async (req, res) => { await (await get(req.params.id)).destroy(); res.json({ message: 'Produk dihapus' }); };
