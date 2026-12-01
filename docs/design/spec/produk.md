# Spesifikasi Layar: Data Produk (CRUD)
- **Frame Desktop:** `produk-desktop` (1280×800)
- **Frame Mobile:** `produk-mobile` (375×812)

## Struktur & Komponen
- **Header:** Judul `Data Master Produk Obat` (`PRD001`–`PRD062`) + tombol primer `+ Tambah Produk` (`h=40px`, `#C51920`).
- **Toolbar:** Input pencarian `Cari ID atau nama obat…` (`h=44px` desktop / `42px` mobile, `rounded-md 8px`) + dropdown filter kategori `Semua Kategori (62)` (`h=44px` desktop / `42px` mobile, `rounded-md 8px`), langsung di atas kanvas `#FAF8F5` tanpa kotak pembungkus luar.
- **Tabel / Kartu Produk:** Kolom `IDProduk`, `NamaProduk`, `Kategori`, `Satuan`, `HargaJual`, `Stok / Min`, `Status` (titik status 6px + teks netral), dan `Aksi` (`Edit`, `Hapus`). Baris stok di bawah minimum diberi `border-l-4` `#E11D48`.
- **Footer Tabel:** Info paginasi `Menampilkan 1–10 dari 62 produk`.
