# Laporan Review #3 (Fitur Collapsible Desktop Sidebar) — Apotek Afhiat Farma (`proyek-apotek-sehat-bersama`)

- **Tanggal Audit:** 2026-11-16
- **Auditor:** Reviewer
- **Target Audit:** `site/src/components/Sidebar.jsx`, `site/src/App.jsx`, `site/PROGRESS.md`, serta pratinjau langsung di `https://apotek-afhiat-farma-sistem-pemantauan-stok-obat-7wyveaq8ab.openbot.site` (melawan `design/png/dasbor-desktop.png`, `design/png/dasbor-desktop-collapsed.png`, dan `design/spec/dasbor.md`)
- **Status Akhir:** **READY dan SAFE TO PUBLISH. Menunggu persetujuan Ega untuk publikasi.**

---

## 1. Ringkasan Pengujian

1. **Build & Syntax Check (`site/check.sh`):** **PASS** (`exit 0`, build frontend Vite dan cek sintaks backend lulus).
2. **Uji API Otomatis (`site/scripts/test-api.sh` pada DB uji terisolasi):** **PASS 26/26** (`0 FAIL`).
3. **Verifikasi Browser Langsung (`1280×800`, `768×1024`, `360–375×812`):** **PASS** — mode *expanded* (`232px`, `max-w-[1000px]`) dan *collapsed* (`64px`, `max-w-[1168px]`), tombol toggle `<`/`>`, persistensi `localStorage` setelah *reload*, presisi lekukan konkaf di `/dasbor` & `/pengadaan`, serta responsif tablet/mobile (`aside` tersembunyi, dock bawah aktif, `overflowX: false`) terverifikasi langsung tanpa regresi.

---

## 2. Tabel Audit Fitur Collapsible Desktop Sidebar

| # | Cek | PASS/FAIL/PENDING | BLOCKER/MINOR | file:line | Saat Ini | Rekomendasi Ganti | PIC | Alasan |
|---|---|---|---|---|---|---|---|---|
| 1 | Lebar Sidebar Expanded & Collapsed | **PASS** | — | `site/src/components/Sidebar.jsx:57-60`, `site/src/App.jsx:45-53` | Pada `1280×800`: mode *expanded* `asideW: 232px`, `main marginLeft: 232px`, kontainer `maxWidth: 1000px`; mode *collapsed* `asideW: 64px`, `main marginLeft: 64px`, kontainer `maxWidth: 1168px`. | — | — | Sesuai persis dengan `design/spec/dasbor.md:8-9`. |
| 2 | Tombol Toggle `<` / `>`, Aksesibilitas & Area Sentuh | **PASS** | — | `site/src/components/Sidebar.jsx:63-78` | Tombol memakai ikon SVG `ChevronLeft`/`ChevronRight` (`28×28px` visual di tepi kanan `left: 50, top: 26` saat `collapsed`) dengan `before:-inset-2` sehingga area sentuh `44×44px`, dilengkapi `aria-label`, `aria-expanded`, dan `title`. | — | — | Bebas emoji, aksesibel keyboard/pembaca layar, dan memenuhi area sentuh min 44px. |
| 3 | Persistensi `localStorage` | **PASS** | — | `site/src/App.jsx:17,21-35` | Klik toggle memperbarui `localStorage` (`apotek-afhiat-farma` key `apotek-afhiat-sidebar-collapsed`: `'true'`/`'false'`) dan tetap bertahan saat halaman dimuat ulang (`navigate` ulang). | — | — | Preferensi ukuran sidebar pengelola terjaga lintas muat ulang halaman. |
| 4 | Geometri Lekukan Konkaf & Tampilan *Icon-Only Rail* | **PASS** | — | `site/src/components/Sidebar.jsx:85-198` | Pada mode `64px`: tampil simbol logo bersih, 7 ikon sejajar vertikal, avatar `SR` + tombol keluar ikon, `tooltip` `title`, serta lekukan konkaf SVG `24px` sejajar presisi (`0px` selisih pusat di `/dasbor` maupun `/pengadaan`). | — | — | Selaras dengan `design/png/dasbor-desktop-collapsed.png` dan `dasbor-desktop.png`. |
| 5 | Responsif Tablet (`768×1024`) & Mobile (`375×812`) | **PASS** | — | `site/src/components/Sidebar.jsx:57,219`, `site/src/App.jsx:47` | Pada `768px` dan `375px` (`360px`), sidebar desktop tersembunyi (`asideVisible: false`), dock mobile tampil (`dockVisible: true`), dan `overflowX: false`. | — | — | Tidak ada regresi pada tata letak tablet maupun ponsel. |
| 6 | Keamanan, Token Warna & Cakupan | **PASS** | — | `site/src/components/Sidebar.jsx`, `site/src/App.jsx` | Tidak ada emoji, tidak ada warna di luar token (`#800008`, `#F8FAFC`, `#FFFFFF`, `#E2E8F0`), tidak ada kredensial terbuka atau fitur out-of-scope. | — | — | Memenuhi standar Visual QA dan keamanan. |

---

## 3. Catatan Cakupan

- Pemeriksaan visual dilakukan langsung pada situs terbitan `openbot.site` (mode statis demo `dist-static/`), sedangkan pengujian fungsional backend + SQLite terverifikasi lewat `site/scripts/test-api.sh` (**26/26 PASS**) pada database uji terisolasi di `/tmp`.
- **Status Akhir:** **READY dan SAFE TO PUBLISH. Menunggu persetujuan Ega untuk publikasi.**
