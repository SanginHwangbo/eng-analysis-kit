"""DuckDB 저장소 계층.

업로드한 데이터셋은 DuckDB의 `ds_<id>` 테이블로, 메타데이터는 `datasets` 테이블로 저장합니다.
SQL 인젝션을 막기 위해 테이블명은 서버가 만든 ID로만 구성하고,
컬럼명은 실제 존재하는 컬럼인지 확인한 뒤 큰따옴표로 감싸서 사용합니다.
"""

import re
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from typing import TypedDict

import duckdb
import pandas as pd

from app import config

# 서버가 발급하는 데이터셋 ID 형식 (32자리 16진수)
_DATASET_ID_PATTERN = re.compile(r"^[0-9a-f]{32}$")

# DuckDB 타입 → 컬럼 종류 분류용 접두어
_NUMERIC_PREFIXES = (
    "TINYINT", "SMALLINT", "INTEGER", "BIGINT", "HUGEINT", "UTINYINT", "USMALLINT",
    "UINTEGER", "UBIGINT", "FLOAT", "DOUBLE", "DECIMAL", "REAL",
)  # fmt: skip
_DATETIME_PREFIXES = ("TIMESTAMP", "DATE", "TIME")


class ColumnMeta(TypedDict):
    """컬럼 메타데이터."""

    name: str
    dtype: str
    kind: str


class DatasetMeta(TypedDict):
    """데이터셋 메타데이터."""

    id: str
    name: str
    file_name: str
    row_count: int
    created_at: datetime
    columns: list[ColumnMeta]


class DatasetNotFoundError(Exception):
    """요청한 데이터셋이 없을 때 발생합니다."""


class ColumnNotFoundError(Exception):
    """요청한 컬럼이 데이터셋에 없을 때 발생합니다."""


@contextmanager
def connect() -> Iterator[duckdb.DuckDBPyConnection]:
    """DuckDB 연결을 열고 메타데이터 테이블을 보장한 뒤 닫습니다.

    Yields:
        열린 DuckDB 연결.
    """
    config.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect(str(config.DB_PATH))
    try:
        con.execute(
            """
            CREATE TABLE IF NOT EXISTS datasets (
                id VARCHAR PRIMARY KEY,
                name VARCHAR NOT NULL,
                file_name VARCHAR NOT NULL,
                row_count BIGINT NOT NULL,
                created_at TIMESTAMP NOT NULL
            )
            """
        )
        yield con
    finally:
        con.close()


def quote_ident(name: str) -> str:
    """SQL 식별자를 큰따옴표로 감쌉니다.

    Args:
        name: 컬럼명 등 식별자.

    Returns:
        이스케이프된 식별자 문자열.
    """
    return '"' + name.replace('"', '""') + '"'


def table_name(dataset_id: str) -> str:
    """데이터셋 ID를 검증하고 테이블명으로 변환합니다.

    Args:
        dataset_id: 데이터셋 ID.

    Returns:
        `ds_<id>` 형식의 테이블명.

    Raises:
        DatasetNotFoundError: ID 형식이 올바르지 않을 때.
    """
    if not _DATASET_ID_PATTERN.match(dataset_id):
        raise DatasetNotFoundError(dataset_id)
    return f"ds_{dataset_id}"


def classify_dtype(dtype: str) -> str:
    """DuckDB 타입 문자열을 분석용 컬럼 종류로 분류합니다.

    Args:
        dtype: DuckDB 타입명 (예: DOUBLE, VARCHAR).

    Returns:
        "numeric", "datetime", "categorical" 중 하나.
    """
    upper = dtype.upper()
    if upper.startswith(_NUMERIC_PREFIXES):
        return "numeric"
    if upper.startswith(_DATETIME_PREFIXES):
        return "datetime"
    return "categorical"


def create_dataset(name: str, file_name: str, frame: pd.DataFrame) -> str:
    """DataFrame을 새 데이터셋 테이블로 저장합니다.

    Args:
        name: 화면에 보일 데이터셋 이름.
        file_name: 원본 파일명.
        frame: 저장할 데이터.

    Returns:
        새로 발급한 데이터셋 ID.
    """
    dataset_id = uuid.uuid4().hex
    table = table_name(dataset_id)
    with connect() as con:
        con.register("upload_frame", frame)
        con.execute(f"CREATE TABLE {table} AS SELECT * FROM upload_frame")
        con.unregister("upload_frame")
        con.execute(
            "INSERT INTO datasets VALUES (?, ?, ?, ?, ?)",
            [dataset_id, name, file_name, len(frame), datetime.now(UTC).replace(tzinfo=None)],
        )
    return dataset_id


def list_datasets() -> list[DatasetMeta]:
    """저장된 데이터셋 메타데이터 목록을 최신순으로 반환합니다.

    Returns:
        데이터셋 메타데이터 딕셔너리 목록.
    """
    with connect() as con:
        rows = con.execute(
            "SELECT id, name, file_name, row_count, created_at FROM datasets "
            "ORDER BY created_at DESC"
        ).fetchall()
        return [_metadata_with_columns(con, row) for row in rows]


