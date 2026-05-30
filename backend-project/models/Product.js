const { getPool } = require('../config/db');

const create = async (product) => {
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
    `SELECT
      id AS _id,
      product_code AS productCode,
      product_name AS productName,
      category,
      quantity_in_stock AS quantityInStock,
      unit_price AS unitPrice,
      supplier_name AS supplierName,
      date_received AS dateReceived,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM products WHERE id = ?`,
    [result.insertId]
  );

  return rows[0];
};

const findAll = async () => {
  const [rows] = await getPool().query(
    `SELECT
      id AS _id,
      product_code AS productCode,
      product_name AS productName,
      category,
      quantity_in_stock AS quantityInStock,
      unit_price AS unitPrice,
      supplier_name AS supplierName,
      date_received AS dateReceived,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM products ORDER BY created_at DESC`
  );
  return rows;
};

const findByCode = async (productCode) => {
  const [rows] = await getPool().query(
    `SELECT
      id AS _id,
      product_code AS productCode,
      product_name AS productName,
      category,
      quantity_in_stock AS quantityInStock,
      unit_price AS unitPrice,
      supplier_name AS supplierName,
      date_received AS dateReceived,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM products WHERE product_code = ?`,
    [productCode]
  );
  return rows[0] || null;
};

const updateQuantityByCode = async (productCode, quantityDelta) => {
  await getPool().query(
    'UPDATE products SET quantity_in_stock = quantity_in_stock + ? WHERE product_code = ?',
    [quantityDelta, productCode]
  );
};

const deleteAll = async () => {
  await getPool().query('DELETE FROM products');
};

module.exports = { create, findAll, findByCode, updateQuantityByCode, deleteAll };
