param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$toolRoot = $PSScriptRoot
$toolPort = if ($env:PORT) { [int]$env:PORT } else { 8765 }
$toolUrl = "http://127.0.0.1:$toolPort"
$nodePath = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodePath) { throw 'Can cai Node.js 20 hoac moi hon de chay cong cu.' }
$toolData = if ($env:KH_DATA_DIR) { $env:KH_DATA_DIR } else { Join-Path $toolRoot 'data' }
New-Item -ItemType Directory -Force -Path $toolData | Out-Null
$running = $false
try { $session = Invoke-RestMethod -Uri "$toolUrl/api/session" -TimeoutSec 2; $running = [bool]$session.token } catch { }
if (-not $running) {
  $toolProcess = Start-Process -FilePath $nodePath -ArgumentList ('"' + (Join-Path $toolRoot 'server.mjs') + '"') -WorkingDirectory $toolRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $toolData 'server-out.log') -RedirectStandardError (Join-Path $toolData 'server-error.log') -PassThru
  Set-Content -LiteralPath (Join-Path $toolData 'server.pid') -Value $toolProcess.Id
  for ($attempt = 0; $attempt -lt 20; $attempt++) {
    Start-Sleep -Milliseconds 300
    try { $session = Invoke-RestMethod -Uri "$toolUrl/api/session" -TimeoutSec 1; if ($session.token) { $running = $true; break } } catch { }
    if ($toolProcess.HasExited) { break }
  }
}
if (-not $running) { throw "Khong khoi dong duoc. Xem $toolData\server-error.log. Neu cong $toolPort bi chiem, dat bien PORT khac." }
if (-not $NoBrowser) { Start-Process $toolUrl }
Write-Host "Da mo: $toolUrl"
