# Panduan Desain (DESIGN.md)
## Proyek: Apotek Afhiat Farma

Dokumen ini adalah cetak biru visual resmi yang memandu perancangan antarmuka di FigCraft oleh Web Designer dan implementasi kode oleh Web Builder, dengan penekanan pada **Halaman Login Universal Satu Pintu**, **Penghapusan Kotak Tumpuk (Single-Surface)**, **Pembersihan Total Karakter Emoji Mentah**, **Alur Kasir Mobile 2-Langkah**, **Modal Struk Padat Presisi**, **Pengaturan Printer Kasir Fleksibel**, serta **Panel Kontrol Admin dengan Sistem Sub-Navigasi 3 Tab (Conditional View)**.

---

### 1. Kesan Visual & Arah Estetika (Vibe)
- **Karakter Visual:** *Clean Clinical Minimalist, Bersih, Seragam, Ergonomis, dan Tepercaya.*
- **Pendekatan:** Antarmuka web modern berbasis peran mandiri yang diawali dari gerbang Halaman Login Universal satu pintu tanpa tab switcher peran manual.
- **Standar Kualitas & Anti-Bug Visual (Larangan Mutlak):**
  - **DILARANG mewarnai latar belakang kartu/baris obat menjadi pink atau merah penuh!** Semua kartu obat wajib tetap berlatar putih bersih seragam (`#FFFFFF`).
  - Indikator kedaluwarsa cukup berupa **garis aksen tipis 4px di sisi kiri (`border-l-4`)** dan titik status 6px kecil.
  - **DILARANG menampilkan semua modul admin sekaligus dalam satu halaman panjang!** Panel Admin wajib menggunakan **Sistem Sub-Navigasi 3 Tab (Conditional View)** di mana setiap modul ditampilkan satu per satu secara terfokus dan modul lain disembunyikan total.
  - **DILARANG bug kotak tumpuk (blok putih bersarang di dalam kontainer abu-abu)** pada kartu staf, formulir logo apotek, maupun di dalam kotak perhitungan kembalian kasir. Seluruh wadah wajib menggunakan kontainer bersih satu lapis (*single-surface*).
  - **DILARANG karakter emoji mentah!** Seluruh representasi visual wajib menggunakan ikon garis monokrom resmi SVG (Lucide / react-icons dengan tebal garis 1.5px).
  - **DILARANG menumpuk panel pembayaran di bawah katalog obat pada kasir mobile!** Kasir mobile wajib menggunakan **Alur 2-Langkah** (Layar Utama: Katalog + Floating Action Bar; Panel Bayar: Slide-up Modal / Bottom Sheet).
  - **DILARANG ruang kosong mati di bawah modal struk!** Rincian nota dirapatkan proporsional seperti kertas struk thermal asli, dan tombol aksi dikunci di dasar modal (*modal footer*).
  - **DILARANG teks tombol/opsi terpotong (*no clipping*)!** Pengaturan printer kasir wajib fleksibel dengan opsi `[58mm]`, `[80mm]`, dan `[Custom Lebar Kertas (mm)]` serta 3 checkbox kustomisasi tampilan struk.
  - **ATURAN SERAGAM TOMBOL KASIR (140px RATA KANAN):** Seluruh tombol aksi pada baris obat kasir (baik `[+ Tambah Kasir]` maupun `[Terkunci (Retur)]`) WAJIB memiliki lebar tetap **140px (`w-[140px]`)** dengan Auto Layout rata kanan.

---

### 2. Spesifikasi Layar Login Universal (Desktop 1280px & Mobile 375px)

#### A. Frame `login-desktop` (1280px x 800px)
- **Latar Belakang Kanvas:** Soft Off-White (`#F8FAFC`).
- **Kartu Login Tengah (Universal Single-Door Card):**
  * Lebar: 440px, padding: 36px, radius: 16px (`rounded-2xl`), latar `#FFFFFF`, border: 1px `#E2E8F0`, drop shadow: `0 10px 25px -5px rgba(15, 23, 42, 0.05)`.
  * **Header Kartu:**
    - Ikon Logo Farmasi: Plus Deep Maroon Monokrom SVG 32px di dalam lingkaran latar hijau deep maroon lembut (`#FEE2E2`, size 56px).
    - Teks Brand: "APOTEK AFHIAT FARMA" (Font Plus Jakarta Sans, 18px SemiBold, Tracking Wide `#800008`).
    - Judul Layar: "Masuk Sistem Farmasi" (Font Plus Jakarta Sans, 22px Bold `#0F172A`).
    - Subjudul: "Masukkan kode staf dan PIN keamanan Anda untuk membuka sesi kerja." (13px Muted Slate `#64748B`).
  * **HAPUS TAB SWITCHER PERAN:** Tidak ada lagi tombol segmen pemilih peran manual. Tampilan login murni satu pintu.
  * **Formulir Input Universal:**
    - Kolom 1: Kode Staf: Input teks 44px dengan ikon garis `LuUser` di sisi kiri (border `#CBD5E1`, radius 8px, placeholder: `Masukkan Kode Staf (cth: KSR-01 / GDG-01 / ADM-01)`).
    - Kolom 2: PIN Sandi (6 Digit): Input sandi 44px bertopeng bulat (`••••••`) dengan ikon garis `LuLock` di sisi kiri.
  * **Tombol Aksi Utama:**
    - `[Masuk ke Sistem]` (Tinggi 44px, Deep Sea Deep Maroon `#800008`, radius 8px, teks putih tebal, ikon garis `LuArrowRight`).
  * **Footer Kartu:**
    - Teks Bantuan: "Lupa PIN akses atau akun terkunci? Hubungi Apoteker Pengelola Apotek (APJ)." (12px Slate `#64748B`).

