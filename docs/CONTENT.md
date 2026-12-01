# Panduan Konten & Data Realistis (CONTENT.md)
## Proyek: Apotek Afhiat Farma (Capstone Asah 2026 — A26-CS205)

Seluruh data di bawah ini bersumber langsung dari **4 tabel Dataset Apotek Afhiat Farma** (`Produk`, `Penjualan`, `Stok Masuk`, `Stok Keluar`) untuk memastikan aplikasi menampilkan data nyata yang relevan sejak awal, serta dilengkapi placeholder yang dapat diubah `[PLACEHOLDER-EDITABLE]` untuk profil apotek.

> **ATURAN ANTI-AI SLOP & IKON:**
> Dilarang menggunakan emoji mentah di tombol, tabel, kartu, maupun pesan. Gunakan ikon SVG garis monokrom 1.5px (`lucide-react` / `react-icons`), seperti `LuLayoutDashboard`, `LuPackage`, `LuArrowDownToLine`, `LuArrowUpFromLine`, `LuHistory`, `LuSparkles`, `LuTruck`, `LuMessageSquare`, `LuLogOut`, `LuSearch`, `LuPlus`, `LuAlertTriangle`.

---

### 1. Profil Apotek & Akses Pengguna
- **Nama Apotek:** Apotek Afhiat Farma
- **Alamat:** [PLACEHOLDER-EDITABLE: Jl. Kesehatan Raya No. 45, Area Permukiman]
- **Akun Pengelola Demo:**
  - `ADM-01` / `pengelola` — **apt. Siti Rahmawati** (Pemilik / Apoteker Penanggung Jawab)
  - `STF-01` / `staf` — **Rian Hidayat** (Pengelola Operasional & Stok)

---

### 2. Daftar Menu Navigasi Utama (Sidebar)
1. **Dasbor Utama** (`LuLayoutDashboard`) — Ringkasan stok terkini, *low-stock alert*, *insight* penjualan, dan ringkasan rekomendasi pengadaan.
2. **Data Produk** (`LuPackage`) — Master katalog obat (`IDProduk`, `NamaProduk`, `Kategori`, `Satuan`, `HargaJual`, stok terkini & batas minimum).
3. **Stok Masuk** (`LuArrowDownToLine`) — Form pencatatan barang datang dari supplier & tanggal kedaluwarsa.
4. **Stok Keluar** (`LuArrowUpFromLine`) — Form pencatatan barang keluar berdasarkan alasan (`penjualan`, `kedaluwarsa`, `rusak`, `penyesuaian stok`).
5. **Riwayat Stok & Penjualan** (`LuHistory`) — Log gabungan riwayat stok masuk, stok keluar, dan transaksi penjualan.
6. **Rekomendasi Pengadaan** (`LuSparkles`) — Hasil prediksi kebutuhan obat dari Model AI + perhitungan *lead time* & *safety stock*.
7. **Data Supplier** (`LuTruck`) — Manajemen daftar pemasok/PBF (fitur tambahan).
8. **Chatbot Panduan** (`LuMessageSquare`, tombol mengambang / panel samping) — Asisten GenAI untuk tanya-jawab cara penggunaan website.

---

