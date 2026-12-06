@echo off
cd /d "%~dp0"
title Iniciar Servidor e Ngrok
color 0B
:: ==========================================================
:: CONFIGURACAO DE PORTA
:: Se a porta 5000 estiver ocupada no ambiente escolar, 
:: mude o numero abaixo (ex: 8080, 5001, 3000) e salve o arquivo!
set PORTA=5000
:: ==========================================================

echo ========================================================
echo   Iniciando o Servidor Local e o Ngrok automaticamente
echo ========================================================
echo.

:: Verifica se a versão portátil do Node.js existe na pasta (para uso em pendrive)
set NODE_CMD=node
if exist ".\node-v24.15.0-win-x64\node.exe" (
    echo [OK] Node.js portatil encontrado na pasta.
    set NODE_CMD=".\node-v24.15.0-win-x64\node.exe"
) else (
    echo [AVISO] Node.js portatil nao encontrado. Tentando usar versao instalada na maquina...
)

if not exist ".\node_modules" (
    echo [AVISO] Pasta node_modules nao encontrada. Instalando dependencias...
    call npm install
)

echo.
echo [1] Iniciando o servidor Node.js na porta %PORTA%...
start "Servidor Node" cmd /k "set PORT=%PORTA% & %NODE_CMD% servidor.js https://seu-dominio.ngrok-free.app"

echo.
echo [2] Aguardando o servidor iniciar...
timeout /t 3 /nobreak >nul

echo.
echo ========================================================
echo [OPCIONAL] PROTECAO DE TOKEN
echo Se voce esta em um computador publico ou de terceiros,
echo cole o seu Token do Ngrok abaixo. Ele sera usado apenas
echo agora e apagado da memoria ao fechar.
echo.
echo Se esta for sua maquina pessoal e o token ja estiver salvo,
echo basta apertar ENTER e deixar em branco.
echo ========================================================
set /p NGROK_TOKEN="Cole o Token do Ngrok: "

echo.
echo [3] Iniciando o Ngrok para abrir para a internet...
if "%NGROK_TOKEN%"=="" (
    start "Ngrok" cmd /k "ngrok http --domain=seu-dominio.ngrok-free.app %PORTA%"
) else (
    start "Ngrok" cmd /k "ngrok http --domain=seu-dominio.ngrok-free.app %PORTA% --authtoken %NGROK_TOKEN%"
)

echo.
echo ========================================================
echo Tudo pronto! Duas janelas pretas foram abertas.
echo Uma roda o Servidor e a outra roda o Ngrok.
echo NAO feche elas enquanto estiver usando o sistema!
echo ========================================================
echo.
pause
