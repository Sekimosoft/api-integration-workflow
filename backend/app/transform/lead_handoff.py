from app.models.schemas import CrmContactPayload, LeadHandoffRequest, NotificationPayload


def lead_to_crm(request: LeadHandoffRequest) -> CrmContactPayload:
    return CrmContactPayload(
        externalRef=request.email.strip().lower(),
        idempotencyKey=request.idempotency_key.strip(),
        fullName=request.full_name.strip(),
        email=request.email.strip().lower(),
        company=request.company.strip(),
        qualificationScore=request.qualification_score,
    )


def lead_to_notification(
    request: LeadHandoffRequest,
    contact_id: str,
    correlation_id: str,
) -> NotificationPayload:
    score = request.qualification_score
    tier = "high" if score >= 70 else "medium" if score >= 40 else "low"
    subject = f"Qualified lead handoff: {request.company.strip()}"
    message = (
        f"New qualified lead ({tier} priority, score {score}). "
        f"Contact: {request.full_name.strip()} ({request.email.strip()}). "
        f"Notes: {request.notes.strip() or 'None'}"
    )
    return NotificationPayload(
        contactId=contact_id,
        recipientEmail="sales-notifications@demo.sekimosoft.local",
        subject=subject,
        message=message,
        company=request.company.strip(),
        correlationId=correlation_id,
    )
