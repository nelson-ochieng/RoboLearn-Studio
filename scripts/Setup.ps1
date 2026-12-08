$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not (Test-Path '.venv\Scripts\python.exe')) {
  py -3.12 -m venv .venv
  if ($LASTEXITCODE -ne 0) { throw 'Install Python 3.12 and the Windows Python launcher.' }
}
& .\.venv\Scripts\python.exe -m pip install -r backend/requirements-test.txt
if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }
Push-Location frontend
try {
  npm ci
  if ($LASTEXITCODE -ne 0) { throw 'Node dependency installation failed.' }
} finally { Pop-Location }