### 3. Data Master Produk (Dari Sheet `Produk`)
Contoh data riil dari dataset (`PRD001`–`PRD021` + produk transaksi & stok):
| IDProduk | NamaProduk | Kategori | Satuan | HargaJual (Rp) |
|---|---|---|---|---|
| `PRD001` | Amlodipin 5mg | Obat Tekanan | Strip | 5.000 |
| `PRD002` | Amlodipin 10 mg | Obat Tekanan | Strip | 10.000 |
| `PRD003` | Acetylcystein | Obat Batuk Berdahak | Strip | 15.000 |
| `PRD004` | Aciclovir 200 mg | Anti Virus | Strip | 8.000 |
| `PRD005` | Allopurinol 100 mg | Obat Asam Urat | Strip | 3.000 |
| `PRD006` | Allopurinol 300 mg | Obat Asam Urat | Strip | 7.000 |
| `PRD007` | Ambroxol Tablet | Obat Batuk Berdahak | Strip | 3.000 |
| `PRD008` | Antalgin Tablet | Obat Nyeri | Strip | 5.000 |
| `PRD009` | Asam Mefenamat | Obat Nyeri | Strip | 5.000 |
| `PRD010` | Aspilets | Obat Pengencer Darah | Strip | 8.000 |
| `PRD011` | Atorvastatin 10 mg | Obat Kolestrol | Strip | 27.000 |
| `PRD012` | Atorvastatin 20 mg | Obat Kolestrol | Strip | 20.000 |
| `PRD013` | Betahistine Maleate | Obat Vertigo | Strip | 8.000 |
| `PRD014` | Bisoprolol 5 mg | Obat Tekanan | Strip | 10.000 |
| `PRD015` | Candesartan 8 mg (dexa) | Obat Tekanan | Strip | 15.000 |
| `PRD016` | Candesartan 8 mg (HJ) | Obat Tekanan | Strip | 25.000 |
| `PRD017` | Candesartan 16mg (HJ) | Obat Tekanan | Strip | 50.000 |
| `PRD018` | Captopril 25 mg | Obat Tekanan | Strip | 2.000 |
| `PRD019` | Captopril 50 mg | Obat Tekanan | Strip | 3.000 |
| `PRD020` | CarbidU 0,5mg | Obat Radang | Strip | 3.000 |
| `PRD021` | CarbidU 0,75 mg | Obat Radang | Strip | 5.000 |

---

### 4. Data Riwayat Penjualan (Dari Sheet `Penjualan` — `05/11/2026`)
| Tanggal | IDTransaksi | IDProduk | NamaProduk | JumlahTerjual | Satuan | HargaSatuan | TotalPenjualan |
|---|---|---|---|---|---|---|---|
| 05/11/2026 | `TRX20261105001` | `PRD022` | entrostop tab | 1 | strip | 10.000 | 10.000 |
| 05/11/2026 | `TRX20261105002` | `PRD023` | kassa steril | 1 | box | 10.000 | 10.000 |
| 05/11/2026 | `TRX20261105003` | `PRD024` | my baby telon hijau 60 ml | 1 | btl | 18.000 | 18.000 |
| 05/11/2026 | `TRX20261105004` | `PRD025` | sangobion | 1 | strip | 26.000 | 26.000 |
| 05/11/2026 | `TRX20261105005` | `PRD026` | neo rheumacyl | 1 | strip | 6.000 | 6.000 |
| 05/11/2026 | `TRX20261105006` | `PRD027` | Paramex tab | 1 | strip | 3.000 | 3.000 |
| 05/11/2026 | `TRX20261105007` | `PRD028` | minyak GPU 30 ml | 1 | btl | 11.000 | 11.000 |
| 05/11/2026 | `TRX20261105007` | `PRD029` | freshcare smash strong | 1 | pcs | 15.000 | 15.000 |
| 05/11/2026 | `TRX20261105008` | `PRD030` | OBH Combi menthol | 1 | btl | 20.000 | 20.000 |
| 05/11/2026 | `TRX20261105008` | `PRD031` | Antangin cair | 1 | bks | 4.000 | 4.000 |
| 05/11/2026 | `TRX20261105008` | `PRD032` | Hufagriph Bp hijau | 1 | btl | 22.000 | 22.000 |
| 05/11/2026 | `TRX20261105009` | `PRD033` | tespek (andalan) | 1 | pcs | 5.000 | 5.000 |
| 05/11/2026 | `TRX20261105010` | `PRD034` | vitacimin | 1 | strip | 2.000 | 2.000 |
| 05/11/2026 | `TRX20261105011` | `PRD035` | counterpain 15 gr | 1 | tube | 31.000 | 31.000 |
| 05/11/2026 | `TRX20261105012` | `PRD036` | salonpas hot | 1 | bks | 8.000 | 8.000 |
| 05/11/2026 | `TRX20261105013` | `PRD037` | sanmol syr | 1 | btl | 23.000 | 23.000 |
| 05/11/2026 | `TRX20261105014` | `PRD038` | vitamin c 1000+collagen | 1 | box | 10.000 | 10.000 |
| 05/11/2026 | `TRX20261105015` | `PRD039` | tespek (Compact) | 1 | pcs | 27.000 | 27.000 |
| 05/11/2026 | `TRX20261105015` | `PRD040` | tespek (andalan) | 1 | pcs | 5.000 | 5.000 |
| 05/11/2026 | `TRX20261105016` | `PRD041` | sarung tangan | 1 | pasang | 2.000 | 2.000 |
| 05/11/2026 | `TRX20261105017` | `PRD042` | OBH Combi menthol 100 ml | 1 | btl | 27.000 | 27.000 |

