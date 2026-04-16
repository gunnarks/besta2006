@echo off
REM Start Besta 2026 Server
REM This script starts the Node.js Express server on port 8080

cd /d C:\Besta2026
if %errorlevel% neq 0 (
    echo Failed to change directory
    exit /b 1
)

REM Start the server
node server.js
