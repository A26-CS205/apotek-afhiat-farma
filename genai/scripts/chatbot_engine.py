#!/usr/bin/env python3
"""
Modul Chatbot GenAI Panduan Penggunaan Website - Apotek Afhiat Farma.
Mendukung integrasi LLM via environment variable (GENAI_API_KEY, GENAI_BASE_URL, GENAI_MODEL)
dengan fallback terstruktur berbasis dokumentasi PRD.md & CONTENT.md.
"""

import json
import os
import urllib.error
import urllib.request
from typing import Dict, List, Optional

WELCOME_MESSAGE = (
    "Halo! Saya asisten panduan Apotek Afhiat Farma. Tanyakan cara mencatat stok "
    "masuk/keluar, membaca status stok menipis, atau cara melihat rekomendasi pengadaan obat."
)

FALLBACK_MESSAGE = (
    "Maaf, layanan asisten sedang tidak tersedia atau pertanyaan di luar panduan sistem. "
    "Silakan buka halaman Panduan Penggunaan atau hubungi tim pengelola."
)

SUGGESTED_QUESTIONS = [
    "Bagaimana cara mencatat stok masuk dari supplier?",
    "Bagaimana cara mencatat stok keluar barang rusak atau kedaluwarsa?",
    "Apa arti status kritis dan perlu pesan di Rekomendasi Pengadaan?",
    "Bagaimana cara melihat produk dengan stok menipis?",
]

SYSTEM_PROMPT = """Anda adalah asisten panduan penggunaan website manajemen stok Apotek Afhiat Farma.
Jawablah hanya pertanyaan seputar cara menggunakan fitur website ini dengan bahasa Indonesia sederhana, ringkas, dan akurat berdasarkan panduan berikut:
1. Login: Masuk menggunakan Kode Staf (contoh: ADM-01 atau STF-01) dan kata sandi/PIN.
2. Dasbor Utama: Menampilkan ringkasan total SKU (62 produk), peringatan stok menipis (kartu putih dengan garis tepi kiri merah dan titik status merah untuk stok di bawah stok_minimum), insight penjualan, dan ringkasan rekomendasi pengadaan.
3. Data Produk: Melihat daftar produk (PRD001-PRD062), mencari nama/ID, filter kategori, serta menambah, mengubah, atau menghapus data obat (IDProduk, NamaProduk, Kategori, Satuan, HargaJual, stok_minimum).
4. Stok Masuk: Memilih produk, memilih supplier resmi (PT. IBS, PT. Marga, PT. Cahaya Sintesa, PT. SPM, PT. MSA), mengisi jumlah masuk (> 0), tanggal pencatatan, dan tanggal kedaluwarsa. Stok bertambah otomatis setelah disimpan.
5. Stok Keluar: Memilih produk, mengisi jumlah keluar (> 0 dan tidak melebihi stok saat ini), tanggal kedaluwarsa, alasan (penjualan, kedaluwarsa, rusak, penyesuaian), dan keterangan keluar. Stok berkurang otomatis setelah disimpan.
6. Riwayat Stok & Penjualan: Melihat log gabungan transaksi penjualan (TRX...), stok masuk, dan stok keluar.
7. Rekomendasi Pengadaan Obat (AI): Menampilkan prediksi kebutuhan obat, safety stock, lead time supplier, rekomendasi jumlah beli, dan status prioritas (kritis, perlu_pesan, aman).
8. Data Supplier: Mengelola daftar pemasok resmi, kontak, alamat, dan estimasi lead time (hari).

Jika pertanyaan berada di luar panduan website Apotek Afhiat Farma (misalnya konsultasi medis/resep dokter atau topik umum di luar aplikasi), tolak dengan sopan dan arahkan ke pesan panduan pengelola."""

