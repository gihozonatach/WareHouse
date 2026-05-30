const { getPool } = require('../config/db');

const create = async (warehouse) => {
  const [result] = await getPool().query(
    `INSERT INTO warehouses
      (warehouse_code, warehouse_name, warehouse_location)
     VALUES (?, ?, ?)`,
    [warehouse.warehouseCode, warehouse.warehouseName, warehouse.warehouseLocation]
  );

  const [rows] = await getPool().query(
    `SELECT
      id AS _id,
      warehouse_code AS warehouseCode,
      warehouse_name AS warehouseName,
      warehouse_location AS warehouseLocation,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM warehouses WHERE id = ?`,
    [result.insertId]
  );

  return rows[0];
};

const findAll = async () => {
  const [rows] = await getPool().query(
    `SELECT
      id AS _id,
      warehouse_code AS warehouseCode,
      warehouse_name AS warehouseName,
      warehouse_location AS warehouseLocation,
      created_at AS createdAt,
      updated_at AS updatedAt
     FROM warehouses ORDER BY created_at DESC`
  );
  return rows;
};

const deleteAll = async () => {
  await getPool().query('DELETE FROM warehouses');
};

module.exports = { create, findAll, deleteAll };
