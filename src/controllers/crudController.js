const { Op } = require('sequelize');
const { fail, id, text } = require('../utils');

// CRUDS generik untuk categories dan customers
module.exports = (Model, fields, searchCols) => {
  const data = (b) => {
    text(b.name, 'name');
    return Object.fromEntries(fields.map((f) => [f, b[f] || null]));
  };
  const find = async (v) => (await Model.findByPk(id(v))) || fail(404, 'Data tidak ditemukan');
  return {
    list: async (req, res) => res.json(await Model.findAll({
      where: { [Op.or]: searchCols.map((c) => ({ [c]: { [Op.iLike]: `%${req.query.q || ''}%` } })) },
      order: [['id', 'DESC']],
    })),
    create: async (req, res) => res.status(201).json(await Model.create(data(req.body))),
    update: async (req, res) => res.json(await (await find(req.params.id)).update(data(req.body))),
    remove: async (req, res) => { await (await find(req.params.id)).destroy(); res.json({ message: 'Data dihapus' }); },
  };
};
