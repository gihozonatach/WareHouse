const mysql = require('mysql2/promise');

const {
  MYSQL_HOST,
  MYSQL_USER,
  MYSQL_PASSWORD,
  MYSQL_DATABASE
} = process.env;

let pool;

const initDB = async () => {
  if (!MYSQL_HOST || !MYSQL_USER || !MYSQL_DATABASE) {
    throw new Error('Missing MySQL connection environment variables');
  }

  const adminConnection = await mysql.createConnection({
    host: MYSQL_HOST,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD
  });

  await adminConnection.query(`CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}\`;`);
  await adminConnection.end();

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
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS warehouses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      warehouse_code VARCHAR(50) NOT NULL UNIQUE,
      warehouse_name VARCHAR(255) NOT NULL,
      warehouse_location VARCHAR(255) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    );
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
    );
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
    );
  `);

  console.log(`MySQL connected: ${MYSQL_HOST}/${MYSQL_DATABASE}`);
};

const getPool = () => {
  if (!pool) {
    throw new Error('Database not initialized. Call initDB first.');
  }
  return pool;
};

module.exports = { initDB, getPool };
