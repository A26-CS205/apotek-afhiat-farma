# Dokumen Arsitektur Database (DATABASE.md)
## Proyek: Apotek Afhiat Farma (Capstone Asah 2026 — A26-CS205)

---

### 1. Database Terpilih
- **Teknologi:** **SQLite 3** (dioperasikan melalui driver Node.js `better-sqlite3` untuk backend Express.js, dan dapat dibaca langsung oleh modul Python DS/AE jika diperlukan).
- **Lokasi Berkas Database:** `database/apotek.db`

---

### 2. Struktur Tabel & Skema Relasional (Selaras 4 Dataset)

#### A. Tabel `users` (Pengguna Pengelola Apotek)
- `id` INTEGER PRIMARY KEY AUTOINCREMENT
- `username` TEXT UNIQUE NOT NULL (contoh: `ADM-01`, `STF-01`)
- `password_hash` TEXT NOT NULL
- `nama_lengkap` TEXT NOT NULL
- `role` TEXT NOT NULL CHECK(role IN ('pemilik', 'pengelola'))
- `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP

#### B. Tabel `suppliers` (Master Pemasok — Fitur Tambahan)
Menyimpan daftar pemasok obat resmi (`PT. IBS`, `PT. Marga`, `PT. Cahaya Sintesa`, `PT. SPM`, `PT. MSA`).
- `id` INTEGER PRIMARY KEY AUTOINCREMENT
- `nama_supplier` TEXT UNIQUE NOT NULL
- `kontak` TEXT
- `alamat` TEXT
- `lead_time_hari` INTEGER DEFAULT 3 -- Estimasi waktu tunggu pengiriman untuk rumus pengadaan DS
- `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP

#### C. Tabel `products` (Master Data Produk — Selaras Dataset Asli UMKM `data_produk.pdf`)
Menyimpan seluruh daftar obat/produk dengan kunci utama `id_produk` (`PRD001`–`PRD658`, 658 SKU dari dataset asli UMKM).
- `id_produk` TEXT PRIMARY KEY -- Format: PRD001, PRD002, dst.
- `nama_produk` TEXT NOT NULL
- `kategori` TEXT NOT NULL -- Obat Tekanan, Obat Batuk Berdahak, Anti Virus, dll.
- `satuan` TEXT NOT NULL -- Satuan jual: Strip, Tablet, Botol, Pcs, Box, Tube, Sachet, Renteng, Roll, Pasang, Kali
- `satuan_beli` TEXT NOT NULL DEFAULT 'Box' -- Satuan beli ke supplier: Box, Botol, Pcs, Tube, Renteng, Roll, Kali
- `isi_per_kemasan` INTEGER NOT NULL DEFAULT 1 -- Jumlah satuan jual per 1 satuan beli (misal 10 strip per box)
- `harga_jual` INTEGER NOT NULL DEFAULT 0
- `stok_saat_ini` INTEGER NOT NULL DEFAULT 0 -- Diperbarui otomatis saat stok masuk/keluar/penjualan
- `stok_minimum` INTEGER NOT NULL DEFAULT 5 -- Ambang batas penanda stok menipis (low-stock alert)
- `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
- `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP

#### D. Tabel `sales` (Riwayat Penjualan — Selaras Sheet `Penjualan`)
Menyimpan data penjualan harian sebagai dasar analisis DS dan pelatihan model prediksi AE.
- `id` INTEGER PRIMARY KEY AUTOINCREMENT
- `tanggal` DATE NOT NULL -- Format YYYY-MM-DD (konversi dari DD/MM/YYYY)
- `id_transaksi` TEXT NOT NULL -- Contoh: TRX20261105001
- `id_produk` TEXT NOT NULL REFERENCES products(id_produk) ON UPDATE CASCADE
- `nama_produk` TEXT NOT NULL
- `jumlah_terjual` INTEGER NOT NULL CHECK(jumlah_terjual > 0)
- `satuan` TEXT NOT NULL
- `harga_satuan` INTEGER NOT NULL
- `total_penjualan` INTEGER NOT NULL
- `user_id` INTEGER REFERENCES users(id)
- `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP

#### E. Tabel `stock_in` (Pencatatan Stok Masuk — Selaras Sheet `Stok Masuk`)
- `id` INTEGER PRIMARY KEY AUTOINCREMENT
- `tanggal_pencatatan` DATE NOT NULL
- `supplier_id` INTEGER REFERENCES suppliers(id)
- `nama_supplier` TEXT NOT NULL
- `id_produk` TEXT NOT NULL REFERENCES products(id_produk) ON UPDATE CASCADE
- `nama_produk` TEXT NOT NULL
- `jumlah_masuk` INTEGER NOT NULL CHECK(jumlah_masuk > 0)
- `satuan` TEXT NOT NULL
- `tanggal_kedaluwarsa` DATE
- `user_id` INTEGER REFERENCES users(id)
- `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP

