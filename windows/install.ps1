[CmdletBinding()]
param(
  [switch]$WithZh,
  [switch]$NoSkin,
  [switch]$NoPet,
  [switch]$NoMotion,
  [switch]$NoEffort,
  [switch]$Restart,
  [string]$WallpaperConfig = '',
  [string]$AppPath = '',
  [string]$InstallerLanguage = ''
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'starlight-common.ps1')

if ($NoSkin -and $NoPet -and $NoMotion -and $NoEffort -and -not $WithZh) {
  throw 'Select at least one feature to install.'
}
$node = (Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $node -or (& $node --version) -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 18) {
  throw 'Node.js 18 or later is required. Install Node.js and run Setup again.'
}
$resolvedApp = Find-StarlightAntigravity $AppPath
if (-not $resolvedApp -and ($AppPath -or $Restart)) {
  throw 'Antigravity.exe was not found. Browse to the installed application and retry.'
}

$setupLock = Enter-StarlightSetup
$repo = Split-Path -Parent $PSScriptRoot
$install = Join-Path $env:LOCALAPPDATA 'AntigravityStarlight'
$id = [guid]::NewGuid().ToString('N')
$stage = "$install.stage-$id"
$backup = "$install.backup-$id"
$shortcut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Antigravity Starlight.lnk'
$powerShell = Join-Path $PSHOME 'powershell.exe'
if (-not (Test-Path -LiteralPath $powerShell)) {
  $powerShell = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
}
try {
  Write-Output 'Building your selected Starlight features...'
  New-Item -ItemType Directory -Path $stage | Out-Null
  $bundle = Join-Path $stage 'starlight-bundle.js'
  $buildArgs = @((Join-Path $repo 'scripts\build-bundle.mjs'), '--out', $bundle)
  $choicesFile = if ($WallpaperConfig) { $WallpaperConfig } else { Join-Path $install 'wallpapers.json' }
  if ($WallpaperConfig -or (Test-Path -LiteralPath $choicesFile -PathType Leaf)) {
    $choicesFile = (Get-Item -LiteralPath $choicesFile).FullName
    $incoming = Get-Content -LiteralPath $choicesFile -Raw -Encoding UTF8 | ConvertFrom-Json
    $savedChoices = @{}
    $presets = Get-Content -LiteralPath (Join-Path $repo 'assets\wallpapers\presets.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $enabledSlots = 0
    foreach ($preset in $presets) {
      $property = $incoming.PSObject.Properties[$preset.id]
      if (-not $property -or -not $property.Value) {
        $enabledSlots += 1
        continue
      }
      $choice = $property.Value
      $removed = [bool]($choice.PSObject.Properties['Removed'] -and $choice.Removed)
      $customName = $null
      if ($choice.PSObject.Properties['Name'] -and $null -ne $choice.Name) {
        $trimmedName = ([string]$choice.Name).Trim()
        if ($trimmedName.Length -gt 48) { $trimmedName = $trimmedName.Substring(0, 48).Trim() }
        if ($trimmedName) { $customName = $trimmedName }
      }
      $tone = $null
      if ($choice.PSObject.Properties['Tone'] -and $null -ne $choice.Tone) {
        $toneValue = ([string]$choice.Tone).Trim().ToLowerInvariant()
        if ($toneValue -eq 'light' -or $toneValue -eq 'dark') { $tone = $toneValue }
      }
      $x = if ($choice.PSObject.Properties['X'] -and $null -ne $choice.X) { [double]$choice.X } else { 1.0 }
      $y = if ($choice.PSObject.Properties['Y'] -and $null -ne $choice.Y) { [double]$choice.Y } else { 0.5 }
      $zoom = if ($choice.PSObject.Properties['Zoom'] -and $null -ne $choice.Zoom) { [double]$choice.Zoom } else { 1.0 }
      $copy = @{ X = $x; Y = $y; Zoom = $zoom; File = $null; Name = $customName; Tone = $tone; Removed = $removed }
      if (-not $removed) {
        $enabledSlots += 1
        if ($choice.PSObject.Properties['File'] -and $choice.File) {
          $file = [string]$choice.File
          if (-not [IO.Path]::IsPathRooted($file)) { $file = Join-Path (Split-Path -Parent $choicesFile) $file }
          $extension = [IO.Path]::GetExtension($file).ToLowerInvariant()
          if ($extension -notin @('.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp')) {
            throw "Unsupported wallpaper image: $file"
          }
          if ((Get-Item -LiteralPath $file).Length -gt 12MB) { throw "Wallpaper exceeds 12 MiB: $file" }
          $wallpaperDirectory = Join-Path $stage 'wallpapers'
          New-Item -ItemType Directory -Force -Path $wallpaperDirectory | Out-Null
          $copy.File = 'wallpapers/' + $preset.id + $extension
          Copy-Item -LiteralPath $file -Destination (Join-Path $stage $copy.File)
        }
      }
      $savedChoices[$preset.id] = $copy
    }
    if (-not $NoSkin -and $enabledSlots -eq 0) {
      throw 'Keep at least one wallpaper slot enabled, or turn off Wallpapers.'
    }
    $stagedChoices = Join-Path $stage 'wallpapers.json'
    ConvertTo-Json -InputObject $savedChoices -Depth 4 | Set-Content -LiteralPath $stagedChoices -Encoding UTF8
    $buildArgs += @('--wallpapers', $stagedChoices)
  }
  if ($WithZh)   { $buildArgs += '--with-zh' }
  if ($NoSkin)   { $buildArgs += '--no-skin' }
  if ($NoPet)    { $buildArgs += '--no-pet' }
  if ($NoMotion) { $buildArgs += '--no-motion' }
  if ($NoEffort) { $buildArgs += '--no-effort' }
  & $node @buildArgs
  if ($LASTEXITCODE -ne 0) { throw 'The Starlight bundle could not be built.' }
  Copy-Item -LiteralPath (Join-Path $repo 'scripts\launch-starlight.mjs') -Destination $stage
  foreach ($name in @('launch.ps1', 'uninstall.ps1', 'starlight-common.ps1')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $stage
  }
  foreach ($name in @('LICENSE', 'NOTICE.md', 'ASSETS.md')) {
    Copy-Item -LiteralPath (Join-Path $repo $name) -Destination $stage
  }
  @'
@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0launch.ps1"
'@ | Set-Content -LiteralPath (Join-Path $stage 'agy-starlight.cmd') -Encoding ASCII
  $savedLang = $InstallerLanguage
  if (-not $savedLang) {
    $existingSettingsPath = Join-Path $install 'settings.json'
    if (Test-Path -LiteralPath $existingSettingsPath -PathType Leaf) {
      try {
        $existingSettings = Get-Content -LiteralPath $existingSettingsPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($existingSettings.PSObject.Properties['InstallerLanguage'] -and $existingSettings.InstallerLanguage) {
          $savedLang = [string]$existingSettings.InstallerLanguage
        }
      } catch {}
    }
  }
  $savedLang = if ($savedLang -eq 'zh-CN') { 'zh-CN' } else { 'en' }
  @{
    AppPath = $resolvedApp
    NodePath = $node
    WithZh = [bool]$WithZh
    Skin = -not $NoSkin
    Motion = -not $NoMotion
    Pet = -not $NoPet
    Effort = -not $NoEffort
    InstallerLanguage = $savedLang
  } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $stage 'settings.json') -Encoding UTF8

  if ($Restart) { Close-StarlightAntigravity $resolvedApp }
  Write-Output 'Saving the installation and desktop shortcut...'
  $previous = Get-Item -LiteralPath $install -Force -ErrorAction SilentlyContinue
  if ($previous -and (-not $previous.PSIsContainer -or ($previous.Attributes -band [IO.FileAttributes]::ReparsePoint))) {
    throw "Unexpected Starlight installation path: $install"
  }
  if ($previous) {
    Stop-StarlightWatcher $install
    Move-Item -LiteralPath $install -Destination $backup
  }
  try {
    Move-Item -LiteralPath $stage -Destination $install
    $shell = New-Object -ComObject WScript.Shell
    $link = $shell.CreateShortcut($shortcut)
    $link.TargetPath = $powerShell
    $link.Arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + (Join-Path $install 'launch.ps1') + '"'
    $link.WorkingDirectory = $install
    $link.Description = 'Launch Antigravity with the installed Starlight features'
    if ($resolvedApp) { $link.IconLocation = "$resolvedApp,0" }
    $link.Save()
  } catch {
    Remove-StarlightTree $install
    if ($previous) { Move-Item -LiteralPath $backup -Destination $install }
    throw
  }
  Remove-StarlightTree $backup
  Write-Output "Starlight installed at $install"
  if ($Restart) {
    Write-Output 'Starting Antigravity and checking that Starlight loads...'
    & (Join-Path $install 'launch.ps1') -WaitForOverlay
  }
} finally {
  try { Remove-StarlightTree $stage }
  finally { $setupLock.ReleaseMutex(); $setupLock.Dispose() }
}
