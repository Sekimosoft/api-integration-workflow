from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.mock_routes import router as mock_router
from app.api.routes import router
from app.config import get_settings

settings = get_settings()

app = FastAPI(
    title="API Integration Workflow",
    description="Qualified lead handoff with validation, transformation, and mock API integration.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(mock_router)


@app.get("/")
async def root() -> dict[str, str]:
    return {
        "name": "API Integration Workflow",
        "company": "Sekimosoft",
        "docs": "/docs",
    }
