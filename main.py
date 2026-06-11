"""
CaspiFish / KaspiFish — FastAPI backend.

Базовый сервис: health-check, зоны лова, партии улова, AI-эндпоинты.
Запуск:  uvicorn main:app --reload --port 8000
"""

import os
from contextlib import asynccontextmanager
from datetime import date
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from supabase import Client, create_client

load_dotenv()

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL", os.getenv("SUPABASE_URL", ""))
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

supabase: Optional[Client] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Инициализация клиентов при старте."""
    global supabase
    if SUPABASE_URL and SUPABASE_SERVICE_KEY:
        supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    yield


app = FastAPI(
    title="CaspiFish API",
    description="Цифровая платформа рыбной отрасли Каспия",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        os.getenv("NEXT_PUBLIC_APP_URL", "http://localhost:3000"),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Модели ----------

class CatchIn(BaseModel):
    seller_id: str
    species: str
    weight_kg: float = Field(gt=0)
    price_per_kg: float = Field(ge=0)
    catch_date: date = Field(default_factory=date.today)
    zone_id: Optional[str] = None
    description: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class HealthOut(BaseModel):
    status: str
    supabase_connected: bool
    gemini_configured: bool


# ---------- Эндпоинты ----------

@app.get("/health", response_model=HealthOut, tags=["system"])
async def health():
    """Проверка живости сервиса и конфигурации."""
    return HealthOut(
        status="ok",
        supabase_connected=supabase is not None,
        gemini_configured=bool(GEMINI_API_KEY),
    )


@app.get("/zones", tags=["zones"])
async def list_zones():
    """Зоны Каспия с ML-вероятностью улова (для карты)."""
    if supabase is None:
        raise HTTPException(503, "Supabase не сконфигурирован")
    result = supabase.table("fishing_zones").select("*").execute()
    return result.data


@app.get("/catches", tags=["catches"])
async def list_catches(species: Optional[str] = None, status: str = "available"):
    """Доступные партии улова с фильтром по виду рыбы."""
    if supabase is None:
        raise HTTPException(503, "Supabase не сконфигурирован")
    query = supabase.table("catches").select("*").eq("status", status)
    if species:
        query = query.eq("species", species)
    result = query.order("created_at", desc=True).execute()
    return result.data


@app.post("/catches", status_code=201, tags=["catches"])
async def create_catch(payload: CatchIn):
    """Регистрация улова (квота обновится триггером в БД)."""
    if supabase is None:
        raise HTTPException(503, "Supabase не сконфигурирован")
    result = supabase.table("catches").insert(payload.model_dump(mode="json")).execute()
    if not result.data:
        raise HTTPException(500, "Не удалось создать запись улова")
    return result.data[0]


@app.get("/establishments", tags=["map"])
async def list_establishments():
    """Заведения для карты покупателя."""
    if supabase is None:
        raise HTTPException(503, "Supabase не сконфигурирован")
    result = supabase.table("establishments").select("*").execute()
    return result.data
