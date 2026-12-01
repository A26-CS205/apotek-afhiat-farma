# Kriteria Penerimaan & Rencana Pengujian (ACCEPTANCE.md)
## Proyek: Apotek Afhiat Farma (Capstone Asah 2026 — A26-CS205)

Checklist ini menggabungkan **Bagian F (Rencana Pengujian) Project Plan Asah 2026** dan **standar kualitas visual** yang telah disetujui Ega.

---

### 1. Standar Visual & Antarmuka
- [ ] **Identitas Visual Konsisten:** Menggunakan logo resmi `APOTEK AFHIAT FARMA`, palet 60-30-10 (Off-White `#F8FAFC`, Slate `#1E293B`/`#64748B`, Deep Maroon `#800008` & Crimson `#C51920`).
- [ ] **Nol Emoji Mentah:** Tidak ada emoji mentah di tombol, tabel, atau judul kartu; semua ikon memakai SVG garis monokrom 1.5px (`lucide-react`).
- [ ] **Single-Surface & Status Dot:** Tidak ada kotak putih bersarang di dalam kontainer abu-abu. Obat berstatus stok menipis memakai kartu/baris putih dengan `border-l-4` merah dan titik status 6px.

---

### 2. Pengujian Fungsional Utama (Dari Bagian F Project Plan)
- [ ] **Sistem Login:**
  - Username & password benar berhasil masuk ke aplikasi.
  - Kredensial salah atau input kosong ditolak dengan pesan kesalahan.
- [ ] **Pengelolaan Data Produk (`CRUD`):**
  - Data obat (`IDProduk`, `NamaProduk`, `Kategori`, `Satuan`, `HargaJual`) dapat ditampilkan, ditambah, diubah, dan dihapus.
  - Menyimpan data dengan kolom wajib kosong ditolak dengan notifikasi kesalahan.
- [ ] **Pencatatan Stok Masuk:**
  - Input stok masuk (produk, supplier, jumlah, tanggal kedaluwarsa) berhasil disimpan dan muncul di riwayat pencatatan.
  - Input jumlah kosong, nol (`0`), atau negatif ditolak sistem.
- [ ] **Pencatatan Stok Keluar:**
  - Input stok keluar dengan alasan (`penjualan`, `kedaluwarsa`, `rusak`, `penyesuaian stok`) berhasil disimpan.
  - Input nilai minus (`-5`), nol, kosong, atau melebihi stok tersedia ditolak sistem.
- [ ] **Perhitungan Stok Otomatis:**
  - Stok terkini bertambah/berkurang akurat sesuai transaksi masuk/keluar yang berhasil disimpan.
  - Jika transaksi gagal disimpan, stok tidak berubah.
- [ ] **Penanda Stok Menipis (*Low-Stock Alert*) & Dasbor:**
  - Produk dengan stok di bawah `stok_minimum` otomatis ditandai warna merah/peringatan khusus pada dasbor utama.
  - Dasbor menampilkan jumlah stok terkini, status stok, dan ringkasan *insight* penjualan.
- [ ] **Pengelolaan Data Supplier (Tambahan):**
  - Data pemasok (nama supplier, kontak, alamat) dapat ditampilkan, ditambah, diubah, dan dihapus.

---

### 3. Pengujian Model AI, Rekomendasi Pengadaan & Chatbot GenAI
- [ ] **Prediksi & Evaluasi Model AI:**
  - Minimal dua model/konfigurasi diuji dengan metrik evaluasi yang sama; model terbaik dipilih dan menghasilkan prediksi kebutuhan obat dari data historis yang bersih.
- [ ] **Integrasi REST API Model AI (FastAPI/Flask):**
  - Backend Express.js berhasil memanggil REST API layanan AI Python dan menerima respons JSON sesuai format yang disepakati.
- [ ] **Rekomendasi Pengadaan Obat:**
  - Halaman rekomendasi menampilkan daftar prioritas obat yang harus dibeli beserta estimasi kuantitas (berdasarkan prediksi AI + *lead time* + *safety stock*, atau fallback *Moving Average*/stok minimum).
- [ ] **Chatbot GenAI Panduan Website:**
  - Chatbot dapat menjawab pertanyaan tentang fungsi fitur dan cara penggunaan website sesuai dokumentasi.
  - Jika layanan GenAI gagal/error, sistem menampilkan pesan fallback yang rapi (tidak crash).

---

### 4. Pengujian End-to-End & Out-of-Scope
- [ ] **Alur End-to-End:** Login → tambah/pilih produk → catat stok masuk & keluar → cek pembaruan stok di dasbor → cek rekomendasi pengadaan → uji chatbot panduan berjalan mulus tanpa error.
- [ ] **Out-of-Scope Terjaga:** Tidak ada fitur laporan keuangan komprehensif, manajemen detail data pelanggan, notifikasi otomatis WhatsApp, atau integrasi POS pihak ketiga.
