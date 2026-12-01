/**
 * Komponen UI bersama: Modal, SegmentedControl, Pagination, EmptyState, Toast.
 * Semua abide token docs/tokens.css dan aturan anti-teks-terpotong.
 */

import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';

export function Modal({ open, title, subtitle, onClose, children, footer, width = 'max-w-[440px]' }) {
  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Tutup dialog"
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 flex w-full ${width} max-h-[90vh] flex-col rounded-t-2xl border border-white/[0.1] bg-[#161D2C]/[0.82] shadow-hover backdrop-blur-xl sm:rounded-2xl`}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 className="text-h3 font-bold text-ink-main">{title}</h2>
            {subtitle ? <p className="mt-1 text-caption text-ink-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors duration-fast hover:bg-white/[0.08] hover:text-ink-main"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-4">{children}</div>
        {footer ? <footer className="shrink-0 border-t border-white/[0.08] px-5 py-4">{footer}</footer> : null}
      </div>
    </div>
  );
}

/**
 * Segmented control ramping (tinggi 36px) untuk filter.
 * @param {{value:string,onChange:Function,options:{value:string,label:string,count?:number|string}[]}} props
 */
export function SegmentedControl({ value, onChange, options }) {
  return (
    <div
      role="tablist"
      className="no-scrollbar flex w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-md border border-white/[0.08] bg-white/[0.04] p-1 lg:inline-flex lg:w-auto"
    >
      {options.map((opt) => {
        const aktif = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={aktif}
            onClick={() => onChange(opt.value)}
            className={`inline-flex h-pill-h shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-sm px-2.5 text-[12px] font-medium transition-colors duration-fast sm:px-3 sm:text-[13px] lg:text-body ${
              aktif
                ? 'bg-white/[0.12] text-ink-main shadow-subtle'
                : 'text-ink-muted hover:text-ink-secondary'
            }`}
          >
            {opt.label}
            {opt.count !== undefined && opt.count !== null ? (
              <span className={aktif ? 'text-ink-muted' : 'text-ink-muted/80'}>({opt.count})</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Pagination({ page, totalPages, onChange, info }) {
  if (!totalPages || totalPages <= 1) {
    return info ? <p className="px-4 py-3 text-caption text-ink-muted">{info}</p> : null;
  }
  const pages = [];
  const start = Math.max(1, Math.min(page - 1, totalPages - 2));
  for (let i = start; i < start + 3 && i <= totalPages; i += 1) pages.push(i);

  return (
    <div className="flex flex-col items-start justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center">
      {info ? <p className="text-caption text-ink-muted">{info}</p> : <span />}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="min-h-[44px] rounded-md px-3 text-body font-medium text-ink-secondary transition-colors duration-fast hover:bg-canvas-subtle disabled:opacity-40"
        >
          Sebelumnya
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`min-h-[44px] min-w-[44px] rounded-md px-2 text-body font-semibold transition-colors duration-fast ${
              p === page ? 'bg-brand text-brand-foreground' : 'text-ink-secondary hover:bg-canvas-subtle'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="min-h-[44px] rounded-md px-3 text-body font-medium text-ink-secondary transition-colors duration-fast hover:bg-canvas-subtle disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ title, description, icon: Icon }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {Icon ? <Icon size={22} strokeWidth={1.5} className="text-ink-muted" /> : null}
      <p className="text-body font-semibold text-ink-secondary">{title}</p>
      {description ? <p className="max-w-sm text-caption text-ink-muted">{description}</p> : null}
    </div>
  );
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const tone =
    toast.tone === 'error'
      ? 'border-rose-400/40 bg-rose-500/15 text-rose-200 backdrop-blur-md'
      : toast.tone === 'info'
        ? 'border-white/[0.12] bg-[#161D2C]/95 text-ink-secondary backdrop-blur-md'
        : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 backdrop-blur-md';

  return (
    <div
      role="status"
      className={`fixed bottom-20 left-1/2 z-50 w-[calc(100%-32px)] max-w-sm -translate-x-1/2 rounded-lg border px-4 py-3 text-body shadow-hover sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0 ${tone}`}
    >
      {toast.message}
    </div>
  );
}

export function Field({ label, hint, error, required, children }) {
  return (
    <label className="block">
      <span className="form-label">
        {label}
        {required ? <span className="text-brand-crimson"> *</span> : null}
      </span>
      {children}
      {hint && !error ? <span className="mt-1 block text-caption text-ink-muted">{hint}</span> : null}
      {error ? <span className="mt-1 block text-caption text-brand-crimson">{error}</span> : null}
    </label>
  );
}

/**
 * Sepasang tombol ikon Edit & Hapus (32x32px, rounded-lg) dengan tooltip
 * dan animasi hover + klik responsif sebelum membuka modal aksi.
 */
export function TableActionButtons({
  onEdit,
  onDelete,
  editLabel = 'Edit',
  deleteLabel = 'Hapus',
}) {
  const [pressed, setPressed] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const triggerAction = (kind, callback) => {
    if (!callback) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setPressed(kind);
    timerRef.current = setTimeout(() => {
      setPressed(null);
      callback();
    }, 150);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => triggerAction('edit', onEdit)}
        title={editLabel}
        aria-label={editLabel}
        className="group relative flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-slate-300 transition-all duration-200 hover:scale-105 hover:border-sky-400/35 hover:bg-sky-500/15 hover:text-sky-300 active:scale-90"
      >
        {pressed === 'edit' ? (
          <span
            aria-hidden="true"
            className="animate-action-ripple pointer-events-none absolute inset-0 rounded-lg border border-sky-400/70 bg-sky-400/20"
          />
        ) : null}
        <Pencil
          size={15}
          strokeWidth={1.6}
          className={`transition-transform duration-200 group-hover:-rotate-12 group-hover:scale-110 ${
            pressed === 'edit' ? 'animate-icon-pop' : ''
          }`}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-[#0F172A]/95 px-2 py-0.5 text-[11px] font-medium text-ink-main opacity-0 shadow-subtle transition-all duration-150 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {editLabel}
        </span>
      </button>

      <button
        type="button"
        onClick={() => triggerAction('delete', onDelete)}
        title={deleteLabel}
        aria-label={deleteLabel}
        className="group relative flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-slate-300 transition-all duration-200 hover:scale-105 hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-400 active:scale-90"
      >
        {pressed === 'delete' ? (
          <span
            aria-hidden="true"
            className="animate-action-ripple pointer-events-none absolute inset-0 rounded-lg border border-rose-400/70 bg-rose-400/20"
          />
        ) : null}
        <Trash2
          size={15}
          strokeWidth={1.6}
          className={`transition-transform duration-200 group-hover:scale-110 group-hover:animate-trash-wiggle ${
            pressed === 'delete' ? 'animate-trash-wiggle scale-90' : ''
          }`}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-[#0F172A]/95 px-2 py-0.5 text-[11px] font-medium text-ink-main opacity-0 shadow-subtle transition-all duration-150 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {deleteLabel}
        </span>
      </button>
    </div>
  );
}
