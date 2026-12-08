param([switch]$Development)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$python = (Resolve-Path '.venv\Scripts\python.exe').Path
if ($Development) {
  Write-Host 'Start npm run dev in frontend in a separate terminal. Open http://127.0.0.1:5173'
} elseif (-not (Test-Path 'frontend\dist\index.html')) {
  throw 'Run .\scripts\Build.ps1 first, or use -Development with Vite.'
}
Set-Location backend
& $python -m uvicorn robo.main:app --host 127.0.0.1 --port 8000
exit $LASTEXITCODE
