@echo off
setlocal
cd /d "%~dp0"
title Portfolio - Prueba local

echo ==============================================
echo   PORTFOLIO BRAYAN - PRUEBA LOCAL
echo ==============================================
echo   [1] Modo desarrollo (recarga en vivo)
echo   [2] Vista previa de produccion (igual a GitHub Pages)
echo ==============================================
choice /c 12 /n /m "Elige una opcion (1 o 2): "
set MODE=%errorlevel%

if not exist node_modules (
  echo.
  echo Instalando dependencias...
  call npm install
  if errorlevel 1 goto :fail
)

if "%MODE%"=="1" goto :dev
goto :preview

:dev
echo.
echo Abriendo http://localhost:5173/ ...
start "" /b cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:5173/"
call npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
goto :end

:preview
set VITE_BASE_PATH=/PORTFOLIO-BRAYAN/
echo.
echo Compilando...
call npm run build
if errorlevel 1 goto :fail
echo.
echo Abriendo http://127.0.0.1:4175/PORTFOLIO-BRAYAN/ ...
start "" /b cmd /c "timeout /t 3 /nobreak >nul & start http://127.0.0.1:4175/PORTFOLIO-BRAYAN/"
call npx vite preview --host 127.0.0.1 --port 4175 --strictPort
goto :end

:fail
echo.
echo Ocurrio un error. Revisa los mensajes anteriores.
pause
exit /b 1

:end
endlocal
