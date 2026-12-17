"""API 통합 테스트: 샘플 데이터 업로드부터 각 분석까지."""

import io

from fastapi.testclient import TestClient

from scripts.generate_sample import build_sample


def _upload_sample(client: TestClient, encoding: str = "utf-8-sig") -> str:
    """샘플 CSV를 업로드하고 데이터셋 ID를 반환합니다.

    Args:
        client: 테스트 클라이언트.
        encoding: CSV 인코딩.

    Returns:
        데이터셋 ID.
    """
    buffer = io.BytesIO()
    build_sample().to_csv(buffer, index=False, encoding=encoding)
    response = client.post(
        "/datasets",
        files={"file": ("sample_process.csv", buffer.getvalue(), "text/csv")},
        data={"name": "샘플 공정"},
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_upload_infers_column_kinds(client: TestClient) -> None:
    """업로드 시 컬럼 종류(숫자/날짜/범주)를 추론합니다."""
    dataset_id = _upload_sample(client)
    info = client.get(f"/datasets/{dataset_id}").json()
    kinds = {col["name"]: col["kind"] for col in info["columns"]}
    assert info["row_count"] == 300
    assert kinds["thickness_nm"] == "numeric"
    assert kinds["measured_at"] == "datetime"
    assert kinds["defect_type"] == "categorical"


def test_upload_cp949_csv(client: TestClient) -> None:
    """cp949로 저장된 CSV도 한글이 깨지지 않아야 합니다."""
    dataset_id = _upload_sample(client, encoding="cp949")
    rows = client.get(f"/datasets/{dataset_id}/rows", params={"limit": 300}).json()
    defect_index = rows["columns"].index("defect_type")
    assert any(row[defect_index] == "스크래치" for row in rows["rows"])


def test_rejects_unsupported_file(client: TestClient) -> None:
    """지원하지 않는 확장자는 400입니다."""
    response = client.post("/datasets", files={"file": ("a.txt", b"x", "text/plain")})
    assert response.status_code == 400


def test_rows_pagination(client: TestClient) -> None:
    """행 조회는 limit/offset을 따릅니다."""
    dataset_id = _upload_sample(client)
    body = client.get(f"/datasets/{dataset_id}/rows", params={"limit": 10, "offset": 5}).json()
    assert len(body["rows"]) == 10
    assert body["total"] == 300


def test_pareto(client: TestClient) -> None:
    """불량 유형별 건수 합계가 pandas 집계와 같고, 내림차순이어야 합니다."""
    dataset_id = _upload_sample(client)
    body = client.post(
        "/analysis/pareto",
        json={
            "dataset_id": dataset_id,
            "category_column": "defect_type",
            "count_column": "defect_qty",
        },
    ).json()
    expected = build_sample().groupby("defect_type")["defect_qty"].sum()
    counts = {item["category"]: item["count"] for item in body["items"]}
    assert counts == {key: float(value) for key, value in expected.items()}
    ordered = [item["count"] for item in body["items"]]
    assert ordered == sorted(ordered, reverse=True)
    assert body["items"][-1]["cumulative_percent"] == 100.0


def test_imr_detects_shift(client: TestClient) -> None:
    """샘플 데이터의 평균 이동을 관리 규칙이 잡아내야 합니다."""
    dataset_id = _upload_sample(client)
    body = client.post(
        "/analysis/spc/imr",
        json={
            "dataset_id": dataset_id,
            "value_column": "thickness_nm",
            "order_column": "measured_at",
        },
    ).json()
    assert body["n"] == 300
    assert len(body["individuals"]["violations"]) > 0


def test_xbar_r(client: TestClient) -> None:
    """로트별 5개 측정값으로 X̄-R 관리도를 그립니다."""
    dataset_id = _upload_sample(client)
    body = client.post(
        "/analysis/spc/xbar-r",
        json={
            "dataset_id": dataset_id,
            "value_column": "thickness_nm",
            "subgroup_column": "lot_id",
            "order_column": "measured_at",
        },
    ).json()
    assert body["subgroup_size"] == 5
    assert body["subgroup_count"] == 60
    assert body["xbar"]["labels"][0] == "L001"


def test_capability_validates_spec(client: TestClient) -> None:
    """규격이 없으면 422, 있으면 지수를 계산합니다."""
    dataset_id = _upload_sample(client)
    missing = client.post(
        "/analysis/capability", json={"dataset_id": dataset_id, "value_column": "thickness_nm"}
    )
    assert missing.status_code == 422

    body = client.post(
        "/analysis/capability",
        json={"dataset_id": dataset_id, "value_column": "thickness_nm", "lsl": 95, "usl": 105},
    ).json()
    assert body["n"] == 300
    assert body["cpk"] is not None


def test_non_numeric_column_is_rejected(client: TestClient) -> None:
    """숫자가 아닌 컬럼으로 관리도를 요청하면 400입니다."""
    dataset_id = _upload_sample(client)
    response = client.post(
        "/analysis/spc/imr", json={"dataset_id": dataset_id, "value_column": "line"}
    )
    assert response.status_code == 400
    assert "숫자형" in response.json()["detail"]


def test_unknown_dataset_is_404(client: TestClient) -> None:
    """없는 데이터셋은 404입니다."""
    assert client.get("/datasets/" + "0" * 32).status_code == 404
    assert client.get("/datasets/not-an-id").status_code == 404


def test_delete(client: TestClient) -> None:
    """삭제 후에는 조회되지 않습니다."""
    dataset_id = _upload_sample(client)
    assert client.delete(f"/datasets/{dataset_id}").status_code == 204
    assert client.get(f"/datasets/{dataset_id}").status_code == 404
