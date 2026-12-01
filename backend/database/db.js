/**
 * Modul Koneksi & Helper Transaksi SQLite 3 - Apotek Afhiat Farma
 * Rujukan: docs/DATABASE.md & docs/STRUCTURE.md
 *
 * Catatan:
 * - Membutuhkan paket `better-sqlite3` pada proyek backend (`site/package.json`).
 * - Seluruh operasi pengubahan stok menggunakan SQLite TRANSACTION atomik dan
 *   prepared statement berparameter (`?`) untuk mencegah SQL Injection.
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DEFAULT_DB_PATH = path.join(__dirname, 'apotek.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let dbInstance = null;

/**
 * Mengembalikan koneksi singleton SQLite 3 dengan foreign_keys & WAL aktif.
 * @param {string} [customPath] - Lokasi berkas database opsional (override DB_PATH).
 * @returns {import('better-sqlite3').Database}
 */
function getDb(customPath) {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  const dbPath = customPath || process.env.DB_PATH || DEFAULT_DB_PATH;
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

/**
 * Menginisialisasi skema tabel dari `database/schema.sql` secara idempoten.
 * @param {import('better-sqlite3').Database} [db]
 */
function initSchema(db = getDb()) {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);
  return db;
}

/**
 * Mencatat stok masuk & menambah `products.stok_saat_ini` secara atomik.
 * Mendukung foto bukti lampiran nota/faktur/kemasan obat.
 * @param {object} input
 * @param {string} input.tanggal_pencatatan - Format YYYY-MM-DD
 * @param {number|null} input.supplier_id
 * @param {string} input.nama_supplier
 * @param {string} input.id_produk
 * @param {number} input.jumlah_masuk - Wajib bilangan bulat > 0
 * @param {string|null} [input.tanggal_kedaluwarsa]
 * @param {number|null} [input.user_id]
 * @param {string|null} [input.foto_bukti] - Lampiran foto faktur/nota/kemasan
 * @param {import('better-sqlite3').Database} [db]
 */
function recordStockIn(input, db = getDb()) {
  const qty = Number(input.jumlah_masuk);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('Jumlah stok masuk harus bilangan bulat lebih dari 0.');
  }
  if (!input.id_produk || !input.tanggal_pencatatan || !input.nama_supplier) {
    throw new Error('Produk, supplier, dan tanggal pencatatan wajib diisi.');
  }

  const tx = db.transaction((payload) => {
    const product = db
      .prepare('SELECT id_produk, nama_produk, satuan, stok_saat_ini FROM products WHERE id_produk = ?')
      .get(payload.id_produk);

    if (!product) {
      throw new Error(`Produk ${payload.id_produk} tidak ditemukan.`);
    }

    const insertResult = db
      .prepare(
        `INSERT INTO stock_in (
          tanggal_pencatatan, supplier_id, nama_supplier, id_produk, nama_produk,
          jumlah_masuk, satuan, tanggal_kedaluwarsa, user_id, foto_bukti
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        payload.tanggal_pencatatan,
        payload.supplier_id ?? null,
        payload.nama_supplier.trim(),
        product.id_produk,
        product.nama_produk,
        qty,
        payload.satuan ? payload.satuan.trim() : product.satuan,
        payload.tanggal_kedaluwarsa || null,
        payload.user_id ?? null,
        payload.foto_bukti ? payload.foto_bukti.trim() : null
      );

    db.prepare(
      `UPDATE products
       SET stok_saat_ini = stok_saat_ini + ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id_produk = ?`
    ).run(qty, product.id_produk);

    return {
      stockInId: insertResult.lastInsertRowid,
      id_produk: product.id_produk,
      stok_sebelumnya: product.stok_saat_ini,
      stok_terbaru: product.stok_saat_ini + qty,
    };
  });

  return tx(input);
}

/**
 * Mencatat stok keluar & mengurangi `products.stok_saat_ini` secara atomik.
 * Menolak jika jumlah <= 0 atau melebihi stok tersedia.
 * @param {object} input
 * @param {string} input.tanggal_pencatatan - Format YYYY-MM-DD
 * @param {string} input.id_produk
 * @param {number} input.jumlah_keluar - Wajib bilangan bulat > 0 dan <= stok_saat_ini
 * @param {'penjualan'|'kedaluwarsa'|'rusak'|'penyesuaian'} input.alasan_keluar
 * @param {string} input.keterangan_keluar
 * @param {string|null} [input.tanggal_kedaluwarsa]
 * @param {number|null} [input.user_id]
 * @param {import('better-sqlite3').Database} [db]
 */
function recordStockOut(input, db = getDb()) {
  const ALLOWED_REASONS = new Set(['penjualan', 'kedaluwarsa', 'rusak', 'penyesuaian']);
  const qty = Number(input.jumlah_keluar);

  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('Jumlah stok keluar harus bilangan bulat lebih dari 0.');
  }
  if (!ALLOWED_REASONS.has(input.alasan_keluar)) {
    throw new Error('Alasan stok keluar tidak valid.');
  }
  if (!input.id_produk || !input.tanggal_pencatatan || !input.keterangan_keluar) {
    throw new Error('Produk, tanggal pencatatan, dan keterangan keluar wajib diisi.');
  }

  const tx = db.transaction((payload) => {
    const product = db
      .prepare('SELECT id_produk, nama_produk, satuan, stok_saat_ini FROM products WHERE id_produk = ?')
      .get(payload.id_produk);

    if (!product) {
      throw new Error(`Produk ${payload.id_produk} tidak ditemukan.`);
    }
    if (qty > product.stok_saat_ini) {
      throw new Error(
        `Stok tidak mencukupi untuk ${product.nama_produk}. Tersedia: ${product.stok_saat_ini}, diminta: ${qty}.`
      );
    }

    const insertResult = db
      .prepare(
        `INSERT INTO stock_out (
          tanggal_pencatatan, id_produk, nama_produk, jumlah_keluar, satuan,
          tanggal_kedaluwarsa, alasan_keluar, keterangan_keluar, user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        payload.tanggal_pencatatan,
        product.id_produk,
        product.nama_produk,
        qty,
        payload.satuan ? payload.satuan.trim() : product.satuan,
        payload.tanggal_kedaluwarsa || null,
        payload.alasan_keluar,
        payload.keterangan_keluar.trim(),
        payload.user_id ?? null
      );

    db.prepare(
      `UPDATE products
       SET stok_saat_ini = stok_saat_ini - ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id_produk = ? AND stok_saat_ini >= ?`
    ).run(qty, product.id_produk, qty);

    return {
      stockOutId: insertResult.lastInsertRowid,
      id_produk: product.id_produk,
      stok_sebelumnya: product.stok_saat_ini,
      stok_terbaru: product.stok_saat_ini - qty,
    };
  });

  return tx(input);
}

