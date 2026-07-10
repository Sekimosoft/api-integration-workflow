import uuid

from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    CrmContactPayload,
    CrmContactResponse,
    NotificationPayload,
    NotificationResponse,
)

router = APIRouter(prefix="/mock/v1")

_crm_contacts: dict[str, dict[str, str]] = {}
_notification_attempts: dict[str, int] = {}


def reset_mock_state() -> None:
    _crm_contacts.clear()
    _notification_attempts.clear()


@router.post("/crm/contacts", response_model=CrmContactResponse)
async def create_crm_contact(payload: CrmContactPayload) -> CrmContactResponse:
    external_ref = payload.external_ref.strip().lower()
    idempotency_key = payload.idempotency_key.strip()

    if payload.company.strip().upper() == "BLOCKED":
        raise HTTPException(status_code=400, detail="Company is blocked from CRM import.")

    existing = _crm_contacts.get(external_ref)
    if existing is not None:
        if existing["idempotencyKey"] != idempotency_key:
            raise HTTPException(
                status_code=409,
                detail="Duplicate external reference without matching idempotency key.",
            )
        return CrmContactResponse(contactId=existing["contactId"], duplicate=True)

    contact_id = f"crm-{uuid.uuid4().hex[:8]}"
    _crm_contacts[external_ref] = {
        "contactId": contact_id,
        "idempotencyKey": idempotency_key,
    }
    return CrmContactResponse(contactId=contact_id, duplicate=False)


@router.post("/notifications/send", response_model=NotificationResponse)
async def send_notification(payload: NotificationPayload) -> NotificationResponse:
    if payload.company.strip().upper() == "BLOCKED":
        raise HTTPException(status_code=400, detail="Notifications blocked for this company.")

    if "retry-demo" in payload.message.lower():
        key = payload.correlation_id
        attempt = _notification_attempts.get(key, 0) + 1
        _notification_attempts[key] = attempt
        if attempt == 1:
            raise HTTPException(status_code=503, detail="Notification service temporarily unavailable.")

    notification_id = f"notif-{uuid.uuid4().hex[:8]}"
    return NotificationResponse(notificationId=notification_id, status="sent")
