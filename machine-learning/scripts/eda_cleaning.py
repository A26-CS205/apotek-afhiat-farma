#!/usr/bin/env python3
"""
Skrip Cleaning & Exploratory Data Analysis (EDA) - Apotek Afhiat Farma.
Sumber data: database/schema.sql & database/seed.sql (read-only via SQLite in-memory).
Keluaran: ai-data/data/*.csv dan ai-data/data/eda_summary.json
"""

import csv
import json
import math
import random
import sqlite3
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
DB_SCHEMA = BASE_DIR / "database" / "schema.sql"
DB_SEED = BASE_DIR / "database" / "seed.sql"
DATA_DIR = Path(__file__).resolve().parents[1] / "data"


def load_seed_into_memory() -> sqlite3.Connection:
    """Muat schema.sql dan seed.sql ke SQLite in-memory tanpa menyentuh file DB asli."""
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.executescript(DB_SCHEMA.read_text(encoding="utf-8"))
    conn.executescript(DB_SEED.read_text(encoding="utf-8"))
    return conn


def normalize_unit(unit: str) -> str:
    """Normalisasi penulisan satuan agar konsisten saat agregasi."""
    return unit.strip().lower()


def export_clean_datasets(conn: sqlite3.Connection) -> dict:
    """Ekstrak, bersihkan, dan simpan dataset ke ai-data/data/."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Products
    products = [dict(r) for r in conn.execute("SELECT * FROM products ORDER BY id_produk").fetchall()]
    for p in products:
        p["satuan_norm"] = normalize_unit(p["satuan"])
        p["harga_belum_diisi"] = 1 if int(p["harga_jual"]) == 0 else 0
        p["is_low_stock"] = 1 if int(p["stok_saat_ini"]) < int(p["stok_minimum"]) else 0

    with (DATA_DIR / "products_clean.csv").open("w", newline="", encoding="utf-8") as f:
        fields = [
            "id_produk", "nama_produk", "kategori", "satuan", "satuan_norm",
            "harga_jual", "harga_belum_diisi", "stok_saat_ini", "stok_minimum", "is_low_stock"
        ]
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(products)

    # 2. Suppliers
    suppliers = [dict(r) for r in conn.execute("SELECT * FROM suppliers ORDER BY id").fetchall()]
    with (DATA_DIR / "suppliers_clean.csv").open("w", newline="", encoding="utf-8") as f:
        fields = ["id", "nama_supplier", "kontak", "alamat", "lead_time_hari"]
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(suppliers)

    # 3. Sales (riil 1 hari: 2026-11-05)
    sales_real = [dict(r) for r in conn.execute("SELECT * FROM sales ORDER BY id").fetchall()]
    for s in sales_real:
        s["satuan_norm"] = normalize_unit(s["satuan"])
        s["is_simulated"] = 0

    with (DATA_DIR / "sales_real_clean.csv").open("w", newline="", encoding="utf-8") as f:
        fields = [
            "id", "tanggal", "id_transaksi", "id_produk", "nama_produk",
            "jumlah_terjual", "satuan", "satuan_norm", "harga_satuan", "total_penjualan", "is_simulated"
        ]
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(sales_real)

    # 4. Stock Movements (gabungan stock_in + stock_out)
    stock_in = [dict(r) for r in conn.execute("SELECT * FROM stock_in ORDER BY id").fetchall()]
    stock_out = [dict(r) for r in conn.execute("SELECT * FROM stock_out ORDER BY id").fetchall()]
    movements = []
    for row in stock_in:
        movements.append({
            "tanggal": row["tanggal_pencatatan"],
            "jenis": "stok_masuk",
            "referensi": f"IN-{row['id']}",
            "id_produk": row["id_produk"],
            "nama_produk": row["nama_produk"],
            "perubahan_stok": int(row["jumlah_masuk"]),
            "satuan_norm": normalize_unit(row["satuan"]),
            "tanggal_kedaluwarsa": row["tanggal_kedaluwarsa"] or "",
            "alasan_atau_supplier": row["nama_supplier"],
            "keterangan": f"Masuk dari {row['nama_supplier']}",
        })
    for row in stock_out:
        movements.append({
            "tanggal": row["tanggal_pencatatan"],
            "jenis": "stok_keluar",
            "referensi": f"OUT-{row['id']}",
            "id_produk": row["id_produk"],
            "nama_produk": row["nama_produk"],
            "perubahan_stok": -int(row["jumlah_keluar"]),
            "satuan_norm": normalize_unit(row["satuan"]),
            "tanggal_kedaluwarsa": row["tanggal_kedaluwarsa"] or "",
            "alasan_atau_supplier": row["alasan_keluar"],
            "keterangan": row["keterangan_keluar"],
        })
    movements.sort(key=lambda x: (x["tanggal"], x["referensi"]))

    with (DATA_DIR / "stock_movements_clean.csv").open("w", newline="", encoding="utf-8") as f:
        fields = [
            "tanggal", "jenis", "referensi", "id_produk", "nama_produk",
            "perubahan_stok", "satuan_norm", "tanggal_kedaluwarsa",
            "alasan_atau_supplier", "keterangan"
        ]
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(movements)

    return {
        "products": products,
        "suppliers": suppliers,
        "sales_real": sales_real,
        "stock_in": stock_in,
        "stock_out": stock_out,
        "movements": movements,
    }


def generate_simulated_sales_30d(products: list, sales_real: list) -> list:
    """
    Bangkitkan data penjualan SIMULASI 30 hari (2026-10-07 s/d 2026-11-05)
    karena data penjualan riil baru tersedia 1 hari (2026-11-05).
    Data ini diberi label jelas is_simulated=1 agar tidak diklaim sebagai data produksi asli.
    """
    rng = random.Random(20261105)
    end_date = date(2026, 11, 5)
    start_date = end_date - timedelta(days=29)

    real_on_end = {(r["id_produk"]): r for r in sales_real}

    category_base_rate = {
        "Obat Nyeri": 2.1,
        "Obat Batuk Berdahak": 1.8,
        "Vitamin & Suplemen": 2.0,
        "Obat Tekanan": 1.3,
        "Obat Pencernaan": 1.4,
        "Alat Kesehatan": 1.2,
        "Perawatan & Minyak": 1.1,
        "Obat Herbal": 1.5,
        "Obat Asam Urat": 1.0,
        "Obat Kolestrol": 0.9,
        "Obat Radang": 1.0,
        "Obat Alergi & Radang": 0.9,
        "Obat Kulit": 0.8,
        "Obat Vertigo": 0.7,
        "Obat Pengencer Darah": 0.8,
        "Anti Virus": 0.6,
        "Obat Diabetes": 1.1,
        "Perawatan Gigi & Mulut": 0.7,
    }

    sim_rows = []
    for p in products:
        pid = p["id_produk"]
        base = category_base_rate.get(p["kategori"], 1.0)
        # Variasi kecepatan laku per SKU berdasarkan stok_minimum dan seed deterministik
        sku_factor = 0.7 + (int(p["stok_minimum"]) / 15.0) + rng.uniform(-0.15, 0.25)

        for d_idx in range(30):
            cur_date = start_date + timedelta(days=d_idx)
            date_str = cur_date.isoformat()

            # Pada 2026-11-05, gunakan angka riil jika SKU ada di sheet Penjualan
            if date_str == "2026-11-05" and pid in real_on_end:
                r = real_on_end[pid]
                sim_rows.append({
                    "tanggal": date_str,
                    "id_produk": pid,
                    "nama_produk": p["nama_produk"],
                    "kategori": p["kategori"],
                    "jumlah_terjual": int(r["jumlah_terjual"]),
                    "harga_satuan": int(r["harga_satuan"]),
                    "total_penjualan": int(r["total_penjualan"]),
                    "is_simulated": 0,
                })
                continue

            # Efek akhir pekan (Sabtu/Minggu sedikit lebih ramai di apotek) dan tren ringan
            weekday = cur_date.weekday()
            weekend_boost = 1.25 if weekday in (4, 5) else (1.1 if weekday == 6 else 1.0)
            trend = 1.0 + 0.005 * d_idx
            lam = max(0.15, base * sku_factor * weekend_boost * trend)

            # Sampling Poisson sederhana
            L = math.exp(-lam)
            k = 0
            prob = 1.0
            while prob > L:
                k += 1
                prob *= rng.random()
            qty = max(0, k - 1)

            harga = int(p["harga_jual"])
            sim_rows.append({
                "tanggal": date_str,
                "id_produk": pid,
                "nama_produk": p["nama_produk"],
                "kategori": p["kategori"],
                "jumlah_terjual": qty,
                "harga_satuan": harga,
                "total_penjualan": qty * harga,
                "is_simulated": 1,
            })

    with (DATA_DIR / "sales_simulated_30d.csv").open("w", newline="", encoding="utf-8") as f:
        fields = [
            "tanggal", "id_produk", "nama_produk", "kategori",
            "jumlah_terjual", "harga_satuan", "total_penjualan", "is_simulated"
        ]
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(sim_rows)

    return sim_rows


def build_eda_summary(raw: dict, sim_sales: list) -> dict:
    """Susun ringkasan EDA untuk dasbor dan dokumentasi HANDOFF_AI.md."""
    products = raw["products"]
    suppliers = raw["suppliers"]
    sales_real = raw["sales_real"]
    stock_out = raw["stock_out"]

    low_stock = [
        {
            "id_produk": p["id_produk"],
            "nama_produk": p["nama_produk"],
            "kategori": p["kategori"],
            "stok_saat_ini": int(p["stok_saat_ini"]),
            "stok_minimum": int(p["stok_minimum"]),
            "defisit": int(p["stok_minimum"]) - int(p["stok_saat_ini"]),
        }
        for p in products
        if int(p["stok_saat_ini"]) < int(p["stok_minimum"])
    ]
    low_stock.sort(key=lambda x: (-x["defisit"], x["id_produk"]))

    cat_counts = Counter(p["kategori"] for p in products)
    cat_sales_real = defaultdict(lambda: {"total_unit": 0, "total_nominal": 0})
    prod_cat = {p["id_produk"]: p["kategori"] for p in products}
    for s in sales_real:
        cat = prod_cat.get(s["id_produk"], "Lainnya")
        cat_sales_real[cat]["total_unit"] += int(s["jumlah_terjual"])
        cat_sales_real[cat]["total_nominal"] += int(s["total_penjualan"])

    sim_by_prod = defaultdict(int)
    for r in sim_sales:
        sim_by_prod[r["id_produk"]] += int(r["jumlah_terjual"])

    prod_name = {p["id_produk"]: p["nama_produk"] for p in products}
    top_sim = sorted(
        [{"id_produk": k, "nama_produk": prod_name[k], "total_30d_simulasi": v} for k, v in sim_by_prod.items()],
        key=lambda x: (-x["total_30d_simulasi"], x["id_produk"]),
    )[:5]
    bottom_sim = sorted(
        [{"id_produk": k, "nama_produk": prod_name[k], "total_30d_simulasi": v} for k, v in sim_by_prod.items()],
        key=lambda x: (x["total_30d_simulasi"], x["id_produk"]),
    )[:5]

    avg_lead_time = sum(int(s["lead_time_hari"]) for s in suppliers) / max(1, len(suppliers))
    total_damaged_units = sum(int(o["jumlah_keluar"]) for o in stock_out if o["alasan_keluar"] == "rusak")

    summary = {
        "data_status": {
            "real_sales_days": 1,
            "real_sales_date": "2026-11-05",
            "real_sales_rows": len(sales_real),
            "simulated_sales_days": 30,
            "simulated_note": "Dataset 30 hari di sales_simulated_30d.csv adalah DATA SIMULASI untuk pelatihan model ML karena data penjualan riil baru tersedia 1 hari.",
        },
        "inventory_overview": {
            "total_sku": len(products),
            "total_stok_unit": sum(int(p["stok_saat_ini"]) for p in products),
            "low_stock_count": len(low_stock),
            "low_stock_items": low_stock,
            "sku_missing_price_count": sum(1 for p in products if int(p["harga_jual"]) == 0),
            "categories_distribution": dict(cat_counts.most_common()),
        },
        "suppliers_overview": {
            "total_suppliers": len(suppliers),
            "avg_lead_time_hari": round(avg_lead_time, 2),
        },
        "real_sales_2026_11_05": {
            "total_transactions": len({s["id_transaksi"] for s in sales_real}),
            "total_units_sold": sum(int(s["jumlah_terjual"]) for s in sales_real),
            "total_revenue_rp": sum(int(s["total_penjualan"]) for s in sales_real),
            "by_category": dict(cat_sales_real),
        },
        "stock_out_damage_analysis": {
            "total_stock_out_events": len(stock_out),
            "total_damaged_units": total_damaged_units,
        },
        "simulated_30d_insights": {
            "top_5_products": top_sim,
            "bottom_5_products": bottom_sim,
        },
    }

    with (DATA_DIR / "eda_summary.json").open("w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2, ensure_ascii=False)
    return summary


def main() -> None:
    conn = load_seed_into_memory()
    raw = export_clean_datasets(conn)
    sim_sales = generate_simulated_sales_30d(raw["products"], raw["sales_real"])
    summary = build_eda_summary(raw, sim_sales)
    print(json.dumps({
        "status": "ok",
        "total_sku": summary["inventory_overview"]["total_sku"],
        "low_stock_count": summary["inventory_overview"]["low_stock_count"],
        "real_sales_rows": summary["data_status"]["real_sales_rows"],
        "simulated_rows": len(sim_sales),
        "avg_lead_time_hari": summary["suppliers_overview"]["avg_lead_time_hari"],
    }, indent=2))


if __name__ == "__main__":
    main()
