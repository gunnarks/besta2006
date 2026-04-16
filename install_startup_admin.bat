@echo off
REM Setup Besta 2026 Server as Scheduled Task
REM Requires Administrator privileges

setlocal enabledelayedexpansion

set TASK_NAME=Besta2026-Server
set SCRIPT_PATH=C:\Besta2026\start_server.ps1
set STARTUP_SCRIPT=C:\Besta2026\start_startup_task.ps1

REM Check for admin privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: This script requires Administrator privileges!
    echo Please run Command Prompt as Administrator and try again.
    pause
    exit /b 1
)

echo Installing Besta 2026 Server as Scheduled Task...

REM Delete existing task if it exists
schtasks /delete /tn "%TASK_NAME%" /f >nul 2>&1

REM Create the scheduled task
schtasks /create /tn "%TASK_NAME%" /tr "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"%SCRIPT_PATH%\"" /sc onstart /ru SYSTEM /rl HIGHEST /f

if %errorlevel% equ 0 (
    echo.
    echo [OK] Task installed successfully!
    echo.
    echo Task Details:
    echo   Name: %TASK_NAME%
    echo   Trigger: At System Startup
    echo   RunLevel: Highest (Administrator)
    echo   Script: %SCRIPT_PATH%
    echo.
    echo Server will start automatically on next reboot.
    echo.
    echo To start manually now, run:
    echo   schtasks /run /tn "%TASK_NAME%"
    echo.
) else (
    echo [ERROR] Failed to create scheduled task!
    exit /b 1
)

pause
