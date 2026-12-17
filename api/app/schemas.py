"""API 입출력 Pydantic 모델.

FastAPI가 이 모델로 OpenAPI 스키마를 만들고, 프론트엔드는
`npm run gen:api`로 같은 스키마에서 TypeScript 타입을 생성합니다.
"""

from datetime import datetime
from typing import Literal, Self

from pydantic import BaseModel, Field, model_validator

ColumnKind = Literal["numeric", "datetime", "categorical"]
CellValue = str | float | int | bool | None


# ---------------------------------------------------------------------------
# 데이터셋
# ---------------------------------------------------------------------------
class ColumnInfo(BaseModel):
    """데이터셋 컬럼 정보."""

    name: str
    dtype: str = Field(description="DuckDB 타입명")
    kind: ColumnKind = Field(description="분석용 컬럼 종류")


class DatasetInfo(BaseModel):
    """데이터셋 메타데이터."""

    id: str
    name: str
    file_name: str
    row_count: int
    created_at: datetime
    columns: list[ColumnInfo]


class DatasetRows(BaseModel):
    """데이터셋 원시 행 (페이지 단위)."""

    columns: list[str]
    rows: list[list[CellValue]]
    total: int
    limit: int
    offset: int


# ---------------------------------------------------------------------------
# 파레토
# ---------------------------------------------------------------------------
class ParetoRequest(BaseModel):
    """파레토 분석 요청."""

    dataset_id: str
    category_column: str = Field(description="불량 유형 등 범주 컬럼")
    count_column: str | None = Field(default=None, description="건수 컬럼. 없으면 행 수를 셉니다.")
    top_n: int | None = Field(
        default=None, ge=1, le=50, description="이 개수를 넘으면 '기타'로 묶음"
    )


class ParetoItem(BaseModel):
    """파레토 항목."""

    category: str
    count: float
    percent: float
    cumulative_percent: float


class ParetoResult(BaseModel):
    """파레토 분석 결과."""

    items: list[ParetoItem]
    total: float


# ---------------------------------------------------------------------------
# SPC 관리도
# ---------------------------------------------------------------------------
class Violation(BaseModel):
    """관리 규칙 위반 지점."""

    index: int = Field(description="차트에서의 점 위치 (0부터)")
    rules: list[int] = Field(description="위반한 Western Electric 규칙 번호 (1~4)")


class ControlChart(BaseModel):
    """관리도 한 개 (점, 중심선, 관리한계)."""

    labels: list[str] = Field(description="x축 라벨 (순번, 시각, 부분군명 등)")
    values: list[float | None] = Field(description="타점 값. 첫 이동범위처럼 값이 없으면 null")
    center: float
    ucl: float
    lcl: float
    violations: list[Violation]


class ImrRequest(BaseModel):
    """I-MR 관리도 요청."""

    dataset_id: str
    value_column: str
    order_column: str | None = Field(default=None, description="타점 순서 기준 컬럼 (시각 등)")


class ImrResult(BaseModel):
    """I-MR 관리도 결과."""

    n: int
    sigma: float = Field(description="군내 표준편차 추정값 (MR-bar / d2)")
    individuals: ControlChart
    moving_range: ControlChart


class XbarRRequest(BaseModel):
    """X̄-R 관리도 요청."""

    dataset_id: str
    value_column: str
    subgroup_column: str = Field(description="부분군 구분 컬럼 (로트 등)")
    order_column: str | None = Field(default=None, description="부분군 순서 기준 컬럼")


class XbarRResult(BaseModel):
    """X̄-R 관리도 결과."""

    subgroup_size: int
    subgroup_count: int
    excluded_subgroups: list[str] = Field(description="크기가 달라 제외한 부분군")
    xbar: ControlChart
    range: ControlChart


# ---------------------------------------------------------------------------
# 공정능력
# ---------------------------------------------------------------------------
class CapabilityRequest(BaseModel):
    """공정능력 분석 요청."""

    dataset_id: str
    value_column: str
    lsl: float | None = Field(default=None, description="규격 하한")
    usl: float | None = Field(default=None, description="규격 상한")
    target: float | None = Field(default=None, description="목표값")

    @model_validator(mode="after")
    def check_spec_limits(self) -> Self:
        """규격 한계가 하나 이상 있고, 하한이 상한보다 작은지 확인합니다.

        Returns:
            검증된 요청.

        Raises:
            ValueError: 규격이 없거나 순서가 잘못됐을 때.
        """
        if self.lsl is None and self.usl is None:
            raise ValueError("규격 하한(LSL)과 상한(USL) 중 하나 이상을 입력해 주세요.")
        if self.lsl is not None and self.usl is not None and self.lsl >= self.usl:
            raise ValueError("규격 하한(LSL)은 상한(USL)보다 작아야 합니다.")
        return self


class HistogramBin(BaseModel):
    """히스토그램 구간."""

    start: float
    end: float
    count: int


class CurvePoint(BaseModel):
    """정규분포 곡선 점 (히스토그램 건수 단위로 환산)."""

    x: float
    y: float


class NormalityTest(BaseModel):
    """정규성 검정 결과."""

    method: str
    statistic: float
    p_value: float
    is_normal: bool = Field(description="유의수준 0.05에서 정규성을 기각하지 못하면 true")


class CapabilityResult(BaseModel):
    """공정능력 분석 결과."""

    n: int
    mean: float
    std_within: float = Field(description="군내 표준편차 (MR-bar / d2)")
    std_overall: float = Field(description="전체 표준편차 (표본표준편차)")
    min: float
    max: float
    lsl: float | None
    usl: float | None
    target: float | None
    cp: float | None
    cpk: float | None
    pp: float | None
    ppk: float | None
    ppm_below_lsl: float | None = Field(description="LSL 미만 예상 PPM (전체 표준편차 기준)")
    ppm_above_usl: float | None = Field(description="USL 초과 예상 PPM (전체 표준편차 기준)")
    ppm_total: float
    observed_out_of_spec: int = Field(description="실제로 규격을 벗어난 개수")
    normality: NormalityTest
    histogram: list[HistogramBin]
    normal_curve: list[CurvePoint]
