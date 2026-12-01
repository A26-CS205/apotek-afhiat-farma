#!/usr/bin/env bash
# Uji fungsional otomatis sesuai docs/ACCEPTANCE.md (bagian 2 & 3).
# Secara default menjalankan server uji terisolasi dengan DB sementara di /tmp
# agar database/apotek.db tetap bersih (62 produk).
# Untuk menguji server yang sudah berjalan: BASE=http://127.0.0.1:3001 ./scripts/test-api.sh
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SITE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ORIG_DB="$(cd "$SITE_DIR/../database" && pwd)/apotek.db"

TEMP_DB=""
SERVER_PID=""

cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
    wait "$SERVER_PID" >/dev/null 2>&1 || true
  fi
  if [ -n "$TEMP_DB" ]; then
    rm -f "$TEMP_DB" "${TEMP_DB}-wal" "${TEMP_DB}-shm"
  fi
}
trap cleanup EXIT

if [ -z "${BASE:-}" ]; then
  TEST_PORT="${TEST_PORT:-3099}"
  TEMP_DB="/tmp/apotek-test-$$.db"
  if [ -f "$ORIG_DB" ]; then
    cp "$ORIG_DB" "$TEMP_DB"
  fi
  (
    cd "$SITE_DIR"
    PORT="$TEST_PORT" DB_PATH="$TEMP_DB" node server/index.js >/tmp/apotek-test-server-$$.log 2>&1
  ) &
  SERVER_PID=$!
  BASE="http://127.0.0.1:${TEST_PORT}"
  for _ in $(seq 1 30); do
    if curl -s -o /dev/null "$BASE/api/health"; then
      break
    fi
    sleep 0.25
  done
  rm -f "/tmp/apotek-test-server-$$.log"
  ISOLATED=1
else
  ISOLATED=0
fi

PASS=0
FAIL=0

cek() {
  if [ "$2" = "$3" ]; then
    PASS=$((PASS + 1))
    echo "PASS  $1"
  else
    FAIL=$((FAIL + 1))
    echo "FAIL  $1 (dapat: $2, harap: $3)"
  fi
}

kode() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

# 1. Login
TOKEN=$(curl -s -X POST "$BASE/api/auth/login" -H 'Content-Type: application/json' \
  -d '{"username":"ADM-01","password":"pengelola"}' | python3 -c 'import sys,json;print(json.load(sys.stdin).get("token",""))')
[ -n "$TOKEN" ] && cek "Login username/password benar" "ok" "ok" || cek "Login username/password benar" "kosong" "ok"
cek "Login kredensial salah ditolak" "$(kode -X POST "$BASE/api/auth/login" -H 'Content-Type: application/json' -d '{"username":"ADM-01","password":"salah"}')" "401" "401"
cek "Login input kosong ditolak" "$(kode -X POST "$BASE/api/auth/login" -H 'Content-Type: application/json' -d '{"username":"","password":""}')" "400" "400"
cek "Endpoint tanpa token ditolak" "$(kode "$BASE/api/products")" "401" "401"

H="Authorization: Bearer $TOKEN"

# 2. Produk CRUD
cek "Daftar produk termuat" "$(kode "$BASE/api/products" -H "$H")" "200" "200"
cek "Tambah produk" "$(kode -X POST "$BASE/api/products" -H "$H" -H 'Content-Type: application/json' -d '{"id_produk":"PRD900","nama_produk":"Uji Produk","kategori":"Obat Nyeri","satuan":"strip","harga_jual":1000,"stok_saat_ini":10,"stok_minimum":3}')" "201" "201"
cek "Tambah produk kolom kosong ditolak" "$(kode -X POST "$BASE/api/products" -H "$H" -H 'Content-Type: application/json' -d '{"nama_produk":""}')" "400" "400"
cek "Tambah produk harga/minimum kosong ditolak" "$(kode -X POST "$BASE/api/products" -H "$H" -H 'Content-Type: application/json' -d '{"id_produk":"PRD901","nama_produk":"Uji Kosong","kategori":"Obat Nyeri","satuan":"strip","harga_jual":"","stok_minimum":""}')" "400" "400"
cek "Edit produk" "$(kode -X PUT "$BASE/api/products/PRD900" -H "$H" -H 'Content-Type: application/json' -d '{"harga_jual":2000}')" "200" "200"

