import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from app.ml.dataset import load_real_corridor_dataset

ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "gbr_eta_model.joblib"
METRICS_PATH = ARTIFACTS_DIR / "evaluation_metrics.json"

NUMERIC_FEATURES = [
    "Current_Delay_Minutes",
    "Distance_Remaining_KM",
    "Stops_Remaining",
    "Route_Historical_Delay",
    "Previous_Station_Delay",
    "Scheduled_Remaining_Minutes",
]

CATEGORICAL_FEATURES = [
    "Weather_Condition",
    "Route_Congestion",
    "Season",
    "Train_Type",
]

FEATURE_COLUMNS = NUMERIC_FEATURES + CATEGORICAL_FEATURES


def _compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    abs_err = np.abs(y_true - y_pred)
    return {
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 1),
        "rmse": round(float(root_mean_squared_error(y_true, y_pred)), 1),
        "r2": round(float(r2_score(y_true, y_pred)), 2),
        "within5Min": f"{int(round(float(np.mean(abs_err <= 5.0)) * 100))}%",
        "within10Min": f"{int(round(float(np.mean(abs_err <= 10.0)) * 100))}%",
        "within15Min": f"{int(round(float(np.mean(abs_err <= 15.0)) * 100))}%",
    }


def _aggregate_feature_importance(pipeline: Pipeline) -> list[dict]:
    preprocessor = pipeline.named_steps["preprocessor"]
    model = pipeline.named_steps["regressor"]
    raw_importances = model.feature_importances_
    feature_names = preprocessor.get_feature_names_out()

    grouped = {
        "Current_Delay_Minutes": 0.0,
        "Distance_Remaining_KM": 0.0,
        "Route_Congestion": 0.0,
        "Previous_Station_Delay": 0.0,
        "Route_Historical_Delay": 0.0,
        "Weather / Rainfall / Fog": 0.0,
        "Stops_Remaining": 0.0,
        "Season / Train_Type": 0.0,
    }

    for name, imp in zip(feature_names, raw_importances):
        clean = name.split("__", 1)[-1]
        if clean.startswith("Weather_Condition"):
            grouped["Weather / Rainfall / Fog"] += float(imp)
        elif clean.startswith("Route_Congestion"):
            grouped["Route_Congestion"] += float(imp)
        elif clean.startswith("Season") or clean.startswith("Train_Type"):
            grouped["Season / Train_Type"] += float(imp)
        elif clean in grouped:
            grouped[clean] += float(imp)

    total = sum(grouped.values()) or 1.0
    items = [
        {"feature": k, "importance": round(v / total, 2)}
        for k, v in grouped.items()
    ]
    items.sort(key=lambda x: x["importance"], reverse=True)
    return items


def train_and_save_models() -> dict:
    """
    Train Baseline, Linear Regression, Random Forest, and Gradient Boosting
    using journey-grouped splitting to prevent data leakage, then persist artifacts.
    """
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    df = load_real_corridor_dataset()

    splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    train_idx, test_idx = next(splitter.split(df, groups=df["journey_id"]))

    X_train = df.iloc[train_idx][FEATURE_COLUMNS]
    y_train = df.iloc[train_idx]["Actual_Time_Remaining_Minutes"].to_numpy()

    X_test = df.iloc[test_idx][FEATURE_COLUMNS]
    y_test = df.iloc[test_idx]["Actual_Time_Remaining_Minutes"].to_numpy()
    baseline_test = df.iloc[test_idx]["Baseline_Predicted_Remaining"].to_numpy()

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", "passthrough", NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
        ]
    )

    candidates = [
        ("linear", "Linear Regression", "Linear Candidate", "boarding", LinearRegression()),
        (
            "rf",
            "Random Forest Regression",
            "Ensemble Candidate",
            "on_time",
            RandomForestRegressor(n_estimators=90, max_depth=12, random_state=42, n_jobs=1),
        ),
        (
            "gbr",
            "Gradient Boosting Regression",
            "Primary Candidate",
            "on_time",
            GradientBoostingRegressor(
                n_estimators=140, learning_rate=0.07, max_depth=4, random_state=42
            ),
        ),
    ]

    model_comparison = [
        {
            "id": "baseline",
            "model": "Baseline (Scheduled + Current Delay)",
            **_compute_metrics(y_test, baseline_test),
            "status": "delayed",
            "role": "Benchmark",
        }
    ]

    primary_pipeline = None
    gbr_preds = None

    for cid, label, role, badge_status, estimator in candidates:
        pipe = Pipeline([("preprocessor", preprocessor), ("regressor", estimator)])
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        metrics = _compute_metrics(y_test, preds)
        model_comparison.append(
            {
                "id": cid,
                "model": label,
                **metrics,
                "status": badge_status,
                "role": role,
            }
        )
        if cid == "gbr":
            primary_pipeline = pipe
            gbr_preds = preds

    # Breakdown by Season and Train Type on held-out test set
    test_eval = df.iloc[test_idx].copy()
    test_eval["ml_pred"] = gbr_preds

    season_breakdown = []
    for season_name, label in [
        ("Summer", "Summer (Clear)"),
        ("Monsoon", "Monsoon (Heavy Rain)"),
        ("Winter", "Winter (Dense Fog)"),
    ]:
        sub = test_eval[test_eval["Season"] == season_name]
        if len(sub) > 0:
            m_ml = _compute_metrics(
                sub["Actual_Time_Remaining_Minutes"].to_numpy(), sub["ml_pred"].to_numpy()
            )
            m_base = _compute_metrics(
                sub["Actual_Time_Remaining_Minutes"].to_numpy(),
                sub["Baseline_Predicted_Remaining"].to_numpy(),
            )
            season_breakdown.append(
                {
                    "group": label,
                    "baselineMae": m_base["mae"],
                    "mlMae": m_ml["mae"],
                    "rmse": m_ml["rmse"],
                    "within10Min": m_ml["within10Min"],
                }
            )

    train_type_breakdown = []
    for ttype in ["Vande Bharat", "Rajdhani & Tejas", "Shatabdi & Superfast", "Mail / Express"]:
        sub = test_eval[test_eval["Train_Type"] == ttype]
        if len(sub) > 0:
            m_ml = _compute_metrics(
                sub["Actual_Time_Remaining_Minutes"].to_numpy(), sub["ml_pred"].to_numpy()
            )
            m_base = _compute_metrics(
                sub["Actual_Time_Remaining_Minutes"].to_numpy(),
                sub["Baseline_Predicted_Remaining"].to_numpy(),
            )
            train_type_breakdown.append(
                {
                    "group": ttype,
                    "baselineMae": m_base["mae"],
                    "mlMae": m_ml["mae"],
                    "rmse": m_ml["rmse"],
                    "within10Min": m_ml["within10Min"],
                }
            )

    evaluation_payload = {
        "modelComparison": model_comparison,
        "featureImportance": _aggregate_feature_importance(primary_pipeline),
        "seasonBreakdown": season_breakdown,
        "trainTypeBreakdown": train_type_breakdown,
        "datasetSummary": {
            "totalObservations": int(len(df)),
            "trainRows": int(len(X_train)),
            "testRows": int(len(X_test)),
            "journeysCount": int(df["journey_id"].nunique()),
        },
    }

    joblib.dump(primary_pipeline, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(evaluation_payload, indent=2), encoding="utf-8")
    return evaluation_payload


if __name__ == "__main__":
    summary = train_and_save_models()
    print("Trained RailPulse ML models:", json.dumps(summary["modelComparison"], indent=2))