#### B. Frame `login-mobile` (375px x 812px)
- Tata letak satu kolom terpusat responsif:
  * Margin horizontal 20px, kartu login putih memenuhi area tengah layar dengan padding 24px.
  * Elemen formulir satu pintu dan tombol masuk berukuran sentuh nyaman (tinggi 44px).

---

### 3. Standar Top Navigation Bar & Keamanan Peran (Role Security)
- **Tinggi Header:** 68px, Latar Putih Bersih (`#FFFFFF`), Border Bawah 1px Slate (`#E2E8F0`).
- **Sisi Kiri:** Logo Apotek Afhiat Farma (Simbol plus medis garis deep maroon + teks brand "Apotek Afhiat Farma").
- **Sisi Tengah:** Navigasi Menu Spesifik Sesuai Akun yang Sedang Login:
  * Di Akun Kasir: `[Kasir Penjualan]` `[Riwayat Kasir]`
  * Di Akun Gudang: `[Monitoring FEFO]` `[Penerimaan PBF]` `[Katalog Stok]` `[Pengajuan Retur]`
  * Di Akun Admin: Sisi tengah bersih; navigasi modul admin dikelola melalui sistem sub-navigasi 3 tab internal di bawah judul halaman.
- **Sisi Kanan:** 
  - Status Jam Buka: Titik marun medis 6px + "Buka Setiap Hari 08.00 - 22.00".
  - Profil Pengguna Aktif (misal: "Kasir: Dimas Pratama" / "Gudang: Rian Hidayat" / "Admin: apt. Siti Rahmawati").
  - **Tombol Logout Resmi:** `[Keluar / Logout]` (Ikon garis monokrom `LuLogOut`, tombol ramping bergaris halus).
  - *CATATAN KEAMANAN:* **DILARANG** menampilkan tab switcher peran bebas di navbar! Pengguna kasir dilarang berpindah peran tanpa logout.

---

### 4. Arsitektur Tampilan Peran (Role-Based Views)

#### A. TAMPILAN 1: AKUN KASIR (Point of Sale / POS Transaksi Cepat)

##### 1. Versi Desktop: Frame `pos-kasir-desktop` (1280px x 800px - Split 60:40)
- **Header Kasir:**
  * Judul: "Kasir Penjualan Obat" (H1 28px SemiBold).
  * Nomor Faktur Rapi di Bawah Judul: `No. Faktur: TRX-20261111-001 • Kasir: Dimas Pratama • Waktu: 11 Nov 2026, 09:15 WIB` (Font 13px Muted Slate `#64748B`, tanpa kotak melompong).
- **Sisi Kiri (60%): Katalog Obat Kasir:**
  * Bilah pencarian instan tinggi 44px dengan ikon garis `LuSearch`.
  * **Pill Tags Kategori Horizontal (Tinggi 36px, Border-Radius 18px):** `[Semua (12)]` `[Analgesik (3)]` `[Antibiotik (2)]` `[Saluran Cerna (2)]` `[Suplemen (2)]` `[Lainnya (3)]`.
  * Daftar Baris Obat Kasir:
    - Seluruh baris berlatar **putih bersih seragam (`#FFFFFF`)**.
    - Obat "Segera Retur" (< 30 hari): Garis aksen kiri 4px merah rose (`border-l-4 border-rose-500` / `#E11D48`), titik status mawar kecil, dan tombol disabled `[Terkunci (Retur)]`.
    - Obat "Perlu Dipantau" (1-3 bulan): Garis aksen kiri 4px kuning amber (`border-l-4 border-amber-500` / `#D97706`), titik status amber kecil, dan tombol aktif `[+ Tambah Kasir]`.
    - Obat "Aman": Border slate netral tipis tanpa aksen samping.
    - **LEBAR TOMBOL KASIR SERAGAM 140px:** Seluruh tombol aksi pada baris obat kasir dikunci pada lebar seragam **140px (`w-[140px]`)** dengan Auto Layout rata kanan.
- **Sisi Kanan (40%): Panel Keranjang Belanja Single-Surface:**
  * Wadah putih bersih (`#FFFFFF`) dengan border halus `#E2E8F0` dan radius 12px.
  * Header Keranjang: "Keranjang Belanja" • Pelanggan: Umum • **Tombol Pengaturan Printer Kasir** (Ikon garis `LuPrinter` berlabel `[Pengaturan Printer]`).
  * Daftar obat terpilih dengan kontrol kuantitas (+/-) dan subtotal rapi.
  * Rincian Total Belanja dengan angka tabular besar `#0F172A`.
  * Pilihan metode bayar: Tombol segmen `[Tunai]` dan `[QRIS]`.
  * **Kotak Perhitungan Bersih Single-Surface (Anti-Kotak Tumpuk):**
    - Satu kontainer abu-abu netral `#F1F5F9` bergaris border halus slate `#E2E8F0`, padding 16px, radius 8px.
    - **DILARANG ada kartu putih bersarang di dalamnya.**
    - Menampilkan input Uang Diterima `Rp 50.000` dan Uang Kembalian `Rp 26.000` (Angka tabular marun medis `#800008`).
  * Tombol CTA Utama: `[Selesaikan Pembayaran]` (Tinggi 48px, Deep Maroon `#800008`, teks putih tebal).

