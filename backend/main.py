"""FastAPI backend serving the Supabase-backed API and frontend."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

from backend.config import BASE_DIR, SUPABASE_ITEMS_TABLE, SUPABASE_SECRET_KEY, SUPABASE_URL
from backend.supabase_client import SupabaseClient

FRONTEND_DIR = BASE_DIR / "frontend"


class ItemCreate(BaseModel):
    """Payload for creating a new item."""

    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(default="", max_length=2000)
    category: str = Field(default="General", max_length=50)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Title cannot be blank.")
        return stripped

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str) -> str:
        return value.strip()

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        stripped = value.strip()
        return stripped or "General"


class ItemOut(BaseModel):
    """Serialized item returned by the API."""

    id: int
    title: str
    description: str
    category: str
    created_at: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage Supabase HTTP client lifecycle."""
    client = SupabaseClient(
        supabase_url=SUPABASE_URL,
        secret_key=SUPABASE_SECRET_KEY,
        table=SUPABASE_ITEMS_TABLE,
    )
    app.state.supabase = client
    try:
        yield
    finally:
        await client.aclose()


app = FastAPI(
    title="Supabase FastAPI Items App",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_supabase(request: Request) -> SupabaseClient:
    return request.app.state.supabase


def _format_supabase_http_error(exc: httpx.HTTPStatusError) -> str:
    try:
        payload = exc.response.json()
        if isinstance(payload, dict) and payload.get("message"):
            return f"Supabase error ({exc.response.status_code}): {payload['message']}"
    except Exception:
        pass
    text = exc.response.text.strip()
    return f"Supabase error ({exc.response.status_code}): {text or exc.response.reason_phrase}"


@app.get("/api/health")
async def health_check(request: Request) -> dict[str, str]:
    """Check connectivity to Supabase PostgREST."""
    supabase = _get_supabase(request)
    try:
        await supabase.health_check()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=_format_supabase_http_error(exc),
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Unable to reach Supabase: {exc}",
        ) from exc

    return {
        "status": "ok",
        "supabase": "connected",
        "table": SUPABASE_ITEMS_TABLE,
    }


@app.get("/api/items", response_model=list[ItemOut])
async def list_items(
    request: Request,
    category: str | None = Query(default=None, max_length=50),
    q: str | None = Query(default=None, max_length=200),
) -> list[dict[str, Any]]:
    """List items from Supabase with optional category and search filtering."""
    supabase = _get_supabase(request)
    try:
        return await supabase.list_items(category=category, q=q)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=_format_supabase_http_error(exc),
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to reach Supabase: {exc}",
        ) from exc


@app.post("/api/items", response_model=ItemOut, status_code=status.HTTP_201_CREATED)
async def create_item(request: Request, payload: ItemCreate) -> dict[str, Any]:
    """Create a new item in Supabase."""
    supabase = _get_supabase(request)
    try:
        return await supabase.create_item(
            title=payload.title,
            description=payload.description,
            category=payload.category,
        )
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=_format_supabase_http_error(exc),
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to reach Supabase: {exc}",
        ) from exc


@app.delete("/api/items/{item_id}")
async def delete_item(request: Request, item_id: int) -> dict[str, Any]:
    """Delete an item from Supabase by id."""
    supabase = _get_supabase(request)
    try:
        deleted = await supabase.delete_item(item_id)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=_format_supabase_http_error(exc),
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to reach Supabase: {exc}",
        ) from exc

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Item {item_id} not found.",
        )
    return {"deleted": True, "id": item_id}


app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


@app.get("/", include_in_schema=False)
async def serve_frontend() -> FileResponse:
    """Serve the single-page frontend."""
    return FileResponse(FRONTEND_DIR / "index.html")
