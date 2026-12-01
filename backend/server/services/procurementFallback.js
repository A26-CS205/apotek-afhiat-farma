/**
 * Perhitungan cadangan rekomendasi pengadaan (Moving Average / Stok Minimum).
 * Dipakai saat layanan AI Python tidak tersedia agar halaman tetap berfungsi.
 * Rumus mengikuti ai-data/HANDOFF_AI.md bagian 3.
 */

const REVIEW_PERIOD_HARI = 7;

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * @param {import('better-sqlite3').Database} db
 * @param {{review_period_hari?: number, default_lead_time_hari?: number}} opsi
 */
function hitungRekomendasi(db, opsi = {}) {
  const reviewPeriod = opsi.review_period_hari || REVIEW_PERIOD_HARI;
  const produk = db.prepare('SELECT * FROM products ORDER BY id_produk ASC').all();
  const supplier = db.prepare('SELECT nama_supplier, lead_time_hari FROM suppliers ORDER BY id ASC').all();

  const defaultLeadTime =
    opsi.default_lead_time_hari ||
    (supplier.length
      ? Math.round((supplier.reduce((a, s) => a + (s.lead_time_hari || 0), 0) / supplier.length) * 10) / 10
      : 3);

  const supplierPeriode = db
    .prepare(
      `SELECT id_produk, nama_supplier, SUM(jumlah_masuk) AS total, COUNT(*) AS n
       FROM stock_in GROUP BY id_produk, nama_supplier`
    )
    .all();
  const supplierMap = new Map();
  for (const row of supplierPeriode) {
    const key = row.id_produk;
    const current = supplierMap.get(key);
    if (!current || row.total > current.total) {
      supplierMap.set(key, { nama: row.nama_supplier, total: row.total });
    }
  }

  const sales = db.prepare('SELECT id_produk, tanggal, jumlah_terjual FROM sales').all();
  const salesPeriode = db
    .prepare('SELECT MIN(tanggal) AS min_tgl, MAX(tanggal) AS max_tgl FROM sales')
    .get();
  const hariAktif =
    salesPeriode && salesPeriode.min_tgl
      ? Math.max(1, Math.round((new Date(salesPeriode.max_tgl) - new Date(salesPeriode.min_tgl)) / 86400000) + 1)
      : 1;

  const perProduk = new Map();
  for (const s of sales) {
    const key = s.id_produk;
    perProduk.set(key, (perProduk.get(key) || 0) + s.jumlah_terjual);
  }

  const rekomendasi = produk.map((p) => {
    const totalTerjual = perProduk.get(p.id_produk) || 0;
    const prediksiHarian = round2(totalTerjual / hariAktif);
    const leadTime = Math.round(defaultLeadTime);
    const sigmaHarian = prediksiHarian * 0.5;
    const safetyStock = Math.max(
      Math.ceil(1.65 * sigmaHarian * Math.sqrt(leadTime || 1)),
      Math.max(2, Math.ceil(0.5 * p.stok_minimum))
    );
    const reorderPoint = Math.ceil(prediksiHarian * leadTime + safetyStock);
    const prediksiKebutuhan = round2(prediksiHarian * (reviewPeriod + leadTime));
    const targetStok = Math.max(p.stok_minimum + safetyStock, Math.ceil(prediksiKebutuhan + safetyStock));

    let statusPrioritas = 'aman';
    let rekomendasiBeli = 0;
    if (p.stok_saat_ini <= safetyStock || p.stok_saat_ini < p.stok_minimum) {
      statusPrioritas = 'kritis';
      rekomendasiBeli = Math.max(1, targetStok - p.stok_saat_ini);
    } else if (p.stok_saat_ini <= reorderPoint) {
      statusPrioritas = 'perlu_pesan';
      rekomendasiBeli = Math.max(0, targetStok - p.stok_saat_ini);
    }

    const sup = supplierMap.get(p.id_produk);
    return {
      id_produk: p.id_produk,
      nama_produk: p.nama_produk,
      kategori: p.kategori,
      satuan: p.satuan,
      stok_saat_ini: p.stok_saat_ini,
      stok_minimum: p.stok_minimum,
      prediksi_harian: prediksiHarian,
      prediksi_kebutuhan: prediksiKebutuhan,
      safety_stock: safetyStock,
      lead_time_hari: leadTime,
      reorder_point: reorderPoint,
      rekomendasi_beli: rekomendasiBeli,
      status_prioritas: statusPrioritas,
      metode_prediksi: 'MovingAverage_Fallback',
      nama_supplier: sup ? sup.nama : null,
    };
  });

  return {
    status: 'ok',
    generated_at: new Date().toISOString(),
    data_source: 'moving_average_fallback',
    active_model: 'MovingAverage_Fallback',
    trained_on_simulated_data: false,
    summary: {
      total_produk: rekomendasi.length,
      kritis: rekomendasi.filter((r) => r.status_prioritas === 'kritis').length,
      perlu_pesan: rekomendasi.filter((r) => r.status_prioritas === 'perlu_pesan').length,
      aman: rekomendasi.filter((r) => r.status_prioritas === 'aman').length,
    },
    recommendations: rekomendasi,
  };
}

module.exports = { hitungRekomendasi, REVIEW_PERIOD_HARI };