##### 2. Versi Mobile: Frame `pos-kasir-mobile` (375px x 812px - Alur 2-Langkah)
- **Langkah 1 (Layar Utama HP):**
  * HANYA memuat Header, Bilah Pencarian Obat, Pill Tags Kategori, dan Daftar Kartu Obat.
  * DILARANG menumpuk panel pembayaran di bawah katalog obat!
  * **Floating Action Bar (Menempel di Dasar Layar HP - Fixed Bottom):**
    - Wadah horizontal putih bersih (tinggi 60px) dengan border atas 1px slate `#E2E8F0` dan bayangan lembut.
    - Sisi Kiri: Teks `2 Item • Rp 24.000` (Font 14px SemiBold `#0F172A`).
    - Sisi Kanan: Tombol primer `[Lanjut Bayar ->]` (Tinggi 40px, padding horizontal 16px, radius 8px, latar Deep Maroon `#800008`, teks putih tebal).
- **Langkah 2: Frame `pos-kasir-mobile-sheet` (Slide-up Modal / Bottom Sheet Panel Pembayaran):**
  * Terbuka dari bawah saat tombol `[Lanjut Bayar ->]` ditekan dengan latar belakang overlay gelap.
  * Memuat: Header Sheet "Ringkasan Pembayaran", daftar item belanjaan, metode bayar `[Tunai]` / `[QRIS]`, kotak perhitungan kembalian single-surface `#F1F5F9`, tombol pengaturan printer kasir, dan tombol CTA utama `[Selesaikan Pembayaran]`.

##### 3. Frame `modal-printer-kasir` (Modal Pengaturan Printer Kasir Fleksibel)
- Terbuka dari tombol berikon garis `LuPrinter` di panel kasir.
- Lebar 400px, latar putih bersih, radius 12px, padding 24px.
- **Header:** "Pengaturan Printer Kasir" + Tombol Silang `[Tutup]`.
- **Pilihan Ukuran Kertas Thermal Fleksibel (Teks Utuh Tanpa Terpotong):**
  * `[●] 58mm (Thermal Standar / POS Mini)`
  * `[ ] 80mm (Thermal Lebar Desktop)`
  * `[ ] Custom Lebar Kertas (mm)` -> memunculkan input numerik: `[ 72 ] mm`.
- **Checkbox Kustomisasi Tampilan Struk Kasir:**
  * `[v] Tampilkan Logo Apotek di Struk`
  * `[v] Tampilkan Alamat & SIPA`
  * `[v] Tampilkan Pesan Penutup Kaki Nota`
- **Status Koneksi Printer:** Titik hijau 6px + "Printer Thermal USB: Terhubung (Siap Cetak)".
- **Footer Aksi Modal:**
  * Dua tombol berdampingan: `[Tes Cetak Struk]` (Sekunder border slate) dan `[Simpan Pengaturan Printer]` (Primer Deep Maroon). Teks tombol utuh tanpa terpotong elipsis.

##### 4. Frame `modal-struk-kasir` (Modal Struk Padat Presisi)
- Terbuka otomatis saat transaksi selesai. Lebar 420px di tengah layar dengan backdrop overlay gelap lembut.
- **Tata Letak Rapat Padat Sesuai Karakter Kertas Thermal Asli:**
  * Header Logo Apotek (jika dicentang) + Nama Apotek + Alamat & SIA/SIPA (jika dicentang).
  * Garis pembatas putus-putus tipis 1px slate.
  * Metadata Faktur: `TRX-20261111-001 | 11/11/2026 09:15 | Kasir: Dimas | Pasien: Umum`.
  * Rincian obat padat rapat tanpa sela kosong berlebih.
  * Rincian total bayar & kembalian dalam angka tabular lurus.
  * Footer nota ringkas: "Semoga Lekas Sembuh & Sehat Selalu" (jika dicentang).
- **Footer Modal Terkunci (Modal Footer Docked):**
  * Tombol aksi terkunci rapat tepat di bagian dasar modal tanpa ada celah kosong mati di bawahnya.
  * Tombol Primer: `[Cetak Struk Nota]` (Deep Sea Deep Maroon `#800008`, ikon garis `LuPrinter`).
  * Tombol Sekunder: `[Kirim WhatsApp]` (Border slate halus `#E2E8F0`, ikon garis `LuSend`).

---

#### B. TAMPILAN 2: AKUN GUDANG (Inventaris, Monitoring FEFO, & Retur)
- **Header Modul Gudang & Tombol Aksi di Atas:**
  * Judul: "Pengendalian Stok & Monitoring FEFO" + Sub-teks: "Petugas Gudang: Rian Hidayat".
  * Baris Tombol Aksi Utama di Atas:
    - Tombol Primer: `[+ Catat Penerimaan PBF]` (Tinggi 40px, Deep Sea Deep Maroon `#800008`, ikon garis `LuPlus`).
    - Tombol Sekunder: `[Unduh Laporan Stok (Excel/PDF)]` (Tinggi 40px, Border `#E2E8F0`, teks `#0F172A`, ikon garis `LuDownload`).
