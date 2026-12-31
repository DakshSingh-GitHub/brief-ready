"""FastAPI application factory for BriefReady."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as api_router
from app.config import Settings, get_settings
from app.middleware.rate_limit import SlidingWindowRateLimiter
from app.services.extractor import GeminiInteractionsClient, LLMClientProtocol
from app.storage.base import StorageBackend, get_storage_backend


def create_app(
    settings: Settings | None = None,
    storage: StorageBackend | None = None,
    llm_client: LLMClientProtocol | None = None,
) -> FastAPI:
    """Construct and configure a FastAPI application instance."""
    cfg = settings or get_settings()
    application = FastAPI(
        title="BriefReady API",
        version="1.0.0",
        description="Epistemic client brief reviewer and clarification engine",
    )
    application.state.settings = cfg
    application.state.storage = storage or get_storage_backend(cfg)
    application.state.rate_limiter = SlidingWindowRateLimiter(
        limit=cfg.rate_limit_per_hour,
        window_seconds=3600,
    )
    application.state._injected_llm = llm_client

    def _get_llm_client() -> LLMClientProtocol:
        if application.state._injected_llm is not None:
            return application.state._injected_llm
        return GeminiInteractionsClient(
            api_key=cfg.gemini_api_key,
            model=cfg.gemini_model,
        )

    application.state.get_llm_client = _get_llm_client

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(api_router)
    return application


app = create_app()
