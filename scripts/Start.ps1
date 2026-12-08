param([switch]$Development)
$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot '..'
$pythonPath = Join-Path $root '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $pythonPath -PathType Leaf)) {
  throw 'Run .\scripts\Setup.ps1 from the RoboLearn-Studio folder first.'
}
$python = (Resolve-Path -LiteralPath $pythonPath).Path
if ($Development) {
  Write-Host 'Start npm run dev in frontend in a separate terminal. Open http://127.0.0.1:5173'
} elseif (-not (Test-Path -LiteralPath (Join-Path $root 'frontend\dist\index.html') -PathType Leaf)) {
  throw 'Run .\scripts\Build.ps1 first, or use -Development with Vite.'
}
Push-Location (Join-Path $root 'backend')
try {
  & $python -m uvicorn robo.main:app --host 127.0.0.1 --port 8000
  $serverStatus = $LASTEXITCODE
} finally {
  Pop-Location
}
exit $serverStatus
