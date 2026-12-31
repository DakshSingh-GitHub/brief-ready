"""End-to-end integration tests covering all 7 REST API endpoints."""

from app.models.schemas import TBC_MARKER
from tests.conftest import load_benchmark_fixtures


def test_full_7_endpoint_lifecycle_and_immutability(test_client) -> None:
    client, storage = test_client

    # 1. Health
    h = client.get("/api/v1/health")
    assert h.status_code == 200 and h.json()["status"] == "ok"

    # 2. Analyze canonical prompt
    res = client.post(
        "/api/v1/analyze",
        json={"raw_text": "We want a standard Shopify store for 25 ceramic mugs."},
    )
    assert res.status_code == 200
    session = res.json()
    sid = session["session_id"]
    assert session["ephemeral"] is False
    assert session["metadata"]["latest_version"] == 1
    assert "AI-assisted draft" in session["ai_disclosure"]["draft_notice"]
    assert any(f["value"] == TBC_MARKER for f in session["brief"]["fields"])

    # 3. Get session
    fetched = client.get(f"/api/v1/sessions/{sid}")
    assert fetched.status_code == 200
    assert fetched.json()["session_id"] == sid

    # 4. Patch brief
    patched = client.patch(
        f"/api/v1/sessions/{sid}/brief",
        json={"project_title": "Ceramic Mugs Storefront", "notes": "Call Friday."},
    )
    assert patched.status_code == 200
    assert patched.json()["project_title"] == "Ceramic Mugs Storefront"
    assert patched.json()["notes"] == "Call Friday."

    # 5. Reconcile follow-up reply (creates immutable v2)
    rec = client.post(
        f"/api/v1/sessions/{sid}/reconcile",
        json={
            "reply_text": "Actually we want a custom headless checkout. Photos ready May 20."
        },
    )
    assert rec.status_code == 200
    rec_data = rec.json()
    assert rec_data["metadata"]["latest_version"] == 2
    assert len(rec_data["messages"]) == 2
    assert len(rec_data["versions"]) == 2
    assert rec_data["versions"][0]["version"] == 1
    assert rec_data["versions"][0]["contradictions"] == []  # v1 stays immutable
    assert rec_data["versions"][1]["diff"]["contradicted_count"] == 1
    assert rec_data["brief"]["notes"] == "Call Friday."

    # 6. Reclassify creates immutable v3
    recls = client.post(
        f"/api/v1/sessions/{sid}/reclassify",
        json={"project_type": "web_app_saas"},
    )
    assert recls.status_code == 200
    recls_data = recls.json()
    assert recls_data["metadata"]["latest_version"] == 3
    assert recls_data["versions"][2]["project_type"] == "web_app_saas"
    assert recls_data["versions"][2]["project_type_overridden"] is True
    assert recls_data["versions"][1]["project_type"] == "ecommerce"

    # 7. Delete session permanently
    deleted = client.delete(f"/api/v1/sessions/{sid}")
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True
    assert storage.list_session_objects(sid) == []
    assert client.get(f"/api/v1/sessions/{sid}").status_code == 404


def test_ephemeral_mode_writes_zero_storage_objects(test_client) -> None:
    client, storage = test_client
    res = client.post(
        "/api/v1/analyze",
        json={"raw_text": "Build a modern website quickly.", "ephemeral": True},
    )
    assert res.status_code == 200
    sid = res.json()["session_id"]
    assert res.json()["ephemeral"] is True
    assert storage.list_session_objects(sid) == []
    assert client.get(f"/api/v1/sessions/{sid}").status_code == 404


def test_rejects_oversized_input_with_422(test_client) -> None:
    client, _ = test_client
    res = client.post("/api/v1/analyze", json={"raw_text": "x" * 15001})
    assert res.status_code == 422


def test_rate_limit_blocks_16th_request_with_429(test_client) -> None:
    client, _ = test_client
    for _ in range(15):
        r = client.post(
            "/api/v1/analyze",
            json={"raw_text": "Build a modern website quickly.", "ephemeral": True},
        )
        assert r.status_code == 200

    blocked = client.post(
        "/api/v1/analyze",
        json={"raw_text": "Build a modern website quickly.", "ephemeral": True},
    )
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers


def test_pii_redaction_preserves_verified_quote_offsets(test_client) -> None:
    client, _ = test_client
    raw = "Need a 5-page website. Email priya@northstar.example or call +91 98765 43210."
    res = client.post("/api/v1/analyze", json={"raw_text": raw, "mask_pii": True})
    assert res.status_code == 200
    data = res.json()
    stored_text = data["messages"][0]["raw_text"]
    assert "priya@northstar.example" not in stored_text
    assert "[EMAIL_1]" in stored_text
    assert "[PHONE_1]" in stored_text
    for item in data["versions"][0]["confirmed"]:
        s = item["span"]
        assert stored_text[s["start"] : s["end"]] == s["verified_quote"]


def test_all_15_benchmark_fixtures_achieve_100_percent_quote_accuracy(test_client) -> None:
    client, _ = test_client
    fixtures = load_benchmark_fixtures()
    assert len(fixtures) == 15

    for fx in fixtures:
        res = client.post(
            "/api/v1/analyze",
            json={"raw_text": fx["raw_text"], "ephemeral": True},
        )
        assert res.status_code == 200, f"Fixture {fx['id']} failed"
        data = res.json()
        msg_text = data["messages"][0]["raw_text"]
        v1 = data["versions"][0]
        assert v1["is_project_request"] == fx["is_project_request"], fx["id"]

        for item in v1["confirmed"]:
            sp = item["span"]
            assert msg_text[sp["start"] : sp["end"]] == sp["verified_quote"]
        for item in v1["unclear"]:
            sp = item["span"]
            assert msg_text[sp["start"] : sp["end"]] == sp["verified_quote"]
        for ct in v1["contradictions"]:
            sa, sb = ct["span_a"], ct["span_b"]
            assert msg_text[sa["start"] : sa["end"]] == sa["verified_quote"]
            assert msg_text[sb["start"] : sb["end"]] == sb["verified_quote"]
