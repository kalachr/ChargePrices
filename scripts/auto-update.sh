#!/usr/bin/env bash
# ==============================================================================
# ChargePrices - Raspberry Pi 4 / Docker Automatic Updater
# Repository: https://github.com/kalachr/ChargePrices
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_FILE="${APP_DIR}/tmp/auto-update.log"
mkdir -p "${APP_DIR}/tmp"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "${LOG_FILE}"
}

log "=== Checking for updates from GitHub (kalachr/ChargePrices) ==="
cd "${APP_DIR}"

# Ensure git repository is configured
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    log "ERROR: Not a git repository! Run 'git clone https://github.com/kalachr/ChargePrices' first."
    exit 1
fi

# Fetch latest commits from origin
git fetch origin main --quiet || {
    log "WARNING: Could not fetch from GitHub. Checking internet connection or credentials."
    exit 0
}

LOCAL_HASH=$(git rev-parse HEAD)
REMOTE_HASH=$(git rev-parse origin/main)

if [ "${LOCAL_HASH}" = "${REMOTE_HASH}" ]; then
    log "Application is already up to date (commit: ${LOCAL_HASH:0:7}). No update needed."
    exit 0
fi

log "New version detected on GitHub!"
log "Local commit:  ${LOCAL_HASH:0:7}"
log "Remote commit: ${REMOTE_HASH:0:7}"

# 1. Backup user runtime data before updating
if [ -d "${APP_DIR}/data" ]; then
    BACKUP_NAME="backup_data_$(date +%Y%m%d_%H%M%S).tar.gz"
    tar -czf "${APP_DIR}/tmp/${BACKUP_NAME}" -C "${APP_DIR}" data 2>/dev/null || true
    log "Safety backup of data/ created: tmp/${BACKUP_NAME}"
fi

# 2. Pull latest code
log "Pulling latest code from origin/main..."
git stash --quiet 2>/dev/null || true
git pull origin main --quiet

# 3. Rebuild and restart docker containers
if command -v docker >/dev/null 2>&1; then
    log "Rebuilding and restarting Docker container on port 3003..."
    if docker compose version >/dev/null 2>&1; then
        docker compose up -d --build ev-charging-app
    elif command -v docker-compose >/dev/null 2>&1; then
        docker-compose up -d --build ev-charging-app
    else
        log "Docker compose not found. Restarting node process manually..."
        npm install --production --quiet || true
        pm2 restart ev-charging || true
    fi

    # 4. Healthcheck
    log "Waiting for service to become healthy..."
    sleep 5
    for i in {1..12}; do
        if wget --quiet --spider http://127.0.0.1:3003/api/health || curl -s -f http://127.0.0.1:3003/api/health >/dev/null 2>&1; then
            log "SUCCESS: Update completed! ChargePrices is running healthy on port 3003."
            exit 0
        fi
        sleep 3
    done
    log "WARNING: Healthcheck did not pass within 40 seconds. Check 'docker logs ev-charging-app'."
else
    log "Docker not found. Pull completed successfully."
fi
