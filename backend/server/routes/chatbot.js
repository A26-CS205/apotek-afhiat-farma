/**
 * Rute Chatbot GenAI panduan website: /api/chatbot
 * Memanggil REST API Python (ai-data/HANDOFF_AI.md bagian D).
 * Jika layanan AI gagal, sistem mengirim pesan fallback resmi (tidak crash).
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const aiClient = require('../services/aiClient');

const router = express.Router();

const SUGGESTED_QUESTIONS = [
  'Bagaimana cara mencatat stok masuk dari supplier?',
  'Bagaimana cara mencatat stok keluar barang rusak atau kedaluwarsa?',
  'Apa arti status kritis dan perlu pesan di Rekomendasi Pengadaan?',
  'Bagaimana cara melihat produk dengan stok menipis?',
];

const FALLBACK_REPLY =
  'Maaf, layanan asisten sedang tidak tersedia atau pertanyaan di luar panduan sistem. ' +
  'Silakan buka halaman Panduan Penggunaan atau hubungi tim pengelola.';

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Permintaan terlalu sering. Mohon tunggu sebentar sebelum bertanya lagi.' },
});

router.post('/', limiter, async (req, res) => {
  const question = String(req.body?.question || '').trim();
  const history = Array.isArray(req.body?.history)
    ? req.body.history
        .filter((h) => h && typeof h === 'object')
        .slice(-10)
        .map((h) => ({
          role: h.role === 'assistant' ? 'assistant' : 'user',
          content: String(h.content || '').slice(0, 1000),
        }))
    : [];

  if (!question) {
    return res.status(400).json({ message: 'Pertanyaan tidak boleh kosong.' });
  }
  if (question.length > 500) {
    return res.status(400).json({ message: 'Pertanyaan terlalu panjang (maksimal 500 karakter).' });
  }

  try {
    const data = await aiClient.chatbot(question, history);
    return res.json({
      status: 'ok',
      reply: data.reply || FALLBACK_REPLY,
      source: data.source || 'knowledge_base_fallback',
      suggested_questions: Array.isArray(data.suggested_questions) && data.suggested_questions.length
        ? data.suggested_questions
        : SUGGESTED_QUESTIONS,
    });
  } catch (err) {
    return res.json({
      status: 'fallback',
      reply: FALLBACK_REPLY,
      source: 'service_unavailable',
      suggested_questions: SUGGESTED_QUESTIONS,
      message: err.message,
    });
  }
});

router.get('/saran', (req, res) => {
  res.json({ data: SUGGESTED_QUESTIONS });
});

module.exports = router;
