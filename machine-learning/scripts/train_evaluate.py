#!/usr/bin/env python3
"""
Pelatihan & Evaluasi Model Prediksi Kebutuhan Obat (AE/DS) - Apotek Afhiat Farma.
Membandingkan >= 2 model (Ridge Regression vs Random Forest Regressor + Moving Average baseline)
dengan metrik evaluasi yang sama (MAE, RMSE, R2) pada split kronologis.

CATATAN DATA:
Data historis penjualan riil baru tersedia 1 hari (2026-11-05), sehingga pelatihan
dan evaluasi ini menggunakan dataset simulasi 30 hari (sales_simulated_30d.csv)
dan diberi label jelas `trained_on_simulated_data: true`.
"""

import csv
import json
import math
import random
import statistics
from collections import defaultdict
from datetime import date
from pathlib import Path
from typing import Dict, List, Tuple

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
MODELS_DIR = Path(__file__).resolve().parents[1] / "models"

FEATURE_NAMES = [
    "lag_1",
    "lag_3",
    "rolling_mean_7",
    "rolling_std_7",
    "day_of_week",
    "is_weekend",
    "stok_minimum",
]


def load_training_rows() -> List[Dict]:
    """Muat sales_simulated_30d.csv & products_clean.csv lalu bangun fitur lag & rolling."""
    products = {}
    with (DATA_DIR / "products_clean.csv").open("r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            products[row["id_produk"]] = row

    series_by_sku: Dict[str, List[Dict]] = defaultdict(list)
    with (DATA_DIR / "sales_simulated_30d.csv").open("r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            row["jumlah_terjual"] = float(row["jumlah_terjual"])
            series_by_sku[row["id_produk"]].append(row)

    dataset = []
    for pid, rows in sorted(series_by_sku.items()):
        rows.sort(key=lambda r: r["tanggal"])
        stok_min = float(products[pid]["stok_minimum"])
        qtys = [r["jumlah_terjual"] for r in rows]

        for idx in range(7, len(rows)):
            window_7 = qtys[idx - 7 : idx]
            d = date.fromisoformat(rows[idx]["tanggal"])
            dow = d.weekday()
            dataset.append({
                "tanggal": rows[idx]["tanggal"],
                "day_index": idx,
                "id_produk": pid,
                "features": [
                    qtys[idx - 1],
                    qtys[idx - 3],
                    sum(window_7) / 7.0,
                    statistics.pstdev(window_7),
                    float(dow),
                    1.0 if dow >= 4 else 0.0,
                    stok_min,
                ],
                "target": qtys[idx],
            })
    return dataset


def compute_metrics(y_true: List[float], y_pred: List[float]) -> Dict[str, float]:
    """Hitung MAE, RMSE, dan R2."""
    n = len(y_true)
    if n == 0:
        return {"mae": 0.0, "rmse": 0.0, "r2": 0.0}
    abs_err = [abs(yt - yp) for yt, yp in zip(y_true, y_pred)]
    sq_err = [(yt - yp) ** 2 for yt, yp in zip(y_true, y_pred)]
    mae = sum(abs_err) / n
    rmse = math.sqrt(sum(sq_err) / n)
    mean_y = sum(y_true) / n
    ss_tot = sum((yt - mean_y) ** 2 for yt in y_true)
    ss_res = sum(sq_err)
    r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 1e-9 else 0.0
    return {"mae": round(mae, 4), "rmse": round(rmse, 4), "r2": round(r2, 4)}


def solve_linear_system(A: List[List[float]], b: List[float]) -> List[float]:
    """Eliminasi Gauss-Jordan untuk menyelesaikan A x = b."""
    n = len(b)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(M[r][col]))
        M[col], M[pivot] = M[pivot], M[col]
        diag = M[col][col] if abs(M[col][col]) > 1e-12 else 1e-12
        for j in range(col, n + 1):
            M[col][j] /= diag
        for r in range(n):
            if r != col:
                factor = M[r][col]
                for j in range(col, n + 1):
                    M[r][j] -= factor * M[col][j]
    return [M[i][n] for i in range(n)]


def fit_ridge_pure(X: List[List[float]], y: List[float], alpha: float = 5.0) -> Dict:
    """Latih Ridge Regression dengan standardisasi fitur (murni Python)."""
    n = len(X)
    d = len(X[0])
    means = [sum(X[i][j] for i in range(n)) / n for j in range(d)]
    stds = [
        max(1e-6, math.sqrt(sum((X[i][j] - means[j]) ** 2 for i in range(n)) / n))
        for j in range(d)
    ]
    Xs = [[(X[i][j] - means[j]) / stds[j] for j in range(d)] + [1.0] for i in range(n)]

    p = d + 1
    XtX = [[0.0] * p for _ in range(p)]
    Xty = [0.0] * p
    for i in range(n):
        row = Xs[i]
        yi = y[i]
        for a in range(p):
            Xty[a] += row[a] * yi
            for b in range(p):
                XtX[a][b] += row[a] * row[b]
    for j in range(d):
        XtX[j][j] += alpha

    weights = solve_linear_system(XtX, Xty)
    return {"means": means, "stds": stds, "weights": weights[:-1], "intercept": weights[-1], "alpha": alpha}


def predict_ridge_pure(model: Dict, X: List[List[float]]) -> List[float]:
    preds = []
    for row in X:
        val = model["intercept"]
        for j, xj in enumerate(row):
            val += ((xj - model["means"][j]) / model["stds"][j]) * model["weights"][j]
        preds.append(max(0.0, val))
    return preds


def build_tree(X: List[List[float]], y: List[float], depth: int, max_depth: int, min_samples: int, rng: random.Random) -> Dict:
    """Bangun satu CART regression tree sederhana dengan feature subsampling."""
    n = len(y)
    mean_val = sum(y) / n
    if depth >= max_depth or n < min_samples or max(y) - min(y) < 1e-6:
        return {"leaf": True, "value": mean_val}

    num_features = len(X[0])
    k_feats = max(2, int(math.sqrt(num_features)) + 1)
    feat_candidates = rng.sample(range(num_features), min(k_feats, num_features))

    best_sse = float("inf")
    best_feat = None
    best_thresh = None
    best_split = None

    for f_idx in feat_candidates:
        vals = sorted({row[f_idx] for row in X})
        if len(vals) <= 1:
            continue
        # Cek hingga 8 titik kuantil untuk kecepatan & generalisasi
        step = max(1, len(vals) // 8)
        thresholds = [(vals[i] + vals[min(i + 1, len(vals) - 1)]) / 2.0 for i in range(0, len(vals) - 1, step)]
        for th in thresholds:
            left_idx = [i for i, row in enumerate(X) if row[f_idx] <= th]
            right_idx = [i for i, row in enumerate(X) if row[f_idx] > th]
            if len(left_idx) < 3 or len(right_idx) < 3:
                continue
            ly = [y[i] for i in left_idx]
            ry = [y[i] for i in right_idx]
            lm = sum(ly) / len(ly)
            rm = sum(ry) / len(ry)
            sse = sum((v - lm) ** 2 for v in ly) + sum((v - rm) ** 2 for v in ry)
            if sse < best_sse:
                best_sse = sse
                best_feat = f_idx
                best_thresh = th
                best_split = (left_idx, right_idx)

    if best_feat is None:
        return {"leaf": True, "value": mean_val}

    left_idx, right_idx = best_split
    return {
        "leaf": False,
        "feature": best_feat,
        "threshold": best_thresh,
        "left": build_tree([X[i] for i in left_idx], [y[i] for i in left_idx], depth + 1, max_depth, min_samples, rng),
        "right": build_tree([X[i] for i in right_idx], [y[i] for i in right_idx], depth + 1, max_depth, min_samples, rng),
    }


def predict_tree(tree: Dict, row: List[float]) -> float:
    node = tree
    while not node["leaf"]:
        if row[node["feature"]] <= node["threshold"]:
            node = node["left"]
        else:
            node = node["right"]
    return node["value"]


def fit_rf_pure(X: List[List[float]], y: List[float], n_trees: int = 25, max_depth: int = 5) -> Dict:
    rng = random.Random(42)
    n = len(X)
    trees = []
    for _ in range(n_trees):
        sample_idx = [rng.randrange(n) for _ in range(n)]
        Xs = [X[i] for i in sample_idx]
        ys = [y[i] for i in sample_idx]
        trees.append(build_tree(Xs, ys, 0, max_depth, 8, rng))
    return {"trees": trees, "n_trees": n_trees, "max_depth": max_depth}


def predict_rf_pure(model: Dict, X: List[List[float]]) -> List[float]:
    preds = []
    trees = model["trees"]
    for row in X:
        val = sum(predict_tree(t, row) for t in trees) / len(trees)
        preds.append(max(0.0, val))
    return preds


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    dataset = load_training_rows()

    train_rows = [r for r in dataset if r["day_index"] <= 22]
    test_rows = [r for r in dataset if r["day_index"] >= 23]

    X_train = [r["features"] for r in train_rows]
    y_train = [r["target"] for r in train_rows]
    X_test = [r["features"] for r in test_rows]
    y_test = [r["target"] for r in test_rows]

    # 1. Baseline: Moving Average 7 hari (fitur index 2)
    ma_preds = [max(0.0, row[2]) for row in X_test]
    ma_metrics = compute_metrics(y_test, ma_preds)

    # 2. Model 1: Ridge Regression (menggunakan sklearn jika tersedia, fallback pure Python)
    backend_engine = "pure_python_stdlib"
    try:
        from sklearn.ensemble import RandomForestRegressor
        from sklearn.linear_model import Ridge
        from sklearn.preprocessing import StandardScaler
        from sklearn.pipeline import make_pipeline

        backend_engine = "scikit-learn"
        ridge_pipe = make_pipeline(StandardScaler(), Ridge(alpha=5.0))
        ridge_pipe.fit(X_train, y_train)
        ridge_preds = [max(0.0, float(v)) for v in ridge_pipe.predict(X_test)]

        rf_sk = RandomForestRegressor(n_estimators=50, max_depth=6, random_state=42)
        rf_sk.fit(X_train, y_train)
        rf_preds = [max(0.0, float(v)) for v in rf_sk.predict(X_test)]

        # Tetap simpan parameter Ridge pure agar API portable di environment tanpa sklearn
        ridge_model = fit_ridge_pure(X_train, y_train, alpha=5.0)
        rf_model = fit_rf_pure(X_train, y_train, n_trees=25, max_depth=5)
    except ImportError:
        ridge_model = fit_ridge_pure(X_train, y_train, alpha=5.0)
        ridge_preds = predict_ridge_pure(ridge_model, X_test)

        rf_model = fit_rf_pure(X_train, y_train, n_trees=25, max_depth=5)
        rf_preds = predict_rf_pure(rf_model, X_test)

    ridge_metrics = compute_metrics(y_test, ridge_preds)
    rf_metrics = compute_metrics(y_test, rf_preds)

    candidates = [
        {"name": "Ridge", "metrics": ridge_metrics, "artifact": ridge_model},
        {"name": "RandomForest", "metrics": rf_metrics, "artifact": rf_model},
    ]
    best = min(candidates, key=lambda c: (c["metrics"]["rmse"], c["metrics"]["mae"]))

    best_model_payload = {
        "model_name": best["name"],
        "feature_names": FEATURE_NAMES,
        "trained_on_simulated_data": True,
        "engine_used": backend_engine,
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "metrics_on_simulated_test": best["metrics"],
        "artifact": best["artifact"],
    }
    with (MODELS_DIR / "best_procurement_model.json").open("w", encoding="utf-8") as f:
        json.dump(best_model_payload, f, indent=2)

    report = {
        "trained_on_simulated_data": True,
        "disclaimer": "Metrik evaluasi dihitung pada dataset simulasi 30 hari (sales_simulated_30d.csv) karena data riil Apotek Afhiat Farma baru tersedia 1 hari (2026-11-05). Tidak diklaim sebagai performa data produksi.",
        "split": {
            "method": "chronological",
            "train_rows": len(X_train),
            "test_rows": len(X_test),
            "train_days": "2026-10-14 s/d 2026-10-29",
            "test_days": "2026-10-30 s/d 2026-11-05",
        },
        "models_comparison": [
            {"model": "MovingAverage_7d_Baseline", **ma_metrics},
            {"model": "Ridge", **ridge_metrics},
            {"model": "RandomForest", **rf_metrics},
        ],
        "selected_best_model": best["name"],
    }
    with (MODELS_DIR / "evaluation_report.json").open("w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
