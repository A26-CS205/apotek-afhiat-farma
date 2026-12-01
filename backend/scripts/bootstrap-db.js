/**
 * Bootstrap basis data: membuat `database/apotek.db`, memuat seed, dan
 * mengisi hash Argon2id untuk akun demo ADM-01 & STF-01.
 *
 * Jalankan: npm run bootstrap
 */

require('dotenv').config();

const { initDatabase, closeDb, DB_PATH } = require('../server/db');

initDatabase()
  .then(() => {
    console.log(`[bootstrap] basis data siap di ${DB_PATH}`);
    closeDb();
    process.exit(0);
  })
  .catch((err) => {
    console.error('[bootstrap] gagal:', err.message);
    closeDb();
    process.exit(1);
  });
