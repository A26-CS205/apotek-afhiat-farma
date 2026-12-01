/**
 * Halaman Login Pengelola Apotek (gerbang tunggal ADM-01 / STF-01).
 * Sesuai design/spec/login.md & docs/ACCEPTANCE.md bagian 2.
 */

import { useState } from 'react';
import { ArrowRight, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginView() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }
    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message || 'Username atau password salah.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-transparent px-5 py-10">
      <div className="app-card w-full max-w-[440px] p-6 sm:p-9">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="rounded-2xl bg-white/95 px-5 py-2.5 shadow-subtle">
            <img
              src="/logo-afhiat-farma-full.png"
              alt="Apotek Afhiat Farma"
              width={168}
              height={56}
              className="h-12 w-auto object-contain"
            />
          </div>
          <div>
            <h1 className="text-h2 font-bold text-ink-main">Masuk Sistem Stok &amp; Pengadaan</h1>
            <p className="mt-2 text-body leading-5 text-ink-muted">
              Masukkan kode staf dan password untuk mengelola stok obat Apotek Afhiat Farma.
            </p>
          </div>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
          <label className="block">
            <span className="form-label">Username / Kode Staf</span>
            <span className="relative block">
              <User
                size={16}
                strokeWidth={1.5}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ADM-01 (apt. Siti Rahmawati)"
                autoComplete="username"
                className="form-input pl-9"
              />
            </span>
          </label>

          <label className="block">
            <span className="form-label">Password / PIN Keamanan</span>
            <span className="relative block">
              <Lock
                size={16}
                strokeWidth={1.5}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                autoComplete="current-password"
                className="form-input pl-9"
              />
            </span>
          </label>

          {error ? (
            <p role="alert" className="rounded-md border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-body text-rose-200">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Memproses…' : 'Masuk ke Sistem'}
            <ArrowRight size={16} strokeWidth={1.5} />
          </button>

          <p className="text-center text-caption text-ink-muted">
            Akun tersedia: ADM-01 (Pemilik/APJ) atau STF-01 (Staf Stok).
          </p>
          <p className="text-center text-caption text-ink-muted">
            Lupa akses atau akun terkunci? Hubungi Pemilik / Apoteker Penanggung Jawab (APJ).
          </p>
        </form>
      </div>
    </main>
  );
}
