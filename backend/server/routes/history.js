/**
 * Rute riwayat gabungan stok & penjualan: /api/history
 * Query mengikuti database/HANDOFF_BUILDER.md bagian E.
 */

const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

function toInt(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

const BASE_QUERY = `
  SELECT 'penjualan' AS jenis, tanggal AS tanggal, id_transaksi AS referensi,
         id_produk, nama_produk, -jumlah_terjual AS perubahan_stok, satuan,
         ('Penjualan Rp ' || total_penjualan) AS keterangan, created_at
  FROM sales
  UNION ALL
  SELECT 'stok_masuk' AS jenis, tanggal_pencatatan AS tanggal, ('IN-' || id) AS referensi,
         id_produk, nama_produk, jumlah_masuk AS perubahan_stok, satuan,
         ('Dari ' || nama_supplier) AS keterangan, created_at
  FROM stock_in
  UNION ALL
  SELECT 'stok_keluar' AS jenis, tanggal_pencatatan AS tanggal, ('OUT-' || id) AS referensi,
         id_produk, nama_produk, -jumlah_keluar AS perubahan_stok, satuan,
         (alasan_keluar || ': ' || keterangan_keluar) AS keterangan, created_at
  FROM stock_out
`;

router.get('/', (req, res) => {
  const db = getDb();
  const jenis = String(req.query.jenis || '').trim();
  const q = String(req.query.q || '').trim();
  const page = Math.max(1, toInt(req.query.page) || 1);
  const limit = Math.min(200, Math.max(1, toInt(req.query.limit) || 20));

  const where = [];
  const params = [];
  if (jenis && jenis !== 'semua') {
    where.push('jenis = ?');
    params.push(jenis);
  }
  if (q) {
    where.push('(referensi LIKE ? OR nama_produk LIKE ? OR keterangan LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) AS n FROM (${BASE_QUERY}) ${clause}`).get(...params).n;
  const rows = db
    .prepare(`SELECT * FROM (${BASE_QUERY}) ${clause} ORDER BY tanggal DESC, created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit);

  const rekap = db
    .prepare(
      `SELECT jenis, COUNT(*) AS n FROM (${BASE_QUERY}) GROUP BY jenis ORDER BY jenis ASC`
    )
    .all();

  res.json({
    data: rows,
    meta: { total, page, limit, total_pages: Math.max(1, Math.ceil(total / limit)) },
    rekap,
  });
});

router.get('/export.csv', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`SELECT * FROM (${BASE_QUERY}) ORDER BY tanggal DESC, created_at DESC`).all();
  const header = ['Tanggal', 'Jenis', 'Referensi', 'IDProduk', 'NamaProduk', 'PerubahanStok', 'Satuan', 'Keterangan'];
  const escape = (v) => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [r.tanggal, r.jenis, r.referensi, r.id_produk, r.nama_produk, r.perubahan_stok, r.satuan, r.keterangan]
        .map(escape)
        .join(',')
    );
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="riwayat-stok-penjualan.csv"');
  res.send(lines.join('\n'));
});

module.exports = router;
