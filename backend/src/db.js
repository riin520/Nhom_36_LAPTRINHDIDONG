require('dotenv').config();

const { Pool, types } = require('pg');

// AGENTS.md muc 3.2: tien la BIGINT. pg tra BIGINT/NUMERIC (SUM) dang chuoi nen phai ep ve Number.
types.setTypeParser(20, (value) => (value === null ? null : Number(value)));
types.setTypeParser(1700, (value) => (value === null ? null : Number(value)));

// AGENTS.md muc 2/6: Supabase pooler session mode port 5432, SSL khong kiem chung chi.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Supabase bat SSL; Postgres local thi chay voi PGSSL=disable.
  ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false },
  max: 5,
});

pool.on('error', (err) => {
  // Loi cua client idle trong pool, khong lam sap process.
  console.error('[N36][db] loi pool:', err.message);
});

/**
 * Chay mot cau truy van tham so hoa ($1, $2...).
 * @param {string} text
 * @param {Array} params
 */
function truyVan(text, params = []) {
  return pool.query(text, params);
}

/**
 * Chay callback trong mot transaction.
 * Tu BEGIN/COMMIT/ROLLBACK va luon release client ve pool.
 * @param {(client: import('pg').PoolClient) => Promise<any>} callback
 */
async function trongGiaoDich(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ketQua = await callback(client);
    await client.query('COMMIT');
    return ketQua;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (loiRollback) {
      console.error('[N36][db] rollback that bai:', loiRollback.message);
    }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, truyVan, trongGiaoDich };
