@echo off
cd /d "%~dp0"
echo ====================================================
echo Starting AI Recruiter Platform Development Server...
echo ====================================================
echo.

if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Virtual environment python not found at: venv\Scripts\python.exe
    pause
    exit /b 1
)

echo Starting server at http://127.0.0.1:8000 ...
echo Press Ctrl+C in this window to stop the server.
echo.

.\venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
pause
