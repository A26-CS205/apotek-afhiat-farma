# Panduan Handoff AI & Data Science (`HANDOFF_AI.md`)
**Proyek:** Apotek Afhiat Farma (`Shared/proyek-apotek-sehat-bersama/`)  
**Tujuan:** Referensi integrasi layanan prediksi pengadaan obat (ML + aturan DS) dan Chatbot GenAI Panduan Website untuk `@Web Builder` (`site/server/` & `site/src/`).

---

## 1. Ringkasan Dataset & Catatan Keterbatasan Data
1. **Dataset Bersih (dari `database/schema.sql` & `database/seed.sql`):**
   - [products_clean.csv](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/data/products_clean.csv): **62 SKU** (`PRD001`–`PRD062`), 5 SKU berstatus stok menipis (`PRD007`, `PRD018`, `PRD043`, `PRD044`, `PRD047`), 20 SKU (`PRD043`–`PRD062`) bernilai `harga_jual = 0` (`harga_belum_diisi = 1`).
   - [suppliers_clean.csv](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/data/suppliers_clean.csv): **5 supplier resmi** (`PT. IBS`, `PT. Marga`, `PT. Cahaya Sintesa`, `PT. SPM`, `PT. MSA`) dengan rata-rata `lead_time_hari = 2.4` hari.
   - [sales_real_clean.csv](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/data/sales_real_clean.csv): **21 baris penjualan riil** pada `2026-11-05` (`TRX20261105001`–`017`, total 21 unit, Rp 294.000).
   - [stock_movements_clean.csv](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/data/stock_movements_clean.csv): **20 baris stok masuk** & **9 baris stok keluar** (seluruhnya alasan `rusak`, total 11 unit rusak).
2. **Data Simulasi Pelatihan Model (`is_simulated=1`):**
   - Karena data penjualan riil baru mencakup **1 hari (`2026-11-05`)**, dibuat dataset simulasi 30 hari ([sales_simulated_30d.csv](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/data/sales_simulated_30d.csv), 1.860 baris) khusus untuk pelatihan & evaluasi model ML.
   - **Penting:** Metrik evaluasi model di bawah ini adalah hasil pada **data simulasi**, bukan performa data produksi asli. Saat histori penjualan di database riil masih `< 7` hari per SKU, API otomatis memakai `MovingAverage_Fallback`.

---

## 2. Perbandingan Model ML & Model Terpilih
Dievaluasi oleh [train_evaluate.py](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/scripts/train_evaluate.py) dengan split kronologis (`992` baris latih `2026-10-14`–`2026-10-29`, `434` baris uji `2026-10-30`–`2026-11-05`):

| Model | MAE | RMSE | R² | Keterangan |
|---|---:|---:|---:|---|
| `MovingAverage_7d_Baseline` | 1.3371 | 1.7318 | 0.0513 | Baseline rata-rata 7 hari |
| **`Ridge` (Terpilih)** | **1.3016** | **1.6687** | **0.1191** | RMSE & MAE terendah |
| `RandomForest` | 1.3298 | 1.7049 | 0.0805 | Ensemble 25 pohon regresi |

Artefak model disimpan di [best_procurement_model.json](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/models/best_procurement_model.json) dan laporan lengkap di [evaluation_report.json](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/models/evaluation_report.json).

---

## 3. Rumus Lead Time, Safety Stock & Status Prioritas
Diimplementasikan di [procurement_rules.py](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/ai-data/scripts/procurement_rules.py):
- **Safety Stock (`SS`):**  
  `SS = max(ceil(1.65 * sigma_harian * sqrt(lead_time_hari)), max(2, ceil(0.5 * stok_minimum)))`  
  *(Service level 95%, `Z = 1.65`)*
- **Reorder Point (`ROP`):**  
  `ROP = ceil(prediksi_harian * lead_time_hari + SS)`
- **Prediksi Kebutuhan & Target Stok:**  
  `prediksi_kebutuhan = prediksi_harian * (review_period_hari + lead_time_hari)` *(default `review_period_hari = 7`)*  
  `target_stok = max(stok_minimum + SS, ceil(prediksi_kebutuhan + SS))`
- **Status Prioritas (`status_prioritas`):**
  - `kritis`: `stok_saat_ini <= SS` atau `stok_saat_ini < stok_minimum` → `rekomendasi_beli = max(1, target_stok - stok_saat_ini)`
  - `perlu_pesan`: `stok_saat_ini <= ROP` → `rekomendasi_beli = max(0, target_stok - stok_saat_ini)`
  - `aman`: `stok_saat_ini > ROP` → `rekomendasi_beli = 0`

---

## 4. Kontrak REST API Python (`api/app.py`)
Base URL lokal default: `http://127.0.0.1:8000` (port dapat diatur lewat `AI_API_PORT` di `.env`).

### A. `GET /health`
Memeriksa kesiapan layanan AI.
```json
{
  "status": "ok",
  "service": "apotek-ai-api",
  "engine": "fastapi"
}
```

