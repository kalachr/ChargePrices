@echo off
setlocal
cd /d "%~dp0"

:: Spustenie EV Charging servera
node src\runWithEnv.js src\server.js %*
