# Panduan Handoff Database — Web Builder & AI/Data Engineer
**Proyek:** Apotek Afhiat Farma (`Shared/proyek-apotek-sehat-bersama/`)  
**Engine:** SQLite 3 (`better-sqlite3` untuk Express.js, `sqlite3` Python untuk layanan FastAPI/Flask)  
**Lokasi Database:** `database/apotek.db`

---

## 1. Berkas yang Tersedia di `database/`
1. [schema.sql](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/database/schema.sql) — Definisi 7 tabel, kunci PK/FK, `CHECK` constraints, dan indeks relasi.
2. [seed.sql](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/database/seed.sql) — Data awal nyata dari `docs/CONTENT.md` dan Dataset Asli UMKM (`data_produk.pdf`) (2 akun pengelola, 5 supplier resmi, 658 produk `PRD001`–`PRD658`, 409 baris penjualan `TRX...` mencakup 21 baris riil 05/11/2026 + 30 hari historis 12/10–10/11/2026, 20 baris stok masuk, 9 baris stok keluar, dan 6 contoh cache pengadaan awal).
3. [db.js](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/database/db.js) — Modul koneksi singleton `better-sqlite3` (`foreign_keys = ON`, `WAL`) serta fungsi transaksi atomik `initSchema`, `recordStockIn`, `recordStockOut`, dan `recordSale`.
4. [.env.example](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/database/.env.example) — Daftar variabel lingkungan tanpa nilai rahasia.
5. [SECURITY_CHECKLIST.md](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/database/SECURITY_CHECKLIST.md) — Daftar periksa keamanan dan privasi data (UU PDP).

---

## 2. Ringkasan Tabel & Relasi

| Tabel | Primary Key | Foreign Key | Keterangan |
|---|---|---|---|
| `users` | `id` (INTEGER) | — | Akun login gerbang tunggal (`ADM-01`, `STF-01`), `role` (`pemilik` \| `pengelola`), hash Argon2id |
| `suppliers` | `id` (INTEGER) | — | Master 5 PBF resmi (`PT. IBS`, `PT. Marga`, `PT. Cahaya Sintesa`, `PT. SPM`, `PT. MSA`) + `lead_time_hari` |
| `products` | `id_produk` (TEXT) | — | Master 658 SKU (`PRD001`–`PRD658` dari dataset UMKM), `satuan_beli`, `isi_per_kemasan`, `stok_saat_ini`, `stok_minimum` |
| `sales` | `id` (INTEGER) | `id_produk` → `products(id_produk)`, `user_id` → `users(id)` | Riwayat penjualan harian (`TRX...`), dasar analisis DS & model prediksi AE |
| `stock_in` | `id` (INTEGER) | `supplier_id` → `suppliers(id)`, `id_produk` → `products(id_produk)`, `user_id` → `users(id)` | Pencatatan stok masuk, `tanggal_kedaluwarsa`, & `foto_bukti` (lampiran foto nota/faktur/kemasan) |
| `stock_out` | `id` (INTEGER) | `id_produk` → `products(id_produk)`, `user_id` → `users(id)` | Pencatatan stok keluar (`alasan_keluar`: `penjualan` \| `kedaluwarsa` \| `rusak` \| `penyesuaian`) |
| `procurement_recommendations` | `id` (INTEGER) | `id_produk` → `products(id_produk)` | Cache hasil prediksi AI Python (`prediksi_kebutuhan`, `safety_stock`, `rekomendasi_beli`, `status_prioritas`) |

> **Catatan Dataset Asli UMKM (`PRD001`–`PRD658`):** Seluruh 658 SKU diambil langsung dari berkas asli `data_produk.pdf`. Khusus `PRD164` (*OBH Combi Anak Jeruk 60 ml*) yang di PDF tertulis `0:00`, nilai `harga_jual` diisi `0`. Kolom `satuan_beli` dan `isi_per_kemasan` telah diselaraskan untuk kebutuhan formulir pembelian/pengadaan.

---

## 3. Langkah Inisialisasi di Web Builder (`site/server/`)

