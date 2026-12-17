"""SPC 관리도 서비스 (I-MR, X̄-R)와 Western Electric 판정 규칙."""

from collections.abc import Sequence

import numpy as np

from app.schemas import ControlChart, ImrResult, Violation, XbarRResult

# 이동범위(n=2)의 d2, D4 상수
D2_MR = 1.128
D4_MR = 3.267

# 부분군 크기별 X̄-R 관리도 상수: n -> (A2, D3, D4)
XBAR_R_CONSTANTS: dict[int, tuple[float, float, float]] = {
    2: (1.880, 0.0, 3.267),
    3: (1.023, 0.0, 2.574),
    4: (0.729, 0.0, 2.282),
    5: (0.577, 0.0, 2.114),
    6: (0.483, 0.0, 2.004),
    7: (0.419, 0.076, 1.924),
    8: (0.373, 0.136, 1.864),
    9: (0.337, 0.184, 1.816),
    10: (0.308, 0.223, 1.777),
}


class SpcInputError(ValueError):
    """관리도를 그릴 수 없는 입력일 때 발생합니다."""


def detect_violations(
    values: Sequence[float | None], center: float, sigma: float, rules: Sequence[int] = (1, 2, 3, 4)
) -> list[Violation]:
    """Western Electric 규칙으로 이상 지점을 찾습니다.

    규칙 1: 1점이 3σ 밖
    규칙 2: 연속 3점 중 2점이 같은 쪽 2σ 밖
    규칙 3: 연속 5점 중 4점이 같은 쪽 1σ 밖
    규칙 4: 연속 8점이 중심선 같은 쪽

    패턴 규칙(2~4)은 패턴을 완성한 마지막 점에 표시하며, 그 점 자신이 조건을 만족할 때만 표시합니다.
    값이 None인 점은 건너뜁니다.

    Args:
        values: 타점 값.
        center: 중심선.
        sigma: 1σ 폭.
        rules: 적용할 규칙 번호.

    Returns:
        위반 지점 목록 (index 오름차순).
    """
    if sigma <= 0:
        return []

    # z 점수 (None은 NaN으로 처리)
    z = np.array([np.nan if v is None else (v - center) / sigma for v in values], dtype=float)
    found: dict[int, list[int]] = {}

    def mark(index: int, rule: int) -> None:
        """위반 지점에 규칙 번호를 추가합니다."""
        found.setdefault(index, []).append(rule)

    for i, zi in enumerate(z):
        if np.isnan(zi):
            continue
        side = 1 if zi > 0 else -1 if zi < 0 else 0

        if 1 in rules and abs(zi) > 3:
            mark(i, 1)

        if 2 in rules and i >= 2 and side != 0 and zi * side > 2:
            window = z[i - 2 : i + 1]
            if np.sum(window * side > 2) >= 2:
                mark(i, 2)

        if 3 in rules and i >= 4 and side != 0 and zi * side > 1:
            window = z[i - 4 : i + 1]
            if np.sum(window * side > 1) >= 4:
                mark(i, 3)

        if 4 in rules and i >= 7 and side != 0:
            window = z[i - 7 : i + 1]
            if np.all(window * side > 0):
                mark(i, 4)

    return [Violation(index=index, rules=rule_list) for index, rule_list in sorted(found.items())]


