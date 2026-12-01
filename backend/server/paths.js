/**
 * Helper path & pemuatan modul milik Agen Database (`database/db.js`).
 * Semua modul server cukup memanggil `muatDbModule()` sekali agar
 * `better-sqlite3` ter-resolve dari `site/node_modules`.
 */

const fs = require('fs');
const path = require('path');
const Module = require('module');

const BACKEND_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const DATABASE_DIR = fs.existsSync(path.join(BACKEND_ROOT, 'database'))
  ? path.join(BACKEND_ROOT, 'database')
  : path.join(PROJECT_ROOT, 'database');
const SITE_MODULES = fs.existsSync(path.join(BACKEND_ROOT, 'node_modules'))
  ? path.join(BACKEND_ROOT, 'node_modules')
  : path.join(PROJECT_ROOT, 'site', 'node_modules');

process.env.NODE_PATH = process.env.NODE_PATH
  ? `${process.env.NODE_PATH}${path.delimiter}${SITE_MODULES}`
  : SITE_MODULES;
Module._initPaths();

let cached = null;

/**
 * Memuat modul `database/db.js` milik Agen Database.
 * @returns {typeof import('better-sqlite3')|object}
 */
function muatDbModule() {
  if (!cached) {
    // eslint-disable-next-line import/no-dynamic-require, global-require
    cached = require(path.join(DATABASE_DIR, 'db.js'));
  }
  return cached;
}

module.exports = { PROJECT_ROOT, DATABASE_DIR, SITE_MODULES, muatDbModule };
