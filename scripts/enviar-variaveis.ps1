# Envia as variáveis do .env.local para o Netlify (rode você mesmo) e publica de novo.
# Nenhum valor aparece na tela.
$ErrorActionPreference = "Stop"
$web = Split-Path -Parent $PSScriptRoot
Set-Location $web

$tmp = Join-Path ([IO.Path]::GetTempPath()) "nexo-netlify.env"
try {
  (Get-Content ".env.local") -replace '^NEXT_PUBLIC_SITE_URL=.*', 'NEXT_PUBLIC_SITE_URL=https://nexo-sites-agencia-ia.netlify.app' |
    Where-Object { $_ -match '^[A-Z_]+=' } |
    Set-Content $tmp -Encoding ascii
  $ErrorActionPreference = "Continue"
  netlify env:import $tmp | Out-Null
  if ($LASTEXITCODE -ne 0) { Write-Host "Falhou ao enviar as variáveis."; exit 1 }
}
finally {
  if (Test-Path $tmp) { Remove-Item $tmp -Force }
}

Write-Host "Variáveis enviadas. Publicando de novo..."
powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "publicar.ps1")
