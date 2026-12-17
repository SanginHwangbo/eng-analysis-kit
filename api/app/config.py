"""환경변수 기반 설정.

별도 의존성 없이 os.environ에서 읽습니다. 값이 없으면 로컬 개발용 기본값을 씁니다.
"""

import os
from pathlib import Path

# api/ 폴더 기준 경로
BASE_DIR = Path(__file__).resolve().parent.parent

# DuckDB 파일 경로 (업로드한 데이터셋이 테이블로 저장됨)
DB_PATH = Path(os.environ.get("ENG_DB_PATH", BASE_DIR / "data" / "eng.duckdb"))

# CORS 허용 출처 (쉼표로 구분)
CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ENG_CORS_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

# 업로드 최대 크기 (MB)
MAX_UPLOAD_MB = int(os.environ.get("ENG_MAX_UPLOAD_MB", "50"))
