# Apotek Afhiat Farma — Demand Forecasting API

Layanan *Machine Learning* berbasis **FastAPI** untuk memprediksi permintaan obat harian selama **3 hari ke depan ($H+1$ s.d. $H+3$)** pada **Apotek Afhiat Farma**. Sistem ini dirancang khusus untuk menangani karakteristik data penjualan apotek yang bersifat *intermittent* (didominasi hari tanpa transaksi) serta menghasilkan rekomendasi kuantitas pengadaan stok (*restock*) yang terkalibrasi.

---

## 1. Karakteristik Data yang Digunakan

Dataset utama (`Fitur_v1_Campuran.csv`) merepresentasikan dinamika operasional ritel farmasi skala UMKM yang memiliki empat karakteristik utama:

1. **Kombinasi Data Sintetis & Operasional Aktual (*Hybrid Dataset*):**
   Data mencakup rentang **1 Desember 2025 – 27 November 2026** (362 hari kalender) yang memadukan **data sintetis** (untuk menangkap variasi musiman jangka panjang dan sebaran kategori obat) dengan **data transaksi aktual Apotek Afhiat Farma** mulai pertengahan September hingga akhir November 2026.
2. **Pola Permintaan *Intermittent* & *Zero-Inflated*:**
   Sebagian besar SKU obat tidak terjual setiap hari. Matriks transaksi harian didominasi oleh angka penjualan nol (`penjualan_harian = 0`), diselingi transaksi bervolume kecil hingga menengah secara sporadis. Kondisi ini membuat model regresi tunggal konvensional cenderung bias ke arah nol.
3. **Variasi Pergerakan Antar-SKU (*Fast-Moving* vs. *Slow-Moving*):**
   Terdapat perbedaan perilaku yang kontras antar-produk—mulai dari obat *fast-moving* (seperti analgetik dan antipiretik harian), obat musiman yang mengalami lonjakan mendadak (*trending spike*), hingga *dead-stock* yang tidak bergerak selama berminggu-minggu.
4. **Ketergantungan Jendela Historis & Efek Kalender:**
   Permintaan harian dipengaruhi oleh ritme mingguan (hari kerja vs. akhir pekan), siklus tanggal gajian (`tanggal >= 25` atau `<= 5`), serta kepadatan transaksi dalam 7, 14, dan 28 hari terakhir.

---

## 2. Strategi Pembagian Dataset (*Custom Chronological Date Split*)

Alih-alih menggunakan kolom `split` bawaan pada file mentah (`Fitur_v1_Campuran.csv`) maupun pembagian acak (*random split*), pemodelan menerapkan **pembagian kronologis berbasis rentang tanggal** untuk memisahkan periode *warmup*, data sintetis, masa transisi pencatatan, dan data operasional aktual apotek tanpa kebocoran data masa depan (*data leakage*):

| Tahap / Partisi | Rentang Tanggal | Durasi | Keterangan & Perlakuan Data |
| :--- | :--- | :---: | :--- |
| **1. Warmup** | `1 Des 2025 – 28 Des 2025` | 28 Hari | **Dibuang (`fitur_lengkap = 0`):** Masa inisialisasi agar seluruh fitur jendela historis (`lag_28`, `rm_28`, `rstd_28`) terisi penuh. |
| **2. Train Tahap 1** | `29 Des 2025 – 13 Sep 2026` | 259 Hari | **Data Latih (Sintetis):** Membentuk pola musiman tahunan dan distribusi dasar permintaan lintas SKU. |
| **3. Masa Transisi (*Ramp-up*)** | `14 Sep 2026 – 20 Sep 2026` | 7 Hari | **Dilewati (*Purged*):** Masa adaptasi awal pencatatan sistem aktual apotek diabaikan agar tidak mengotori bobot pelatihan. |
| **4. Train Tahap 2** | `21 Sep 2026 – 25 Okt 2026` | 35 Hari | **Data Latih (Aktual Stabil):** Menyelaraskan model dengan pola transaksi riil apotek setelah sistem stabil. |
| **5. Validation (*Val Set*)** | `26 Okt 2026 – 10 Nov 2026` | 16 Hari | **Evaluasi & Kalibrasi:** Data aktual murni untuk seleksi eksperimen, pencarian *threshold*, dan kalkulasi faktor kalibrasi (`1.3652`). |
| **6. Test (*Holdout Set*)** | `11 Nov 2026 – 27 Nov 2026` | 17 Hari | **Pengujian Akhir:** Data aktual murni yang dikunci untuk mengukur performa generalisasi akhir model. |

