"""Async PostgREST client for Supabase."""

from __future__ import annotations

from typing import Any

import httpx


class SupabaseClient:
    """Thin async wrapper around Supabase PostgREST endpoints."""

    def __init__(self, supabase_url: str, secret_key: str, table: str = "items") -> None:
        self.table = table
        headers = {
            "apikey": secret_key,
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        if secret_key.startswith("eyJ"):
            headers["Authorization"] = f"Bearer {secret_key}"

        self._client = httpx.AsyncClient(
            base_url=f"{supabase_url.rstrip('/')}/rest/v1",
            headers=headers,
            timeout=15.0,
        )

    async def health_check(self) -> bool:
        """Verify PostgREST connectivity and table visibility."""
        response = await self._client.get(
            f"/{self.table}",
            params={"select": "id", "limit": "1"},
        )
        response.raise_for_status()
        return True

    async def list_items(
        self,
        category: str | None = None,
        q: str | None = None,
    ) -> list[dict[str, Any]]:
        """Fetch items ordered newest-first, optionally filtered by category or search query."""
        params: dict[str, str] = {
            "select": "*",
            "order": "created_at.desc",
        }
        if category and category.strip() and category.strip().lower() != "all":
            params["category"] = f"eq.{category.strip()}"

        if q and q.strip():
            term = q.strip().replace(",", " ").replace("(", " ").replace(")", " ")
            params["or"] = f"(title.ilike.*{term}*,description.ilike.*{term}*)"

        response = await self._client.get(f"/{self.table}", params=params)
        response.raise_for_status()
        data = response.json()
        return data if isinstance(data, list) else []

    async def create_item(self, title: str, description: str, category: str) -> dict[str, Any]:
        """Insert a new item and return the created row."""
        response = await self._client.post(
            f"/{self.table}",
            headers={"Prefer": "return=representation"},
            json={
                "title": title,
                "description": description,
                "category": category,
            },
        )
        response.raise_for_status()
        rows = response.json()
        if not isinstance(rows, list) or not rows:
            raise ValueError("Supabase returned an empty response when creating item.")
        return rows[0]

    async def delete_item(self, item_id: int) -> bool:
        """Delete an item by id. Returns True if a row was deleted."""
        response = await self._client.delete(
            f"/{self.table}",
            params={"id": f"eq.{item_id}"},
            headers={"Prefer": "return=representation"},
        )
        response.raise_for_status()
        rows = response.json()
        return isinstance(rows, list) and len(rows) > 0

    async def aclose(self) -> None:
        """Close the underlying HTTP client."""
        await self._client.aclose()
