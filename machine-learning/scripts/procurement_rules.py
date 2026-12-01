#!/usr/bin/env python3
"""
Aturan Bisnis Data Science (DS): Lead Time, Safety Stock, Reorder Point, dan Prioritas Pengadaan.
Digunakan bersama oleh skrip evaluasi dan REST API Python.
"""

import math
from typing import Dict


def calculate_safety_stock(
    daily_std: float,
    lead_time_hari: int,
    stok_minimum: int,
    z_score: float = 1.65,
) -> int:
    """
    Hitung Safety Stock (service level 95%, Z = 1.65):
      SS_stat = ceil(Z * sigma_harian * sqrt(lead_time_hari))
    Menjaga batas bawah minimal 50% dari stok_minimum (minimal 2 unit)
    agar SKU dengan varians histori rendah tetap memiliki buffer aman.
    """
    lt = max(1, int(lead_time_hari))
    sigma = max(0.0, float(daily_std))
    ss_stat = math.ceil(z_score * sigma * math.sqrt(lt))
    ss_floor = max(2, math.ceil(0.5 * max(0, int(stok_minimum))))
    return max(ss_stat, ss_floor)


def calculate_procurement_item(
    id_produk: str,
    nama_produk: str,
    stok_saat_ini: int,
    stok_minimum: int,
    daily_demand_pred: float,
    daily_std: float,
    lead_time_hari: int,
    metode_prediksi: str,
    review_period_hari: int = 7,
) -> Dict:
    """
    Hitung rekomendasi pengadaan lengkap untuk satu SKU.
    Selaras dengan kolom tabel `procurement_recommendations`:
      id_produk, prediksi_kebutuhan, safety_stock, lead_time_hari,
      rekomendasi_beli, status_prioritas, metode_prediksi.
    """
    stok_now = max(0, int(stok_saat_ini))
    stok_min = max(0, int(stok_minimum))
    lt = max(1, int(lead_time_hari))
    daily_pred = max(0.0, float(daily_demand_pred))

    safety_stock = calculate_safety_stock(daily_std, lt, stok_min)
    reorder_point = math.ceil(daily_pred * lt + safety_stock)
    horizon_days = review_period_hari + lt
    prediksi_kebutuhan = round(daily_pred * horizon_days, 2)
    target_stock = max(stok_min + safety_stock, math.ceil(prediksi_kebutuhan + safety_stock))

    if stok_now <= safety_stock or stok_now < stok_min:
        status_prioritas = "kritis"
        rekomendasi_beli = max(1, target_stock - stok_now)
    elif stok_now <= reorder_point:
        status_prioritas = "perlu_pesan"
        rekomendasi_beli = max(0, target_stock - stok_now)
    else:
        status_prioritas = "aman"
        rekomendasi_beli = 0

    return {
        "id_produk": id_produk,
        "nama_produk": nama_produk,
        "stok_saat_ini": stok_now,
        "stok_minimum": stok_min,
        "prediksi_harian": round(daily_pred, 2),
        "prediksi_kebutuhan": prediksi_kebutuhan,
        "safety_stock": safety_stock,
        "lead_time_hari": lt,
        "reorder_point": reorder_point,
        "rekomendasi_beli": rekomendasi_beli,
        "status_prioritas": status_prioritas,
        "metode_prediksi": metode_prediksi,
    }
