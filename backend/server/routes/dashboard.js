/**
 * Rute dasbor utama: /api/dashboard
 * Menggabungkan KPI, peringatan stok menipis, insight penjualan, dan ringkasan
 * rekomendasi pengadaan AI (sesuai docs/ACCEPTANCE.md bagian 2).
 */

const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

function ringkasanInsight(db) {
  const perKategori = db
    .prepare(
      `SELECT p.kategori, SUM(s.jumlah_terjual) AS total_unit, SUM(s.total_penjualan) AS total_nominal
       FROM sales s JOIN products p ON p.id_produk = s.id_produk
       GROUP BY p.kategori ORDER BY total_unit DESC`
    )
    .all();

  const totalUnit = perKategori.reduce((a, r) => a + (r.total_unit || 0), 0);
  const dist = perKategori.map((r) => ({
    kategori: r.kategori,
    total_unit: r.total_unit,
    total_nominal: r.total_nominal,
    persentase: totalUnit ? Math.round((r.total_unit / totalUnit) * 100) : 0,
  }));

  const tertinggi = db
    .prepare(
      `SELECT id_produk, nama_produk, SUM(jumlah_terjual) AS total_unit, SUM(total_penjualan) AS total_nominal
       FROM sales GROUP BY id_produk, nama_produk
       ORDER BY total_nominal DESC, total_unit DESC LIMIT 1`
    )
    .get();

  const terendah = db
    .prepare(
      `SELECT id_produk, nama_produk, SUM(jumlah_terjual) AS total_unit, SUM(total_penjualan) AS total_nominal
       FROM sales GROUP BY id_produk, nama_produk
       ORDER BY total_nominal ASC, total_unit ASC LIMIT 1`
    )
    .get();

  const topProduk = db
    .prepare(
      `SELECT s.id_produk, s.nama_produk, COALESCE(p.satuan, s.satuan) AS satuan,
              SUM(s.jumlah_terjual) AS total_unit, SUM(s.total_penjualan) AS total_nominal
       FROM sales s
       LEFT JOIN products p ON p.id_produk = s.id_produk
       GROUP BY s.id_produk, s.nama_produk
       ORDER BY total_unit DESC, total_nominal DESC
       LIMIT 3`
    )
    .all();

  return {
    distribusi_kategori: dist,
    top_produk: topProduk,
    produk_tertinggi: tertinggi || null,
    produk_terendah: terendah || null,
  };
}

/**
 * Agregasi tren penjualan harian (7 hari atau 30 hari) dari tabel sales asli
 * menggunakan CTE rekursif kalender tanggal agar tidak ada hari yang bolong.
 */
function hitungTrenPenjualan(db, days = 7) {
  const safeDays = Math.max(1, Math.min(90, parseInt(days, 10) || 7));
  const maxTanggalRow = db.prepare('SELECT MAX(tanggal) AS tgl FROM sales').get();
  const maxTanggal = (maxTanggalRow && maxTanggalRow.tgl) || new Date().toISOString().slice(0, 10);

  const rows = db
    .prepare(
      `WITH RECURSIVE dates(date_val) AS (
        SELECT date(?, '-' || (? - 1) || ' days')
        UNION ALL
        SELECT date(date_val, '+1 day')
        FROM dates
        WHERE date_val < ?
      )
      SELECT 
        d.date_val AS tanggal,
        COALESCE(SUM(s.total_penjualan), 0) AS total_nominal,
        COALESCE(SUM(s.jumlah_terjual), 0) AS total_unit,
        COUNT(DISTINCT s.id_transaksi) AS jumlah_transaksi
      FROM dates d
      LEFT JOIN sales s ON s.tanggal = d.date_val
      GROUP BY d.date_val
      ORDER BY d.date_val ASC`
    )
    .all(maxTanggal, safeDays, maxTanggal);

  const formatBulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const data = rows.map((r) => {
    const parts = r.tanggal.split('-');
    const day = parts[2];
    const monthIdx = parseInt(parts[1], 10) - 1;
    const labelTanggal = `${day} ${formatBulan[monthIdx] || parts[1]}`;
    return {
      tanggal: r.tanggal,
      label_tanggal: labelTanggal,
      total_nominal: r.total_nominal,
      total_unit: r.total_unit,
      jumlah_transaksi: r.jumlah_transaksi,
    };
  });

  const totalNominal = data.reduce((acc, cur) => acc + cur.total_nominal, 0);
  const totalUnit = data.reduce((acc, cur) => acc + cur.total_unit, 0);
  const totalTrx = data.reduce((acc, cur) => acc + cur.jumlah_transaksi, 0);
  const rataRataHarian = data.length ? Math.round(totalNominal / data.length) : 0;

  const prevRows = db
    .prepare(
      `WITH RECURSIVE dates(date_val) AS (
        SELECT date(?, '-' || (? * 2 - 1) || ' days')
        UNION ALL
        SELECT date(date_val, '+1 day')
        FROM dates
        WHERE date_val < date(?, '-' || ? || ' days')
      )
      SELECT COALESCE(SUM(s.total_penjualan), 0) AS total_nominal
      FROM dates d
      LEFT JOIN sales s ON s.tanggal = d.date_val`
    )
    .get(maxTanggal, safeDays, maxTanggal, safeDays);

  const prevTotal = prevRows ? prevRows.total_nominal : 0;
  const persentasePerubahan = prevTotal > 0
    ? Math.round(((totalNominal - prevTotal) / prevTotal) * 100)
    : 0;

  return {
    days: safeDays,
    tanggal_awal: data[0] ? data[0].tanggal : null,
    tanggal_akhir: data[data.length - 1] ? data[data.length - 1].tanggal : null,
    total_nominal: totalNominal,
    total_unit: totalUnit,
    jumlah_transaksi: totalTrx,
    rata_rata_harian: rataRataHarian,
    persentase_perubahan: persentasePerubahan,
    data,
  };
}

