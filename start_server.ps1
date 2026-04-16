# Besta 2026 Server Startup Script
# Runs in background with logging

$ServerDir = "C:\Besta2026"
$LogDir = "$ServerDir\logs"
$LogFile = "$LogDir\server.log"

# Create logs directory if it doesn't exist
if (-not (Test-Path $LogDir)) {
    New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

# Function to log messages with timestamp
function Write-Log {
    param([string]$Message)
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "$timestamp - $Message" | Tee-Object -FilePath $LogFile -Append
}

Write-Log "Starting Besta 2026 Server..."

# Check if Node.js is installed
$nodeVersion = & node --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Log "Node.js version: $nodeVersion"
} else {
    Write-Log "ERROR: Node.js is not installed or not in PATH"
    exit 1
}

# Install dependencies if node_modules doesn't exist
if (-not (Test-Path "$ServerDir\node_modules")) {
    Write-Log "Installing npm dependencies..."
    Push-Location $ServerDir
    npm install
    Pop-Location
    Write-Log "npm install completed"
}

# Start the server
Write-Log "Starting Node.js server..."
Push-Location $ServerDir
& node server.js 2>&1 | Tee-Object -FilePath $LogFile -Append

Write-Log "Server stopped"
