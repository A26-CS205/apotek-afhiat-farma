# Apotek Afhiat Farma

Sistem Pengelolaan Stok Obat Terdigitalisasi untuk mengurangi pencatatan yang terlewat dan mempercepat pengadaan obat di **Apotek Afhiat Farma** (*Capstone Project Asah 2026 — Tim A26-CS205*).

---

## Tumpukan Teknologi

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router, Lucide React
- **Backend:** Node.js, Express.js, SQLite (`better-sqlite3`), Argon2id (`argon2`), Helmet, Express Rate Limit
- **AI & Machine Learning:** Python (Scikit-learn Ridge Regression, Pandas, NumPy), layanan API prediksi & chatbot (`genai/api/app.py`)

---

## Struktur Folder

```text
apotek-afhiat-farma/
├── backend/                   # Server Express.js, skrip DB & uji API
│   ├── database/              # Skema SQLite (schema.sql) & seed 658 produk (seed.sql)
│   ├── scripts/               # bootstrap-db.js & test-api.sh
│   ├── server/                # Entry point, route handler, middleware & aiClient
│   ├── .env.example
│   └── package.json
├── frontend/                  # Aplikasi web React + Vite + Tailwind CSS
│   ├── public/                # Aset statis (logo & latar)
│   ├── src/                   # Views, komponen UI, API client & tokens CSS
│   ├── PROGRESS.md            # Catatan progres & verifikasi frontend
│   └── package.json
├── machine-learning/          # Dataset bersih, skrip pelatihan & model evaluasi
├── genai/                     # Layanan REST API AI & panduan integrasi (HANDOFF_AI.md)
├── docs/                      # Dokumentasi proyek, desain PNG & laporan review
│   ├── design/png/            # Acuan visual desktop & mobile
│   └── reports/               # Laporan audit/review
├── check.sh                   # Pemeriksaan cepat: build frontend + syntax check backend
├── CONTRIBUTING.md            # Panduan kontribusi tim
└── README.md
```

---

## Cara Menjalankan Aplikasi

### 1. Backend (Express.js + SQLite)

```bash
cd backend
cp .env.example .env
npm install
npm run bootstrap   # Membuat database SQLite & hash Argon2id akun demo
npm run dev         # Menjalankan server API di http://127.0.0.1:3001
```

### 2. Frontend (React + Vite)

Buka terminal baru dari root repositori:

```bash
cd frontend
npm install
npm run dev         # Menjalankan frontend di http://127.0.0.1:5173 (proxy /api ke :3001)
```

### 3. Layanan AI Python (Opsional)

Tanpa layanan AI, aplikasi tetap berjalan normal dengan perhitungan cadangan (`MovingAverage_Fallback`). Untuk mengaktifkan model prediksi & chatbot:

```bash
cd genai/api
pip install -r requirements.txt
python3 app.py      # Berjalan di http://127.0.0.1:8000
```

---

## Akun Demo

| Kode Staf | Kata Sandi | Peran |
|---|---|---|
| `ADM-01` | `pengelola` | Pemilik / Apoteker Penanggung Jawab (APJ) |
| `STF-01` | `staf` | Staf / Pengelola Stok |

---

## Pemeriksaan & Pengujian

```bash
./check.sh                     # Build frontend (Vite) + cek sintaks seluruh JS backend
bash backend/scripts/test-api.sh   # 26 pengujian fungsional API pada DB sementara (/tmp)
```

---

## Dokumentasi & Pratinjau Antarmuka

- [PRD (Kebutuhan Sistem)](docs/PRD.md)
- [Konten & Naskah Antarmuka](docs/CONTENT.md)
- [Panduan Desain Visual](docs/DESIGN.md)
- [Skema Basis Data](docs/DATABASE.md)
- [Struktur Teknologi](docs/STRUCTURE.md)
- [Checklist Uji Penerimaan](docs/ACCEPTANCE.md)
- [Panduan Kontribusi](CONTRIBUTING.md)

**Tangkapan Layar Utama (`docs/design/png/`):**

| Login | Dasbor Utama |
|---|---|
| ![Login](docs/design/png/login-desktop.png) | ![Dasbor](docs/design/png/dasbor-desktop.png) |

| Data Produk | Saran Order Obat |
|---|---|
| ![Produk](docs/design/png/produk-desktop.png) | ![Saran Order](docs/design/png/pengadaan-desktop.png) |
