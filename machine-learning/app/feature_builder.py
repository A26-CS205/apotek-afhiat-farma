from datetime import date, timedelta
from typing import Dict, List
import numpy as np
import pandas as pd
from app.schemas import MedicineForecastRequestItem


def compute_history_features(history_28d: List[float]) -> Dict[str, float]:
    """Menghitung seluruh fitur historis identik dengan dataset_fitur_v1_campuran.csv."""
    arr = np.asarray(history_28d, dtype=float)  # indeks 27 = kemarin (lag_1)

    lag_1 = arr[-1]
    lag_2 = arr[-2]
    lag_3 = arr[-3]
    lag_7 = arr[-7]
    lag_14 = arr[-14]
    lag_28 = arr[-28]

    w7 = arr[-7:]
    w14 = arr[-14:]
    w28 = arr[-28:]

    rm_7 = float(np.mean(w7))
    rm_14 = float(np.mean(w14))
    rm_28 = float(np.mean(w28))
    rstd_28 = float(np.std(w28, ddof=1))

    hari_jual_7 = float(np.sum(w7 > 0))
    hari_jual_14 = float(np.sum(w14 > 0))
    hari_jual_28 = float(np.sum(w28 > 0))

    pos_28 = w28[w28 > 0]
    rata_qty_jual_28 = float(np.mean(pos_28)) if len(pos_28) > 0 else 0.0

    # Hari yang sama dalam 4 minggu terakhir (indeks -7, -14, -21, -28)
    rm_hari_sama_4 = float(np.mean([arr[-7], arr[-14], arr[-21], arr[-28]]))

    # Jarak hari sejak transaksi positif terakhir (1 jika kemarin laku, 28 jika 0 selama 28 hari)
    pos_indices = np.where(w28 > 0)[0]
    hari_sejak_jual = float(28 - pos_indices[-1]) if len(pos_indices) > 0 else 28.0

    return {
        "lag_1": lag_1,
        "lag_2": lag_2,
        "lag_3": lag_3,
        "lag_7": lag_7,
        "lag_14": lag_14,
        "lag_28": lag_28,
        "rm_7": rm_7,
        "rm_14": rm_14,
        "rm_28": rm_28,
        "rstd_28": rstd_28,
        "hari_jual_7": hari_jual_7,
        "hari_jual_14": hari_jual_14,
        "hari_jual_28": hari_jual_28,
        "rata_qty_jual_28": rata_qty_jual_28,
        "rm_hari_sama_4": rm_hari_sama_4,
        "hari_sejak_jual": hari_sejak_jual,
    }


def build_inference_dataframe(
    items: List[MedicineForecastRequestItem],
    origin_date: date,
    feature_cols: List[str],
    category_mappings: Dict[str, List[str]],
    horizons: List[int] = [1, 2, 3],
) -> pd.DataFrame:
    rows = []
    for item in items:
        hist_feats = compute_history_features(item.sales_history_28d)
        for h in horizons:
            target_dt = origin_date + timedelta(days=h)
            hari_minggu = target_dt.weekday()
            tgl_bulan = target_dt.day

            row = {
                "id_obat": item.id_obat,
                "kategori": item.kategori,
                "satuan": item.satuan,
                "harga_jual": float(item.harga_jual),
                "isi_per_box": int(item.isi_per_box),
                **hist_feats,
                "horizon": h,
                "target_hari_minggu": hari_minggu,
                "target_akhir_pekan": 1 if hari_minggu >= 5 else 0,
                "target_tgl_bulan": tgl_bulan,
                "target_periode_gajian": 1 if (tgl_bulan >= 25 or tgl_bulan <= 5) else 0,
            }
            rows.append(row)

    df = pd.DataFrame(rows)[feature_cols]
    for col, cats in category_mappings.items():
        df[col] = pd.Categorical(df[col].astype(str), categories=cats)
    return df