
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.url_routes import router as url_router
from app.routes.auth_routes import router as auth_router

from app.database.connection import Base, engine

from app.models.url import URL
from app.models.user import User
from app.models.click_event import ClickEvent

from app.core.config import CORS_ORIGINS


app = FastAPI(
    title="LinkPulse API",
    description="URL Shortener and Campaign Analytics Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

Base.metadata.create_all(bind=engine)

app.include_router(auth_router)
app.include_router(url_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to LinkPulse API!",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
