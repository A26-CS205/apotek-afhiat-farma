#!/usr/bin/env python3
"""
Skrip Pengujian Otomatis REST API AI & Chatbot - Apotek Afhiat Farma.
Menjalankan server lokal sementara pada port 18080 dan memverifikasi seluruh endpoint.
"""

import json
import threading
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path
import sys

AI_DATA_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(AI_DATA_DIR / "api"))

from app import StdlibAIHandler  # noqa: E402


def request_json(url: str, method: str = "GET", body: dict = None) -> tuple:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"} if body is not None else {}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=5) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 18080), StdlibAIHandler)
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    base = "http://127.0.0.1:18080"

    try:
        # 1. Health check
        code, res = request_json(f"{base}/health")
        assert code == 200 and res["status"] == "ok", f"Health gagal: {res}"

        # 2. Insights
        code, res = request_json(f"{base}/api/ai/insights")
        assert code == 200 and res["eda_summary"]["inventory_overview"]["total_sku"] == 62
        assert len(res["model_evaluation"]["models_comparison"]) == 3

        # 3. Procurement (tanpa payload -> baca 658 SKU dari sqlite atau 62 SKU dari clean_csv_seed)
        code, proc_default = request_json(f"{base}/api/ai/procurement", method="POST", body={})
        assert code == 200 and proc_default["summary"]["total_produk"] >= 62
        assert proc_default["summary"]["kritis"] >= 5

        # 4. Procurement (dengan payload histori 8 hari -> jalur ML Ridge aktif)
        sample_payload = {
            "products": [
                {"id_produk": "PRD007", "nama_produk": "Ambroxol Tablet", "stok_saat_ini": 3, "stok_minimum": 10},
                {"id_produk": "PRD001", "nama_produk": "Amlodipin 5mg", "stok_saat_ini": 24, "stok_minimum": 10},
            ],
            "sales_history": [
                {"tanggal": f"2026-10-{28 + i if 28 + i <= 31 else i - 3:02d}" if i < 4 else f"2026-11-{i - 3:02d}",
                 "id_produk": "PRD007", "jumlah_terjual": 3 + (i % 2)}
                for i in range(8)
            ],
            "default_lead_time_hari": 2,
            "review_period_hari": 7,
        }
        code, proc_ml = request_json(f"{base}/api/ai/procurement", method="POST", body=sample_payload)
        assert code == 200 and proc_ml["summary"]["total_produk"] == 2
        prd007 = next(r for r in proc_ml["recommendations"] if r["id_produk"] == "PRD007")
        assert prd007["metode_prediksi"] == "Ridge", f"Expected Ridge, got {prd007}"
        assert prd007["status_prioritas"] == "kritis"

        # 5. Chatbot: welcome, panduan stok masuk, dan out-of-scope fallback
        code, cb_welcome = request_json(f"{base}/api/ai/chatbot", method="POST", body={"question": ""})
        assert code == 200 and cb_welcome["source"] == "welcome"

        code, cb_guide = request_json(
            f"{base}/api/ai/chatbot",
            method="POST",
            body={"question": "Bagaimana cara mencatat stok masuk dari supplier?"},
        )
        assert code == 200 and cb_guide["source"] == "knowledge_base_fallback"
        assert "Stok Masuk" in cb_guide["reply"]

        code, cb_oos = request_json(
            f"{base}/api/ai/chatbot",
            method="POST",
            body={"question": "Siapa pemenang piala dunia 2022?"},
        )
        assert code == 200 and cb_oos["source"] == "out_of_scope_fallback"

        print(json.dumps({
            "test_status": "ALL_PASSED",
            "checks": {
                "health": "ok",
                "insights_sku": 62,
                "procurement_default_total": proc_default["summary"]["total_produk"],
                "procurement_default_kritis": proc_default["summary"]["kritis"],
                "procurement_ml_sample": prd007,
                "chatbot_sources": [cb_welcome["source"], cb_guide["source"], cb_oos["source"]],
            }
        }, indent=2, ensure_ascii=False))
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
