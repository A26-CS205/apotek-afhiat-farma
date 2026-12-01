# Product Requirement Document (PRD)
## Proyek: Apotek Afhiat Farma (Capstone Asah 2026 — Tim A26-CS205)

---

### 1. Identitas Proyek & Tim
- **Program:** Asah 2026 led by Dicoding supported by GoTo
- **ID Tim Capstone:** `A26-CS205`
- **Nama UMKM Mitra:** Apotek Afhiat Farma
- **Bidang UMKM:** Kesehatan dan Farmasi
- **Judul Use Case:** Pengelolaan Stok Obat Terdigitalisasi untuk Mengurangi Pencatatan yang Terlewat dan Mempercepat Pengadaan di Apotek Afhiat Farma
- **Anggota Tim:**
  1. `AE269B6X0309` – Azira Faradina – AI Engineer (AE)
  2. `DS269B6X0158` – Alya Mayasha – Data Science (DS)
  3. `DS269B6X0873` – Ken Bilqis Nuraini – Data Science (DS)
  4. `FS668B6Y1426` – Petrus Hendrick Geyu – AI Full-Stack (FS)
  5. `FS269B6Y0500` – Ega Clearesta Hananta – AI Full-Stack (FS)
  6. `FS809B6Y1439` – Putra Ramawwal Aqil – AI Full-Stack (FS)

---

### 2. Identitas Visual (Dipertahankan dari Desain Disetujui)
- **Nama Resmi:** `APOTEK AFHIAT FARMA`
- **Aset Logo:**
  - Simbol: `docs/assets/logo-afhiat-farma-symbol.png`
  - Wordmark Lengkap: `docs/assets/logo-afhiat-farma-full.png`
- **Palet Warna 60-30-10 (Final 2026-11-30 — Dark Glassmorphism & Merah Logo):**
  - Kanvas 60%: Latar Gelap Midnight (`#0B0F17`), Sidebar Gelap (`#111827`), Kartu Kaca Buram Semi-Transparan (`rgba(22, 29, 44, 0.72)` + garis tepi tipis `rgba(255, 255, 255, 0.08)`)
  - Struktur & Teks 30%: Putih Terang (`#F8FAFC`), Teks Sekunder (`#CBD5E1` / `#94A3B8`), Border (`rgba(255, 255, 255, 0.09)`)
  - Aksen 10%: Merah Crimson Cerah (`#DC2626` / `#C51920`) sebagai aksen utama (tombol & menu aktif), serta `#991B1B` untuk hover.
- **Aturan UI Ketat:**
  - Single-surface bersih (tanpa kotak putih bersarang di dalam kontainer abu-abu).
  - 100% bebas emoji mentah; seluruh ikon menggunakan SVG garis monokrom (Lucide / `react-icons` 1.5px).
  - Status peringatan stok menipis atau kedaluwarsa menggunakan kartu putih dengan `border-l-4` merah dan titik status 6px (bukan latar pink/merah penuh).
  - Sidebar desktop memakai geometri *concave cutout* (radius 24px, tombol aktif lingkaran maroon ikon putih).

---

### 3. Ringkasan Produk & Alur Penggunaan Utama
Website manajemen stok obat terdigitalisasi (MVP) yang ditujukan bagi **Pemilik / Pengelola Apotek Afhiat Farma** untuk menggantikan pencatatan manual.

**Alur Utama:**
> Pengelola **login** ke website → **mencatat transaksi stok masuk/keluar** (atau penjualan harian) → sistem **memperbarui jumlah stok secara otomatis** → pengelola memantau **status stok terkini, low-stock alert, insight penjualan, dan rekomendasi obat yang harus segera dibeli** di halaman dasbor utama → pengelola dapat bertanya ke **Chatbot GenAI** jika butuh panduan penggunaan fitur website.

---

### 4. Ruang Lingkup Fitur (Berdasarkan Project Plan & 4 Dataset)

#### A. Fitur Wajib (Core MVP)
1. **Sistem Login (`FS`):**
   - Autentikasi pengguna (username/kode staf & password/PIN) untuk mengakses aplikasi secara aman.
   - Kredensial salah atau input kosong ditolak dengan pesan kesalahan yang jelas.
2. **Dasbor Pemantauan Stok & Insight Data (`FS` & `DS`):**
   - Menampilkan ringkasan stok terkini, daftar obat dengan penanda otomatis **stok menipis (*low-stock alert*)** berwarna merah/peringatan khusus apabila di bawah ambang batas (`stok_minimum`).
   - Menampilkan visualisasi dan ringkasan *insight* penjualan dari DS (produk terlaris/tertinggi, produk terendah, distribusi kategori, dan tren penjualan berdasarkan periode).
