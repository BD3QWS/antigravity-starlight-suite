[CmdletBinding()]
param([string]$OutFile = '')

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
if (-not $OutFile) { $OutFile = Join-Path $repo 'dist\Antigravity-Starlight-Setup.exe' }
$OutFile = [IO.Path]::GetFullPath($OutFile)
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
if (-not (Test-Path -LiteralPath (Join-Path $framework 'csc.exe'))) {
  $framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319'
}
$csc = Join-Path $framework 'csc.exe'
if (-not (Test-Path -LiteralPath $csc -PathType Leaf)) { throw '.NET Framework 4.x compiler was not found.' }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$payload = Join-Path ([IO.Path]::GetTempPath()) ('starlight-payload-' + [guid]::NewGuid().ToString('N') + '.zip')
try {
  $archive = [IO.Compression.ZipFile]::Open($payload, [IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($directory in @('assets', 'core', 'packs', 'scripts')) {
      foreach ($file in (Get-ChildItem -LiteralPath (Join-Path $repo $directory) -Recurse -File)) {
        $entry = $file.FullName.Substring($repo.Length + 1).Replace('\', '/')
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $entry)
      }
    }
    foreach ($entry in @('windows/install.ps1', 'windows/uninstall.ps1', 'windows/launch.ps1',
         'windows/starlight-common.ps1', 'LICENSE', 'NOTICE.md', 'ASSETS.md')) {
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $repo $entry), $entry)
    }
  } finally {
    $archive.Dispose()
  }

  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $OutFile) | Out-Null
  $sources = Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'installer') -Filter '*.cs' -File |
    ForEach-Object { $_.FullName }
  $manifest = Join-Path $PSScriptRoot 'installer\app.manifest'
  $references = @('System.dll', 'System.Core.dll', 'System.Drawing.dll', 'System.Windows.Forms.dll',
    'System.IO.Compression.dll', 'System.IO.Compression.FileSystem.dll', 'System.Web.Extensions.dll',
    'System.Xaml.dll', 'WPF\PresentationCore.dll', 'WPF\WindowsBase.dll') |
    ForEach-Object { '/reference:' + (Join-Path $framework $_) }
  & $csc /nologo /target:winexe /optimize+ /codepage:65001 "/out:$OutFile" "/win32manifest:$manifest" "/resource:$payload,starlight.payload.zip" @references @sources
  if ($LASTEXITCODE -ne 0) { throw 'The installer could not be compiled.' }
  Write-Output "Installer built: $OutFile"
} finally {
  if (Test-Path -LiteralPath $payload) { Remove-Item -LiteralPath $payload -Force }
}
