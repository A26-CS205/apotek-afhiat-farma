# Struktur Teknologi & Panduan Pengerjaan (STRUCTURE.md)
## Proyek: Apotek Afhiat Farma (Capstone Asah 2026 — A26-CS205)

---

### 1. Tumpukan Teknologi (Sesuai Bagian D Project Plan Asah 2026)
- **Frontend (`FS`):**
  - `React` + `Vite` — Antarmuka aplikasi web cepat dan modular.
  - `Tailwind CSS` — Styling menggunakan variabel warna & spasi dari `docs/tokens.css`.
  - `lucide-react` / `react-icons` — Ikon garis monokrom SVG 1.5px (bebas emoji).
- **Backend Aplikasi (`FS`):**
  - `Node.js` + `Express.js` — REST API utama aplikasi, autentikasi login, validasi transaksi stok, dan penghubung ke layanan AI Python.
  - `better-sqlite3` — Penyimpanan data lokal SQLite (`database/apotek.db`).
- **Layanan Model Prediksi AI & Chatbot GenAI (`AE` & `DS`):**
  - `Python` (`Pandas`, `NumPy`, `Scikit-learn`) — Pembersihan dataset, *feature engineering*, pelatihan, dan evaluasi model prediksi kebutuhan obat.
  - `FastAPI` atau `Flask` — REST API layanan prediksi AI agar dapat dipanggil oleh backend Express.js.
  - `API GenAI` — Layanan LLM untuk fitur Chatbot Panduan Penggunaan Website.

---

### 2. Alur Komunikasi Sistem
1. Pengelola login & menginput data produk / stok masuk / stok keluar di **Frontend (React + Vite)**.
2. **Backend (Express.js)** memvalidasi input, memperbarui stok otomatis, dan menyimpan ke **Database (`apotek.db`)**.
3. Backend mengirim data historis penjualan ke **Layanan AI Python (FastAPI/Flask)** melalui REST API.
4. Layanan AI mengembalikan angka prediksi kebutuhan obat → Backend menghitung **rekomendasi pengadaan** dengan rumus *lead time* & *safety stock* dari DS.
5. **Dasbor Utama** menampilkan stok terkini, *low-stock alert*, *insight* penjualan, dan daftar prioritas pengadaan obat.
6. **Chatbot GenAI** menjawab pertanyaan pengelola seputar fitur dan cara pakai website berdasarkan dokumentasi aplikasi.

---

### 3. Struktur Direktori Proyek
```text
apotek-afhiat-farma/
├── docs/                      # [Pemilik: Web Planner & Designer]
│   ├── PRD.md                 # Kebutuhan sistem Capstone A26-CS205
│   ├── CONTENT.md             # Data riil dataset & naskah antarmuka
│   ├── DESIGN.md              # Panduan visual Dark Glassmorphism & aksen merah
│   ├── tokens.css             # Variabel CSS 60-30-10
│   ├── DATABASE.md            # Skema SQLite selaras dataset
│   ├── STRUCTURE.md           # Arsitektur React + Express + Python FastAPI/Flask
│   ├── ACCEPTANCE.md          # Checklist uji fungsional & integrasi
│   ├── design/png/            # Acuan visual desktop & mobile
│   └── reports/               # Laporan audit & review
├── backend/                   # [Pemilik: Database & Web Builder]
│   ├── package.json
│   ├── database/              # schema.sql, seed.sql, db.js
│   ├── scripts/               # bootstrap-db.js & test-api.sh
│   └── server/                # Express.js API, middleware & route handler
├── machine-learning/          # [Pemilik: AI & Data Engineer]
│   ├── data/                  # Dataset bersih & histori penjualan
│   ├── models/                # Model terlatih & evaluation_report.json
│   └── scripts/               # Pelatihan, evaluasi & aturan pengadaan
├── genai/                     # [Pemilik: AI & Data Engineer]
│   ├── api/                   # FastAPI / Flask REST API prediksi + chatbot
│   ├── scripts/
│   └── HANDOFF_AI.md
├── frontend/                  # [Pemilik: Web Builder / FS]
│   ├── package.json
│   ├── PROGRESS.md
│   └── src/                   # Halaman & komponen React
│       ├── views/
│       │   ├── LoginView.jsx
│       │   ├── DashboardView.jsx
│       │   ├── ProductsView.jsx
│       │   ├── StockInView.jsx
│       │   ├── StockOutView.jsx
│       │   ├── StockHistoryView.jsx
│       │   ├── ProcurementView.jsx
│       │   ├── SuppliersView.jsx
│       │   └── PanduanView.jsx
│       └── components/
│           ├── Sidebar.jsx            # Floating glass sidebar & mobile dock
│           ├── TopNavbar.jsx
│           ├── StockInModal.jsx
│           └── StatusDot.jsx
└── check.sh                   # Skrip pemeriksaan build frontend & sintaks backend
```

---

### 4. Urutan Pengerjaan Tim
1. **Web Planner:** Finalisasi `docs/` sesuai Project Plan Asah 2026 & 4 dataset (Selesai).
2. **Web Designer:** Menyesuaikan layar FigCraft dengan halaman Dasbor Stok, Stok Masuk/Keluar, Rekomendasi Pengadaan AI, Supplier, dan Chatbot (menggunakan desain sidebar & warna yang sudah disetujui).
3. **Database:** Membuat `schema.sql` & `seed.sql` sesuai `docs/DATABASE.md` dan 4 gambar dataset.
4. **Web Builder (+ AE/DS):** Membangun frontend React + backend Express.js + integrasi REST API Python (FastAPI/Flask) & Chatbot GenAI.
5. **Reviewer:** Menguji seluruh skenario pada `docs/ACCEPTANCE.md` dan bagian F Project Plan.