KNOWLEDGE_BASE = [
    {
        "keywords": ["login", "masuk akun", "sandi", "pin", "kode staf", "adm-01", "stf-01", "logout"],
        "answer": (
            "Untuk masuk ke sistem, buka halaman Login lalu masukkan Kode Staf (misalnya ADM-01 atau STF-01) "
            "dan kata sandi/PIN Anda. Jika input kosong atau salah, sistem akan menolak dengan pesan kesalahan. "
            "Untuk keluar atau berganti akun, gunakan tombol Logout di bilah atas."
        ),
    },
    {
        "keywords": ["stok masuk", "barang datang", "penerimaan", "tambah stok"],
        "answer": (
            "Untuk mencatat stok masuk: buka menu Stok Masuk -> pilih Produk dan Supplier resmi -> "
            "isi Jumlah Masuk (harus lebih dari 0), Tanggal Pencatatan, dan Tanggal Kedaluwarsa -> klik Simpan. "
            "Stok produk akan bertambah otomatis setelah transaksi tersimpan."
        ),
    },
    {
        "keywords": ["stok keluar", "rusak", "kedaluwarsa", "penyesuaian", "barang keluar"],
        "answer": (
            "Untuk mencatat stok keluar: buka menu Stok Keluar -> pilih Produk -> isi Jumlah Keluar "
            "(tidak boleh nol, minus, atau melebihi stok tersedia) -> pilih Alasan Keluar "
            "(penjualan, kedaluwarsa, rusak, atau penyesuaian) dan isi Keterangan Keluar -> klik Simpan. "
            "Stok produk akan berkurang otomatis."
        ),
    },
    {
        "keywords": ["menipis", "low stock", "low-stock", "alert", "dasbor", "dashboard", "peringatan", "merah"],
        "answer": (
            "Produk dengan stok di bawah batas stok_minimum otomatis muncul pada panel Peringatan Stok Menipis "
            "di Dasbor Utama (ditandai garis tepi kiri merah dan titik status 6px). Dasbor juga menampilkan "
            "ringkasan total SKU, insight penjualan, dan ringkasan rekomendasi pengadaan."
        ),
    },
    {
        "keywords": ["rekomendasi", "pengadaan", "ai", "prediksi", "safety stock", "lead time", "kritis", "perlu pesan", "beli"],
        "answer": (
            "Menu Rekomendasi Pengadaan menampilkan daftar prioritas obat yang perlu dibeli berdasarkan prediksi "
            "kebutuhan AI, lead time supplier, dan safety stock:\n"
            "- Kritis: stok saat ini <= safety stock atau di bawah stok minimum (segera pesan).\n"
            "- Perlu Pesan: stok saat ini <= titik pesan ulang (Reorder Point).\n"
            "- Aman: stok masih mencukupi."
        ),
    },
    {
        "keywords": ["produk", "obat", "katalog", "tambah produk", "edit produk", "hapus produk", "harga"],
        "answer": (
            "Buka menu Data Produk untuk melihat katalog PRD001-PRD062, mencari nama/kode produk, atau memfilter "
            "berdasarkan kategori. Anda dapat menambah, mengubah (termasuk melengkapi HargaJual), atau menghapus produk "
            "dengan memastikan seluruh kolom wajib terisi."
        ),
    },
    {
        "keywords": ["riwayat", "history", "log", "trx", "transaksi", "penjualan"],
        "answer": (
            "Menu Riwayat Stok & Penjualan menampilkan log gabungan dari seluruh transaksi penjualan (ID TRX...), "
            "stok masuk dari supplier, dan stok keluar beserta alasan serta keterangannya untuk keperluan audit."
        ),
    },
    {
        "keywords": ["supplier", "pemasok", "pbf", "pt. ibs", "marga", "cahaya sintesa", "spm", "msa"],
        "answer": (
            "Menu Data Supplier digunakan untuk melihat, menambah, mengubah, dan menghapus data pemasok resmi "
            "(seperti PT. IBS, PT. Marga, PT. Cahaya Sintesa, PT. SPM, PT. MSA) beserta kontak, alamat, dan "
            "estimasi lead time pengiriman (hari)."
        ),
    },
    {
        "keywords": ["halo", "hai", "help", "bantuan", "panduan", "mulai", "fitur"],
        "answer": WELCOME_MESSAGE,
    },
]


def _call_external_genai(question: str, history: Optional[List[Dict]] = None) -> Optional[str]:
    """Panggil endpoint GenAI OpenAI-compatible jika GENAI_API_KEY tersedia."""
    api_key = os.getenv("GENAI_API_KEY", "").strip()
    if not api_key:
        return None

    base_url = os.getenv("GENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("GENAI_MODEL", "gpt-4o-mini")

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if history:
        for msg in history[-4:]:
            role = msg.get("role")
            content = str(msg.get("content", "")).strip()
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": question})

    payload = json.dumps({
        "model": model,
        "messages": messages,
        "temperature": 0.2,
        "max_tokens": 350,
    }).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            choices = data.get("choices") or []
            if choices and choices[0].get("message", {}).get("content"):
                return choices[0]["message"]["content"].strip()
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError):
        return None
    return None


def _match_knowledge_base(question: str) -> Optional[str]:
    q_lower = question.lower().strip()
    best_score = 0
    best_answer = None
    for entry in KNOWLEDGE_BASE:
        score = sum(1 for kw in entry["keywords"] if kw in q_lower)
        if score > best_score:
            best_score = score
            best_answer = entry["answer"]
    return best_answer if best_score > 0 else None


def answer_chatbot(question: str, history: Optional[List[Dict]] = None) -> Dict:
    """Hasilkan jawaban chatbot dengan LLM jika tersedia, atau fallback dokumentasi."""
    clean_q = (question or "").strip()
    if not clean_q:
        return {
            "status": "ok",
            "reply": WELCOME_MESSAGE,
            "source": "welcome",
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    llm_reply = _call_external_genai(clean_q, history=history)
    if llm_reply:
        return {
            "status": "ok",
            "reply": llm_reply,
            "source": "genai_llm",
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    kb_reply = _match_knowledge_base(clean_q)
    if kb_reply:
        return {
            "status": "ok",
            "reply": kb_reply,
            "source": "knowledge_base_fallback",
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    return {
        "status": "fallback",
        "reply": FALLBACK_MESSAGE,
        "source": "out_of_scope_fallback",
        "suggested_questions": SUGGESTED_QUESTIONS,
    }
