# Spesifikasi Layar: Rekomendasi Pengadaan Obat (AI)
- **Frame Desktop:** `pengadaan-desktop` (1280×800)
- **Frame Mobile:** `pengadaan-mobile` (375×812)

## Struktur & Komponen
- **Header:** Info koneksi REST API Python (FastAPI/Flask) & model terbaik (`Random Forest MAE 1,24` vs `Ridge MAE 1,58`) + tombol `Perbarui Prediksi AI` (`#C51920`).
- **3 Kartu KPI & Formula Strip:** `Perlu Segera Dipesan (6 Produk)`, `Total Estimasi Pembelian (103 Unit)`, `Rata-rata Lead Time (2,4 Hari)`, disertai transparansi rumus: `(Prediksi AI 14 Hari + Safety Stock) − Stok Kini` (fallback: Moving Average / Stok Minimum).
- **Tabel Prioritas Pengadaan:** Kolom `IDProduk`, `NamaProduk`, `Stok Kini`, `Prediksi 14H`, `Safety Stock`, `Lead Time`, `Saran Beli`, `Supplier`, `Prioritas` (`border-l-4` merah untuk Tinggi, amber untuk Sedang, netral untuk Normal + dot 6px).
