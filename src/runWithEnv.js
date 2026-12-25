'use strict';

const fs = require('fs');
const path = require('path');

// Auto-load .env file from project root if present
function loadDotEnvFile(envPath) {
  try {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx > 0) {
          const key = line.slice(0, eqIdx).trim();
          let val = line.slice(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (process.env[key] === undefined) {
            process.env[key] = val;
          }
        }
      }
    }
  } catch (_) {}
}

loadDotEnvFile(path.resolve(__dirname, '..', '.env'));

if (!process.env.NODE_TLS_REJECT_UNAUTHORIZED) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const { spawn } = require('child_process');

const targetScript = process.argv[2] || 'src/server.js';

if (!process.env.__EV_WRAPPED) {
  const extraFlags = [];
  if (process.allowedNodeEnvironmentFlags.has('--use-system-ca')) {
    extraFlags.push('--use-system-ca');
  }
  if (process.allowedNodeEnvironmentFlags.has('--use-env-proxy')) {
    extraFlags.push('--use-env-proxy');
  }

  if (extraFlags.length > 0) {
    const child = spawn(
      process.execPath,
      [...extraFlags, path.resolve(process.cwd(), targetScript), ...process.argv.slice(3)],
      {
        stdio: 'inherit',
        env: {
          ...process.env,
          NO_PROXY: process.env.NO_PROXY || '127.0.0.1,localhost',
          no_proxy: process.env.no_proxy || '127.0.0.1,localhost',
          __EV_WRAPPED: '1'
        }
      }
    );
    const stopChild = () => {
      try {
        if (!child.killed) child.kill('SIGTERM');
      } catch (_) {}
    };
    process.on('SIGINT', stopChild);
    process.on('SIGTERM', stopChild);
    process.on('exit', stopChild);
    child.on('exit', (code) => process.exit(code ?? 0));
    return;
  }
}

require(path.resolve(process.cwd(), targetScript));
