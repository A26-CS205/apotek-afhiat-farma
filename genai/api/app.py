#!/usr/bin/env python3
"""
REST API Layanan Prediksi Pengadaan & Chatbot GenAI - Apotek Afhiat Farma.
Mendukung FastAPI + Uvicorn (produksi) dan fallback HTTPServer stdlib (pengujian lokal tanpa pip).
"""

import csv
import json
import os
import sqlite3
import statistics
import sys
from collections import defaultdict
from datetime import date, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Optional

AI_DATA_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = AI_DATA_DIR.parent
ML_DIR = REPO_ROOT / "machine-learning"

SCRIPTS_DIR = AI_DATA_DIR / "scripts"
ML_SCRIPTS_DIR = ML_DIR / "scripts"
DATA_DIR = ML_DIR / "data" if (ML_DIR / "data").exists() else AI_DATA_DIR / "data"
MODELS_DIR = ML_DIR / "models" if (ML_DIR / "models").exists() else AI_DATA_DIR / "models"
DEFAULT_DB_PATH = (
    REPO_ROOT / "backend" / "database" / "apotek.db"
    if (REPO_ROOT / "backend" / "database").exists()
    else REPO_ROOT / "database" / "apotek.db"
)

for _script_dir in (SCRIPTS_DIR, ML_SCRIPTS_DIR):
    if _script_dir.exists() and str(_script_dir) not in sys.path:
        sys.path.insert(0, str(_script_dir))

from chatbot_engine import answer_chatbot  # noqa: E402
from procurement_rules import calculate_procurement_item  # noqa: E402
from train_evaluate import predict_rf_pure, predict_ridge_pure  # noqa: E402


def load_best_model() -> Dict:
    model_path = MODELS_DIR / "best_procurement_model.json"
    if not model_path.exists():
        return {"model_name": "MovingAverage_Fallback", "trained_on_simulated_data": True, "artifact": {}}
    return json.loads(model_path.read_text(encoding="utf-8"))


def load_eval_report() -> Dict:
    report_path = MODELS_DIR / "evaluation_report.json"
    if not report_path.exists():
        return {}
    return json.loads(report_path.read_text(encoding="utf-8"))


