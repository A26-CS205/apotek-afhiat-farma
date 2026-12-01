/**
 * Modal Input Penerimaan Obat Baru dengan panel Scan Nota / Struk Supplier (AI)
 * di bagian paling atas. Dipakai bersama oleh StockInView dan ProcurementView.
 */

import { useEffect, useState } from 'react';
import { Camera, Loader2, Upload, X } from 'lucide-react';
import { api } from '../api/client.js';
import { Field, Modal } from './ui.jsx';

function buatFormAwal(prefill = null, products = [], suppliers = []) {
  const today = new Date().toISOString().slice(0, 10);
  const idProduk = prefill?.id_produk || '';
  const prod = products.find((p) => p.id_produk === idProduk);
  const matchedSup = prefill?.nama_supplier
    ? suppliers.find((s) => s.nama_supplier === prefill.nama_supplier)
    : null;
  return {
    id_produk: idProduk,
    supplier_id: matchedSup ? String(matchedSup.id) : '',
    nama_supplier: matchedSup ? matchedSup.nama_supplier : prefill?.nama_supplier || '',
    jumlah_kemasan: prefill?.rekomendasi_beli
      ? String(Math.max(1, Math.ceil(prefill.rekomendasi_beli / Math.max(1, prod?.isi_per_kemasan || 1))))
      : '',
    pakai_satuan_beli: true,
    tanggal_pencatatan: today,
    tanggal_kedaluwarsa: '',
    foto_bukti: '',
    foto_nama: '',
  };
}