# 3. Stok masuk / keluar
cek "Stok masuk valid" "$(kode -X POST "$BASE/api/stock/masuk" -H "$H" -H 'Content-Type: application/json' -d '{"id_produk":"PRD900","supplier_id":1,"nama_supplier":"PT. IBS","jumlah_masuk":5,"satuan":"strip","tanggal_pencatatan":"2026-11-16"}')" "201" "201"
cek "Stok masuk jumlah 0 ditolak" "$(kode -X POST "$BASE/api/stock/masuk" -H "$H" -H 'Content-Type: application/json' -d '{"id_produk":"PRD900","supplier_id":1,"nama_supplier":"PT. IBS","jumlah_masuk":0,"tanggal_pencatatan":"2026-11-16"}')" "400" "400"
cek "Stok keluar valid" "$(kode -X POST "$BASE/api/stock/keluar" -H "$H" -H 'Content-Type: application/json' -d '{"id_produk":"PRD900","jumlah_keluar":2,"tanggal_pencatatan":"2026-11-16","alasan_keluar":"rusak","keterangan_keluar":"Uji otomatis"}')" "201" "201"
cek "Stok keluar melebihi stok ditolak" "$(kode -X POST "$BASE/api/stock/keluar" -H "$H" -H 'Content-Type: application/json' -d '{"id_produk":"PRD900","jumlah_keluar":9999,"tanggal_pencatatan":"2026-11-16","alasan_keluar":"rusak","keterangan_keluar":"Uji otomatis"}')" "400" "400"
cek "Stok keluar alasan tidak valid ditolak" "$(kode -X POST "$BASE/api/stock/keluar" -H "$H" -H 'Content-Type: application/json' -d '{"id_produk":"PRD900","jumlah_keluar":1,"tanggal_pencatatan":"2026-11-16","alasan_keluar":"entah","keterangan_keluar":"Uji otomatis"}')" "400" "400"

# 4. Stok berubah sesuai transaksi
STOK=$(curl -s "$BASE/api/products/PRD900" -H "$H" | python3 -c 'import sys,json;print(json.load(sys.stdin)["data"]["stok_saat_ini"])')
cek "Stok otomatis 10+5-2 = 13" "$STOK" "13" "13"

# 5. Riwayat & dashboard
cek "Riwayat gabungan termuat" "$(kode "$BASE/api/history?limit=5" -H "$H")" "200" "200"
cek "Unduh CSV" "$(kode "$BASE/api/history/export.csv" -H "$H")" "200" "200"
cek "Dasbor termuat" "$(kode "$BASE/api/dashboard" -H "$H")" "200" "200"

# 6. Pengadaan AI & chatbot
cek "Status layanan AI" "$(kode "$BASE/api/procurement/status" -H "$H")" "200" "200"
cek "Refresh prediksi AI" "$(kode -X POST "$BASE/api/procurement/refresh" -H "$H")" "200" "200"
cek "Daftar rekomendasi" "$(kode "$BASE/api/procurement" -H "$H")" "200" "200"
cek "Chatbot menjawab" "$(kode -X POST "$BASE/api/chatbot" -H "$H" -H 'Content-Type: application/json' -d '{"question":"Bagaimana cara mencatat stok masuk?"}')" "200" "200"
cek "Chatbot pertanyaan kosong ditolak" "$(kode -X POST "$BASE/api/chatbot" -H "$H" -H 'Content-Type: application/json' -d '{"question":""}')" "400" "400"

# 7. Supplier CRUD
cek "Tambah supplier" "$(kode -X POST "$BASE/api/suppliers" -H "$H" -H 'Content-Type: application/json' -d '{"nama_supplier":"PT. Uji Otomatis","lead_time_hari":3}')" "201" "201"

# 8. Hapus data uji
cek "Hapus produk uji (ada riwayat -> ditolak)" "$(kode -X DELETE "$BASE/api/products/PRD900" -H "$H")" "409" "409"
SUPID=$(curl -s "$BASE/api/suppliers" -H "$H" | python3 -c 'import sys,json;d=json.load(sys.stdin);print(next((s["id"] for s in d["data"] if s["nama_supplier"]=="PT. Uji Otomatis"),0))')
cek "Hapus supplier uji" "$(kode -X DELETE "$BASE/api/suppliers/$SUPID" -H "$H")" "200" "200"

echo "-----------------------------------------"
echo "PASS: $PASS  FAIL: $FAIL"
if [ "$ISOLATED" -eq 0 ]; then
  echo "Catatan: pengujian berjalan ke target $BASE; jalankan 'npm run bootstrap' jika perlu mereset data uji PRD900."
fi
[ "$FAIL" -eq 0 ]
