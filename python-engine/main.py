
from fastapi import FastAPI

from src.transportation.router import router as transportation_router

app = FastAPI(
    title="Orbit Python Engine",
    description="Operations Research Algorithms Engine",
    version="1.0.0",
)


@app.get("/health")
def health_check():
    return {
        "status": "success",
        "service": "python-engine",
        "message": "Orbit Engine is running",
    }


app.include_router(transportation_router)
