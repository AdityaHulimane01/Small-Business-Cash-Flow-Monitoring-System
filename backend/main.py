from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import engine, get_db
from routers import analytics, invoices, bills, parties, audit, pipeline

app = FastAPI(
    title="Small Business Cash-Flow & Receivables API",
    description="Data Engineering and Visualization backend featuring PostgreSQL connectivity, entity deduplication, cashflow analytics, and invoice audit trails.",
    version="1.0.0"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(analytics.router)
app.include_router(invoices.router)
app.include_router(bills.router)
app.include_router(parties.router)
app.include_router(audit.router)
app.include_router(pipeline.router)

@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    """Health check verifying live PostgreSQL connection"""
    try:
        result = db.execute(text("SELECT version();")).scalar()
        return {
            "status": "HEALTHY",
            "database": "PostgreSQL (Supabase)",
            "version": result
        }
    except Exception as e:
        return {
            "status": "UNHEALTHY",
            "error": str(e)
        }

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Check for built frontend dist directory
frontend_dist = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")
if not os.path.exists(frontend_dist):
    frontend_dist = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist")

if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    
    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # Don't intercept API routes or Docs
        if full_path.startswith("api") or full_path.startswith("docs") or full_path.startswith("openapi.json"):
            return None
        file_path = os.path.join(frontend_dist, full_path)
        if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
else:
    @app.get("/")
    def root():
        return {
            "message": "Small Business Cash-Flow API is running",
            "docs": "/docs",
            "health": "/api/health"
        }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
