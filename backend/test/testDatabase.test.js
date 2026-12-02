const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { Client } = require('pg');
const { ketNoiCSDLKiemThu } = require('./support/testDatabase');

const cauHinhHopLe = {
  N36_TEST_DB_HOST: '127.0.0.1',
  N36_TEST_DB_PORT: '5432',
  N36_TEST_DB_NAME: 'nhom36_test',
  N36_TEST_DB_USER: 'nhom36_tester',
  N36_TEST_DB_PASSWORD: '  fixture-only  ',
};
const danhTinhHopLe = {
  database_name: 'nhom36_test',
  user_name: 'nhom36_tester',
  session_user_name: 'nhom36_tester',
  server_host: '127.0.0.1',
  server_port: 5432,
  is_superuser: false,
};

function datBienMoiTruong(t, cacBien) {
  const truocDo = Object.keys(cacBien).map((bien) => [bien, process.env[bien]]);
  Object.assign(process.env, cacBien);
  t.after(() => {
    for (const [bien, giaTri] of truocDo) {
      if (giaTri === undefined) delete process.env[bien];
      else process.env[bien] = giaTri;
    }
  });
}

function giaLap(t, {
  cauHinh = cauHinhHopLe,
  rows = [danhTinhHopLe],
  loiTep,
  loiKetNoi,
  loiSql,
} = {}) {
  const docTep = t.mock.method(fs, 'readFile', async () => {
    if (loiTep) throw loiTep;
    return Object.entries(cauHinh)
      .map(([bien, giaTri]) => bien + '=' + JSON.stringify(giaTri))
      .join('\n');
  });
  const ketNoi = t.mock.method(Client.prototype, 'connect', async () => {
    if (loiKetNoi) throw loiKetNoi;
  });
  const truyVan = t.mock.method(Client.prototype, 'query', async () => {
    if (loiSql) throw loiSql;
    return { rows };
  });
  const dong = t.mock.method(Client.prototype, 'end', async () => {});
  return { docTep, ketNoi, truyVan, dong };
}

test('Thiếu file vẫn từ chối dù process.env có đủ biến', async (t) => {
  datBienMoiTruong(t, cauHinhHopLe);
  const { ketNoi } = giaLap(t, { loiTep: Object.assign(new Error('fixture'), { code: 'ENOENT' }) });
  await assert.rejects(ketNoiCSDLKiemThu, /Không thể đọc \.env\.test\.local/);
  assert.equal(ketNoi.mock.callCount(), 0);
});

for (const bien of Object.keys(cauHinhHopLe)) {
  test('Thiếu ' + bien + ' trong file thì không mở kết nối', async (t) => {
    datBienMoiTruong(t, { [bien]: cauHinhHopLe[bien] });
    const cauHinh = { ...cauHinhHopLe };
    delete cauHinh[bien];
    const { ketNoi } = giaLap(t, { cauHinh });
    await assert.rejects(ketNoiCSDLKiemThu, new RegExp('Thiếu biến bắt buộc ' + bien));
    assert.equal(ketNoi.mock.callCount(), 0);
  });
}

test('Mật khẩu chỉ có khoảng trắng bị từ chối trước khi mở kết nối', async (t) => {
  const { ketNoi } = giaLap(t, { cauHinh: { ...cauHinhHopLe, N36_TEST_DB_PASSWORD: '  ' } });
  await assert.rejects(ketNoiCSDLKiemThu, /Thiếu biến bắt buộc N36_TEST_DB_PASSWORD/);
  assert.equal(ketNoi.mock.callCount(), 0);
});

for (const [bien, giaTri] of Object.entries({
  N36_TEST_DB_HOST: 'localhost',
  N36_TEST_DB_PORT: '5433',
  N36_TEST_DB_NAME: 'postgres',
  N36_TEST_DB_USER: 'postgres',
})) {
  test(bien + ' sai thì không mở kết nối', async (t) => {
    datBienMoiTruong(t, { [bien]: cauHinhHopLe[bien] });
    const { ketNoi } = giaLap(t, { cauHinh: { ...cauHinhHopLe, [bien]: giaTri } });
    await assert.rejects(ketNoiCSDLKiemThu, new RegExp('Cấu hình kiểm thử không hợp lệ: ' + bien));
    assert.equal(ketNoi.mock.callCount(), 0);
  });
}

