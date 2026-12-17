"""도메인 예외를 HTTP 응답으로 바꾸는 핸들러."""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.db import ColumnNotFoundError, DatasetNotFoundError
from app.services.capability import CapabilityInputError
from app.services.loader import UnsupportedFileError
from app.services.spc import SpcInputError


class ErrorResponse(BaseModel):
    """오류 응답 본문."""

    detail: str


# OpenAPI 문서에 오류 응답 형태를 노출하기 위한 공통 정의
ERROR_RESPONSES: dict[int | str, dict[str, object]] = {
    status.HTTP_404_NOT_FOUND: {"model": ErrorResponse, "description": "데이터셋 없음"},
    status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse, "description": "분석할 수 없는 입력"},
}


class AnalysisInputError(ValueError):
    """라우터에서 감지한 잘못된 분석 입력 (예: 숫자가 아닌 컬럼)."""


def register_error_handlers(app: FastAPI) -> None:
    """도메인 예외별 HTTP 상태 코드를 등록합니다.

    Args:
        app: FastAPI 애플리케이션.
    """

    async def not_found(_: Request, error: Exception) -> JSONResponse:
        """데이터셋이 없을 때 404를 반환합니다."""
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"detail": f"데이터셋을 찾을 수 없습니다: {error}"},
        )

    async def column_missing(_: Request, error: Exception) -> JSONResponse:
        """컬럼이 없을 때 400을 반환합니다."""
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"detail": f"데이터셋에 없는 컬럼입니다: {error}"},
        )

    async def bad_input(_: Request, error: Exception) -> JSONResponse:
        """분석할 수 없는 입력일 때 400을 반환합니다."""
        return JSONResponse(status_code=status.HTTP_400_BAD_REQUEST, content={"detail": str(error)})

    app.add_exception_handler(DatasetNotFoundError, not_found)
    app.add_exception_handler(ColumnNotFoundError, column_missing)
    for error_type in (
        UnsupportedFileError,
        SpcInputError,
        CapabilityInputError,
        AnalysisInputError,
    ):
        app.add_exception_handler(error_type, bad_input)
