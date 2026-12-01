/**
 * Inisialisasi basis data SQLite lokal Apotek Afhiat Farma.
 * - Membaca `database/schema.sql` & `database/seed.sql` milik Agen Database.
 * - Membuat hash Argon2id nyata untuk akun demo ADM-01 & STF-01.
 * - Memakai helper transaksi atomik dari `database/db.js`.
 */

const fs = require('fs');
const path = require('path');
const argon2 = require('argon2');
const { PROJECT_ROOT, DATABASE_DIR, muatDbModule } = require('./paths');

const DB_DIR = DATABASE_DIR;
const SCHEMA_PATH = path.join(DB_DIR, 'schema.sql');
const SEED_PATH = path.join(DB_DIR, 'seed.sql');

/**
 * Lokasi basis data: `database/apotek.db` (sesuai database/HANDOFF_BUILDER.md).
 * Nilai DB_PATH relatif ditafsirkan relatif terhadap root proyek.
 */
function resolveDbPath() {
  const raw = process.env.DB_PATH;
  if (!raw) return path.join(DB_DIR, 'apotek.db');
  return path.isAbsolute(raw) ? raw : path.resolve(PROJECT_ROOT, raw);
}

const DB_PATH = resolveDbPath();

// Modul db.js milik Agen Database (pemilik folder `database/`).
const dbModule = muatDbModule();

/** Kata sandi demo sesuai docs/CONTENT.md (hanya untuk lingkungan demo/uji). */
const DEMO_PASSWORDS = {
  'ADM-01': 'pengelola',
  'STF-01': 'staf',
};

let db = null;

function getDb() {
  if (!db) {
    db = dbModule.getDb(DB_PATH);
  }
  return db;
}

async function hashPassword(plain) {
  return argon2.hash(plain, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

/**
 * Membuat basis data bila belum ada, lalu mengisi data awal & hash Argon2id.
 */
async function initDatabase() {
  const conn = getDb();
  conn.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));

  const jumlahProduk = conn.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  if (jumlahProduk === 0) {
    conn.exec(fs.readFileSync(SEED_PATH, 'utf8'));
    console.log('[db] data awal (seed.sql) dimuat.');
  } else {
    console.log('[db] data sudah ada, seed dilewati.');
  }

  const updateStmt = conn.prepare('UPDATE users SET password_hash = ? WHERE username = ?');
  for (const [username, plain] of Object.entries(DEMO_PASSWORDS)) {
    const user = conn.prepare('SELECT password_hash FROM users WHERE username = ?').get(username);
    if (!user) continue;
    const valid = user.password_hash.includes('PLACEHOLDER')
      ? false
      : await argon2.verify(user.password_hash, plain).catch(() => false);
    if (!valid) {
      updateStmt.run(await hashPassword(plain), username);
      console.log(`[db] hash Argon2id diperbarui untuk ${username}.`);
    }
  }

  return conn;
}

function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
  dbModule.closeDb();
}

module.exports = { getDb, initDatabase, closeDb, DB_PATH };