for (const [truong, giaTri] of Object.entries({
  database_name: 'postgres',
  user_name: 'postgres',
  session_user_name: 'postgres',
  server_host: '::1',
  server_port: 5433,
})) {
  test('Danh tính thực tế sai ' + truong + ' thì đóng kết nối', async (t) => {
    const { ketNoi, truyVan, dong } = giaLap(t, { rows: [{ ...danhTinhHopLe, [truong]: giaTri }] });
    await assert.rejects(ketNoiCSDLKiemThu, /Danh tính PostgreSQL không khớp/);
    assert.equal(ketNoi.mock.callCount(), 1);
    assert.equal(truyVan.mock.callCount(), 1);
    assert.equal(dong.mock.callCount(), 1);
  });
}

test('SQL không trả hàng xác minh thì đóng kết nối', async (t) => {
  const { dong } = giaLap(t, { rows: [] });
  await assert.rejects(ketNoiCSDLKiemThu, /Danh tính PostgreSQL không khớp/);
  assert.equal(dong.mock.callCount(), 1);
});

for (const is_superuser of [true, null]) {
  test('Từ chối và đóng kết nối khi rolsuper là ' + is_superuser, async (t) => {
    const { dong } = giaLap(t, { rows: [{ ...danhTinhHopLe, is_superuser }] });
    await assert.rejects(ketNoiCSDLKiemThu, /superuser/);
    assert.equal(dong.mock.callCount(), 1);
  });
}

for (const buoc of ['loiKetNoi', 'loiSql']) {
  test(buoc + ' được báo an toàn và client được đóng', async (t) => {
    const { dong } = giaLap(t, { [buoc]: new Error('chi-tiet-driver-gia-lap') });
    await assert.rejects(ketNoiCSDLKiemThu, (err) => {
      assert.match(err.message, /Không thể kết nối hoặc đọc danh tính PostgreSQL kiểm thử/);
      assert.doesNotMatch(String(err), /chi-tiet-driver-gia-lap/);
      assert.equal(err.cause, undefined);
      return true;
    });
    assert.equal(dong.mock.callCount(), 1);
  });
}

test('Trả client hợp lệ từ đúng file dù biến bên ngoài có giá trị khác', async (t) => {
  datBienMoiTruong(t, {
    N36_TEST_DB_HOST: 'other.invalid',
    N36_TEST_DB_PORT: '5433',
    N36_TEST_DB_NAME: 'postgres',
    N36_TEST_DB_USER: 'postgres',
    N36_TEST_DB_PASSWORD: 'ambient-fixture',
    DATABASE_URL: 'not-used',
    PGHOST: 'other.invalid',
    PGPORT: '5433',
    PGDATABASE: 'postgres',
    PGUSER: 'postgres',
    PGPASSWORD: 'ambient-fixture',
    PGOPTIONS: '-c role=postgres',
    PGSSLMODE: 'require',
    PGSSLNEGOTIATION: 'direct',
    PGREPLICATION: 'database',
  });
  const { docTep, ketNoi, truyVan, dong } = giaLap(t);
  const client = await ketNoiCSDLKiemThu();
  const tep = path.resolve(__dirname, '../.env.test.local');
  assert.deepEqual(docTep.mock.calls.map((call) => call.arguments), [[tep, 'utf8']]);
  assert.equal(ketNoi.mock.callCount(), 1);
  assert.equal(truyVan.mock.callCount(), 1);
  assert.equal(client.host, '127.0.0.1');
  assert.equal(client.port, 5432);
  assert.equal(client.database, 'nhom36_test');
  assert.equal(client.user, 'nhom36_tester');
  assert.equal(client.password === cauHinhHopLe.N36_TEST_DB_PASSWORD, true);
  assert.equal(client.connectionParameters.ssl, false);
  assert.equal(client.connectionParameters.options, '-c search_path=public');
  assert.equal(client.connectionParameters.replication, 'false');
  assert.equal(dong.mock.callCount(), 0);
  await client.end();
  assert.equal(dong.mock.callCount(), 1);
});
