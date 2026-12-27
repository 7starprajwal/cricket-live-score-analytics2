@echo off
title Cricket Analytics - Project Launcher
color 0B
cd /d "%~dp0"

echo ==================================================
echo          CRICKET ANALYTICS SYSTEM
echo ==================================================
echo.

if not exist "ml\.venv\Scripts\python.exe" (
    echo Python virtual environment missing.
    pause
    exit /b 1
)

if not exist "start_cricket_project.py" (
    echo Project launcher missing.
    pause
    exit /b 1
)

"ml\.venv\Scripts\python.exe" -u "start_cricket_project.py"

set "RESULT=%ERRORLEVEL%"

echo.

if "%RESULT%"=="0" (
    color 0A
    echo PROJECT STARTED SUCCESSFULLY
    echo You may close this launcher window.
    echo Keep the server windows running.
) else (
    color 0C
    echo PROJECT STARTUP REQUIRES REVIEW
)

echo.
pause
exit /b %RESULT%