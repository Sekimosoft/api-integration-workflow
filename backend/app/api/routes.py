from fastapi import APIRouter, Depends, HTTPException

from app.config import Settings, get_settings
from app.models.schemas import (
    ErrorResponse,
    LeadHandoffRequest,
    LeadHandoffResponse,
    SamplePayloadResponse,
)
from app.services.idempotency import idempotency_store
from app.services.workflow import WorkflowService

router = APIRouter(prefix="/api/v1")

SAMPLE_PAYLOAD = {
    "idempotencyKey": "demo-handoff-001",
    "fullName": "Alex Morgan",
    "email": "alex.morgan@northwind-demo.local",
    "company": "Northwind Analytics",
    "qualificationScore": 82,
    "notes": "Requested demo and pricing for 80 seats.",
}


def get_workflow_service(settings: Settings = Depends(get_settings)) -> WorkflowService:
    return WorkflowService(settings=settings, store=idempotency_store)


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/sample-payload", response_model=SamplePayloadResponse)
async def sample_payload() -> SamplePayloadResponse:
    return SamplePayloadResponse(payload=SAMPLE_PAYLOAD)


@router.post(
    "/workflows/lead-handoff",
    response_model=LeadHandoffResponse,
    responses={500: {"model": ErrorResponse}},
)
async def lead_handoff(
    request: LeadHandoffRequest,
    service: WorkflowService = Depends(get_workflow_service),
) -> LeadHandoffResponse:
    try:
        return await service.execute(request)
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Workflow execution failed. Please try again later.",
        ) from None