def _read_from_sqlite_or_csv() -> Dict[str, Any]:
    """Baca read-only dari database/apotek.db jika ada; jika belum dibuat, pakai CSV bersih."""
    db_path = Path(os.getenv("DB_PATH", str(DEFAULT_DB_PATH)))
    if db_path.exists():
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        conn.row_factory = sqlite3.Row
        try:
            products = [dict(r) for r in conn.execute("SELECT * FROM products ORDER BY id_produk").fetchall()]
            sales = [dict(r) for r in conn.execute("SELECT * FROM sales ORDER BY tanggal ASC").fetchall()]
            suppliers = [dict(r) for r in conn.execute("SELECT * FROM suppliers ORDER BY id ASC").fetchall()]
            return {"source": "sqlite_readonly", "products": products, "sales": sales, "suppliers": suppliers}
        finally:
            conn.close()

    products = []
    with (DATA_DIR / "products_clean.csv").open("r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            r["harga_jual"] = int(r["harga_jual"])
            r["stok_saat_ini"] = int(r["stok_saat_ini"])
            r["stok_minimum"] = int(r["stok_minimum"])
            products.append(r)

    sales = []
    with (DATA_DIR / "sales_real_clean.csv").open("r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            r["jumlah_terjual"] = int(r["jumlah_terjual"])
            r["harga_satuan"] = int(r["harga_satuan"])
            r["total_penjualan"] = int(r["total_penjualan"])
            sales.append(r)

    suppliers = []
    with (DATA_DIR / "suppliers_clean.csv").open("r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            r["lead_time_hari"] = int(r["lead_time_hari"])
            suppliers.append(r)

    return {"source": "clean_csv_seed", "products": products, "sales": sales, "suppliers": suppliers}


def run_procurement_service(payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    payload = payload or {}
    store = _read_from_sqlite_or_csv()

    products = payload.get("products") or store["products"]
    sales = payload.get("sales_history") or store["sales"]
    suppliers = store["suppliers"]

    avg_lt = (
        round(sum(int(s.get("lead_time_hari", 3)) for s in suppliers) / max(1, len(suppliers)))
        if suppliers
        else 3
    )
    default_lt = int(payload.get("default_lead_time_hari", avg_lt))
    review_period = int(payload.get("review_period_hari", 7))

    model_bundle = load_best_model()
    model_name = model_bundle.get("model_name", "MovingAverage_Fallback")
    artifact = model_bundle.get("artifact", {})

    # Agregasi penjualan harian per id_produk
    daily_sales: Dict[str, Dict[str, float]] = defaultdict(lambda: defaultdict(float))
    for s in sales:
        pid = s.get("id_produk")
        tgl = str(s.get("tanggal", ""))[:10]
        qty = float(s.get("jumlah_terjual", 0))
        if pid and tgl and qty >= 0:
            daily_sales[pid][tgl] += qty

    today = date.today()
    dow = float(today.weekday())
    is_weekend = 1.0 if today.weekday() >= 4 else 0.0

    results = []
    for p in products:
        pid = p["id_produk"]
        nama = p["nama_produk"]
        stok_now = int(p.get("stok_saat_ini", 0))
        stok_min = int(p.get("stok_minimum", 5))
        lt = int(p.get("lead_time_hari", default_lt))

        sku_series = daily_sales.get(pid, {})
        sorted_dates = sorted(sku_series.keys())
        qtys = [sku_series[d] for d in sorted_dates]

        if len(qtys) >= 7 and model_name in ("Ridge", "RandomForest") and artifact:
            window_7 = qtys[-7:]
            features = [[
                qtys[-1],
                qtys[-3],
                sum(window_7) / 7.0,
                statistics.pstdev(window_7),
                dow,
                is_weekend,
                float(stok_min),
            ]]
            if model_name == "Ridge":
                daily_pred = predict_ridge_pure(artifact, features)[0]
            else:
                daily_pred = predict_rf_pure(artifact, features)[0]
            daily_std = statistics.pstdev(window_7)
            metode = model_name
        else:
            # Fallback Moving Average / stok_minimum saat histori riil < 7 hari
            if qtys:
                avg_hist = sum(qtys) / len(qtys)
                daily_pred = max(avg_hist, 0.2 * stok_min)
                daily_std = statistics.pstdev(qtys) if len(qtys) > 1 else 0.35 * daily_pred
            else:
                daily_pred = max(0.5, 0.25 * stok_min)
                daily_std = 0.35 * daily_pred
            metode = "MovingAverage_Fallback"

        item = calculate_procurement_item(
            id_produk=pid,
            nama_produk=nama,
            stok_saat_ini=stok_now,
            stok_minimum=stok_min,
            daily_demand_pred=daily_pred,
            daily_std=daily_std,
            lead_time_hari=lt,
            metode_prediksi=metode,
            review_period_hari=review_period,
        )
        results.append(item)

    priority_rank = {"kritis": 0, "perlu_pesan": 1, "aman": 2}
    results.sort(key=lambda x: (priority_rank.get(x["status_prioritas"], 3), -x["rekomendasi_beli"], x["id_produk"]))

    summary_counts = {
        "total_produk": len(results),
        "kritis": sum(1 for r in results if r["status_prioritas"] == "kritis"),
        "perlu_pesan": sum(1 for r in results if r["status_prioritas"] == "perlu_pesan"),
        "aman": sum(1 for r in results if r["status_prioritas"] == "aman"),
    }

    return {
        "status": "ok",
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "data_source": store["source"],
        "active_model": model_name,
        "trained_on_simulated_data": bool(model_bundle.get("trained_on_simulated_data", True)),
        "summary": summary_counts,
        "recommendations": results,
    }


def get_insights_service() -> Dict[str, Any]:
    eda_path = DATA_DIR / "eda_summary.json"
    eda = json.loads(eda_path.read_text(encoding="utf-8")) if eda_path.exists() else {}
    eval_report = load_eval_report()
    return {
        "status": "ok",
        "eda_summary": eda,
        "model_evaluation": eval_report,
    }


# ----------------------------------------------------------------------------
# Mode FastAPI (jika terpasang)
# ----------------------------------------------------------------------------
try:
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel, Field

    app = FastAPI(
        title="Apotek Afhiat Farma AI & DS Service",
        version="1.0.0",
        description="REST API Prediksi Pengadaan Obat & Chatbot GenAI Panduan Website",
    )

    allowed_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["*"],
    )

    class ProcurementRequest(BaseModel):
        products: Optional[List[Dict[str, Any]]] = None
        sales_history: Optional[List[Dict[str, Any]]] = None
        default_lead_time_hari: int = Field(default=3, ge=1, le=60)
        review_period_hari: int = Field(default=7, ge=1, le=30)

    class ChatbotRequest(BaseModel):
        question: str = Field(default="", max_length=1000)
        history: Optional[List[Dict[str, str]]] = None

    @app.get("/health")
    def health() -> Dict[str, Any]:
        return {"status": "ok", "service": "apotek-ai-api", "engine": "fastapi"}

    @app.post("/api/ai/procurement")
    def predict_procurement(req: Optional[ProcurementRequest] = None) -> Dict[str, Any]:
        return run_procurement_service(req.model_dump() if req else {})

    @app.get("/api/ai/insights")
    def insights() -> Dict[str, Any]:
        return get_insights_service()

    @app.post("/api/ai/chatbot")
    def chatbot(req: ChatbotRequest) -> Dict[str, Any]:
        return answer_chatbot(req.question, history=req.history)

except ImportError:
    app = None


# ----------------------------------------------------------------------------
# Fallback Stdlib HTTP Server (untuk pengujian lokal tanpa fastapi/uvicorn)
# ----------------------------------------------------------------------------
class StdlibAIHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code: int, data: Dict[str, Any]) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw.strip() else {}

    def do_GET(self) -> None:
        if self.path == "/health":
            self._send_json(200, {"status": "ok", "service": "apotek-ai-api", "engine": "stdlib_http"})
        elif self.path == "/api/ai/insights":
            self._send_json(200, get_insights_service())
        else:
            self._send_json(404, {"status": "error", "message": "Endpoint tidak ditemukan."})

    def do_POST(self) -> None:
        try:
            payload = self._read_json_body()
        except ValueError:
            self._send_json(400, {"status": "error", "message": "Body JSON tidak valid."})
            return

        if self.path == "/api/ai/procurement":
            self._send_json(200, run_procurement_service(payload))
        elif self.path == "/api/ai/chatbot":
            question = str(payload.get("question", ""))
            history = payload.get("history")
            self._send_json(200, answer_chatbot(question, history=history))
        else:
            self._send_json(404, {"status": "error", "message": "Endpoint tidak ditemukan."})

    def log_message(self, format: str, *args: Any) -> None:
        return


def main() -> None:
    port = int(os.getenv("AI_API_PORT", "8000"))
    if app is not None:
        import uvicorn  # type: ignore
        uvicorn.run(app, host="127.0.0.1", port=port)
    else:
        server = ThreadingHTTPServer(("127.0.0.1", port), StdlibAIHandler)
        print(f"Serving stdlib fallback AI API on http://127.0.0.1:{port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
