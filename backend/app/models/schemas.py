from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class Locale(str, Enum):
    EN = "en"
    JA = "ja"


class WorkflowStatus(str, Enum):
    SUCCESS = "success"
    RETRYABLE_FAILURE = "retryable_failure"
    PERMANENT_FAILURE = "permanent_failure"


class StepStatus(str, Enum):
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


class LeadHandoffRequest(BaseModel):
    idempotency_key: str = Field(..., alias="idempotencyKey", min_length=1, max_length=128)
    full_name: str = Field(..., alias="fullName", min_length=1, max_length=200)
    email: str = Field(..., min_length=3, max_length=254)
    company: str = Field(..., min_length=1, max_length=200)
    qualification_score: int = Field(..., alias="qualificationScore", ge=0, le=100)
    notes: str = Field(default="", max_length=2000)
    locale: Locale = Locale.EN
    correlation_id: str | None = Field(default=None, alias="correlationId", max_length=64)

    model_config = {"populate_by_name": True}


class ValidationIssue(BaseModel):
    field: str
    message: str


class WorkflowStep(BaseModel):
    name: str
    status: StepStatus
    duration_ms: int = Field(..., alias="durationMs")
    detail: str
    attempt_count: int = Field(default=1, alias="attemptCount")

    model_config = {"populate_by_name": True}


class LeadHandoffResponse(BaseModel):
    execution_id: str = Field(..., alias="executionId")
    correlation_id: str = Field(..., alias="correlationId")
    status: WorkflowStatus
    duplicate: bool = False
    steps: list[WorkflowStep]
    crm_contact_id: str | None = Field(default=None, alias="crmContactId")
    notification_id: str | None = Field(default=None, alias="notificationId")
    error: str | None = None

    model_config = {"populate_by_name": True}


class ErrorResponse(BaseModel):
    error: str
    execution_id: str | None = Field(default=None, alias="executionId")
    correlation_id: str | None = Field(default=None, alias="correlationId")

    model_config = {"populate_by_name": True}


class CrmContactPayload(BaseModel):
    external_ref: str = Field(..., alias="externalRef")
    idempotency_key: str = Field(..., alias="idempotencyKey")
    full_name: str = Field(..., alias="fullName")
    email: str
    company: str
    qualification_score: int = Field(..., alias="qualificationScore")
    source: str = "lead-handoff-workflow"

    model_config = {"populate_by_name": True}


class CrmContactResponse(BaseModel):
    contact_id: str = Field(..., alias="contactId")
    duplicate: bool = False

    model_config = {"populate_by_name": True}


class NotificationPayload(BaseModel):
    contact_id: str = Field(..., alias="contactId")
    recipient_email: str = Field(..., alias="recipientEmail")
    subject: str
    message: str
    company: str
    correlation_id: str = Field(..., alias="correlationId")

    model_config = {"populate_by_name": True}


class NotificationResponse(BaseModel):
    notification_id: str = Field(..., alias="notificationId")
    status: str

    model_config = {"populate_by_name": True}


class SamplePayloadResponse(BaseModel):
    payload: dict[str, Any]