1. Pasang dependensi pada `site/package.json`:
   ```bash
   npm install express better-sqlite3 argon2 express-rate-limit helmet cors dotenv
   ```
2. Muat modul `database/db.js` dan jalankan `schema.sql` + `seed.sql` satu kali saat bootstrap database lokal jika tabel masih kosong.
3. **Wajib Hashing Argon2id untuk Akun Default:**
   `seed.sql` memakai placeholder hash pada `users` agar tidak menyimpan kredensial nyata/lemah. Saat setup pertama kali, jalankan pembaruan hash Argon2id nyata memakai `argon2` untuk kata sandi demo pada `docs/CONTENT.md`:
   ```js
   const argon2 = require('argon2');
   const { getDb } = require('../../database/db');

   async function seedUserPasswords(demoPasswords) {
     const db = getDb();
     const updateStmt = db.prepare('UPDATE users SET password_hash = ? WHERE username = ?');
     for (const [username, plainPassword] of Object.entries(demoPasswords)) {
       const hash = await argon2.hash(plainPassword, {
         type: argon2.argon2id,
         memoryCost: 65536,
         timeCost: 3,
         parallelism: 1,
       });
       updateStmt.run(hash, username);
     }
   }
   ```

---

## 4. Contoh Query Berparameter (Parameterized Queries)

### A. Login & Verifikasi Argon2id
```js
const user = db
  .prepare('SELECT id, username, password_hash, nama_lengkap, role FROM users WHERE username = ?')
  .get(username.trim());

if (!user || !(await argon2.verify(user.password_hash, password))) {
  return res.status(401).json({ message: 'Username atau password salah.' });
}
```

### B. Produk: Daftar, Pencarian, Filter Kategori, & Low-Stock Alert
```js
// Daftar produk dengan filter opsional kategori dan pencarian
const products = db
  .prepare(`
    SELECT id_produk, nama_produk, kategori, satuan, satuan_beli, isi_per_kemasan, harga_jual, stok_saat_ini, stok_minimum,
           CASE WHEN stok_saat_ini < stok_minimum THEN 1 ELSE 0 END AS is_low_stock
    FROM products
    WHERE (? = '' OR kategori = ?)
      AND (? = '' OR id_produk LIKE ? OR nama_produk LIKE ?)
    ORDER BY id_produk ASC
  `)
  .all(kategori, kategori, q, `%${q}%`, `%${q}%`);

// Daftar khusus peringatan stok menipis di Dasbor Utama
const lowStockItems = db
  .prepare(`
    SELECT id_produk, nama_produk, kategori, satuan, satuan_beli, isi_per_kemasan, stok_saat_ini, stok_minimum
    FROM products
    WHERE stok_saat_ini < stok_minimum
    ORDER BY (stok_minimum - stok_saat_ini) DESC, id_produk ASC
  `)
  .all();
```

### C. Tambah & Ubah Produk (CRUD)
```js
// Tambah produk baru
db.prepare(`
  INSERT INTO products (id_produk, nama_produk, kategori, satuan, satuan_beli, isi_per_kemasan, harga_jual, stok_saat_ini, stok_minimum)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(id_produk, nama_produk, kategori, satuan, satuan_beli, isi_per_kemasan, harga_jual, stok_saat_ini, stok_minimum);

// Ubah produk
db.prepare(`
  UPDATE products
  SET nama_produk = ?, kategori = ?, satuan = ?, satuan_beli = ?, isi_per_kemasan = ?, harga_jual = ?, stok_minimum = ?,
      updated_at = CURRENT_TIMESTAMP
  WHERE id_produk = ?
`).run(nama_produk, kategori, satuan, satuan_beli, isi_per_kemasan, harga_jual, stok_minimum, id_produk);
```

### D. Stok Masuk, Stok Keluar, & Penjualan (Gunakan Helper Atomik `db.js`)
```js
const { recordStockIn, recordStockOut, recordSale } = require('../../database/db');

// Stok masuk (otomatis menambah products.stok_saat_ini dalam 1 transaksi)
const inResult = recordStockIn({
  tanggal_pencatatan,
  supplier_id,
  nama_supplier,
  id_produk,
  jumlah_masuk,
  satuan,
  tanggal_kedaluwarsa,
  foto_bukti, // Opsional: string path / filename foto nota/faktur/kemasan (nullable)
  user_id: req.user.id,
});

