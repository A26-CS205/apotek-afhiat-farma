# Spesifikasi Layar: Pencatatan Stok Masuk
- **Frame Desktop:** `stok-masuk-desktop` (1280×800) & `modal-stok-masuk-desktop` (1280×800)
- **Frame Mobile:** `stok-masuk-mobile` (375×812) & `modal-stok-masuk-mobile` (375×812)

## Struktur & Komponen
- **Tampilan Utama (Desktop):** Tabel `Log Penerimaan Stok Masuk Terbaru` melebar penuh 1 kolom (`950px`), menampilkan 7 entri riil Sheet `Stok Masuk` (`04–05/11/2026`, `PRD043`–`PRD062`) beserta tombol primer `+ Catat Stok Masuk` (`h=40px`, `#C51920`) di pojok kanan atas header.
- **Tampilan Utama (Mobile):** Segmented switcher `Stok Masuk (+)` / `Stok Keluar (-)` + baris judul `Penerimaan Terbaru` (`7 Entri • 04–05 Nov`) + 6 kartu log penerimaan terbaru + tombol mengambang (`FAB`) `+ Catat` (`h=44px`, `#C51920`) di kanan bawah tepat di atas bilah navigasi (zona jangkauan jempol).
- **Pop-up Form Input (`modal-stok-masuk-desktop` & `modal-stok-masuk-mobile`):** Muncul saat tombol `+` diklik (dialog terpusat `440px` di desktop, *bottom sheet* di mobile) berisi pilihan `Produk Obat`, `Supplier / Pemasok` (`PT. IBS`, `PT. Marga`, `PT. Cahaya Sintesa`, `PT. SPM`, `PT. MSA`), `Jumlah Masuk` (> 0 wajib), `Satuan`, `Tgl Pencatatan`, `Tgl Kedaluwarsa`, kotak simulasi penambahan stok otomatis, tombol tutup (`X`), dan tombol `Simpan Stok Masuk` (`h=44px`, `#C51920`).
