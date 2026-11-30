@echo off
echo Starting FastAPI Backend on http://localhost:8000...
cd backend
python -m uvicorn main:app --reload --port 8000
pause