function kompressGambar(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        } else {
          resolve(dataUrl.slice(0, 100000));
        }
      };
      img.onerror = () => resolve(dataUrl.slice(0, 100000));
      img.src = dataUrl;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export default function StockInModal({
  open,
  onClose,
  onSuccess,
  products = [],
  suppliers = [],
  prefill = null,
}) {
  const [form, setForm] = useState(() => buatFormAwal(prefill, products, suppliers));
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buatFormAwal(prefill, products, suppliers));
      setScanStatus('');
      setFormError('');
      setScanning(false);
    }
  }, [open, prefill, products, suppliers]);

  const produkTerpilih = products.find((p) => p.id_produk === form.id_produk);
  const isiPerKemasan = Math.max(1, Number(produkTerpilih?.isi_per_kemasan || 1));
  const satuanBeli = produkTerpilih?.satuan_beli || 'Box';
  const satuanJual = produkTerpilih?.satuan || 'Unit';
  const faktorKonversi = form.pakai_satuan_beli ? isiPerKemasan : 1;
  const jumlahInput = Number(form.jumlah_kemasan || 0);
  const totalUnitMasuk = jumlahInput > 0 ? Math.trunc(jumlahInput * faktorKonversi) : 0;
  const simulasi =
    produkTerpilih && totalUnitMasuk > 0
      ? produkTerpilih.stok_saat_ini + totalUnitMasuk
      : produkTerpilih
        ? produkTerpilih.stok_saat_ini
        : null;

  const handlePhotoSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setFormError('');
    setScanning(true);
    setScanStatus('');
    try {
      const previewDataUrl = await kompressGambar(file);
      const res = await api.post('/stock/scan-nota', {
        filename: file.name,
        image_data: previewDataUrl,
      });
      const d = res?.detected || {};
      setForm((prev) => ({
        ...prev,
        id_produk: d.id_produk || prev.id_produk,
        supplier_id: d.supplier_id ? String(d.supplier_id) : prev.supplier_id,
        nama_supplier: d.nama_supplier || prev.nama_supplier,
        jumlah_kemasan: d.jumlah_kemasan ? String(d.jumlah_kemasan) : prev.jumlah_kemasan || '1',
        pakai_satuan_beli: true,
        tanggal_pencatatan: d.tanggal_pencatatan || prev.tanggal_pencatatan,
        tanggal_kedaluwarsa: d.tanggal_kedaluwarsa || prev.tanggal_kedaluwarsa,
        foto_bukti: previewDataUrl || file.name,
        foto_nama: file.name,
      }));
      setScanStatus(res?.message || 'Terbaca AI: 1 item dari nota — silakan periksa sebelum simpan');
    } catch (err) {
      setForm((prev) => ({ ...prev, foto_nama: file.name }));
      setFormError(err.message || 'Gagal membaca foto nota.');
    } finally {
      setScanning(false);
    }
  };

  const simpan = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.id_produk) {
      setFormError('Produk wajib dipilih.');
      return;
    }
    if (!form.nama_supplier) {
      setFormError('Supplier wajib dipilih.');
      return;
    }
    if (!Number.isInteger(jumlahInput) || jumlahInput <= 0) {
      setFormError('Jumlah masuk harus bilangan bulat lebih dari 0.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/stock/masuk', {
        id_produk: form.id_produk,
        supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
        nama_supplier: form.nama_supplier,
        jumlah_masuk: totalUnitMasuk,
        satuan: satuanJual,
        tanggal_pencatatan: form.tanggal_pencatatan,
        tanggal_kedaluwarsa: form.tanggal_kedaluwarsa,
        foto_bukti: form.foto_bukti || null,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Input Penerimaan Obat Baru"
      subtitle="Scan nota AI atau isi manual penerimaan barang dari supplier."
      onClose={onClose}
      width="max-w-[480px]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="form-stok-masuk" disabled={submitting} className="btn-primary">
            {submitting ? 'Menyimpan…' : 'Simpan Stok Masuk'}
          </button>
        </div>
      }
    >
      <form id="form-stok-masuk" onSubmit={simpan} className="space-y-4" noValidate>
        {/* Panel Scan Nota / Struk Supplier (AI) di bagian paling atas modal */}
        <section className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-body font-bold text-ink-main">Scan Nota / Struk Supplier (AI)</h3>
              <p className="mt-0.5 text-caption text-ink-muted">
                Foto nota untuk mengisi otomatis nama obat, supplier, jumlah, dan tanggal.
              </p>
            </div>
            {form.foto_bukti ? (
              <button
                type="button"
                aria-label="Hapus foto nota"
                onClick={() => {
                  setForm((prev) => ({ ...prev, foto_bukti: '', foto_nama: '' }));
                  setScanStatus('');
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-white/[0.08] hover:text-ink-main"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            ) : null}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-md border border-white/[0.12] bg-white/[0.06] px-3 py-2 text-body font-semibold text-ink-main transition-colors duration-fast hover:bg-white/[0.12]">
              <Upload size={15} strokeWidth={1.5} />
              <span>Upload Foto</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="sr-only"
              />
            </label>
            <label className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-md border border-white/[0.12] bg-white/[0.06] px-3 py-2 text-body font-semibold text-ink-main transition-colors duration-fast hover:bg-white/[0.12]">
              <Camera size={15} strokeWidth={1.5} />
              <span>Ambil Foto</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoSelect}
                className="sr-only"
              />
            </label>
          </div>

          {scanning ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-caption text-ink-secondary">
              <Loader2 size={14} strokeWidth={1.75} className="animate-spin text-rose-400" />
              <span>Memindai foto nota dengan AI…</span>
            </div>
          ) : null}

          {!scanning && (scanStatus || form.foto_bukti) ? (
            <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-2">
              {form.foto_bukti && form.foto_bukti.startsWith('data:image/') ? (
                <img
                  src={form.foto_bukti}
                  alt="Pratinjau nota supplier"
                  className="h-9 w-9 shrink-0 rounded-md border border-white/[0.12] object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-caption font-medium text-emerald-200">
                  <span aria-hidden="true" className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{scanStatus || 'Foto nota terlampir — siap disimpan'}</span>
                </p>
                {form.foto_nama ? (
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">{form.foto_nama}</p>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>

        <Field label="Pilih Produk Obat" required>
          <select
            value={form.id_produk}
            onChange={(e) => {
              setForm({
                ...form,
                id_produk: e.target.value,
              });
            }}
            className="form-select"
            required
          >
            <option value="">Pilih produk</option>
            {products.map((item) => (
              <option key={item.id_produk} value={item.id_produk}>
                {item.id_produk} — {item.nama_produk}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Supplier / Pemasok" required>
          <select
            value={form.supplier_id}
            onChange={(e) => {
              const item = suppliers.find((s) => s.id === Number(e.target.value));
              setForm({
                ...form,
                supplier_id: e.target.value,
                nama_supplier: item ? item.nama_supplier : '',
              });
            }}
            className="form-select"
            required
          >
            <option value="">Pilih supplier</option>
            {suppliers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama_supplier} (Lead Time: {item.lead_time_hari} Hari)
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Jumlah Masuk" required hint="Harus lebih dari 0">
            <input
              type="number"
              min="1"
              step="1"
              value={form.jumlah_kemasan}
              onChange={(e) => setForm({ ...form, jumlah_kemasan: e.target.value })}
              className="form-input"
              placeholder="Contoh: 2"
              required
            />
          </Field>
          <Field label="Satuan Beli" required>
            <select
              value={form.pakai_satuan_beli ? 'beli' : 'jual'}
              onChange={(e) => setForm({ ...form, pakai_satuan_beli: e.target.value === 'beli' })}
              className="form-select"
            >
              <option value="beli">
                {satuanBeli} ({isiPerKemasan} {satuanJual})
              </option>
              {isiPerKemasan > 1 ? <option value="jual">{satuanJual} (Satuan Jual)</option> : null}
            </select>
          </Field>
          <Field label="Tgl Pencatatan" required>
            <input
              type="date"
              value={form.tanggal_pencatatan}
              onChange={(e) => setForm({ ...form, tanggal_pencatatan: e.target.value })}
              className="form-input"
              required
            />
          </Field>
          <Field label="Tgl Kedaluwarsa">
            <input
              type="date"
              value={form.tanggal_kedaluwarsa}
              onChange={(e) => setForm({ ...form, tanggal_kedaluwarsa: e.target.value })}
              className="form-input"
            />
          </Field>
        </div>

        <div className="rounded-md border border-white/[0.08] bg-white/[0.04] px-4 py-3">
          <p className="text-caption text-ink-muted">Simulasi Pembaruan Stok Otomatis</p>
          <p className="mt-1 text-body font-semibold text-ink-main">
            {produkTerpilih
              ? totalUnitMasuk > 0
                ? `Stok Kini: ${produkTerpilih.stok_saat_ini} ${satuanJual} → Setelah Simpan: ${simulasi} ${satuanJual} (${jumlahInput} ${
                    form.pakai_satuan_beli ? satuanBeli : satuanJual
                  } × ${faktorKonversi})`
                : `${produkTerpilih.nama_produk}: Stok kini ${produkTerpilih.stok_saat_ini} ${satuanJual}`
              : 'Pilih produk atau scan nota untuk melihat simulasi stok.'}
          </p>
        </div>

        {formError ? (
          <p role="alert" className="text-body text-rose-400">
            {formError}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
