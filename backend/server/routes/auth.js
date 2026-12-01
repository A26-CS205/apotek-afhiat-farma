/**
 * Rute autentikasi: POST /api/auth/login, GET /api/auth/me
 */

const express = require('express');
const argon2 = require('argon2');
const { getDb } = require('../db');
const { createToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return res.status(400).json({ message: 'Username dan password wajib diisi.' });
    }

    const db = getDb();
    const user = db
      .prepare('SELECT id, username, password_hash, nama_lengkap, role FROM users WHERE username = ?')
      .get(username);

    if (!user) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    let valid = false;
    try {
      valid = await argon2.verify(user.password_hash, password);
    } catch (err) {
      valid = false;
    }
    if (!valid) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    const token = createToken(user);
    return res.json({
      message: 'Berhasil masuk.',
      token,
      user: {
        id: user.id,
        username: user.username,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user || null });
});

module.exports = router;