---

## 3. Arsitektur Fitur Model

Pipeline API memproses riwayat penjualan harian selama **28 hari terakhir** dan mengekstrak **26 fitur** secara otomatis (`app/feature_builder.py`):

- **Fitur Kategorikal (3):** `id_obat`, `kategori`, `satuan`
- **Atribut Produk (2):** `harga_jual`, `isi_per_box`
- **Fitur Historis & Lag (6):** `lag_1`, `lag_2`, `lag_3`, `lag_7`, `lag_14`, `lag_28`
- **Statistik Rolling & Sparsitas (10):** `rm_7`, `rm_14`, `rm_28`, `rstd_28`, `hari_jual_7`, `hari_jual_14`, `hari_jual_28`, `rata_qty_jual_28`, `rm_hari_sama_4`, `hari_sejak_jual`
- **Fitur Kalender & Horizon (5):** `horizon`, `target_hari_minggu`, `target_akhir_pekan`, `target_tgl_bulan`, `target_periode_gajian`

---

## 4. Hasil Evaluasi & Perbandingan Model

Evaluasi dilakukan pada dua kandidat model terbaik dari tahap eksperimen: **`CB_Hurdle_Weighted_w0.05`** (model utama) dan **`LGBM_TwoStage_FineTune`** (model pembanding).

### A. Perbandingan Kapabilitas & Arsitektur

| Kriteria Evaluasi | `CB_Hurdle_Weighted_w0.05` (Model Utama) | `LGBM_TwoStage_FineTune` (Pembanding) |
| :--- | :--- | :--- |
| **Identifier API (`model_type`)** | `catboost_hurdle` (Default) | `lgbm_tweedie` |
| **Mekanisme Prediksi** | **Two-Stage Hurdle Terpisah:** Klasifikasi probabilitas laku ($\hat{p}$) $\times$ Regresi volume bersyarat ($\hat{q} \ge 1$) | **Single-Output Booster:** Estimasi ekspektasi permintaan langsung dalam satu model |
| **Artefak Model** | `cb_hurdle_clf.cbm` + `cb_hurdle_reg.cbm` | `lgbm_tweedie.txt` |
| **Faktor Kalibrasi Volume** | **`1.3652`** (dikalkulasi dari set validasi) | **`1.4325`** (dikalkulasi dari set validasi) |
| **Indikator Peluang Harian** | **Tersedia** (`sale_probability` & `likely_to_sell` pada ambang `0.35`) | **Tidak tersedia** (`null`) |
| **Penanganan SKU / Kategori Baru** | Aman dengan sanitasi fallback `"UNKNOWN"` & *Ordered Target Statistics* | Aman dengan konversi `category` pandas |

### B. Uji Perilaku Prediksi pada Skenario Pola Penjualan Apotek (Total 3 Hari Terkalibrasi)

Pengujian *head-to-head* dilakukan pada berbagai skenario riwayat penjualan 28 hari untuk mengukur bagaimana kedua model merespons perubahan ritme transaksi:

| Skenario Pola Penjualan (28 Hari) | `CB_Hurdle_Weighted_w0.05` (Raw $\rightarrow$ Calibrated) | `LGBM_TwoStage_FineTune` (Raw $\rightarrow$ Calibrated) | Kesimpulan Perilaku |
| :--- | :---: | :---: | :--- |
| **1. Fast-Moving**<br>*(Laku stabil 4–6 unit/hari)* | `1.8024` $\rightarrow$ **`2.4605`** | `0.3297` $\rightarrow$ `0.4722` | CatBoost merespons volume tinggi **5,21× lebih besar**; LightGBM tertahan di bawah 0,5 unit. |
| **2. Intermittent (SKU Baru)**<br>*(Laku 1–2 unit tiap 4–5 hari)* | `0.7174` $\rightarrow$ **`0.9793`** | `0.3008` $\rightarrow$ `0.4308` | CatBoost memproyeksikan ~1 unit dalam 3 hari sesuai ritme historisnya. |
| **3. Intermittent (SKU Terdaftar `PRD001`)**<br>*(Laku 1–2 unit tiap 4–5 hari)* | `1.6270` $\rightarrow$ **`2.2212`** | — | Memanfaatkan memori historis spesifik SKU untuk menjaga ketersediaan stok. |
| **4. Trending Spike**<br>*(Nol di 3 minggu awal, naik 1–5 unit di minggu ke-4)* | `1.1843` $\rightarrow$ **`1.6168`** | `0.2992` $\rightarrow$ `0.4285` | CatBoost menaikkan prediksi **+65%** dibanding pola *intermittent* biasa; LightGBM justru turun. |
| **5. Dead-Stock**<br>*(0 penjualan selama 28 hari)* | `0.2635` $\rightarrow$ **`0.3598`** | `0.1886` $\rightarrow$ `0.2702` | Keduanya tetap rendah ($< 0.5$) sehingga tidak memicu rekomendasi *restock* palsu. |

