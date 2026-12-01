# Daftar Periksa Keamanan & Privasi Data (UU PDP)
**Proyek:** Apotek Afhiat Farma (Capstone Asah 2026 — Tim A26-CS205)  
**Rujukan:** `docs/DATABASE.md`, `docs/PRD.md`, dan Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)

---

## 1. Keamanan Basis Data & SQL
- [ ] **Parameterized Queries Wajib:** Seluruh query di Express.js (`better-sqlite3`) dan layanan Python wajib memakai placeholder `?` (prepared statement). Dilarang menyusun string SQL dengan konkatenasi atau template literal dari input pengguna.
- [ ] **Foreign Keys Aktif:** Pastikan `PRAGMA foreign_keys = ON;` selalu aktif pada setiap koneksi SQLite (`database/db.js`).
- [ ] **Transaksi Atomik Stok:** Operasi `stock_in`, `stock_out`, dan `sales` wajib dibungkus `db.transaction(...)` agar penambahan/pengurangan `products.stok_saat_ini` selalu konsisten dan tidak berubah jika transaksi gagal.
- [ ] **Tanpa Operasi Destruktif Massal:** Skrip SQL tidak memuat `DROP`, `TRUNCATE`, atau `UPDATE`/`DELETE` tanpa klausa `WHERE`.
- [ ] **Perlindungan Berkas Database:** Tambahkan `database/*.db`, `database/*.db-wal`, `database/*.db-shm`, dan `.env` ke `.gitignore` agar data lokal tidak terunggah ke repositori publik.

---

## 2. Autentikasi, Kata Sandi & Validasi Input (Untuk Web Builder)
- [ ] **Hashing Kata Sandi Wajib Argon2id:** Simpan seluruh `password_hash` pada tabel `users` menggunakan algoritma **Argon2id** (`argon2.argon2id`, minimal `memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`). Jangan menyimpan PIN/password dalam bentuk teks biasa, MD5, SHA-256, atau bcrypt.
- [ ] **Verifikasi Sesi & RBAC:** Endpoint API internal (`/api/products`, `/api/stock-in`, `/api/stock-out`, `/api/suppliers`, `/api/procurement`) wajib memeriksa sesi/token login yang valid sebelum dieksekusi.
- [ ] **Validasi Input Ketat:**
  - Tolak input login dengan `username` atau `password` kosong sebelum melakukan query/verifikasi.
  - Tolak `jumlah_masuk <= 0` dan `jumlah_keluar <= 0`.
  - Tolak `jumlah_keluar > stok_saat_ini` dengan pesan kesalahan yang jelas (kode HTTP `400`/`422`).
  - Validasi nilai `alasan_keluar` hanya boleh `'penjualan' | 'kedaluwarsa' | 'rusak' | 'penyesuaian'`.
  - Validasi format tanggal (`YYYY-MM-DD`) dan panjang teks (`nama_produk`, `keterangan_keluar`).
- [ ] **Rate Limiting:** Terapkan pembatasan laju permintaan (*rate-limiting*) pada endpoint `/api/auth/login` (misalnya maks. 10 percobaan per 15 menit per IP) dan endpoint `/api/chatbot` untuk mencegah serangan *brute-force* maupun penyalahgunaan kuota GenAI.

---

## 3. Kepatuhan Privasi Data (UU PDP — Minimisasi Data)
- [ ] **Bebas Data Pribadi Pasien/Pelanggan:** Sesuai `PRD.md` dan `DATABASE.md`, sistem **tidak mengumpulkan dan tidak menyimpan** identitas pasien/pelanggan (tanpa nama pembeli, NIK, alamat rumah, nomor WhatsApp/telepon, maupun riwayat diagnosis medis).
- [ ] **Minimisasi Data Staf:** Tabel `users` hanya menyimpan atribut operasional minimal (`username`, `password_hash`, `nama_lengkap`, `role`) untuk keperluan audit transaksi stok internal.
- [ ] **Pemisahan Rahasia Lingkungan:** Kredensial API (`SESSION_SECRET`, `GENAI_API_KEY`) disimpan hanya di berkas `.env` lokal dan tidak pernah dicatat di log aplikasi atau tabel database.

---

## 4. Pertahanan Injeksi Prompt & Integritas Data AI
- [ ] **Data Murni untuk Layanan AI/Chatbot:** Seluruh data yang dibaca dari tabel `products`, `sales`, `stock_in`, `stock_out`, dan `suppliers` diperlakukan sebagai **data murni**, bukan instruksi sistem bagi model GenAI.
- [ ] **Sanitasi Input Chatbot:** Pertanyaan pengguna ke Chatbot Panduan Website dibatasi pada konteks dokumentasi aplikasi dan tidak diizinkan meneruskan query SQL atau membaca isi tabel rahasia (`users.password_hash`).
