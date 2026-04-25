@echo off
REM Start Besta 2026 Server
REM This script starts the Node.js Express server on port 80

cd /d C:\Besta2026
if %errorlevel% neq 0 (
    echo Failed to change directory
    exit /b 1
)

REM Start the server on port 80
set PORT=80
node server.js