### C. Ringkasan Alasan Pemilihan `CB_Hurdle_Weighted_w0.05`

1. **Mencegah Risiko Kekosongan Stok (*Under-Forecasting*):**
   Model tunggal seperti `LGBM_TwoStage_FineTune` cenderung mengalami *smoothing* ekstrem akibat dominasi transaksi nol (seluruh prediksi berada di rentang `0.27–0.47` unit meski obat terjual 4–6 unit/hari). Pemisahan klasifikasi dan regresi bersyarat ($\hat{q} \ge 1$) pada **CatBoost Hurdle** menjaga skala prediksi tetap proporsional.
2. **Responsif terhadap Lonjakan Permintaan (*Trending Spike*):**
   Saat permintaan mulai meningkat pada 7 hari terakhir, `CB_Hurdle_Weighted_w0.05` langsung menaikkan estimasi 3 hari menjadi **`1.6168` unit**, membantu apoteker melakukan pengadaan lebih cepat sebelum stok habis.
3. **Kalibrasi Volume Terukur (`1.3652`):**
   Faktor kalibrasi berbasis set validasi mengoreksi penyusutan ekspektasi matematis ($\hat{p} \times \hat{q}$), menghasilkan akumulasi `total_3day_calibrated_demand` yang siap dipakai untuk perhitungan stok minimum.
4. **Transparansi Keputusan bagi Pengguna Website:**
   Menyediakan metrik **`sale_probability`** dan indikator **`likely_to_sell`** (*threshold* `0.35`) sehingga staf apotek dapat membedakan obat dengan peluang laku harian tinggi dari obat cadangan berkala.

---

## 5. Struktur Direktori Proyek

```text
afhiat_farma_api/
├── app/
│   ├── main.py              # Entrypoint FastAPI, endpoint /health & /api/v1/predict, error handling
│   ├── schemas.py           # Validasi input/output Pydantic
│   ├── feature_builder.py   # Ekstraksi 26 fitur lag, rolling, dan kalender dari histori 28 hari
│   └── model_loader.py      # Pemuatan artefak model CatBoost, LightGBM, dan metadata
├── artifacts_afhiat_farma/
│   ├── cb_hurdle_clf.cbm    # Model CatBoost Stage 1 (Klasifikasi kejadian penjualan)
│   ├── cb_hurdle_reg.cbm    # Model CatBoost Stage 2 (Regresi kuantitas penjualan)
│   ├── lgbm_tweedie.txt     # Model pembanding LightGBM
│   └── model_metadata.json  # Konfigurasi fitur, kategori, horizon, dan threshold
├── notebooks/               # Notebook eksperimen, pelatihan, dan evaluasi model
├── tests/
│   └── test_predict.py      # Pengujian otomatis endpoint, kalibrasi, dan validasi input
├── requirements.txt         # Daftar dependensi Python
└── README.md                # Dokumentasi proyek dan perbandingan model
```

---

## 6. Cara Menjalankan & Menguji Layanan Secara Lokal

1. **Aktifkan Virtual Environment & Instal Dependensi:**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Jalankan Pengujian Otomatis (`pytest`):**
   ```bash
   python -m pytest tests/ -v
   ```

3. **Jalankan Server API (`uvicorn`):**
   ```bash
   python -m uvicorn app.main:app --reload
   ```
   - Dokumentasi interaktif (Swagger UI): `http://127.0.0.1:8000/docs`
   - Cek status model & kalibrasi: `http://127.0.0.1:8000/health`