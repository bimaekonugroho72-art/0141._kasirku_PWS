const { Op } = require('sequelize');
const { Product, Transaction } = require('../models');
const { fail, text } = require('../utils');

exports.chat = async (req, res) => {
  const message = text(req.body.message, 'message');
  if (message.length > 500) fail(400, 'message maksimal 500 karakter');
  if (!process.env.OPENROUTER_API_KEY) fail(503, 'Chatbot belum dikonfigurasi');
  // awal hari menurut WIB (UTC+7)
  const wib = 7 * 36e5;
  const since = new Date(Math.floor((Date.now() + wib) / 864e5) * 864e5 - wib);
  const where = { createdAt: { [Op.gte]: since }, ...(req.user.role === 'admin' ? {} : { userId: req.user.id }) };
  const [products, count, total] = await Promise.all([
    Product.findAll({ attributes: ['name', 'price', 'stock'], limit: 100, raw: true }),
    Transaction.count({ where }),
    Transaction.sum('total', { where }),
  ]);
  const context = JSON.stringify({ produk: products, penjualanHariIni: { jumlah: count, total: total || 0 } });
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || 'openrouter/free',
      max_tokens: 1000,
      messages: [
        { role: 'system', content: `Kamu asisten toko KasirKu. Jawab singkat dalam bahasa Indonesia, hanya berdasarkan data ini: ${context}` },
        { role: 'user', content: message },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  }).catch(() => fail(502, 'OpenRouter tidak bisa dihubungi'));
  const reply = r.ok && (await r.json()).choices?.[0]?.message?.content;
  if (!reply) fail(502, 'Chatbot gagal menjawab, coba lagi');
  res.json({ reply });
};
