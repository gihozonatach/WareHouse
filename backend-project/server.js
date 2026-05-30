const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');

dotenv.config();

const {
  MYSQL_HOST = 'localhost',
  MYSQL_USER = 'root',
  MYSQL_PASSWORD = '',
  MYSQL_DATABASE = 'sms',
  PORT = 8000,
  JWT_SECRET = 'stockhub_secret_key_2026'
} = process.env;

let pool;

const initDB = async () => {
  if (!MYSQL_HOST || !MYSQL_USER || !MYSQL_DATABASE || !JWT_SECRET) {
    throw new Error('Missing MySQL or JWT environment variables');
  }

  const admin = await mysql.createConnection({
    host: MYSQL_HOST,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD
  });

  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}\`;`);
  await admin.end();

  pool = mysql.createPool({
    host: MYSQL_HOST,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  const [userColumns] = await pool.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE table_schema = ? AND table_name = 'users'`,
    [MYSQL_DATABASE]
  );
  const columns = userColumns.map(c => c.COLUMN_NAME);

  if (columns.includes('userID') && !columns.includes('id')) {
    await pool.query(`ALTER TABLE users CHANGE COLUMN userID id INT AUTO_INCREMENT`);
  } else if (!columns.includes('id')) {
    await pool.query(`ALTER TABLE users ADD COLUMN id INT NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST`);
  }

  await pool.query(`
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      ADD COLUMN IF NOT EXISTS updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS warehouses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      warehouse_code VARCHAR(50) NOT NULL UNIQUE,
      warehouse_name VARCHAR(255) NOT NULL,
      warehouse_location VARCHAR(255) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_code VARCHAR(50) NOT NULL UNIQUE,
      product_name VARCHAR(255) NOT NULL,
      category VARCHAR(255) NOT NULL,
      quantity_in_stock INT NOT NULL DEFAULT 0,
      unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      supplier_name VARCHAR(255) NOT NULL,
      date_received DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stock_transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      transaction_date DATETIME NOT NULL,
      quantity_moved INT NOT NULL,
      transaction_type ENUM('IN', 'OUT') NOT NULL,
      product_code VARCHAR(50) NOT NULL,
      warehouse_code VARCHAR(50) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (product_code) REFERENCES products(product_code) ON DELETE RESTRICT ON UPDATE CASCADE,
      FOREIGN KEY (warehouse_code) REFERENCES warehouses(warehouse_code) ON DELETE RESTRICT ON UPDATE CASCADE
    )
  `);

  console.log(`MySQL connected: ${MYSQL_HOST}/${MYSQL_DATABASE}`);
};

const getPool = () => {
  if (!pool) {
    throw new Error('Database not initialized');
  }
  return pool;
};

const mapProduct = (row) => ({
  _id: row.id,
  productCode: row.product_code,
  productName: row.product_name,
  category: row.category,
  quantityInStock: row.quantity_in_stock,
  unitPrice: Number(row.unit_price),
  supplierName: row.supplier_name,
  dateReceived: row.date_received,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const mapWarehouse = (row) => ({
  _id: row.id,
  warehouseCode: row.warehouse_code,
  warehouseName: row.warehouse_name,
  warehouseLocation: row.warehouse_location,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const mapTransaction = (row) => ({
  _id: row.id,
  transactionDate: row.transaction_date,
  quantityMoved: row.quantity_moved,
  transactionType: row.transaction_type,
  productCode: row.product_code,
  warehouseCode: row.warehouse_code,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const findUser = async (username) => {
  const [rows] = await getPool().query(
    'SELECT id, username, password FROM users WHERE username = ?',
    [username]
  );
  return rows[0] || null;
};

const createUser = async (username, password) => {
  const [result] = await getPool().query(
    'INSERT INTO users (username, password) VALUES (?, ?)',
    [username, password]
  );
  return { _id: result.insertId, username };
};

const createProduct = async (product) => {
  const [result] = await getPool().query(
    `INSERT INTO products
      (product_code, product_name, category, quantity_in_stock, unit_price, supplier_name, date_received)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      product.productCode,
      product.productName,
      product.category,
      product.quantityInStock,
      product.unitPrice,
      product.supplierName,
      product.dateReceived
    ]
  );
  const [rows] = await getPool().query(
    'SELECT * FROM products WHERE id = ?',
    [result.insertId]
  );
  return mapProduct(rows[0]);
};

const findAllProducts = async () => {
  const [rows] = await getPool().query(
    'SELECT * FROM products ORDER BY created_at DESC'
  );
  return rows.map(mapProduct);
};

const findProductByCode = async (productCode) => {
  const [rows] = await getPool().query(
    'SELECT * FROM products WHERE product_code = ?',
    [productCode]
  );
  return rows[0] ? mapProduct(rows[0]) : null;
};

const updateProductQuantity = async (productCode, delta) => {
  await getPool().query(
    'UPDATE products SET quantity_in_stock = quantity_in_stock + ? WHERE product_code = ?',
    [delta, productCode]
  );
};

const createWarehouse = async (warehouse) => {
  const [result] = await getPool().query(
    `INSERT INTO warehouses
      (warehouse_code, warehouse_name, warehouse_location)
     VALUES (?, ?, ?)`,
    [warehouse.warehouseCode, warehouse.warehouseName, warehouse.warehouseLocation]
  );
  const [rows] = await getPool().query(
    'SELECT * FROM warehouses WHERE id = ?',
    [result.insertId]
  );
  return mapWarehouse(rows[0]);
};

