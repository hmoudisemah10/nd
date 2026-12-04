"""Application configuration loaded from .env.local / .env."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env.local", override=False)
load_dotenv(BASE_DIR / ".env", override=False)

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY", "").strip()
SUPABASE_ITEMS_TABLE = os.getenv("SUPABASE_ITEMS_TABLE", "items").strip() or "items"

if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL is missing. Set it in .env.local or environment variables.")

if not SUPABASE_SECRET_KEY:
    raise RuntimeError("SUPABASE_SECRET_KEY is missing. Set it in .env.local or environment variables.")
