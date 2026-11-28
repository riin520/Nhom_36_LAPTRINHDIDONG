const { truyVan } = require('../db');

async function health(req, res) {
  try {
    await truyVan('SELECT 1');
    res.json({ status: 'ok', db: true });
  } catch (err) {
    res.status(503).json({ status: 'error', db: false });
  }
}

module.exports = { health };