const findAllWarehouses = async () => {
  const [rows] = await getPool().query(
    'SELECT * FROM warehouses ORDER BY created_at DESC'
  );
  return rows.map(mapWarehouse);
};

const createTransaction = async (transaction) => {
  const [result] = await getPool().query(
    `INSERT INTO stock_transactions
      (transaction_date, quantity_moved, transaction_type, product_code, warehouse_code)
     VALUES (?, ?, ?, ?, ?)`,
    [
      transaction.transactionDate,
      transaction.quantityMoved,
      transaction.transactionType,
      transaction.productCode,
      transaction.warehouseCode
    ]
  );
  const [rows] = await getPool().query(
    'SELECT * FROM stock_transactions WHERE id = ?',
    [result.insertId]
  );
  return mapTransaction(rows[0]);
};

const findAllTransactions = async () => {
  const [rows] = await getPool().query(
    'SELECT * FROM stock_transactions ORDER BY created_at DESC'
  );
  return rows.map(mapTransaction);
};

const findTransactionById = async (id) => {
  const [rows] = await getPool().query(
    'SELECT * FROM stock_transactions WHERE id = ?',
    [id]
  );
  return rows[0] ? mapTransaction(rows[0]) : null;
};

const updateTransactionById = async (id, transaction) => {
  await getPool().query(
    `UPDATE stock_transactions SET
       transaction_date = ?,
       quantity_moved = ?,
       transaction_type = ?,
       product_code = ?,
       warehouse_code = ?
     WHERE id = ?`,
    [
      transaction.transactionDate,
      transaction.quantityMoved,
      transaction.transactionType,
      transaction.productCode,
      transaction.warehouseCode,
      id
    ]
  );
  return findTransactionById(id);
};

const deleteTransactionById = async (id) => {
  await getPool().query('DELETE FROM stock_transactions WHERE id = ?', [id]);
};

const findTransactionsSince = async (startDate) => {
  const [rows] = await getPool().query(
    'SELECT * FROM stock_transactions WHERE transaction_date >= ? ORDER BY transaction_date DESC',
    [startDate]
  );
  return rows.map(mapTransaction);
};

const auth = (req, res, next) => {
  const token = req.header('x-auth-token');
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Stock Management System backend running' });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password required' });
    }
    const existingUser = await findUser(username);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const user = await createUser(username, hashedPassword);
    const payload = { user: { id: user._id } };
    jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
      if (err) throw err;
      res.json({ token, username: user.username });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password required' });
    }
    const user = await findUser(username);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const payload = { user: { id: user.id } };
    jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
      if (err) throw err;
      res.json({ token, username: user.username });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/products', auth, async (req, res) => {
  try {
    const product = await createProduct(req.body);
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/products', auth, async (req, res) => {
  try {
    const products = await findAllProducts();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/products/:code', auth, async (req, res) => {
  try {
    const product = await findProductByCode(req.params.code);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/warehouses', auth, async (req, res) => {
  try {
    const warehouse = await createWarehouse(req.body);
    res.status(201).json(warehouse);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/warehouses', auth, async (req, res) => {
  try {
    const warehouses = await findAllWarehouses();
    res.json(warehouses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/transactions', auth, async (req, res) => {
  try {
    const transaction = await createTransaction(req.body);
    const qty = req.body.transactionType === 'IN'
      ? req.body.quantityMoved
      : -req.body.quantityMoved;
    await updateProductQuantity(req.body.productCode, qty);
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/transactions', auth, async (req, res) => {
  try {
    const transactions = await findAllTransactions();
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/transactions/:id', auth, async (req, res) => {
  try {
    const oldTransaction = await findTransactionById(req.params.id);
    if (!oldTransaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    const oldQty = oldTransaction.transactionType === 'IN'
      ? oldTransaction.quantityMoved
      : -oldTransaction.quantityMoved;
    const newQty = req.body.transactionType === 'IN'
      ? req.body.quantityMoved
      : -req.body.quantityMoved;

    if (oldTransaction.productCode === req.body.productCode) {
      await updateProductQuantity(req.body.productCode, newQty - oldQty);
    } else {
      await updateProductQuantity(oldTransaction.productCode, -oldQty);
      await updateProductQuantity(req.body.productCode, newQty);
    }

    const transaction = await updateTransactionById(req.params.id, req.body);
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/transactions/:id', auth, async (req, res) => {
  try {
    const transaction = await findTransactionById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    const qty = transaction.transactionType === 'IN'
      ? transaction.quantityMoved
      : -transaction.quantityMoved;
    await updateProductQuantity(transaction.productCode, -qty);
    await deleteTransactionById(req.params.id);
    res.json({ message: 'Transaction deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/transactions/reports', auth, async (req, res) => {
  try {
    const { period } = req.query;
    const now = new Date();
    let startDate;

    if (period === 'daily') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'weekly') {
      const day = now.getDay();
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
    } else if (period === 'monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(0);
    }

    const transactions = await findTransactionsSince(startDate);
    const products = await findAllProducts();
    const warehouses = await findAllWarehouses();
    const stockIn = transactions.filter(t => t.transactionType === 'IN')
      .reduce((sum, t) => sum + t.quantityMoved, 0);
    const stockOut = transactions.filter(t => t.transactionType === 'OUT')
      .reduce((sum, t) => sum + t.quantityMoved, 0);

    res.json({
      period,
      startDate,
      totalStockIn: stockIn,
      totalStockOut: stockOut,
      availableStock: products.reduce((sum, p) => sum + p.quantityInStock, 0),
      transactions,
      products,
      warehouses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const startServer = async () => {
  await initDB();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
