from datetime import timedelta
import numpy as np
from catboost import CatBoostError, Pool
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.feature_builder import build_inference_dataframe
from app.model_loader import ForecastModelRegistry
from app.schemas import (
    BatchForecastRequest,
    BatchForecastResponse,
    HorizonPrediction,
    MedicineForecastResponseItem,
)

DEFAULT_CALIBRATION_FACTORS = {
    "catboost_hurdle": 1.3652,
    "lgbm_tweedie": 1.4325,
}

app = FastAPI(
    title="Apotek Afhiat Farma Demand Forecasting API",
    version="1.1.0",
    description="Prediksi permintaan obat intermittent 3 hari ke depan (H+1 s.d. H+3) dengan kalibrasi volume.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Ganti dengan domain production website saat deploy
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

registry = ForecastModelRegistry("artifacts_afhiat_farma")


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Mengubah error validasi skema (HTTP 422) menjadi pesan yang mudah dipahami pengguna."""
    errors = exc.errors()
    first_detail = errors[0].get("msg", "Format data tidak sesuai.") if errors else "Format data tidak sesuai."
    return JSONResponse(
        status_code=422,
        content={
            "status": "error",
            "error_code": "INVALID_INPUT",
            "user_message": (
                "Data permintaan prediksi tidak valid. Pastikan setiap obat memiliki "
                "riwayat penjualan tepat 28 hari dengan nilai tidak negatif."
            ),
            "technical_detail": first_detail,
        },
    )


@app.get("/")
def root():
    return {
        "service": "Apotek Afhiat Farma Demand Forecasting API",
        "version": registry.metadata.get("model_version", "1.1.0"),
        "endpoints": {
            "docs": "/docs",
            "health": "/health",
            "predict": "/api/v1/predict",
        },
    }


@app.get("/health")
def health_check():
    cal_factors = registry.metadata.get(
        "volume_calibration_factors", DEFAULT_CALIBRATION_FACTORS
    )
    return {
        "status": "ok",
        "model_version": registry.metadata.get("model_version", "1.1.0"),
        "default_model": registry.metadata.get("default_model", "catboost_hurdle"),
        "available_models": ["catboost_hurdle", "lgbm_tweedie"],
        "calibration_factors": cal_factors,
    }


@app.post("/api/v1/predict", response_model=BatchForecastResponse)
def predict_demand(payload: BatchForecastRequest):
    meta = registry.metadata
    horizons = meta["forecast_horizons"]
    cat_cols = meta["categorical_cols"]
    cal_map = meta.get("volume_calibration_factors", DEFAULT_CALIBRATION_FACTORS)
    cal_factor = float(cal_map[payload.model_type]) if payload.apply_calibration else 1.0

    if not payload.items:
        model_label = (
            meta["best_catboost_experiment"]
            if payload.model_type == "catboost_hurdle"
            else meta["best_lgbm_experiment"]
        )
        return BatchForecastResponse(
            model_used=model_label,
            model_version=meta.get("model_version", "1.1.0"),
            calibration_factor_applied=cal_factor,
            origin_date=payload.origin_date,
            results=[],
        )

    try:
        df_feat = build_inference_dataframe(
            items=payload.items,
            origin_date=payload.origin_date,
            feature_cols=meta["feature_cols"],
            category_mappings=meta["category_mappings"],
            horizons=horizons,
        )

        if payload.model_type == "catboost_hurdle":
            df_cb = df_feat.copy()
            for c in cat_cols:
                # Konversi Categorical -> object -> fillna sebelum str agar kategori/ID baru tidak menjadi NaN
                df_cb[c] = df_cb[c].astype(object).fillna("UNKNOWN").astype(str)
            infer_pool = Pool(df_cb, cat_features=cat_cols)

            p_hat = np.asarray(registry.cb_clf.predict_proba(infer_pool), dtype=np.float64)[:, 1]
            q_hat = np.clip(
                np.asarray(registry.cb_reg.predict(infer_pool), dtype=np.float64).ravel(),
                1.0,
                None,
            )
            raw_preds = p_hat * q_hat
            probs = p_hat.tolist()
            model_label = meta["best_catboost_experiment"]
        else:
            raw_preds = np.clip(
                np.asarray(registry.lgbm_booster.predict(df_feat), dtype=np.float64).ravel(),
                0.0,
                None,
            )
            probs = [None] * len(raw_preds)
            model_label = meta["best_lgbm_experiment"]

    except (CatBoostError, Exception) as exc:
        return JSONResponse(
            status_code=503,
            content={
                "status": "error",
                "error_code": "AI_SERVICE_UNAVAILABLE",
                "user_message": (
                    "Layanan AI prediksi stok sedang mengalami gangguan sementara. "
                    "Silakan coba beberapa saat lagi atau gunakan perhitungan stok manual."
                ),
                "technical_detail": str(exc),
            },
        )

    cal_preds = raw_preds * cal_factor
    thresh = meta["occurrence_alert_threshold"]
    results = []
    idx = 0

    for item in payload.items:
        item_preds = []
        total_raw_3d = 0.0
        total_cal_3d = 0.0
        for h in horizons:
            raw_val = round(float(raw_preds[idx]), 4)
            cal_val = round(float(cal_preds[idx]), 4)
            prob = round(float(probs[idx]), 4) if probs[idx] is not None else None
            total_raw_3d += raw_val
            total_cal_3d += cal_val

            item_preds.append(
                HorizonPrediction(
                    horizon=h,
                    target_date=payload.origin_date + timedelta(days=h),
                    raw_expected_demand=raw_val,
                    calibrated_demand=cal_val,
                    sale_probability=prob,
                    likely_to_sell=(prob >= thresh) if prob is not None else None,
                )
            )
            idx += 1

        results.append(
            MedicineForecastResponseItem(
                id_obat=item.id_obat,
                total_3day_raw_demand=round(total_raw_3d, 4),
                total_3day_calibrated_demand=round(total_cal_3d, 4),
                predictions=item_preds,
            )
        )

    return BatchForecastResponse(
        model_used=model_label,
        model_version=meta.get("model_version", "1.1.0"),
        calibration_factor_applied=cal_factor,
        origin_date=payload.origin_date,
        results=results,
    )