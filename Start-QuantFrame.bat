@echo off
title QuantFrame Launcher
cd /d "%~dp0"

echo Starting QuantFrame Pro...

rem --- 1. Ollama (start it only if it is not already running) ---
curl -s -o nul http://localhost:11434 || start "Ollama" /min ollama serve

rem --- 2. Backend (uses the venv if you made one, otherwise system Python) ---
set "PY=python"
if exist "%~dp0venv\Scripts\python.exe" set "PY=%~dp0venv\Scripts\python.exe"
start "QuantFrame Backend" /min /d "%~dp0" cmd /k ""%PY%" -m uvicorn api:app"

rem --- 3. Frontend ---
start "QuantFrame Frontend" /min /d "%~dp0quant-ui" cmd /k "npm run dev"

rem --- 4. Wait for the site, then open the browser (gives up after 60 s) ---
echo Waiting for the site to start...
set /a tries=0
:wait
curl -s -o nul http://localhost:5173 && goto open
set /a tries+=1
if %tries% geq 60 goto open
timeout /t 1 /nobreak >nul
goto wait

:open
start "" http://localhost:5173
echo Done. You can close this window.
timeout /t 3 >nul
exit
