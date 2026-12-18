$root = "C:\Users\suthagar\Desktop\U\us-telemedicine"
Set-Location $root

Write-Host "1. Ensuring PostgreSQL (5434) & Redis (6381) Docker services are up..." -ForegroundColor Cyan
docker compose up -d

Write-Host "2. Launching FastAPI Backend (http://127.0.0.1:8000) in a new window..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; `$env:PYTHONPATH='$root\backend'; & '$root\backend\.venv\Scripts\uvicorn.exe' app.main:app --reload --port 8000"

Write-Host "3. Launching React + Vite Frontend (http://localhost:5173) in a new window..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm run dev"

Start-Sleep -Seconds 4
Start-Process "http://localhost:5173"
Write-Host "`nUS Telemedicine is LIVE!" -ForegroundColor Green
Write-Host "  Frontend App: http://localhost:5173"
Write-Host "  Backend Docs: http://127.0.0.1:8000/docs"