from datetime import date
from typing import List, Literal
from pydantic import BaseModel, Field, field_validator


class MedicineForecastRequestItem(BaseModel):
    id_obat: str = Field(..., examples=["PRD001"])
    kategori: str = Field(..., examples=["Obat Tekanan"])
    satuan: str = Field(..., examples=["Strip"])
    harga_jual: float = Field(..., ge=0, examples=[5000])
    isi_per_box: int = Field(..., ge=1, examples=[10])
    sales_history_28d: List[float] = Field(
        ...,
        description="Urutan kronologis penjualan harian 28 hari terakhir (indeks 0 = H-27, indeks 27 = hari terakhir tutup toko).",
    )

    @field_validator("sales_history_28d")
    @classmethod
    def check_length_28(cls, v: List[float]) -> List[float]:
        if len(v) != 28:
            raise ValueError(f"sales_history_28d wajib berisi tepat 28 angka, diterima {len(v)}.")
        if any(x < 0 for x in v):
            raise ValueError("Nilai penjualan historis tidak boleh negatif.")
        return v


class BatchForecastRequest(BaseModel):
    origin_date: date = Field(
        ...,
        description="Tanggal penutupan terakhir data historis (hari t-1).",
    )
    model_type: Literal["catboost_hurdle", "lgbm_tweedie"] = "catboost_hurdle"
    apply_calibration: bool = Field(
        default=True,
        description="Terapkan faktor koreksi volume dari set validasi untuk mencegah under-forecasting stok.",
    )
    items: List[MedicineForecastRequestItem]


class HorizonPrediction(BaseModel):
    horizon: int
    target_date: date
    raw_expected_demand: float
    calibrated_demand: float
    sale_probability: float | None = None
    likely_to_sell: bool | None = None


class MedicineForecastResponseItem(BaseModel):
    id_obat: str
    total_3day_raw_demand: float
    total_3day_calibrated_demand: float
    predictions: List[HorizonPrediction]


class BatchForecastResponse(BaseModel):
    model_used: str
    model_version: str
    calibration_factor_applied: float
    origin_date: date
    results: List[MedicineForecastResponseItem]