"""데이터셋 업로드/조회/삭제 API."""

import math
from datetime import date, datetime
from decimal import Decimal
from pathlib import PurePath
from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile, status

from app import config, db
from app.errors import ERROR_RESPONSES
from app.schemas import CellValue, DatasetInfo, DatasetRows
from app.services.loader import read_upload

router = APIRouter(prefix="/datasets", tags=["datasets"], responses=ERROR_RESPONSES)


@router.post("", response_model=DatasetInfo, status_code=status.HTTP_201_CREATED)
async def upload_dataset(
    file: Annotated[UploadFile, File(description="CSV 또는 Excel 파일")],
    name: Annotated[str | None, Form(description="데이터셋 이름 (없으면 파일명)")] = None,
) -> DatasetInfo:
    """CSV/Excel 파일을 올려 새 데이터셋으로 저장합니다.

    Args:
        file: 업로드 파일.
        name: 데이터셋 이름.

    Returns:
        생성된 데이터셋 정보.

    Raises:
        HTTPException: 파일이 너무 클 때 (413).
    """
    content = await file.read()
    if len(content) > config.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"파일이 {config.MAX_UPLOAD_MB}MB를 넘습니다.",
        )

    file_name = file.filename or "upload.csv"
    frame = read_upload(file_name, content)
    display_name = (name or "").strip() or PurePath(file_name).stem
    dataset_id = db.create_dataset(display_name, file_name, frame)
    return DatasetInfo.model_validate(db.get_dataset(dataset_id))


@router.get("", response_model=list[DatasetInfo])
def list_datasets() -> list[DatasetInfo]:
    """저장된 데이터셋 목록을 최신순으로 반환합니다.

    Returns:
        데이터셋 정보 목록.
    """
    return [DatasetInfo.model_validate(meta) for meta in db.list_datasets()]


@router.get("/{dataset_id}", response_model=DatasetInfo)
def get_dataset(dataset_id: str) -> DatasetInfo:
    """데이터셋 하나의 정보를 반환합니다.

    Args:
        dataset_id: 데이터셋 ID.

    Returns:
        데이터셋 정보.
    """
    return DatasetInfo.model_validate(db.get_dataset(dataset_id))


@router.get("/{dataset_id}/rows", response_model=DatasetRows)
def get_dataset_rows(
    dataset_id: str,
    limit: Annotated[int, Query(ge=1, le=1000)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> DatasetRows:
    """데이터셋 원시 행을 페이지 단위로 반환합니다.

    Args:
        dataset_id: 데이터셋 ID.
        limit: 페이지 크기.
        offset: 시작 위치.

    Returns:
        컬럼명과 행 값.
    """
    meta = db.get_dataset(dataset_id)
    columns, rows = db.fetch_rows(dataset_id, limit, offset)
    return DatasetRows(
        columns=columns,
        rows=[[_to_cell(value) for value in row] for row in rows],
        total=meta["row_count"],
        limit=limit,
        offset=offset,
    )


@router.delete("/{dataset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dataset(dataset_id: str) -> None:
    """데이터셋을 삭제합니다.

    Args:
        dataset_id: 데이터셋 ID.
    """
    db.delete_dataset(dataset_id)


def _to_cell(value: object) -> CellValue:
    """DuckDB 값을 JSON으로 보낼 수 있는 값으로 바꿉니다.

    Args:
        value: DuckDB에서 읽은 값.

    Returns:
        문자열, 숫자, 불리언 또는 None.
    """
    if value is None or isinstance(value, bool | int | str):
        return value
    if isinstance(value, float):
        return None if math.isnan(value) or math.isinf(value) else value
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, datetime | date):
        return value.isoformat(sep=" ") if isinstance(value, datetime) else value.isoformat()
    return str(value)
