/**
 * Panduan Penggunaan Website - rujukan singkat fitur untuk pengelola apotek.
 * Naskah diambil dari docs/CONTENT.md (tanpa emoji).
 */

import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  LayoutDashboard,
  MessageSquare,
  Package,
  Sparkles,
  Truck,
} from 'lucide-react';
import PageLayout from '../components/PageLayout.jsx';

const BAGIAN = [
  {
    judul: 'Dasbor Utama',
    ikon: LayoutDashboard,
    isi:
      'Menampilkan ringkasan stok terkini, peringatan stok menipis, insight penjualan, dan ringkasan rekomendasi pengadaan obat dari model AI.',
  },
  {
    judul: 'Data Produk',
    ikon: Package,
    isi:
      'Katalog obat PRD001–PRD062 beserta kategori, satuan, harga jual, stok terkini, dan batas stok minimum. Pengelola dapat menambah, mengubah, dan menghapus produk.',
  },
  {
    judul: 'Stok Masuk',
    ikon: ArrowDownToLine,
    isi:
      'Catat penerimaan barang dari supplier resmi dengan jumlah lebih dari 0, tanggal pencatatan, dan tanggal kedaluwarsa. Stok produk bertambah otomatis setelah transaksi tersimpan.',
  },
  {
    judul: 'Stok Keluar',
    ikon: ArrowUpFromLine,
    isi:
      'Catat pengeluaran barang dengan alasan penjualan, kedaluwarsa, rusak, atau penyesuaian stok. Jumlah keluar tidak boleh melebihi stok yang tersedia.',
  },
  {
    judul: 'Riwayat Stok & Penjualan',
    ikon: History,
    isi:
      'Log gabungan transaksi penjualan berkode TRX, stok masuk, dan stok keluar. Riwayat dapat difilter per jenis dan diunduh sebagai berkas CSV.',
  },
  {
    judul: 'Saran Order Obat',
    ikon: Sparkles,
    isi:
      'Menghitung saran jumlah pembelian dari prediksi model AI (Ridge) ditambah safety stock dan lead time supplier. Status kritis berarti segera dipesan, perlu pesan berarti menyentuh titik pesan ulang, aman berarti stok masih cukup.',
  },
  {
    judul: 'Data Supplier',
    ikon: Truck,
    isi:
      'Master pemasok/PBF beserta kontak, alamat, dan lead time pengiriman yang dipakai perhitungan reorder point.',
  },
  {
    judul: 'Chatbot Panduan Website',
    ikon: MessageSquare,
    isi:
      'Asisten GenAI untuk bertanya cara memakai fitur website. Bila layanan asisten sedang tidak tersedia, sistem menampilkan pesan fallback resmi tanpa terjadi kegagalan aplikasi.',
  },
];

export default function PanduanView() {
  return (
    <PageLayout
      title="Panduan Penggunaan Website"
      subtitle="Ringkasan cara mengelola stok & pengadaan obat di Apotek Afhiat Farma"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {BAGIAN.map((bagian) => {
          const Icon = bagian.ikon;
          return (
            <section key={bagian.judul} className="app-card p-5">
              <h2 className="flex items-center gap-2 text-h3 font-bold text-ink-main">
                <Icon size={18} strokeWidth={1.5} className="text-rose-400" />
                {bagian.judul}
              </h2>
              <p className="mt-2 text-body leading-5 text-ink-secondary">{bagian.isi}</p>
            </section>
          );
        })}
      </div>

      <div className="mt-6 rounded-md border border-white/[0.08] bg-white/[0.04] px-4 py-4">
        <p className="text-body text-ink-secondary">
          <span className="font-semibold text-ink-main">Akun demo:</span> ADM-01 (apt. Siti Rahmawati,
          Pemilik/APJ) dan STF-01 (Rian Hidayat, Pengelola Operasional &amp; Stok).
        </p>
        <p className="mt-1 text-body text-ink-secondary">
          <span className="font-semibold text-ink-main">Kaidah stok:</span> stok kritis bila stok
          saat ini di bawah stok minimum atau sama dengan safety stock; sistem menandai otomatis
          dengan garis aksen kiri 4px dan titik status 6px.
        </p>
        <Link to="/dasbor" className="link-action mt-3 inline-flex">
          Kembali ke Dasbor
        </Link>
      </div>
    </PageLayout>
  );
}
