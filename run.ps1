# Run Recruiter Platform Development Server
Set-Location -Path $PSScriptRoot
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "Starting AI Recruiter Platform Development Server..." -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

$pythonExe = Join-Path $PSScriptRoot "venv\Scripts\python.exe"
if (-not (Test-Path $pythonExe)) {
    Write-Host "[ERROR] Virtual environment python not found at $pythonExe" -ForegroundColor Red
    pause
    exit 1
}

Write-Host "Starting server at http://127.0.0.1:8000 ..." -ForegroundColor Green
Write-Host "Press Ctrl+C to stop the server." -ForegroundColor Yellow
Write-Host ""

& $pythonExe manage.py runserver 0.0.0.0:8000
