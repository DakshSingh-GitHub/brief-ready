"""Health check endpoint tests."""

from fastapi.testclient import TestClient

from app.main import create_app


def test_health_endpoint_returns_expected_payload() -> None:
    app = create_app()
    client = TestClient(app)

    response = client.get("/api/v1/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["storage_backend"] in ("local", "firebase")
    assert isinstance(payload["model"], str) and payload["model"]
    assert payload["version"] == "1.0.0"