---

### 5. Data Stok Masuk & Supplier (Dari Sheet `Stok Masuk` — `04–05/11/2026`)
Daftar Supplier Resmi di Dataset:
- `PT. IBS`
- `PT. Marga`
- `PT. Cahaya Sintesa`
- `PT. SPM`
- `PT. MSA`

Contoh baris stok masuk (`PRD043`–`PRD062`):
- `04/11/2026` | `PT. IBS` | `PRD043` | `Polident Freshmint 60gr` | `2 tube` | ED `15/08/2028`
- `04/11/2026` | `PT. IBS` | `PRD044` | `dexteem plus` | `1 box` | ED `16/08/2028`
- `04/11/2026` | `PT. Marga` | `PRD047` | `Anakonidin OBH 60 ml` | `6 btl` | ED `19/08/2028`
- `05/11/2026` | `PT. Cahaya Sintesa` | `PRD051` | `Hansaplast Roll 1,25 cm` | `10 pcs` | ED `23/08/2028`
- `05/11/2026` | `PT. SPM` | `PRD055` | `Sarung tangan nitrile` | `1 box` | ED `27/08/2028`
- `05/11/2026` | `PT. MSA` | `PRD056` | `Sucralfate syr` | `4 btl` | ED `28/08/2028`
- `05/11/2026` | `PT. MSA` | `PRD062` | `zymuno 200 ml` | `1 btl` | ED `03/09/2028`

---

### 6. Data Stok Keluar (Dari Sheet `Stok Keluar` — `05–10/11/2026`)
Contoh baris stok keluar (`PRD043`–`PRD051`):
- `05/11/2026` | `PRD043` | `Polident Freshmint 60gr` | `1 tube` | ED `15/08/2028` | `Barang rusak - kemasan penyok`
- `05/11/2026` | `PRD044` | `dexteem plus` | `1 box` | ED `20/10/2028` | `Barang rusak - kemasan sobek`
- `08/11/2026` | `PRD045` | `kaditic tab` | `1 box` | ED `12/09/2028` | `Barang rusak - kemasan basah`
- `09/11/2026` | `PRD046` | `betason-n` | `1 tube` | ED `25/11/2028` | `Barang rusak - segel kemasan terbuka`
- `10/11/2026` | `PRD047` | `Anakonidin OBH 60 ml` | `2 btl` | ED `10/07/2028` | `Barang rusak - botol bocor`
- `10/11/2026` | `PRD051` | `Hansaplast Roll 1,25 cm` | `2 pcs` | ED `14/09/2028` | `Barang rusak - kondisi produk tidak layak jual`

---

### 7. Naskah Chatbot GenAI (Panduan Penggunaan Website)
- **Sapaan Awal:** "Halo! Saya asisten panduan Apotek Afhiat Farma. Tanyakan cara mencatat stok masuk/keluar, membaca status stok menipis, atau cara melihat rekomendasi pengadaan obat."
- **Fallback jika layanan GenAI gagal / di luar konteks:** "Maaf, layanan asisten sedang tidak tersedia atau pertanyaan di luar panduan sistem. Silakan buka halaman Panduan Penggunaan atau hubungi tim pengelola."
