#!/usr/bin/env bash
# ============================================================================
# EV Charging Server - Restart Script (Linux / macOS / WSL / Git Bash)
# ============================================================================
# Použitie:
#   ./restart-server.sh          - Rýchly čistý reštart bežiaceho servera
#   ./restart-server.sh watch    - Reštart so sledovaním zmien (auto-reload)
#   ./restart-server.sh daemon   - Spustenie na pozadí (nohup)
#   ./restart-server.sh stop     - Zastavenie bežiaceho servera
# ============================================================================

cd "$(dirname "$0")" || exit 1

case "$1" in
  watch|--watch|-w)
    node scripts/restart-server.js --watch
    ;;
  stop|--stop|-s)
    node scripts/restart-server.js --stop
    ;;
  daemon|--daemon|-d)
    echo "[RESTART] Zastavujem predchádzajúci server na porte 3000..."
    node scripts/restart-server.js --stop > /dev/null 2>&1
    sleep 1
    mkdir -p tmp
    echo "[RESTART] Spúšťam server na pozadí (nohup)..."
    nohup node src/runWithEnv.js src/server.js > tmp/server.log 2>&1 &
    echo "[RESTART] Server beží na pozadí na http://localhost:3000 (PID: $!)"
    echo "[RESTART] Logy nájdete v tmp/server.log"
    ;;
  *)
    node scripts/restart-server.js "$@"
    ;;
esac
