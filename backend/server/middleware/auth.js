/**
 * Middleware autentikasi sederhana berbasis token HMAC-SHA256.
 * Token dibuat saat login dan berisi id, username, role, serta waktu kedaluwarsa.
 * Tidak menyimpan kata sandi di token.
 */

const crypto = require('crypto');

const SECRET = process.env.SESSION_SECRET || 'apotek-afhiat-farma-dev-secret';
const TTL_MS = 8 * 60 * 60 * 1000; // 8 jam

function base64url(buf) {
  return Buffer.from(buf).toString('base64url');
}

function sign(payload) {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}

/**
 * Membuat token sesi untuk pengguna terautentikasi.
 * @param {{id:number,username:string,role:string,nama_lengkap:string}} user
 */
function createToken(user) {
  const payload = base64url(
    JSON.stringify({
      uid: user.id,
      u: user.username,
      r: user.role,
      n: user.nama_lengkap,
      exp: Date.now() + TTL_MS,
    })
  );
  return `${payload}.${sign(payload)}`;
}

/**
 * Memverifikasi token sesi.
 * @param {string} token
 * @returns {object|null}
 */
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = sign(payload);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  let data;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch (err) {
    return null;
  }
  if (!data || !data.exp || data.exp < Date.now()) return null;
  return data;
}

/**
 * Men.Require token valid pada `req.headers.authorization`.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = verifyToken(token);
  if (!session) {
    return res.status(401).json({ message: 'Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.' });
  }
  req.user = {
    id: session.uid,
    username: session.u,
    role: session.r,
    nama_lengkap: session.n,
  };
  return next();
}

module.exports = { createToken, verifyToken, requireAuth };
