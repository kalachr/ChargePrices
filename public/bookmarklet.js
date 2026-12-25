/**
 * EV Charging Price Companion for ABRP (A Better Routeplanner)
 * Bookmarklet / Userscript Plugin
 *
 * Runs directly on https://abetterrouteplanner.com/ in Desktop or Tesla MCU Browser.
 * Works seamlessly with the user's real, logged-in ABRP account.
 */
(function() {
  'use strict';

  const EXISTING_ID = 'ev-abrp-pricing-companion-root';
  const existing = document.getElementById(EXISTING_ID);
  if (existing) {
    if (existing.style.display === 'none') {
      existing.style.display = 'block';
    } else {
      existing.style.display = 'none';
    }
    return;
  }

  // Configuration
  const API_BASE = 'http://127.0.0.1:3000';
  const CACHE_KEY = 'ev_pricing_abrp_cache_v1';
  const CACHE_DAYS_KEY = 'ev_pricing_abrp_cache_days';

  let cacheDays = Number(localStorage.getItem(CACHE_DAYS_KEY)) || 30;
  let simKwh = 40;
  let simTech = 'DC';
  let simMinutes = 35;
  let activeStation = null;
  let localCache = {};

  try {
    localCache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch (_) {
    localCache = {};
  }

  // Standard fallback rates if 127.0.0.1:3000 is not reachable from another device
  const FALLBACK_OPERATORS = [
    { card: 'E.ON Drive CZ (Registrovaný)', net: 'E.ON', ac: 8.90, dc: 10.90, ufc: 12.90, currency: 'CZK' },
    { card: 'ČEZ FutureGo (Plná pecka)', net: 'ČEZ', ac: 7.50, dc: 9.50, ufc: 11.50, currency: 'CZK' },
    { card: 'PRE POINT (Dynamik)', net: 'PRE', ac: 7.00, dc: 9.00, ufc: 11.00, currency: 'CZK' },
    { card: 'Electroverse (Octopus)', net: 'Roaming', ac: 8.20, dc: 10.50, ufc: 13.90, currency: 'CZK' },
    { card: 'Lidl Plus CZ', net: 'Lidl', ac: 6.90, dc: 8.90, ufc: 9.90, currency: 'CZK' },
    { card: 'ZSE Drive SK (Partner)', net: 'ZSE', ac: 8.80, dc: 11.20, ufc: 13.50, currency: 'CZK' }
  ];

  // Create Container
  const container = document.createElement('div');
  container.id = EXISTING_ID;
  container.setAttribute('style', [
    'position: fixed',
    'bottom: 24px',
    'right: 24px',
    'width: 380px',
    'max-width: calc(100vw - 32px)',
    'max-height: 85vh',
    'background: rgba(15, 23, 42, 0.95)',
    'backdrop-filter: blur(12px)',
    '-webkit-backdrop-filter: blur(12px)',
    'color: #f8fafc',
    'border: 1px solid rgba(56, 189, 248, 0.35)',
    'border-radius: 16px',
    'box-shadow: 0 20px 40px rgba(0, 0, 0, 0.65), 0 0 15px rgba(56, 189, 248, 0.25)',
    'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'font-size: 13px',
    'line-height: 1.4',
    'z-index: 9999999',
    'overflow: hidden',
    'display: flex',
    'flex-direction: column',
    'transition: transform 0.2s ease, opacity 0.2s ease'
  ].join('; '));

  container.innerHTML = `
    <style>
      #${EXISTING_ID} * { box-sizing: border-box; margin: 0; padding: 0; }
      #${EXISTING_ID} .hud-head {
        background: linear-gradient(135deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.95));
        padding: 10px 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(56, 189, 248, 0.2);
        cursor: move;
        user-select: none;
      }
      #${EXISTING_ID} .hud-title {
        font-weight: 700;
        font-size: 13px;
        color: #38bdf8;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      #${EXISTING_ID} .hud-ctrls {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      #${EXISTING_ID} .hud-btn-icon {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #e2e8f0;
        border-radius: 6px;
        padding: 3px 7px;
        font-size: 11px;
        cursor: pointer;
        font-weight: 600;
      }
      #${EXISTING_ID} .hud-btn-icon:hover { background: rgba(255, 255, 255, 0.2); }
      #${EXISTING_ID} .hud-body {
        padding: 12px 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      #${EXISTING_ID} .hud-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      #${EXISTING_ID} .hud-input {
        width: 100%;
        background: rgba(0, 0, 0, 0.35);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #fff;
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 12px;
        outline: none;
      }
      #${EXISTING_ID} .hud-input:focus { border-color: #38bdf8; }
      #${EXISTING_ID} .hud-pills {
        display: flex;
        gap: 4px;
      }
      #${EXISTING_ID} .hud-pill {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #cbd5e1;
        border-radius: 6px;
        padding: 3px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      #${EXISTING_ID} .hud-pill.active {
        background: #0284c7;
        border-color: #38bdf8;
        color: #fff;
      }
      #${EXISTING_ID} .hud-winner-box {
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(6, 78, 59, 0.3));
        border: 1px solid rgba(16, 185, 129, 0.4);
        border-radius: 10px;
        padding: 10px;
      }
      #${EXISTING_ID} .hud-winner-box.tier-yellow {
        background: linear-gradient(135deg, rgba(234, 179, 8, 0.15), rgba(113, 63, 18, 0.3));
        border-color: rgba(234, 179, 8, 0.4);
      }
      #${EXISTING_ID} .hud-winner-box.tier-red {
        background: linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(127, 29, 29, 0.3));
        border-color: rgba(239, 68, 68, 0.4);
      }
      #${EXISTING_ID} .hud-winner-name {
        font-size: 13px;
        font-weight: 700;
        color: #34d399;
      }
      #${EXISTING_ID} .hud-winner-box.tier-yellow .hud-winner-name { color: #facc15; }
      #${EXISTING_ID} .hud-winner-box.tier-red .hud-winner-name { color: #f87171; }
      #${EXISTING_ID} .hud-winner-price {
        font-size: 20px;
        font-weight: 800;
        color: #fff;
        margin: 2px 0;
      }
      #${EXISTING_ID} .hud-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11px;
      }
      #${EXISTING_ID} .hud-table th {
        text-align: left;
        color: #94a3b8;
        padding: 4px 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      #${EXISTING_ID} .hud-table td {
        padding: 5px 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      }
      #${EXISTING_ID} .hud-table tr:hover { background: rgba(255, 255, 255, 0.04); }
      #${EXISTING_ID} .badge-tier {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 4px;
        font-weight: 700;
        font-size: 10px;
      }
      #${EXISTING_ID} .badge-green { background: #065f46; color: #6ee7b7; }
      #${EXISTING_ID} .badge-yellow { background: #713f12; color: #fde047; }
      #${EXISTING_ID} .badge-red { background: #7f1d1d; color: #fca5a5; }
      #${EXISTING_ID} .hud-mini {
        display: none;
        padding: 8px 12px;
        background: rgba(15, 23, 42, 0.95);
        color: #38bdf8;
        font-weight: 700;
        cursor: pointer;
        border-radius: 20px;
        border: 1px solid rgba(56, 189, 248, 0.4);
      }
    </style>

    <div class="hud-head" id="evAbrpHead">
      <div class="hud-title">⚡ EV Cenník • ABRP Plugin</div>
      <div class="hud-ctrls">
        <button class="hud-btn-icon" id="evAbrpBtnMini" title="Minimalizovať">_</button>
        <button class="hud-btn-icon" id="evAbrpBtnClose" title="Zatvoriť">✕</button>
      </div>
    </div>

    <div class="hud-body" id="evAbrpBody">
      <!-- Search Input -->
      <div>
        <input type="text" class="hud-input" id="evAbrpSearch" placeholder="🔍 Hľadať adresu alebo nabíjačku v ČR/EÚ..." autocomplete="off" />
        <div id="evAbrpSearchResults" style="display:none; max-height:120px; overflow-y:auto; background:rgba(0,0,0,0.7); border-radius:6px; margin-top:4px; font-size:11px;"></div>
      </div>

      <!-- Simulation controls -->
      <div class="hud-row">
        <div style="font-size:11px; color:#94a3b8;">Simulácia:</div>
        <div class="hud-pills" id="evAbrpKwhPills">
          <button class="hud-pill" data-kwh="20">20 kWh</button>
          <button class="hud-pill active" data-kwh="40">40 kWh</button>
          <button class="hud-pill" data-kwh="60">60 kWh</button>
        </div>
        <div class="hud-pills" id="evAbrpTechPills">
          <button class="hud-pill" data-tech="AC">AC</button>
          <button class="hud-pill active" data-tech="DC">DC</button>
          <button class="hud-pill" data-tech="UFC">UFC</button>
        </div>
      </div>

      <!-- Winner Box -->
      <div class="hud-winner-box" id="evAbrpWinnerBox">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="hud-winner-name" id="evAbrpWinnerCard">ČEZ / PRE / E.ON</div>
          <span class="badge-tier badge-green" id="evAbrpWinnerBadge">Najlacnejšia</span>
        </div>
        <div class="hud-winner-price" id="evAbrpWinnerTotal">-- Kč</div>
        <div style="font-size:11px; color:#94a3b8;" id="evAbrpWinnerPerKwh">Sadzba za 1 kWh: --</div>
      </div>

      <!-- Cards Comparison Table -->
      <div style="max-height:160px; overflow-y:auto;">
        <table class="hud-table">
          <thead>
            <tr>
              <th>Karta</th>
              <th>Sadzba</th>
              <th>Celkom (${simKwh} kWh)</th>
              <th>Stav</th>
            </tr>
          </thead>
          <tbody id="evAbrpCardsBody">
            <!-- populated by js -->
          </tbody>
        </table>
      </div>

      <!-- Footer & Cache Info -->
      <div class="hud-row" style="font-size:10px; color:#64748b; border-top:1px solid rgba(255,255,255,0.08); padding-top:6px;">
        <span id="evAbrpCacheStatus">💾 Cache: ${cacheDays} dní</span>
        <button class="hud-btn-icon" id="evAbrpBtnNav" style="font-size:10px;">🚗 Navigovať</button>
      </div>
    </div>

    <!-- Mini Pill -->
    <div class="hud-mini" id="evAbrpMiniPill">
      ⚡ EV Ceny: <span id="evAbrpMiniText">Otvoriť</span>
    </div>
  `;

  document.body.appendChild(container);

  // Dragging support for in-car touchscreen
  let isDragging = false;
  let startX, startY, origX, origY;
  const headEl = document.getElementById('evAbrpHead');

  headEl.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = container.getBoundingClientRect();
    origX = rect.left;
    origY = rect.top;
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    container.style.bottom = 'auto';
    container.style.right = 'auto';
    container.style.left = `${Math.max(10, origX + dx)}px`;
    container.style.top = `${Math.max(10, origY + dy)}px`;
  });

  document.addEventListener('mouseup', () => { isDragging = false; });

  // Minimalize & Close
  const bodyEl = document.getElementById('evAbrpBody');
  const miniPill = document.getElementById('evAbrpMiniPill');
  const btnMini = document.getElementById('evAbrpBtnMini');
  const btnClose = document.getElementById('evAbrpBtnClose');

  btnMini.addEventListener('click', () => {
    bodyEl.style.display = 'none';
    headEl.style.display = 'none';
    miniPill.style.display = 'block';
  });

  miniPill.addEventListener('click', () => {
    bodyEl.style.display = 'flex';
    headEl.style.display = 'flex';
    miniPill.style.display = 'none';
  });

  btnClose.addEventListener('click', () => {
    container.style.display = 'none';
  });

  // Simulation Pills
  document.querySelectorAll('#evAbrpKwhPills .hud-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#evAbrpKwhPills .hud-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      simKwh = Number(btn.getAttribute('data-kwh')) || 40;
      simMinutes = simTech === 'AC' ? Math.round(simKwh * 6) : Math.round(simKwh * 1.2);
      calculatePrices();
    });
  });

  document.querySelectorAll('#evAbrpTechPills .hud-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#evAbrpTechPills .hud-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      simTech = btn.getAttribute('data-tech') || 'DC';
      simMinutes = simTech === 'AC' ? Math.round(simKwh * 6) : Math.round(simKwh * 1.2);
      calculatePrices();
    });
  });

  // Calculate Prices for current station or default
  function calculatePrices() {
    const tbody = document.getElementById('evAbrpCardsBody');
    const winnerNameEl = document.getElementById('evAbrpWinnerCard');
    const winnerPriceEl = document.getElementById('evAbrpWinnerTotal');
    const winnerPerKwhEl = document.getElementById('evAbrpWinnerPerKwh');
    const winnerBox = document.getElementById('evAbrpWinnerBox');
    const winnerBadge = document.getElementById('evAbrpWinnerBadge');

    const rates = FALLBACK_OPERATORS.map((op) => {
      const perKwh = simTech === 'AC' ? op.ac : (simTech === 'UFC' ? op.ufc : op.dc);
      const total = perKwh * simKwh;
      return {
        card: op.card,
        network: op.net,
        perKwh,
        total,
        currency: op.currency
      };
    }).sort((a, b) => a.total - b.total);

    const winner = rates[0];
    if (winner) {
      winnerNameEl.textContent = `${winner.card} (${winner.network})`;
      winnerPriceEl.textContent = `${winner.perKwh.toFixed(2)} ${winner.currency}/kWh`;
      winnerPerKwhEl.textContent = `Odhad spolu: ${winner.total.toFixed(1)} ${winner.currency} za ${simKwh} kWh (${simTech})`;

      winnerBox.className = 'hud-winner-box';
      if (winner.perKwh <= 8.50) {
        winnerBadge.className = 'badge-tier badge-green';
        winnerBadge.textContent = 'Výhodná (Zelená)';
      } else if (winner.perKwh <= 13.50) {
        winnerBox.classList.add('tier-yellow');
        winnerBadge.className = 'badge-tier badge-yellow';
        winnerBadge.textContent = 'Stredná (Žltá)';
      } else {
        winnerBox.classList.add('tier-red');
        winnerBadge.className = 'badge-tier badge-red';
        winnerBadge.textContent = 'Drahá (Červená)';
      }

      const miniText = document.getElementById('evAbrpMiniText');
      if (miniText) miniText.textContent = `${winner.perKwh.toFixed(2)} ${winner.currency}/kWh (${winner.card.split(' ')[0]})`;
    }

    tbody.innerHTML = rates.map((r, i) => `
      <tr>
        <td style="font-weight:${i === 0 ? '700' : '400'}; color:${i === 0 ? '#38bdf8' : '#e2e8f0'};">${r.card}</td>
        <td>${r.perKwh.toFixed(2)} ${r.currency}</td>
        <td style="font-weight:700;">${r.total.toFixed(1)} ${r.currency}</td>
        <td><span class="badge-tier ${r.perKwh <= 8.50 ? 'badge-green' : (r.perKwh <= 13.50 ? 'badge-yellow' : 'badge-red')}">${r.perKwh <= 8.50 ? 'TOP' : (r.perKwh <= 13.50 ? 'STD' : 'MAX')}</span></td>
      </tr>
    `).join('');
  }

  calculatePrices();

  // Address Search
  const searchInput = document.getElementById('evAbrpSearch');
  const resultsBox = document.getElementById('evAbrpSearchResults');
  let searchTimer = null;

  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    const q = e.target.value?.trim();
    if (!q || q.length < 2) {
      resultsBox.style.display = 'none';
      return;
    }

    searchTimer = setTimeout(async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=cz,sk,at,de&limit=4`);
        if (!res.ok) return;
        const items = await res.json();
        if (!items || items.length === 0) {
          resultsBox.innerHTML = '<div style="padding:6px; opacity:0.6;">Žiadne výsledky</div>';
          resultsBox.style.display = 'block';
          return;
        }

        resultsBox.innerHTML = items.map((it) => `
          <div class="ev-abrp-item" data-lat="${it.lat}" data-lon="${it.lon}" data-name="${it.display_name.replace(/"/g, '&quot;')}" style="padding:6px 8px; border-bottom:1px solid rgba(255,255,255,0.06); cursor:pointer;">
            📍 ${it.display_name}
          </div>
        `).join('');
        resultsBox.style.display = 'block';

        resultsBox.querySelectorAll('.ev-abrp-item').forEach((row) => {
          row.addEventListener('click', () => {
            const lat = Number(row.getAttribute('data-lat'));
            const lon = Number(row.getAttribute('data-lon'));
            const name = row.getAttribute('data-name');
            searchInput.value = name;
            resultsBox.style.display = 'none';
            activeStation = { lat, lng: lon, name };
            calculatePrices();
            // Deep link into native ABRP map center if supported
            if (window.location.hostname.includes('abetterrouteplanner.com')) {
              window.history.pushState(null, '', `/?center=${lat.toFixed(5)},${lon.toFixed(5)}&plan=coords:${lat.toFixed(5)},${lon.toFixed(5)}`);
            }
          });
        });
      } catch (_) {}
    }, 350);
  });

  // Navigation button
  document.getElementById('evAbrpBtnNav').addEventListener('click', () => {
    if (activeStation) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${activeStation.lat},${activeStation.lng}`, '_blank');
    } else {
      window.open('https://www.google.com/maps/search/charging+station', '_blank');
    }
  });

  console.log('[EV Pricing Companion] Bookmarklet successfully loaded on ABRP.');

  // Intercept ABRP Iternio fetch calls to detect clicked chargers when on abetterrouteplanner.com
  if (!window.__ev_fetch_intercepted__) {
    window.__ev_fetch_intercepted__ = true;
    const origFetch = window.fetch;
    window.fetch = async function(...args) {
      const res = await origFetch.apply(this, args);
      try {
        const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
        if (url.includes('charger/_get/details') || url.includes('charger/_search/geopoint') || url.includes('charger/_get/geo-chargers') || url.includes('charger/_search/bounding-boxes/ids') || url.includes('/prices')) {
          const clone = res.clone();
          clone.json().then((data) => {
            const rawItem = data?.items?.[0]?.item || data?.items?.[0]?.chargers?.[0] || data?.items?.[0] || data?.chargers?.[0] || (data?.result?.chargers?.[0]);
            if (rawItem && (url.includes('charger/_get/details') || !activeStation)) {
              const name = rawItem.name || rawItem.address || 'Nabíjačka ABRP';
              const coords = rawItem.coordinates || rawItem.location;
              const lat = Number(coords?.lat ?? rawItem.lat);
              const lng = Number(coords?.long ?? coords?.lng ?? coords?.lon ?? rawItem.long ?? rawItem.lng ?? rawItem.lon);
              if (Number.isFinite(lat) && Number.isFinite(lng)) {
                activeStation = { lat, lng, name, raw: rawItem };
                const winnerNameEl = document.getElementById('evAbrpWinnerCard');
                if (winnerNameEl) winnerNameEl.textContent = name;
                calculatePrices();
              }
            }
          }).catch(() => {});
        }
      } catch (_) {}
      return res;
    };
  }
})();
