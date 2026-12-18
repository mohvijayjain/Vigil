import json
import pickle
from dataclasses import dataclass
from datetime import datetime

from fastapi import FastAPI

from src.ingestion.preprocess import FEATURES
from src.training.mlflow_names import CHAMPION_ALIAS, MLFLOW_REGISTERED_MODEL_NAME
from . import config
from .config import FEATURES_PATH, METRICS_PATH, MODEL_PATH
from .logger import logger


@dataclass(frozen=True)
class Champion:
    model: object
    model_version: str
    features: list[str]
    model_metrics: dict
    loaded_at: str


def serving_model(app: FastAPI):
    # Capture one reference per request, including during a promotion.
    return getattr(app.state, "champion", None) or app.state


def registry_client():
    from mlflow import MlflowClient

    return MlflowClient(tracking_uri=config.MLFLOW_TRACKING_URI)


def load_version(uri):
    import mlflow.lightgbm

    return mlflow.lightgbm.load_model(uri)


def refresh_champion(app: FastAPI):
    """Called serially by the lifespan of each worker."""
    try:
        client = registry_client()
        name = MLFLOW_REGISTERED_MODEL_NAME
        target = client.get_model_version_by_alias(name, CHAMPION_ALIAS)
        version = str(target.version)
        current = app.state.champion
        if current is not None and current.model_version == version:
            return

        # Pin the download to the version we resolved, even if the alias moves.
        model = load_version(f"models:/{name}/{version}")
        features = [column.lower() for column in model.feature_name_]
        if features != [column.lower() for column in FEATURES]:
            raise ValueError("Incompatible Champion feature order")
        metrics = client.get_run(target.run_id).data.metrics
        candidate = Champion(model, version, features, metrics, datetime.now().isoformat())
    except Exception as error:
        logger.warning("Champion refresh failed (%s), retaining current model",
                       type(error).__name__)
        return

    app.state.champion = candidate
    logger.info("Serving MLflow Champion version %s", version)


def load_model(app: FastAPI):
    app.state.champion = None
    if config.MLFLOW_TRACKING_URI:
        refresh_champion(app)
        if app.state.champion is not None:
            return

    logger.info("Loading local model")
    with open(MODEL_PATH, "rb") as f:
        app.state.model = pickle.load(f)
    with open(FEATURES_PATH, "r") as f:
        app.state.features = json.load(f)
    with open(METRICS_PATH, "r") as f:
        app.state.model_metrics = json.load(f)
    app.state.loaded_at = datetime.now().isoformat()
    app.state.model_version = config.MODEL_VERSION