router.get('/', (req, res) => {
  const db = getDb();

  const totalProduk = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  const stokMenipis = db
    .prepare('SELECT COUNT(*) AS n FROM products WHERE stok_saat_ini < stok_minimum')
    .get().n;

  const periode = db.prepare('SELECT MAX(tanggal) AS tgl FROM sales').get().tgl;
  const periodeBulan = periode ? periode.slice(0, 7) : null;
  const penjualan = db
    .prepare(
      `SELECT COALESCE(SUM(jumlah_terjual), 0) AS total_unit,
              COALESCE(SUM(total_penjualan), 0) AS total_nominal,
              COUNT(DISTINCT id_transaksi) AS jumlah_transaksi
       FROM sales WHERE (? IS NULL OR substr(tanggal, 1, 7) = ?)`
    )
    .get(periodeBulan, periodeBulan);

  const lowStock = db
    .prepare(
      `SELECT id_produk, nama_produk, kategori, satuan, stok_saat_ini, stok_minimum,
              (stok_minimum - stok_saat_ini) AS selisih
       FROM products
       WHERE stok_saat_ini < stok_minimum
       ORDER BY (stok_minimum - stok_saat_ini) DESC, id_produk ASC`
    )
    .all()
    .map((row) => {
      const isKritis = row.stok_saat_ini <= Math.max(1, Math.floor(row.stok_minimum * 0.25));
      const persentase = Math.min(100, Math.round((row.stok_saat_ini / Math.max(1, row.stok_minimum)) * 100));
      return {
        ...row,
        persentase,
        label: isKritis ? 'kritis' : 'menipis',
        warna: isKritis ? '#E11D48' : '#D97706',
      };
    });

  const rekomendasi = db
    .prepare(
      `SELECT pr.id_produk, p.nama_produk, p.satuan, p.stok_saat_ini, pr.prediksi_kebutuhan,
              pr.safety_stock, pr.lead_time_hari, pr.rekomendasi_beli, pr.status_prioritas, pr.metode_prediksi,
              (SELECT nama_supplier FROM stock_in si WHERE si.id_produk = pr.id_produk
                ORDER BY si.tanggal_pencatatan DESC LIMIT 1) AS nama_supplier
       FROM procurement_recommendations pr
       LEFT JOIN products p ON p.id_produk = pr.id_produk
       WHERE pr.rekomendasi_beli > 0
       ORDER BY CASE pr.status_prioritas WHEN 'kritis' THEN 0 WHEN 'perlu_pesan' THEN 1 ELSE 2 END,
                pr.rekomendasi_beli DESC
       LIMIT 5`
    )
    .all();

  const totalPrioritas = db
    .prepare("SELECT COUNT(*) AS n FROM procurement_recommendations WHERE rekomendasi_beli > 0")
    .get().n;

  const kategoriTersedia = db
    .prepare('SELECT COUNT(DISTINCT kategori) AS n FROM products')
    .get().n;

  const totalSupplier = db.prepare('SELECT COUNT(*) AS n FROM suppliers').get().n;

  const trend7 = hitungTrenPenjualan(db, 7);
  const trend30 = hitungTrenPenjualan(db, 30);
  const requestedDays = parseInt(req.query.days, 10);
  const activeTrend = requestedDays === 30 ? trend30 : trend7;

  const sparkline =
    trend7.data.length >= 4
      ? trend7.data.map((h) => h.total_nominal)
      : [142000, 168000, 155000, 210000, 234000, 258000, penjualan.total_nominal || 284000];

  res.json({
    kpi: {
      total_produk: totalProduk,
      total_kategori: kategoriTersedia,
      total_supplier: totalSupplier,
      stok_menipis: stokMenipis,
      penjualan_total_unit: penjualan.total_unit,
      penjualan_total_nominal: penjualan.total_nominal,
      jumlah_transaksi: penjualan.jumlah_transaksi,
      periode: periodeBulan,
      total_prioritas_pengadaan: totalPrioritas,
      sparkline,
    },
    sales_trend: activeTrend,
    sales_trend_7d: trend7,
    sales_trend_30d: trend30,
    low_stock: lowStock,
    insight_penjualan: ringkasanInsight(db),
    rekomendasi_ai: rekomendasi,
  });
});

module.exports = router;