/**
 * Mencatat transaksi penjualan ke tabel `sales` & `stock_out` sekaligus
 * mengurangi `products.stok_saat_ini` secara atomik.
 * @param {object} input
 * @param {string} input.tanggal - Format YYYY-MM-DD
 * @param {string} input.id_transaksi - Contoh: TRX20261105018
 * @param {string} input.id_produk
 * @param {number} input.jumlah_terjual
 * @param {number|null} [input.user_id]
 * @param {import('better-sqlite3').Database} [db]
 */
function recordSale(input, db = getDb()) {
  const qty = Number(input.jumlah_terjual);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('Jumlah terjual harus bilangan bulat lebih dari 0.');
  }
  if (!input.tanggal || !input.id_transaksi || !input.id_produk) {
    throw new Error('Tanggal, ID transaksi, dan ID produk wajib diisi.');
  }

  const tx = db.transaction((payload) => {
    const product = db
      .prepare('SELECT id_produk, nama_produk, satuan, harga_jual, stok_saat_ini FROM products WHERE id_produk = ?')
      .get(payload.id_produk);

    if (!product) {
      throw new Error(`Produk ${payload.id_produk} tidak ditemukan.`);
    }
    if (qty > product.stok_saat_ini) {
      throw new Error(
        `Stok tidak mencukupi untuk penjualan ${product.nama_produk}. Tersedia: ${product.stok_saat_ini}.`
      );
    }

    const hargaSatuan = payload.harga_satuan ?? product.harga_jual;
    const totalPenjualan = hargaSatuan * qty;

    const saleRes = db
      .prepare(
        `INSERT INTO sales (
          tanggal, id_transaksi, id_produk, nama_produk,
          jumlah_terjual, satuan, harga_satuan, total_penjualan, user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        payload.tanggal,
        payload.id_transaksi.trim(),
        product.id_produk,
        product.nama_produk,
        qty,
        product.satuan,
        hargaSatuan,
        totalPenjualan,
        payload.user_id ?? null
      );

    db.prepare(
      `INSERT INTO stock_out (
        tanggal_pencatatan, id_produk, nama_produk, jumlah_keluar, satuan,
        tanggal_kedaluwarsa, alasan_keluar, keterangan_keluar, user_id
      ) VALUES (?, ?, ?, ?, ?, NULL, 'penjualan', ?, ?)`
    ).run(
      payload.tanggal,
      product.id_produk,
      product.nama_produk,
      qty,
      product.satuan,
      `Penjualan ${payload.id_transaksi.trim()}`,
      payload.user_id ?? null
    );

    db.prepare(
      `UPDATE products
       SET stok_saat_ini = stok_saat_ini - ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id_produk = ? AND stok_saat_ini >= ?`
    ).run(qty, product.id_produk, qty);

    return {
      saleId: saleRes.lastInsertRowid,
      id_transaksi: payload.id_transaksi.trim(),
      id_produk: product.id_produk,
      total_penjualan: totalPenjualan,
      stok_terbaru: product.stok_saat_ini - qty,
    };
  });

  return tx(input);
}

/**
 * Menutup koneksi singleton SQLite dengan rapi saat aplikasi dimatikan.
 */
function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  getDb,
  initSchema,
  recordStockIn,
  recordStockOut,
  recordSale,
  closeDb,
  DEFAULT_DB_PATH,
  SCHEMA_PATH,
};