- **3 Kartu Metrik Stok (Bukan Angka Pelangi):**
  * 3 Kartu putih bersih bergaris slate dengan angka netral gelap `#0F172A`: Total Batch Terdaftar (12), Mendekati Kedaluwarsa (2), Segera Retur (2).
- **Tabel Monitoring Stok FEFO (Latar Putih Seragam & Border-l-4):**
  * Seluruh baris berlatar **putih bersih seragam (`#FFFFFF`)**.
  * Obat segera retur: Garis aksen kiri 4px warna Rose (`border-l-4 border-rose-500`) dan titik status kecil.
  * Obat perlu dipantau: Garis aksen kiri 4px warna Amber (`border-l-4 border-amber-500`) dan titik status kecil.
  * Kolom: No. Batch, Nama Obat, Kategori, Tanggal Expired, Sisa Hari, Stok Tersedia, Titik Status 6px, Tombol Aksi `[Proses Retur PBF]` / `[Cek Fisik]`.

---

#### C. TAMPILAN 3: AKUN ADMIN / OWNER (Sistem Sub-Navigasi 3 Tab / Conditional View)
*Pengguna: apt. Siti Rahmawati, S.Farm. (Apoteker Pengelola Apotek / Owner)*
- **Header Admin:**
  * Sisi Kiri: Logo Apotek Afhiat Farma.
  * Sisi Kanan: Status Jam Buka • Profil: "Admin: apt. Siti Rahmawati, S.Farm." • Tombol `[Keluar / Logout]` (ikon garis `LuLogOut`).
- **Judul Layar Admin:**
  * "Panel Kontrol Admin & Pemilik" • Sub-teks: "Pengawasan operasional harian, verifikasi keuangan, staf, dan legalitas apotek."
- **Sistem Sub-Navigasi 3 Tab Menu (Tinggi 40px, Di Bawah Judul):**
  * Baris tab horizontal terpusat/kiri (margin bawah 24px):
    1. **Tab 1: `[Audit & Tutup Kas]`** (Aktif Default: Latar Deep Maroon `#800008`, radius 8px, padding horizontal 16px, teks putih tebal).
    2. **Tab 2: `[Kelola Staf]`** (Latar netral `#F1F5F9`, border `#CBD5E1`, radius 8px, padding horizontal 16px, teks `#475569`).
    3. **Tab 3: `[Profil & Legalitas Apotek]`** (Latar netral `#F1F5F9`, border `#CBD5E1`, radius 8px, padding horizontal 16px, teks `#475569`).
  * **ATURAN TAMPILAN SATU PER SATU (CONDITIONAL VIEW):**
    - DILARANG menampilkan ketiga modul ditumpuk ke bawah dalam satu halaman panjang!
    - HANYA modul dari tab yang aktif yang ditampilkan; modul dari tab lain WAJIB disembunyikan total (*hidden*).
    - Ritme halaman menjadi pas di layar (tanpa scroll panjang), fokus, dan ergonomis.

- **Kondisi 1: Tab 1 `[Audit & Tutup Kas]` Aktif (Default View):**
  * Baris Tombol Aksi Atas: `[Unduh Laporan Audit Kas]` (Sekunder border slate, ikon garis `LuDownload`) & `[Tutup Buku Harian]` (Primer Deep Maroon).
  * 3 Kartu KPI Finansial & Audit Eksekutif (Warna Netral Gelap `#0F172A`):
    1. Total Kas Masuk Sistem: Rp 3.450.000 (42 transaksi kasir tercatat).
    2. Total Kas Fisik di Laci: Rp 3.450.000 (Selisih: Rp 0 • Kas Seimbang / Match).
    3. Audit Transaksi Dibatalkan (Void): 1 Transaksi (Nominal: Rp 18.500 • Catatan: Koreksi faktur kasir).
  * Tabel Rekapitulasi & Audit Kas per Shift Kasir.
  * Tabel Log Pembatalan Transaksi (Void & Refund).
  * *(Modul Kelola Staf dan Profil Apotek WAJIB DISEMBUNYIKAN).*

- **Kondisi 2: Tab 2 `[Kelola Staf]` Aktif (Staff Management View):**
  * Baris Tombol Aksi Atas: `[+ Tambah Staf Baru]` (Primer Deep Maroon, ikon garis `LuPlus`).
  * Tabel/Kartu Akun Staf Single-Surface: Kontainer bersih putih bergaris slate halus `#E2E8F0` tanpa kotak putih bersarang di dalam kontainer abu-abu.
  * Kolom: Kode Staf (`KSR-01`, `GDG-01`, `ADM-01`), Nama Lengkap, Peran Akun, No. Kontak, Status Akun, Terakhir Masuk, Tindakan (`[Edit Akses]`, `[Reset PIN]`).
  * *(Modul Audit Kas dan Profil Apotek WAJIB DISEMBUNYIKAN).*

