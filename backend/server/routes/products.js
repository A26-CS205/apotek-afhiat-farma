/**
 * Rute CRUD produk obat: /api/products
 * Mengikuti database/HANDOFF_BUILDER.md bagian B & C.
 */

const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

const KATEGORI_DEFAULT = [
  'Obat Tekanan',
  'Obat Batuk Berdahak',
  'Obat Nyeri',
  'Obat Herbal',
  'Vitamin & Suplemen',
  'Alat Kesehatan',
  'Perawatan & Minyak',
  'Perawatan Gigi & Mulut',
];

function toInt(value) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

router.get('/', (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const kategori = String(req.query.kategori || '').trim();
  const page = Math.max(1, toInt(req.query.page) || 1);
  const limit = Math.min(1000, Math.max(1, toInt(req.query.limit) || 10));

  const where = [];
  const params = [];
  if (kategori) {
    where.push('kategori = ?');
    params.push(kategori);
  }
  if (q) {
    where.push('(id_produk LIKE ? OR nama_produk LIKE ? OR kategori LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) AS n FROM products ${clause}`).get(...params).n;
  const rows = db
    .prepare(
      `SELECT id_produk, nama_produk, kategori, satuan, satuan_beli, isi_per_kemasan,
              harga_jual, stok_saat_ini, stok_minimum,
              CASE WHEN stok_saat_ini < stok_minimum THEN 1 ELSE 0 END AS is_low_stock,
              updated_at
       FROM products ${clause}
       ORDER BY id_produk ASC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, (page - 1) * limit);

  const kategoriList = db
    .prepare('SELECT kategori, COUNT(*) AS n FROM products GROUP BY kategori ORDER BY kategori ASC')
    .all();

  res.json({
    data: rows,
    meta: { total, page, limit, total_pages: Math.max(1, Math.ceil(total / limit)) },
    kategori: kategoriList,
  });
});

router.get('/kategori-list', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT kategori, COUNT(*) AS n FROM products GROUP BY kategori ORDER BY kategori ASC')
    .all();
  res.json({ data: rows });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM products WHERE id_produk = ?').get(req.params.id);
  if (!row) return res.status(404).json({ message: 'Produk tidak ditemukan.' });
  return res.json({ data: row });
});

function validateProduct(body, { partial = false } = {}) {
  const errors = [];
  const nama = String(body.nama_produk || '').trim();
  const kategori = String(body.kategori || '').trim();
  const satuan = String(body.satuan || '').trim();
  const satuanBeli =
    body.satuan_beli !== undefined ? String(body.satuan_beli || '').trim() : 'Box';
  const isiKemasan =
    body.isi_per_kemasan !== undefined ? toInt(body.isi_per_kemasan) : 1;
  const harga = toInt(body.harga_jual);
  const minimum = toInt(body.stok_minimum);

  if (!partial || body.nama_produk !== undefined) {
    if (!nama) errors.push('Nama produk wajib diisi.');
  }
  if (!partial || body.kategori !== undefined) {
    if (!kategori) errors.push('Kategori wajib diisi.');
  }
  if (!partial || body.satuan !== undefined) {
    if (!satuan) errors.push('Satuan wajib diisi.');
  }
  if (body.satuan_beli !== undefined && !satuanBeli) {
    errors.push('Satuan beli wajib diisi.');
  }
  if (body.isi_per_kemasan !== undefined && (isiKemasan === null || isiKemasan <= 0)) {
    errors.push('Isi per kemasan harus bilangan bulat lebih dari 0.');
  }
  if (!partial || body.harga_jual !== undefined) {
    if (harga === null || harga < 0) errors.push('Harga jual harus angka nol atau lebih.');
  }
  if (!partial || body.stok_minimum !== undefined) {
    if (minimum === null || minimum < 0) errors.push('Stok minimum harus angka nol atau lebih.');
  }
  return { errors, nama, kategori, satuan, satuanBeli: satuanBeli || 'Box', isiKemasan: isiKemasan || 1, harga, minimum };
}

router.post('/', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  const { errors, nama, kategori, satuan, satuanBeli, isiKemasan, harga, minimum } = validateProduct(body);
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const id = String(body.id_produk || '').trim().toUpperCase();
  if (!/^PRD\d{3}$/.test(id)) {
    return res.status(400).json({ message: 'ID produk harus berformat PRD000 (contoh PRD659).' });
  }
  const exists = db.prepare('SELECT 1 FROM products WHERE id_produk = ?').get(id);
  if (exists) return res.status(409).json({ message: `ID produk ${id} sudah dipakai.` });

  const stok = Math.max(0, toInt(body.stok_saat_ini) || 0);
  db.prepare(
    `INSERT INTO products (id_produk, nama_produk, kategori, satuan, satuan_beli, isi_per_kemasan, harga_jual, stok_saat_ini, stok_minimum)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, nama, kategori, satuan, satuanBeli, isiKemasan, harga, stok, minimum);

  const row = db.prepare('SELECT * FROM products WHERE id_produk = ?').get(id);
  return res.status(201).json({ message: 'Produk berhasil ditambahkan.', data: row });
});

router.put('/:id', (req, res) => {
  const db = getDb();
  const id = req.params.id;
  const body = req.body || {};
  const { errors, nama, kategori, satuan, satuanBeli, isiKemasan, harga, minimum } = validateProduct(body, { partial: true });
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const current = db.prepare('SELECT * FROM products WHERE id_produk = ?').get(id);
  if (!current) return res.status(404).json({ message: 'Produk tidak ditemukan.' });

  db.prepare(
    `UPDATE products
     SET nama_produk = ?, kategori = ?, satuan = ?, satuan_beli = ?, isi_per_kemasan = ?, harga_jual = ?, stok_minimum = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id_produk = ?`
  ).run(
    body.nama_produk !== undefined ? nama : current.nama_produk,
    body.kategori !== undefined ? kategori : current.kategori,
    body.satuan !== undefined ? satuan : current.satuan,
    body.satuan_beli !== undefined ? satuanBeli : current.satuan_beli,
    body.isi_per_kemasan !== undefined ? isiKemasan : current.isi_per_kemasan,
    body.harga_jual !== undefined ? harga : current.harga_jual,
    body.stok_minimum !== undefined ? minimum : current.stok_minimum,
    id
  );

  const row = db.prepare('SELECT * FROM products WHERE id_produk = ?').get(id);
  return res.json({ message: 'Produk berhasil diperbarui.', data: row });
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const id = req.params.id;
  const dipakai = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM sales WHERE id_produk = ?) +
              (SELECT COUNT(*) FROM stock_in WHERE id_produk = ?) +
              (SELECT COUNT(*) FROM stock_out WHERE id_produk = ?) AS n`
    )
    .get(id, id, id).n;

  if (dipakai > 0) {
    return res.status(409).json({
      message: 'Produk sudah memiliki riwayat transaksi sehingga tidak dapat dihapus.',
    });
  }

  const info = db.prepare('DELETE FROM products WHERE id_produk = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ message: 'Produk tidak ditemukan.' });
  return res.json({ message: 'Produk berhasil dihapus.' });
});

module.exports = router;
module.exports.KATEGORI_DEFAULT = KATEGORI_DEFAULT;
