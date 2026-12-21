from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.v1.routes import router as api_v1_router
from app.database.connection import engine

app = FastAPI(title="ShopWell API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=r"^chrome-extension://.*$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_v1_router)

# Serve local demo studio product photos & category fallbacks for API/extension consumers
_FRONTEND_PUBLIC = Path(__file__).resolve().parents[3] / "frontend" / "public"
if (_FRONTEND_PUBLIC / "products").is_dir():
    app.mount("/products", StaticFiles(directory=str(_FRONTEND_PUBLIC / "products")), name="products")
if (_FRONTEND_PUBLIC / "placeholders").is_dir():
    app.mount(
        "/placeholders",
        StaticFiles(directory=str(_FRONTEND_PUBLIC / "placeholders")),
        name="placeholders",
    )


@app.get("/")
def home():
    return {"message": "Welcome to ShopWell API"}


@app.get("/db-health")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {"database": "connected"}

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Database connection failed",
        )
