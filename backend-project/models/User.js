const { getPool } = require('../config/db');

const findOne = async (username) => {
  const [rows] = await getPool().query(
    'SELECT id AS _id, username, password FROM users WHERE username = ?',
    [username]
  );
  return rows[0] || null;
};

const create = async ({ username, password }) => {
  const [result] = await getPool().query(
    'INSERT INTO users (username, password) VALUES (?, ?)',
    [username, password]
  );
  return { _id: result.insertId, username };
};

const deleteAll = async () => {
  await getPool().query('DELETE FROM users');
};

module.exports = { findOne, create, deleteAll };
