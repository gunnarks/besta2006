# Install Besta 2026 Server as Scheduled Task
# Run as Administrator

$TaskName = "Besta2026-Server"
$ScriptPath = "C:\Besta2026\start_server.ps1"
$LogFile = "C:\Besta2026\logs\startup.log"

# Ensure logs directory exists
$LogDir = Split-Path $LogFile
if (-not (Test-Path $LogDir)) {
    New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

Write-Host "Installing $TaskName as scheduled task..."
Write-Host "Script: $ScriptPath"

# Delete existing task if it exists
$existingTask = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
if ($existingTask) {
    Write-Host "Removing existing task..."
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
}

# Create task action
$action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File $ScriptPath" `
    -WorkingDirectory "C:\Besta2026"

# Create trigger (at system startup)
$trigger = New-ScheduledTaskTrigger -AtStartup

# Create settings
$settings = New-ScheduledTaskSettingsSet `
    -MultipleInstances IgnoreNew `
    -StartWhenAvailable `
    -RunOnlyIfNetworkAvailable

# Register the task
try {
    Register-ScheduledTask `
        -TaskName $TaskName `
        -Action $action `
        -Trigger $trigger `
        -Settings $settings `
        -User "SYSTEM" `
        -RunLevel Highest `
        -Force | Out-Null
    
    Write-Host "[OK] Task installed successfully!"
    Write-Host "`nTask Details:"
    Write-Host "  Name: $TaskName"
    Write-Host "  Trigger: At System Startup"
    Write-Host "  RunLevel: Highest (Administrator)"
    Write-Host "  Script: $ScriptPath"
    Write-Host "`nServer will start automatically on next reboot."
    Write-Host "To start manually, run: Start-ScheduledTask -TaskName '$TaskName'"
    Write-Host "To check logs, run: Get-Content '$LogFile' -Tail 50"
    
} catch {
    Write-Host "[ERROR] Failed to install task: $_"
    exit 1
}
