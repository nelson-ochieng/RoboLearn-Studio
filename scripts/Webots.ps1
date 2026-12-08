param([string]$WebotsPath, [switch]$Batch)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not $WebotsPath) {
  $command = Get-Command webots.exe -ErrorAction SilentlyContinue
  $WebotsPath = if ($command) { $command.Source } else { Join-Path $env:ProgramFiles 'Webots\msys64\mingw64\bin\webots.exe' }
}
if (-not (Test-Path $WebotsPath)) { throw 'Install Webots R2025a, then pass -WebotsPath with the full executable path.' }
$world = (Resolve-Path 'labs/webots/worlds/drive.wbt').Path
if ($Batch) {
  $previous = $env:ROBO_WEBOTS_BATCH
  $env:ROBO_WEBOTS_BATCH = '1'
  try {
    & $WebotsPath --stdout --stderr --batch --mode=fast --no-rendering $world
    $status = $LASTEXITCODE
  } finally { $env:ROBO_WEBOTS_BATCH = $previous }
} else {
  & $WebotsPath --stdout --stderr --mode=realtime $world
  $status = $LASTEXITCODE
}
exit $status
