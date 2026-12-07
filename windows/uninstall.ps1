[CmdletBinding()]
param(
  [switch]$Restart,
  [string]$AppPath = ''
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'starlight-common.ps1')

$setupLock = Enter-StarlightSetup
try {
  $install = Join-Path $env:LOCALAPPDATA 'AntigravityStarlight'
  $shortcut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Antigravity Starlight.lnk'
  $settingsPath = Join-Path $install 'settings.json'
  if (-not $AppPath -and (Test-Path -LiteralPath $settingsPath -PathType Leaf)) {
    $AppPath = (Get-Content -LiteralPath $settingsPath -Raw -Encoding UTF8 | ConvertFrom-Json).AppPath
  }
  $application = Find-StarlightAntigravity $AppPath
  if ($Restart -and $application) { Close-StarlightAntigravity $application }
  Write-Output 'Removing Starlight files and the desktop shortcut...'
  if (Test-Path -LiteralPath $install -PathType Container) { Stop-StarlightWatcher $install }
  Remove-StarlightTree $install
  if (Test-Path -LiteralPath $shortcut -PathType Leaf) { Remove-Item -LiteralPath $shortcut -Force }
  if ($Restart -and $application) {
    Start-Process -FilePath $application -WindowStyle Normal
    Write-Output 'Starlight was removed. Antigravity was launched in its standard mode.'
  } else {
    Write-Output 'Starlight was removed. A running Antigravity window returns to standard mode after its next restart.'
  }
} finally {
  $setupLock.ReleaseMutex()
  $setupLock.Dispose()
}
