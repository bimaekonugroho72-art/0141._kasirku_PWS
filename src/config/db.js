require('dotenv').config();
const { Sequelize } = require('sequelize');
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL belum diisi');
module.exports = new Sequelize(url, {
  dialect: 'postgres',
  dialectModule: require('pg'), // wajib agar pg ikut ter-bundle di Vercel
  logging: false,
  define: { underscored: true, timestamps: false },
  dialectOptions: /localhost|127\.0\.0\.1/.test(url) ? {} : { ssl: { require: true, rejectUnauthorized: false } },
});