### B. `POST /api/ai/procurement`
Menghitung prediksi kebutuhan obat & rekomendasi pengadaan.
- **Request JSON (opsional; jika `{}` dikirim, API membaca read-only `DB_PATH` atau `data/*_clean.csv`):**
```json
{
  "products": [
    {
      "id_produk": "PRD007",
      "nama_produk": "Ambroxol Tablet",
      "stok_saat_ini": 3,
      "stok_minimum": 10
    }
  ],
  "sales_history": [
    { "tanggal": "2026-10-28", "id_produk": "PRD007", "jumlah_terjual": 3 }
  ],
  "default_lead_time_hari": 2,
  "review_period_hari": 7
}
```
- **Response JSON (`200 OK`):**
```json
{
  "status": "ok",
  "generated_at": "2026-11-16T11:49:49",
  "data_source": "clean_csv_seed",
  "active_model": "Ridge",
  "trained_on_simulated_data": true,
  "summary": {
    "total_produk": 62,
    "kritis": 5,
    "perlu_pesan": 57,
    "aman": 0
  },
  "recommendations": [
    {
      "id_produk": "PRD007",
      "nama_produk": "Ambroxol Tablet",
      "stok_saat_ini": 3,
      "stok_minimum": 10,
      "prediksi_harian": 3.22,
      "prediksi_kebutuhan": 29.01,
      "safety_stock": 5,
      "lead_time_hari": 2,
      "reorder_point": 12,
      "rekomendasi_beli": 32,
      "status_prioritas": "kritis",
      "metode_prediksi": "Ridge"
    }
  ]
}
```
*(Seluruh field pada `recommendations[]` dapat langsung disimpan oleh Express.js ke tabel `procurement_recommendations` di `database/apotek.db` sesuai `database/HANDOFF_BUILDER.md`.)*

### C. `GET /api/ai/insights`
Mengembalikan ringkasan EDA (`inventory_overview`, `low_stock_items`, `real_sales_2026_11_05`, `simulated_30d_insights`) dan `model_evaluation` untuk tampilan Dasbor Utama & halaman Rekomendasi Pengadaan.

### D. `POST /api/ai/chatbot`
Chatbot GenAI Panduan Penggunaan Website.
- **Request JSON:**
```json
{
  "question": "Bagaimana cara mencatat stok masuk dari supplier?",
  "history": []
}
```
- **Response JSON (`200 OK`):**
```json
{
  "status": "ok",
  "reply": "Untuk mencatat stok masuk: buka menu Stok Masuk -> pilih Produk dan Supplier resmi -> isi Jumlah Masuk (harus lebih dari 0), Tanggal Pencatatan, dan Tanggal Kedaluwarsa -> klik Simpan. Stok produk akan bertambah otomatis setelah transaksi tersimpan.",
  "source": "knowledge_base_fallback",
  "suggested_questions": [
    "Bagaimana cara mencatat stok masuk dari supplier?",
    "Bagaimana cara mencatat stok keluar barang rusak atau kedaluwarsa?",
    "Apa arti status kritis dan perlu pesan di Rekomendasi Pengadaan?",
    "Bagaimana cara melihat produk dengan stok menipis?"
  ]
}
```
- Jika `GENAI_API_KEY` diisi pada `.env` layanan AI, `source` bernilai `"genai_llm"`. Jika `GENAI_API_KEY` kosong atau layanan LLM gagal, otomatis memakai panduan dokumentasi (`"knowledge_base_fallback"`). Pertanyaan di luar konteks website mengembalikan pesan fallback resmi (`"out_of_scope_fallback"`).

---

## 5. Cara Menjalankan Layanan AI
Dari root repositori GitHub (`apotek-afhiat-farma/`):
1. **Mode FastAPI / Uvicorn (disarankan jika dependensi di `genai/api/requirements.txt` sudah terpasang):**
   ```bash
   pip install -r genai/api/requirements.txt
   uvicorn genai.api.app:app --host 127.0.0.1 --port 8000
   ```
2. **Mode Fallback Stdlib Python (tanpa instalasi `pip` tambahan):**
   ```bash
   python3 genai/api/app.py
   ```
3. **Menjalankan Pengujian API Otomatis:**
   ```bash
   python3 genai/scripts/test_api.py
   ```

---

## 6. Kontrak Layanan AI Resmi & Penyelarasan Branch Tim
Untuk mencegah bentrok port dan perbedaan kontrak antar-branch (temuan Audit Review-5):
1. **Layanan AI Resmi Tunggal (`Port 8000`):** `genai/api/app.py` adalah satu-satunya *gateway* REST API AI resmi yang dikonsumsi oleh backend Express (`backend/server/services/aiClient.js`) melalui 4 endpoint tetap:
   - `GET /health`
   - `POST /api/ai/procurement`
   - `GET /api/ai/insights`
   - `POST /api/ai/chatbot`
2. **Lokasi Kanonik Data, Skrip, dan Model:** `genai/api/app.py` membaca modul ML dari `machine-learning/scripts/` (`procurement_rules.py`, `train_evaluate.py`), dataset dari `machine-learning/data/`, artefak model dari `machine-learning/models/` (`best_procurement_model.json`, `evaluation_report.json`), serta database dari `backend/database/apotek.db` (mode *read-only*, otomatis fallback ke CSV jika DB belum ada).
3. **Aturan Integrasi Branch `feature/demand-forecasting-api`:**
   - Layanan di branch tersebut (`machine-learning/app/main.py` dengan endpoint `POST /api/v1/predict` berbasis CatBoost Hurdle / LightGBM Tweedie 28 hari) **tidak boleh** dijalankan terpisah sebagai pengganti port `8000` karena skema request/response-nya berbeda dengan `aiClient.js`.
   - Jika model `catboost_hurdle` / `lgbm_tweedie` dari branch tersebut digabungkan ke `main`, mesin prediksinya harus diintegrasikan sebagai opsi *predictor* di belakang `POST /api/ai/procurement` dengan format output standar `recommendations[]` (`prediksi_harian`, `prediksi_kebutuhan`, `safety_stock`, `lead_time_hari`, `reorder_point`, `rekomendasi_beli`, `status_prioritas`, `metode_prediksi`).
