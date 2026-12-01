# Laporan Review #2 (Verifikasi Ulang) — Apotek Afhiat Farma (`proyek-apotek-sehat-bersama`)

- **Tanggal Audit:** 2026-11-16
- **Auditor:** Reviewer
- **Target Audit:** `Shared/proyek-apotek-sehat-bersama/site/` (verifikasi ulang terhadap 5 BLOCKER & 5 MINOR pada `reports/review-1.md`, `docs/ACCEPTANCE.md`, `docs/tokens.css`, `design/png/`, dan `ai-data/HANDOFF_AI.md`)
- **Status Akhir:** **READY dan SAFE TO PUBLISH. Menunggu persetujuan Ega untuk publikasi.**

---

## 1. Ringkasan Verifikasi Ulang

1. **Build & Syntax Check (`site/check.sh`):** **PASS** (`npx vite build` dan `node --check` seluruh berkas `server/` & `scripts/` selesai tanpa galat).
2. **Uji API Otomatis (`site/scripts/test-api.sh` pada DB sementara terisolasi):** **PASS 26/26** (termasuk uji baru validasi penolakan kolom wajib `harga_jual` / `stok_minimum` kosong dengan HTTP 400). `database/apotek.db` tetap bersih pada 62 produk, 5 supplier, 21 penjualan, 20 stok masuk, 9 stok keluar, 2 akun.
3. **Verifikasi Browser & Visual (1280×800, 375×812, 360×812):** **PASS** — seluruh 5 BLOCKER dan 5 MINOR dari `review-1.md` terkonfirmasi sudah diperbaiki di berkas sumber maupun tampilan terender.

---

## 2. Tabel Audit Verifikasi Ulang (`review-1.md` + `docs/ACCEPTANCE.md`)