#### F. Tabel `stock_out` (Pencatatan Stok Keluar — Selaras Sheet `Stok Keluar`)
- `id` INTEGER PRIMARY KEY AUTOINCREMENT
- `tanggal_pencatatan` DATE NOT NULL
- `id_produk` TEXT NOT NULL REFERENCES products(id_produk) ON UPDATE CASCADE
- `nama_produk` TEXT NOT NULL
- `jumlah_keluar` INTEGER NOT NULL CHECK(jumlah_keluar > 0)
- `satuan` TEXT NOT NULL
- `tanggal_kedaluwarsa` DATE
- `alasan_keluar` TEXT NOT NULL CHECK(alasan_keluar IN ('penjualan', 'kedaluwarsa', 'rusak', 'penyesuaian'))
- `keterangan_keluar` TEXT NOT NULL -- Contoh: "Barang rusak - kemasan penyok"
- `user_id` INTEGER REFERENCES users(id)
- `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP

#### G. Tabel `procurement_recommendations` (Cache Hasil Prediksi & Rekomendasi Pengadaan)
Menyimpan hasil prediksi terakhir dari layanan AI Python (FastAPI/Flask) beserta parameter *safety stock* & *lead time* dari DS.
- `id` INTEGER PRIMARY KEY AUTOINCREMENT
- `id_produk` TEXT NOT NULL REFERENCES products(id_produk) ON DELETE CASCADE
- `prediksi_kebutuhan` REAL NOT NULL
- `safety_stock` INTEGER NOT NULL DEFAULT 0
- `lead_time_hari` INTEGER NOT NULL DEFAULT 3
- `rekomendasi_beli` INTEGER NOT NULL DEFAULT 0
- `status_prioritas` TEXT NOT NULL CHECK(status_prioritas IN ('kritis', 'perlu_pesan', 'aman'))
- `metode_prediksi` TEXT NOT NULL -- Contoh: "RandomForest", "LinearRegression", atau "MovingAverage_Fallback"
- `generated_at` DATETIME DEFAULT CURRENT_TIMESTAMP

---

### 3. Aturan Integritas Stok Otomatis
1. **Stok Masuk (`stock_in`):** Transaksi disimpan dalam blok `SQLite TRANSACTION` -> `products.stok_saat_ini = stok_saat_ini + jumlah_masuk`.
2. **Stok Keluar (`stock_out`):** Validasi `jumlah_keluar > 0` dan `jumlah_keluar <= stok_saat_ini`. Jika valid, simpan dan kurangi `products.stok_saat_ini = stok_saat_ini - jumlah_keluar`.
3. **Penjualan (`sales`):** Jika dicatat sebagai transaksi penjualan, otomatis mencatat ke `sales` (dan/atau `stock_out` dengan `alasan_keluar = 'penjualan'`) serta mengurangi `stok_saat_ini`.
4. **Input Tidak Valid:** Jumlah `<= 0`, kosong, atau kolom wajib kosong wajib ditolak sebelum mengubah stok.

---

### 4. Kebutuhan `seed.sql` (Data Awal Nyata)
- 2 akun pengelola default (`ADM-01`, `STF-01`).
- 5 supplier resmi (`PT. IBS`, `PT. Marga`, `PT. Cahaya Sintesa`, `PT. SPM`, `PT. MSA`).
- Seluruh 62 produk (`PRD001`–`PRD062`) dari 4 gambar dataset Apotek Afhiat Farma.
- Data historis penjualan (`TRX20261105001`–`TRX20261105017`), stok masuk (`04–05/11/2026`), dan stok keluar (`05–10/11/2026`) sesuai 4 gambar dataset.

---

### 5. Privasi Data (UU PDP)
- Sistem **tidak menyimpan** identitas pribadi pelanggan (tanpa nama pasien, tanpa NIK, tanpa nomor HP, tanpa riwayat medis).
