"""테스트 공통 설정: 테스트마다 임시 DuckDB 파일을 씁니다."""

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import config
from app.main import app


@pytest.fixture
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """임시 DB를 바라보는 테스트 클라이언트를 만듭니다.

    Args:
        tmp_path: pytest 임시 폴더.
        monkeypatch: 설정 값을 바꾸기 위한 픽스처.

    Yields:
        FastAPI 테스트 클라이언트.
    """
    monkeypatch.setattr(config, "DB_PATH", tmp_path / "test.duckdb")
    with TestClient(app) as test_client:
        yield test_client
