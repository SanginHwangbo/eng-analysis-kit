"""샘플 공정 데이터를 생성합니다.

모의 데이터입니다. 박막 두께 측정값과 불량 기록을 흉내 내며,
SPC 규칙 위반을 확인할 수 있도록 중간에 공정 평균 이동(shift)을 넣었습니다.

실행: python scripts/generate_sample.py  →  ../sample-data/sample_process.csv
"""

import logging
from pathlib import Path

import numpy as np
import pandas as pd

OUTPUT = Path(__file__).resolve().parents[2] / "sample-data" / "sample_process.csv"

LOT_COUNT = 60
SAMPLES_PER_LOT = 5
DEFECT_TYPES = ["스크래치", "이물", "치수불량", "크랙", "변색", "기타"]
DEFECT_WEIGHTS = [0.38, 0.24, 0.16, 0.10, 0.07, 0.05]


def build_sample(seed: int = 42) -> pd.DataFrame:
    """샘플 공정 데이터를 만듭니다.

    Args:
        seed: 난수 시드 (같은 시드면 같은 데이터).

    Returns:
        측정/불량 기록 DataFrame.
    """
    rng = np.random.default_rng(seed)
    start = pd.Timestamp("2026-11-02 08:00")
    records: list[dict[str, object]] = []

    for lot in range(LOT_COUNT):
        line = ["A", "B", "C"][lot % 3]
        equipment = f"EQ-{(lot % 4) + 1:02d}"
        # 40번째 로트부터 평균이 +1.6nm 이동 (설비 이상 상황 재현)
        mean_shift = 1.6 if lot >= 40 else 0.0
        for sample in range(SAMPLES_PER_LOT):
            measured_at = start + pd.Timedelta(hours=lot * 2, minutes=sample * 10)
            thickness = rng.normal(100.0 + mean_shift, 1.2)
            is_defect = rng.random() < (0.10 if lot < 40 else 0.18)
            records.append(
                {
                    "measured_at": measured_at,
                    "lot_id": f"L{lot + 1:03d}",
                    "line": line,
                    "equipment": equipment,
                    "shift": "주간" if 8 <= measured_at.hour < 20 else "야간",
                    "thickness_nm": round(float(thickness), 3),
                    "defect_type": rng.choice(DEFECT_TYPES, p=DEFECT_WEIGHTS)
                    if is_defect
                    else None,
                    "defect_qty": int(rng.integers(1, 6)) if is_defect else 0,
                }
            )

    return pd.DataFrame.from_records(records)


def main() -> None:
    """샘플 CSV를 저장합니다 (Excel에서 한글이 깨지지 않도록 UTF-8 BOM 사용)."""
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    build_sample().to_csv(OUTPUT, index=False, encoding="utf-8-sig")
    logging.getLogger(__name__).info("샘플 데이터 저장: %s", OUTPUT)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    main()
