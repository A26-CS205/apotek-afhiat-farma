# Apotek Afhiat Farma — Demand Forecasting API

Layanan *Machine Learning* berbasis **FastAPI** untuk memprediksi permintaan obat harian selama **3 hari ke depan ($H+1$ s.d. $H+3$)** pada **Apotek Afhiat Farma**. Sistem ini dirancang khusus untuk menangani karakteristik data penjualan apotek yang bersifat *intermittent* (banyak hari dengan penjualan nol) serta menyediakan rekomendasi kuantitas pengadaan stok (*restock*) yang terkalibrasi.

---

## 1. Ringkasan Arsitektur & Fitur Model

Pipeline prediksi memproses riwayat penjualan harian selama **28 hari terakhir** dan mengekstrak **26 fitur** secara otomatis (`app/feature_builder.py`):

* **Fitur Kategorikal (3):** `id_obat`, `kategori`, `satuan`
* **Atribut Produk (2):** `harga_jual`, `isi_per_box`
* **Fitur Historis & Lag (6):** `lag_1`, `lag_2`, `lag_3`, `lag_7`, `lag_14`, `lag_28`
* **Statistik Rolling & Sparsitas (10):** `rm_7`, `rm_14`, `rm_28`, `rstd_28`, `hari_jual_7`, `hari_jual_14`, `hari_jual_28`, `rata_qty_jual_28`, `rm_hari_sama_4`, `hari_sejak_jual`
* **Fitur Kalender & Horizon (5):** `horizon`, `target_hari_minggu`, `target_akhir_pekan`, `target_tgl_bulan`, `target_periode_gajian`

---

## 2. Perbandingan Model (`CatBoost Hurdle` vs. `LightGBM`)

Evaluasi dilakukan pada dua kandidat model terbaik dari tahap eksperimen: **`CB_Hurdle_Weighted_w0.05`** (model utama) dan **`LGBM_TwoStage_FineTune`** (model pembanding).

### A. Perbandingan Arsitektur & Kemampuan Teknis

| Aspek Evaluasi | `CB_Hurdle_Weighted_w0.05` (Model Utama) | `LGBM_TwoStage_FineTune` (Pembanding) |
| :--- | :--- | :--- |
| **Identifier API (`model_type`)** | `catboost_hurdle` (Default) | `lgbm_tweedie` |
| **Arsitektur Prediksi** | **Two-Stage Hurdle Terpisah:** Klasifikasi probabilitas laku ($\hat{p}$) $\times$ Regresi volume bersyarat ($\hat{q} \ge 1$) | **Single-Output Booster:** Estimasi ekspektasi permintaan langsung dalam satu model |
| **Artefak Model** | `cb_hurdle_clf.cbm` + `cb_hurdle_reg.cbm` | `lgbm_tweedie.txt` |
| **Faktor Kalibrasi Volume** | **`1.3652`** (dikalkulasi dari set validasi) | **`1.4325`** (dikalkulasi dari set validasi) |
| **Output Probabilitas Harian** | **Tersedia** (`sale_probability` & `likely_to_sell` dengan ambang `0.35`) | **Tidak tersedia** (`null`) |
| **Penanganan Fitur Kategorikal** | *Native Ordered Target Statistics* pada `id_obat`, `kategori`, dan `satuan` | *Categorical Split* standar LightGBM |
| **Ketahanan Kategori/SKU Baru** | Aman dengan sanitasi fallback `"UNKNOWN"` | Aman dengan konversi `category` pandas |

### B. Uji Perilaku Prediksi pada 4 Pola Penjualan Apotek (Total 3 Hari Terkalibrasi)

Pengujian *head-to-head* dilakukan pada empat skenario karakteristik penjualan 28 hari untuk mengukur sensitivitas model terhadap perubahan tren dan volume:

