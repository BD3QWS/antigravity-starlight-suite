<#
.SYNOPSIS
  antigravity-starlight-suite — Windows Clean Uninstaller
#>
[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

$InstallDir = Join-Path $env:LOCALAPPDATA "AntigravityStarlight"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "Antigravity Starlight.lnk"

Write-Host "[starlight] Removing antigravity-starlight-suite..."
if (Test-Path $shortcutPath) { Remove-Item -Force $shortcutPath }
if (Test-Path $InstallDir) { Remove-Item -Recurse -Force $InstallDir }

Write-Host "[starlight] Uninstalled cleanly." -ForegroundColor Green
Write-Host "  Your official Antigravity installation was never modified."
