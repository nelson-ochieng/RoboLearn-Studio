param([string]$WebotsPath)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not $WebotsPath) {
  $command = Get-Command webots.exe -ErrorAction SilentlyContinue
  $WebotsPath = if ($command) { $command.Source } else { Join-Path $env:ProgramFiles 'Webots\msys64\mingw64\bin\webots.exe' }
}
if (-not (Test-Path $WebotsPath)) { throw 'Install Webots R2025a, then pass -WebotsPath with the full executable path.' }
& $WebotsPath --stdout --stderr --mode=realtime (Resolve-Path 'labs/webots/worlds/drive.wbt').Path
exit $LASTEXITCODE
