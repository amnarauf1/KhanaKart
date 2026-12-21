# KhanaKart Launcher — starts FastAPI Backend (port 8000) and Vite Frontend (port 5173)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "khanakart-backend\backend"
$frontendDir = Join-Path $root "khanakart-frontend\frontend"

Write-Host "Starting KhanaKart FastAPI backend on http://localhost:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; .\venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"

Write-Host "Starting KhanaKart React frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendDir'; npm run dev"
