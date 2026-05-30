const { getPool } = require('../config/db');

const create = async (transaction) => {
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
    `SELECT
      id AS _id,
      transaction_date AS transactionDate,
      quantity_moved AS quantityMoved,
      transaction_type AS transactionType,
      product_code AS productCode,
      warehouse_code AS warehouseCode,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM stock_transactions WHERE id = ?`,
    [result.insertId]
  );

  return rows[0];
};

const findAll = async () => {
  const [rows] = await getPool().query(
    `SELECT
      id AS _id,
      transaction_date AS transactionDate,
      quantity_moved AS quantityMoved,
      transaction_type AS transactionType,
      product_code AS productCode,
      warehouse_code AS warehouseCode,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM stock_transactions ORDER BY created_at DESC`
  );
  return rows;
};

const findById = async (id) => {
  const [rows] = await getPool().query(
    `SELECT
      id AS _id,
      transaction_date AS transactionDate,
      quantity_moved AS quantityMoved,
      transaction_type AS transactionType,
      product_code AS productCode,
      warehouse_code AS warehouseCode,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM stock_transactions WHERE id = ?`,
    [id]
  );
  return rows[0] || null;
};

const updateById = async (id, transaction) => {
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
  return findById(id);
};

const deleteById = async (id) => {
  await getPool().query('DELETE FROM stock_transactions WHERE id = ?', [id]);
};

const findSince = async (startDate) => {
  const [rows] = await getPool().query(
    `SELECT
      id AS _id,
      transaction_date AS transactionDate,
      quantity_moved AS quantityMoved,
      transaction_type AS transactionType,
      product_code AS productCode,
      warehouse_code AS warehouseCode,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM stock_transactions
     WHERE transaction_date >= ?
     ORDER BY transaction_date DESC`,
    [startDate]
  );
  return rows;
};

const deleteAll = async () => {
  await getPool().query('DELETE FROM stock_transactions');
};

module.exports = {
  create,
  findAll,
  findById,
  updateById,
  deleteById,
  findSince,
  deleteAll
};
