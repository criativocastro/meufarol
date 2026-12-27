@echo off
setlocal

cd /d "%~dp0"

start "BibliaPlay - Servidor" cmd /k "npm start"

powershell -NoProfile -Command "$url='http://127.0.0.1:3000'; for($i=0;$i -lt 30;$i++){ try { $response=Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2; if($response.StatusCode -eq 200){ Start-Process $url; exit 0 } } catch {} Start-Sleep -Milliseconds 500 }; Write-Host 'Nao foi possivel abrir o sistema. Verifique o servidor.'; Start-Process $url"

endlocal