3. **Pengelolaan Data Produk (`FS`):**
   - Menampilkan, mencari, memfilter per kategori, menambah, mengedit, dan menghapus data obat (`IDProduk`, `NamaProduk`, `Kategori`, `Satuan`, `HargaJual`, `stok_minimum`).
   - Validasi input wajib: data tidak lengkap ditolak dengan notifikasi kesalahan.
4. **Pencatatan Stok Masuk (`FS`):**
   - Input stok obat masuk dengan memilih produk, `Supplier`, `JumlahMasuk`, `Satuan`, `TanggalPencatatan`, dan `TanggalKedaluwarsa`.
   - Validasi: jumlah kosong, nol (`0`), atau negatif ditolak sistem.
   - Stok obat bertambah otomatis setelah transaksi berhasil disimpan.
5. **Pencatatan Stok Keluar (`FS`):**
   - Input stok obat keluar dengan memilih produk, `JumlahKeluar`, `Satuan`, `TanggalPencatatan`, `TanggalKedaluwarsa`, dan **alasan pengeluaran** (`penjualan`, `kedaluwarsa`, `rusak`, atau `penyesuaian stok`) beserta `Keterangan Keluar`.
   - Validasi: jumlah minus/nol/kosong atau melebihi stok tersedia ditolak sistem.
   - Stok obat berkurang otomatis setelah transaksi berhasil disimpan.
6. **Riwayat Pencatatan Stok & Penjualan (`FS`):**
   - Menampilkan log lengkap transaksi stok masuk, stok keluar, dan riwayat penjualan (`IDTransaksi` seperti `TRX20261105001`) sehingga dapat diaudit tanpa ada pencatatan yang terlewat.
7. **Rekomendasi Pengadaan Obat Berbasis Model AI (`AE`, `DS`, `FS`):**
   - Layanan backend terhubung ke **REST API Model Prediksi Python (FastAPI atau Flask)**.
   - Model AI memprediksi kebutuhan obat untuk periode tertentu berdasarkan data historis penjualan yang telah dibersihkan.
   - Minimal 2 model/konfigurasi dibandingkan menggunakan metrik evaluasi yang sama; model terbaik dipilih dan didokumentasikan.
   - Logika rekomendasi menggabungkan hasil prediksi model dengan parameter **lead time supplier** dan **safety stock** dari DS untuk menghasilkan daftar prioritas obat yang harus segera dibeli beserta estimasi kuantitas pengadaan.
   - *Fallback/Cadangan:* Jika data historis belum memadai, gunakan pendekatan *Moving Average* atau aturan stok minimum.
8. **Chatbot Panduan Penggunaan Website (`AE` & `FS`):**
   - Widget/panel chatbot berbasis **API GenAI** yang dibekali dokumentasi fitur dan panduan penggunaan website.
   - Mampu menjawab pertanyaan pengguna mengenai fungsi fitur dan cara penggunaan aplikasi.
   - Jika terjadi kegagalan layanan atau pertanyaan di luar konteks aplikasi, menampilkan pesan fallback yang mengarahkan pengguna ke panduan penggunaan.

#### B. Fitur Tambahan
9. **Pengelolaan Data Supplier (`FS`):**
   - Pengelola dapat menampilkan, menambah, mengubah, dan menghapus data pemasok (nama supplier seperti `PT. IBS`, `PT. Marga`, `PT. Cahaya Sintesa`, `PT. SPM`, `PT. MSA`, kontak, alamat, dan estimasi *lead time*).

#### C. Yang Tidak Dikerjakan (Out of Scope)
Sesuai dokumen Project Plan Asah 2026:
- Fitur laporan keuangan komprehensif (laba rugi, akuntansi penuh, audit kas shift).
- Manajemen detail data pelanggan (NIK, riwayat medis, profil pelanggan).
- Notifikasi otomatis WhatsApp.
- Integrasi langsung ke sistem POS kasir pihak ketiga.

---

