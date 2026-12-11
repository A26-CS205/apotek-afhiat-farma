/**
 * Rute rekomendasi pengadaan obat: /api/procurement
 * - GET  /                 : cache rekomendasi tersimpan di tabel procurement_recommendations
 * - GET  /status           : kesehatan layanan AI + model aktif
 * - GET  /insights         : ringkasan insight dari layanan AI (ada cadangan lokal)
 * - POST /refresh          : memanggil REST API Python lalu menyimpan hasilnya
 */

const fs = require('fs');
const path = require('path');
const express = require('express');
const { getDb } = require('../db');
const aiClient = require('../services/aiClient');
const { hitungRekomendasi } = require('../services/procurementFallback');

const EVAL_REPORT_CANDIDATES = [
  path.resolve(__dirname, '../../../machine-learning/models/evaluation_report.json'),
  path.resolve(__dirname, '../../../ai-data/models/evaluation_report.json'),
];

function readEvaluationFallback() {
  for (const reportPath of EVAL_REPORT_CANDIDATES) {
    try {
      if (fs.existsSync(reportPath)) {
        return JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      }
    } catch (err) {
      // abaikan jika file belum ada atau tidak valid
    }
  }
  return null;
}

const router = express.Router();

function simpanRekomendasi(db, items) {
  const simpan = db.transaction((list) => {
    const delStmt = db.prepare('DELETE FROM procurement_recommendations WHERE id_produk = ?');
    const insStmt = db.prepare(
      `INSERT INTO procurement_recommendations (
         id_produk, prediksi_kebutuhan, safety_stock, lead_time_hari,
         rekomendasi_beli, status_prioritas, metode_prediksi
       ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const item of list) {
      delStmt.run(item.id_produk);
      insStmt.run(
        item.id_produk,
        Number(item.prediksi_kebutuhan) || 0,
        Math.round(Number(item.safety_stock) || 0),
        Math.round(Number(item.lead_time_hari) || 0),
        Math.max(0, Math.round(Number(item.rekomendasi_beli) || 0)),
        ['kritis', 'perlu_pesan', 'aman'].includes(item.status_prioritas) ? item.status_prioritas : 'aman',
        item.metode_prediksi || 'MovingAverage_Fallback'
      );
    }
  });
  simpan(items);
}

router.get('/', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT pr.id_produk, p.nama_produk, p.kategori, p.satuan, p.stok_saat_ini, p.stok_minimum,
              pr.prediksi_kebutuhan, pr.safety_stock, pr.lead_time_hari, pr.rekomendasi_beli,
              pr.status_prioritas, pr.metode_prediksi, pr.generated_at,
              (SELECT nama_supplier FROM stock_in si WHERE si.id_produk = pr.id_produk
                ORDER BY si.tanggal_pencatatan DESC LIMIT 1) AS nama_supplier
       FROM procurement_recommendations pr
       LEFT JOIN products p ON p.id_produk = pr.id_produk
       ORDER BY CASE pr.status_prioritas WHEN 'kritis' THEN 0 WHEN 'perlu_pesan' THEN 1 ELSE 2 END,
                pr.rekomendasi_beli DESC, pr.id_produk ASC`
    )
    .all();

  const summary = {
    total_produk: rows.length,
    kritis: rows.filter((r) => r.status_prioritas === 'kritis').length,
    perlu_pesan: rows.filter((r) => r.status_prioritas === 'perlu_pesan').length,
    aman: rows.filter((r) => r.status_prioritas === 'aman').length,
    total_rekomendasi_beli: rows.reduce((a, r) => a + (r.rekomendasi_beli || 0), 0),
  };

  const supplier = db.prepare('SELECT lead_time_hari FROM suppliers').all();
  summary.rata_rata_lead_time = supplier.length
    ? Number(
        (supplier.reduce((a, s) => a + (s.lead_time_hari || 0), 0) / supplier.length).toFixed(1)
      )
    : 0;

  res.json({ data: rows, summary, generated_at: rows[0] ? rows[0].generated_at : null });
});

router.get('/status', async (req, res) => {
  try {
    const data = await aiClient.health();
    res.json({ status: 'ok', ai: data });
  } catch (err) {
    res.status(200).json({ status: 'unavailable', message: err.message, ai: null });
  }
});

router.get('/insights', async (req, res) => {
  const db = getDb();
  try {
    const data = await aiClient.insights();
    res.json({ status: 'ok', source: 'ai_service', data });
  } catch (err) {
    const fallback = hitungRekomendasi(db);
    const kategori = db
      .prepare(
        `SELECT p.kategori, SUM(s.jumlah_terjual) AS total_unit, SUM(s.total_penjualan) AS total_nominal
         FROM sales s JOIN products p ON p.id_produk = s.id_produk
         GROUP BY p.kategori ORDER BY total_unit DESC`
      )
      .all();
    res.json({
      status: 'fallback',
      source: 'local_fallback',
      message: err.message,
      data: {
        inventory_overview: fallback.summary,
        low_stock_items: [],
        sales_by_category: kategori,
        model_evaluation: readEvaluationFallback(),
      },
    });
  }
});

router.post('/refresh', async (req, res) => {
  const db = getDb();
  let hasil = null;
  let sumber = 'ai_service';
  try {
    hasil = await aiClient.procurement({
      default_lead_time_hari: 2,
      review_period_hari: 7,
    });
  } catch (err) {
    sumber = 'local_fallback';
    hasil = hitungRekomendasi(db);
    hasil.message = err.message;
  }

  const items = Array.isArray(hasil.recommendations) ? hasil.recommendations : [];
  if (items.length) {
    simpanRekomendasi(db, items);
  }

  res.json({
    status: 'ok',
    source: sumber,
    active_model: hasil.active_model || 'MovingAverage_Fallback',
    trained_on_simulated_data: Boolean(hasil.trained_on_simulated_data),
    generated_at: hasil.generated_at,
    summary: hasil.summary,
    message:
      sumber === 'ai_service'
        ? 'Prediksi AI berhasil diperbarui.'
        : `Layanan AI tidak tersedia. Digunakan perhitungan cadangan (${hasil.message}).`,
  });
});

module.exports = router;
