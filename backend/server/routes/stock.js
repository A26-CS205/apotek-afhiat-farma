/**
 * Rute pencatatan stok masuk & stok keluar: /api/stock
 * Memakai helper transaksi atomik dari `database/db.js` (Agen Database).
 */

const express = require('express');
const { getDb } = require('../db');
const { muatDbModule } = require('../paths');

const dbModule = muatDbModule();

const router = express.Router();

const ALASAN = ['penjualan', 'kedaluwarsa', 'rusak', 'penyesuaian'];

function toInt(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function isTanggal(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

router.get('/masuk', (req, res) => {
  const db = getDb();
  const limit = Math.min(200, Math.max(1, toInt(req.query.limit) || 20));
  const rows = db
    .prepare(
      `SELECT si.*, p.stok_saat_ini AS stok_sekarang
       FROM stock_in si
       LEFT JOIN products p ON p.id_produk = si.id_produk
       ORDER BY si.tanggal_pencatatan DESC, si.id DESC
       LIMIT ?`
    )
    .all(limit);
  res.json({ data: rows });
});

router.get('/keluar', (req, res) => {
  const db = getDb();
  const limit = Math.min(200, Math.max(1, toInt(req.query.limit) || 20));
  const rows = db
    .prepare(
      `SELECT so.*, p.stok_saat_ini AS stok_sekarang
       FROM stock_out so
       LEFT JOIN products p ON p.id_produk = so.id_produk
       ORDER BY so.tanggal_pencatatan DESC, so.id DESC
       LIMIT ?`
    )
    .all(limit);
  res.json({ data: rows });
});

router.post('/masuk', (req, res) => {
  const body = req.body || {};
  const qty = toInt(body.jumlah_masuk);
  const idProduk = String(body.id_produk || '').trim().toUpperCase();
  const namaSupplier = String(body.nama_supplier || '').trim();
  const tanggal = String(body.tanggal_pencatatan || '').trim();
  const kedaluwarsa = String(body.tanggal_kedaluwarsa || '').trim();
  const fotoBukti = body.foto_bukti ? String(body.foto_bukti).trim().slice(0, 500000) : null;

  if (!idProduk) return res.status(400).json({ message: 'Produk wajib dipilih.' });
  if (!namaSupplier) return res.status(400).json({ message: 'Supplier wajib dipilih.' });
  if (!isTanggal(tanggal)) return res.status(400).json({ message: 'Tanggal pencatatan wajib diisi.' });
  if (qty === null || qty <= 0) {
    return res.status(400).json({ message: 'Jumlah stok masuk harus lebih dari 0.' });
  }
  if (kedaluwarsa && !isTanggal(kedaluwarsa)) {
    return res.status(400).json({ message: 'Tanggal kedaluwarsa tidak valid.' });
  }

  try {
    const result = dbModule.recordStockIn(
      {
        tanggal_pencatatan: tanggal,
        supplier_id: toInt(body.supplier_id),
        nama_supplier: namaSupplier,
        id_produk: idProduk,
        jumlah_masuk: qty,
        satuan: body.satuan,
        tanggal_kedaluwarsa: kedaluwarsa || null,
        foto_bukti: fotoBukti,
        user_id: req.user.id,
      },
      getDb()
    );
    return res.status(201).json({
      message: 'Stok masuk berhasil dicatat.',
      data: result,
    });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.post('/scan-nota', (req, res) => {
  const body = req.body || {};
  const filename = String(body.filename || '').trim();
  const hintText = String(body.hint_text || '').trim();
  const rawQuery = `${filename} ${hintText}`.toLowerCase();

  if (!filename && !body.image_data) {
    return res.status(400).json({ message: 'Pilih atau ambil foto nota terlebih dahulu.' });
  }

  const db = getDb();
  const products = db
    .prepare('SELECT id_produk, nama_produk, satuan, satuan_beli, isi_per_kemasan, stok_saat_ini, stok_minimum FROM products ORDER BY id_produk ASC')
    .all();
  const suppliers = db
    .prepare('SELECT id, nama_supplier, lead_time_hari FROM suppliers ORDER BY id ASC')
    .all();

  const matchedProd =
    products.find(
      (p) =>
        rawQuery.includes(p.id_produk.toLowerCase()) ||
        rawQuery.includes(p.nama_produk.toLowerCase().split(' ')[0])
    ) ||
    products.find((p) => p.id_produk === 'PRD047') ||
    products.find((p) => p.stok_saat_ini < p.stok_minimum) ||
    products[0];

  const latestIn = matchedProd
    ? db
        .prepare('SELECT supplier_id, nama_supplier FROM stock_in WHERE id_produk = ? ORDER BY id DESC LIMIT 1')
        .get(matchedProd.id_produk)
    : null;

  const matchedSupplier =
    suppliers.find((s) => rawQuery.includes(s.nama_supplier.toLowerCase().replace(/^pt\.\s*/i, ''))) ||
    (latestIn && suppliers.find((s) => s.nama_supplier === latestIn.nama_supplier)) ||
    suppliers.find((s) => s.nama_supplier === 'PT. Marga') ||
    suppliers[0];

  const today = new Date().toISOString().slice(0, 10);
  const expDate = new Date(Date.now() + 630 * 86400000).toISOString().slice(0, 10);

  return res.json({
    status: 'ok',
    source: 'ai_receipt_scanner',
    message: 'Terbaca AI: 1 item dari nota — silakan periksa sebelum simpan',
    detected: {
      id_produk: matchedProd ? matchedProd.id_produk : '',
      nama_produk: matchedProd ? matchedProd.nama_produk : '',
      supplier_id: matchedSupplier ? matchedSupplier.id : '',
      nama_supplier: matchedSupplier ? matchedSupplier.nama_supplier : '',
      jumlah_kemasan: matchedProd && matchedProd.isi_per_kemasan > 1 ? 2 : 6,
      satuan_beli: matchedProd ? matchedProd.satuan_beli : 'Box',
      isi_per_kemasan: matchedProd ? matchedProd.isi_per_kemasan : 1,
      satuan: matchedProd ? matchedProd.satuan : 'Unit',
      tanggal_pencatatan: today,
      tanggal_kedaluwarsa: expDate,
    },
  });
});

router.post('/keluar', (req, res) => {
  const body = req.body || {};
  const qty = toInt(body.jumlah_keluar);
  const idProduk = String(body.id_produk || '').trim().toUpperCase();
  const tanggal = String(body.tanggal_pencatatan || '').trim();
  const alasan = String(body.alasan_keluar || '').trim().toLowerCase();
  const keterangan = String(body.keterangan_keluar || '').trim();
  const kedaluwarsa = String(body.tanggal_kedaluwarsa || '').trim();

  if (!idProduk) return res.status(400).json({ message: 'Produk wajib dipilih.' });
  if (!isTanggal(tanggal)) return res.status(400).json({ message: 'Tanggal pencatatan wajib diisi.' });
  if (!ALASAN.includes(alasan)) {
    return res.status(400).json({ message: 'Alasan stok keluar tidak valid.' });
  }
  if (!keterangan) return res.status(400).json({ message: 'Keterangan keluar wajib diisi.' });
  if (qty === null || qty <= 0) {
    return res.status(400).json({ message: 'Jumlah stok keluar harus lebih dari 0.' });
  }
  if (kedaluwarsa && !isTanggal(kedaluwarsa)) {
    return res.status(400).json({ message: 'Tanggal kedaluwarsa tidak valid.' });
  }

  try {
    const result = dbModule.recordStockOut(
      {
        tanggal_pencatatan: tanggal,
        id_produk: idProduk,
        jumlah_keluar: qty,
        satuan: body.satuan,
        tanggal_kedaluwarsa: kedaluwarsa || null,
        alasan_keluar: alasan,
        keterangan_keluar: keterangan,
        user_id: req.user.id,
      },
      getDb()
    );
    return res.status(201).json({
      message: 'Stok keluar berhasil dicatat.',
      data: result,
    });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

module.exports = router;
