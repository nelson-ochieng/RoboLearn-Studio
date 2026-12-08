param([switch]$Browser)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$python = (Resolve-Path '.venv\Scripts\python.exe').Path
Push-Location backend
try {
  & $python -m pytest
  if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed.' }
} finally { Pop-Location }
Set-Location frontend
npm test
if ($LASTEXITCODE -ne 0) { throw 'Frontend tests failed.' }
if ($Browser) {
  $env:ROBO_TEST_PYTHON = $python
  npx playwright install chromium
  if ($LASTEXITCODE -ne 0) { throw 'Chromium installation failed.' }
  npm run e2e
  exit $LASTEXITCODE
}
