/**
 * Klien REST API layanan AI Python (FastAPI/Flask).
 * Kontrak mengikuti ai-data/HANDOFF_AI.md bagian 4:
 *   GET  /health
 *   POST /api/ai/procurement
 *   GET  /api/ai/insights
 *   POST /api/ai/chatbot
 */

const AI_BASE_URL = process.env.AI_API_BASE_URL || 'http://127.0.0.1:8000';
const AI_TIMEOUT_MS = Number(process.env.AI_API_TIMEOUT_MS || 20000);

class AiServiceError extends Error {
  constructor(message, status = 503) {
    super(message);
    this.name = 'AiServiceError';
    this.status = status;
  }
}

async function request(path, { method = 'GET', body = null } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const res = await fetch(`${AI_BASE_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (err) {
      throw new AiServiceError('Layanan AI mengembalikan respons yang tidak dapat dibaca.');
    }
    if (!res.ok) {
      const pesan = (data && (data.message || data.detail)) || `Layanan AI merespons status ${res.status}.`;
      throw new AiServiceError(pesan, res.status);
    }
    return data;
  } catch (err) {
    if (err instanceof AiServiceError) throw err;
    if (err.name === 'AbortError') {
      throw new AiServiceError('Layanan AI tidak merespons dalam batas waktu.');
    }
    throw new AiServiceError(`Tidak dapat terhubung ke layanan AI (${AI_BASE_URL}).`);
  } finally {
    clearTimeout(timer);
  }
}

const health = () => request('/health');
const insights = () => request('/api/ai/insights');
const procurement = (payload) => request('/api/ai/procurement', { method: 'POST', body: payload || {} });
const chatbot = (question, history = []) =>
  request('/api/ai/chatbot', { method: 'POST', body: { question, history } });

module.exports = { AI_BASE_URL, AiServiceError, health, insights, procurement, chatbot };
