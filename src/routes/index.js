const router = require('express').Router();
const { authenticate: auth, jwtOrApiKey, requireRole } = require('../middleware/auth');
const { wrap } = require('../utils');
const { Category, Customer } = require('../models');
const crud = require('../controllers/crudController');
const a = require('../controllers/authController');
const t = require('../controllers/transactionController');
const admin = requireRole('admin');
const staff = requireRole('admin', 'kasir');

for (const k of ['register', 'login', 'refresh', 'logout']) router.post(`/auth/${k}`, wrap(a[k]));
router.post('/keys', auth, wrap(a.apiKey));
router.post('/chat', jwtOrApiKey, wrap(require('../controllers/chatController').chat));

const resource = (path, c, write, read = []) => {
  router.get(path, auth, ...read, wrap(c.list));
  router.post(path, auth, write, wrap(c.create));
  router.put(`${path}/:id`, auth, write, wrap(c.update));
  router.delete(`${path}/:id`, auth, admin, wrap(c.remove));
};
resource('/categories', crud(Category, ['name', 'description'], ['name', 'description']), admin);
resource('/customers', crud(Customer, ['name', 'phone', 'address'], ['name', 'phone']), staff);
resource('/products', require('../controllers/productController'), admin);
resource('/users', require('../controllers/userController'), admin, [admin]);

router.get('/transactions', auth, wrap(t.list));
router.get('/transactions/:id', auth, wrap(t.detail));
router.post('/transactions', auth, wrap(t.create));
router.put('/transactions/:id', auth, admin, wrap(t.update));
router.delete('/transactions/:id', auth, admin, wrap(t.remove));
module.exports = router;
