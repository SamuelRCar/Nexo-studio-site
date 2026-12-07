# Publica o site no Netlify sem deixar o .env.local (com a chave secreta) entrar no pacote.
# Uso, na pasta web:  powershell -ExecutionPolicy Bypass -File scripts\publicar.ps1
# As variáveis secretas ficam só no Netlify (scripts\enviar-variaveis.ps1).
$ErrorActionPreference = "Stop"
$web = Split-Path -Parent $PSScriptRoot
Set-Location $web

$env_local = Join-Path $web ".env.local"
$guardado = Join-Path ([IO.Path]::GetTempPath()) "nexo-env-local.guardado"
if (-not (Test-Path $env_local)) { throw ".env.local não encontrado (veja se ficou em $guardado)." }

# só as variáveis públicas (as que o navegador recebe) vão para o build
foreach ($linha in Get-Content $env_local) {
  if ($linha -match '^(NEXT_PUBLIC_[A-Z_]+)=(.*)$') { Set-Item "env:$($Matches[1])" $Matches[2].Trim() }
}
$env:NEXT_PUBLIC_SITE_URL = "https://nexo-sites-agencia-ia.netlify.app"

Move-Item $env_local $guardado -Force
try {
  foreach ($pasta in ".next", ".netlify\functions-internal", ".netlify\functions", ".netlify\edge-functions") {
    if (Test-Path $pasta) { Remove-Item -Recurse -Force $pasta }
  }
  $ErrorActionPreference = "Continue"
  netlify deploy --build --prod --skip-functions-cache --cwd .
  $codigo = $LASTEXITCODE
}
finally {
  Move-Item $guardado $env_local -Force
}
exit $codigo
