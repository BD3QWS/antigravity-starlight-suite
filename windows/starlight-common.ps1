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
  $candidates = @(Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object {
    try { (-not $_.HasExited) -and ($_.Path -ieq $AppPath) } catch { $false }
  })
  if ($candidates.Count -eq 0) { return @() }

  $sidecarCmdRe = '(?i)(?:(?:^|\s)(?:--ms-enable-electron-run-as-node|--import(?:=|\s)|--experimental-loader(?:=|\s)|--loader(?:=|\s)|--node-ipc(?:\s|$))|sidecar_sdk[\\/]register_loader\.js)'
  $procByPid = @{}
  try {
    foreach ($p in (Get-CimInstance -ClassName Win32_Process -Filter "Name='Antigravity.exe'" -ErrorAction Stop)) {
      $procByPid[[uint32]$p.ProcessId] = $p
    }
  } catch {
    return @($candidates | Where-Object { try { -not $_.HasExited } catch { $false } })
  }

  $needsCmdParents = $false
  foreach ($process in $candidates) {
    $info = $procByPid[[uint32]$process.Id]
    if (-not $info) { continue }
    $cmdLine = [string]$info.CommandLine
    $isTypedChild = [bool]($cmdLine -and $cmdLine -match '(?i)(?:^|\s)--type=')
    if (-not $isTypedChild -and (-not $cmdLine -or $cmdLine -notmatch $sidecarCmdRe)) {
      $needsCmdParents = $true
      break
    }
  }

  $cmdParents = @{}
  if ($needsCmdParents) {
    try {
      foreach ($p in (Get-CimInstance -ClassName Win32_Process -Filter "Name='cmd.exe'" -ErrorAction Stop)) {
        $cmdParents[[uint32]$p.ProcessId] = [string]$p.CommandLine
      }
    } catch {
      # Keep going using command-line filtering if cmd.exe enumeration fails transiently.
    }
  }

  $filtered = foreach ($process in $candidates) {
    $hasExited = $true
    try { $hasExited = [bool]$process.HasExited } catch {}
    if ($hasExited) { continue }
    $info = $procByPid[[uint32]$process.Id]
    if (-not $info) { continue }
    $cmdLine = [string]$info.CommandLine
    $isTypedChild = [bool]($cmdLine -and $cmdLine -match '(?i)(?:^|\s)--type=')
    if (-not $isTypedChild) {
      $parentCmd = $cmdParents[[uint32]$info.ParentProcessId]
      if ($parentCmd -and $parentCmd -match '(?i)agy-node\.cmd\b') { continue }
      if ($cmdLine -and $cmdLine -match $sidecarCmdRe) { continue }
    }
    $process | Add-Member -NotePropertyName StarlightIsChild -NotePropertyValue $isTypedChild -Force -PassThru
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
    $visible = @($running | Where-Object { try { $_.MainWindowHandle -ne 0 } catch { $false } })
    $hasVisibleWindow = ($visible.Count -gt 0)
    if (-not $hasVisibleWindow) { break }
    foreach ($process in $visible) {
      try {
        $hwndKey = [Int64]$process.MainWindowHandle
        if ($hwndKey -ne 0 -and -not $requested.ContainsKey($hwndKey)) {
          $requested[$hwndKey] = $process.CloseMainWindow()
        }
      } catch {}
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
    if (@($running | Where-Object { try { $_.MainWindowHandle -ne 0 } catch { $false } }).Count -gt 0) {
      throw 'Antigravity stayed open. Save your work, quit Antigravity completely, and retry.'
    }
    Start-Sleep -Milliseconds 200
  }

  $taskkill = Join-Path $env:SystemRoot 'System32\taskkill.exe'
  $hasTaskkill = Test-Path -LiteralPath $taskkill -PathType Leaf
  $killStart = [DateTime]::UtcNow
  $killDeadline = $killStart.AddSeconds(10)
  $lastForceAt = [DateTime]::MinValue
  do {
    $running = @(Get-StarlightAntigravityProcess $AppPath)
    if ($running.Count -eq 0) { return }
    if (@($running | Where-Object { try { $_.MainWindowHandle -ne 0 } catch { $false } }).Count -gt 0) {
      throw 'Antigravity stayed open. Save your work, quit Antigravity completely, and retry.'
    }
    $now = [DateTime]::UtcNow
    if (($now - $lastForceAt).TotalMilliseconds -ge 500) {
      $lastForceAt = $now
      $headless = @($running | Where-Object { try { (-not $_.HasExited) -and ($_.MainWindowHandle -eq 0) } catch { $false } })
      $mains = @($headless | Where-Object { -not $_.StarlightIsChild })
      $children = @($headless | Where-Object { $_.StarlightIsChild })
      foreach ($process in $mains) {
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
      }
      if ($mains.Count -gt 0 -and $children.Count -gt 0) {
        Start-Sleep -Milliseconds 150
      }
      foreach ($process in $children) {
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
      }
      if ($hasTaskkill -and ($now - $killStart).TotalSeconds -ge 3) {
        foreach ($process in @($mains + $children)) {
          $stillAlive = $false
          try { $stillAlive = -not $process.HasExited } catch {}
          if ($stillAlive) {
            & $taskkill /PID $process.Id /F 2>$null | Out-Null
          }
        }
      }
    }
    Start-Sleep -Milliseconds 200
  } while ([DateTime]::UtcNow -lt $killDeadline)

  if (@(Get-StarlightAntigravityProcess $AppPath).Count -eq 0) { return }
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
