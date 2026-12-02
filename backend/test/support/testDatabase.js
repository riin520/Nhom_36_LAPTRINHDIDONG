const fs = require('node:fs/promises');
const path = require('node:path');
const { parse } = require('dotenv');
const { Client } = require('pg');

const TEP_CAU_HINH = path.resolve(__dirname, '../../.env.test.local');
const MOI_TRUONG = {
  N36_TEST_DB_HOST: '127.0.0.1',
  N36_TEST_DB_PORT: '5432',
  N36_TEST_DB_NAME: 'nhom36_test',
  N36_TEST_DB_USER: 'nhom36_tester',
};

const XAC_MINH = `SELECT pg_catalog.current_database() AS database_name,
                         current_user AS user_name,
                         session_user AS session_user_name,
                         pg_catalog.host(pg_catalog.inet_server_addr()) AS server_host,
                         pg_catalog.inet_server_port() AS server_port,
                         (SELECT rolsuper FROM pg_catalog.pg_roles WHERE rolname = current_user) AS is_superuser`;

async function docCauHinh() {
  let noiDung;
  try {
    noiDung = await fs.readFile(TEP_CAU_HINH, 'utf8');
  } catch {
    throw new Error('Không thể đọc .env.test.local');
  }

  // parse() chỉ đọc nội dung tệp và không lấy hoặc ghi giá trị trong process.env.
  const cauHinh = parse(noiDung);
  for (const [bien, giaTri] of Object.entries(MOI_TRUONG)) {
    if (!cauHinh[bien]?.trim()) throw new Error('Thiếu biến bắt buộc ' + bien);
    if (cauHinh[bien] !== giaTri) throw new Error('Cấu hình kiểm thử không hợp lệ: ' + bien);
  }
  if (!cauHinh.N36_TEST_DB_PASSWORD?.trim()) {
    throw new Error('Thiếu biến bắt buộc N36_TEST_DB_PASSWORD');
  }
  return {
    host: cauHinh.N36_TEST_DB_HOST,
    port: Number(cauHinh.N36_TEST_DB_PORT),
    database: cauHinh.N36_TEST_DB_NAME,
    user: cauHinh.N36_TEST_DB_USER,
    password: cauHinh.N36_TEST_DB_PASSWORD,
    ssl: false,
    sslnegotiation: 'postgres',
    replication: 'false',
    // Giá trị tường minh chặn PGOPTIONS và giữ truy vấn fixture trong schema public.
    options: '-c search_path=public',
    connectionTimeoutMillis: 5000,
    statement_timeout: 5000,
  };
}

// Caller chịu trách nhiệm gọi client.end() sau khi sử dụng.
async function ketNoiCSDLKiemThu() {
  const cauHinh = await docCauHinh();
  let client;
  let duocPhep = false;
  try {
    let rows;
    try {
      client = new Client(cauHinh);
      await client.connect();
      ({ rows } = await client.query(XAC_MINH));
    } catch {
      throw new Error('Không thể kết nối hoặc đọc danh tính PostgreSQL kiểm thử');
    }
    const [thucTe] = rows;
    if (rows.length !== 1 ||
        thucTe.database_name !== cauHinh.database ||
        thucTe.user_name !== cauHinh.user ||
        thucTe.session_user_name !== cauHinh.user ||
        thucTe.server_host !== cauHinh.host ||
        thucTe.server_port !== cauHinh.port) {
      throw new Error('Danh tính PostgreSQL không khớp môi trường kiểm thử đã duyệt');
    }
    if (thucTe.is_superuser !== false) {
      throw new Error('Không xác nhận được tài khoản kiểm thử không có quyền superuser');
    }
    duocPhep = true;
    return client;
  } finally {
    if (!duocPhep && client) await client.end().catch(() => {});
  }
}

module.exports = { ketNoiCSDLKiemThu };
