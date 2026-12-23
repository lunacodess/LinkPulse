from fastapi import FastAPI

app = FastAPI(
    title="LinkPulse API",
    description="URL Shortener and Campaign Analytics Platform",
    version="1.0.0"
)


@app.get("/")
def root():
    return {
        "message": "Welcome to LinkPulse API!",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