def compute_imr(values: Sequence[float], labels: Sequence[str]) -> ImrResult:
    """개별값-이동범위(I-MR) 관리도를 계산합니다.

    Args:
        values: 측정값 (타점 순서대로, 결측 제외).
        labels: 각 점의 x축 라벨.

    Returns:
        I-MR 관리도 결과.

    Raises:
        SpcInputError: 데이터가 2개 미만일 때.
    """
    data = np.asarray(values, dtype=float)
    if data.size < 2:
        raise SpcInputError("I-MR 관리도는 측정값이 2개 이상 필요합니다.")

    moving_ranges = np.abs(np.diff(data))
    mr_bar = float(moving_ranges.mean())
    center = float(data.mean())
    sigma = mr_bar / D2_MR

    individuals = ControlChart(
        labels=list(labels),
        values=[float(v) for v in data],
        center=center,
        ucl=center + 3 * sigma,
        lcl=center - 3 * sigma,
        violations=detect_violations(data.tolist(), center, sigma),
    )

    # 이동범위 관리도: 첫 점은 이동범위가 없으므로 None
    mr_values: list[float | None] = [None, *(float(v) for v in moving_ranges)]
    mr_ucl = D4_MR * mr_bar
    moving_range = ControlChart(
        labels=list(labels),
        values=mr_values,
        center=mr_bar,
        ucl=mr_ucl,
        lcl=0.0,
        # 이동범위는 비대칭 분포라 규칙 1(관리한계 밖)만 적용
        violations=detect_violations(mr_values, mr_bar, (mr_ucl - mr_bar) / 3, rules=(1,)),
    )

    return ImrResult(
        n=int(data.size), sigma=sigma, individuals=individuals, moving_range=moving_range
    )


def compute_xbar_r(groups: Sequence[tuple[str, Sequence[float]]]) -> XbarRResult:
    """X̄-R 관리도를 계산합니다.

    가장 흔한 부분군 크기를 기준으로 삼고, 크기가 다른 부분군은 제외합니다.

    Args:
        groups: (부분군 이름, 측정값 목록)을 타점 순서대로 나열한 것.

    Returns:
        X̄-R 관리도 결과.

    Raises:
        SpcInputError: 기준 크기가 2~10이 아니거나 부분군이 2개 미만일 때.
    """
    sizes = [len(values) for _, values in groups if len(values) > 0]
    if not sizes:
        raise SpcInputError("부분군 데이터가 없습니다.")

    # 가장 흔한 크기 (동률이면 큰 쪽)
    unique_sizes, counts = np.unique(sizes, return_counts=True)
    subgroup_size = int(unique_sizes[counts == counts.max()].max())
    if subgroup_size not in XBAR_R_CONSTANTS:
        raise SpcInputError(
            f"부분군 크기가 {subgroup_size}입니다. X̄-R 관리도는 크기 2~10에서 사용합니다. "
            "크기가 1이면 I-MR 관리도를 쓰세요."
        )

    kept = [
        (name, np.asarray(values, dtype=float))
        for name, values in groups
        if len(values) == subgroup_size
    ]
    excluded = [name for name, values in groups if len(values) != subgroup_size]
    if len(kept) < 2:
        raise SpcInputError("기준 크기와 같은 부분군이 2개 이상 필요합니다.")

    a2, d3, d4 = XBAR_R_CONSTANTS[subgroup_size]
    labels = [name for name, _ in kept]
    means = np.array([values.mean() for _, values in kept])
    ranges = np.array([values.max() - values.min() for _, values in kept])
    grand_mean = float(means.mean())
    r_bar = float(ranges.mean())

    x_ucl = grand_mean + a2 * r_bar
    x_lcl = grand_mean - a2 * r_bar
    xbar = ControlChart(
        labels=labels,
        values=[float(v) for v in means],
        center=grand_mean,
        ucl=x_ucl,
        lcl=x_lcl,
        violations=detect_violations(means.tolist(), grand_mean, (x_ucl - grand_mean) / 3),
    )

    r_ucl = d4 * r_bar
    range_chart = ControlChart(
        labels=labels,
        values=[float(v) for v in ranges],
        center=r_bar,
        ucl=r_ucl,
        lcl=d3 * r_bar,
        violations=detect_violations(ranges.tolist(), r_bar, (r_ucl - r_bar) / 3, rules=(1,)),
    )

    return XbarRResult(
        subgroup_size=subgroup_size,
        subgroup_count=len(kept),
        excluded_subgroups=excluded,
        xbar=xbar,
        range=range_chart,
    )
