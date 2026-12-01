-- ============================================================================
-- Skema Database SQLite 3 - Apotek Afhiat Farma
-- Proyek: Capstone Asah 2026 (Tim A26-CS205)
-- Rujukan: docs/DATABASE.md, docs/PRD.md, Dataset Asli UMKM (data_produk.pdf)
-- Catatan: Draf SQL aman (tanpa DROP, TRUNCATE, atau UPDATE/DELETE tanpa WHERE)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ----------------------------------------------------------------------------
-- 1. Tabel users: Akun pengelola apotek (gerbang login tunggal)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, -- Wajib menggunakan algoritma Argon2id
  nama_lengkap TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('pemilik', 'pengelola')),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2. Tabel suppliers: Master pemasok/PBF resmi (fitur tambahan)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama_supplier TEXT NOT NULL UNIQUE,
  kontak TEXT,
  alamat TEXT,
  lead_time_hari INTEGER NOT NULL DEFAULT 3 CHECK (lead_time_hari >= 0),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 3. Tabel products: Master data produk obat (658 SKU: PRD001-PRD658 dari dataset asli UMKM)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id_produk TEXT PRIMARY KEY, -- Format: PRD001, PRD002, dst.
  nama_produk TEXT NOT NULL,
  kategori TEXT NOT NULL,
  satuan TEXT NOT NULL, -- Satuan jual: Strip, Tablet, Botol, Pcs, Box, Tube, Sachet, Renteng, Roll, Pasang, Kali
  satuan_beli TEXT NOT NULL DEFAULT 'Box', -- Satuan beli ke supplier: Box, Botol, Pcs, Tube, Renteng, Roll, Kali
  isi_per_kemasan INTEGER NOT NULL DEFAULT 1 CHECK (isi_per_kemasan > 0), -- Jumlah satuan jual per satuan beli
  harga_jual INTEGER NOT NULL DEFAULT 0 CHECK (harga_jual >= 0),
  stok_saat_ini INTEGER NOT NULL DEFAULT 0 CHECK (stok_saat_ini >= 0),
  stok_minimum INTEGER NOT NULL DEFAULT 5 CHECK (stok_minimum >= 0),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 4. Tabel sales: Riwayat penjualan harian (dasar DS/AI & peramalan)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal DATE NOT NULL, -- Format YYYY-MM-DD
  id_transaksi TEXT NOT NULL, -- Contoh: TRX20261105001 (bisa multi-item)
  id_produk TEXT NOT NULL,
  nama_produk TEXT NOT NULL,
  jumlah_terjual INTEGER NOT NULL CHECK (jumlah_terjual > 0),
  satuan TEXT NOT NULL,
  harga_satuan INTEGER NOT NULL CHECK (harga_satuan >= 0),
  total_penjualan INTEGER NOT NULL CHECK (total_penjualan >= 0),
  user_id INTEGER,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_produk) REFERENCES products(id_produk) ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
);

-- ----------------------------------------------------------------------------
-- 5. Tabel stock_in: Pencatatan stok masuk dari supplier (mendukung foto bukti)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_in (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal_pencatatan DATE NOT NULL, -- Format YYYY-MM-DD
  supplier_id INTEGER,
  nama_supplier TEXT NOT NULL,
  id_produk TEXT NOT NULL,
  nama_produk TEXT NOT NULL,
  jumlah_masuk INTEGER NOT NULL CHECK (jumlah_masuk > 0),
  satuan TEXT NOT NULL,
  tanggal_kedaluwarsa DATE, -- Format YYYY-MM-DD
  user_id INTEGER,
  foto_bukti TEXT, -- Lampiran foto faktur/nota/kemasan (opsional / nullable)
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON UPDATE CASCADE ON DELETE SET NULL,
  FOREIGN KEY (id_produk) REFERENCES products(id_produk) ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
);

-- ----------------------------------------------------------------------------
-- 6. Tabel stock_out: Pencatatan stok keluar & alasan (selaras sheet Stok Keluar)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_out (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal_pencatatan DATE NOT NULL, -- Format YYYY-MM-DD
  id_produk TEXT NOT NULL,
  nama_produk TEXT NOT NULL,
  jumlah_keluar INTEGER NOT NULL CHECK (jumlah_keluar > 0),
  satuan TEXT NOT NULL,
  tanggal_kedaluwarsa DATE, -- Format YYYY-MM-DD
  alasan_keluar TEXT NOT NULL CHECK (alasan_keluar IN ('penjualan', 'kedaluwarsa', 'rusak', 'penyesuaian')),
  keterangan_keluar TEXT NOT NULL,
  user_id INTEGER,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_produk) REFERENCES products(id_produk) ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
);

-- ----------------------------------------------------------------------------
-- 7. Tabel procurement_recommendations: Cache hasil prediksi AI Python & DS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS procurement_recommendations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_produk TEXT NOT NULL,
  prediksi_kebutuhan REAL NOT NULL CHECK (prediksi_kebutuhan >= 0),
  safety_stock INTEGER NOT NULL DEFAULT 0 CHECK (safety_stock >= 0),
  lead_time_hari INTEGER NOT NULL DEFAULT 3 CHECK (lead_time_hari >= 0),
  rekomendasi_beli INTEGER NOT NULL DEFAULT 0 CHECK (rekomendasi_beli >= 0),
  status_prioritas TEXT NOT NULL CHECK (status_prioritas IN ('kritis', 'perlu_pesan', 'aman')),
  metode_prediksi TEXT NOT NULL, -- Contoh: RandomForest, Ridge, MovingAverage_Fallback
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_produk) REFERENCES products(id_produk) ON UPDATE CASCADE ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- Indeks Relasi dan Optimasi Query Dasbor / Riwayat / Prediksi AI
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_kategori ON products(kategori);
CREATE INDEX IF NOT EXISTS idx_products_stok_status ON products(stok_saat_ini, stok_minimum);

CREATE INDEX IF NOT EXISTS idx_sales_tanggal ON sales(tanggal);
CREATE INDEX IF NOT EXISTS idx_sales_id_transaksi ON sales(id_transaksi);
CREATE INDEX IF NOT EXISTS idx_sales_id_produk ON sales(id_produk);
CREATE INDEX IF NOT EXISTS idx_sales_user_id ON sales(user_id);

CREATE INDEX IF NOT EXISTS idx_stock_in_tanggal ON stock_in(tanggal_pencatatan);
CREATE INDEX IF NOT EXISTS idx_stock_in_supplier ON stock_in(supplier_id);
CREATE INDEX IF NOT EXISTS idx_stock_in_produk ON stock_in(id_produk);
CREATE INDEX IF NOT EXISTS idx_stock_in_user_id ON stock_in(user_id);

CREATE INDEX IF NOT EXISTS idx_stock_out_tanggal ON stock_out(tanggal_pencatatan);
CREATE INDEX IF NOT EXISTS idx_stock_out_produk ON stock_out(id_produk);
CREATE INDEX IF NOT EXISTS idx_stock_out_alasan ON stock_out(alasan_keluar);
CREATE INDEX IF NOT EXISTS idx_stock_out_user_id ON stock_out(user_id);

CREATE INDEX IF NOT EXISTS idx_procurement_produk ON procurement_recommendations(id_produk);
CREATE INDEX IF NOT EXISTS idx_procurement_prioritas ON procurement_recommendations(status_prioritas);
