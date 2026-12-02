$ErrorActionPreference = 'Stop'
$toolPort = if ($env:PORT) { [int]$env:PORT } else { 8765 }
$toolUrl = "http://127.0.0.1:$toolPort"
try {
  $session = Invoke-RestMethod -Uri "$toolUrl/api/session" -TimeoutSec 3
  Invoke-RestMethod -Uri "$toolUrl/api/shutdown" -Method Post -ContentType 'application/json' -Headers @{ 'X-KH-Token' = $session.token } -Body '{}' -TimeoutSec 3 | Out-Null
  Write-Host 'Da tat server cong cu. Cac cua so Facebook van do ban dieu khien.'
} catch { Write-Host 'Khong ket noi duoc cong cu. Server co the da tat.' }
