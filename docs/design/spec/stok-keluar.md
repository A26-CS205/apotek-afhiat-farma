# Spesifikasi Layar: Pencatatan Stok Keluar
- **Frame Desktop:** `stok-keluar-desktop` (1280×800) & `modal-stok-keluar-desktop` (1280×800)
- **Frame Mobile:** `stok-keluar-mobile` (375×812) & `modal-stok-keluar-mobile` (375×812)

## Struktur & Komponen
- **Tampilan Utama (Desktop):** Tabel `Log Pengeluaran Stok Keluar Terbaru` melebar penuh 1 kolom (`950px`), menampilkan 6 entri riil Sheet `Stok Keluar` (`05–10/11/2026`, `PRD043`–`PRD051`) beserta tombol primer `+ Catat Stok Keluar` (`h=40px`, `#C51920`) di pojok kanan atas header.
- **Tampilan Utama (Mobile):** Segmented switcher `Stok Masuk (+)` / `Stok Keluar (-)` + baris judul `Pengeluaran Terbaru` (`6 Entri • 05–10 Nov`) + 6 kartu log pengeluaran terbaru + tombol mengambang (`FAB`) `+ Catat` (`h=44px`, `#C51920`) di kanan bawah tepat di atas bilah navigasi (zona jangkauan jempol).
- **Pop-up Form Input (`modal-stok-keluar-desktop` & `modal-stok-keluar-mobile`):** Muncul saat tombol `+` diklik (dialog terpusat `440px` di desktop, *bottom sheet* di mobile) berisi pilihan `Produk` (menampilkan stok tersedia), *segmented control* 4 alasan (`Penjualan`, `Kedaluwarsa`, `Rusak`, `Penyesuaian`), `Jumlah Keluar` (`0 < jumlah <= stok tersedia`), `Tgl Pencatatan`, `Keterangan Keluar`, simulasi pengurangan stok otomatis, tombol tutup (`X`), dan tombol `Simpan Stok Keluar` (`h=44px`, `#C51920`).
