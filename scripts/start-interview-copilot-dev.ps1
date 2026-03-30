param(
  [int]$ServerPort = 8080,
  [int]$DashboardPort = 4173,
  [string]$BridgeUrl = "ws://127.0.0.1:3001",
  [string]$BridgeCwd = "D:\Projects\Interview-Copilot\bridge",
  [string]$ClawId = "nanobot-gateway",
  [string]$Token = ""
)

$repoRoot = Split-Path -Parent $PSScriptRoot
$serverUrl = "ws://127.0.0.1:$ServerPort"

function Start-CommandWindow {
  param(
    [string]$Title,
    [string]$WorkingDirectory,
    [string]$Command
  )

  Start-Process pwsh -WorkingDirectory $WorkingDirectory -ArgumentList @(
    "-NoExit",
    "-Command",
    "`$Host.UI.RawUI.WindowTitle = '$Title'; $Command"
  ) | Out-Null
}

$bridgeClawCommand = "corepack pnpm kunpeng bridge interview-copilot --server $serverUrl --bridge $BridgeUrl --claw-id $ClawId"
if ($Token) {
  $bridgeClawCommand += " --token $Token"
}

Start-CommandWindow -Title "Kunpeng Server" -WorkingDirectory $repoRoot -Command "corepack pnpm kunpeng server start --port $ServerPort"
Start-Sleep -Seconds 1

Start-CommandWindow -Title "Interview-Copilot Bridge" -WorkingDirectory $BridgeCwd -Command "npm run dev"
Start-Sleep -Seconds 2

Start-CommandWindow -Title "Kunpeng Bridge Claw" -WorkingDirectory $repoRoot -Command $bridgeClawCommand
Start-Sleep -Seconds 1

Start-CommandWindow -Title "Kunpeng Dashboard" -WorkingDirectory $repoRoot -Command "corepack pnpm dashboard:dev -- --host 127.0.0.1 --port $DashboardPort"

Write-Host ""
Write-Host "Interview-Copilot bridge stack started." -ForegroundColor Green
Write-Host "Coordination server: $serverUrl"
Write-Host "Bridge URL: $BridgeUrl"
Write-Host "Dashboard: http://127.0.0.1:$DashboardPort"
Write-Host ""
