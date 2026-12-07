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
  $candidates = @(Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object { $_.Path -ieq $AppPath })
  if ($candidates.Count -eq 0) { return @() }

  $procByPid = @{}
  $cmdParents = @{}
  try {
    foreach ($p in (Get-CimInstance -ClassName Win32_Process -Filter "Name='Antigravity.exe'" -ErrorAction Stop)) {
      $procByPid[[uint32]$p.ProcessId] = $p
    }
    foreach ($p in (Get-CimInstance -ClassName Win32_Process -Filter "Name='cmd.exe'" -ErrorAction Stop)) {
      $cmdParents[[uint32]$p.ProcessId] = [string]$p.CommandLine
    }
  } catch {
    return $candidates
  }

  $filtered = foreach ($process in $candidates) {
    $info = $procByPid[[uint32]$process.Id]
    if ($info) {
      $parentCmd = $cmdParents[[uint32]$info.ParentProcessId]
      if ($parentCmd -and $parentCmd -match '(?i)agy-node\.cmd\b') { continue }
      $cmdLine = [string]$info.CommandLine
      if ($cmdLine -and $cmdLine -notmatch '(?i)(?:^|\s)--type=' -and
          $cmdLine -match '(?i)(?:(?:^|\s)(?:--ms-enable-electron-run-as-node|--import(?:=|\s)|--experimental-loader(?:=|\s)|--loader(?:=|\s)|--node-ipc(?:\s|$))|sidecar_sdk[\\/]register_loader\.js)') {
        continue
      }
    }
    $process
  }
  return @($filtered)
}

function Close-StarlightAntigravity {
  param([string]$AppPath)
  Write-Output 'Closing Antigravity so it can restart with the selected features...'

  # Phase 1 (up to 8s): close visible main windows gracefully to preserve unsaved work.
  $deadline = [DateTime]::UtcNow.AddSeconds(8)
  $requested = @{}
  $hasVisibleWindow = $false
  do {
    $running = @(Get-StarlightAntigravityProcess $AppPath)
    if ($running.Count -eq 0) { return }
    $visible = @($running | Where-Object { $_.MainWindowHandle -ne 0 })
    $hasVisibleWindow = ($visible.Count -gt 0)
    if (-not $hasVisibleWindow) { break }
    foreach ($process in $visible) {
      $hwndKey = [Int64]$process.MainWindowHandle
      if (-not $requested.ContainsKey($hwndKey)) {
        $requested[$hwndKey] = $process.CloseMainWindow()
      }
    }
    Start-Sleep -Milliseconds 250
  } while ([DateTime]::UtcNow -lt $deadline)

  if ($hasVisibleWindow) {
    throw 'Antigravity stayed open. Save your work, quit Antigravity completely, and retry.'
  }

  # Phase 2: once zero visible windows remain, allow 2.5s natural exit then force-stop lingering tray/headless child processes.
  $graceDeadline = [DateTime]::UtcNow.AddSeconds(2.5)
  while ([DateTime]::UtcNow -lt $graceDeadline) {
    $running = @(Get-StarlightAntigravityProcess $AppPath)
    if ($running.Count -eq 0) { return }
    if (@($running | Where-Object { $_.MainWindowHandle -ne 0 }).Count -gt 0) {
      throw 'Antigravity stayed open. Save your work, quit Antigravity completely, and retry.'
    }
    Start-Sleep -Milliseconds 200
  }

  foreach ($process in @(Get-StarlightAntigravityProcess $AppPath)) {
    if ($process.MainWindowHandle -eq 0) {
      Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
    }
  }

  $killDeadline = [DateTime]::UtcNow.AddSeconds(4)
  do {
    $running = @(Get-StarlightAntigravityProcess $AppPath)
    if ($running.Count -eq 0) { return }
    Start-Sleep -Milliseconds 200
  } while ([DateTime]::UtcNow -lt $killDeadline)

  throw 'Background Antigravity processes could not be closed. Quit Antigravity from the system tray or Task Manager and retry.'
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
