# Persetujuan Desain (Design Approval) — Apotek Afhiat Farma (Asah 2026 A26-CS205)

- **Tanggal Persetujuan**: 2026-11-20 (Revisi Palet Warna Opsi A disetujui Ega: 2026-11-30)
- **Disetujui oleh**: Ega (Pengguna)
- **Status**: APPROVED (Disetujui Final — Palet Warna Opsi A: Putih Gading Hangat + Merah Crimson Cerah)

---

## 1. Daftar Frame yang Disetujui (23 Frame: 11 Desktop 1280×800 & 12 Mobile 375×812)

1. **Login Pengelola Apotek**
   - `login-desktop` (1280×800) & `login-mobile` (375×812) — Login satu pintu (`ADM-01` / `STF-01`) dengan logo resmi penuh (`logo-afhiat-farma-full.png`).
2. **Dasbor Utama (Sidebar Desktop & Mobile Dock)**
   - `dasbor-desktop` (1280×800, sidebar *expanded* `232px`, logo simbol merah terpasang, lekukan konkaf radius `24px` & `28px`, bulatan crimson `#C51920` aktif di `x = 20px`), `dasbor-desktop-collapsed` (1280×800, *icon-only rail* `64px` dengan cekungan konkaf kanan dan bulatan aktif di `x = 10px`; toggle buka-tutup via klik langsung pada logo tanpa tombol panah melayang), & `dasbor-mobile` (375×812, dock bawah crimson `#C51920` `351×60px` 7-ikon dengan cekungan *curved notch* transparan dan bulatan aktif putih terangkat konsentris) — Ringkasan stok terkini (`62 SKU`), *low-stock alert* (`border-l-4` merah `#E11D48` + titik status 6px), *insight* penjualan, ringkasan rekomendasi pengadaan AI, dan tombol FAB Chatbot (`MessageCircleMore`).
3. **Data Produk (`PRD001`–`PRD062`, CRUD)**
   - `produk-desktop` (1280×800) & `produk-mobile` (375×812) — Katalog produk satu lapis tanpa kotak pembungkus luar, pencarian + dropdown kategori `Semua Kategori (62)` (`rounded-md 8px`), status dot 6px, kartu vertikal di mobile, serta aksi Edit/Hapus.
4. **Pencatatan Stok Masuk & Modal Input**
   - `stok-masuk-desktop` (1280×800), `modal-stok-masuk-desktop` (1280×800), `stok-masuk-mobile` (375×812), & `modal-stok-masuk-mobile` (375×812) — Penerimaan dari supplier (`PT. IBS`–`PT. MSA`), validasi `> 0`, simulasi stok otomatis, dan log penerimaan riil dataset.
5. **Pencatatan Stok Keluar & Modal Input**
   - `stok-keluar-desktop` (1280×800), `modal-stok-keluar-desktop` (1280×800), `stok-keluar-mobile` (375×812), & `modal-stok-keluar-mobile` (375×812) — Pengeluaran dengan opsi alasan (`Penjualan`, `Kedaluwarsa`, `Rusak`, `Penyesuaian`), validasi stok tersedia, dan log pengeluaran riil.
6. **Riwayat Stok & Penjualan (`TRX...`)**
   - `riwayat-desktop` (1280×800) & `riwayat-mobile` (375×812) — Log gabungan transaksi penjualan (`TRX20261105001`–`017`), stok masuk, dan stok keluar dengan dropdown aktivitas `Semua Aktivitas (50)` (`rounded-md 8px`), kartu vertikal di mobile, serta tanpa kotak pembungkus luar.
7. **Rekomendasi Pengadaan Obat (AI)**
   - `pengadaan-desktop` (1280×800) & `pengadaan-mobile` (375×812) — Hasil prediksi model AI Python (`Random Forest` vs `Ridge`), formula *safety stock* & *lead time* supplier, serta prioritas `border-l-4` + titik status 6px.
8. **Data Supplier (Fitur Tambahan)**
   - `supplier-desktop` (1280×800) & `supplier-mobile` (375×812) — CRUD 5 pemasok resmi (`PT. IBS`, `PT. Marga`, `PT. Cahaya Sintesa`, `PT. SPM`, `PT. MSA`) beserta *lead time*.
9. **Widget/Panel Chatbot GenAI Panduan Website**
   - `chatbot-desktop` (1280×800) & `chatbot-mobile` (375×812) — Tombol mengambang & header menggunakan ikon gelembung bulat bertitik tiga (`MessageCircleMore`, `48×48px` FAB desktop / `44×44px` FAB mobile / `20×20px` header), panel mengambang desktop `396×536px` & *bottom drawer* mobile berisi sapaan resmi, contoh tanya-jawab panduan fitur, dan tombol saran cepat.

---

## 2. Lokasi Berkas Deliverables & Spesifikasi

- **Berkas Master FigCraft**: [`apotek-sehat-bersama.figcraft`](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/design/apotek-sehat-bersama.figcraft)
- **Ekspor PNG**: [`design/png/`](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/design/png/) (23 file PNG lengkap resolusi 1x)
- **Struktur Layer JSON**: [`design/frames/`](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/design/frames/) (23 file JSON)
- **Spesifikasi Layar**: [`design/spec/`](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/design/spec/) (9 dokumen Markdown)
- **Panduan Aset & Token**: [`assets.md`](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/design/assets.md)
- **Daftar Periksa Kualitas**: [`CHECKLIST.md`](file:///home/ega/OpenBot/Shared/proyek-apotek-sehat-bersama/design/CHECKLIST.md)
