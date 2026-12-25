@echo off
setlocal
cd /d "%~dp0"

:: ============================================================================
:: EV Charging Server - Restart Script (Windows Batch)
:: ============================================================================
:: Pouzitie:
::   restart-server.bat          - Rychly cisty restart beziaceho servera v okne
::   restart-server.bat watch    - Restart so sledovanim zmien (auto-reload)
::   restart-server.bat daemon   - Spustenie na pozadi
::   restart-server.bat stop     - Zastavenie beziaceho servera
:: ============================================================================

if /i "%1"=="watch" goto DO_WATCH
if /i "%1"=="--watch" goto DO_WATCH
if /i "%1"=="-w" goto DO_WATCH

if /i "%1"=="daemon" goto DO_DAEMON
if /i "%1"=="--daemon" goto DO_DAEMON
if /i "%1"=="-d" goto DO_DAEMON

if /i "%1"=="stop" goto DO_STOP
if /i "%1"=="--stop" goto DO_STOP
if /i "%1"=="-s" goto DO_STOP

:: Default: Normal restart
node scripts\restart-server.js %*
goto END

:DO_WATCH
node scripts\restart-server.js --watch
goto END

:DO_STOP
node scripts\restart-server.js --stop
goto END

:DO_DAEMON
echo [RESTART] Zastavujem predchadzajuci server na porte 3000...
node scripts\restart-server.js --stop >nul 2>&1
ping 127.0.0.1 -n 2 >nul
if not exist "tmp" mkdir "tmp"
echo [RESTART] Spustam server na pozadi...
start "" /b node src\runWithEnv.js src\server.js >> "tmp\server.log" 2>&1
echo [RESTART] Server bezi na pozadi na http://localhost:3000
echo [RESTART] Logy najdete v tmp\server.log
goto END

:END