- **Kondisi 3: Tab 3 `[Profil & Legalitas Apotek]` Aktif (Pharmacy Profile View):**
  * Baris Tombol Aksi Atas: `[Simpan Perubahan Profil]` (Primer Deep Maroon).
  * Formulir Legalitas Single-Surface: Panel terpadu tanpa blok putih bersarang di dalam kontainer abu-abu.
  * Form Isian: Pratinjau Logo Apotek (64px) + Tombol `[Ganti Berkas Logo]`, Nama Resmi Apotek, SIA, APJ, SIPA, Alamat, Kontak, dan Email Layanan.
  * *(Modul Audit Kas dan Kelola Staf WAJIB DISEMBUNYIKAN).*

---

### 5. Rumus Warna 60-30-10: Dark Glassmorphism + Merah Logo (Revisi 2026-11-30)
- **Kanvas 60% (Latar Gelap Berkedalaman & Kartu Kaca Buram):**
  - Background Utama: Foto asli Apotek Afhiat Farma (`docs/assets/bg-apotek-asli.jpeg`) berformat `cover` di atas dasar `Deep Midnight Slate` (`#0B0F17`), dilapisi overlay gelap (`rgba(11, 15, 23, 0.78)`) dan blur halus agar suasana apotek tampak samar elegan tanpa mengganggu keterbacaan.
  - Sidebar Desktop (Floating Glass Sidebar — Revisi 2026-11-30): Bilah mengambang (`margin: 16px`, `border-radius: 20px`) berlatar kaca buram gelap `rgba(17, 24, 39, 0.78)` dengan garis tepi tipis `rgba(255, 255, 255, 0.09)` tanpa cekungan kaku. Menu aktif memakai kapsul penuh membulat (`border-radius: 12px`) berwarna **Merah Crimson (`#DC2626`)** dengan ikon dan teks putih `#FFFFFF`.
  - Permukaan Kartu & Modal (Kaca Buram): `rgba(22, 29, 44, 0.72)` dengan `backdrop-filter: blur(12px)`, sudut melengkung `16px–20px`, dan garis tepi tipis `rgba(255, 255, 255, 0.08)`.
  - Latar Sekunder Lembut: `rgba(255, 255, 255, 0.05)`.
- **Struktur 30% (Teks Terang & Garis Halus):**
  - Teks Utama: `Crisp Off-White` (`#F8FAFC`) — kontras tinggi di atas latar gelap.
  - Teks Sekunder: `Light Slate` (`#CBD5E1`) dan `Muted Slate` (`#94A3B8`).
  - Garis Pembatas (Border): `rgba(255, 255, 255, 0.09)`.
- **Aksen Tunggal 10% (Merah Logo Cerah di Latar Gelap):**
  - Warna Utama: `Crimson Bright Red` (`#DC2626` / `#C51920`) untuk tombol CTA, lingkaran menu aktif sidebar/dock, dan sorotan aktif; hover `#991B1B`.
  - Teks di atas tombol aksen: `#FFFFFF`.
  - Logo Apotek: Simbol logo diberi badge latar putih lembut atau teks brand `#F8FAFC` agar tetap jelas terbaca di atas sidebar gelap `#111827`.
- **Garis Aksen Kiri Tipis 4px untuk Status Obat (Border-l-4):**
  - Segera Retur (< 30 Hari): `border-l-4` warna Rose `#E11D48` pada baris berlatar putih.
  - Perlu Dipantau (1-3 Bulan): `border-l-4` warna Amber `#D97706` pada baris berlatar putih.
  - Aman: Border netral seragam `#E7E5E4` tanpa aksen samping.
5. **Penghapusan Tombol Chat AI & Penambahan Input Foto Pengadaan (Revisi 2026-11-30):**
   - **Hapus Tombol Chat AI:** Tombol mengambang (*Floating Action Button* / FAB) Chat AI di pojok kanan bawah **dihapus** dari seluruh layar desktop dan mobile.
   - **Fitur Scan Nota / Struk Supplier dengan AI (Di Bagian Atas Form Stok Masuk / Pengadaan):** Pada formulir input pengadaan obat / stok masuk dari supplier, letakkan panel **Scan Nota / Faktur Otomatis (AI)** di bagian paling atas (di atas kolom manual) berisi tombol **Upload Foto Nota** dan **Ambil Foto** (ikon kamera/unggah `lucide-react`) serta indikator status hasil pembacaan AI (*misal: "AI mengisi 1 item dari foto nota — silakan periksa sebelum simpan"*). Data hasil baca AI otomatis mengisi kolom *Produk Obat*, *Supplier*, *Jumlah Masuk*, *SatuanBeli*, *Tgl Pencatatan*, dan *Tgl Kedaluwarsa* di bawahnya, namun tetap dapat disunting manual.
   - **Kolom Input Produk Sesuai Dataset UMKM:** Form tambah/ubah produk wajib memuat `IDProduk`, `NamaProduk`, `Kategori`, `Satuan` (satuan jual), `SatuanBeli` (satuan beli supplier), `IsiPerKemasan` (angka isi per kemasan), `HargaJual`, dan `StokMinimum`.

---

### 6. Tipografi & Angka Tabular
- **Font Judul:** `Plus Jakarta Sans` (Google Fonts).
- **Font Teks & Angka:** `Inter` (Google Fonts) dengan fitur `font-variant-numeric: tabular-nums` untuk seluruh angka harga, nomor faktur, tanggal, dan stok agar sejajar lurus.

---