// Stok keluar (otomatis validasi <= stok_saat_ini & mengurangi stok)
const outResult = recordStockOut({
  tanggal_pencatatan,
  id_produk,
  jumlah_keluar,
  satuan,
  tanggal_kedaluwarsa,
  alasan_keluar,
  keterangan_keluar,
  user_id: req.user.id,
});
```

### E. Riwayat Gabungan Stok & Penjualan
```js
const history = db
  .prepare(`
    SELECT 'penjualan' AS jenis, tanggal AS tanggal, id_transaksi AS referensi,
           id_produk, nama_produk, -jumlah_terjual AS perubahan_stok, satuan,
           ('Penjualan Rp ' || total_penjualan) AS keterangan, created_at
    FROM sales
    UNION ALL
    SELECT 'stok_masuk' AS jenis, tanggal_pencatatan AS tanggal, ('IN-' || id) AS referensi,
           id_produk, nama_produk, jumlah_masuk AS perubahan_stok, satuan,
           ('Dari ' || nama_supplier) AS keterangan, created_at
    FROM stock_in
    UNION ALL
    SELECT 'stok_keluar' AS jenis, tanggal_pencatatan AS tanggal, ('OUT-' || id) AS referensi,
           id_produk, nama_produk, -jumlah_keluar AS perubahan_stok, satuan,
           (alasan_keluar || ': ' || keterangan_keluar) AS keterangan, created_at
    FROM stock_out
    ORDER BY tanggal DESC, created_at DESC
    LIMIT ? OFFSET ?
  `)
  .all(limit, offset);
```

### F. Insight Penjualan (Dasbor Utama)
```js
const salesByCategory = db
  .prepare(`
    SELECT p.kategori, SUM(s.jumlah_terjual) AS total_unit, SUM(s.total_penjualan) AS total_nominal
    FROM sales s
    JOIN products p ON p.id_produk = s.id_produk
    GROUP BY p.kategori
    ORDER BY total_unit DESC
  `)
  .all();
