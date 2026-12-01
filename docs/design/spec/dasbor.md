# Spesifikasi Layar: Dasbor Utama
- **Frame Desktop (Expanded):** `dasbor-desktop` (1280×800, sidebar `232px`)
- **Frame Desktop (Collapsed):** `dasbor-desktop-collapsed` (1280×800, rail ikon `64px`)
- **Frame Mobile:** `dasbor-mobile` (375×812)

## Struktur & Komponen
- **Navigasi (Collapsible Desktop Sidebar & Mobile Transparent Dock):**
  - *Expanded (`232px`):* Logo + teks `Apotek Afhiat Farma` (diklik langsung untuk perkecil sidebar tanpa tombol panah tambahan), *concave cutout* aktif pada item ke-1 (`Dasbor Utama`), dan profil `apt. Siti Rahmawati` terkunci di pojok kiri bawah.
  - *Collapsed (`64px`):* Rail ikon ringkas menampilkan simbol logo (diklik langsung untuk perbesar sidebar), lingkaran aktif crimson `#C51920` di dalam cekungan *concave cutout* kanan (`sidebar-cutout-bg`), 6 ikon SVG vertikal sejajar (`x: 32`), inisial avatar `SR` + ikon keluar. Panel utama (`panel-dasbor-utama`) otomatis melebar dari `1000px` menjadi `1168px` tanpa kotak pembungkus luar (*single-layer* di atas `#FAF8F5`).
  - *Mobile Dock (`351×60px`):* Dock bawah crimson `#C51920` memuat 7 ikon menu (`Dasbor`, `Produk`, `Masuk`, `Keluar`, `Riwayat`, `AI`, `Supplier`) dengan cekungan *curved notch* transparan sejati (`DOCK_NOTCH_R=26`) dan lingkaran aktif putih `44×44px` terangkat konsentris (`4px` jarak transparan) berikon crimson `#C51920`.
- **KPI Row (4 Kartu):** Total Produk Aktif (`62 SKU`), Stok Menipis (`5 Produk`), Penjualan Periode Ini (`Rp 284.000`), Rekomendasi Pengadaan AI (`6 Prioritas`). Angka netral `#1C1917` / `#C51920` tanpa angka pelangi.
- **Bento Kiri — Peringatan Stok Menipis (*Low-Stock Alert*):** Kartu/baris putih (`#FFFFFF`) dengan aksen kiri `border-l-4` merah (`#E11D48`) dan titik status 6px (`PRD018 Captopril 25 mg`, `PRD007 Ambroxol Tablet`, `PRD047 Anakonidin OBH 60 ml`, `PRD043 Polident Freshmint 60gr`).
- **Bento Kanan — Insight Penjualan (DS):** Distribusi kategori penjualan (Batuk & Flu 32%, Obat Nyeri 24%, Vitamin 20%, Obat Tekanan 24%) + produk tertinggi/terendah.
- **Bawah — Ringkasan Rekomendasi Pengadaan AI:** Tabel ringkas 3 prioritas teratas + tombol mengambang Chatbot GenAI di pojok kanan bawah.
