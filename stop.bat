@echo off
setlocal
cd /d "%~dp0"

:: Zastavenie beziaceho servera na porte 3000
node scripts\restart-server.js --stop
