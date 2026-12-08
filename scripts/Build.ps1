$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '../frontend')
try {
  npm run build
  $buildStatus = $LASTEXITCODE
} finally {
  Pop-Location
}
exit $buildStatus
