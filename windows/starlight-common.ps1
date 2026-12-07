function Enter-StarlightSetup {
  $lock = New-Object System.Threading.Mutex($false, 'Local\AntigravityStarlight.Setup')
  try {
    try { $acquired = $lock.WaitOne(0) }
    catch [System.Threading.AbandonedMutexException] { $acquired = $true }
    if (-not $acquired) { throw 'Another Starlight setup is already running.' }
    return $lock
  } catch {
    $lock.Dispose()
    throw
  }
}

function Find-StarlightAntigravity {
  param([string]$AppPath)
  if ($AppPath) {
    $candidates = @($AppPath)
  } else {
    $candidates = @($env:LOCALAPPDATA, $env:ProgramFiles, ${env:ProgramFiles(x86)}) |
      Where-Object { $_ } | ForEach-Object { Join-Path $_ 'Antigravity\Antigravity.exe' }
    $candidates = @((Join-Path $env:LOCALAPPDATA 'Programs\Antigravity\Antigravity.exe')) + @($candidates)
    if ($env:AGY_STARLIGHT_APP) { $candidates = @($env:AGY_STARLIGHT_APP) + $candidates }
  }
  foreach ($candidate in $candidates) {
    if ((Split-Path -Leaf $candidate) -ieq 'Antigravity.exe' -and (Test-Path -LiteralPath $candidate -PathType Leaf)) {
      return (Get-Item -LiteralPath $candidate).FullName
    }
  }
  return $null
}

function Get-StarlightAntigravityProcess {
  param([string]$AppPath)
  Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object { $_.Path -ieq $AppPath }
}

function Close-StarlightAntigravity {
  param([string]$AppPath)
  Write-Output 'Closing Antigravity so it can restart with the selected features...'
  $deadline = [DateTime]::UtcNow.AddSeconds(12)
  $requested = @{}
  do {
    $running = @(Get-StarlightAntigravityProcess $AppPath)
    if ($running.Count -eq 0) { return }
    foreach ($process in $running) {
      if ($process.MainWindowHandle -ne 0 -and -not $requested.ContainsKey($process.Id)) {
        $requested[$process.Id] = $process.CloseMainWindow()
      }
    }
    Start-Sleep -Milliseconds 250
  } while ([DateTime]::UtcNow -lt $deadline)
  throw 'Antigravity stayed open. Save your work, quit Antigravity completely, and retry.'
}

function Stop-StarlightWatcher {
  param([string]$InstallDirectory)
  $launcher = [regex]::Escape($InstallDirectory.TrimEnd('\')) + '\\(?:scripts\\)?launch-starlight\.mjs'
  try { $processes = Get-CimInstance -ClassName Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop }
  catch { return }
  foreach ($process in $processes) {
    if ($process.CommandLine -match ('^\s*(?:"[^"]*"|\S+)\s+(?:"' + $launcher + '"|' + $launcher + ')(?:\s|$)')) {
      Stop-Process -Id $process.ProcessId -ErrorAction SilentlyContinue
      Wait-Process -Id $process.ProcessId -Timeout 4 -ErrorAction SilentlyContinue
    }
  }
}

function Remove-StarlightTree {
  param([string]$Directory)
  if (-not (Test-Path -LiteralPath $Directory)) { return }
  $item = Get-Item -LiteralPath $Directory -Force
  $parent = [IO.Path]::GetFullPath($env:LOCALAPPDATA).TrimEnd('\')
  if (-not $item.PSIsContainer -or $item.Parent.FullName.TrimEnd('\') -ine $parent -or
      $item.Name -notmatch '^AntigravityStarlight(?:\.(stage|backup)-[a-f0-9]{32})?$' -or
      ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw "Unexpected Starlight installation path: $Directory"
  }
  Remove-Item -LiteralPath $item.FullName -Recurse -Force
}
