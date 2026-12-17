"""Eng Analysis Kit 분석 API 진입점.

실행: uvicorn app.main:app --reload
문서: http://localhost:8000/docs
"""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import config
from app.errors import register_error_handlers
from app.routers import analysis, datasets

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

app = FastAPI(
    title="Eng Analysis API",
    version="0.1.0",
    description="불량 분석·통계 분석용 API (데이터셋, 파레토, SPC, 공정능력)",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)
app.include_router(datasets.router)
app.include_router(analysis.router)


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    """서버 상태 확인용 엔드포인트.

    Returns:
        상태 문자열.
    """
    return {"status": "ok"}
