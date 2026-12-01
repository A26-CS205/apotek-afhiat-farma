# Laporan Review #4 (Ikon Chatbot `MessageCircleMore` & Toggle Logo Sidebar) — Apotek Afhiat Farma (`proyek-apotek-sehat-bersama`)

- **Tanggal Audit:** 2026-11-16
- **Auditor:** Reviewer
- **Target Audit:** `site/src/components/ChatbotWidget.jsx`, `site/src/components/Sidebar.jsx`, serta pratinjau langsung `https://apotek-afhiat-farma-sistem-pemantauan-stok-obat-7wyveaq8ab.openbot.site` (melawan `design/spec/chatbot.md`, `design/png/chatbot-desktop.png`, `design/png/dasbor-desktop.png`, dan `design/png/dasbor-mobile.png`)
- **Status Akhir:** **READY dan SAFE TO PUBLISH. Menunggu persetujuan Ega untuk publikasi.**

---

## 1. Ringkasan Pengujian

1. **Build & Syntax Check (`site/check.sh`):** **PASS** (`exit 0`, build frontend Vite dan cek sintaks backend lulus).
2. **Uji API Otomatis (`site/scripts/test-api.sh` pada DB uji terisolasi di `/tmp`):** **PASS 26/26** (`0 FAIL`).
3. **Verifikasi Browser Langsung (`1280×800` & `375×812`):** **PASS** — ikon `MessageCircleMore` pada FAB desktop (`48×48px` / ikon `24×24px`), FAB mobile (`44×44px` / ikon `22×22px`), dan header panel chatbot (`20×20px`, `strokeWidth: 1.85`), serta toggle sidebar lewat klik langsung pada logo (`64px` ↔ `232px`, tanpa tombol panah terpisah, persistensi `localStorage`) terverifikasi tanpa regresi dan tanpa gulir horizontal (`overflowX: false`).

---

## 2. Tabel Audit Perubahan

| # | Cek | PASS/FAIL/PENDING | BLOCKER/MINOR | file:line | Saat Ini | Rekomendasi Ganti | PIC | Alasan |
|---|---|---|---|---|---|---|---|---|
| 1 | Ikon FAB Chatbot Desktop & Mobile (`MessageCircleMore`) | **PASS** | — | `site/src/components/ChatbotWidget.jsx:9,79-88` | Desktop `1280×800`: tombol `48×48px` (`lg:h-12 lg:w-12`), ikon `MessageCircleMore` `24×24px`, `strokeWidth: 1.85`. Mobile `375×812`: tombol `44×44px` (`h-11 w-11`), ikon `22×22px`, `strokeWidth: 1.85`. | — | — | Proporsional dan seragam dengan `design/spec/chatbot.md` dan `design/png/dasbor-mobile.png`. |
| 2 | Ikon Header Panel Chatbot (`MessageCircleMore`) | **PASS** | — | `site/src/components/ChatbotWidget.jsx:97-99` | Header panel memakai `<MessageCircleMore size={20} strokeWidth={1.85} />` (`20×20px`) putih di dalam lingkaran transparan di atas `#800008`, sejajar dengan judul `"Asisten Panduan Website"`. | — | — | Selaras dengan `design/png/chatbot-desktop.png`, bebas emoji, dan kontras terjaga. |
| 3 | Toggle Sidebar Lewat Klik Langsung Logo | **PASS** | — | `site/src/components/Sidebar.jsx:65-87`, `site/src/App.jsx:21-35` | Tombol panah melayang (`<`/`>`) dihapus; klik logo `min-h-[44px]` (`button[aria-expanded]`, `logoBtnCount: 1`) membuka/menutup sidebar `64px` ↔ `232px` dan status tersimpan di `localStorage` (`apotek-afhiat-sidebar-collapsed`) saat muat ulang. | — | — | Lebih bersih tanpa tombol melayang tambahan dan memenuhi area sentuh min 44px. |
| 4 | Responsif & Nol Gulir Horizontal (`1280×800`, `375×812`) | **PASS** | — | `site/src/components/ChatbotWidget.jsx:84`, `site/src/components/Sidebar.jsx:55-60` | Baik pada desktop (`1280×800`) maupun mobile (`375×812` / `360px` lebar konten), `overflowX: false`, FAB mobile tidak menabrak dock bawah. | — | — | Tata letak rapi di kedua ukuran layar. |

---

## 3. Catatan Cakupan

- Pemeriksaan visual dilakukan langsung pada pratinjau terbitan `openbot.site` (mode statis demo `dist-static/`), sedangkan backend Express + SQLite diuji lewat `site/scripts/test-api.sh` (**26/26 PASS**) pada salinan database sementara di `/tmp`.
- **Status Akhir:** **READY dan SAFE TO PUBLISH. Menunggu persetujuan Ega untuk publikasi.**
