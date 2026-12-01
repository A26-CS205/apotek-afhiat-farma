/**
 * Widget Chatbot GenAI Panduan Website (ai-data/HANDOFF_AI.md bagian D).
 * Desktop: panel mengambang 396x536px. Mobile: bottom drawer.
 * Fallback resmi bila layanan AI gagal (tidak crash).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, MessageCircleMore, Send, X } from 'lucide-react';
import { api } from '../api/client.js';
import { Modal } from './ui.jsx';

const SAPAAN =
  'Halo! Saya asisten panduan Apotek Afhiat Farma. Tanyakan cara mencatat stok masuk/keluar, ' +
  'membaca status stok menipis, atau cara melihat rekomendasi pengadaan obat.';

const SUGGESTI_AWAL = [
  'Bagaimana cara mencatat stok masuk dari supplier?',
  'Bagaimana cara mencatat stok keluar barang rusak?',
  'Apa arti status kritis di Rekomendasi Pengadaan?',
];

export default function ChatbotWidget() {
  const [terbuka, setTerbuka] = useState(false);
  const [pesan, setPesan] = useState([
    { role: 'assistant', content: SAPAAN },
  ]);
  const [input, setInput] = useState('');
  const [saran, setSaran] = useState(SUGGESTI_AWAL);
  const [mengirim, setMengirim] = useState(false);
  const [sumber, setSumber] = useState(null);
  const [panduan, setPanduan] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [pesan, terbuka]);

  const kirim = useCallback(
    async (pertanyaan) => {
      const teks = String(pertanyaan || '').trim();
      if (!teks || mengirim) return;

      const riwayat = [...pesan, { role: 'user', content: teks }];
      setPesan(riwayat);
      setInput('');
      setMengirim(true);
      try {
        const res = await api.post('/chatbot', {
          question: teks,
          history: riwayat.map((p) => ({ role: p.role, content: p.content })),
        });
        setPesan((prev) => [...prev, { role: 'assistant', content: res.reply }]);
        setSumber(res.source);
        if (Array.isArray(res.suggested_questions) && res.suggested_questions.length) {
          setSaran(res.suggested_questions);
        }
      } catch (err) {
        setPesan((prev) => [
          ...prev,
          {
            role: 'assistant',
            content:
              'Maaf, layanan asisten sedang tidak tersedia atau pertanyaan di luar panduan sistem. ' +
              'Silakan buka halaman Panduan Penggunaan atau hubungi tim pengelola.',
          },
        ]);
        setSumber('service_unavailable');
      } finally {
        setMengirim(false);
      }
    },
    [pesan, mengirim]
  );

  return (
    <>
      {/* Tombol pemicu mengambang (disembunyikan saat panel terbuka agar tidak bertumpuk) */}
      {!terbuka ? (
        <button
          type="button"
          onClick={() => setTerbuka(true)}
          aria-label="Buka asisten panduan"
          className="fixed bottom-[78px] right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-brand text-brand-foreground shadow-hover transition-colors duration-fast hover:bg-brand-hover lg:bottom-6 lg:right-6 lg:h-12 lg:w-12"
        >
          <MessageCircleMore className="h-[22px] w-[22px] lg:h-6 lg:w-6" strokeWidth={1.85} />
        </button>
      ) : null}

      {terbuka ? (
        <section
          aria-label="Asisten Panduan Website"
          className="fixed inset-x-0 bottom-0 z-40 flex max-h-[80vh] flex-col rounded-t-2xl border border-line bg-canvas-surface shadow-hover lg:bottom-6 lg:right-6 lg:left-auto lg:h-[536px] lg:w-[396px] lg:rounded-xl"
        >
          <header className="flex items-center justify-between gap-3 rounded-t-2xl bg-brand px-4 py-3 text-brand-foreground lg:rounded-t-xl">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-foreground/15 text-brand-foreground">
                <MessageCircleMore size={20} strokeWidth={1.85} />
              </span>
              <div>
                <h2 className="text-body font-bold text-brand-foreground">Asisten Panduan Website</h2>
                <p className="text-caption text-brand-foreground/80">
                  Chatbot GenAI • Apotek Afhiat Farma
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTerbuka(false)}
              aria-label="Tutup"
              className="flex h-11 w-11 items-center justify-center rounded-full text-brand-foreground/90 transition-colors duration-fast hover:bg-brand-foreground/15"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto scroll-thin px-4 py-4">
            {pesan.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={item.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
              >
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 text-body leading-5 ${
                    item.role === 'user'
                      ? 'bg-brand text-brand-foreground'
                      : 'border border-line bg-canvas-subtle text-ink-secondary'
                  }`}
                >
                  {item.content}
                </p>
              </div>
            ))}
            {mengirim ? (
              <p className="text-caption text-ink-muted">Asisten sedang memproses pertanyaan…</p>
            ) : null}
            {sumber && sumber !== 'knowledge_base_fallback' && sumber !== 'welcome' ? (
              <p className="text-caption text-ink-muted">
                Sumber jawaban: {sumber === 'genai_llm' ? 'GenAI LLM' : 'panduan dokumentasi'}
              </p>
            ) : null}
            <div ref={endRef} />
          </div>

          {saran.length ? (
            <div className="flex flex-wrap gap-2 px-4 pb-2">
              {saran.slice(0, 3).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => kirim(item)}
                  className="rounded-pill border border-line bg-canvas-surface px-3 py-1.5 text-left text-caption text-ink-secondary transition-colors duration-fast hover:border-brand hover:text-brand"
                >
                  {item}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPanduan(true)}
                className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-canvas-surface px-3 py-1.5 text-caption font-medium text-ink-secondary transition-colors duration-fast hover:border-brand hover:text-brand"
              >
                <BookOpen size={13} strokeWidth={1.5} />
                Panduan Penggunaan
              </button>
            </div>
          ) : null}

          <form
            className="flex items-center gap-2 border-t border-line px-4 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              kirim(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan Anda…"
              aria-label="Tulis pertanyaan untuk asisten"
              maxLength={500}
              className="h-11 flex-1 rounded-md border border-line bg-canvas-surface px-3 text-body text-ink-main placeholder:text-ink-muted/70 focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={mengirim || !input.trim()}
              aria-label="Kirim pertanyaan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground transition-colors duration-fast hover:bg-brand-hover disabled:opacity-50"
            >
              <Send size={16} strokeWidth={1.5} />
            </button>
          </form>
        </section>
      ) : null}

      <Modal
        open={panduan}
        title="Panduan Penggunaan Website"
        subtitle="Ringkasan fitur Apotek Afhiat Farma"
        onClose={() => setPanduan(false)}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/panduan" onClick={() => setPanduan(false)} className="link-action">
              Buka halaman Panduan Penggunaan
            </Link>
            <button type="button" className="btn-primary" onClick={() => setPanduan(false)}>
              Tutup
            </button>
          </div>
        }
      >
        <ul className="space-y-3 text-body leading-5 text-ink-secondary">
          <li>
            <span className="font-semibold text-ink-main">Dasbor Utama:</span> ringkasan stok, low-stock
            alert, insight penjualan, dan ringkasan pengadaan AI.
          </li>
          <li>
            <span className="font-semibold text-ink-main">Data Produk:</span> CRUD katalog obat
            PRD001–PRD062 beserta stok dan stok minimum.
          </li>
          <li>
            <span className="font-semibold text-ink-main">Stok Masuk:</span> pilih produk dan supplier,
            isi jumlah lebih dari 0, tanggal pencatatan, dan tanggal kedaluwarsa.
          </li>
          <li>
            <span className="font-semibold text-ink-main">Stok Keluar:</span> pilih alasan penjualan,
            kedaluwarsa, rusak, atau penyesuaian; jumlah tidak boleh melebihi stok tersedia.
          </li>
          <li>
            <span className="font-semibold text-ink-main">Riwayat Stok:</span> log gabungan penjualan
            TRX, stok masuk, dan stok keluar; dapat diunduh sebagai CSV.
          </li>
          <li>
            <span className="font-semibold text-ink-main">Rekomendasi Pengadaan:</span> saran beli dari
            prediksi AI + safety stock + lead time; status kritis, perlu pesan, atau aman.
          </li>
          <li>
            <span className="font-semibold text-ink-main">Data Supplier:</span> master PBF beserta kontak,
            alamat, dan lead time pengiriman.
          </li>
        </ul>
      </Modal>
    </>
  );
}
