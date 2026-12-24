const { db } = require('../src/models');
db.sync().then(() => console.log('Tabel siap')).finally(() => db.close());
