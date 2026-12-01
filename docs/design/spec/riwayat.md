# Spesifikasi Layar: Riwayat Stok & Penjualan
- **Frame Desktop:** `riwayat-desktop` (1280×800)
- **Frame Mobile:** `riwayat-mobile` (375×812)

## Struktur & Komponen
- **Header & Toolbar:** Pencarian `Cari kode TRX atau nama obat…` (`h=44px` desktop / `42px` mobile, `rounded-md 8px`), dropdown filter jenis `Semua Aktivitas (50)` (`h=44px` desktop / `42px` mobile, `rounded-md 8px`), dan tombol sekunder `Unduh Log CSV`, langsung di atas kanvas `#FAF8F5` tanpa kotak pembungkus luar.
- **Tabel Audit Gabungan:** Menampilkan data nyata penjualan `TRX20261105001`–`017`, `IN-...`, dan `OUT-...` dengan titik status 6px per jenis aktivitas, perubahan stok (+/-), dan nilai/keterangan.
