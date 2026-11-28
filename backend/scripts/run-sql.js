require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const cacFile = process.argv.slice(2);

if (cacFile.length === 0) {
  console.error('Cach dung: node scripts/run-sql.js <file.sql> [file2.sql ...]');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('Thieu DATABASE_URL trong .env');
  process.exit(1);
}

async function chay() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    // Supabase bat SSL; dat Postgres local thi chay voi PGSSL=disable.
    ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    for (const file of cacFile) {
      const duongDan = path.resolve(process.cwd(), file);
      console.log(`[N36] Dang chay ${file}...`);
      await client.query(fs.readFileSync(duongDan, 'utf8'));
    }
    console.log('[N36] Xong.');
  } finally {
    await client.end();
  }
}

chay().catch((err) => {
  console.error('[N36] Chay SQL that bai:', err.message);
  process.exit(1);
});
