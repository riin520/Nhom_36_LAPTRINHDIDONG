require('dotenv').config();

const app = require('./app');
const { pool } = require('./db');

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, () => {
  console.log(`[N36] API dang chay o cong ${PORT}`);
});

// Kiem tra DB khong lam sap server: /health se bao loi neu DB chua san sang.
pool
  .query('SELECT 1')
  .then(() => console.log('[N36] Ket noi CSDL thanh cong'))
  .catch((err) => console.error('[N36] Chua ket noi duoc CSDL:', err.message));

function dungServer(tinHieu) {
  console.log(`[N36] Nhan ${tinHieu}, dang dung server...`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => dungServer('SIGINT'));
process.on('SIGTERM', () => dungServer('SIGTERM'));

module.exports = server;
