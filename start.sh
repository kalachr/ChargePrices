#!/usr/bin/env bash
cd "$(dirname "$0")" || exit 1
node src/runWithEnv.js src/server.js "$@"
