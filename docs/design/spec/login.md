# Spesifikasi Layar: Login Pengelola Apotek
- **Frame Desktop:** `login-desktop` (1280×800)
- **Frame Mobile:** `login-mobile` (375×812)

## Struktur & Komponen
- **Gerbang Tunggal (Tanpa Tab Switcher Peran):** Kartu putih tunggal (`width: 440px` desktop, `335px` mobile, `cornerRadius: 16`, border `#E7E5E4`) di atas kanvas `#FAF8F5`.
- **Logo Resmi:** `logo-afhiat-farma-full.png` terpasang di bagian atas kartu.
- **Input Form:**
  1. `Username / Kode Staf` (`h=44px`, ikon SVG `user`, contoh `ADM-01` / `STF-01`).
  2. `Password / PIN Keamanan` (`h=44px`, ikon SVG `lock`, teks bertopeng).
- **Tombol Utama:** `Masuk ke Sistem` (`h=44px`, `#C51920`, teks putih + ikon panah SVG).
- **Validasi:** Input kosong atau kredensial salah menampilkan pesan kesalahan yang jelas (per `ACCEPTANCE.md`).
