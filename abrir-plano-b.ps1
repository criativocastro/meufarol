$ErrorActionPreference = 'Stop'

$url = 'http://127.0.0.1:3000/'
$response = $null

try {
  $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
} catch {
  $response = $null
}

if (-not $response -or $response.Content -notmatch '<title>BibliaPlay</title>') {
  $node = Get-Command node -ErrorAction Stop
  $serverProcess = Start-Process -FilePath $node.Source -ArgumentList 'server.js' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru
  $deadline = (Get-Date).AddSeconds(10)

  do {
    Start-Sleep -Milliseconds 500
    try {
      $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
    } catch {
      $response = $null
    }

    if ($response -and $response.Content -match '<title>BibliaPlay</title>') {
      break
    }
  } while ((Get-Date) -lt $deadline -and -not $serverProcess.HasExited)
}

if (-not $response -or $response.Content -notmatch '<title>BibliaPlay</title>') {
  throw 'Não foi possível iniciar o BibliaPlay em http://127.0.0.1:3000. Verifique se o Node.js está instalado e se a porta 3000 está disponível.'
}

Start-Process $url
