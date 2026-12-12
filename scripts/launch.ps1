$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$nodeVersion = & node -p "Number(process.versions.node.split('.')[0])"
if ([int]$nodeVersion -lt 24) { throw 'ProofPay needs Node.js 24 or later.' }
if (-not (Test-Path -LiteralPath 'node_modules')) { & npm ci; if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' } }
& npm run build
if ($LASTEXITCODE -ne 0) { throw 'Production build failed.' }
Write-Host 'Starting ProofPay frontend and backend at http://127.0.0.1:5175'
& npm start

