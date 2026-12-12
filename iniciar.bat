@echo off
setlocal
title Guerreros vs Zombis - Lanzador
cd /d "%~dp0"
set BACK_PORT=4310
set FRONT_PORT=5310

echo [1/4] Cerrando puertos de ejecuciones anteriores...
for %%P in (%BACK_PORT% %FRONT_PORT%) do (
  for /f "tokens=5" %%A in ('netstat -ano ^| findstr /R /C:":%%P .*LISTENING"') do (
    echo    - Puerto %%P ocupado por PID %%A, cerrando...
    taskkill /F /PID %%A >nul 2>&1
  )
)

where node >nul 2>&1 || (echo ERROR: Node.js no esta instalado. Descargalo de https://nodejs.org & pause & exit /b 1)

echo [2/4] Levantando backend en puerto %BACK_PORT%...
if not exist "backend\node_modules" (pushd backend & call npm install & popd)
start "GvZ Backend" /min cmd /c "cd /d "%~dp0backend" && npm start"

echo [3/4] Levantando frontend en puerto %FRONT_PORT%...
if not exist "frontend\node_modules" (pushd frontend & call npm install & popd)
start "GvZ Frontend" /min cmd /c "cd /d "%~dp0frontend" && npm run dev"

echo [4/4] Esperando al servidor y abriendo el navegador...
:esperar
timeout /t 1 /nobreak >nul
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing http://localhost:%FRONT_PORT% -TimeoutSec 1 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 goto esperar
start "" http://localhost:%FRONT_PORT%
echo Listo. Cierra las ventanas "GvZ Backend" y "GvZ Frontend" para detener el juego.
endlocal
