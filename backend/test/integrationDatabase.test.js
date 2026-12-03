const { test } = require('node:test');
const assert = require('node:assert/strict');
const { types } = require('pg');
const testDatabase = require('./support/testDatabase');
const { caiDatDbKiemThu } = require('./support/integrationDatabase');

const dbPath = require.resolve('../src/db');

function giaLapKetNoi(t) {
  const parsers = [20, 1700].map((oid) => [oid, types.getTypeParser(oid)]);
  t.after(() => {
    delete require.cache[dbPath];
    for (const [oid, parser] of parsers) types.setTypeParser(oid, parser);
  });
  const clients = [];
  const ketNoi = t.mock.method(testDatabase, 'ketNoiCSDLKiemThu', async () => {
    const client = { query: t.mock.fn(async () => ({ rows: [] })), end: t.mock.fn(async () => {}) };
    clients.push(client);
    return client;
  });
  return { clients, ketNoi, db: caiDatDbKiemThu() };
}

function cacLenh(client) {
  return client.query.mock.calls.map((call) => call.arguments[0]);
}

test('Adapter thay module db trước khi import và giữ parser số', (t) => {
  const { db, ketNoi } = giaLapKetNoi(t);
  assert.equal(require(dbPath), db);
  assert.equal(types.getTypeParser(20)('42'), 42);
  assert.equal(types.getTypeParser(1700)('15000'), 15000);
  assert.equal(types.getTypeParser(1700)(null), null);
  assert.equal(ketNoi.mock.callCount(), 0);
});

test('Adapter từ chối cài khi db đã nằm trong cache', (t) => {
  giaLapKetNoi(t);
  assert.throws(caiDatDbKiemThu, /trước khi nạp app/);
});

test('pool.query và truyVan lấy client riêng qua guard và đóng cả hai', async (t) => {
  const { clients, ketNoi, db } = giaLapKetNoi(t);
  await Promise.all([db.pool.query('SELECT $1', [1]), db.truyVan('SELECT $1', [2])]);
  assert.equal(ketNoi.mock.callCount(), 2);
  assert.notEqual(clients[0], clients[1]);
  assert.deepEqual(clients.map((c) => c.query.mock.calls[0].arguments), [
    ['SELECT $1', [1]], ['SELECT $1', [2]],
  ]);
  assert.ok(clients.every((c) => c.end.mock.callCount() === 1));
});

test('Giao dịch BEGIN và COMMIT trên cùng client đã xác minh', async (t) => {
  const { clients, db } = giaLapKetNoi(t);
  const value = await db.trongGiaoDich(async (client) => {
    assert.equal(client, clients[0]);
    await client.query('SELECT 1');
    return 11;
  });
  assert.equal(value, 11);
  assert.deepEqual(cacLenh(clients[0]), ['BEGIN', 'SELECT 1', 'COMMIT']);
  assert.equal(clients[0].end.mock.callCount(), 1);
});

test('Giao dịch lỗi ROLLBACK trên cùng client rồi đóng và ném lại lỗi', async (t) => {
  const { clients, db } = giaLapKetNoi(t);
  const loi = new Error('fixture');
  await assert.rejects(db.trongGiaoDich(async (client) => {
    assert.equal(client, clients[0]);
    await client.query('SELECT 1');
    throw loi;
  }), (err) => err === loi);
  assert.deepEqual(cacLenh(clients[0]), ['BEGIN', 'SELECT 1', 'ROLLBACK']);
  assert.equal(clients[0].end.mock.callCount(), 1);
});

test('Giao dịch COMMIT lỗi vẫn thử ROLLBACK và đóng client', async (t) => {
  const { clients, db } = giaLapKetNoi(t);
  await assert.rejects(db.trongGiaoDich(async (client) => {
    client.query.mock.mockImplementationOnce(async () => { throw new Error('COMMIT fixture'); });
  }), /COMMIT fixture/);
  assert.deepEqual(cacLenh(clients[0]), ['BEGIN', 'COMMIT', 'ROLLBACK']);
  assert.equal(clients[0].end.mock.callCount(), 1);
});

test('Truy vấn lỗi vẫn đóng client', async (t) => {
  const { clients, db } = giaLapKetNoi(t);
  await assert.rejects(db.voiClient(async (client) => {
    client.query.mock.mockImplementationOnce(async () => { throw new Error('query fixture'); });
    await client.query('SELECT 1');
  }), /query fixture/);
  assert.equal(clients[0].end.mock.callCount(), 1);
});

test('Guard từ chối thì adapter không chạy callback hoặc fallback', async (t) => {
  const { clients, ketNoi, db } = giaLapKetNoi(t);
  ketNoi.mock.mockImplementationOnce(async () => { throw new Error('guard fixture'); });
  const thucHien = t.mock.fn();
  await assert.rejects(db.trongGiaoDich(thucHien), /guard fixture/);
  assert.equal(thucHien.mock.callCount(), 0);
  assert.equal(clients.length, 0);
  assert.equal(ketNoi.mock.callCount(), 1);
});
