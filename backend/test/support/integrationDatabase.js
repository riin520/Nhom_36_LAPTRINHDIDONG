const { types } = require('pg');
const testDatabase = require('./testDatabase');

const dbPath = require.resolve('../../src/db');

async function voiClient(thucHien) {
  const client = await testDatabase.ketNoiCSDLKiemThu();
  try {
    return await thucHien(client);
  } finally {
    await client.end();
  }
}

function truyVan(sql, params = []) {
  return voiClient((client) => client.query(sql, params));
}

function trongGiaoDich(thucHien) {
  return voiClient(async (client) => {
    await client.query('BEGIN');
    try {
      const ketQua = await thucHien(client);
      await client.query('COMMIT');
      return ketQua;
    } catch (err) {
      // Nếu ROLLBACK lỗi, đóng phiên trong voiClient vẫn giải phóng transaction.
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    }
  });
}

function caiDatDbKiemThu() {
  if (require.cache[dbPath]) {
    throw new Error('Phải cài DB adapter trước khi nạp app hoặc các module phụ thuộc db');
  }

  // Đồng bộ kiểu JSON với db.js mà không thực thi module đó.
  for (const oid of [20, 1700]) {
    types.setTypeParser(oid, (value) => (value === null ? null : Number(value)));
  }
  const db = {
    pool: { query: truyVan }, truyVan, trongGiaoDich, voiClient,
    voiQuanSat: testDatabase.voiQuanSat || voiClient,
    donDepFixture: testDatabase.donDepFixture || trongGiaoDich,
  };
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: db };
  return db;
}

module.exports = { caiDatDbKiemThu };
