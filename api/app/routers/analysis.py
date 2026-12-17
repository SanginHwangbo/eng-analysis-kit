"""통계 분석 API (파레토, SPC 관리도, 공정능력)."""

import pandas as pd
from fastapi import APIRouter

from app import db
from app.errors import ERROR_RESPONSES, AnalysisInputError
from app.schemas import (
    CapabilityRequest,
    CapabilityResult,
    ImrRequest,
    ImrResult,
    ParetoRequest,
    ParetoResult,
    XbarRRequest,
    XbarRResult,
)
from app.services.capability import compute_capability
from app.services.pareto import compute_pareto
from app.services.spc import compute_imr, compute_xbar_r

router = APIRouter(prefix="/analysis", tags=["analysis"], responses=ERROR_RESPONSES)


@router.post("/pareto", response_model=ParetoResult)
def run_pareto(request: ParetoRequest) -> ParetoResult:
    """범주별 건수로 파레토 분석을 수행합니다.

    Args:
        request: 범주 컬럼, 건수 컬럼(선택), 상위 N개.

    Returns:
        파레토 항목과 전체 건수.
    """
    category = db.quote_ident(request.category_column)
    db.require_columns(request.dataset_id, [request.category_column])
    if request.count_column:
        _require_numeric(request.dataset_id, request.count_column)

    measure = (
        f"SUM(COALESCE({db.quote_ident(request.count_column)}, 0))"
        if request.count_column
        else "COUNT(*)"
    )
    rows = db.query(
        request.dataset_id,
        f"SELECT CAST({category} AS VARCHAR), {measure} FROM {{table}} "
        f"WHERE {category} IS NOT NULL GROUP BY 1",
    )
    items, total = compute_pareto([(str(cat), float(count)) for cat, count in rows], request.top_n)
    return ParetoResult(items=items, total=total)


@router.post("/spc/imr", response_model=ImrResult)
def run_imr(request: ImrRequest) -> ImrResult:
    """개별값-이동범위(I-MR) 관리도를 계산합니다.

    Args:
        request: 측정값 컬럼과 순서 컬럼.

    Returns:
        I-MR 관리도 결과.
    """
    _require_numeric(request.dataset_id, request.value_column)
    frame = db.fetch_columns(
        request.dataset_id,
        [request.value_column, *([request.order_column] if request.order_column else [])],
        order_by=request.order_column,
    ).dropna(subset=[request.value_column])

    labels = (
        [_format_label(value) for value in frame[request.order_column]]
        if request.order_column
        else [str(i + 1) for i in range(len(frame))]
    )
    return compute_imr(frame[request.value_column].astype(float).tolist(), labels)


@router.post("/spc/xbar-r", response_model=XbarRResult)
def run_xbar_r(request: XbarRRequest) -> XbarRResult:
    """X̄-R 관리도를 계산합니다.

    Args:
        request: 측정값 컬럼, 부분군 컬럼, 순서 컬럼.

    Returns:
        X̄-R 관리도 결과.
    """
    _require_numeric(request.dataset_id, request.value_column)
    columns = [request.value_column, request.subgroup_column]
    frame = db.fetch_columns(request.dataset_id, columns, order_by=request.order_column).dropna(
        subset=columns
    )

    # 정렬된 순서대로 부분군이 처음 나타난 순서를 유지
    groups = [
        (_format_label(name), group[request.value_column].astype(float).tolist())
        for name, group in frame.groupby(request.subgroup_column, sort=False)
    ]
    return compute_xbar_r(groups)


@router.post("/capability", response_model=CapabilityResult)
def run_capability(request: CapabilityRequest) -> CapabilityResult:
    """공정능력 지수를 계산합니다.

    Args:
        request: 측정값 컬럼과 규격 한계.

    Returns:
        공정능력 분석 결과.
    """
    _require_numeric(request.dataset_id, request.value_column)
    frame = db.fetch_columns(request.dataset_id, [request.value_column]).dropna()
    return compute_capability(
        frame[request.value_column].astype(float).tolist(),
        lsl=request.lsl,
        usl=request.usl,
        target=request.target,
    )


def _require_numeric(dataset_id: str, column: str) -> None:
    """컬럼이 숫자형인지 확인합니다.

    Args:
        dataset_id: 데이터셋 ID.
        column: 컬럼명.

    Raises:
        ColumnNotFoundError: 컬럼이 없을 때.
        AnalysisInputError: 숫자형 컬럼이 아닐 때.
    """
    meta = db.require_columns(dataset_id, [column])
    kinds = {col["name"]: col["kind"] for col in meta["columns"]}
    if kinds[column] != "numeric":
        raise AnalysisInputError(f"'{column}' 컬럼은 숫자형이 아닙니다.")


def _format_label(value: object) -> str:
    """x축 라벨용 문자열로 바꿉니다 (날짜는 분 단위까지).

    Args:
        value: 라벨 원본 값.

    Returns:
        라벨 문자열.
    """
    if isinstance(value, pd.Timestamp):
        return value.strftime("%Y-%m-%d %H:%M")
    return str(value)
