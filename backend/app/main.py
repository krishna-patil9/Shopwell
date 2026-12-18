
from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database.connection import engine

app = FastAPI(title="ShopWell API")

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
            detail="Database connection failed"
        )
