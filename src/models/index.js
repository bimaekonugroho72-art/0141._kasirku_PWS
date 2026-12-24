const { DataTypes: T } = require('sequelize');
const db = require('../config/db');
const str = (n, o = {}) => ({ type: T.STRING(n), allowNull: false, ...o });
const int = (o = {}) => ({ type: T.INTEGER, allowNull: false, validate: { min: 0 }, ...o });

const User = db.define('user', {
  name: str(100), username: str(50, { unique: true }), passwordHash: str(255),
  role: { type: T.ENUM('admin', 'kasir'), allowNull: false, defaultValue: 'kasir' },
  apiKeyHash: { type: T.STRING(64), unique: true },
});
const RefreshToken = db.define('refresh_token', { token: str(512), expiresAt: { type: T.DATE, allowNull: false } });
const Category = db.define('category', { name: str(100, { unique: true }), description: T.STRING });
const Product = db.define('product', { name: str(150), price: int(), stock: int({ defaultValue: 0 }) });
const Customer = db.define('customer', { name: str(100), phone: T.STRING(30), address: T.STRING });
const Transaction = db.define('transaction', {
  total: int({ defaultValue: 0 }), paymentMethod: str(20, { defaultValue: 'tunai' }), note: T.STRING,
}, { timestamps: true, updatedAt: false });
const Item = db.define('transaction_item', { productName: str(150), price: int(), qty: int(), subtotal: int() });

const link = (parent, child, key, onDelete, as) => {
  const foreignKey = { name: key, allowNull: onDelete === 'SET NULL' };
  parent.hasMany(child, { foreignKey, onDelete });
  child.belongsTo(parent, { foreignKey, onDelete, as });
};
link(User, RefreshToken, 'userId', 'CASCADE');
link(Category, Product, 'categoryId', 'SET NULL');
link(User, Transaction, 'userId', 'RESTRICT', 'cashier');
link(Customer, Transaction, 'customerId', 'SET NULL');
link(Transaction, Item, 'transactionId', 'CASCADE');
link(Product, Item, 'productId', 'SET NULL');
module.exports = { db, User, RefreshToken, Category, Product, Customer, Transaction, Item };
