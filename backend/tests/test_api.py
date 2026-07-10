import pytest
from httpx import ASGITransport, AsyncClient

from app.api.mock_routes import reset_mock_state
from app.api.routes import get_workflow_service
from app.config import get_settings
from app.main import app
from app.services.idempotency import idempotency_store
from app.services.workflow import WorkflowService


@pytest.fixture(autouse=True)
def reset_state():
    idempotency_store.clear()
    reset_mock_state()
    get_settings.cache_clear()
    app.dependency_overrides.clear()
    yield
    idempotency_store.clear()
    reset_mock_state()
    get_settings.cache_clear()
    app.dependency_overrides.clear()


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)

    def _workflow_service():
        settings = get_settings()
        return WorkflowService(
            settings=settings,
            store=idempotency_store,
            transport=transport,
        )

    app.dependency_overrides[get_workflow_service] = _workflow_service

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


def _payload(**overrides):
    base = {
        "idempotencyKey": "test-key-001",
        "fullName": "Alex Morgan",
        "email": "alex.morgan@northwind-demo.local",
        "company": "Northwind Analytics",
        "qualificationScore": 82,
        "notes": "Demo lead for portfolio workflow.",
    }
    base.update(overrides)
    return base


@pytest.mark.asyncio
async def test_health(client):
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_sample_payload(client):
    response = await client.get("/api/v1/sample-payload")
    assert response.status_code == 200
    payload = response.json()["payload"]
    assert payload["fullName"] == "Alex Morgan"
    assert payload["qualificationScore"] == 82


@pytest.mark.asyncio
async def test_lead_handoff_success(client):
    response = await client.post("/api/v1/workflows/lead-handoff", json=_payload())
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["duplicate"] is False
    assert data["executionId"]
    assert data["correlationId"]
    assert data["crmContactId"].startswith("crm-")
    assert data["notificationId"].startswith("notif-")
    step_names = [step["name"] for step in data["steps"]]
    assert step_names == [
        "validate",
        "transform_crm",
        "send_crm",
        "transform_notification",
        "send_notification",
    ]


@pytest.mark.asyncio
async def test_lead_handoff_validation_failure(client):
    response = await client.post(
        "/api/v1/workflows/lead-handoff",
        json=_payload(email="not-an-email", idempotencyKey="invalid-email-key"),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "permanent_failure"
    assert data["steps"][0]["name"] == "validate"
    assert data["steps"][0]["status"] == "failed"
    assert "email" in data["error"]


@pytest.mark.asyncio
async def test_lead_handoff_blocked_company(client):
    response = await client.post(
        "/api/v1/workflows/lead-handoff",
        json=_payload(company="BLOCKED", idempotencyKey="blocked-key"),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "permanent_failure"
    assert "blocked" in data["error"].lower()


@pytest.mark.asyncio
async def test_lead_handoff_retry_demo(client):
    response = await client.post(
        "/api/v1/workflows/lead-handoff",
        json=_payload(notes="Please include retry-demo in processing.", idempotencyKey="retry-key"),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    notification_step = next(step for step in data["steps"] if step["name"] == "send_notification")
    assert notification_step["attemptCount"] >= 2


@pytest.mark.asyncio
async def test_lead_handoff_idempotency_duplicate(client):
    first = await client.post("/api/v1/workflows/lead-handoff", json=_payload())
    assert first.status_code == 200
    first_data = first.json()

    second = await client.post("/api/v1/workflows/lead-handoff", json=_payload())
    assert second.status_code == 200
    second_data = second.json()
    assert second_data["duplicate"] is True
    assert second_data["crmContactId"] == first_data["crmContactId"]
    assert second_data["notificationId"] == first_data["notificationId"]


@pytest.mark.asyncio
async def test_mock_crm_duplicate_without_idempotency(client):
    await client.post("/api/v1/workflows/lead-handoff", json=_payload(idempotencyKey="crm-dup-a"))

    response = await client.post(
        "/api/v1/workflows/lead-handoff",
        json=_payload(idempotencyKey="crm-dup-b"),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "permanent_failure"
    assert "duplicate" in data["error"].lower()