| Skenario Pola Penjualan (28 Hari) | `CB_Hurdle_Weighted_w0.05` (Raw $\rightarrow$ Calibrated) | `LGBM_TwoStage_FineTune` (Raw $\rightarrow$ Calibrated) | Analisis Perilaku |
| :--- | :---: | :---: | :--- |
| **1. Fast-Moving**<br>*(Laku stabil 4–6 unit/hari)* | `1.8024` $\rightarrow$ **`2.4605`** | `0.3297` $\rightarrow$ `0.4722` | CatBoost merespons volume tinggi **5,21× lebih besar**; LightGBM tetap tertekan di bawah 0,5 unit. |
| **2. Intermittent (SKU Baru)**<br>*(Laku 1–2 unit tiap 4–5 hari)* | `0.7174` $\rightarrow$ **`0.9793`** | `0.3008` $\rightarrow$ `0.4308` | CatBoost memproyeksikan ~1 unit dalam 3 hari sesuai pola historisnya. |
| **3. Intermittent (SKU Terdaftar `PRD001`)**<br>*(Laku 1–2 unit tiap 4–5 hari)* | `1.6270` $\rightarrow$ **`2.2212`** | — | Memanfaatkan memori historis spesifik SKU untuk mencegah kehabisan stok. |
| **4. Trending Spike**<br>*(Nol di 3 minggu awal, naik 1–5 unit di minggu ke-4)* | `1.1843` $\rightarrow$ **`1.6168`** | `0.2992` $\rightarrow$ `0.4285` | CatBoost menaikkan prediksi **+65%** dibanding pola *intermittent* biasa; LightGBM justru turun. |
| **5. Dead-Stock**<br>*(0 penjualan selama 28 hari)* | `0.2635` $\rightarrow$ **`0.3598`** | `0.1886` $\rightarrow$ `0.2702` | Keduanya tetap rendah ($< 0.5$) sehingga tidak memicu rekomendasi *restock* palsu. |

---

## 3. Alasan Pemilihan `CB_Hurdle_Weighted_w0.05` sebagai Model Utama

Berdasarkan analisis kuantitatif dan kebutuhan operasional **Apotek Afhiat Farma**, **`CB_Hurdle_Weighted_w0.05`** ditetapkan sebagai model default produksi karena empat alasan utama:

1. **Mencegah Risiko Kekosongan Stok (*Under-Forecasting*):**
   Pada dataset apotek yang didominasi angka nol, model regresi tunggal seperti `LGBM_TwoStage_FineTune` cenderung mengalami *smoothing* ekstrem (seluruh prediksinya terjebak pada rentang `0.27–0.47` unit meskipun obat terjual 4–6 unit per hari). Sebaliknya, pemisahan tahap klasifikasi dan regresi bersyarat ($\hat{q} \ge 1$) pada **CatBoost Hurdle** menjaga skala volume prediksi tetap realistis ketika terjadi permintaan.
2. **Responsif terhadap Lonjakan Tren Jangka Pendek (*Trending Spike*):**
   Ketika sebuah obat mulai mengalami peningkatan permintaan pada 7 hari terakhir, `CB_Hurdle_Weighted_w0.05` langsung menyesuaikan prediksi 3 hari ke depannya menjadi **`1.6168` unit** (naik signifikan dari `0.9793`), sehingga apoteker dapat melakukan pengadaan lebih cepat sebelum stok habis.
3. **Kalibrasi Volume Terukur (`1.3652`):**
   Penerapan faktor kalibrasi berbasis set validasi mengoreksi bias penyusutan ekspektasi matematis ($\hat{p} \times \hat{q}$), menghasilkan akumulasi `total_3day_calibrated_demand` yang akurat untuk perhitungan target stok minimum.
4. **Transparansi Keputusan bagi Pengguna Website:**
   Selain angka estimasi jumlah barang, arsitektur Hurdle menyediakan metrik **`sale_probability`** dan indikator **`likely_to_sell`** (dengan *threshold* terkalibrasi `0.35`), yang membantu staf apotek membedakan obat dengan peluang laku harian tinggi dari obat yang hanya perlu distok sebagai cadangan berkala.

---

## 4. Struktur Direktori Proyek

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

## 5. Cara Menjalankan & Menguji Layanan Secara Lokal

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
   * Dokumentasi interaktif (Swagger UI): `http://127.0.0.1:8000/docs`
   * Cek status model & kalibrasi: `http://127.0.0.1:8000/health`