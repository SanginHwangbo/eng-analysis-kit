"""업로드 파일(CSV, Excel)을 DataFrame으로 읽는 서비스."""

import io
from pathlib import PurePath

import pandas as pd

# 국내 설비/MES에서 내보낸 CSV는 cp949(EUC-KR)인 경우가 많아 순서대로 시도합니다.
_CSV_ENCODINGS = ("utf-8-sig", "cp949", "latin-1")
SUPPORTED_EXTENSIONS = (".csv", ".xlsx", ".xls")


class UnsupportedFileError(ValueError):
    """지원하지 않는 파일 형식이거나 내용을 읽을 수 없을 때 발생합니다."""


def read_upload(file_name: str, content: bytes) -> pd.DataFrame:
    """업로드한 파일 내용을 DataFrame으로 변환합니다.

    Args:
        file_name: 원본 파일명 (확장자로 형식을 판단).
        content: 파일 바이트.

    Returns:
        컬럼명이 정리된 DataFrame.

    Raises:
        UnsupportedFileError: 형식을 지원하지 않거나, 비어 있거나, 읽을 수 없을 때.
    """
    suffix = PurePath(file_name).suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise UnsupportedFileError(
            f"지원하지 않는 형식입니다: {suffix or '(확장자 없음)'}. "
            "CSV 또는 Excel 파일을 올려 주세요."
        )

    frame = _read_csv(content) if suffix == ".csv" else _read_excel(content)
    if frame.empty or len(frame.columns) == 0:
        raise UnsupportedFileError("파일에 데이터가 없습니다.")

    return _normalize_columns(frame)


def _read_csv(content: bytes) -> pd.DataFrame:
    """인코딩을 바꿔 가며 CSV를 읽습니다.

    Args:
        content: CSV 바이트.

    Returns:
        DataFrame.
    """
    last_error: Exception | None = None
    for encoding in _CSV_ENCODINGS:
        try:
            frame = pd.read_csv(io.BytesIO(content), encoding=encoding)
            return _parse_datetime_columns(frame)
        except UnicodeDecodeError as error:
            last_error = error
        except pd.errors.EmptyDataError as error:
            raise UnsupportedFileError("파일에 데이터가 없습니다.") from error
        except pd.errors.ParserError as error:
            raise UnsupportedFileError(f"CSV 형식이 올바르지 않습니다: {error}") from error
    raise UnsupportedFileError("파일 인코딩을 인식할 수 없습니다.") from last_error


def _read_excel(content: bytes) -> pd.DataFrame:
    """Excel 파일의 첫 번째 시트를 읽습니다.

    Args:
        content: Excel 바이트.

    Returns:
        DataFrame.
    """
    try:
        return pd.read_excel(io.BytesIO(content), sheet_name=0)
    except ValueError as error:
        raise UnsupportedFileError(f"Excel 파일을 읽을 수 없습니다: {error}") from error


def _parse_datetime_columns(frame: pd.DataFrame) -> pd.DataFrame:
    """문자열 컬럼 중 대부분이 날짜/시간으로 해석되는 컬럼을 datetime으로 바꿉니다.

    Args:
        frame: 원본 DataFrame.

    Returns:
        날짜 컬럼이 변환된 DataFrame.
    """
    for column in frame.columns:
        series = frame[column]
        if not pd.api.types.is_string_dtype(series) or series.dropna().empty:
            continue
        parsed = pd.to_datetime(series, errors="coerce", format="mixed")
        # 값의 90% 이상이 날짜로 해석될 때만 날짜 컬럼으로 간주
        if parsed.notna().sum() >= 0.9 * series.notna().sum():
            frame[column] = parsed
    return frame


def _normalize_columns(frame: pd.DataFrame) -> pd.DataFrame:
    """컬럼명의 공백을 정리하고, 비어 있거나 중복된 이름을 고유하게 만듭니다.

    Args:
        frame: 원본 DataFrame.

    Returns:
        컬럼명이 정리된 DataFrame.
    """
    seen: dict[str, int] = {}
    names: list[str] = []
    for index, raw in enumerate(frame.columns):
        name = str(raw).strip() or f"column_{index + 1}"
        if name.startswith("Unnamed:"):
            name = f"column_{index + 1}"
        count = seen.get(name, 0)
        seen[name] = count + 1
        names.append(name if count == 0 else f"{name}_{count + 1}")
    frame.columns = names
    return frame
