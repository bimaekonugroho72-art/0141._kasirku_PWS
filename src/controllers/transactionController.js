const { Op, where, cast, col } = require('sequelize');
const { db, User, Customer, Product, Transaction, Item } = require('../models');
const { fail, id } = require('../utils');
const PAYMENTS = ['tunai', 'qris', 'transfer'];
const include = [{ model: User, as: 'cashier' }, Customer];
const shape = (t) => ({
  id: t.id, total: t.total, paymentMethod: t.paymentMethod, note: t.note, createdAt: t.createdAt,
  cashierName: t.cashier.name, customerId: t.customerId, customerName: t.customer?.name ?? null,
});
// kasir hanya boleh melihat transaksinya sendiri
const scope = (user) => (user.role === 'admin' ? {} : { userId: user.id });
const find = async (v, user, extra = []) =>
  (await Transaction.findOne({ where: { id: id(v), ...scope(user) }, include: [...include, ...extra] })) || fail(404, 'Transaksi tidak ditemukan');

exports.list = async (req, res) => {
  const like = { [Op.iLike]: `%${req.query.q || ''}%` };
  const rows = await Transaction.findAll({
    where: { ...scope(req.user), [Op.or]: [where(cast(col('transaction.id'), 'TEXT'), like), { '$cashier.name$': like }, { '$customer.name$': like }] },
    include, order: [['id', 'DESC']],
  });
  res.json(rows.map(shape));
};
exports.detail = async (req, res) => {
  const t = await find(req.params.id, req.user, [Item]);
  const items = t.transaction_items.map(({ productId, productName, price, qty, subtotal }) => ({ productId, productName, price, qty, subtotal }));
  res.json({ ...shape(t), items });
};
exports.create = async (req, res) => {
  const { customerId, paymentMethod = 'tunai', note, items } = req.body;
  if (!Array.isArray(items) || !items.length) fail(400, 'Keranjang kosong');
  if (!PAYMENTS.includes(paymentMethod)) fail(400, 'Metode pembayaran tidak valid');
  const result = await db.transaction(async (transaction) => {
    const t = await Transaction.create({ userId: req.user.id, customerId: customerId ?? null, paymentMethod, note: note ?? null }, { transaction });
    let total = 0;
    for (const it of items) {
      const qty = Number(it?.qty);
      if (!Number.isInteger(qty) || qty <= 0) fail(400, 'Jumlah barang tidak valid');
      const p = await Product.findByPk(id(it.productId), { transaction, lock: true });
      if (!p) fail(400, 'Produk tidak ditemukan');
      if (p.stock < qty) fail(400, `Stok ${p.name} tidak cukup (sisa ${p.stock})`);
      const subtotal = p.price * qty;
      total += subtotal;
      await Item.create({ transactionId: t.id, productId: p.id, productName: p.name, price: p.price, qty, subtotal }, { transaction });
      await p.decrement('stock', { by: qty, transaction });
    }
    await t.update({ total }, { transaction });
    return { id: t.id, total };
  });
  res.status(201).json(result);
};
exports.update = async (req, res) => {
  const { customerId, paymentMethod, note } = req.body;
  if (!PAYMENTS.includes(paymentMethod)) fail(400, 'Metode pembayaran tidak valid');
  const t = await find(req.params.id, req.user);
  await t.update({ customerId: customerId ?? null, paymentMethod, note: note ?? null });
  res.json(shape(await find(t.id, req.user)));
};
exports.remove = async (req, res) => {
  await db.transaction(async (transaction) => {
    const t = await Transaction.findByPk(id(req.params.id), { transaction, lock: true });
    if (!t) fail(404, 'Transaksi tidak ditemukan');
    for (const i of await Item.findAll({ where: { transactionId: t.id }, transaction }))
      if (i.productId) await Product.increment('stock', { by: i.qty, where: { id: i.productId }, transaction });
    await t.destroy({ transaction });
  });
  res.json({ message: 'Transaksi dihapus' });
};
