import json
import os
import lightgbm as lgb
from catboost import CatBoostClassifier, CatBoostRegressor


class ForecastModelRegistry:
    def __init__(self, artifact_dir: str = "artifacts_afhiat_farma"):
        meta_path = os.path.join(artifact_dir, "model_metadata.json")
        with open(meta_path, "r") as f:
            self.metadata = json.load(f)

        self.lgbm_booster = lgb.Booster(
            model_file=os.path.join(artifact_dir, "lgbm_tweedie.txt")
        )

        self.cb_clf = CatBoostClassifier()
        self.cb_clf.load_model(os.path.join(artifact_dir, "cb_hurdle_clf.cbm"))

        self.cb_reg = CatBoostRegressor()
        self.cb_reg.load_model(os.path.join(artifact_dir, "cb_hurdle_reg.cbm"))