### 7. Bentuk, Sudut, & Spasi (Anti-Kotak Jangkung)
- **Tab Sub-Navigasi Admin:** Tinggi 40px, border radius 8px (`rounded-lg`), padding horizontal 16px.
- **Tombol Kasir Baris Obat:** Lebar tetap **140px (`w-[140px]`)**, tinggi 38px, radius 8px (`rounded-lg`), teks rata tengah/kanan selaras.
- **Pill Tags Kategori:** Tinggi 36px, border radius 18px (`rounded-full`), padding horizontal 16px.
- **Floating Action Bar Mobile:** Tinggi 60px, posisi fixed di dasar layar sentuh, padding horizontal 16px.
- **Tombol Standar:** Tinggi 38px–44px, border radius 8px (`rounded-lg`), auto-width padding horizontal 16px (`px-4`).
- **Kartu & Panel Single-Surface:** Border radius 12px (`rounded-xl`), border halus 1px slate.
- **Tinggi Kontainer:** Disesuaikan secara simetris sesuai konten aktif tanpa menyisakan ruang kosong mati di bawah.

---

### 8. Penyempurnaan Visual Dashboard (Revisi 2026-11-30)
Menindaklanjuti masukan Ega untuk mengurangi dominasi warna merah, menghilangkan kesan monoton serba kotak, dan merapikan konsistensi tabel:

1. **Warna Peringatan Standar (Anti-Dominasi Merah):**
   - **Kritis** (misal stok tersisa sangat sedikit / kedaluwarsa < 30 hari): garis kiri `4px`, titik status `6px`, dan label status memakai **Merah** (`#E11D48`).
   - **Menipis / Perlu Dipantau** (stok mendekati minimum / 1–3 bulan): wajib memakai **Kuning/Oranye Amber** (`#D97706`), BUKAN merah.
   - **Aman / Normal:** memakai **Hijau** (`#16A34A`) pada titik status 6px.
2. **Grafik Visual Insight Penjualan (Pengganti Batang Persentase):**
   - Bagian *Insight Penjualan* diubah dari batang horizontal biasa menjadi **Grafik Donat (*Donut Chart*)** yang bersih dengan legenda kategori di sampingnya, menggunakan palet warna grafik yang tenang dan bervariasi (misal: Merah Crimson `#C51920`, Amber `#D97706`, Teal `#0D9488`, Slate `#64748B`) — bukan semua merah.
   - Di bawah Grafik Donat, tampilkan daftar ringkas **Top 3 Produk Terlaris** (dari data penjualan nyata) dan rapatkan kotak ringkasan *Tertinggi / Terendah* ke dasar kartu (`flex-col justify-between`) agar tinggi kartu seimbang tanpa ruang kosong mati.
3. **Ringkasan Angka KPI Semi-Transparan Bersudut Melengkung (`20px`) + Grafik Garis Mini (*Sparkline*):**
   - Menghapus bentuk kotak kaku bersudut biasa dan menggantinya dengan **4 wadah terpisah yang semi-transparan** (`rgba(255, 255, 255, 0.55)` dengan efek *backdrop blur* halus di web) agar latar gading `#FAF8F5` tetap terasa menyatu di baliknya.
   - Menggunakan **sudut melengkung lebar (`border-radius: 20px`)** dan garis tepi halus (`rgba(231, 229, 228, 0.85)`) agar batasnya jelas namun tidak kaku.
   - Pada metrik utama *Penjualan Hari Ini*, tetap tampilkan **grafik garis naik-turun mini (*sparkline*)** di sebelah angka agar dinamis.
   - Angka utama tetap berwarna netral gelap `#1C1917`; indikator peringatan cukup titik status 6px.
4. **Konsistensi Warna & Garis Tabel Rekomendasi Pengadaan Obat (AI):**
   - Menghapus **kotak/border keliling membulat** di baris header tabel (anti "kotak di dalam kotak") serta menghapus blok latar `#F5F3EF`.
   - Header tabel dibuat menyatu bersih dengan permukaan kartu (`#FFFFFF`), cukup dipisahkan **satu garis bawah lurus 1px (`#E7E5E4`)** dari ujung kiri ke ujung kanan.
   - Angka kolom *Saran Beli* menggunakan teks netral gelap `#1C1917` (tebal) agar tidak menumpuk warna merah di seluruh baris, sedangkan kolom *Prioritas* memakai titik status standar (Merah = Tinggi, Amber = Sedang, Hijau = Rendah).

---

### 9. Penambahan Visualisasi Grafik Dasbor (Disetujui Ega 2026-11-30 — Opsi A)
Menindaklanjuti referensi dasbor dari Ega (`WhatsApp Image 2026-11-30 at 21.57.36.jpeg`), Ega menyetujui **Opsi A** untuk memperkaya diagram pada halaman **Dasbor Utama** menggunakan data asli dari database (tanpa angka buatan):

1. **Grafik Garis Tren Penjualan Harian (*Area / Spline Line Chart*):**
   - Ditampilkan dalam kartu **Dark Glassmorphism** (`rounded-[20px]`) dengan filter rentang waktu **7 Hari** dan **30 Hari**.
   - Menampilkan garis lengkung halus (*smooth spline*) dengan gradien transparan di bawah garis, sumbu tanggal, sumbu nominal Rupiah (`tabular-nums`), dan tooltip nilai omzet per hari dari data transaksi `sales` asli.
   - Menggunakan warna aksen yang selaras dan tidak monoton (misal garis biru-teal `#38BDF8` atau `#0D9488` dengan isian area transparan lembut, tetap menjaga `#DC2626` untuk fokus navigasi/CTA utama).
