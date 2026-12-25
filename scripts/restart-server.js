'use strict';

/**
 * Script pre čistý a okamžitý reštart EV Charging Servera
 * Podporuje:
 *  - node scripts/restart-server.js          (zastaví starý proces a spustí nový v termináli)
 *  - node scripts/restart-server.js --watch  (automatický reštart pri každej zmene v src/, public/, data/)
 *  - node scripts/restart-server.js --daemon (spustí server na pozadí)
 *  - node scripts/restart-server.js --stop   (iba bezpečne zastaví bežiaci server)
 */

const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = Number(process.env.PORT || 3000);
const isWindows = process.platform === 'win32';
const args = process.argv.slice(2);
const isWatch = args.includes('--watch') || args.includes('-w');
const isDaemon = args.includes('--daemon') || args.includes('-d') || args.includes('--background');
const isStopOnly = args.includes('--stop') || args.includes('-s');

function findPidsOnPort(port) {
  const pids = new Set();
  try {
    if (isWindows) {
      const out = execSync('netstat -ano -p tcp', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const lines = out.split('\n');
      for (const line of lines) {
        if (line.includes(`:${port}`) && line.includes('LISTENING')) {
          const parts = line.trim().split(/\s+/);
          const pid = Number(parts[parts.length - 1]);
          if (pid && pid !== process.pid) pids.add(pid);
        }
      }
    } else {
      const out = execSync(`lsof -ti :${port}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      out.split('\n').map(l => Number(l.trim())).filter(p => p && p !== process.pid).forEach(p => pids.add(p));
    }
  } catch (_) {}
  return Array.from(pids);
}

function killPid(pid) {
  try {
    if (isWindows) {
      execSync(`taskkill /F /T /PID ${pid}`, { stdio: 'ignore' });
    } else {
      process.kill(pid, 'SIGKILL');
    }
    return true;
  } catch (_) {
    return false;
  }
}

async function waitForPortFree(port, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const pids = findPidsOnPort(port);
    if (pids.length === 0) return true;
    await new Promise(r => setTimeout(r, 200));
  }
  return false;
}

async function restartServer() {
  console.log(`[RESTART] Kontrolujem port ${PORT}...`);
  const runningPids = findPidsOnPort(PORT);
  if (runningPids.length > 0) {
    console.log(`[RESTART] Nájdený bežiaci proces servera (PID: ${runningPids.join(', ')}). Ukončujem...`);
    for (const pid of runningPids) {
      killPid(pid);
    }
    const isFree = await waitForPortFree(PORT);
    if (!isFree) {
      console.warn(`[RESTART] Varovanie: Port ${PORT} sa nepodarilo uvoľniť do 5 sekúnd. Pokúšam sa pokračovať...`);
    } else {
      console.log(`[RESTART] Port ${PORT} bol úspešne uvoľnený.`);
    }
  } else {
    console.log(`[RESTART] Žiadny proces nebeží na porte ${PORT}.`);
  }

  if (isStopOnly) {
    console.log(`[RESTART] Server na porte ${PORT} bol zastavený.`);
    process.exit(0);
  }

  console.log(`[RESTART] Spúšťam nový server${isWatch ? ' v režime --watch (automatický reštart pri zmene súborov)' : ''}...`);

  const rootDir = path.resolve(__dirname, '..');
  const serverPath = path.resolve(rootDir, 'src/server.js');

  const nodeArgs = [];
  if (process.allowedNodeEnvironmentFlags.has('--use-system-ca')) {
    nodeArgs.push('--use-system-ca');
  }
  if (process.allowedNodeEnvironmentFlags.has('--use-env-proxy')) {
    nodeArgs.push('--use-env-proxy');
  }
  if (isWatch) {
    nodeArgs.push('--watch');
    nodeArgs.push('--watch-path=src');
    nodeArgs.push('--watch-path=public');
    nodeArgs.push('--watch-path=data');
  }
  nodeArgs.push(serverPath);

  const envVars = {
    ...process.env,
    PORT: String(PORT),
    NODE_TLS_REJECT_UNAUTHORIZED: '0',
    NO_PROXY: process.env.NO_PROXY || '127.0.0.1,localhost',
    no_proxy: process.env.no_proxy || '127.0.0.1,localhost'
  };

  if (isDaemon) {
    const logDir = path.resolve(rootDir, 'tmp');
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
    const logFile = path.resolve(logDir, 'server.log');

    let child;
    if (isWindows) {
      const quotedArgs = nodeArgs.map(a => a.includes(' ') ? `"${a}"` : a).join(' ');
      const cmdStr = `"${process.execPath}" ${quotedArgs} >> "${logFile}" 2>&1`;
      child = spawn(cmdStr, [], {
        shell: true,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        cwd: rootDir,
        env: envVars
      });
    } else {
      const outFd = fs.openSync(logFile, 'a');
      child = spawn(process.execPath, nodeArgs, {
        detached: true,
        stdio: ['ignore', outFd, outFd],
        cwd: rootDir,
        env: envVars
      });
    }
    child.unref();
    console.log(`[RESTART] Server bol úspešne spustený na pozadí (PID: ${child.pid}) na porte ${PORT}.`);
    console.log(`[RESTART] Denník servera nájdete v: tmp/server.log`);
    console.log(`[RESTART] Otvorte: http://localhost:${PORT}`);
    process.exit(0);
  } else {
    const child = spawn(process.execPath, nodeArgs, {
      stdio: 'inherit',
      cwd: rootDir,
      env: envVars
    });
    child.on('exit', (code) => {
      process.exit(code ?? 0);
    });
  }
}

restartServer().catch((err) => {
  console.error('[RESTART] Chyba:', err);
  process.exit(1);
});
