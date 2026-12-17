"""통계 서비스 단위 테스트 (손으로 검산 가능한 작은 데이터 사용)."""

import numpy as np
import pytest

from app.services.capability import CapabilityInputError, compute_capability
from app.services.pareto import compute_pareto
from app.services.spc import SpcInputError, compute_imr, compute_xbar_r, detect_violations


class TestPareto:
    """파레토 계산."""

    def test_sorts_and_accumulates(self) -> None:
        """건수 내림차순 정렬과 누적 비율이 맞아야 합니다."""
        items, total = compute_pareto([("B", 20), ("A", 50), ("C", 30)])
        assert total == 100
        assert [item.category for item in items] == ["A", "C", "B"]
        assert [item.cumulative_percent for item in items] == [50.0, 80.0, 100.0]

    def test_groups_tail_into_other(self) -> None:
        """top_n을 넘는 범주는 '기타'로 묶여 마지막에 와야 합니다."""
        items, _ = compute_pareto([("A", 10), ("B", 1), ("C", 5), ("D", 2)], top_n=2)
        assert [item.category for item in items] == ["A", "C", "기타"]
        assert items[-1].count == 3

    def test_ignores_zero_counts(self) -> None:
        """건수가 0인 범주는 제외합니다."""
        items, total = compute_pareto([("A", 0), ("B", 0)])
        assert items == []
        assert total == 0


class TestViolations:
    """Western Electric 규칙."""

    def test_rule1_beyond_three_sigma(self) -> None:
        """3σ 밖의 점은 규칙 1 위반입니다."""
        result = detect_violations([0, 0.5, 3.5, 0], center=0, sigma=1)
        assert [(v.index, v.rules) for v in result] == [(2, [1])]

    def test_rule4_eight_on_one_side(self) -> None:
        """중심선 한쪽에 8점 연속이면 8번째 점부터 규칙 4 위반입니다."""
        result = detect_violations([0.5] * 9, center=0, sigma=1)
        assert [v.index for v in result if 4 in v.rules] == [7, 8]

    def test_rule2_two_of_three(self) -> None:
        """3점 중 2점이 같은 쪽 2σ 밖이면 규칙 2 위반입니다."""
        result = detect_violations([2.5, 0, 2.5], center=0, sigma=1)
        assert [(v.index, v.rules) for v in result] == [(2, [2])]

    def test_skips_none(self) -> None:
        """None 값은 판정하지 않습니다."""
        assert detect_violations([None, 5.0], center=0, sigma=1)[0].index == 1


class TestImr:
    """I-MR 관리도."""

    def test_limits(self) -> None:
        """MR-bar / 1.128로 σ를 추정해 관리한계를 계산합니다."""
        result = compute_imr([10, 12, 11, 13], ["1", "2", "3", "4"])
        mr_bar = (2 + 1 + 2) / 3
        assert result.individuals.center == pytest.approx(11.5)
        assert result.sigma == pytest.approx(mr_bar / 1.128)
        assert result.individuals.ucl == pytest.approx(11.5 + 3 * mr_bar / 1.128)
        assert result.moving_range.values[0] is None
        assert result.moving_range.ucl == pytest.approx(3.267 * mr_bar)

    def test_requires_two_points(self) -> None:
        """측정값이 1개면 오류입니다."""
        with pytest.raises(SpcInputError):
            compute_imr([1.0], ["1"])


class TestXbarR:
    """X̄-R 관리도."""

    def test_limits_and_exclusion(self) -> None:
        """크기가 다른 부분군은 제외하고 A2, D4 상수로 한계를 계산합니다."""
        groups = [("L1", [1, 2, 3]), ("L2", [2, 3, 4]), ("L3", [3, 4, 5]), ("L4", [9, 9])]
        result = compute_xbar_r(groups)
        assert result.subgroup_size == 3
        assert result.excluded_subgroups == ["L4"]
        assert result.xbar.center == pytest.approx(3.0)
        assert result.xbar.ucl == pytest.approx(3.0 + 1.023 * 2.0)
        assert result.range.ucl == pytest.approx(2.574 * 2.0)

    def test_rejects_size_one(self) -> None:
        """부분군 크기가 1이면 I-MR을 쓰라고 안내합니다."""
        with pytest.raises(SpcInputError, match="I-MR"):
            compute_xbar_r([("a", [1]), ("b", [2]), ("c", [3])])


class TestCapability:
    """공정능력."""

    def test_indices_match_definition(self) -> None:
        """Pp, Ppk는 전체 표준편차 정의와 일치해야 합니다."""
        rng = np.random.default_rng(0)
        data = rng.normal(100, 1, 500)
        result = compute_capability(data.tolist(), lsl=95, usl=105)
        std = data.std(ddof=1)
        assert result.pp == pytest.approx(10 / (6 * std))
        assert result.ppk == pytest.approx(min(105 - data.mean(), data.mean() - 95) / (3 * std))
        assert result.cp is not None and result.cp > 1.33
        assert sum(b.count for b in result.histogram) == 500
        assert result.normality.is_normal == (result.normality.p_value >= 0.05)

    def test_detects_non_normal(self) -> None:
        """지수분포처럼 치우친 데이터는 정규성이 기각되어야 합니다."""
        data = np.random.default_rng(1).exponential(1.0, 300)
        result = compute_capability(data.tolist(), lsl=None, usl=10)
        assert not result.normality.is_normal

    def test_one_sided_spec(self) -> None:
        """편측 규격이면 Cp/Pp는 없고 Cpk/Ppk만 있습니다."""
        result = compute_capability([float(v) for v in range(1, 21)], lsl=None, usl=30)
        assert result.cp is None and result.pp is None
        assert result.cpk is not None and result.ppm_below_lsl is None

    def test_rejects_constant_values(self) -> None:
        """산포가 0이면 오류입니다."""
        with pytest.raises(CapabilityInputError):
            compute_capability([5.0] * 10, lsl=0, usl=10)
