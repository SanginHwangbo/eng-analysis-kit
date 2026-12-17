"""파레토 분석 서비스."""

from app.schemas import ParetoItem


def compute_pareto(
    counts: list[tuple[str, float]], top_n: int | None = None
) -> tuple[list[ParetoItem], float]:
    """범주별 건수로 파레토 표를 계산합니다.

    건수 내림차순으로 정렬하고, `top_n`을 넘는 범주는 "기타"로 묶습니다.
    "기타"는 건수와 관계없이 항상 마지막에 둡니다.

    Args:
        counts: (범주, 건수) 목록.
        top_n: 개별로 표시할 최대 범주 수. None이면 모두 표시.

    Returns:
        (파레토 항목 목록, 전체 건수).
    """
    valid = [(str(category), float(count)) for category, count in counts if count > 0]
    ordered = sorted(valid, key=lambda item: (-item[1], item[0]))

    if top_n is not None and len(ordered) > top_n:
        others = sum(count for _, count in ordered[top_n:])
        ordered = [*ordered[:top_n], ("기타", others)]

    total = sum(count for _, count in ordered)
    if total == 0:
        return [], 0.0

    items: list[ParetoItem] = []
    cumulative = 0.0
    for category, count in ordered:
        cumulative += count
        items.append(
            ParetoItem(
                category=category,
                count=count,
                percent=round(count / total * 100, 2),
                cumulative_percent=round(cumulative / total * 100, 2),
            )
        )
    return items, total
