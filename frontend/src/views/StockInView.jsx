/**
 * Pencatatan Stok Masuk: form penerimaan dari supplier (dengan Scan Nota AI) + log penerimaan.
 * Sesuai design/spec/stok-masuk.md.
 */

import { useCallback, useEffect, useState } from 'react';
import { ArrowDownToLine, Image as ImageIcon, Plus } from 'lucide-react';
import { api } from '../api/client.js';
import PageLayout from '../components/PageLayout.jsx';
import StatusDot from '../components/StatusDot.jsx';
import StockInModal from '../components/StockInModal.jsx';
import { EmptyState, Toast } from '../components/ui.jsx';

export default function StockInView() {
  const [produk, setProduk] = useState([]);
  const [supplier, setSupplier] = useState([]);
  const [log, setLog] = useState([]);
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const [resProduk, resSupplier, resLog] = await Promise.all([
        api.get('/products', { limit: 1000 }),
        api.get('/suppliers'),
        api.get('/stock/masuk', { limit: 20 }),
      ]);
      setProduk(resProduk.data);
      setSupplier(resSupplier.data);
      setLog(resLog.data);
    } catch (err) {
      setToast({ tone: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  return (
    <PageLayout
      title="Pencatatan Stok Masuk"
      subtitle="Catat obat masuk dari supplier (manual atau scan nota AI) • Stok bertambah otomatis"
      actions={
        <button type="button" onClick={() => setModal(true)} className="btn-primary">
          <Plus size={16} strokeWidth={1.5} />
          Catat Stok Masuk
        </button>
      }
    >
      <div className="md:app-card md:overflow-hidden">
        <div className="mb-3 flex items-center justify-between gap-3 md:mb-0 md:border-b md:border-white/[0.08] md:px-5 md:py-3.5">
          <h2 className="flex items-center gap-2 text-h3 font-bold text-ink-main">
            <ArrowDownToLine size={18} strokeWidth={1.5} className="text-rose-400" />
            Log Penerimaan Stok Masuk Terbaru
          </h2>
          <span className="shrink-0 text-caption text-ink-muted">{log.length} entri</span>
        </div>
        {/* Daftar kartu vertikal khusus mobile (< 768px) */}
        <div className="space-y-2.5 md:hidden">
          {loading ? (
            <p className="py-6 text-center text-body text-ink-muted">Memuat log…</p>
          ) : log.length === 0 ? (
            <EmptyState
              title="Belum ada penerimaan stok"
              description="Catat stok masuk pertama kali melalui tombol Catat Stok Masuk."
            />
          ) : (
            log.map((row) => (
              <article
                key={row.id}
                className="app-card px-3.5 py-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="min-w-0 truncate text-body font-semibold text-ink-main">
                    {row.id_produk} • {row.nama_produk}
                  </p>
                  <p className="shrink-0 whitespace-nowrap text-right text-[13px] font-bold text-emerald-400">
                    +{row.jumlah_masuk} {row.satuan}
                  </p>
                </div>
                <p className="mt-1 truncate text-caption text-ink-muted">
                  {row.tanggal_pencatatan} • {row.nama_supplier}
                  {row.tanggal_kedaluwarsa ? ` • ED ${row.tanggal_kedaluwarsa}` : ''}
                  {row.foto_bukti ? ' • Nota terlampir' : ''}
                </p>
              </article>
            ))
          )}
        </div>

        {/* Tabel desktop (>= 768px) — header bersih tanpa kotak keliling */}
        <div className="hidden md:block">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-transparent">
                <th className="table-head py-3 pl-4 pr-2.5">Tanggal</th>
                <th className="table-head px-2.5 py-3">Supplier</th>
                <th className="table-head px-2.5 py-3">IDProduk</th>
                <th className="table-head px-2.5 py-3">Nama Produk</th>
                <th className="table-head px-2.5 py-3">Jumlah Masuk</th>
                <th className="table-head px-2.5 py-3">Kedaluwarsa</th>
                <th className="table-head py-3 pl-2.5 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-body text-ink-muted">
                    Memuat log…
                  </td>
                </tr>
              ) : log.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title="Belum ada penerimaan stok"
                      description="Catat stok masuk pertama kali melalui tombol Catat Stok Masuk."
                    />
                  </td>
                </tr>
              ) : (
                log.map((row) => (
                  <tr key={row.id} className="border-t border-white/[0.06]">
                    <td className="table-cell px-4">{row.tanggal_pencatatan}</td>
                    <td className="table-cell px-4">{row.nama_supplier}</td>
                    <td className="table-cell px-4 text-ink-muted">{row.id_produk}</td>
                    <td className="table-cell px-4 font-semibold text-ink-main">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{row.nama_produk}</span>
                        {row.foto_bukti ? (
                          <ImageIcon
                            size={14}
                            strokeWidth={1.5}
                            className="shrink-0 text-ink-muted"
                            aria-label="Foto nota terlampir"
                          />
                        ) : null}
                      </span>
                    </td>
                    <td className="table-cell px-4 font-semibold text-emerald-400">
                      +{row.jumlah_masuk} {row.satuan}
                    </td>
                    <td className="table-cell px-4">{row.tanggal_kedaluwarsa || '-'}</td>
                    <td className="table-cell px-4">
                      <StatusDot tone="safe" label="Masuk" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <StockInModal
        open={modal}
        onClose={() => setModal(false)}
        products={produk}
        suppliers={supplier}
        onSuccess={() => {
          setToast({ tone: 'success', message: 'Stok masuk berhasil dicatat.' });
          muat();
        }}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </PageLayout>
  );
}
