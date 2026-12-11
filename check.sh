#!/usr/bin/env bash
# Pemeriksaan cepat dari Web Builder: build frontend + syntax check backend.
set -e
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "[check] build frontend"
(cd "$ROOT_DIR/frontend" && npx vite build >/dev/null)

echo "[check] syntax check backend"
for f in $(find "$ROOT_DIR/backend/server" "$ROOT_DIR/backend/scripts" -name '*.js'); do
  node --check "$f"
done

echo "[check] OK"
