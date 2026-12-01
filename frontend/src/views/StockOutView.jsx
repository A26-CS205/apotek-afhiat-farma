/**
 * Pencatatan Stok Keluar: alasan penjualan/kedaluwarsa/rusak/penyesuaian +
 * validasiagainst stok tersedia. Sesuai design/spec/stok-keluar.md.
 */

import { useCallback, useEffect, useState } from 'react';
import { ArrowUpFromLine, Plus } from 'lucide-react';
import { api } from '../api/client.js';
import PageLayout from '../components/PageLayout.jsx';
import StatusDot from '../components/StatusDot.jsx';
import { EmptyState, Field, Modal, SegmentedControl, Toast } from '../components/ui.jsx';

const ALASAN = [
  { value: 'penjualan', label: 'Penjualan' },
  { value: 'kedaluwarsa', label: 'Kedaluwarsa' },
  { value: 'rusak', label: 'Rusak' },
  { value: 'penyesuaian', label: 'Penyesuaian' },
];

const FORM_KOSONG = {
  id_produk: '',
  jumlah_keluar: '',
  satuan: '',
  tanggal_pencatatan: new Date().toISOString().slice(0, 10),
  alasan_keluar: 'penjualan',
  keterangan_keluar: '',
};

export default function StockOutView() {
  const [produk, setProduk] = useState([]);
  const [log, setLog] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const [resProduk, resLog] = await Promise.all([
        api.get('/products', { limit: 1000 }),
        api.get('/stock/keluar', { limit: 20 }),
      ]);
      setProduk(resProduk.data);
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

  const produkTerpilih = produk.find((p) => p.id_produk === form.id_produk);
  const jumlah = Number(form.jumlah_keluar || 0);
  const simulasi =
    produkTerpilih && jumlah > 0 ? produkTerpilih.stok_saat_ini - jumlah : produkTerpilih?.stok_saat_ini ?? null;
  const melebihi = produkTerpilih ? jumlah > produkTerpilih.stok_saat_ini : false;

  const simpan = async (event) => {
    event.preventDefault();
    setFormError('');
    try {
      await api.post('/stock/keluar', {
        id_produk: form.id_produk,
        jumlah_keluar: Number(form.jumlah_keluar),
        satuan: form.satuan,
        tanggal_pencatatan: form.tanggal_pencatatan,
        alasan_keluar: form.alasan_keluar,
        keterangan_keluar: form.keterangan_keluar,
      });
      setToast({ tone: 'success', message: 'Stok keluar berhasil dicatat.' });
      setModal(false);
      setForm(FORM_KOSONG);
      muat();
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <PageLayout
      title="Pencatatan Stok Keluar"
      subtitle="Pengeluaran barang dengan alasan penjualan, kedaluwarsa, rusak, atau penyesuaian"
      actions={
        <button type="button" onClick={() => setModal(true)} className="btn-primary">
          <Plus size={16} strokeWidth={1.5} />
          Catat Stok Keluar
        </button>
      }
    >
      <div className="md:app-card md:overflow-hidden">
        <div className="mb-3 flex items-center justify-between gap-3 md:mb-0 md:border-b md:border-white/[0.08] md:px-5 md:py-3.5">
          <h2 className="flex items-center gap-2 text-h3 font-bold text-ink-main">
            <ArrowUpFromLine size={18} strokeWidth={1.5} className="text-rose-400" />
            Log Pengeluaran Stok Keluar Terbaru
          </h2>
          <span className="shrink-0 text-caption text-ink-muted">{log.length} entri</span>
        </div>
        {/* Daftar kartu vertikal khusus mobile (< 768px) */}
        <div className="space-y-2.5 md:hidden">
          {loading ? (
            <p className="py-6 text-center text-body text-ink-muted">Memuat log…</p>
          ) : log.length === 0 ? (
            <EmptyState
              title="Belum ada pengeluaran stok"
              description="Catat stok keluar pertama kali melalui tombol Catat Stok Keluar."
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
                  <p className="shrink-0 whitespace-nowrap text-right text-[13px] font-bold text-rose-400">
                    -{row.jumlah_keluar} {row.satuan}
                  </p>
                </div>
                <p className="mt-1 truncate text-caption capitalize text-ink-muted">
                  {row.tanggal_pencatatan} • {row.alasan_keluar} • {row.keterangan_keluar}
                </p>
              </article>
            ))
          )}
        </div>

        {/* Tabel desktop (>= 768px) */}
        <div className="hidden md:block">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-transparent">
                <th className="table-head py-2.5 pl-4 pr-2.5">Tanggal</th>
                <th className="table-head px-2.5 py-2.5">IDProduk</th>
                <th className="table-head px-2.5 py-2.5">Nama Produk</th>
                <th className="table-head px-2.5 py-2.5">Jumlah Keluar</th>
                <th className="table-head px-2.5 py-2.5">Alasan</th>
                <th className="table-head px-2.5 py-2.5">Keterangan</th>
                <th className="table-head py-2.5 pl-2.5 pr-4">Stok Kini</th>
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
                      title="Belum ada pengeluaran stok"
                      description="Catat stok keluar pertama kali melalui tombol Catat Stok Keluar."
                    />
                  </td>
                </tr>
              ) : (
                log.map((row) => (
                  <tr key={row.id} className="border-t border-white/[0.06]">
                    <td className="table-cell px-4">{row.tanggal_pencatatan}</td>
                    <td className="table-cell px-4 text-ink-muted">{row.id_produk}</td>
                    <td className="table-cell px-4 font-semibold text-ink-main">{row.nama_produk}</td>
                    <td className="table-cell px-4 font-semibold text-rose-400">
                      -{row.jumlah_keluar} {row.satuan}
                    </td>
                    <td className="table-cell px-4 capitalize">{row.alasan_keluar}</td>
                    <td className="table-cell px-4">{row.keterangan_keluar}</td>
                    <td className="table-cell px-4">
                      <StatusDot
                        tone={row.stok_sekarang !== null && row.stok_sekarang < 5 ? 'attention' : 'neutral'}
                        label={`${row.stok_sekarang ?? '-'} ${row.satuan}`}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modal}
        title="Catat Stok Keluar"
        subtitle="Jumlah keluar tidak boleh melebihi stok tersedia."
        onClose={() => setModal(false)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>
              Batal
            </button>
            <button type="submit" form="form-stok-keluar" className="btn-primary">
              Simpan Stok Keluar
            </button>
          </div>
        }
      >
        <form id="form-stok-keluar" onSubmit={simpan} className="space-y-4" noValidate>
          <Field label="Produk" required hint={produkTerpilih ? `Stok tersedia: ${produkTerpilih.stok_saat_ini} ${produkTerpilih.satuan}` : undefined}>
            <select
              value={form.id_produk}
              onChange={(e) => {
                const item = produk.find((p) => p.id_produk === e.target.value);
                setForm({
                  ...form,
                  id_produk: e.target.value,
                  satuan: item ? item.satuan : form.satuan,
                });
              }}
              className="form-select"
              required
            >
              <option value="">Pilih produk</option>
              {produk.map((item) => (
                <option key={item.id_produk} value={item.id_produk}>
                  {item.id_produk} — {item.nama_produk}
                </option>
              ))}
            </select>
          </Field>

          <div>
            <span className="form-label">Alasan Keluar</span>
            <SegmentedControl
              value={form.alasan_keluar}
              onChange={(value) => setForm({ ...form, alasan_keluar: value })}
              options={ALASAN.map((a) => ({ value: a.value, label: a.label }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Jumlah Keluar" required hint="0 < jumlah <= stok tersedia">
              <input
                type="number"
                min="1"
                step="1"
                value={form.jumlah_keluar}
                onChange={(e) => setForm({ ...form, jumlah_keluar: e.target.value })}
                className="form-input"
                required
              />
            </Field>
            <Field label="Satuan" required>
              <input
                value={form.satuan}
                onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                className="form-input"
                required
              />
            </Field>
            <Field label="Tanggal Pencatatan" required>
              <input
                type="date"
                value={form.tanggal_pencatatan}
                onChange={(e) => setForm({ ...form, tanggal_pencatatan: e.target.value })}
                className="form-input"
                required
              />
            </Field>
            <Field label="Keterangan Keluar" required>
              <input
                value={form.keterangan_keluar}
                onChange={(e) => setForm({ ...form, keterangan_keluar: e.target.value })}
                className="form-input"
                placeholder="Contoh: Barang rusak - kemasan penyok"
                required
              />
            </Field>
          </div>

          <div className="rounded-md border border-white/[0.08] bg-white/[0.04] px-4 py-3">
            <p className="text-caption text-ink-muted">Simulasi pengurangan stok otomatis</p>
            <p className="mt-1 text-body font-semibold text-ink-main">
              {produkTerpilih
                ? `${produkTerpilih.nama_produk}: ${produkTerpilih.stok_saat_ini} → ${simulasi} ${produkTerpilih.satuan}`
                : 'Pilih produk untuk melihat simulasi stok.'}
            </p>
            {melebihi ? (
              <p className="mt-1 text-caption text-rose-400">
                Jumlah keluar melebihi stok yang tersedia.
              </p>
            ) : null}
          </div>

          {formError ? (
            <p role="alert" className="text-body text-rose-400">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </PageLayout>
  );
}