def get_dataset(dataset_id: str) -> DatasetMeta:
    """데이터셋 하나의 메타데이터와 컬럼 정보를 반환합니다.

    Args:
        dataset_id: 데이터셋 ID.

    Returns:
        메타데이터 딕셔너리.

    Raises:
        DatasetNotFoundError: 데이터셋이 없을 때.
    """
    table_name(dataset_id)
    with connect() as con:
        row = con.execute(
            "SELECT id, name, file_name, row_count, created_at FROM datasets WHERE id = ?",
            [dataset_id],
        ).fetchone()
        if row is None:
            raise DatasetNotFoundError(dataset_id)
        return _metadata_with_columns(con, row)


def delete_dataset(dataset_id: str) -> None:
    """데이터셋 테이블과 메타데이터를 삭제합니다.

    Args:
        dataset_id: 데이터셋 ID.

    Raises:
        DatasetNotFoundError: 데이터셋이 없을 때.
    """
    get_dataset(dataset_id)
    with connect() as con:
        con.execute(f"DROP TABLE IF EXISTS {table_name(dataset_id)}")
        con.execute("DELETE FROM datasets WHERE id = ?", [dataset_id])


def fetch_rows(
    dataset_id: str, limit: int, offset: int
) -> tuple[list[str], list[tuple[object, ...]]]:
    """데이터셋 원시 행을 페이지 단위로 읽습니다.

    Args:
        dataset_id: 데이터셋 ID.
        limit: 가져올 최대 행 수.
        offset: 건너뛸 행 수.

    Returns:
        (컬럼명 목록, 행 튜플 목록).
    """
    get_dataset(dataset_id)
    with connect() as con:
        result = con.execute(
            f"SELECT * FROM {table_name(dataset_id)} LIMIT ? OFFSET ?", [limit, offset]
        )
        columns = [desc[0] for desc in result.description]
        return columns, result.fetchall()


def require_columns(dataset_id: str, columns: list[str]) -> DatasetMeta:
    """요청한 컬럼이 모두 데이터셋에 있는지 확인합니다.

    Args:
        dataset_id: 데이터셋 ID.
        columns: 확인할 컬럼명 목록.

    Returns:
        데이터셋 메타데이터.

    Raises:
        ColumnNotFoundError: 없는 컬럼이 있을 때.
    """
    meta = get_dataset(dataset_id)
    available = {col["name"] for col in meta["columns"]}
    missing = [col for col in columns if col not in available]
    if missing:
        raise ColumnNotFoundError(", ".join(missing))
    return meta


def fetch_columns(dataset_id: str, columns: list[str], order_by: str | None = None) -> pd.DataFrame:
    """지정한 컬럼만 DataFrame으로 읽습니다.

    Args:
        dataset_id: 데이터셋 ID.
        columns: 읽을 컬럼명 목록.
        order_by: 정렬 기준 컬럼 (없으면 저장 순서).

    Returns:
        요청한 컬럼으로 구성된 DataFrame.

    Raises:
        ColumnNotFoundError: 존재하지 않는 컬럼을 요청했을 때.
    """
    require_columns(dataset_id, [*columns, *([order_by] if order_by else [])])
    select = ", ".join(quote_ident(col) for col in dict.fromkeys(columns))
    order = f" ORDER BY {quote_ident(order_by)}" if order_by else ""
    with connect() as con:
        return con.execute(f"SELECT {select} FROM {table_name(dataset_id)}{order}").df()


def query(dataset_id: str, sql_template: str, params: list[object] | None = None) -> list[tuple]:
    """데이터셋 테이블에 대해 SQL을 실행합니다.

    `sql_template`의 `{table}` 자리에 검증된 테이블명이 들어갑니다.
    컬럼명은 호출하는 쪽에서 `quote_ident`로 감싸야 합니다.

    Args:
        dataset_id: 데이터셋 ID.
        sql_template: `{table}` 자리표시자가 있는 SQL.
        params: 바인딩 파라미터.

    Returns:
        결과 행 튜플 목록.
    """
    with connect() as con:
        return con.execute(
            sql_template.format(table=table_name(dataset_id)), params or []
        ).fetchall()


def _metadata_with_columns(
    con: duckdb.DuckDBPyConnection, row: tuple[str, str, str, int, datetime]
) -> DatasetMeta:
    """메타데이터 행에 컬럼 정보(이름, 타입, 종류)를 붙입니다.

    Args:
        con: 열린 DuckDB 연결.
        row: datasets 테이블의 한 행.

    Returns:
        컬럼 정보가 포함된 메타데이터 딕셔너리.
    """
    dataset_id, name, file_name, row_count, created_at = row
    described = con.execute(f"DESCRIBE {table_name(dataset_id)}").fetchall()
    return {
        "id": dataset_id,
        "name": name,
        "file_name": file_name,
        "row_count": row_count,
        "created_at": created_at,
        "columns": [
            {"name": col[0], "dtype": col[1], "kind": classify_dtype(col[1])} for col in described
        ],
    }
