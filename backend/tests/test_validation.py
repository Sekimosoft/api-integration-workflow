import pytest

from app.models.schemas import LeadHandoffRequest, Locale
from app.transform.lead_handoff import lead_to_crm, lead_to_notification
from app.validation.rules import validate_lead


def _request(**overrides):
    base = {
        "idempotencyKey": "key-1",
        "fullName": "Alex Morgan",
        "email": "alex@demo.local",
        "company": "Northwind Analytics",
        "qualificationScore": 75,
        "notes": "Demo notes",
        "locale": "en",
    }
    base.update(overrides)
    return LeadHandoffRequest(**base)


def test_validate_lead_success():
    assert validate_lead(_request()) == []


def test_validate_lead_invalid_email():
    issues = validate_lead(_request(email="bad-email"))
    assert any(issue.field == "email" for issue in issues)


def test_validate_lead_score_out_of_range():
    req = LeadHandoffRequest.model_construct(
        idempotency_key="key-1",
        full_name="Alex Morgan",
        email="alex@demo.local",
        company="Northwind Analytics",
        qualification_score=150,
        notes="Demo notes",
        locale=Locale.EN,
    )
    issues = validate_lead(req)
    assert any(issue.field == "qualificationScore" for issue in issues)


def test_validate_lead_japanese_messages():
    issues = validate_lead(_request(email="bad", locale=Locale.JA))
    assert issues[0].message == "有効なメールアドレスを入力してください。"


def test_lead_to_crm_transform():
    payload = lead_to_crm(_request())
    assert payload.external_ref == "alex@demo.local"
    assert payload.source == "lead-handoff-workflow"


def test_lead_to_notification_transform():
    payload = lead_to_notification(_request(), "crm-abc", "corr-123")
    assert payload.contact_id == "crm-abc"
    assert payload.correlation_id == "corr-123"
    assert "Northwind Analytics" in payload.subject