| # | Cek | PASS/FAIL/PENDING | BLOCKER/MINOR | file:line | Saat Ini | Rekomendasi Ganti | PIC | Alasan |
|---|---|---|---|---|---|---|---|---|
| 1 | Header & Kontras Panel Chatbot (eks-BLOCKER #1) | **PASS** | — | `site/src/styles/tokens-rgb.css:20`, `site/tailwind.config.cjs:28`, `site/src/index.css:24-27`, `site/src/components/ChatbotWidget.jsx:97-111` | `:where(h1, h2, h3)` tidak lagi mengalahkan utilitas `text-brand-foreground`; `--color-primary-foreground-rgb: 255 255 255` aktif. Pada browser teruji `h2Color: rgb(255, 255, 255)` dan `subColor: rgba(255, 255, 255, 0.8)` di atas `rgb(128, 0, 8)`. | — | — | Kontras judul dan subjudul chatbot memenuhi standar (>4.5:1) di desktop maupun mobile. |
| 2 | Kontras Ikon Dock Mobile & Curved Notch (eks-BLOCKER #2) | **PASS** | — | `site/src/components/Sidebar.jsx:166-225`, `site/tailwind.config.cjs:28` | 6 ikon inaktif tampil putih (`rgba(255, 255, 255, 0.85)`) kontras di atas latar `#800008`, dan tab aktif memakai *curved notch* dengan fillet SVG di atas bar dock. | — | — | Navigasi mobile 375px terbaca jelas dan selaras dengan `design/png/dasbor-mobile.png`. |
| 3 | Aset Logo Simbol Transparan (eks-BLOCKER #3) | **PASS** | — | `site/public/logo-afhiat-farma-symbol.png`, `site/src/components/Sidebar.jsx:60`, `site/src/components/TopNavbar.jsx:13` | `site/public/logo-afhiat-farma-symbol.png` kini berformat `PNG image data, 123 x 121, 8-bit/color RGBA` (salinan bersih `docs/assets/logo-symbol-clean.png`), tampil tanpa kotak hitam di sidebar desktop maupun app bar mobile. | — | — | Identitas visual bersih sesuai `design/png/dasbor-desktop.png` & `dasbor-mobile.png`. |
| 4 | Tabel Pengadaan AI, Nilai `MAE`, & Horizon (eks-BLOCKER #4) | **PASS** | — | `site/src/views/ProcurementView.jsx:66-80,103,115,122-210`, `site/server/routes/procurement.js:16-27,121` | Di 1280px (`wrapClientW: 901`, `tableScrollW: 899`), seluruh 9 kolom termasuk `Prioritas` muat tanpa terpotong (`lastHeaderClipped: false`). Footer tampil `Evaluasi model AI (data simulasi): Ridge (MAE 1.3016) vs Random Forest (MAE 1.3298) — Ridge dipilih otomatis` dan horizon diselaraskan ke `9 hari ke depan (7 hari review + 2 hari lead time)`. | — | — | Selaras dengan `ai-data/models/evaluation_report.json` dan `ai-data/HANDOFF_AI.md`. |
| 5 | Posisi & Bentuk Lekukan Konkaf Sidebar (eks-BLOCKER #5) | **PASS** | — | `site/src/components/Sidebar.jsx:84-112` | Lekukan konkaf + fillet SVG atas/bawah dirender langsung di dalam `NavLink` aktif; di menu bawah (`/pengadaan`) pusat lingkaran aktif dan lekukan sejajar presisi (`0px` offset). | — | — | Seluruh 7 menu sidebar presisi mengikuti `design/png/pengadaan-desktop.png`. |
| 6 | Tombol Pemicu Chatbot Saat Panel Terbuka (eks-MINOR #6) | **PASS** | — | `site/src/components/ChatbotWidget.jsx:79-88` | Tombol bulat pemicu disembunyikan saat `terbuka === true` (`triggerPresentWhenOpen: false`), sehingga tidak tertindih tombol Kirim. | — | — | Interaksi buka/tutup chatbot bersih tanpa elemen bertumpuk. |
| 7 | Validasi Kolom Wajib Kosong Produk (eks-MINOR #7) | **PASS** | — | `site/src/views/ProductsView.jsx:128-135`, `site/server/routes/products.js` | Form Tambah Produk menolak input kosong pada `harga_jual` (`"Harga jual wajib diisi."`) dan `stok_minimum`, dan uji API memverifikasi respons HTTP 400 (`PASS Tambah produk harga/minimum kosong ditolak`). | — | — | Memenuhi `ACCEPTANCE.md` bagian 2 (validasi kolom wajib). |
| 8 | Area Sentuh Minimal 44px (eks-MINOR #8) | **PASS** | — | `site/src/index.css:57,61,65,89,93`, `site/src/components/ui.jsx:48,79,112,121,132`, `site/src/components/ChatbotWidget.jsx:111,181,187`, `site/src/components/Sidebar.jsx:153,212` | Tombol aksi utama, modal tutup (`h-11 w-11`), pagination (`min-h-[44px]`), tautan `Edit`/`Hapus` (`min-h-[44px]`), tombol mobile dock (`h-11 w-11`), dan kontrol chatbot memakai tinggi sentuh >= 44px. | — | — | Memenuhi standar aksesibilitas area sentuh minimal 44px. |
| 9 | Badge `5 < Minimum` Tidak Pecah Baris di 360–375px (eks-MINOR #9) | **PASS** | — | `site/src/views/DashboardView.jsx:123-125` | Header kartu memakai `flex-wrap` dan `StatusDot` memakai `nowrap`; di 375px `minBadgeLines: 1` (`minBadgeHeight: 20`). | — | — | Tipografi mobile bersih tanpa kata terbelah aneh. |
| 10 | Isolasi DB pada `scripts/test-api.sh` (eks-MINOR #10) | **PASS** | — | `site/scripts/test-api.sh:26-48` | Default skrip menjalankan salinan DB sementara di `/tmp` lalu membersihkannya saat `EXIT`, sehingga `database/apotek.db` tetap bersih pada 62 SKU. | — | — | Menjaga integritas data awal setelah pengujian otomatis. |
| 11 | Cek Menyeluruh `docs/ACCEPTANCE.md` (Visual, Fungsional, AI, E2E, Out-of-Scope, Keamanan) | **PASS** | — | `site/` | Seluruh item PASS dari `review-1.md` tetap terjaga: palet 60-30-10, 0 emoji, 0 link biru `#0000EE`, 0 scroll horizontal (1280px/768px/375px/360px), login Argon2id, CRUD & transaksi stok atomik, integrasi REST API Python (`Ridge`) + fallback aman, dan bebas fitur out-of-scope. | — | — | Siap dipublikasikan setelah persetujuan Ega. |

---

## 3. Catatan Cakupan & Keputusan

- **Yang belum dapat diuji penuh secara lokal:** Mode server produksi ASGI FastAPI/Uvicorn (layanan AI berjalan pada mode fallback `stdlib_http`) serta respons LLM eksternal (`GENAI_API_KEY` belum diisi sehingga chatbot berjalan pada `knowledge_base_fallback` / `out_of_scope_fallback` sesuai rancangan).
- **Status Akhir:** **READY dan SAFE TO PUBLISH. Menunggu persetujuan Ega untuk publikasi.**
