@echo off
setlocal
title Review Saathi - Development Server (live edits)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js LTS first.
  pause
  exit /b 1
)

echo Checking dependencies...
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo Dependency installation failed.
  pause
  exit /b 1
)

echo.
echo Code changes appear in the browser as soon as you save a file.
echo Local:  http://localhost:3000
echo LAN:    http://YOUR-PC-IP:3000
echo Press Ctrl+C to stop the server.
echo.
call npm run dev:lan

endlocal