2. **Batang Progres Sisa Stok (*Stock Level Progress Bar*) pada Kartu Peringatan Stok Menipis:**
   - Pada setiap baris obat di kartu *Peringatan Stok Menipis*, tambahkan batang progres horizontal tipis (`height: 6px`, `rounded-full`) di bawah/sebelah informasi sisa stok dibanding `stok_minimum` (*reorder point*).
   - Warna isi batang mengikuti aturan peringatan standar: Merah `#E11D48` untuk status **Kritis**, Amber `#D97706` untuk status **Menipis**, dan latar track gelap `rgba(255, 255, 255, 0.08)`.
3. **Penyederhanaan Kartu Insight Penjualan & Perbaikan Grafik Donat (Disetujui Ega 2026-11-30 — Opsi A):**
   - **Perbaiki Bulatan Terpotong:** Grafik Donat (*Donut Chart*) wajib tampil bulat utuh dengan padding cukup di semua sisi (tidak terpotong di tepi kiri/kartu).
   - **Kurangi Kepadatan Teks:** Hapus subjudul panjang (*"Distribusi kategori & produk dengan penjualan tertinggi"*) dan hapus kotak *Tertinggi / Terendah* di bagian bawah. Sisakan hanya **Grafik Donat + 4 legenda kategori** di atas, serta daftar ringkas **Top 3 Produk Terlaris** di bawahnya agar kartu lega dan nyaman dibaca.
4. **Penyeimbangan Tinggi Kartu Kiri & Kanan (*Balanced Grid* — Disetujui Ega 2026-12-01 — Opsi A):**
   - **Kartu Kiri (*Peringatan Stok Menipis*) Bisa Digulir (*Scrollable*):** Gunakan tinggi tetap yang sejajar dengan kartu kanan (`lg:h-[420px]` atau `max-h` simetris dengan `overflow-y-auto` dan scrollbar tipis) agar **seluruh data obat menipis tetap utuh terbaca** tanpa memanjangkan kartu dan tanpa membuat kanan-kiri jomplang.
   - **Kartu Kanan (*Insight Penjualan*) Padat Visual Tanpa Teks Panjang:** Perbesar **Grafik Donat** (`w-32 h-32` / `128px`), tambahkan **batang persentase mini** (`h-1.5 rounded-full`) di bawah/samping setiap kategori (`Alkes`, `Vitamin`, `Minyak Angin`, `Lainnya`) sesuai warna masing-masing, lalu rapatkan kotak **Top 3 Produk Terlaris** tepat di bawahnya tanpa menyisakan ruang kosong besar di tengah kartu.
5. **Perapian Kolom AKSI Tabel & Animasi Klik (Disetujui Ega 2026-12-01 — Opsi A):**
   - Pada seluruh tabel yang memiliki kolom **AKSI** (*Data Produk*, *Data Supplier*, dll.), ganti teks berulang `Edit` dan `Hapus` dengan **2 tombol ikon kecil (`32×32px`, `rounded-lg`)** berlatar kaca buram tipis (`bg-white/5 border border-white/10`) dan dilengkapi *tooltip* label saat disorot.
   - **Warna Tenang:** Ikon pensil (*Edit*) dan tong sampah (*Hapus*) memakai warna netral `#CBD5E1` pada kondisi diam; saat *hover*, tombol *Edit* menyala terang (`#F8FAFC` / `#38BDF8`), sedangkan tombol *Hapus* menyala merah lembut (`#FB7185` / `bg-rose-500/15 border-rose-500/30`).
   - **Animasi Klik & Hover Halus:** Berikan transisi mikro (`transition-all duration-200`), efek memantul ringan saat hover (`hover:scale-105`), efek tekan saat diklik (`active:scale-90`), serta animasi halus pada ikon (misal ikon pensil sedikit miring/bergeser saat hover/klik dan ikon tong sampah sedikit bergoyang/mengecil saat diklik) agar terasa responsif dan modern.
6. **Tabel Pas Layar Tanpa Scrollbar Horizontal Kasar & Data Bersih (Disetujui Ega 2026-12-01 — Opsi A):**
   - **Bebas Scrollbar Horizontal Abu-Abu di Desktop:** Seluruh tabel (*Data Produk*, *Data Supplier*, *Riwayat Mutasi*, *Rekomendasi Beli*, dll.) wajib muat rapi pada lebar desktop standar (`1280px`) dengan padding sel/ukuran kolom proporsional tanpa memunculkan bilah gulir horizontal abu-abu tebal bawaan browser.
   - **Data Bersih Tanpa Tag Mentah:** Tidak boleh ada teks `[PLACEHOLDER-EDITABLE: ...]` tampil literal di antarmuka pengguna (misal pada *Kontak PIC* dan *Alamat* di *Data Supplier*, tampilkan langsung nilainya seperti `021-5550101` dan `Gudang PBF Zona Barat`).
7. **Penggantian Istilah "Pengadaan AI" menjadi "Saran Order" (Disetujui Ega 2026-12-01 — Opsi A):**
   - Untuk menghindari salah paham, hapus istilah `"Pengadaan AI"` / `"Rekomendasi Pengadaan AI"` dari seluruh label antarmuka pengguna (kartu KPI, judul tabel, sidebar, dan halaman terkait).
   - Ganti dengan istilah singkat yang jelas bagi staf apotek: **`Saran Order`** (pada kartu KPI & menu sidebar) dan **`Saran Order Obat`** (pada judul tabel/halaman).