### 5. Keputusan
- **2026-11-16:** Ega memilih Opsi A untuk menyelaraskan seluruh rencana proyek dengan dokumen *Asah 2026 Project Plan (A26-CS205)* dan 4 tabel dataset riil *Apotek Afhiat Farma*, sambil mempertahankan identitas visual (logo, palet warna Deep Maroon `#800008`, sidebar *concave cutout*, single-surface, tanpa emoji).
- **2026-11-30 (Final):** Ega menguji coba latar hijau sage (`#F2F5F2`) + merah (`#C51920`) di pratinjau dashboard lalu menolak kombinasi merah-hijau karena kurang menyatu, dan menetapkan **Putih Gading Hangat (`#FAF8F5`) + Arang Hangat (`#1C1917`) + Merah Crimson (`#C51920`)** dengan hover marun (`#800008`) sebagai palet final.
- **2026-11-30 (Revisi Dashboard):** Berdasarkan masukan Ega pada 3 tangkapan layar: (1) menerapkan warna peringatan standar (Merah = Kritis, Kuning/Amber = Menipis, Hijau = Aman) untuk mengurangi dominasi merah, (2) mengganti batang persentase *Insight Penjualan* menjadi grafik visual (Donut Chart), (3) memvariasikan tata letak 4 kartu KPI agar tidak monoton serba kotak, dan (4) menyeragamkan header tabel *Rekomendasi Pengadaan Obat (AI)* agar bersih tanpa blok warna janggal.
- **2026-11-30 (KPI Transparan & Sudut Melengkung):** Ega memilih **Opsi A** — menggunakan **4 wadah terpisah semi-transparan (`rgba(255, 255, 255, 0.55)`) dengan sudut melengkung lebar (`20px`)**, garis tepi halus, serta tetap mempertahankan grafik garis mini (*sparkline*) pada metrik *Penjualan Hari Ini*.
- **2026-11-30 (Revisi Dataset UMKM, Input Foto, & Hapus Tombol Chat AI):**
  - **Dataset Asli UMKM (`data_produk.pdf`):** Total produk diperluas dari 62 menjadi **658 produk (`PRD001`–`PRD658`)** dengan tambahan kolom **`SatuanBeli`** dan **`IsiPerKemasan`** di form input & database agar sesuai 100% dengan dataset asli UMKM.
  - **Input Pengadaan Obat / Supplier (Scan Nota AI):** Di bagian paling atas form pengadaan / stok masuk, tersedia fitur **Scan Nota / Struk Supplier dengan AI** (*AI pembaca foto nota otomatis*) dengan tombol **Upload Foto** dan **Ambil Foto** yang otomatis mengisi kolom produk, supplier, jumlah beli, satuan beli, tanggal, dan kedaluwarsa (tetap bisa diedit manual sebelum disimpan).
  - **Penghapusan Tombol Chat AI:** Tombol mengambang (*floating button*) Chat AI dihapus dari desain FigCraft maupun website live sesuai masukan Ega.
  - **Framework:** Terverifikasi sudah ada dan sesuai (`React 18 + Vite 6 + Tailwind CSS 3.4` + `Express + SQLite` + `Python AI`).
- **2026-11-30 (Keseimbangan Kartu Insight Penjualan):** Ega memilih **Opsi A** — mengisi ruang kosong di bawah grafik donat *Insight Penjualan* dengan daftar ringkas **Top 3 Produk Terlaris** (nama produk + jumlah terjual dari data penjualan) dan merapatkan kotak *Tertinggi / Terendah* ke dasar kartu agar seimbang dengan kartu *Peringatan Stok Menipis*.
- **2026-11-30 (Tema Warna Dark Glassmorphism):** Ega memilih **Opsi A** berdasarkan gambar referensi yang disukai — mengubah tema ke **Mode Gelap Kaca Buram (*Dark Glassmorphism*)** berlatar `#0B0F17`, kartu semi-transparan `rgba(22, 29, 44, 0.72)` dengan garis tepi tipis `rgba(255, 255, 255, 0.08)`, teks terang `#F8FAFC`, dan aksen utama tetap **Merah Crimson Logo (`#DC2626` / `#C51920`)**.
- **2026-11-30 (Sidebar Mengambang Kaca Buram & Background Foto Asli):** Ega memutuskan mengganti sidebar cekungan dengan gaya **Floating Glass Sidebar** sesuai gambar referensi (mengambang bersudut `20px`, kapsul menu aktif merah `#DC2626`, menu terkelompok) dan menyetujui penggunaan **foto asli Apotek Afhiat Farma (`docs/assets/bg-apotek-asli.jpeg`)** sebagai background website dengan lapisan overlay gelap (`rgba(11, 15, 23, 0.78)`) dan blur halus.
