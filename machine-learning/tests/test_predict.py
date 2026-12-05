import sys
from pathlib import Path

# Pastikan root proyek terbaca saat pytest dijalankan dari dalam folder tests/
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

SAMPLE_HISTORY_ACTIVE = [
    0, 1, 0, 0, 2, 0, 0,
    0, 0, 1, 0, 0, 0, 1,
    0, 2, 0, 0, 0, 1, 0,
    0, 0, 1, 0, 2, 0, 1,
]

SAMPLE_HISTORY_ZERO = [0] * 28


def test_health_check():
    """Memastikan service aktif dan artefak model + kalibrasi termuat."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "ok"
    assert data["default_model"] == "catboost_hurdle"
    assert "catboost_hurdle" in data["available_models"]
    assert "lgbm_tweedie" in data["available_models"]
    assert data["calibration_factors"]["catboost_hurdle"] > 1.0


def test_predict_catboost_hurdle_calibrated():
    """Menguji model utama CatBoost Hurdle dengan kalibrasi volume aktif."""
    payload = {
        "origin_date": "2026-11-27",
        "model_type": "catboost_hurdle",
        "apply_calibration": True,
        "items": [
            {
                "id_obat": "PRD001",
                "kategori": "Obat Tekanan",
                "satuan": "Strip",
                "harga_jual": 5000,
                "isi_per_box": 10,
                "sales_history_28d": SAMPLE_HISTORY_ACTIVE,
            },
            {
                "id_obat": "PRD002",
                "kategori": "Vitamin",
                "satuan": "Botol",
                "harga_jual": 25000,
                "isi_per_box": 1,
                "sales_history_28d": SAMPLE_HISTORY_ZERO,
            },
        ],
    }

    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    body = response.json()

    assert body["model_used"] == "CB_Hurdle_Weighted_w0.05"
    assert body["calibration_factor_applied"] > 1.0
    assert len(body["results"]) == 2

    expected_dates = ["2026-11-28", "2026-11-29", "2026-11-30"]
    for item_res in body["results"]:
        preds = item_res["predictions"]
        assert len(preds) == 3
        assert [p["horizon"] for p in preds] == [1, 2, 3]
        assert [p["target_date"] for p in preds] == expected_dates

        for p in preds:
            assert p["raw_expected_demand"] >= 0.0
            assert p["calibrated_demand"] >= p["raw_expected_demand"]
            assert p["sale_probability"] is not None
            assert 0.0 <= p["sale_probability"] <= 1.0
            assert isinstance(p["likely_to_sell"], bool)

        sum_cal = round(sum(p["calibrated_demand"] for p in preds), 4)
        assert abs(item_res["total_3day_calibrated_demand"] - sum_cal) <= 1e-3


def test_predict_without_calibration():
    """Memastikan flag apply_calibration=False mengembalikan prediksi mentah (faktor 1.0)."""
    payload = {
        "origin_date": "2026-11-27",
        "model_type": "catboost_hurdle",
        "apply_calibration": False,
        "items": [
            {
                "id_obat": "PRD001",
                "kategori": "Obat Tekanan",
                "satuan": "Strip",
                "harga_jual": 5000,
                "isi_per_box": 10,
                "sales_history_28d": SAMPLE_HISTORY_ACTIVE,
            }
        ],
    }

    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    body = response.json()

    assert body["calibration_factor_applied"] == 1.0
    item_res = body["results"][0]
    assert item_res["total_3day_calibrated_demand"] == item_res["total_3day_raw_demand"]


def test_predict_lgbm_tweedie_comparison():
    """Menguji model pembanding LightGBM Weighted."""
    payload = {
        "origin_date": "2026-11-27",
        "model_type": "lgbm_tweedie",
        "apply_calibration": True,
        "items": [
            {
                "id_obat": "PRD001",
                "kategori": "Obat Tekanan",
                "satuan": "Strip",
                "harga_jual": 5000,
                "isi_per_box": 10,
                "sales_history_28d": SAMPLE_HISTORY_ACTIVE,
            }
        ],
    }

    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    body = response.json()

    assert body["model_used"] == "LGBM_TwoStage_FineTune"
    for p in body["results"][0]["predictions"]:
        assert p["raw_expected_demand"] >= 0.0
        assert p["calibrated_demand"] >= 0.0
        assert p["sale_probability"] is None
        assert p["likely_to_sell"] is None


def test_validation_error_invalid_history_length():
    """Menolak input jika panjang histori penjualan bukan 28 hari."""
    payload = {
        "origin_date": "2026-11-27",
        "items": [
            {
                "id_obat": "PRD001",
                "kategori": "Obat Tekanan",
                "satuan": "Strip",
                "harga_jual": 5000,
                "isi_per_box": 10,
                "sales_history_28d": [0, 1, 2],  # hanya 3 hari
            }
        ],
    }

    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 422


def test_validation_error_negative_sales():
    """Menolak input jika terdapat nilai penjualan negatif."""
    bad_history = [-1] + [0] * 27
    payload = {
        "origin_date": "2026-11-27",
        "items": [
            {
                "id_obat": "PRD001",
                "kategori": "Obat Tekanan",
                "satuan": "Strip",
                "harga_jual": 5000,
                "isi_per_box": 10,
                "sales_history_28d": bad_history,
            }
        ],
    }

    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 422