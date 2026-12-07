[CmdletBinding()]
param([switch]$WaitForOverlay)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'starlight-common.ps1')
$settings = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'settings.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$application = Find-StarlightAntigravity $settings.AppPath
if (-not $application) { throw 'Antigravity.exe was not found. Run Starlight Setup to update its path.' }
if (@(Get-StarlightAntigravityProcess $application).Count) {
  if ($WaitForOverlay) { throw 'Antigravity is already running. Quit it completely and retry.' }
  Add-Type -AssemblyName System.Windows.Forms
  [void][System.Windows.Forms.MessageBox]::Show('Quit Antigravity completely before opening it with Starlight.', 'Antigravity Starlight')
  return
}

$node = $settings.NodePath
if (-not (Test-Path -LiteralPath $node -PathType Leaf)) {
  $node = (Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
}
$listener = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, 0)
try {
  $listener.Start()
  $port = $listener.LocalEndpoint.Port
} finally {
  $listener.Stop()
}
$launcher = Join-Path $PSScriptRoot 'launch-starlight.mjs'
$bundle = Join-Path $PSScriptRoot 'starlight-bundle.js'
$log = Join-Path $PSScriptRoot 'launcher.log'
$workingDirectory = Split-Path -Parent $application
if (Test-Path -LiteralPath $log) { Remove-Item -LiteralPath $log -Force }
$argsString = '"{0}" --app "{1}" --bundle "{2}" --port {3} --fresh --quiet --log-file "{4}"' -f $launcher, $application, $bundle, $port, $log
if (-not $WaitForOverlay) {
  Start-Process -FilePath $node -ArgumentList $argsString -WindowStyle Hidden -WorkingDirectory $workingDirectory
  return
}

$ready = Join-Path $PSScriptRoot ('ready-' + [guid]::NewGuid().ToString('N') + '.tmp')
try {
  $worker = Start-Process -FilePath $node -ArgumentList ($argsString + ' --ready-file "' + $ready + '"') -WindowStyle Hidden -WorkingDirectory $workingDirectory -PassThru
  $deadline = [DateTime]::UtcNow.AddSeconds(45)
  do {
    if (Test-Path -LiteralPath $ready -PathType Leaf) {
      Write-Output 'Antigravity restarted and the Starlight overlay was injected.'
      return
    }
    if ($worker.HasExited) { break }
    Start-Sleep -Milliseconds 350
  } while ([DateTime]::UtcNow -lt $deadline)
  if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log -Tail 8 | Write-Output }
  throw "Starlight was installed, but the overlay could not be confirmed. Launcher log: $log"
} finally {
  if (Test-Path -LiteralPath $ready) { Remove-Item -LiteralPath $ready -Force }
}
