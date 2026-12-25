'use strict';

const https = require('https');
const { exec, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const GITHUB_REPO = process.env.GITHUB_REPO || 'kalachr/ChargePrices';
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

let packageJsonVersion = '1.0.0';
try {
  const pkgPath = path.join(__dirname, '..', 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (pkg.version) packageJsonVersion = pkg.version;
  }
} catch (_) {}

let updateStatus = {
  currentVersion: packageJsonVersion,
  repo: GITHUB_REPO,
  branch: GITHUB_BRANCH,
  latestRemoteCommit: null,
  localCommit: null,
  updateAvailable: false,
  lastCheckedAt: null,
  lastError: null,
  updating: false
};

function getLocalGitCommit() {
  return new Promise((resolve) => {
    exec('git rev-parse HEAD', { cwd: path.join(__dirname, '..'), timeout: 5000 }, (err, stdout) => {
      if (err || !stdout) {
        resolve(null);
      } else {
        resolve(stdout.trim());
      }
    });
  });
}

function fetchLatestGitHubCommit() {
  return new Promise((resolve, reject) => {
    const url = `https://api.github.com/repos/${GITHUB_REPO}/commits/${GITHUB_BRANCH}`;
    const options = {
      headers: {
        'User-Agent': 'ChargePrices-AutoUpdater',
        'Accept': 'application/vnd.github.v3+json'
      }
    };
    if (GITHUB_TOKEN) {
      options.headers['Authorization'] = `token ${GITHUB_TOKEN}`;
    }

    const req = https.get(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const parsed = JSON.parse(data);
            resolve({
              sha: parsed.sha,
              message: parsed.commit?.message?.split('\n')[0] || '',
              date: parsed.commit?.author?.date || null,
              author: parsed.commit?.author?.name || 'kalachr'
            });
          } catch (e) {
            reject(new Error(`Failed to parse GitHub response: ${e.message}`));
          }
        } else {
          reject(new Error(`GitHub API returned status ${res.statusCode}: ${data.slice(0, 150)}`));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(8000, () => {
      req.destroy(new Error('GitHub API request timed out'));
    });
  });
}

async function checkForUpdates() {
  updateStatus.lastCheckedAt = new Date().toISOString();
  try {
    const [localSha, remoteInfo] = await Promise.all([
      getLocalGitCommit(),
      fetchLatestGitHubCommit()
    ]);

    updateStatus.localCommit = localSha;
    updateStatus.latestRemoteCommit = remoteInfo.sha;
    updateStatus.remoteCommitMessage = remoteInfo.message;
    updateStatus.remoteCommitDate = remoteInfo.date;
    updateStatus.remoteAuthor = remoteInfo.author;
    updateStatus.lastError = null;

    if (localSha && remoteInfo.sha) {
      updateStatus.updateAvailable = localSha.trim() !== remoteInfo.sha.trim();
    } else {
      updateStatus.updateAvailable = false;
    }
  } catch (err) {
    updateStatus.lastError = err.message;
  }
  return { ...updateStatus };
}

function triggerApplicationUpdate() {
  if (updateStatus.updating) {
    return { ok: false, message: 'Aktualizácia už prebieha (Update already in progress)' };
  }

  updateStatus.updating = true;
  const scriptPath = path.join(__dirname, '..', 'scripts', 'auto-update.sh');

  if (process.platform === 'win32') {
    // Windows fallback: run git pull in background
    exec('git pull origin main', { cwd: path.join(__dirname, '..') }, (err, stdout, stderr) => {
      updateStatus.updating = false;
      if (err) {
        updateStatus.lastError = `Git pull failed: ${stderr || err.message}`;
      } else {
        updateStatus.updateAvailable = false;
        checkForUpdates().catch(() => {});
      }
    });
  } else {
    // Linux / Raspberry Pi: run scripts/auto-update.sh
    const child = spawn('/bin/bash', [scriptPath], {
      cwd: path.join(__dirname, '..'),
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
    setTimeout(() => {
      updateStatus.updating = false;
    }, 15000);
  }

  return {
    ok: true,
    message: 'Proces aktualizácie z GitHubu bol spustený na pozadí.'
  };
}

function getUpdateStatus() {
  return { ...updateStatus };
}

// Background periodic check
setInterval(() => {
  checkForUpdates().catch(() => {});
}, UPDATE_CHECK_INTERVAL_MS).unref();

// Initial check 10 seconds after server start
setTimeout(() => {
  checkForUpdates().catch(() => {});
}, 10000).unref();

module.exports = {
  getUpdateStatus,
  checkForUpdates,
  triggerApplicationUpdate
};
