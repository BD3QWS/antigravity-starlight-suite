<#
.SYNOPSIS
  antigravity-starlight-suite — Windows (Beta) Zero-Invasive Installer
.DESCRIPTION
  Builds the runtime overlay bundle and creates a silent Desktop shortcut
  "Antigravity Starlight" that launches Antigravity with a local CDP port
  and injects the theme without modifying Antigravity.exe or app.asar.
#>
[CmdletBinding()]
param(
  [switch]$WithZh,
  [switch]$NoPet,
  [switch]$NoMotion,
  [switch]$NoEffort,
  [string]$AppPath = ""
)

$ErrorActionPreference = "Stop"

$RepoDir = Split-Path -Parent $PSScriptRoot
$InstallDir = Join-Path $env:LOCALAPPDATA "AntigravityStarlight"

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Write-Error "[starlight] Node.js (>= 18) is required. Download from https://nodejs.org/ and re-run."
  exit 1
}

$nodeMajor = [int](node -p "Number(process.versions.node.split('.')[0])")
if ($nodeMajor -lt 18) {
  Write-Error "[starlight] Node.js >= 18 is required (found $(node -v))."
  exit 1
}

Write-Host "[starlight] Installing to $InstallDir (non-invasive; official app files are never modified)..."
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
foreach ($dir in @("core", "assets", "packs", "scripts")) {
  $dest = Join-Path $InstallDir $dir
  if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
  Copy-Item -Recurse -Force (Join-Path $RepoDir $dir) $dest
}

$bundlePath = Join-Path $InstallDir "dist\starlight-bundle.js"
$buildArgs = @((Join-Path $InstallDir "scripts\build-bundle.mjs"), "--out", $bundlePath)
if ($WithZh)   { $buildArgs += "--with-zh" }
if ($NoPet)    { $buildArgs += "--no-pet" }
if ($NoMotion) { $buildArgs += "--no-motion" }
if ($NoEffort) { $buildArgs += "--no-effort" }

& node @buildArgs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$launcherJs = Join-Path $InstallDir "scripts\launch-starlight.mjs"
$appArg = if ($AppPath) { " --app `"$AppPath`"" } else { "" }

# CLI wrapper (.cmd)
$cmdPath = Join-Path $InstallDir "agy-starlight.cmd"
@"
@echo off
node "$launcherJs" --bundle "$bundlePath"$appArg %*
"@ | Set-Content -Encoding ASCII -Path $cmdPath

# Silent VBS wrapper (prevents flashing console window when launched from Desktop)
$vbsPath = Join-Path $InstallDir "launch-silent.vbs"
$vbsCmd = "node ""$launcherJs"" --bundle ""$bundlePath"" --quiet$appArg"
$vbsEscaped = $vbsCmd.Replace('"', '""')
@"
Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "$vbsEscaped", 0, False
"@ | Set-Content -Encoding ASCII -Path $vbsPath

# Create Desktop shortcut
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "Antigravity Starlight.lnk"
$wsh = New-Object -ComObject WScript.Shell
$sc = $wsh.CreateShortcut($shortcutPath)
$sc.TargetPath = "wscript.exe"
$sc.Arguments = "`"$vbsPath`""
$sc.WorkingDirectory = $InstallDir
$sc.Description = "Launch Antigravity with Starlight Suite (Non-invasive)"
$sc.Save()

Write-Host ""
Write-Host "[starlight] Windows (Beta) installation complete!" -ForegroundColor Green
Write-Host "  Desktop shortcut: $shortcutPath"
Write-Host "  CLI command:      $cmdPath"
Write-Host "  Tip: Fully quit any running Antigravity instance first, then double-click 'Antigravity Starlight'."
