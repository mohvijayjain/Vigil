from contextlib import asynccontextmanager

import anyio
from fastapi import FastAPI

from . import config
from .config import require_api_key
from .logger import logger
from .model_loader import load_model, refresh_champion


async def poll_champion(app: FastAPI):
    while True:
        await anyio.sleep(config.CHAMPION_POLL_SECONDS)
        await anyio.to_thread.run_sync(refresh_champion, app)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Vigil")
    # Fail fast: never serve without a configured API key
    require_api_key()
    await anyio.to_thread.run_sync(load_model, app)
    async with anyio.create_task_group() as tasks:
        if config.MLFLOW_TRACKING_URI:
            tasks.start_soon(poll_champion, app)
        try:
            yield
        finally:
            tasks.cancel_scope.cancel()
    logger.info("shutting down")