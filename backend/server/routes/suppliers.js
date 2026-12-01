/**
 * Rute CRUD supplier/PBF: /api/suppliers
 */

const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

function toInt(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

router.get('/', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM stock_in WHERE supplier_id = s.id) AS jumlah_pengiriman
       FROM suppliers s
       ORDER BY s.nama_supplier ASC`
    )
    .all();
  const rata = rows.length
    ? rows.reduce((acc, r) => acc + (r.lead_time_hari || 0), 0) / rows.length
    : 0;
  res.json({
    data: rows,
    meta: {
      total: rows.length,
      rata_rata_lead_time: Number(rata.toFixed(1)),
      total_pengiriman: rows.reduce((acc, r) => acc + r.jumlah_pengiriman, 0),
    },
  });
});

function validate(body) {
  const errors = [];
  const nama = String(body.nama_supplier || '').trim();
  const kontak = String(body.kontak || '').trim();
  const alamat = String(body.alamat || '').trim();
  const lead = toInt(body.lead_time_hari);
  if (!nama) errors.push('Nama supplier wajib diisi.');
  if (lead === null || lead < 0) errors.push('Lead time harus angka nol atau lebih.');
  return { errors, nama, kontak, alamat, lead };
}

router.post('/', (req, res) => {
  const db = getDb();
  const { errors, nama, kontak, alamat, lead } = validate(req.body || {});
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const exists = db.prepare('SELECT 1 FROM suppliers WHERE nama_supplier = ?').get(nama);
  if (exists) return res.status(409).json({ message: `Supplier ${nama} sudah terdaftar.` });

  const info = db
    .prepare(
      `INSERT INTO suppliers (nama_supplier, kontak, alamat, lead_time_hari) VALUES (?, ?, ?, ?)`
    )
    .run(nama, kontak || null, alamat || null, lead);
  const row = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({ message: 'Supplier berhasil ditambahkan.', data: row });
});

router.put('/:id', (req, res) => {
  const db = getDb();
  const id = toInt(req.params.id);
  const { errors, nama, kontak, alamat, lead } = validate(req.body || {});
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const current = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ message: 'Supplier tidak ditemukan.' });

  db.prepare(
    `UPDATE suppliers SET nama_supplier = ?, kontak = ?, alamat = ?, lead_time_hari = ? WHERE id = ?`
  ).run(nama, kontak || null, alamat || null, lead, id);
  const row = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
  return res.json({ message: 'Supplier berhasil diperbarui.', data: row });
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const id = toInt(req.params.id);
  const dipakai = db.prepare('SELECT COUNT(*) AS n FROM stock_in WHERE supplier_id = ?').get(id).n;
  if (dipakai > 0) {
    return res.status(409).json({
      message: 'Supplier sudah dipakai pada riwayat stok masuk sehingga tidak dapat dihapus.',
    });
  }
  const info = db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ message: 'Supplier tidak ditemukan.' });
  return res.json({ message: 'Supplier berhasil dihapus.' });
});

module.exports = router;
