@echo off
echo Stopping QuantFrame Pro...

rem Stop whatever is listening on the backend (8000) and frontend (5173) ports
for %%P in (8000 5173) do (
  for /f "tokens=5" %%A in ('netstat -ano ^| findstr /R /C:":%%P .*LISTENING"') do (
    taskkill /PID %%A /T /F >nul 2>&1
  )
)

echo Stopped. Ollama was left running (close it from the tray icon if you want).
timeout /t 3 >nul
