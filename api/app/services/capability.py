"""공정능력(Cp, Cpk, Pp, Ppk) 분석 서비스."""

from collections.abc import Sequence

import numpy as np
from scipy import stats

from app.schemas import CapabilityResult, CurvePoint, HistogramBin, NormalityTest
from app.services.spc import D2_MR

# Shapiro-Wilk 검정을 쓸 최대 표본 수 (그보다 크면 D'Agostino 검정)
_SHAPIRO_MAX_N = 5000
_NORMAL_CURVE_POINTS = 80


class CapabilityInputError(ValueError):
    """공정능력을 계산할 수 없는 입력일 때 발생합니다."""


def compute_capability(
    values: Sequence[float],
    lsl: float | None,
    usl: float | None,
    target: float | None = None,
) -> CapabilityResult:
    """공정능력 지수와 히스토그램, 정규성 검정을 계산합니다.

    - Cp, Cpk: 군내 표준편차(MR-bar / d2) 기준 — 단기 능력
    - Pp, Ppk: 전체 표본표준편차 기준 — 장기 성능
    - 예상 PPM: 정규분포 가정, 전체 표준편차 기준

    Args:
        values: 측정값 (관측 순서대로, 결측 제외).
        lsl: 규격 하한.
        usl: 규격 상한.
        target: 목표값.

    Returns:
        공정능력 분석 결과.

    Raises:
        CapabilityInputError: 측정값이 부족하거나 산포가 0일 때.
    """
    data = np.asarray(values, dtype=float)
    if data.size < 8:
        raise CapabilityInputError("공정능력 분석에는 측정값이 8개 이상 필요합니다.")

    mean = float(data.mean())
    std_overall = float(data.std(ddof=1))
    std_within = float(np.abs(np.diff(data)).mean() / D2_MR)
    if std_overall == 0 or std_within == 0:
        raise CapabilityInputError("모든 측정값이 같아 산포를 계산할 수 없습니다.")

    cp, cpk = _indices(mean, std_within, lsl, usl)
    pp, ppk = _indices(mean, std_overall, lsl, usl)

    ppm_below = float(stats.norm.cdf(lsl, mean, std_overall) * 1e6) if lsl is not None else None
    ppm_above = float(stats.norm.sf(usl, mean, std_overall) * 1e6) if usl is not None else None
    observed_out = int(
        (np.sum(data < lsl) if lsl is not None else 0)
        + (np.sum(data > usl) if usl is not None else 0)
    )

    histogram, normal_curve = _histogram_with_curve(data, mean, std_overall, lsl, usl)

    return CapabilityResult(
        n=int(data.size),
        mean=mean,
        std_within=std_within,
        std_overall=std_overall,
        min=float(data.min()),
        max=float(data.max()),
        lsl=lsl,
        usl=usl,
        target=target,
        cp=cp,
        cpk=cpk,
        pp=pp,
        ppk=ppk,
        ppm_below_lsl=ppm_below,
        ppm_above_usl=ppm_above,
        ppm_total=(ppm_below or 0.0) + (ppm_above or 0.0),
        observed_out_of_spec=observed_out,
        normality=_normality_test(data),
        histogram=histogram,
        normal_curve=normal_curve,
    )


def _indices(
    mean: float, sigma: float, lsl: float | None, usl: float | None
) -> tuple[float | None, float | None]:
    """주어진 표준편차로 (Cp 계열, Cpk 계열) 지수를 계산합니다.

    편측 규격이면 Cp 계열은 None이고, Cpk 계열은 있는 쪽 값만 씁니다.

    Args:
        mean: 평균.
        sigma: 표준편차.
        lsl: 규격 하한.
        usl: 규격 상한.

    Returns:
        (Cp 또는 Pp, Cpk 또는 Ppk).
    """
    potential = (usl - lsl) / (6 * sigma) if lsl is not None and usl is not None else None
    sides: list[float] = []
    if usl is not None:
        sides.append((usl - mean) / (3 * sigma))
    if lsl is not None:
        sides.append((mean - lsl) / (3 * sigma))
    return potential, min(sides)


def _normality_test(data: np.ndarray) -> NormalityTest:
    """표본 크기에 맞는 정규성 검정을 수행합니다.

    Args:
        data: 측정값.

    Returns:
        정규성 검정 결과.
    """
    if data.size <= _SHAPIRO_MAX_N:
        statistic, p_value = stats.shapiro(data)
        method = "Shapiro-Wilk"
    else:
        statistic, p_value = stats.normaltest(data)
        method = "D'Agostino-Pearson"
    return NormalityTest(
        method=method,
        statistic=float(statistic),
        p_value=float(p_value),
        is_normal=bool(p_value >= 0.05),
    )


def _histogram_with_curve(
    data: np.ndarray, mean: float, std: float, lsl: float | None, usl: float | None
) -> tuple[list[HistogramBin], list[CurvePoint]]:
    """히스토그램 구간과, 같은 건수 단위로 환산한 정규분포 곡선을 만듭니다.

    곡선 범위는 데이터와 규격 한계를 모두 포함하도록 넓힙니다.

    Args:
        data: 측정값.
        mean: 평균.
        std: 전체 표준편차.
        lsl: 규격 하한.
        usl: 규격 상한.

    Returns:
        (히스토그램 구간 목록, 정규분포 곡선 점 목록).
    """
    counts, edges = np.histogram(data, bins="auto")
    # 구간이 너무 많으면 읽기 어려우므로 40개로 제한
    if counts.size > 40:
        counts, edges = np.histogram(data, bins=40)
    bin_width = float(edges[1] - edges[0])

    histogram = [
        HistogramBin(start=float(edges[i]), end=float(edges[i + 1]), count=int(counts[i]))
        for i in range(counts.size)
    ]

    candidates = [mean - 4 * std, mean + 4 * std, float(edges[0]), float(edges[-1])]
    candidates += [limit for limit in (lsl, usl) if limit is not None]
    xs = np.linspace(min(candidates), max(candidates), _NORMAL_CURVE_POINTS)
    ys = stats.norm.pdf(xs, mean, std) * data.size * bin_width
    curve = [CurvePoint(x=float(x), y=float(y)) for x, y in zip(xs, ys, strict=True)]

    return histogram, curve
