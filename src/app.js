require('dotenv').config();
const express = require('express');
const cors = require('cors');
const spec = require('./docs/openapi');
const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api-docs.json', (req, res) => res.json(spec));
const cdn = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14';
app.get('/api-docs', (req, res) => res.send(`<!doctype html><title>KasirKu API</title><link rel="stylesheet" href="${cdn}/swagger-ui.css"><div id="ui"></div><script src="${cdn}/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/api-docs.json',dom_id:'#ui'})</script>`));
app.use('/api', require('./routes'));
app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));

app.use((err, req, res, next) => {
  if (err.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ message: 'Data sudah ada (duplikat)' });
  if (err.name === 'SequelizeForeignKeyConstraintError') return res.status(409).json({ message: 'Data terkait tidak ada atau masih dipakai' });
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeDatabaseError' && /^22/.test(err.original?.code))
    return res.status(400).json({ message: 'Input tidak valid' });
  if (err.status) return res.status(err.status).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server' });
});
module.exports = app;