8. **Ringkasan KPI Mobile 2 Kolom & Penambahan Grafik di Halaman Saran Order Obat dan Data Supplier (Disetujui Ega 2026-12-01 — Opsi A):**
   - **Grid KPI Mobile 2 Kolom Ringkas:** Pada layar mobile (`< 640px`), kartu ringkasan KPI di halaman *Saran Order Obat* dan *Data Supplier* (serta halaman lain bila cocok) disusun dalam grid 2 kolom (`grid-cols-2 gap-3`) dengan padding lebih ringkas (`p-3.5`) agar tidak menumpuk tinggi ke bawah.
   - **Hapus Kartu Rumus Teknis:** Pada halaman *Saran Order Obat*, hapus kartu keempat yang berisi rumus teknis *"Formula: Saran Beli = (Prediksi AI 9 Hari + Safety Stock) – Stok Kini"*.
   - **Grafik di Halaman Saran Order Obat:** Tambahkan kartu **Dark Glassmorphism** (`rounded-[20px]`) berisi grafik batang perbandingan **Stok Kini** vs **Saran Order** untuk obat-obat prioritas (dari data asli API).
   - **Grafik di Halaman Data Supplier:** Tambahkan kartu **Dark Glassmorphism** (`rounded-[20px]`) berisi grafik batang distribusi **Total Pengiriman** (dan label *lead time* hari) per supplier PBF dari data asli.
9. **Grafik Batang Tegak (*Vertical Column Chart*) & Kartu KPI 3 Kolom Terpadu (Disetujui Ega 2026-12-01 — Opsi A):**
   - **Kartu KPI 3 Kolom Terpadu (Tanpa Kartu Melebar Paksa):** Pada halaman *Saran Order Obat* dan *Data Supplier* (yang memiliki 3 metrik KPI), gabungkan ketiga metrik ke dalam **1 kartu kaca buram lebar (`rounded-[20px]`)** dengan 3 kolom sejajar dan pemisah garis tipis vertikal (`grid-cols-3 divide-x divide-white/[0.08]`), lengkap dengan ukuran huruf & padding responsif agar tetap muat rapi di layar mobile `375px` tanpa ada kartu yang dipaksa melebar sendirian.
   - **Grafik Batang Tegak Naik-Turun (*Vertical Column Chart*):** Ganti garis batang tidur pada *Saran Order Obat* dan *Data Supplier* menjadi **grafik batang vertikal (tegak)** yang menampilkan tinggi-rendah batang secara nyata, lengkap dengan garis kisi horizontal tipis, sumbu angka, label nama di sumbu bawah, sudut atas batang membulat, serta *tooltip* saat disorot.
10. **Kalibrasi Transparansi Glassmorphism (Disetujui Ega 2026-12-01 — Opsi A):**
    - **Overlay Background Foto Apotek:** Turunkan kepekatan lapisan gelap latar belakang dari `0.78` menjadi **`rgba(11, 15, 23, 0.65)`** dengan blur halus (`blur-[2px]`) agar foto asli apotek lebih terasa hidup.
    - **Sidebar Desktop & Dock Mobile:** Turunkan kepekatan latar kaca buram dari `0.78` menjadi **`rgba(17, 24, 39, 0.58)`** dengan `backdrop-blur-xl` dan border `rgba(255, 255, 255, 0.12)` agar efek kaca mengambang lebih tembus pandang.
    - **Kartu Konten & Tabel:** Turunkan kepekatan permukaan kartu dari `0.72` menjadi **`rgba(22, 29, 44, 0.55)`** (`backdrop-blur-md` / `14px`) dengan garis tepi halus `rgba(255, 255, 255, 0.11)`, sementara modal pop-up tetap sedikit lebih pekat (`~0.78`) agar teks formulir tetap fokus.
11. **Halaman Login Interaktif Lampu Tarik & Logo Menyatu (Disetujui Ega 2026-12-01 — Opsi B):**
    - **Hapus Kotak Putih Logo:** Tampilkan simbol logo merah transparan + teks putih `Apotek Afhiat Farma` menyatu langsung di atas kartu kaca gelap (tanpa bingkai kotak putih).
    - **Lampu Meja Bertali Tarik Interaktif:** Di sisi kiri desktop (dan bagian atas pada mobile), tampilkan ilustrasi SVG lampu meja minimalis dengan tali tarik berujung bandul yang memantul saat diklik/ditarik.
    - **Mulai dalam Keadaan MATI:** Saat halaman dibuka, lampu dalam keadaan mati (suasana gelap redup, petunjuk halus *"Tarik tali untuk menyalakan"*, kartu login tersembunyi/redup halus). Ketika tali diklik/ditarik, tali beranimasi memantul, kerucut cahaya hangat memancar dari kap lampu, dan kartu login **Dark Glassmorphism** (`Masuk ke Dasbor`, tombol Merah Crimson `#DC2626`, catatan akun ringkas 1 baris) menyala muncul halus; teks bawah lampu berubah menjadi *"Tarik lagi untuk mematikan"*.