```

### G. Simpan & Baca Cache Rekomendasi Pengadaan AI
```js
// Simpan batch hasil prediksi dari REST API Python dalam 1 transaksi
const saveRecommendations = db.transaction((items) => {
  const delStmt = db.prepare('DELETE FROM procurement_recommendations WHERE id_produk = ?');
  const insStmt = db.prepare(`
    INSERT INTO procurement_recommendations (
      id_produk, prediksi_kebutuhan, safety_stock, lead_time_hari,
      rekomendasi_beli, status_prioritas, metode_prediksi
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const item of items) {
    delStmt.run(item.id_produk);
    insStmt.run(
      item.id_produk,
      item.prediksi_kebutuhan,
      item.safety_stock,
      item.lead_time_hari,
      item.rekomendasi_beli,
      item.status_prioritas,
      item.metode_prediksi
    );
  }
});
```

### H. Tren Penjualan Harian 7 Hari & 30 Hari (Disetujui Ega — Opsi A)
Endpoint: `GET /api/dashboard?days=7` atau `GET /api/dashboard?days=30`.

Kueri menggunakan CTE rekursif kalender tanggal agar seluruh hari dalam rentang waktu terisi (meskipun omzet 0) dari data transaksi `sales` nyata:
```sql
WITH RECURSIVE dates(date_val) AS (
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
ORDER BY d.date_val ASC;
```

**Struktur Payload Respons `sales_trend`:**
```json
{
  "days": 7,
  "tanggal_awal": "2026-11-04",
  "tanggal_akhir": "2026-11-10",
  "total_nominal": 1842000,
  "total_unit": 126,
  "jumlah_transaksi": 69,
  "rata_rata_harian": 263143,
  "persentase_perubahan": 12,
  "data": [
    {
      "tanggal": "2026-11-04",
      "label_tanggal": "04 Nov",
      "total_nominal": 210000,
      "total_unit": 17,
      "jumlah_transaksi": 5
    },
    {
      "tanggal": "2026-11-05",
      "label_tanggal": "05 Nov",
      "total_nominal": 285000,
      "total_unit": 21,
      "jumlah_transaksi": 17
    },
    {
      "tanggal": "2026-11-06",
      "label_tanggal": "06 Nov",
      "total_nominal": 240000,
      "total_unit": 13,
      "jumlah_transaksi": 5
    },
    {
      "tanggal": "2026-11-07",
      "label_tanggal": "07 Nov",
      "total_nominal": 330000,
      "total_unit": 18,
      "jumlah_transaksi": 9
    },
    {
      "tanggal": "2026-11-08",
      "label_tanggal": "08 Nov",
      "total_nominal": 255000,
      "total_unit": 21,
      "jumlah_transaksi": 10
    },
    {
      "tanggal": "2026-11-09",
      "label_tanggal": "09 Nov",
      "total_nominal": 232000,
      "total_unit": 15,
      "jumlah_transaksi": 10
    },
    {
      "tanggal": "2026-11-10",
      "label_tanggal": "10 Nov",
      "total_nominal": 290000,
      "total_unit": 21,
      "jumlah_transaksi": 8
    }
  ]
}
```

*Catatan untuk Desain:*
- Nilai 7 hari persis sesuai desain FigCraft: Total Rp 1.842.000, Rata-rata Rp 263.143/hari, Puncak 07 Nov Rp 330rb, dan pertumbuhan +12% dibanding 7 hari sebelumnya.
- Tersedia pula field langsung `sales_trend_7d` dan `sales_trend_30d` pada respons dasbor utama.

### I. Peringatan Stok Menipis dengan Progress Bar Level Stok (Opsi A)
Endpoint `GET /api/dashboard` pada array `low_stock` kini menyertakan field `persentase` dan `warna` untuk kemudahan render bar progres:

```json
{
  "id_produk": "PRD018",
  "nama_produk": "Captopril 25 mg",
  "kategori": "Obat Tekanan",
  "satuan": "Strip",
  "stok_saat_ini": 2,
  "stok_minimum": 10,
  "selisih": 8,
  "persentase": 20,
  "label": "kritis",
  "warna": "#E11D48"
}
```
Formula persentase: `Math.min(100, Math.round((stok_saat_ini / stok_minimum) * 100))`.
Petunjuk CSS Web Builder: Buat track dengan latar gelap `rgba(255, 255, 255, 0.08)`, tinggi `h-1.5` (`6px`), dan lebar bar diisi `style={{ width: `${item.persentase}%`, backgroundColor: item.warna }}`.

---

## 5. Catatan Integrasi untuk `@AI & Data Engineer`
- Layanan Python (`FastAPI` / `Flask`) dapat membaca data historis dari tabel `sales`, `products`, `stock_in`, `stock_out`, dan `suppliers` (baik melalui payload JSON dari Express.js maupun pembacaan *read-only* `database/apotek.db`).
- Gunakan `suppliers.lead_time_hari` (rata-rata saat ini `2,4` hari) dan `products.stok_saat_ini` untuk menghitung `rekomendasi_beli` dan `status_prioritas` (`kritis`, `perlu_pesan`, `aman`).
- Jika data historis penjualan suatu produk belum memadai untuk model ML (misal `RandomForest` / `Ridge`), gunakan `MovingAverage_Fallback` atau acuan `stok_minimum`.

---

## 6. Pengingat Keamanan Wajib untuk Web Builder
1. **Validasi Input:** Tolak payload kosong, jumlah `<= 0`, jumlah keluar melebihi `stok_saat_ini`, serta tipe data non-numerik sebelum menyentuh database.
2. **Rate-Limiting:** Terapkan `express-rate-limit` pada `/api/auth/login` (maks. 10 permintaan/15 menit per IP) dan `/api/chatbot`.
3. **Argon2id:** Wajib gunakan `argon2` varian `argon2id` untuk seluruh proses hash dan verifikasi kata sandi.
4. **Tanpa Data Pribadi Pasien:** Jangan menambahkan kolom nama/NIK/telepon pasien demi kepatuhan **UU PDP**.
