import time
import uuid

import httpx

from app.config import Settings
from app.models.schemas import (
    LeadHandoffRequest,
    LeadHandoffResponse,
    StepStatus,
    ValidationIssue,
    WorkflowStatus,
    WorkflowStep,
)
from app.services.http_client import HttpClient, HttpClientError
from app.services.idempotency import IdempotencyStore, idempotency_store
from app.transform.lead_handoff import lead_to_crm, lead_to_notification
from app.validation.rules import validate_lead


class WorkflowService:
    def __init__(
        self,
        settings: Settings,
        store: IdempotencyStore | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
    ):
        self._settings = settings
        self._http = HttpClient(settings, transport=transport)
        self._store = store or idempotency_store

    async def execute(self, request: LeadHandoffRequest) -> LeadHandoffResponse:
        execution_id = str(uuid.uuid4())
        correlation_id = request.correlation_id or str(uuid.uuid4())
        idempotency_key = request.idempotency_key.strip()

        cached = self._store.get(idempotency_key)
        if cached is not None:
            return cached.model_copy(update={"duplicate": True})

        steps: list[WorkflowStep] = []

        start = time.perf_counter()
        validation_issues = validate_lead(request)
        steps.append(
            _step(
                "validate",
                StepStatus.FAILED if validation_issues else StepStatus.SUCCESS,
                "Validation failed." if validation_issues else "Input validated.",
                started_at=start,
                validation_issues=validation_issues,
            )
        )
        if validation_issues:
            return self._failure(
                execution_id,
                correlation_id,
                WorkflowStatus.PERMANENT_FAILURE,
                steps,
                _format_validation_error(validation_issues),
            )

        start = time.perf_counter()
        crm_payload = lead_to_crm(request)
        steps.append(
            _step("transform_crm", StepStatus.SUCCESS, "Lead transformed to CRM format.", start)
        )

        try:
            crm_result, crm_attempts = await self._http.post_json(
                "/mock/v1/crm/contacts",
                crm_payload.model_dump(by_alias=True),
            )
        except HttpClientError as exc:
            steps.append(
                _step(
                    "send_crm",
                    StepStatus.FAILED,
                    exc.args[0],
                    started_at=start,
                    attempt_count=self._settings.http_max_retries + 1 if exc.retryable else 1,
                )
            )
            status = (
                WorkflowStatus.RETRYABLE_FAILURE
                if exc.retryable
                else WorkflowStatus.PERMANENT_FAILURE
            )
            return self._failure(execution_id, correlation_id, status, steps, exc.args[0])

        contact_id = crm_result["contactId"]
        steps.append(
            _step(
                "send_crm",
                StepStatus.SUCCESS,
                f"CRM contact created: {contact_id}.",
                started_at=start,
                attempt_count=crm_attempts,
            )
        )

        start = time.perf_counter()
        notification_payload = lead_to_notification(request, contact_id, correlation_id)
        steps.append(
            _step(
                "transform_notification",
                StepStatus.SUCCESS,
                "CRM result transformed to notification.",
                start,
            )
        )

        start = time.perf_counter()
        try:
            notification_result, notification_attempts = await self._http.post_json(
                "/mock/v1/notifications/send",
                notification_payload.model_dump(by_alias=True),
            )
        except HttpClientError as exc:
            steps.append(
                _step(
                    "send_notification",
                    StepStatus.FAILED,
                    exc.args[0],
                    started_at=start,
                    attempt_count=self._settings.http_max_retries + 1 if exc.retryable else 1,
                )
            )
            status = (
                WorkflowStatus.RETRYABLE_FAILURE
                if exc.retryable
                else WorkflowStatus.PERMANENT_FAILURE
            )
            return self._failure(execution_id, correlation_id, status, steps, exc.args[0])

        notification_id = notification_result["notificationId"]
        steps.append(
            _step(
                "send_notification",
                StepStatus.SUCCESS,
                f"Notification sent: {notification_id}.",
                started_at=start,
                attempt_count=notification_attempts,
            )
        )

        response = LeadHandoffResponse(
            executionId=execution_id,
            correlationId=correlation_id,
            status=WorkflowStatus.SUCCESS,
            duplicate=False,
            steps=steps,
            crmContactId=contact_id,
            notificationId=notification_id,
        )
        self._store.set(idempotency_key, response)
        return response

    def _failure(
        self,
        execution_id: str,
        correlation_id: str,
        status: WorkflowStatus,
        steps: list[WorkflowStep],
        error: str,
    ) -> LeadHandoffResponse:
        return LeadHandoffResponse(
            executionId=execution_id,
            correlationId=correlation_id,
            status=status,
            duplicate=False,
            steps=steps,
            error=error,
        )


def _step(
    name: str,
    status: StepStatus,
    detail: str,
    started_at: float,
    validation_issues: list[ValidationIssue] | None = None,
    attempt_count: int = 1,
) -> WorkflowStep:
    if validation_issues:
        detail = "; ".join(f"{issue.field}: {issue.message}" for issue in validation_issues)
    duration_ms = max(1, int((time.perf_counter() - started_at) * 1000))
    return WorkflowStep(
        name=name,
        status=status,
        durationMs=duration_ms,
        detail=detail,
        attemptCount=attempt_count,
    )


def _format_validation_error(issues: list[ValidationIssue]) -> str:
    return "; ".join(f"{issue.field}: {issue.message}" for issue in issues)
