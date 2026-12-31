/**
 * Unified Single-Window EV Charging Price Companion HUD
 * Runs in the EXACT SAME DOM as Server-Mapped ABRP (Zero Iframe, Zero Storage Partitioning).
 */
(function() {
  'use strict';

  if (document.getElementById('evUnifiedHud')) return;

  const CACHE_DAYS_KEY = 'ev_station_price_cache_days';
  let cacheDays = Math.max(1, Math.min(365, Number(localStorage.getItem(CACHE_DAYS_KEY)) || 30));
  let simKwh = 40;
  let simTech = 'AUTO';
  let speedFilter = 'ALL';
  const selectedSpeeds = new Set(['ALL']);
  let filterUnlimited = false;
  let timeFilter = 'ALL';
  let simMinutes = 40;
  let targetCurrency = 'CZK';
  let nearbyStations = [];
  let stationIndex = 0;
  let activeStation = null;

  const serverAuth = window.__ABRP_SERVER_AUTH__ || {};
  const initParams = window.__EV_HUD_INIT__ || {};

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function inferOperatorFromAbrpCharger(ch) {
    if (!ch) return 'Neznámy operátor';
    if (ch.network && ch.network.name) {
      const n = ch.network.name.trim();
      if (n === 'ČEZ') return 'ČEZ FutureGo';
      if (n === 'E.ON') return 'E.ON Drive';
      if (n === 'Tesla') return 'Tesla Supercharger';
      if (/enbw/i.test(n)) return 'EnBW';
      if (/allego/i.test(n)) return 'Allego';
      if (/fastned/i.test(n)) return 'Fastned';
      if (/aral/i.test(n)) return 'Aral Pulse';
      if (/total/i.test(n)) return 'TotalEnergies';
      if (/ewe/i.test(n)) return 'EWE Go';
      if (/stadtwerke/i.test(n)) return 'Berliner Stadtwerke';
      if (/vattenfall/i.test(n)) return 'Vattenfall';
      if (/shell/i.test(n)) return 'Shell Recharge';
      return n;
    }
    if (ch.operator && ch.operator.name) return ch.operator.name.trim();

    const name = String(ch.name || '');
    if (/čez|cez/i.test(name)) return 'ČEZ FutureGo';
    if (/pre|pražsk/i.test(name)) return 'PRE POINT';
    if (/e\.on|eon/i.test(name)) return 'E.ON Drive';
    if (/tesla|supercharger/i.test(name)) return 'Tesla Supercharger';
    if (/ionity/i.test(name)) return 'IONITY';
    if (/lidl/i.test(name)) return 'Lidl Plus';
    if (/zse/i.test(name)) return 'ZSE Drive';
    if (/omv|emotion|has-to-be|hastobe/i.test(name)) return 'OMV eMotion';
    if (/enbw/i.test(name)) return 'EnBW';
    if (/allego/i.test(name)) return 'Allego';
    if (/fastned/i.test(name)) return 'Fastned';
    if (/aral/i.test(name)) return 'Aral Pulse';
    if (/total/i.test(name)) return 'TotalEnergies';
    if (/ewe/i.test(name)) return 'EWE Go';
    if (/stadtwerke|berliner stadtwerke/i.test(name)) return 'Berliner Stadtwerke';
    if (/vattenfall/i.test(name)) return 'Vattenfall';
    if (/shell/i.test(name)) return 'Shell Recharge';

    // Check EVSE IDs for country and operator code (e.g. CZ*PRE*, CZ*CEZ*, CZ*EON*, DE*EBW*, etc.)
    if (Array.isArray(ch.evses)) {
      for (const ev of ch.evses) {
        const id = String(ev.id || '').toUpperCase();
        if (id.includes('*PRE*')) return 'PRE POINT';
        if (id.includes('*CEZ*')) return 'ČEZ FutureGo';
        if (id.includes('*EON*')) return 'E.ON Drive';
        if (id.includes('*ION*') || id.includes('*IOY*')) return 'IONITY';
        if (id.includes('*TSL*')) return 'Tesla Supercharger';
        if (id.includes('*TNM*')) return 'Shell Recharge';
        if (id.includes('*LDL*') || id.includes('*LIDL*')) return 'Lidl Plus';
        if (id.includes('*ZSE*')) return 'ZSE Drive';
        if (id.includes('*OMV*')) return 'OMV eMotion';
        if (id.includes('*EBW*') || id.includes('*ENB*')) return 'EnBW';
        if (id.includes('*ALL*')) return 'Allego';
        if (id.includes('*FST*')) return 'Fastned';
        if (id.includes('*APA*')) return 'Aral Pulse';
        if (id.includes('*TOT*')) return 'TotalEnergies';
        if (id.includes('*EWE*')) return 'EWE Go';
        if (id.includes('*BST*') || id.includes('*BWS*')) return 'Berliner Stadtwerke';
        if (id.includes('*VAT*') || id.includes('*VF*')) return 'Vattenfall';
      }
    }
    return 'Verejná stanica';
  }

  function normalizeAbrpDetailedCharger(detailJson) {
    if (!detailJson) return null;
    let ch = null;

    if (Array.isArray(detailJson.items) && detailJson.items.length > 0) {
      ch = detailJson.items[0].item || detailJson.items[0];
    } else if (Array.isArray(detailJson.chargers) && detailJson.chargers.length > 0) {
      ch = detailJson.chargers[0];
    } else if (Array.isArray(detailJson.result?.chargers) && detailJson.result.chargers.length > 0) {
      ch = detailJson.result.chargers[0];
    } else if (Array.isArray(detailJson) && detailJson.length > 0) {
      ch = detailJson[0].item || detailJson[0];
    } else if (detailJson.item) {
      ch = detailJson.item;
    } else if (detailJson.id && (detailJson.coordinates || detailJson.location || detailJson.lat || detailJson.long || detailJson.lng || detailJson.lon)) {
      ch = detailJson;
    }
    if (!ch) return null;

    // Reject non-charging amenities (restaurants, bistros, cafes, parks, shops, hotels, schools)
    const amenityType = String(ch.amenity || ch.category || ch.type || '').toLowerCase();
    const categories = Array.isArray(ch.categories) ? ch.categories.map(c => String(c).toLowerCase()) : [];
    const nonChargingPois = ['restaurant', 'cafe', 'fast_food', 'bar', 'food', 'hotel', 'shop', 'park', 'tourism', 'amenity', 'school', 'hospital', 'cinema', 'theatre', 'sports', 'supermarket'];
    const isExplicitNonCharger = nonChargingPois.includes(amenityType) || categories.some(cat => nonChargingPois.includes(cat));

    const hasEvseData = (Array.isArray(ch.evseSummary) && ch.evseSummary.length > 0) ||
                        (Array.isArray(ch.evses) && ch.evses.length > 0) ||
                        (Array.isArray(ch.connectors) && ch.connectors.length > 0) ||
                        Boolean(ch.charger_id || ch.chargePointId || ch.evse_id) ||
                        (Number(ch.maxPower || ch.max_power || 0) > 0);

    if (isExplicitNonCharger && !hasEvseData) {
      return null;
    }
    if (!hasEvseData && amenityType !== 'charging_station' && !ch.is_charger && !ch.charger && !ch.network) {
      return null;
    }

    const lat = Number(ch.coordinates?.lat ?? ch.location?.lat ?? ch.lat);
    const lng = Number(
      ch.coordinates?.long ?? ch.coordinates?.lon ?? ch.coordinates?.lng ??
      ch.location?.long ?? ch.location?.lon ?? ch.location?.lng ??
      ch.long ?? ch.lon ?? ch.lng
    );

    // If coordinates are missing or invalid, do NOT construct a station with dummy coordinates
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }

    const network = inferOperatorFromAbrpCharger(ch);
    let maxPowerKw = Number(ch.maxPower || ch.max_power || 0);
    let totalPorts = 0;
    let freePorts = 0;
    const ports = [];

    // 1. Process evseSummary (compact summary provided by ABRP /api.iternio.com)
    if (Array.isArray(ch.evseSummary)) {
      for (const sm of ch.evseSummary) {
        const count = Number(sm.count) || 1;
        totalPorts += count;
        for (const st of sm.statuses || []) {
          const stStr = String(st.status || '').toUpperCase();
          if (stStr === 'AVAILABLE' || stStr === 'FREE') {
            freePorts += Number(st.count) || 0;
          }
        }
        for (const conn of sm.connectors || []) {
          const p = Number(conn.power || 0);
          const kw = p > 1000 ? Math.round(p / 1000) : p;
          if (kw > maxPowerKw) maxPowerKw = kw;
          const tech = kw >= 150 ? 'UFC' : (kw >= 40 ? 'DC' : 'AC');
          for (let i = 0; i < count; i++) {
            ports.push({ powerKw: kw, technology: tech });
          }
        }
      }
    }

    // 2. Process individual evses
    if (Array.isArray(ch.evses)) {
      if (totalPorts === 0) totalPorts = ch.evses.length;
      let evseFree = 0;
      for (const ev of ch.evses) {
        const st = String(ev.status || '').toUpperCase();
        if (st === 'AVAILABLE' || st === 'FREE') evseFree++;
        for (const conn of ev.connectors || []) {
          const p = Number(conn.maxPower || conn.power || 0);
          const kw = p > 1000 ? Math.round(p / 1000) : p;
          if (kw > maxPowerKw) maxPowerKw = kw;
          const tech = kw >= 150 ? 'UFC' : (kw >= 40 ? 'DC' : 'AC');
          ports.push({ powerKw: kw, technology: tech });
        }
      }
      if (freePorts === 0 && evseFree > 0) freePorts = evseFree;
    }

    if (maxPowerKw <= 0) maxPowerKw = 50;
    if (totalPorts <= 0) totalPorts = 2;
    if (freePorts <= 0 && ch.accessibility?.status === 'OPEN') freePorts = totalPorts;

    // Smart country inference from address, cues, or coordinates
    let country = '';
    if (ch.country) {
      const rawCtry = String(ch.country).trim().toUpperCase();
      if (rawCtry === 'GERMANY' || rawCtry === 'DEUTSCHLAND' || rawCtry === 'DEU' || rawCtry === 'DE') country = 'DE';
      else if (rawCtry === 'AUSTRIA' || rawCtry === 'ÖSTERREICH' || rawCtry === 'OESTERREICH' || rawCtry === 'AUT' || rawCtry === 'AT') country = 'AT';
      else if (rawCtry === 'CZECH REPUBLIC' || rawCtry === 'CZECHIA' || rawCtry === 'ČESKO' || rawCtry === 'CZE' || rawCtry === 'CZ') country = 'CZ';
      else if (rawCtry === 'SLOVAKIA' || rawCtry === 'SLOVENSKO' || rawCtry === 'SVK' || rawCtry === 'SK') country = 'SK';
      else country = rawCtry.slice(0, 2);
    }
    if (!country) {
      const text = `${ch.name || ''} ${ch.address || ''} ${ch.city || ''} ${network}`.toLowerCase();
      if (/(\bdeutschland\b|\bgermany\b|\bde\b|berlin|hamburg|münchen|munich|frankfurt|köln|cologne|düsseldorf|stuttgart|potsdam|leipzig|dresden|chemnitz|erzgeb|sachsen|bayern|thüringen|brandenburg|nürnberg|hannover|bremen|dortmund|essen|bonn|karlsruhe|mannheim|augsburg|wiesbaden|mönchengladbach|braunschweig|kiel|aachen|magdeburg|freiburg|krefeld|lübeck|oberhausen|erfurt|mainz|rostock|kassel|hagen|saarbrücken|hamm|ludwigshafen|oldenburg|leverkusen|osnabrück|solingen|heidelberg|herne|neuss|darmstadt|paderborn|regensburg|ingolstadt|würzburg|wolfsburg|ulm|heilbronn|pforzheim|göttingen|bottrop|recklinghausen|reutlingen|koblenz|bergisch|bremerhaven|jena|remscheid|trier|erlangen|moers|siegen|hildesheim|salzgitter|cottbus|kaiserslautern|gütersloh|schwerin|witten|hanau|esslingen|ludwigsburg|flensburg|tübingen|villingen|zwickau|düren|konstanz|dessau|worms|minden|velbert|neumünster|norderstedt|delmenhorst|bamberg|viersen|marburg|rheine|gladbeck|wilhelmshaven|lünen|troisdorf|dorsten|castrop|arnsberg|detmold|lüdenscheid|bocholt|bayreuth|celle|aschaffenburg|dinslaken|aalen|fulda|lippstadt|kerpen|herford|dormagen|plauen|neuwied|weimar|greifswald|stra\u00dfe|strasse|str\.|allee|platz|weg|ring|chaussee|damm|ufer|annaberg|gelenau|zwönitz|drebach)/i.test(text)) {
        country = 'DE';
      } else if (/(\bölsterreich\b|\baustria\b|\bat\b|wien|salzburg|graz|innsbruck|linz|klagenfurt|villach|wels|st\. pölten|dornbirn|wiener neustadt|feldkirch|bregenz|leoben|baden|wolfsberg|krems)/i.test(text)) {
        country = 'AT';
      } else if (/(\bslovensko\b|\bslovakia\b|\bsk\b|bratislava|košice|zilina|banská|trnava|nitra|prešov|poprad|trenčín|martin|prievidza|zvolen|považská|michalovce|nové zámky)/i.test(text)) {
        country = 'SK';
      } else if (lat > 51.06 && lat <= 55.2 && lng >= 5.8 && lng <= 15.2) {
        // Northern / Central / Eastern Germany (including Berlin, Hamburg, Leipzig, Dresden)
        country = 'DE';
      } else if (lat >= 47.2 && lat <= 51.06 && lng >= 5.8 && lng < 12.09) {
        // Western / Southern Germany (including Munich, Frankfurt, Stuttgart, Cologne)
        country = 'DE';
      } else if (lat >= 50.2 && lat <= 51.1 && lng >= 12.09 && lng < 12.35) {
        // German border region towards CZ (Saxony/Bavaria border)
        country = 'DE';
      } else if (lat >= 48.55 && lat <= 51.06 && lng >= 12.09 && lng <= 18.86) {
        country = 'CZ';
      } else if (lat >= 46.3 && lat < 48.55 && lng >= 9.5 && lng <= 17.2) {
        country = 'AT';
      } else if (lat >= 47.7 && lat <= 49.65 && lng > 16.85 && lng <= 22.6) {
        country = 'SK';
      } else {
        country = 'EU';
      }
    }

    return {
      id: `ABRP_${ch.id || Date.now()}`,
      abrpId: ch.id,
      name: ch.name || `${network} nabíjacia stanica`,
      network,
      operator: network,
      address: ch.address || ch.city || '',
      city: ch.city || '',
      country,
      lat,
      lng,
      maxPowerKw,
      technologies: maxPowerKw >= 150 ? ['UFC', 'DC'] : (maxPowerKw >= 25 ? ['DC', 'AC'] : ['AC']),
      totalPorts,
      freePorts,
      ports,
      source: 'ABRP Live Klik'
    };
  }

  function extractAllAbrpChargers(payload) {
    if (!payload) return [];
    const rawList = [];
    if (Array.isArray(payload)) {
      rawList.push(...payload);
    } else if (Array.isArray(payload.items)) {
      for (const it of payload.items) {
        if (it && Array.isArray(it.chargers)) {
          for (const ch of it.chargers) {
            rawList.push(ch);
            if (Array.isArray(ch.group)) {
              for (const g of ch.group) rawList.push(g);
            }
          }
        } else {
          rawList.push(it?.item || it);
        }
      }
    } else if (Array.isArray(payload.chargers)) {
      for (const ch of payload.chargers) {
        rawList.push(ch);
        if (Array.isArray(ch.group)) {
          for (const g of ch.group) rawList.push(g);
        }
      }
    } else if (Array.isArray(payload.result?.chargers)) {
      for (const ch of payload.result.chargers) {
        rawList.push(ch);
        if (Array.isArray(ch.group)) {
          for (const g of ch.group) rawList.push(g);
        }
      }
    } else if (payload.item || (payload.id && (payload.coordinates || payload.location || payload.lat || payload.long || payload.lng || payload.lon))) {
      rawList.push(payload.item || payload);
    }

    const result = [];
    for (const raw of rawList) {
      const ch = raw?.item || raw;
      const norm = normalizeAbrpDetailedCharger(ch);
      if (norm && norm.id && Number.isFinite(norm.lat) && Number.isFinite(norm.lng)) {
        result.push(norm);
      }
    }
    return result;
  }

  // Live registry of all ABRP chargers discovered via map panning, search or API responses
  const discoveredAbrpStations = new Map();
  // Live registry of intercepted native ABRP prices per chargerId
  const abrpNativePricesMap = new Map();

  // Create HUD Element
  const hud = document.createElement('aside');
  hud.id = 'evUnifiedHud';
  hud.setAttribute('aria-label', 'EV Ceny a Karty - Jednotné okno bez iframe');

  const initialUserLabel = serverAuth?.user?.name
    ? `${serverAuth.user.name} • ${serverAuth.vehicle?.name || 'Tesla Model 3 LFP'}`
    : 'Prihlasujem účet ABRP...';

  hud.innerHTML = `
    <div class="evu-header" id="evuDragHeader">
      <div class="evu-header-row">
        <div class="evu-brand">
          <span class="evu-auth-dot syncing" id="evuAuthDot" title="Kliknite pre synchronizáciu alebo prihlásenie ABRP (mobil/PC)" style="cursor:pointer;"></span>
          <span style="font-weight:800; font-size:13px; color:#38bdf8;">⚡ EV Ceny</span>
        </div>
        <div class="evu-hdr-btns">
          <button type="button" class="evu-btn" id="evuBtnAppAuth" title="Prihlásenie / Používateľský účet">👤</button>
          <button type="button" class="evu-btn" id="evuBtnOpenProviderAccounts" title="Dodávateľské účty a Tesla prihlásenie (Tesla, E.ON, PRE, ČEZ, Lidl...)">🔐</button>
          <button type="button" class="evu-btn" id="evuBtnOpenFavorites" title="Zobraziť obľúbené nabíjacie stanice">⭐</button>
          <button type="button" class="evu-btn" id="evuBtnSplit" title="Prepnúť rozloženie: Plávajúci HUD / Rozdelená obrazovka">◫</button>
          <button type="button" class="evu-btn" id="evuBtnMini" title="Minimalizovať do pilulky" style="font-weight:800; font-size:12px;">−</button>
          <a href="/settings" class="evu-btn" title="Otvoriť nastavenia, správu staníc a taríf">⚙️</a>
        </div>
      </div>
      <div class="evu-user-row">
        <span id="evuAuthLabel" class="evu-user-pill" title="Kliknite pre synchronizáciu alebo prihlásenie ABRP (mobil/PC)" style="cursor:pointer;">${escapeHtml(initialUserLabel)}</span>
      </div>
    </div>

    <div class="evu-body">
      <div class="evu-search-section">
        <div class="evu-search-row">
          <input type="search" class="evu-input" id="evuSearchInput" placeholder="🔍 Hľadať adresu, mesto alebo nabíjačku..." autocomplete="off" />
          <button type="button" class="evu-btn evu-btn-primary" id="evuBtnSearch">Hľadať</button>
        </div>
        <div id="evuSearchDropdown" class="evu-dropdown" style="display:none; margin-top:4px;"></div>
        <div class="evu-chips" style="margin-top:5px;">
          <button type="button" class="evu-chip" data-dest="Praha">📍 Praha</button>
          <button type="button" class="evu-chip" data-dest="Brno">📍 Brno</button>
          <button type="button" class="evu-chip" data-dest="Bratislava">📍 Bratislava</button>
        </div>
        <div class="evu-chips" id="evuSpeedFilterChips" style="margin-top:4px;">
          <button type="button" class="evu-chip active" data-speed="ALL">⚡ Všetky</button>
          <button type="button" class="evu-chip" data-speed="AC">AC</button>
          <button type="button" class="evu-chip" data-speed="DC_50">do 50 kW</button>
          <button type="button" class="evu-chip" data-speed="DC_100">do 100 kW</button>
          <button type="button" class="evu-chip" data-speed="DC_150">do 150 kW</button>
          <button type="button" class="evu-chip" data-speed="DC_200">do 200 kW</button>
          <button type="button" class="evu-chip" data-speed="DC_GT200">nad 200 kW</button>
          <button type="button" class="evu-chip evu-chip-unlimited" id="evuFilterUnlimitedChip" data-filter="unlimited" title="Filtrovať iba stanice s nabíjaním bez obmedzenia / bez blokovacieho poplatku">⏱️ Bez obmedzenia</button>
        </div>
        <div class="evu-chips-label" style="font-size:10px; color:#94a3b8; margin-top:5px; margin-bottom:2px; display:flex; justify-content:space-between; align-items:center;">
          <span>⏱️ Dynamické časové obmedzenia:</span>
          <span id="evuTimeFilterActiveLabel" style="color:#38bdf8; font-weight:700;">Všetky časy</span>
        </div>
        <div class="evu-chips" id="evuTimeFilterChips" style="margin-top:2px; flex-wrap:wrap; gap:3px;">
          <button type="button" class="evu-chip active" data-time="ALL">⏱️ Všetky časy</button>
        </div>
      </div>

      <div class="evu-station-card">
        <div style="min-width:0; flex:1;">
          <div class="evu-st-name" id="evuStationName">Kliknite na nabíjačku v mape ABRP...</div>
          <div class="evu-st-meta" id="evuStationMeta">Alebo vyhľadajte adresu vyššie</div>
        </div>
        <div style="display:flex; align-items:center; gap:4px;">
          <button type="button" class="evu-btn" id="evuBtnFavStation" title="Uložiť do obľúbených" style="padding:2px 6px; font-size:14px; color:#94a3b8;">☆</button>
          <span class="evu-badge-pill" id="evuPortsBadge">⚡ Live</span>
        </div>
      </div>
      <div id="evuMissingNoticeBox" class="evu-missing-notice" style="display:none;"></div>
      <div id="evuProviderWarningBanner" class="evu-provider-warning-banner" style="display:none;"></div>

      <div class="evu-winner" id="evuWinnerBox">
        <div class="evu-winner-top">
          <span class="evu-winner-card" id="evuWinnerName">Najvýhodnejšia karta</span>
          <span class="evu-tier-tag evu-tier-green" id="evuWinnerTier">🟢 Najlacnejšia</span>
        </div>
        <div class="evu-winner-price" id="evuWinnerPrice">-- Kč/kWh</div>
        <div style="font-size:11px; color:#cbd5e1;" id="evuWinnerMeta">Porovnávam karty pre váš elektromobil...</div>
        <div id="evuSpeedBreakdown" class="evu-speed-breakdown" style="display:none;"></div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px; margin-bottom:2px;">
        <span style="font-size:11px; color:#94a3b8; font-weight:600;">Porovnanie kariet (prepočet 40 kWh):</span>
        <select id="evuCurrency" class="evu-btn" style="background:#0f172a; padding:2px 7px; font-size:11px;">
          <option value="CZK">CZK (ČNB)</option>
          <option value="EUR">EUR</option>
        </select>
      </div>

      <div style="max-height:160px; overflow-y:auto;">
        <table class="evu-table">
          <thead>
            <tr>
              <th>Karta / Tarif</th>
              <th style="text-align:right;">Sadzba/kWh</th>
            </tr>
          </thead>
          <tbody id="evuCardsTbody">
            <tr><td colspan="2" style="text-align:center; padding:8px; opacity:0.7;">Načítavam cenníky...</td></tr>
          </tbody>
        </table>
      </div>

      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
        <a id="evuBtnNavCar" href="https://www.google.com/maps" target="_blank" class="evu-btn evu-btn-primary" style="flex:1; justify-content:center;">🧭 Navigovať</a>
        <button type="button" id="evuBtnCenterAbrp" class="evu-btn" style="flex:1; justify-content:center;">🗺️ Cieľ v ABRP</button>
        <button type="button" id="evuBtnNextSt" class="evu-btn">📍 Ďalšia</button>
      </div>

      <div class="evu-footer">
        <label style="display:flex; align-items:center; gap:5px; font-size:11px; opacity:0.85;">
          💾 Cache cien:
          <input id="evuCacheDays" type="number" min="1" max="365" value="${cacheDays}" style="width:44px; background:#0f172a; color:#fff; border:1px solid rgba(255,255,255,0.2); border-radius:4px; padding:2px 4px; font-size:11px;" />
          dní
        </label>
        <span id="evuCacheBadge" style="font-size:11px;">aktívna</span>
      </div>
    </div>
  `;

  const miniPill = document.createElement('div');
  miniPill.id = 'evUnifiedMiniPill';
  miniPill.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
      <div style="display:flex; align-items:center; gap:5px; min-width:0; flex:1; cursor:pointer;" id="evuMiniExpandClickable" title="Rozbaliť celý HUD panel">
        <span style="font-size:13px;">🚗⚡</span>
        <span id="evuMiniText" style="font-weight:700; font-size:11px; color:#38bdf8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">EV Cenník</span>
      </div>
      <div style="display:flex; align-items:center; gap:4px;">
        <button type="button" class="evu-btn" id="evuMiniBtnAbrpAuth" title="ABRP mobilná synchronizácia a prihlásenie" style="padding:2px 6px; font-size:12px;">⚡</button>
        <button type="button" class="evu-btn" id="evuMiniBtnAccounts" title="Dodávateľské účty (Tesla, E.ON, PRE...)" style="padding:2px 6px; font-size:12px;">🔐</button>
        <button type="button" class="evu-btn" id="evuMiniBtnFavs" title="Zobraziť obľúbené stanice" style="padding:2px 6px; font-size:12px;">⭐</button>
        <button type="button" class="evu-btn" id="evuMiniBtnExpand" title="Rozbaliť celý HUD panel" style="padding:2px 7px; font-size:11px; font-weight:700;">▲</button>
      </div>
    </div>
    <div class="evu-search-row" style="margin-top:2px;">
      <input type="search" class="evu-input" id="evuMiniSearchInput" placeholder="🔍 Hľadať adresu / nabíjačku..." autocomplete="off" style="padding:4px 8px; font-size:11px;" />
      <button type="button" class="evu-btn evu-btn-primary" id="evuMiniBtnSearch" style="padding:4px 8px; font-size:11px;">Hľadať</button>
    </div>
    <div id="evuMiniSearchDropdown" class="evu-dropdown" style="display:none; margin-top:2px;"></div>
    <div class="evu-chips" id="evuMiniSpeedChips" style="margin-top:2px; flex-wrap:wrap; gap:3px;">
      <button type="button" class="evu-chip active" data-speed="ALL" style="padding:2px 5px; font-size:9.5px;">Všetky</button>
      <button type="button" class="evu-chip" data-speed="AC" style="padding:2px 5px; font-size:9.5px;">AC</button>
      <button type="button" class="evu-chip" data-speed="DC_50" style="padding:2px 5px; font-size:9.5px;">do 50kW</button>
      <button type="button" class="evu-chip" data-speed="DC_100" style="padding:2px 5px; font-size:9.5px;">do 100kW</button>
      <button type="button" class="evu-chip" data-speed="DC_150" style="padding:2px 5px; font-size:9.5px;">do 150kW</button>
      <button type="button" class="evu-chip" data-speed="DC_200" style="padding:2px 5px; font-size:9.5px;">do 200kW</button>
      <button type="button" class="evu-chip" data-speed="DC_GT200" style="padding:2px 5px; font-size:9.5px;">nad 200kW</button>
      <button type="button" class="evu-chip evu-chip-unlimited" id="evuMiniFilterUnlimitedChip" data-filter="unlimited" title="Filtrovať iba stanice bez blokovacieho poplatku" style="padding:2px 5px; font-size:9.5px;">⏱️ Bez obmedzenia</button>
    </div>
    <div class="evu-chips" id="evuMiniTimeChips" style="margin-top:2px; flex-wrap:wrap; gap:3px;">
      <button type="button" class="evu-chip active" data-time="ALL" style="padding:2px 5px; font-size:9.5px;">⏱️ Všetky časy</button>
    </div>
  `;

  function mountHud() {
    if (!document.body) return false;
    if (!document.getElementById('evUnifiedHud')) {
      document.body.appendChild(hud);
    }
    if (!document.getElementById('evUnifiedMiniPill')) {
      document.body.appendChild(miniPill);
    }
    return true;
  }

  if (!mountHud()) {
    document.addEventListener('DOMContentLoaded', mountHud);
    window.addEventListener('load', mountHud);
  }

  let mountWatchdogCount = 0;
  const mountWatchdog = setInterval(() => {
    mountWatchdogCount++;
    mountHud();
    if (mountWatchdogCount > 20) clearInterval(mountWatchdog);
  }, 1000);

  // Dragging in floating mode
  let dragging = false;
  let startX = 0, startY = 0, origLeft = 0, origTop = 0;
  const dragHeader = document.getElementById('evuDragHeader');

  dragHeader.addEventListener('mousedown', (e) => {
    if (e.target.closest('button, a') || document.body.classList.contains('ev-split-mode')) return;
    dragging = true;
    const rect = hud.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    origLeft = rect.left;
    origTop = rect.top;
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    hud.style.right = 'auto';
    hud.style.left = `${Math.max(6, origLeft + (e.clientX - startX))}px`;
    hud.style.top = `${Math.max(6, origTop + (e.clientY - startY))}px`;
  });

  document.addEventListener('mouseup', () => { dragging = false; });

  // Split mode & minimize
  const btnSplit = document.getElementById('evuBtnSplit');
  if (btnSplit) {
    btnSplit.addEventListener('click', () => {
      const isSplit = document.body.classList.toggle('ev-split-mode');
      btnSplit.classList.toggle('active', isSplit);
      btnSplit.innerHTML = isSplit ? '❐' : '◫';
      btnSplit.title = isSplit ? 'Prepnúť na plávajúci režim HUD' : 'Prepnúť na rozdelenú obrazovku (Split)';
      setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    });
  }

  function expandHud() {
    hud.classList.remove('ev-hidden');
    miniPill.classList.remove('visible');
    document.body.classList.remove('ev-hud-minimized');
    setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
  }

  function minimizeHud() {
    hud.classList.add('ev-hidden');
    miniPill.classList.add('visible');
    document.body.classList.add('ev-hud-minimized');
    setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
  }

  document.getElementById('evuBtnMini')?.addEventListener('click', minimizeHud);
  document.getElementById('evuMiniBtnExpand')?.addEventListener('click', (e) => {
    e.stopPropagation();
    expandHud();
  });
  document.getElementById('evuMiniExpandClickable')?.addEventListener('click', expandHud);

  // Favorites Management & Standalone Modal Window
  const FAVORITES_STORAGE_KEY = 'ev_favorite_stations';

  function getFavoriteStations() {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveFavoriteStations(favs) {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favs));
    } catch (_) {}
  }

  function isStationFavorite(stationId) {
    if (!stationId) return false;
    const favs = getFavoriteStations();
    return favs.some(f => String(f.id) === String(stationId));
  }

  function toggleFavoriteStation(station, priceInfo) {
    if (!station || !station.id) return false;
    let favs = getFavoriteStations();
    const existsIdx = favs.findIndex(f => String(f.id) === String(station.id));
    let isNowFav = false;
    if (existsIdx >= 0) {
      favs.splice(existsIdx, 1);
      isNowFav = false;
    } else {
      favs.push({
        id: station.id,
        name: station.name || 'Nabíjacia stanica',
        operator: station.operator || station.network || priceInfo?.bestOperator || '',
        maxPowerKw: Number(station.maxPowerKw) || Number(priceInfo?.maxPowerKw) || 50,
        address: station.address || '',
        city: station.city || '',
        lat: Number(station.lat),
        lng: Number(station.lng),
        bestPricePerKwh: priceInfo?.bestPricePerKwh || station.bestPrice?.effectivePricePerKwh || null,
        currency: priceInfo?.currency || targetCurrency,
        addedAt: new Date().toISOString()
      });
      isNowFav = true;
    }
    saveFavoriteStations(favs);
    updateFavoriteButtonState();
    return isNowFav;
  }

  function updateFavoriteButtonState() {
    const btn = document.getElementById('evuBtnFavStation');
    if (!btn || !activeStation) return;
    const isFav = isStationFavorite(activeStation.id);
    btn.textContent = isFav ? '★' : '☆';
    btn.style.color = isFav ? '#f59e0b' : '#94a3b8';
    btn.setAttribute('title', isFav ? 'Odstrániť z obľúbených' : 'Uložiť do obľúbených');
  }

  function openFavoritesModal() {
    let modalOverlay = document.getElementById('evFavoritesModal');
    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.id = 'evFavoritesModal';
      modalOverlay.className = 'ev-modal-overlay';
      document.body.appendChild(modalOverlay);
    }

    function renderModalContent() {
      const favs = getFavoriteStations();
      modalOverlay.innerHTML = `
        <div class="ev-modal-content">
          <div class="ev-modal-header">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:18px;">⭐</span>
              <span style="font-weight:700; font-size:14px; color:#38bdf8;">Obľúbené nabíjacie stanice (${favs.length})</span>
            </div>
            <button type="button" class="evu-btn" id="evFavModalClose" style="padding:2px 8px; font-weight:700;">✕</button>
          </div>
          <div class="ev-modal-body">
            ${favs.length === 0 ? `
              <div style="text-align:center; padding:24px 12px; color:#94a3b8; font-size:13px;">
                Nemáte zatiaľ žiadne uložené obľúbené miesta.<br/>
                <span style="font-size:12px; opacity:0.8;">Kliknite na ikonu ⭐ pri stanici v paneli a uložte si ju pre rýchly prístup.</span>
              </div>
            ` : favs.map(f => {
              const priceText = f.bestPricePerKwh ? `${Number(f.bestPricePerKwh).toFixed(2)} ${f.currency || 'CZK'}/kWh` : '--';
              return `
                <div class="ev-fav-item" data-fav-id="${escapeHtml(String(f.id))}">
                  <div style="flex:1; min-width:0;">
                    <div style="font-weight:700; font-size:13px; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${escapeHtml(f.name)}
                    </div>
                    <div style="font-size:11px; color:#94a3b8; margin-top:2px;">
                      ${escapeHtml(f.operator || 'EÚ')} • ⚡ ${f.maxPowerKw || 50} kW • <span style="color:#38bdf8; font-weight:600;">${priceText}</span>
                    </div>
                    <div style="font-size:10.5px; color:#64748b; margin-top:2px;">
                      ${escapeHtml([f.address, f.city].filter(Boolean).join(', ') || `${f.lat.toFixed(4)}, ${f.lng.toFixed(4)}`)}
                    </div>
                  </div>
                  <div style="display:flex; gap:6px; align-items:center;">
                    <button type="button" class="evu-btn evu-btn-primary ev-btn-fav-goto" data-lat="${f.lat}" data-lng="${f.lng}" data-id="${escapeHtml(String(f.id))}" title="Zobraziť na mape">🗺️ Mapa</button>
                    <a href="https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}" target="_blank" class="evu-btn" title="Navigovať v Google Maps">🧭</a>
                    <button type="button" class="evu-btn ev-btn-fav-del" data-id="${escapeHtml(String(f.id))}" title="Odstrániť z obľúbených" style="color:#ef4444;">🗑️</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      modalOverlay.style.display = 'flex';

      document.getElementById('evFavModalClose')?.addEventListener('click', () => {
        modalOverlay.style.display = 'none';
      });

      modalOverlay.querySelectorAll('.ev-btn-fav-goto').forEach(btn => {
        btn.addEventListener('click', () => {
          const lat = Number(btn.getAttribute('data-lat'));
          const lng = Number(btn.getAttribute('data-lng'));
          const id = btn.getAttribute('data-id');
          modalOverlay.style.display = 'none';
          if (mapInstance && typeof mapInstance.flyTo === 'function') {
            mapInstance.flyTo({ center: [lng, lat], zoom: 15, essential: true });
          }
          loadInitialStations(lat, lng, id);
        });
      });

      modalOverlay.querySelectorAll('.ev-btn-fav-del').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-id');
          let current = getFavoriteStations();
          current = current.filter(x => String(x.id) !== String(id));
          saveFavoriteStations(current);
          renderModalContent();
          updateFavoriteButtonState();
        });
      });
    }

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.style.display = 'none';
    });

    renderModalContent();
  }

  // ==========================================================================
  // Application Authentication & WebAuthn / Passkeys (Face ID / Odtlačok prsta)
  // ==========================================================================
  let appAuth = { authenticated: false, requireAuth: false, user: null };

  function base64UrlToBuffer(base64url) {
    const base64 = String(base64url || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  function bufferToBase64Url(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function checkAppAuth() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        appAuth = await res.json();
      }
    } catch (_) {}
    return appAuth;
  }

  function updateAppAuthHudState() {
    const btn = document.getElementById('evuBtnAppAuth');
    if (!btn) return;
    if (appAuth.authenticated && appAuth.user) {
      btn.innerHTML = '👤';
      btn.style.color = '#38bdf8';
      btn.title = `Prihlásený používateľ: ${appAuth.user.displayName || appAuth.user.username} (${appAuth.user.role})`;
    } else if (appAuth.requireAuth) {
      btn.innerHTML = '🔒';
      btn.style.color = '#f87171';
      btn.title = 'Vyžaduje sa prihlásenie (Kliknite pre prihlásenie)';
    } else {
      btn.innerHTML = '👤';
      btn.style.color = '#94a3b8';
      btn.title = 'Prihlásenie / Používateľský účet';
    }
  }

  function openAppAuthModal(force = false) {
    let modalOverlay = document.getElementById('evAppAuthModal');
    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.id = 'evAppAuthModal';
      modalOverlay.className = 'ev-modal-overlay';
      document.body.appendChild(modalOverlay);
    }

    renderAppAuthModalContent(modalOverlay, force);
  }

  function renderAppAuthModalContent(modalOverlay, force = false) {
    modalOverlay.style.display = 'flex';

    if (appAuth.authenticated && appAuth.user) {
      modalOverlay.innerHTML = `
        <div class="ev-modal-content" style="max-width:440px;">
          <div class="ev-modal-header">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:18px;">👤</span>
              <div>
                <span style="font-weight:700; font-size:14px; color:#38bdf8;">Používateľský účet</span>
                <div style="font-size:11px; color:#94a3b8;">Správa overenia a biometrie (Face ID / Passkey)</div>
              </div>
            </div>
            <button type="button" class="evu-btn" id="evAppAuthClose" style="padding:2px 8px; font-weight:700;">✕</button>
          </div>
          <div class="ev-modal-body">
            <div style="padding:10px 14px; border-radius:8px; background:rgba(34,197,94,0.12); border:1px solid rgba(34,197,94,0.4); display:flex; justify-content:space-between; align-items:center;">
              <div>
                <div style="font-weight:800; font-size:14px; color:#4ade80;">${escapeHtml(appAuth.user.displayName || appAuth.user.username)}</div>
                <div style="font-size:11px; color:#94a3b8;">Rola: <b>${escapeHtml(appAuth.user.role)}</b> • @${escapeHtml(appAuth.user.username)}</div>
              </div>
              <span style="background:rgba(34,197,94,0.2); color:#4ade80; font-size:11px; font-weight:700; padding:2px 8px; border-radius:12px;">Prihlásený</span>
            </div>

            <!-- WebAuthn Biometric Passkeys -->
            <div style="padding:12px; border-radius:8px; background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.3);">
              <div style="font-weight:700; font-size:12px; color:#38bdf8; margin-bottom:4px;">🛡️ Face ID / Odtlačok prsta (Passkeys)</div>
              <div style="font-size:11px; color:#94a3b8; margin-bottom:8px;">
                Aktivujte si biometrické prihlasovanie bez zadávania hesla pre iPhone (Face ID), Android (Odtlačok prsta) alebo Mac/PC.
              </div>
              <button type="button" id="evBtnRegisterHudPasskey" class="evu-btn evu-btn-primary" style="width:100%; padding:8px; font-size:12px; font-weight:700;">
                ➕ Pridať toto zariadenie (Face ID / Odtlačok)
              </button>
              <div id="evHudPasskeyNotice" style="display:none; margin-top:8px; font-size:11px; color:#4ade80;"></div>
            </div>

            <div style="display:flex; gap:8px; margin-top:4px;">
              <a href="/settings" class="evu-btn" style="flex:1; text-align:center; padding:8px; text-decoration:none; color:#f8fafc; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); border-radius:6px; font-size:11px;">
                ⚙️ Podrobné nastavenia
              </a>
              <button type="button" id="evBtnHudLogout" class="evu-btn" style="flex:1; padding:8px; color:#f87171; background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3); border-radius:6px; font-size:11px; font-weight:700;">
                🚪 Odhlásiť sa
              </button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('evAppAuthClose')?.addEventListener('click', () => {
        modalOverlay.style.display = 'none';
      });

      document.getElementById('evBtnHudLogout')?.addEventListener('click', async () => {
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
        } catch (_) {}
        appAuth = { authenticated: false, requireAuth: appAuth.requireAuth, user: null };
        updateAppAuthHudState();
        if (appAuth.requireAuth) {
          renderAppAuthModalContent(modalOverlay, true);
        } else {
          modalOverlay.style.display = 'none';
        }
      });

      document.getElementById('evBtnRegisterHudPasskey')?.addEventListener('click', async () => {
        const noticeEl = document.getElementById('evHudPasskeyNotice');
        if (!window.PublicKeyCredential) {
          alert('Váš prehliadač nepodporuje WebAuthn / Passkeys.');
          return;
        }
        if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
          alert('WebAuthn (Face ID / Odtlačok) vyžaduje zabezpečené HTTPS spojenie.');
          return;
        }

        try {
          const optRes = await fetch('/api/auth/webauthn/register/options', { method: 'POST' });
          const options = await optRes.json();
          if (!optRes.ok) throw new Error(options.error || 'Nepodarilo sa získať výzvu');

          options.challenge = base64UrlToBuffer(options.challenge);
          options.user.id = base64UrlToBuffer(options.user.id);
          if (Array.isArray(options.excludeCredentials)) {
            options.excludeCredentials.forEach((c) => { c.id = base64UrlToBuffer(c.id); });
          }

          const cred = await navigator.credentials.create({ publicKey: options });
          if (!cred) throw new Error('Registrácia bola zrušená používateľom');

          const clientDeviceName = /iPhone|iPad/i.test(navigator.userAgent)
            ? 'Apple iPhone / iPad (Face ID)'
            : (/Macintosh/i.test(navigator.userAgent)
              ? 'Apple Mac (Touch ID)'
              : (/Android/i.test(navigator.userAgent)
                ? 'Android smartfón (Odtlačok prsta)'
                : 'Počítač (Windows Hello / Kľúč)'));

          const payload = {
            deviceName: clientDeviceName,
            response: {
              id: cred.id,
              rawId: bufferToBase64Url(cred.rawId),
              type: cred.type,
              clientDataJSON: bufferToBase64Url(cred.response.clientDataJSON),
              attestationObject: bufferToBase64Url(cred.response.attestationObject)
            }
          };

          const verifyRes = await fetch('/api/auth/webauthn/register/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) throw new Error(verifyData.error || 'Overenie registrácie zlyhalo');

          if (noticeEl) {
            noticeEl.style.display = 'block';
            noticeEl.textContent = `🎉 ${clientDeviceName} bol úspešne pridaný! Odteraz sa môžete prihlasovať biometricky.`;
          }
        } catch (err) {
          if (err.name !== 'NotAllowedError') alert('Chyba: ' + err.message);
        }
      });

    } else {
      modalOverlay.innerHTML = `
        <div class="ev-modal-content" style="max-width:400px;">
          <div class="ev-modal-header">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:18px;">🔐</span>
              <div>
                <span style="font-weight:700; font-size:14px; color:#38bdf8;">Prihlásenie (Charging EV Cars)</span>
                <div style="font-size:11px; color:#94a3b8;">${force ? 'Táto inštalácia vyžaduje overenie identity' : 'Zadajte prihlasovacie údaje'}</div>
              </div>
            </div>
            ${!force ? '<button type="button" class="evu-btn" id="evAppAuthClose" style="padding:2px 8px; font-weight:700;">✕</button>' : ''}
          </div>
          <div class="ev-modal-body">
            <button type="button" id="evBtnHudWebAuthnLogin" class="evu-btn evu-btn-primary" style="width:100%; padding:10px; font-size:12px; font-weight:700; background:#0284c7; display:flex; align-items:center; justify-content:center; gap:8px;">
              <span>🛡️</span> Prihlásiť sa cez Face ID / Odtlačok prsta
            </button>

            <div style="display:flex; align-items:center; margin:8px 0; color:#64748b; font-size:11px;">
              <div style="flex:1; height:1px; background:#334155;"></div>
              <span style="padding:0 8px;">alebo heslom</span>
              <div style="flex:1; height:1px; background:#334155;"></div>
            </div>

            <form id="evHudLoginForm" style="display:flex; flex-direction:column; gap:8px;">
              <div>
                <label style="font-size:11px; color:#94a3b8; font-weight:600;">Používateľské meno</label>
                <input type="text" id="evHudLoginUsername" class="evu-input" value="admin" required style="width:100%; margin-top:2px;" />
              </div>
              <div>
                <label style="font-size:11px; color:#94a3b8; font-weight:600;">Heslo</label>
                <input type="password" id="evHudLoginPassword" class="evu-input" placeholder="Zadajte heslo..." required style="width:100%; margin-top:2px;" />
              </div>
              <div id="evHudLoginError" style="display:none; color:#f87171; font-size:11px; font-weight:600; padding:2px 0;"></div>
              <button type="submit" id="evBtnHudLoginSubmit" class="evu-btn evu-btn-primary" style="width:100%; padding:8px; font-size:12px; font-weight:700; margin-top:4px;">
                Prihlásiť sa
              </button>
            </form>
          </div>
        </div>
      `;

      if (!force) {
        document.getElementById('evAppAuthClose')?.addEventListener('click', () => {
          modalOverlay.style.display = 'none';
        });
      }

      // Password Login
      document.getElementById('evHudLoginForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('evHudLoginUsername').value.trim();
        const password = document.getElementById('evHudLoginPassword').value;
        const errEl = document.getElementById('evHudLoginError');
        const submitBtn = document.getElementById('evBtnHudLoginSubmit');

        if (errEl) errEl.style.display = 'none';
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '⏳ Overujem...'; }

        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Nesprávne prihlasovacie meno alebo heslo');

          appAuth = { authenticated: true, requireAuth: appAuth.requireAuth, user: data.user };
          updateAppAuthHudState();
          modalOverlay.style.display = 'none';

          const c = (window.__ABRP_MAP_INSTANCE__ && typeof window.__ABRP_MAP_INSTANCE__.getCenter === 'function')
            ? window.__ABRP_MAP_INSTANCE__.getCenter()
            : { lat: 50.0755, lng: 14.4378 };
          loadInitialStations(c.lat, c.lng);
        } catch (err) {
          if (errEl) {
            errEl.style.display = 'block';
            errEl.textContent = '❌ ' + err.message;
          }
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Prihlásiť sa'; }
        }
      });

      // WebAuthn Biometric Login
      document.getElementById('evBtnHudWebAuthnLogin')?.addEventListener('click', async () => {
        const errEl = document.getElementById('evHudLoginError');
        if (!window.PublicKeyCredential) {
          alert('Váš prehliadač nepodporuje WebAuthn / Passkeys.');
          return;
        }
        if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
          alert('WebAuthn (Face ID / Odtlačok) vyžaduje zabezpečené HTTPS spojenie.');
          return;
        }

        try {
          const optRes = await fetch('/api/auth/webauthn/login/options', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          const options = await optRes.json();
          if (!optRes.ok) throw new Error(options.error || 'Nepodarilo sa získať prihlasovaciu výzvu');

          options.challenge = base64UrlToBuffer(options.challenge);
          if (Array.isArray(options.allowCredentials) && options.allowCredentials.length > 0) {
            options.allowCredentials.forEach((c) => { c.id = base64UrlToBuffer(c.id); });
          } else {
            delete options.allowCredentials;
          }

          const assertion = await navigator.credentials.get({ publicKey: options });
          if (!assertion) throw new Error('Prihlásenie bolo zrušené používateľom');

          const payload = {
            response: {
              id: assertion.id,
              rawId: bufferToBase64Url(assertion.rawId),
              type: assertion.type,
              clientDataJSON: bufferToBase64Url(assertion.response.clientDataJSON),
              authenticatorData: bufferToBase64Url(assertion.response.authenticatorData),
              signature: bufferToBase64Url(assertion.response.signature),
              userHandle: assertion.response.userHandle ? bufferToBase64Url(assertion.response.userHandle) : null
            }
          };

          const verifyRes = await fetch('/api/auth/webauthn/login/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) throw new Error(verifyData.error || 'Biometrické overenie zlyhalo');

          appAuth = { authenticated: true, requireAuth: appAuth.requireAuth, user: verifyData.user };
          updateAppAuthHudState();
          modalOverlay.style.display = 'none';

          const c = (window.__ABRP_MAP_INSTANCE__ && typeof window.__ABRP_MAP_INSTANCE__.getCenter === 'function')
            ? window.__ABRP_MAP_INSTANCE__.getCenter()
            : { lat: 50.0755, lng: 14.4378 };
          loadInitialStations(c.lat, c.lng);
        } catch (err) {
          if (err.name !== 'NotAllowedError' && errEl) {
            errEl.style.display = 'block';
            errEl.textContent = '❌ ' + err.message;
          }
        }
      });
    }
  }

  function openProviderAccountsModal() {
    let modalOverlay = document.getElementById('evProviderAccountsModal');
    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.id = 'evProviderAccountsModal';
      modalOverlay.className = 'ev-modal-overlay';
      document.body.appendChild(modalOverlay);
    }

    async function loadAndRenderContent() {
      modalOverlay.innerHTML = `
        <div class="ev-modal-content ev-modal-large">
          <div class="ev-modal-header">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:18px;">🔐</span>
              <div>
                <span style="font-weight:700; font-size:14px; color:#38bdf8;">Dodávateľské účty a Tesla prihlásenie</span>
                <div style="font-size:11px; color:#94a3b8;">Oficiálne prihlásenie k dodávateľom (Tesla, E.ON, PRE, ČEZ, Lidl, ÖAMTC, ZSE, EnBW)</div>
              </div>
            </div>
            <button type="button" class="evu-btn" id="evProvModalClose" style="padding:2px 8px; font-weight:700;">✕</button>
          </div>
          <div class="ev-modal-body" id="evProvModalBody">
            <div style="text-align:center; padding:20px; color:#94a3b8;">⏳ Načítavam účty dodávateľov...</div>
          </div>
        </div>
      `;

      modalOverlay.style.display = 'flex';
      document.getElementById('evProvModalClose')?.addEventListener('click', () => {
        modalOverlay.style.display = 'none';
      });

      const body = document.getElementById('evProvModalBody');
      try {
        const res = await fetch('/api/provider-accounts');
        const data = await res.json();
        if (!data.ok || !Array.isArray(data.providers)) {
          body.innerHTML = `<div style="color:#ef4444; padding:16px; text-align:center;">Nepodarilo sa načítať účty.</div>`;
          return;
        }

        if (Array.isArray(data.providerErrors)) {
          activeProviderErrors = data.providerErrors;
          renderProviderWarningBanner(activeProviderErrors);
        }

        const topErrorNotice = Array.isArray(data.providerErrors) && data.providerErrors.length > 0 ? `
          <div style="background:rgba(239, 68, 68, 0.15); border:1px solid rgba(239, 68, 68, 0.4); border-radius:8px; padding:8px 12px; margin-bottom:12px; font-size:11px; color:#fca5a5;">
            ⚠️ <b>Upozornenie:</b> Ceny z niektorých aplikácií sa nepodarilo stiahnuť online (${data.providerErrors.map(e => escapeHtml(e.providerName || e.providerId)).join(', ')}). Pre tieto stanice sa používajú záložné tarify.
          </div>
        ` : '';

        body.innerHTML = topErrorNotice + data.providers.map(p => {
          const isConn = Boolean(p.connected);
          const hasError = Boolean(p.syncFailed || p.lastError);
          const tariffs = Array.isArray(p.availableTariffs) ? p.availableTariffs : [];
          const tariffOptions = tariffs.map(t =>
            `<option value="${escapeHtml(t.id)}" ${t.id === p.tariffId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`
          ).join('');

          return `
            <div class="ev-prov-card ${isConn ? 'connected' : ''} ${hasError ? 'has-error' : ''}" data-provider-id="${escapeHtml(p.id)}" style="${hasError ? 'border:1px solid rgba(239, 68, 68, 0.6);' : ''}">
              <div class="ev-prov-header">
                <div class="ev-prov-title">
                  <span>${escapeHtml(p.icon || '⚡')}</span>
                  <div>
                    <div>${escapeHtml(p.name)}</div>
                    <div style="font-size:10px; color:#94a3b8; font-weight:400;">${escapeHtml(p.provider)}</div>
                  </div>
                </div>
                <span class="ev-prov-badge ${hasError ? 'has-error' : (isConn ? 'connected' : 'disconnected')}" style="${hasError ? 'color:#ef4444; border-color:rgba(239, 68, 68, 0.5); background:rgba(239, 68, 68, 0.12);' : ''}">
                  ${hasError ? '⚠️ Chyba sťahovania cien' : (isConn ? `🟢 Prihlásený (${escapeHtml(p.username || 'Účet')})` : '⚪ Nepripojené')}
                </span>
              </div>

              <div style="font-size:11px; color:#94a3b8;">${escapeHtml(p.description || '')}</div>

              <form class="ev-prov-form" data-provider-id="${escapeHtml(p.id)}" style="display:flex; flex-direction:column; gap:6px;">
                <div class="ev-prov-grid">
                  <div class="ev-prov-field">
                    <label class="ev-prov-label">Tarifa</label>
                    <select class="ev-prov-select prov-tariff-select">
                      ${tariffOptions}
                    </select>
                  </div>
                  <div class="ev-prov-field">
                    <label class="ev-prov-label">Email / Používateľské meno</label>
                    <input type="text" class="ev-prov-input prov-username-input" value="${escapeHtml(p.username || '')}" placeholder="ucet@domena.cz" />
                  </div>
                  <div class="ev-prov-field">
                    <label class="ev-prov-label">Heslo</label>
                    <input type="password" class="ev-prov-input prov-password-input" placeholder="••••••••" autocomplete="new-password" />
                  </div>
                  <div class="ev-prov-field">
                    <label class="ev-prov-label">Zľava / kupón (%)</label>
                    <input type="number" class="ev-prov-input prov-discount-input" min="0" max="100" value="${Number(p.discountPercent) || 0}" />
                  </div>
                </div>

                ${p.id === 'tesla_supercharger' ? `
                  <div style="background:rgba(56, 189, 248, 0.08); border:1px solid rgba(56, 189, 248, 0.25); border-radius:6px; padding:8px; margin-top:4px;">
                    <div style="font-weight:700; font-size:11.5px; color:#38bdf8; margin-bottom:4px;">⚡ Priamy vstup Tesla API Access & Refresh Token:</div>
                    <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:4px;">
                      <div>
                        <label style="font-size:10px; color:#94a3b8; display:block; margin-bottom:2px;">🔑 <b>Access Token</b> (Bearer ey...):</label>
                        <input type="password" class="ev-prov-input prov-token-input" placeholder="${p.hasToken ? 'Uložený Access Token (' + escapeHtml(p.maskedToken) + ')' : 'Vložte Access Token'}" style="width:100%; box-sizing:border-box;" />
                      </div>
                      <div>
                        <label style="font-size:10px; color:#94a3b8; display:block; margin-bottom:2px;">🔄 <b>Refresh Token</b> (pre automatickú trvalú obnovu):</label>
                        <input type="password" class="ev-prov-input prov-refresh-token-input" placeholder="${p.hasRefreshToken ? 'Uložený Refresh Token (' + escapeHtml(p.maskedRefreshToken) + ')' : 'Vložte Refresh Token'}" style="width:100%; box-sizing:border-box;" />
                      </div>
                    </div>
                    <div style="font-size:10px; color:#94a3b8; line-height:1.35; margin-top:2px;">
                      <b>Tip:</b> Aplikácie ako <b>Auth app for Tesla</b> alebo <b>TeslaMate Auth</b> vygenerujú naraz <b>Access Token</b> aj <b>Refresh Token</b>. Ak vyplníte oba, systém použije Access Token a po jeho expirácii ho automaticky obnoví cez Refresh Token!
                    </div>
                  </div>

                  <details style="font-size:10.5px; color:#94a3b8; cursor:pointer; margin-top:6px;">
                    <summary style="font-weight:600; color:#f87171;">🛠️ Oficiálne Tesla Developer Fleet API (OAuth 2.0 PKCE)</summary>
                    <div style="background:rgba(232, 33, 39, 0.06); border:1px solid rgba(232, 33, 39, 0.2); border-radius:6px; padding:8px; margin-top:4px;">
                      <div style="font-size:10px; color:#94a3b8; margin-bottom:6px; line-height:1.35;">
                        ℹ️ <b>Upozornenie:</b> Tesla od roku 2024 zakázala generický prístup cez <code>ownerapi</code> (hlási <i>redirect_uri not registered</i>). Ak máte vlastnú aplikáciu na <a href="https://developer.tesla.com" target="_blank" style="color:#38bdf8;">developer.tesla.com</a>, zadajte vaše Client ID nižšie:
                      </div>
                      <div style="display:flex; gap:6px; margin-bottom:6px;">
                        <input type="text" class="ev-prov-input tesla-custom-client-id" placeholder="Vaše vlastné Client ID z developer.tesla.com (voliteľné)" style="flex:1; font-size:11px;" />
                      </div>
                      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                        <button type="button" class="evu-btn btn-tesla-start-oauth" style="background:#e82127; color:#fff; border:none; padding:4px 8px; font-size:11px; font-weight:600; cursor:pointer;">
                          1. Otvoriť prihlásenie Tesla
                        </button>
                        <input type="text" class="ev-prov-input tesla-auth-code-input" placeholder="2. Vložte návratovú URL po prihlásení..." style="flex:1; min-width:180px; font-size:11px;" />
                        <button type="button" class="evu-btn evu-btn-primary btn-tesla-exchange-code" style="padding:4px 8px; font-size:11px; cursor:pointer;">
                          Overiť kód
                        </button>
                      </div>
                    </div>
                  </details>
                ` : `
                  <details style="font-size:10.5px; color:#94a3b8; cursor:pointer;">
                    <summary>Pokročilé: Priamy API Session Token / Bearer Token</summary>
                    <div style="margin-top:4px;">
                      <input type="password" class="ev-prov-input prov-token-input" placeholder="${p.hasToken ? 'Uložený token (' + escapeHtml(p.maskedToken) + ')' : 'Bearer token / Session ID'}" style="width:100%; box-sizing:border-box;" />
                    </div>
                  </details>
                `}

                ${p.syncFailed || p.lastError ? `
                  <div style="font-size:11px; color:#fca5a5; padding:4px 8px; background:rgba(239, 68, 68, 0.15); border:1px solid rgba(239, 68, 68, 0.35); border-radius:4px; margin-top:2px;">
                    ⚠️ <b>Chyba sťahovania cien:</b> ${escapeHtml(p.lastError || p.statusMessage || 'Nepodarilo sa spojiť so serverom poskytovateľa')}
                  </div>
                ` : (p.statusMessage ? `<div style="font-size:11px; color:#38bdf8; padding:3px 6px; background:rgba(56, 189, 248, 0.08); border-radius:4px;">ℹ️ ${escapeHtml(p.statusMessage)}</div>` : '')}

                <div class="ev-prov-actions">
                  <button type="button" class="evu-btn btn-provider-reset-cache" data-provider-id="${escapeHtml(p.id)}" title="Vymaže všetky uložené ceny z vyrovnávacej pamäte, napr. pri zmene cien dodávateľa" style="font-size:11px; padding:3px 8px; cursor:pointer;">
                    🧹 Resetovať ceny
                  </button>
                  ${isConn ? `
                    <button type="button" class="evu-btn btn-provider-logout" data-provider-id="${escapeHtml(p.id)}" style="color:#ef4444; border-color:rgba(239, 68, 68, 0.4); font-size:11px; padding:3px 8px; cursor:pointer;">
                      🚪 Odhlásiť
                    </button>
                  ` : ''}
                  <button type="submit" class="evu-btn evu-btn-primary btn-provider-save" style="font-size:11px; padding:3px 10px; cursor:pointer;">
                    💾 ${isConn ? 'Uložiť zmeny' : 'Prihlásiť sa / Aktivovať'}
                  </button>
                </div>
              </form>
            </div>
          `;
        }).join('');

        // Wire handlers
        body.querySelectorAll('.ev-prov-form').forEach(form => {
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const provId = form.getAttribute('data-provider-id');
            const tariffId = form.querySelector('.prov-tariff-select')?.value;
            const username = form.querySelector('.prov-username-input')?.value;
            const password = form.querySelector('.prov-password-input')?.value;
            const discountPercent = Number(form.querySelector('.prov-discount-input')?.value) || 0;
            const token = form.querySelector('.prov-token-input')?.value;
            const refreshToken = form.querySelector('.prov-refresh-token-input')?.value;

            try {
              const loginRes = await fetch('/api/provider-accounts/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ providerId: provId, tariffId, username, password, token, refreshToken, discountPercent })
              });
              const loginData = await loginRes.json();
              if (!loginRes.ok) throw new Error(loginData.error || 'Prihlásenie zlyhalo');
              await loadAndRenderContent();
              if (activeStation && typeof updateStationPricingUI === 'function') updateStationPricingUI();
              if (typeof debouncedRefreshMapPriceTags === 'function') debouncedRefreshMapPriceTags();
            } catch (err) {
              alert('Chyba: ' + err.message);
            }
          });
        });

        body.querySelectorAll('.btn-tesla-start-oauth').forEach(btn => {
          btn.addEventListener('click', async () => {
            try {
              const card = btn.closest('.ev-prov-card');
              const customClientId = card?.querySelector('.tesla-custom-client-id')?.value?.trim();
              const url = customClientId ? `/api/tesla/oauth-helper?clientId=${encodeURIComponent(customClientId)}` : '/api/tesla/oauth-helper';
              const res = await fetch(url);
              const tData = await res.json();
              if (!res.ok || !tData.authUrl) throw new Error(tData.error || 'Chyba Tesla OAuth URL');
              sessionStorage.setItem('tesla_pkce_verifier', tData.codeVerifier);
              sessionStorage.setItem('tesla_pkce_client_id', customClientId || '');
              window.open(tData.authUrl, '_blank');
            } catch (err) {
              alert('Chyba: ' + err.message);
            }
          });
        });

        body.querySelectorAll('.btn-tesla-exchange-code').forEach(btn => {
          btn.addEventListener('click', async () => {
            const card = btn.closest('.ev-prov-card');
            const codeInput = card?.querySelector('.tesla-auth-code-input');
            const code = codeInput?.value?.trim();
            if (!code) {
              alert('Vložte skopírovanú URL adresu alebo autorizačný kód z prehliadača.');
              return;
            }
            const codeVerifier = sessionStorage.getItem('tesla_pkce_verifier') || '';
            const clientId = sessionStorage.getItem('tesla_pkce_client_id') || undefined;
            try {
              const res = await fetch('/api/tesla/exchange-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, codeVerifier, clientId })
              });
              const resData = await res.json();
              if (!res.ok || !resData.ok) throw new Error(resData.error || 'Overenie kódu Tesla zlyhalo');
              await loadAndRenderContent();
              if (activeStation && typeof updateStationPricingUI === 'function') updateStationPricingUI();
              if (typeof debouncedRefreshMapPriceTags === 'function') debouncedRefreshMapPriceTags();
            } catch (err) {
              alert('Chyba: ' + err.message);
            }
          });
        });

        body.querySelectorAll('.btn-provider-reset-cache').forEach(btn => {
          btn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const provId = btn.getAttribute('data-provider-id');
            const oldHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '⏳ Mažem ceny...';
            try {
              const res = await fetch('/api/provider-accounts/reset-cache', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ providerId: provId })
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || 'Chyba pri mazaní cien');

              try {
                localStorage.removeItem('ev_station_price_cache');
              } catch (_) {}

              btn.innerHTML = '✅ Ceny vymazané!';
              setTimeout(() => { btn.innerHTML = oldHtml; btn.disabled = false; }, 1800);

              if (Array.isArray(data.providerErrors)) {
                activeProviderErrors = data.providerErrors;
                renderProviderWarningBanner(activeProviderErrors);
              }

              if (activeStation && typeof updateStationPricingUI === 'function') updateStationPricingUI();
              if (typeof debouncedRefreshMapPriceTags === 'function') debouncedRefreshMapPriceTags();
            } catch (err) {
              btn.innerHTML = '❌ Chyba';
              setTimeout(() => { btn.innerHTML = oldHtml; btn.disabled = false; }, 2000);
              alert('Chyba pri mazaní uložených cien: ' + err.message);
            }
          });
        });

        body.querySelectorAll('.btn-provider-logout').forEach(btn => {
          btn.addEventListener('click', async () => {
            const provId = btn.getAttribute('data-provider-id');
            if (!confirm(`Naozaj chcete odhlásiť účet ${provId}?`)) return;
            try {
              await fetch('/api/provider-accounts/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ providerId: provId })
              });
              await loadAndRenderContent();
              if (activeStation && typeof updateStationPricingUI === 'function') updateStationPricingUI();
              if (typeof debouncedRefreshMapPriceTags === 'function') debouncedRefreshMapPriceTags();
            } catch (err) {
              alert('Chyba: ' + err.message);
            }
          });
        });

      } catch (err) {
        body.innerHTML = `<div style="color:#ef4444; padding:16px; text-align:center;">Chyba: ${escapeHtml(err.message)}</div>`;
      }
    }

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.style.display = 'none';
    });

    loadAndRenderContent();
  }

  document.getElementById('evuBtnAppAuth')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openAppAuthModal(false);
  });
  document.getElementById('evuMiniBtnAccounts')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openProviderAccountsModal();
  });
  document.getElementById('evuBtnOpenProviderAccounts')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openProviderAccountsModal();
  });
  document.getElementById('evuBtnOpenFavorites')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openFavoritesModal();
  });
  document.getElementById('evuBtnFavStation')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (activeStation) toggleFavoriteStation(activeStation, activePriceInfo);
  });

  // Primary mode: Split mode enabled
  document.body.classList.add('ev-split-mode');
  if (btnSplit) btnSplit.textContent = '◫ Plávajúci';

  // Primary boot state: minimized in top-right corner
  hud.classList.add('ev-hidden');
  miniPill.classList.add('visible');
  document.body.classList.add('ev-hud-minimized');

  function openAbrpAuthSyncModal() {
    let modalOverlay = document.getElementById('evAbrpAuthSyncModal');
    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.id = 'evAbrpAuthSyncModal';
      modalOverlay.className = 'ev-modal-overlay';
      document.body.appendChild(modalOverlay);
    }

    async function loadAndRenderContent() {
      modalOverlay.innerHTML = `
        <div class="ev-modal-content" style="max-width:480px;">
          <div class="ev-modal-header">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:20px;">⚡</span>
              <div>
                <span style="font-weight:700; font-size:14px; color:#38bdf8;">ABRP Prihlásenie & Mobilná synchronizácia</span>
                <div style="font-size:11px; color:#94a3b8;">Prihlásenie na mobile bez obmedzení bookmarkletov a popupov</div>
              </div>
            </div>
            <button type="button" class="evu-btn" id="evAbrpModalClose" style="padding:2px 8px; font-weight:700;">✕</button>
          </div>
          <div class="ev-modal-body" id="evAbrpModalBody">
            <div style="text-align:center; padding:20px; color:#94a3b8;">⏳ Načítavam stav ABRP účtu...</div>
          </div>
        </div>
      `;

      modalOverlay.style.display = 'flex';
      document.getElementById('evAbrpModalClose')?.addEventListener('click', () => {
        modalOverlay.style.display = 'none';
      });

      const body = document.getElementById('evAbrpModalBody');
      try {
        const res = await fetch('/api/abrp/auth');
        const authData = await res.json();
        const isServerAuth = Boolean(authData.authenticated);
        const serverUser = authData.user?.name || authData.user?.email || 'Neznámy používateľ';
        const serverVeh = authData.vehicle?.name || 'Tesla Model 3 LFP';

        body.innerHTML = `
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div style="background:rgba(56, 189, 248, 0.08); border:1px solid rgba(56, 189, 248, 0.25); border-radius:8px; padding:12px;">
              <div style="font-size:12px; font-weight:700; color:#38bdf8; margin-bottom:4px;">🌐 Stav ABRP účtu na serveri</div>
              <div style="font-size:11.5px; color:#e2e8f0; line-height:1.4;">
                ${isServerAuth
                  ? `✅ <b>Overený účet:</b> ${escapeHtml(serverUser)}<br/>🚗 <b>Vozidlo:</b> ${escapeHtml(serverVeh)}`
                  : `⚠️ Na serveri zatiaľ nie je uložená overená relácia.`
                }
              </div>
              <div style="font-size:10.5px; color:#94a3b8; margin-top:4px;">
                Tento profil obsahuje vaše trasy, vozidlo a overené nastavenia z ABRP.
              </div>
            </div>

            <div style="background:rgba(30, 41, 59, 0.7); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:12px;">
              <div style="font-size:12px; font-weight:700; color:#f1f5f9; margin-bottom:6px;">📱 1-Klik Synchronizácia do mobilu</div>
              <p style="font-size:11px; color:#94a3b8; margin:0 0 10px 0; line-height:1.4;">
                Mobilné prehliadače (iOS Safari, Chrome) blokujú bookmarklety v záložkách. Kliknutím na tlačidlo nižšie sa overená relácia okamžite zosynchronizuje priamo do vášho mobilného prehliadača bez potreby zadávať heslá.
              </p>
              <button type="button" class="evu-btn evu-btn-primary" id="btnSyncAbrpNow" style="width:100%; justify-content:center; padding:9px 12px; font-size:12px; font-weight:700;">
                ⚡ Synchronizovať ABRP účet do tohto zariadenia
              </button>
              <div id="syncAbrpStatus" style="font-size:11px; margin-top:6px; display:none; text-align:center;"></div>
            </div>

            <details style="background:rgba(15, 23, 42, 0.6); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:8px 12px; font-size:11.5px;">
              <summary style="cursor:pointer; color:#38bdf8; font-weight:600;">🔑 Priame prihlásenie cez heslo ABRP</summary>
              <form id="abrpDirectLoginForm" style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">
                <div>
                  <label style="font-size:10px; color:#94a3b8; display:block; margin-bottom:2px;">Email k ABRP účtu:</label>
                  <input type="email" id="abrpDirectUsername" class="evu-input" style="width:100%; box-sizing:border-box;" placeholder="meno@domena.sk" value="${isServerAuth ? escapeHtml(authData.user?.email || '') : ''}" required />
                </div>
                <div>
                  <label style="font-size:10px; color:#94a3b8; display:block; margin-bottom:2px;">Heslo k ABRP účtu:</label>
                  <input type="password" id="abrpDirectPassword" class="evu-input" style="width:100%; box-sizing:border-box;" placeholder="••••••••" required />
                </div>
                <button type="submit" class="evu-btn" id="btnDirectLoginSubmit" style="justify-content:center; background:#0284c7; color:#fff; font-weight:600; padding:6px 12px;">
                  Prihlásiť sa a uložiť reláciu
                </button>
                <div id="directLoginStatus" style="font-size:11px; display:none; text-align:center;"></div>
              </form>
            </details>

            <details style="background:rgba(15, 23, 42, 0.6); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:8px 12px; font-size:11.5px;">
              <summary style="cursor:pointer; color:#94a3b8;">📋 Manuálny import tokenu / relácie</summary>
              <form id="abrpTokenImportForm" style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">
                <div>
                  <label style="font-size:10px; color:#94a3b8; display:block; margin-bottom:2px;">Vložte id_token alebo session JSON:</label>
                  <textarea id="abrpTokenInput" class="evu-input" rows="3" style="width:100%; box-sizing:border-box; font-family:monospace; font-size:10px;" placeholder="ey... alebo { 'token': ... }"></textarea>
                </div>
                <button type="submit" class="evu-btn" style="justify-content:center; padding:6px 12px;">
                  Uložiť importovaný token
                </button>
                <div id="tokenImportStatus" style="font-size:11px; display:none; text-align:center;"></div>
              </form>
            </details>
          </div>
        `;

        // Wire 1-Click Sync Button
        document.getElementById('btnSyncAbrpNow')?.addEventListener('click', async () => {
          const btn = document.getElementById('btnSyncAbrpNow');
          const statusEl = document.getElementById('syncAbrpStatus');
          if (btn) btn.disabled = true;
          if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.style.color = '#38bdf8';
            statusEl.textContent = '⏳ Prebieha synchronizácia so serverom...';
          }

          try {
            const syncRes = await fetch('/api/abrp/auth/sync', { method: 'POST' });
            const syncData = await syncRes.json();
            if (!syncRes.ok || !syncData.ok || !syncData.session) {
              throw new Error(syncData.error || 'Server neposkytol platnú reláciu ABRP.');
            }

            const session = syncData.session;
            try {
              localStorage.setItem('abrp.auth.session', JSON.stringify(session));
              if (session.idToken) localStorage.setItem('abrp_id_token', session.idToken);
              if (session.user) localStorage.setItem('abrp_user', JSON.stringify(session.user));
            } catch (_) {}

            window.dispatchEvent(new CustomEvent('ev-abrp-session-loaded', { detail: { result: session } }));
            markUserVerified(session.user, session.vehicles);

            if (statusEl) {
              statusEl.style.color = '#4ade80';
              statusEl.innerHTML = '✅ <b>Úspešne zosynchronizované!</b> ABRP účet je aktívny.';
            }

            setTimeout(() => {
              modalOverlay.style.display = 'none';
            }, 1200);
          } catch (err) {
            if (statusEl) {
              statusEl.style.color = '#ef4444';
              statusEl.textContent = '❌ ' + err.message;
            }
          } finally {
            if (btn) btn.disabled = false;
          }
        });

        // Wire Direct Login Form
        document.getElementById('abrpDirectLoginForm')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = document.getElementById('btnDirectLoginSubmit');
          const statusEl = document.getElementById('directLoginStatus');
          const username = document.getElementById('abrpDirectUsername')?.value?.trim();
          const password = document.getElementById('abrpDirectPassword')?.value;
          if (!username || !password) return;

          if (btn) btn.disabled = true;
          if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.style.color = '#38bdf8';
            statusEl.textContent = '⏳ Prihlasujem k ABRP serverom...';
          }

          try {
            const lRes = await fetch('/api/abrp/auth/login-direct', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username, password })
            });
            const lData = await lRes.json();
            if (!lRes.ok || !lData.ok || !lData.session) {
              throw new Error(lData.error || 'Prihlásenie zlyhalo. Skontrolujte heslo.');
            }

            const session = lData.session;
            try {
              localStorage.setItem('abrp.auth.session', JSON.stringify(session));
            } catch (_) {}
            window.dispatchEvent(new CustomEvent('ev-abrp-session-loaded', { detail: { result: session } }));
            markUserVerified(session.user, session.vehicles);

            if (statusEl) {
              statusEl.style.color = '#4ade80';
              statusEl.innerHTML = '✅ <b>Prihlásenie úspešné!</b> Relácia bola uložená.';
            }

            setTimeout(() => {
              modalOverlay.style.display = 'none';
            }, 1200);
          } catch (err) {
            if (statusEl) {
              statusEl.style.color = '#ef4444';
              statusEl.textContent = '❌ ' + err.message;
            }
          } finally {
            if (btn) btn.disabled = false;
          }
        });

        // Wire Token Import Form
        document.getElementById('abrpTokenImportForm')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const statusEl = document.getElementById('tokenImportStatus');
          const tokenInput = document.getElementById('abrpTokenInput')?.value?.trim();
          if (!tokenInput) return;

          if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.style.color = '#38bdf8';
            statusEl.textContent = '⏳ Overujem token...';
          }

          try {
            const iRes = await fetch('/api/abrp/auth/import', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ token: tokenInput })
            });
            const iData = await iRes.json();
            if (!iRes.ok || !iData.ok || !iData.session) {
              throw new Error(iData.error || 'Neplatný token.');
            }

            const session = iData.session;
            try {
              localStorage.setItem('abrp.auth.session', JSON.stringify(session));
            } catch (_) {}
            window.dispatchEvent(new CustomEvent('ev-abrp-session-loaded', { detail: { result: session } }));
            markUserVerified(session.user, session.vehicles);

            if (statusEl) {
              statusEl.style.color = '#4ade80';
              statusEl.innerHTML = '✅ <b>Token úspešne importovaný!</b>';
            }

            setTimeout(() => {
              modalOverlay.style.display = 'none';
            }, 1200);
          } catch (err) {
            if (statusEl) {
              statusEl.style.color = '#ef4444';
              statusEl.textContent = '❌ ' + err.message;
            }
          }
        });

      } catch (err) {
        body.innerHTML = `<div style="color:#ef4444; padding:16px; text-align:center;">Chyba: ${escapeHtml(err.message)}</div>`;
      }
    }

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.style.display = 'none';
    });

    loadAndRenderContent();
  }

  document.getElementById('evuAuthDot')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openAbrpAuthSyncModal();
  });
  document.getElementById('evuAuthLabel')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openAbrpAuthSyncModal();
  });
  document.getElementById('evuMiniBtnAbrpAuth')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openAbrpAuthSyncModal();
  });

  // Background Auto-sync ABRP Session for Mobile & Standalone browsers
  async function autoSyncAbrpMobileSession() {
    try {
      const res = await fetch('/api/abrp/auth/sync', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok && data.session) {
          const sess = data.session;
          try {
            localStorage.setItem('abrp.auth.session', JSON.stringify(sess));
            if (sess.idToken) localStorage.setItem('abrp_id_token', sess.idToken);
            if (sess.user) localStorage.setItem('abrp_user', JSON.stringify(sess.user));
          } catch (_) {}
          markUserVerified(sess.user, sess.vehicles);
          window.dispatchEvent(new CustomEvent('ev-abrp-session-loaded', { detail: { result: sess } }));
          console.log('[EV HUD] ABRP mobile session auto-synced from server:', sess.user?.name || sess.user?.email);
        }
      }
    } catch (e) {
      console.warn('[EV HUD] ABRP mobile auto-sync info:', e.message);
    }
  }
  autoSyncAbrpMobileSession();

  // Live ABRP Session Confirmation Listeners
  function markUserVerified(userObj, vehiclesArr) {
    const dot = document.getElementById('evuAuthDot');
    const lbl = document.getElementById('evuAuthLabel');
    if (dot) dot.classList.remove('syncing');
    const fullName = userObj?.fullname || userObj?.name || serverAuth?.user?.name || 'Prihlásený používateľ';
    const vehName =
      (Array.isArray(vehiclesArr) && vehiclesArr[0]?.name) ||
      serverAuth?.vehicle?.name ||
      'Tesla Model 3 LFP';
    if (lbl) lbl.textContent = `Prihlásený: ${fullName} • ${vehName}`;
  }

  window.addEventListener('ev-abrp-session-loaded', (ev) => {
    const res = ev.detail?.result;
    if (res?.user) {
      markUserVerified(res.user, res.vehicles);
    }
  });

  window.addEventListener('ev-abrp-user-ready', (ev) => {
    const st = window.__EV_ABRP_STORE__?.getState?.();
    markUserVerified(ev.detail, st?.vehicle?.vehicles);
  });

  // Refresh OAuth2 Token Live
  document.getElementById('evuBtnRefreshToken')?.addEventListener('click', async () => {
    const lbl = document.getElementById('evuAuthLabel');
    if (lbl) lbl.textContent = 'Obnovujem OAuth2 token...';
    try {
      const r = await fetch('/api/abrp/auth/refresh', { method: 'POST' });
      const d = await r.json();
      if (d.ok) {
        const authRes = await fetch('/api/abrp/auth');
        const authInfo = await authRes.json();
        markUserVerified(authInfo.user, [authInfo.vehicle]);
      } else if (lbl) {
        lbl.textContent = `Chyba obnovy: ${d.error || 'skúste znova'}`;
      }
    } catch (_) {}
  });

  // Active Provider Errors & Informational Banner Handler
  let activeProviderErrors = [];
  let providerBannerDismissed = false;

  function renderProviderWarningBanner(errors = activeProviderErrors) {
    const banner = document.getElementById('evuProviderWarningBanner');
    if (!banner) return;

    if (providerBannerDismissed || !Array.isArray(errors) || errors.length === 0) {
      banner.style.display = 'none';
      banner.innerHTML = '';
      return;
    }

    const isCritical = errors.some(e => e.source === 'auth' || (e.error && (e.error.includes('token') || e.error.includes('heslo') || e.error.includes('401'))));
    banner.className = 'evu-provider-warning-banner' + (isCritical ? ' error-critical' : '');
    banner.style.display = 'flex';

    const itemsHtml = errors.map(err => {
      const pName = err.providerName || err.providerId;
      const desc = err.error || 'Chyba sťahovania cien z aplikácie';
      return `<div class="evu-pwb-message">• <b>${escapeHtml(pName)}:</b> ${escapeHtml(desc)}</div>`;
    }).join('');

    banner.innerHTML = `
      <div class="evu-pwb-header">
        <div class="evu-pwb-title">
          <span>⚠️</span>
          <span>Chyba sťahovania cien z aplikácie</span>
        </div>
        <button type="button" class="evu-pwb-close" id="evuBtnDismissProviderBanner" title="Skryť hlásenie">✕</button>
      </div>
      <div style="font-size:10.5px; opacity:0.95;">
        Ceny z nasledujúcich služieb sa nepodarilo stiahnuť online. Použité sú záložné tarify kariet:
      </div>
      <div style="display:flex; flex-direction:column; gap:2px; margin:2px 0;">
        ${itemsHtml}
      </div>
      <div class="evu-pwb-actions">
        <button type="button" class="evu-pwb-btn" id="evuBtnBannerOpenAccounts">🔐 Spravovať účty</button>
        <button type="button" class="evu-pwb-btn btn-retry" id="evuBtnBannerRetry">🔄 Skúsiť znova</button>
      </div>
    `;

    document.getElementById('evuBtnDismissProviderBanner')?.addEventListener('click', (e) => {
      e.stopPropagation();
      providerBannerDismissed = true;
      banner.style.display = 'none';
    });

    document.getElementById('evuBtnBannerOpenAccounts')?.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('evuBtnOpenProviderAccounts')?.click();
    });

    document.getElementById('evuBtnBannerRetry')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      providerBannerDismissed = false;
      banner.innerHTML = `<div style="font-size:11px; padding:3px 6px;">🔄 Overujem spojenie s poskytovateľmi...</div>`;
      try {
        const res = await fetch('/api/provider-accounts');
        const data = await res.json();
        activeProviderErrors = data.providerErrors || [];
        renderProviderWarningBanner(activeProviderErrors);
        if (activeStation && typeof updateStationPricingUI === 'function') updateStationPricingUI();
        if (typeof debouncedRefreshMapPriceTags === 'function') debouncedRefreshMapPriceTags();
      } catch (_) {
        renderProviderWarningBanner(activeProviderErrors);
      }
    });
  }

  // Initial check for provider pricing errors on HUD boot
  fetch('/api/provider-accounts')
    .then(r => r.json())
    .then(d => {
      if (d && Array.isArray(d.providerErrors)) {
        activeProviderErrors = d.providerErrors;
        renderProviderWarningBanner(activeProviderErrors);
      }
    })
    .catch(() => {});

  // Dynamic Relative Tier Classification based on current map viewport & zoom
  let currentZoomMinPrice = null;
  let currentZoomMaxPrice = null;

  function getPriceTier(pricePerKwhCzk) {
    const p = Number(pricePerKwhCzk);
    if (!p || p <= 0) return { tier: 'gray', label: '⚪' };

    // Dynamically calculate tier relative to stations visible at current zoom
    if (currentZoomMinPrice != null && currentZoomMaxPrice != null && (currentZoomMaxPrice - currentZoomMinPrice) >= 0.4) {
      const spread = currentZoomMaxPrice - currentZoomMinPrice;
      if (p <= currentZoomMinPrice + spread * 0.334) {
        return { tier: 'green', label: '🟢 Najlacnejšia v oblasti' };
      }
      if (p <= currentZoomMinPrice + spread * 0.667) {
        return { tier: 'yellow', label: '🟡 Stredná v oblasti' };
      }
      return { tier: 'red', label: '🔴 Drahšia v oblasti' };
    }

    // Absolute fallback when entire area is uniform or no map spread
    if (p <= 8.5) return { tier: 'green', label: '🟢 Lacná' };
    if (p <= 13.5) return { tier: 'yellow', label: '🟡 Stredná' };
    return { tier: 'red', label: '🔴 Drahá' };
  }

  // Speed Filter Matching & Formatting Utilities
  function getSpeedRange(filter) {
    const f = String(filter || 'ALL').toUpperCase();
    switch (f) {
      case 'AC':
      case 'SLOW':
        return { tech: 'AC', minKw: 0, maxKw: 43 };
      case 'DC_50':
      case 'DO_50':
        return { tech: 'DC', minKw: 40, maxKw: 50 };
      case 'DC_100':
      case 'DO_100':
        return { tech: 'DC', minKw: 50.01, maxKw: 100 };
      case 'DC_150':
      case 'DO_150':
        return { tech: 'DC', minKw: 100.01, maxKw: 150 };
      case 'DC_200':
      case 'DO_200':
        return { tech: 'DC', minKw: 150.01, maxKw: 200 };
      case 'DC_GT200':
      case 'NAD_200':
      case 'GT_200':
        return { tech: 'DC', minKw: 200.01, maxKw: 9999 };
      case 'DC':
      case 'FAST':
        return { tech: 'DC', minKw: 40, maxKw: 9999 };
      case 'UFC':
      case 'HPC':
      case 'ULTRA':
        return { tech: 'DC', minKw: 150, maxKw: 9999 };
      default:
        return null;
    }
  }

  function parseSpeedFilterSet(filter) {
    if (filter instanceof Set) return filter;
    if (Array.isArray(filter)) {
      const s = new Set(filter.map(x => String(x || '').trim().toUpperCase()).filter(Boolean));
      return s.size > 0 ? s : new Set(['ALL']);
    }
    const str = String(filter || 'ALL').trim().toUpperCase();
    if (!str || str === 'ALL') return new Set(['ALL']);
    const parts = str.split(',').map(s => s.trim()).filter(Boolean);
    return parts.length > 0 ? new Set(parts) : new Set(['ALL']);
  }

  function filterSpeedPrices(speedPrices, filter) {
    if (!Array.isArray(speedPrices) || speedPrices.length === 0) return null;
    const filterSet = parseSpeedFilterSet(filter);
    if (filterSet.has('ALL')) return speedPrices;

    return speedPrices.filter((sp) => {
      const spTech = String(sp.technology || '').toUpperCase();
      const kw = Number(sp.powerKw) || 0;
      for (const f of filterSet) {
        const r = getSpeedRange(f);
        if (!r) continue;
        if (r.tech === 'AC') {
          if (spTech === 'AC' || kw <= 43) return true;
        } else {
          if (spTech !== 'AC' && kw >= r.minKw && kw <= r.maxKw) return true;
        }
      }
      return false;
    });
  }

  function matchSingleStationRange(st, priceInfo, r) {
    const techs = Array.isArray(st?.technologies) ? st.technologies.map(t => String(t).toUpperCase()) : [];
    const maxP = Number(st?.maxPowerKw) || Number(priceInfo?.maxPowerKw) || 0;
    const ports = Array.isArray(st?.ports) ? st.ports : [];
    const hasAcOnly = techs.length > 0 && techs.every(t => t === 'AC');
    const hasDcTech = techs.includes('DC') || techs.includes('UFC');
    const hasDcPort = ports.some(p => {
      const pt = String(p.technology || '').toUpperCase();
      return pt === 'DC' || pt === 'UFC' || (pt !== 'AC' && Number(p.powerKw) >= 50);
    });
    const hasAcPort = ports.some(p => {
      const pt = String(p.technology || '').toUpperCase();
      return pt === 'AC' || (pt !== 'DC' && pt !== 'UFC' && Number(p.powerKw) <= 43);
    });

    if (r.tech === 'AC') {
      return techs.includes('AC') || hasAcPort || (!hasDcTech && maxP <= 43);
    }
    if (hasAcOnly && !hasDcPort) return false;

    if (ports.length > 0) {
      const matchedPort = ports.some(p => {
        const pt = String(p.technology || '').toUpperCase();
        if (pt === 'AC') return false;
        const pKw = Number(p.powerKw) || 0;
        return pKw >= r.minKw && pKw <= r.maxKw;
      });
      if (matchedPort) return true;
    }

    return (hasDcTech || hasDcPort || maxP >= 40) && maxP >= r.minKw && maxP <= r.maxKw;
  }

  function stationMatchesSpeedFilter(st, priceInfo, filter) {
    const filterSet = parseSpeedFilterSet(filter);
    if (filterSet.has('ALL')) return true;

    // Check speedPrices if available
    const spList = Array.isArray(priceInfo?.speedPrices) ? priceInfo.speedPrices : null;
    if (spList && spList.length > 0) {
      const matched = filterSpeedPrices(spList, filterSet);
      return Array.isArray(matched) && matched.length > 0;
    }

    // Fallback to station technologies, maxPowerKw and ports
    for (const f of filterSet) {
      const r = getSpeedRange(f);
      if (!r) continue;
      if (matchSingleStationRange(st, priceInfo, r)) return true;
    }
    return false;
  }

  function getStationIdleInfo(st, priceInfo, filter) {
    const rawSp = Array.isArray(priceInfo?.speedPrices) && priceInfo.speedPrices.length > 0
      ? priceInfo.speedPrices
      : null;
    const matchingSp = rawSp ? filterSpeedPrices(rawSp, filter) : null;
    if (matchingSp && matchingSp.length > 0) {
      const allUnlimited = matchingSp.every(sp => sp.isUnlimited || Number(sp.overtimeRateMin || 0) === 0 || Number(sp.freeMin) >= 480 || !Number.isFinite(Number(sp.freeMin)));
      if (matchingSp.length === 1) {
        const sp = matchingSp[0];
        const isUnl = sp.isUnlimited ?? (Number(sp.overtimeRateMin || 0) === 0 || Number(sp.freeMin) >= 480 || !Number.isFinite(Number(sp.freeMin)));
        return {
          isUnlimited: isUnl,
          restrictionBadge: sp.restrictionBadge || (isUnl ? '⏱️ Bez obmedzenia' : (Number(sp.freeMin) > 0 ? `⏱️ max ${sp.freeMin >= 60 ? Math.round(sp.freeMin / 60) + 'h' : sp.freeMin + 'm'}` : '')),
          restrictionText: sp.restrictionText || ''
        };
      }
      return {
        isUnlimited: allUnlimited,
        restrictionBadge: allUnlimited ? '⏱️ Bez obmedzenia' : (matchingSp[0].restrictionBadge || '⏱️ Časový limit'),
        restrictionText: matchingSp.map(sp => `${sp.powerKw}kW: ${sp.restrictionBadge || ''}`).join(' • ')
      };
    }
    if (priceInfo) {
      const isUnl = priceInfo.isUnlimited ?? (Number(priceInfo.overtimeRateMin || 0) === 0 || Number(priceInfo.freeMin) >= 480 || !Number.isFinite(Number(priceInfo.freeMin)));
      return {
        isUnlimited: isUnl,
        restrictionBadge: priceInfo.restrictionBadge || (isUnl ? '⏱️ Bez obmedzenia' : (Number(priceInfo.freeMin) > 0 ? `⏱️ max ${priceInfo.freeMin >= 60 ? Math.round(priceInfo.freeMin / 60) + 'h' : priceInfo.freeMin + 'm'}` : '')),
        restrictionText: priceInfo.restrictionText || ''
      };
    }
    return { isUnlimited: true, restrictionBadge: '⏱️ Bez obmedzenia', restrictionText: 'Bez poplatku za prestoje' };
  }

  function stationMatchesFilter(st, priceInfo, filter) {
    if (!stationMatchesSpeedFilter(st, priceInfo, filter)) return false;
    const idle = getStationIdleInfo(st, priceInfo, filter);
    if (timeFilter === 'UNLIMITED' || filterUnlimited) {
      if (!idle.isUnlimited) return false;
    } else if (timeFilter && timeFilter !== 'ALL' && timeFilter.startsWith('TIME_')) {
      const reqMin = Number(timeFilter.replace('TIME_', ''));
      if (reqMin > 0) {
        if (!idle.isUnlimited) {
          const fm = Number(idle.freeMin != null ? idle.freeMin : (priceInfo?.freeMin ?? 0));
          const rawSp = Array.isArray(priceInfo?.speedPrices) ? priceInfo.speedPrices : null;
          const matchingSp = rawSp ? filterSpeedPrices(rawSp, filter) : null;
          const hasSpeedWithFreeTime = matchingSp && matchingSp.some(sp => sp.isUnlimited || Number(sp.freeMin) >= reqMin);
          if (fm < reqMin && !hasSpeedWithFreeTime) {
            return false;
          }
        }
      }
    }
    return true;
  }

  // Dynamically inspect all stations on screen and build smart time limit filter chips
  function updateDynamicTimeFilters(pins) {
    const timeChipsContainer = document.getElementById('evuTimeFilterChips');
    const miniTimeChipsContainer = document.getElementById('evuMiniTimeChips');
    const activeLabelEl = document.getElementById('evuTimeFilterActiveLabel');

    if (!pins || pins.length === 0) {
      if (timeChipsContainer) timeChipsContainer.innerHTML = '<button type="button" class="evu-chip active" data-time="ALL">⏱️ Všetky časy (0)</button>';
      if (miniTimeChipsContainer) miniTimeChipsContainer.innerHTML = '<button type="button" class="evu-chip active" data-time="ALL" style="padding:2px 5px; font-size:9.5px;">⏱️ Všetky (0)</button>';
      if (activeLabelEl) activeLabelEl.textContent = 'Všetky časy';
      return;
    }

    let unlimitedCount = 0;
    const timeLimitsMap = new Map(); // minMinutes -> { minMinutes, operators: Set, totalStations: 0 }

    pins.forEach((pin) => {
      const st = pin.station;
      const pi = pin.priceInfo;
      const idle = getStationIdleInfo(st, pi, speedFilter);
      if (idle.isUnlimited) unlimitedCount++;

      const rawOp = (st?.operator || st?.network || pi?.bestOperator || '').replace(/^(Tesla|ČEZ|E\.ON|PRE|Lidl|ZSE|IONITY|Olife|MOL|OMV).*/i, '$1').trim();

      const distinctFreeMins = new Set();
      if (idle.freeMin != null && Number(idle.freeMin) > 0) {
        distinctFreeMins.add(Number(idle.freeMin));
      }
      if (Array.isArray(pi?.speedPrices)) {
        pi.speedPrices.forEach(sp => {
          if (sp.freeMin != null && Number(sp.freeMin) > 0) {
            distinctFreeMins.add(Number(sp.freeMin));
          }
        });
      }

      distinctFreeMins.forEach(fm => {
        if (!timeLimitsMap.has(fm)) {
          timeLimitsMap.set(fm, { minMinutes: fm, operators: new Set(), totalStations: 0 });
        }
        const entry = timeLimitsMap.get(fm);
        if (rawOp) entry.operators.add(rawOp);
      });
    });

    // Compute cumulative matching count: how many stations allow staying at least X minutes (or unlimited)?
    timeLimitsMap.forEach((entry, fm) => {
      let matchCount = 0;
      pins.forEach((pin) => {
        const idle = getStationIdleInfo(pin.station, pin.priceInfo, speedFilter);
        if (idle.isUnlimited) {
          matchCount++;
          return;
        }
        const stFm = Number(idle.freeMin != null ? idle.freeMin : (pin.priceInfo?.freeMin ?? 0));
        const rawSp = Array.isArray(pin.priceInfo?.speedPrices) ? pin.priceInfo.speedPrices : null;
        const matchingSp = rawSp ? filterSpeedPrices(rawSp, speedFilter) : null;
        const hasSpFree = matchingSp && matchingSp.some(sp => sp.isUnlimited || Number(sp.freeMin) >= fm);
        if (stFm >= fm || hasSpFree) {
          matchCount++;
        }
      });
      entry.totalStations = matchCount;
    });

    // Sort time limits descending (longest stay first, e.g. 480m (8h), 180m (3h), 120m (2h), 90m, 60m...)
    const sortedLimits = Array.from(timeLimitsMap.values())
      .filter(entry => entry.totalStations > 0)
      .sort((a, b) => b.minMinutes - a.minMinutes);

    // Build filter items
    const filterItems = [
      { id: 'ALL', label: `⏱️ Všetky časy (${pins.length})`, miniLabel: `Všetky (${pins.length})` }
    ];

    if (unlimitedCount > 0) {
      filterItems.push({
        id: 'UNLIMITED',
        label: `⏱️ Bez poplatku (${unlimitedCount})`,
        miniLabel: `Bez popl. (${unlimitedCount})`,
        isUnlimited: true
      });
    }

    sortedLimits.forEach(lim => {
      const h = lim.minMinutes >= 60 ? (lim.minMinutes % 60 === 0 ? (lim.minMinutes / 60) + 'h' : (lim.minMinutes / 60).toFixed(1) + 'h') : `${lim.minMinutes}m`;
      const opArr = Array.from(lim.operators).filter(Boolean).slice(0, 2);
      const opText = opArr.length > 0 ? ` (${opArr.join('/')})` : '';
      filterItems.push({
        id: `TIME_${lim.minMinutes}`,
        label: `⏱️ ≥ ${h}${opText} (${lim.totalStations})`,
        miniLabel: `≥ ${h} (${lim.totalStations})`,
        isTimeLimit: true
      });
    });

    // If currently selected timeFilter is not in available items and not ALL, reset to ALL
    if (timeFilter !== 'ALL' && !filterItems.some(it => it.id === timeFilter)) {
      timeFilter = 'ALL';
    }

    // Render HTML chips for expanded HUD
    if (timeChipsContainer) {
      timeChipsContainer.innerHTML = filterItems.map(it => {
        const isActive = timeFilter === it.id;
        const extraCls = it.isUnlimited ? 'evu-chip-unlimited' : (it.isTimeLimit ? 'evu-chip-time' : '');
        return `<button type="button" class="evu-chip ${extraCls} ${isActive ? 'active' : ''}" data-time="${escapeHtml(it.id)}">${escapeHtml(it.label)}</button>`;
      }).join('');

      timeChipsContainer.querySelectorAll('button[data-time]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          setTimeFilter(btn.getAttribute('data-time') || 'ALL');
        });
      });
    }

    // Render HTML chips for mini HUD
    if (miniTimeChipsContainer) {
      miniTimeChipsContainer.innerHTML = filterItems.map(it => {
        const isActive = timeFilter === it.id;
        const extraCls = it.isUnlimited ? 'evu-chip-unlimited' : (it.isTimeLimit ? 'evu-chip-time' : '');
        return `<button type="button" class="evu-chip ${extraCls} ${isActive ? 'active' : ''}" data-time="${escapeHtml(it.id)}" style="padding:2px 5px; font-size:9.5px;">${escapeHtml(it.miniLabel)}</button>`;
      }).join('');

      miniTimeChipsContainer.querySelectorAll('button[data-time]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          setTimeFilter(btn.getAttribute('data-time') || 'ALL');
        });
      });
    }

    // Update active label text
    if (activeLabelEl) {
      const activeItem = filterItems.find(it => it.id === timeFilter) || filterItems[0];
      activeLabelEl.textContent = activeItem.label.replace('⏱️ ', '');
    }
  }

  function setTimeFilter(newTime) {
    timeFilter = newTime || 'ALL';
    filterUnlimited = (timeFilter === 'UNLIMITED');

    // Sync button active classes
    document.querySelectorAll('#evuTimeFilterChips button[data-time], #evuMiniTimeChips button[data-time]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-time') === timeFilter);
    });

    const b1 = document.getElementById('evuFilterUnlimitedChip');
    const b2 = document.getElementById('evuMiniFilterUnlimitedChip');
    if (b1) b1.classList.toggle('active', filterUnlimited);
    if (b2) b2.classList.toggle('active', filterUnlimited);

    const activeLabelEl = document.getElementById('evuTimeFilterActiveLabel');
    if (activeLabelEl) {
      const activeBtn = document.querySelector(`#evuTimeFilterChips button[data-time="${timeFilter}"]`);
      if (activeBtn) activeLabelEl.textContent = activeBtn.textContent.replace('⏱️ ', '');
    }

    const mapFilterSelect = document.getElementById('mapFilterTimeLimit');
    if (mapFilterSelect) {
      mapFilterSelect.value = timeFilter === 'ALL' ? 'ALL' : (timeFilter === 'UNLIMITED' ? 'UNLIMITED' : timeFilter);
    }

    applySpeedFilterToPins();
    updatePinPositions();
  }

  // Check if a station from external DBs (Electroverse, OCM, MPO, OSM) is missing in ABRP's native map layer
  function isStationMissingInAbrp(st) {
    if (!st) return false;
    if (st.abrpId) return false;
    const sid = String(st.id || '');
    if (sid.startsWith('ABRP_') || /^\d+$/.test(sid)) return false;
    const sLat = Number(st.lat);
    const sLng = Number(st.lng);
    if (Number.isFinite(sLat) && Number.isFinite(sLng)) {
      for (const abrpSt of discoveredAbrpStations.values()) {
        const dLat = Math.abs(Number(abrpSt.lat) - sLat);
        const dLng = Math.abs(Number(abrpSt.lng) - sLng);
        if (dLat < 0.0012 && dLng < 0.0018) {
          return false;
        }
      }
    }
    return true;
  }

  function renderPinHtml(st, priceInfo, filter) {
    const isMissing = isStationMissingInAbrp(st);
    const missingBadgeHtml = isMissing
      ? `<span class="pin-missing-badge" title="Táto reálna stanica nie je v mapách ABRP (doplnená ako pinpoint)">📍 Chýba v ABRP</span>`
      : '';

    const idleInfo = getStationIdleInfo(st, priceInfo, filter);
    const idleBadgeHtml = idleInfo.restrictionBadge
      ? `<span class="pin-idle-badge ${idleInfo.isUnlimited ? 'unlimited' : ''}" title="${escapeHtml(idleInfo.restrictionText || idleInfo.restrictionBadge)}">${escapeHtml(idleInfo.restrictionBadge)}</span>`
      : '';

    const rawSp = Array.isArray(priceInfo?.speedPrices) && priceInfo.speedPrices.length > 0
      ? priceInfo.speedPrices
      : null;
    const matchingSp = rawSp ? filterSpeedPrices(rawSp, filter) : null;

    const rawOp = (st?.operator || st?.network || priceInfo?.bestOperator || '').replace(/^(Tesla|ČEZ|E\.ON|PRE|Lidl|ZSE|IONITY|Olife|MOL|OMV).*/i, '$1');
    const opName = rawOp.split(' ')[0].slice(0, 8);
    const curr = priceInfo?.currency || targetCurrency;

    // Multi-speed badge when multiple distinct speeds match (e.g. ALL mode for Lidl 22kW + 50kW)
    if (matchingSp && matchingSp.length > 1) {
      const speedsHtml = matchingSp.map(sp => {
        const spDot = sp.tier === 'green' ? '🟢' : sp.tier === 'yellow' ? '🟡' : '🔴';
        return `<span class="pin-speed-item"><span class="pin-tier-dot">${spDot}</span><span class="pin-kw-badge" style="background:rgba(255,255,255,0.18); border-radius:3px; padding:1px 3px; font-size:9.5px; font-weight:700;">${sp.powerKw}kW</span> <span class="pin-price-val">${sp.bestPricePerKwh.toFixed(2)}</span></span>`;
      }).join('<span class="pin-speed-sep" style="opacity:0.6; margin:0 2px;">•</span>');
      return `
        ${speedsHtml}
        <span class="pin-curr-unit" style="font-size:9px; opacity:0.85; margin-left:2px;">${escapeHtml(curr)}/kWh</span>
        ${missingBadgeHtml}
        ${idleBadgeHtml}
        ${opName ? `<span class="pin-op-badge">${escapeHtml(opName)}</span>` : ''}
      `;
    }

    // Single speed badge (e.g. after filtering to DC, or station only has 1 speed)
    if (matchingSp && matchingSp.length === 1) {
      const sp = matchingSp[0];
      const spDot = sp.tier === 'green' ? '🟢' : sp.tier === 'yellow' ? '🟡' : '🔴';
      return `
        <span class="pin-tier-dot">${spDot}</span>
        <span class="pin-price-val">${sp.bestPricePerKwh.toFixed(2)} ${escapeHtml(curr)}/kWh</span>
        <span class="pin-kw-badge" style="background:rgba(255,255,255,0.18); border-radius:3px; padding:1px 3px; font-size:9.5px; font-weight:700;">${sp.powerKw}kW</span>
        ${missingBadgeHtml}
        ${idleBadgeHtml}
        ${opName ? `<span class="pin-op-badge">${escapeHtml(opName)}</span>` : ''}
      `;
    }

    // Fallback single speed pin
    const tier = priceInfo?.tier || 'yellow';
    const tierDot = tier === 'green' ? '🟢' : tier === 'yellow' ? '🟡' : '🔴';
    const stKw = Number(st?.maxPowerKw) || Number(priceInfo?.maxPowerKw) || 50;
    const effPrice = priceInfo?.bestPricePerKwh != null ? Number(priceInfo.bestPricePerKwh).toFixed(2) : '--';
    return `
      <span class="pin-tier-dot">${tierDot}</span>
      <span class="pin-price-val">${effPrice} ${escapeHtml(curr)}/kWh</span>
      <span class="pin-kw-badge" style="background:rgba(255,255,255,0.18); border-radius:3px; padding:1px 3px; font-size:9.5px; font-weight:700;">${stKw}kW</span>
      ${missingBadgeHtml}
      ${idleBadgeHtml}
      ${opName ? `<span class="pin-op-badge">${escapeHtml(opName)}</span>` : ''}
    `;
  }

  function applySpeedFilterToPins() {
    if (!renderedPins || renderedPins.length === 0) return;
    for (let i = 0; i < renderedPins.length; i++) {
      const pin = renderedPins[i];
      const matches = stationMatchesFilter(pin.station, pin.priceInfo, speedFilter);
      if (!matches) {
        pin.el.style.display = 'none';
      } else {
        pin.el.innerHTML = renderPinHtml(pin.station, pin.priceInfo, speedFilter);
        pin.el.style.display = 'inline-flex';
        const isMissing = isStationMissingInAbrp(pin.station);
        pin.el.classList.toggle('ev-missing-abrp-pin', isMissing);
      }
    }
    updatePinPositions();
  }

  // Programmatically forward map pin clicks to ABRP map marker & canvas
  function triggerAbrpMapClick(st) {
    if (!mapInstance || !st) return;
    try {
      const lng = Number(st.lng);
      const lat = Number(st.lat);
      if (isNaN(lng) || isNaN(lat)) return;

      // If station is missing in ABRP, smoothly center the map on this pinpoint
      if (isStationMissingInAbrp(st) && typeof mapInstance.flyTo === 'function') {
        try {
          mapInstance.flyTo({
            center: [lng, lat],
            zoom: Math.max(14, typeof mapInstance.getZoom === 'function' ? mapInstance.getZoom() : 14),
            essential: true
          });
        } catch (_) {}
      }

      const pt = mapInstance.project([lng, lat]);
      if (!pt) return;

      const container = typeof mapInstance.getContainer === 'function' ? mapInstance.getContainer() : document.querySelector('.mapboxgl-map');
      const canvas = typeof mapInstance.getCanvas === 'function' ? mapInstance.getCanvas() : (container ? container.querySelector('canvas') : null);
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const clientX = Math.round(rect.left + pt.x);
      const clientY = Math.round(rect.top + pt.y);

      // 1. Temporarily disable overlay pointer events to detect elements underneath
      if (mapOverlayEl) mapOverlayEl.style.pointerEvents = 'none';
      const elementsUnder = typeof document.elementsFromPoint === 'function' ? document.elementsFromPoint(clientX, clientY) : [];
      if (mapOverlayEl) mapOverlayEl.style.pointerEvents = '';

      for (const el of elementsUnder) {
        if (el === canvas || el === mapOverlayEl || el.closest('#evAbrpPriceOverlay')) continue;
        if (el.classList.contains('mapboxgl-marker') || el.closest('.mapboxgl-marker') || el.getAttribute('role') === 'button' || el.tagName === 'svg' || el.closest('svg')) {
          const target = el.closest('.mapboxgl-marker') || el.closest('[role="button"]') || el;
          target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX, clientY }));
          break;
        }
      }

      // 2. Dispatch synthetic pointer & mouse events to Mapbox GL canvas
      const eventTypes = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
      for (const evtType of eventTypes) {
        const EvtClass = evtType.startsWith('pointer') && typeof PointerEvent !== 'undefined' ? PointerEvent : MouseEvent;
        canvas.dispatchEvent(new EvtClass(evtType, {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX,
          clientY,
          screenX: clientX,
          screenY: clientY,
          button: 0,
          buttons: evtType.includes('down') ? 1 : 0
        }));
      }

      // 3. Fire internal Mapbox GL JS click event
      if (typeof mapInstance.fire === 'function') {
        mapInstance.fire('click', {
          point: pt,
          lngLat: { lng, lat },
          originalEvent: new MouseEvent('click', { bubbles: true, cancelable: true, clientX, clientY })
        });
      }

      // 4. If station has an ABRP charger ID, fetch details from ABRP backend so ABRP fetch interceptor triggers 'ev-abrp-charger-selected'
      const abrpId = st.abrpId || (String(st.id).startsWith('ABRP_') ? String(st.id).replace('ABRP_', '') : (/^\d+$/.test(String(st.id)) ? String(st.id) : null));
      if (abrpId) {
        const apiKey = (window.__ABRP_SERVER_AUTH__ && window.__ABRP_SERVER_AUTH__.apiKey) || 'f4128c06-5e39-4852-95f9-3286712a9f3a';
        const headers = {
          'Content-Type': 'application/json',
          'x-api-key': apiKey
        };
        if (window.__ABRP_SERVER_AUTH__ && window.__ABRP_SERVER_AUTH__.idToken) {
          headers['authorization'] = `Bearer ${window.__ABRP_SERVER_AUTH__.idToken}`;
        }
        fetch('https://api.iternio.com/2/charger/_get/details', {
          method: 'POST',
          headers,
          body: JSON.stringify({ chargerIds: [Number(abrpId) || abrpId] })
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('[ABRP Click Proxy] Failed to forward click:', err);
    }
  }

  async function updateStationPricingUI() {
    const st = activeStation;
    if (!st) return;

    try {
      const nameEl = document.getElementById('evuStationName');
      const metaEl = document.getElementById('evuStationMeta');
      const portsEl = document.getElementById('evuPortsBadge');
      const winnerBox = document.getElementById('evuWinnerBox');
      const winnerName = document.getElementById('evuWinnerName');
      const winnerPrice = document.getElementById('evuWinnerPrice');
      const winnerMeta = document.getElementById('evuWinnerMeta');
      const winnerTier = document.getElementById('evuWinnerTier');
      const tbody = document.getElementById('evuCardsTbody');
      const navBtn = document.getElementById('evuBtnNavCar');
      const cacheBadge = document.getElementById('evuCacheBadge');
      const noticeBox = document.getElementById('evuMissingNoticeBox');

      if (nameEl) nameEl.textContent = st.name || 'Nabíjacia stanica';
      const stKw = Number(st.maxPowerKw) || 50;
      const speedTierLabel = stKw >= 150 ? 'UFC 150+ kW' : (stKw >= 40 ? 'DC 50-149 kW' : 'AC do 22 kW');
      if (metaEl) metaEl.textContent = `Sieť: ${st.network || st.operator || 'EÚ'} • ⚡ ${stKw} kW (${speedTierLabel}) • ${st.address || st.city || st.country || ''}`;

      const isMissing = isStationMissingInAbrp(st);
      if (portsEl) {
        if (isMissing) {
          portsEl.className = 'evu-badge-pill evu-badge-missing';
          portsEl.innerHTML = '📍 Chýba v ABRP';
          if (noticeBox) {
            const srcName = st.source || st.provider || (String(st.id).includes('ELECTRO') ? 'Octopus Electroverse' : (String(st.id).includes('OCM') ? 'Open Charge Map' : 'Externá databáza / MPO ČR'));
            noticeBox.innerHTML = `
              <strong>📍 Stanica doplnená na mapu cez pinpoint:</strong><br/>
              Táto reálna stanica pochádza z databázy <em>${escapeHtml(srcName)}</em>, ale zatiaľ chýba v podkladových mapách ABRP. Naša aplikácia pre ňu prepočítala najvýhodnejšie ceny a umiestnila pinpoint na presné GPS súradnice. Nejde o chybu.
            `;
            noticeBox.style.display = 'block';
          }
        } else {
          portsEl.className = 'evu-badge-pill';
          portsEl.textContent = `⚡ ${st.freePorts ?? 2}/${st.totalPorts ?? 2} voľných`;
          if (noticeBox) {
            noticeBox.style.display = 'none';
            noticeBox.innerHTML = '';
          }
        }
      }

      if (navBtn) navBtn.href = `https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}`;

      let compareData = null;
      let cacheData = null;
      try {
        const [compareRes, cacheRes] = await Promise.all([
          fetch('/api/cards/compare', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              station: st,
              sessionParams: {
                kwh: simKwh,
                minutes: simMinutes,
                tech: simTech,
                targetCurrency
              }
            })
          }),
          fetch('/api/stations/prices/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              stations: [st],
              days: cacheDays,
              sessionParams: {
                technology: simTech,
                kwh: simKwh,
                minutes: simMinutes,
                targetCurrency
              }
            })
          })
        ]);
        if (compareRes && compareRes.ok) compareData = await compareRes.json();
        if (cacheRes && cacheRes.ok) cacheData = await cacheRes.json();
      } catch (fErr) {
        console.warn('[EV HUD] Price fetch warning:', fErr);
      }

      if (cacheData && Array.isArray(cacheData.providerErrors)) {
        activeProviderErrors = cacheData.providerErrors;
        renderProviderWarningBanner(activeProviderErrors);
      }
      const cachedEntry = cacheData?.stations?.[st.id];
      if (cacheBadge && cachedEntry) {
        cacheBadge.textContent = cachedEntry.fromCache ? `z pamäte (${cacheDays}d)` : `uložené na ${cacheDays}d`;
      }

      let rankings =
        compareData?.comparison ||
        compareData?.comparisons ||
        compareData?.rankings ||
        compareData?.results ||
        [];

      // Check if native live ABRP prices exist for this charger
      const stAbrpId = String(st.abrpId || (String(st.id).startsWith('ABRP_') ? String(st.id).replace('ABRP_', '') : ''));
      const nativePrices = stAbrpId ? abrpNativePricesMap.get(stAbrpId) : null;
      if (Array.isArray(nativePrices) && nativePrices.length > 0) {
        const eurToTarget = targetCurrency === 'CZK' ? 24.5 : (targetCurrency === 'EUR' ? 1.0 : 24.5);
        const convertedNative = nativePrices.map(np => {
          const pkEur = np.energyRateEur || 0;
          const pkTarget = pkEur * eurToTarget;
          const totalTarget = (np.energyRateEur * simKwh + np.flatFeeEur + (np.timeRateEur * Math.max(0, simMinutes - 60))) * eurToTarget;
          return {
            cardName: np.name || 'ABRP Live',
            provider: np.name || 'ABRP Live',
            tariffName: `${np.description || ''} [ABRP Live]`.trim(),
            isSupported: true,
            supported: true,
            rateKwhTarget: pkTarget,
            priceKwhTarget: pkTarget,
            rateKwh: pkTarget,
            totalPrice: totalTarget,
            totalCostConverted: totalTarget,
            isLiveAbrp: true
          };
        });

        // Merge native prices with wallet rankings
        const merged = [...convertedNative];
        for (const r of rankings) {
          const rName = String(r.cardName || r.provider || '').toLowerCase();
          const alreadyInNative = merged.some(m => m.cardName.toLowerCase().includes(rName.slice(0, 6)));
          if (!alreadyInNative) {
            merged.push(r);
          }
        }
        rankings = merged;
      }

      // Merge all available providers from cachedEntry.allOperators
      if (Array.isArray(cachedEntry?.allOperators) && cachedEntry.allOperators.length > 0) {
        if (!rankings || rankings.length === 0) {
          rankings = cachedEntry.allOperators.map(op => ({
            cardName: op.operator,
            provider: op.operator,
            tariffName: op.tariff,
            isSupported: op.isSupported !== false,
            supported: op.isSupported !== false,
            rateKwhTarget: op.pricePerKwh,
            priceKwhTarget: op.pricePerKwh,
            rateKwh: op.pricePerKwh,
            totalPrice: op.totalPrice,
            totalCostConverted: op.totalPrice,
            unsupportedReason: op.unsupportedReason
          }));
        } else {
          for (const op of cachedEntry.allOperators) {
            const opName = String(op.operator || '').toLowerCase();
            const exists = rankings.some(r => {
              const rName = String(r.cardName || r.provider || '').toLowerCase();
              return rName.includes(opName.slice(0, 5)) || opName.includes(rName.slice(0, 5));
            });
            if (!exists) {
              rankings.push({
                cardName: op.operator,
                provider: op.operator,
                tariffName: op.tariff,
                isSupported: op.isSupported !== false,
                supported: op.isSupported !== false,
                rateKwhTarget: op.pricePerKwh,
                priceKwhTarget: op.pricePerKwh,
                rateKwh: op.pricePerKwh,
                totalPrice: op.totalPrice,
                totalCostConverted: op.totalPrice,
                unsupportedReason: op.unsupportedReason
              });
            }
          }
        }
      }

      // Sort all rankings: supported cards first (by lowest price), then unsupported cards
      rankings.sort((a, b) => {
        const aSup = a.isSupported !== false && a.supported !== false;
        const bSup = b.isSupported !== false && b.supported !== false;
        if (aSup && !bSup) return -1;
        if (!aSup && bSup) return 1;
        const aTot = Number(a.totalPrice ?? a.totalCostConverted ?? (a.rateKwhTarget ? a.rateKwhTarget * simKwh : 9999));
        const bTot = Number(b.totalPrice ?? b.totalCostConverted ?? (b.rateKwhTarget ? b.rateKwhTarget * simKwh : 9999));
        return aTot - bTot;
      });

      const supportedRankings = rankings.filter(r => r.isSupported !== false && r.supported !== false);

      if (rankings.length > 0 || (cachedEntry && cachedEntry.bestPricePerKwh)) {
        const best = supportedRankings[0] || rankings[0] || {
          cardName: cachedEntry.bestOperator || 'Najlacnejšia karta',
          tariffName: cachedEntry.bestTariff || '',
          rateKwhTarget: cachedEntry.bestPricePerKwh,
          totalPrice: cachedEntry.bestTotalPrice,
          isSupported: true
        };
        const totalVal = Number(best.totalPrice ?? best.totalCostConverted ?? best.totalConverted ?? best.totalCost ?? (best.rateKwhTarget ? best.rateKwhTarget * simKwh : 0));
        const perKwhVal = Number(best.rateKwhTarget ?? best.priceKwhTarget ?? best.rateKwh ?? (simKwh > 0 ? totalVal / simKwh : (best.pricePerKwh || 0)));
        const czkPerKwh = targetCurrency === 'EUR' ? perKwhVal * 24.5 : perKwhVal;
        const tierInfo = getPriceTier(czkPerKwh);

        if (winnerBox) winnerBox.className = `evu-winner ${tierInfo.tier === 'yellow' ? 'tier-yellow' : tierInfo.tier === 'red' ? 'tier-red' : ''}`;
        if (winnerName) winnerName.textContent = `${best.cardName || best.provider || 'Najlacnejšia karta'}${best.tariffName ? ' • ' + best.tariffName : ''}`;
        if (winnerPrice) winnerPrice.textContent = `${perKwhVal.toFixed(2)} ${targetCurrency}/kWh`;
        const effTech = compareData?.technology || best.technology || simTech;
        const effKw = compareData?.maxPowerKw || stKw;
        const idleText = cachedEntry?.restrictionText || (cachedEntry?.isUnlimited ? '⏱️ Bez obmedzenia' : (cachedEntry?.restrictionBadge ? `${cachedEntry.restrictionBadge}` : ''));
        if (winnerMeta) winnerMeta.textContent = `Odhad za ${simKwh} kWh (${effTech} • ${effKw} kW): ${totalVal.toFixed(1)} ${targetCurrency}${idleText ? ' • ' + idleText : ''}`;
        if (winnerTier) {
          winnerTier.className = `evu-tier-tag evu-tier-${tierInfo.tier}`;
          winnerTier.textContent = tierInfo.label;
        }

        // Render multi-speed breakdown if station has multiple distinct speed ports
        const speedBreakdownEl = document.getElementById('evuSpeedBreakdown');
        if (speedBreakdownEl) {
          const rawSp = cachedEntry?.hasMultipleSpeeds && Array.isArray(cachedEntry.speedPrices) && cachedEntry.speedPrices.length > 0
            ? cachedEntry.speedPrices
            : null;
          const filteredBreakdown = filterSpeedPrices(rawSp, speedFilter);
          if (filteredBreakdown && filteredBreakdown.length > 0 && (filteredBreakdown.length > 1 || speedFilter !== 'ALL')) {
            speedBreakdownEl.style.display = 'flex';
            speedBreakdownEl.innerHTML = filteredBreakdown.map(sp => {
              const spDot = sp.tier === 'green' ? '🟢' : sp.tier === 'yellow' ? '🟡' : '🔴';
              return `
                <div class="evu-speed-pill tier-${sp.tier}">
                  <span class="speed-pill-kw">${spDot} ${sp.powerKw} kW (${sp.technology})</span>
                  <span class="speed-pill-price">${sp.bestPricePerKwh.toFixed(2)} ${targetCurrency}/kWh</span>
                  <span class="speed-pill-card">${escapeHtml(sp.bestOperator)}</span>
                </div>
              `;
            }).join('');
          } else {
            speedBreakdownEl.style.display = 'none';
            speedBreakdownEl.innerHTML = '';
          }
        }

        const miniTxt = document.getElementById('evuMiniText');
        const safeStationName = st && st.name ? String(st.name).slice(0, 18) : 'Stanica';
        if (miniTxt) miniTxt.textContent = `${safeStationName}: ${perKwhVal.toFixed(2)} ${targetCurrency}/kWh`;

        if (mapOverlayEl) {
          mapOverlayEl.querySelectorAll('.ev-map-price-pin').forEach((pin) => {
            if (pin.getAttribute('data-station-id') === String(st.id)) {
              pin.classList.add('selected');
            } else {
              pin.classList.remove('selected');
            }
          });
        }

        activePriceInfo = {
          bestPricePerKwh: perKwhVal,
          currency: targetCurrency,
          tier: tierInfo.tier
        };
        updateFavoriteButtonState();

        if (tbody) {
          tbody.innerHTML = rankings.slice(0, 12).map((r, idx) => {
            const isSupported = r.isSupported !== false && r.supported !== false;
            const tot = Number(r.totalPrice ?? r.totalCostConverted ?? r.totalConverted ?? r.totalCost ?? 0);
            const pk = Number(r.rateKwhTarget ?? r.priceKwhTarget ?? r.rateKwh ?? (simKwh > 0 ? tot / simKwh : (r.pricePerKwh || 0)));
            const tCzk = targetCurrency === 'EUR' ? pk * 24.5 : pk;
            const ti = isSupported && pk > 0 ? getPriceTier(tCzk) : { tier: 'gray', label: '⚪' };
            const isWinner = idx === 0 && isSupported;
            const priceStr = isSupported && pk > 0
              ? `${pk.toFixed(2)} ${escapeHtml(targetCurrency)}/kWh`
              : `<span class="evu-badge-unsupported" style="color:#ef4444; font-size:10px; font-weight:600;">🚫 Bez roamingu</span>`;
            return `
              <tr class="${isWinner ? 'evu-row-top ' : ''}${isSupported ? 'evu-row-tier-' + ti.tier : 'evu-row-unsupported'}">
                <td style="font-weight:${isWinner ? '700' : '400'}; color:${isWinner ? '#38bdf8' : (isSupported ? '#f1f5f9' : '#94a3b8')};">
                  ${isWinner ? '<span class="evu-badge-top" style="background:#0284c7; color:#fff; border-radius:4px; padding:1px 4px; font-size:9.5px; font-weight:700; margin-right:4px;">🏆 TOP</span>' : ''}
                  ${escapeHtml(r.cardName || r.provider)}
                  ${r.tariffName ? `<small style="display:block; opacity:0.7; font-size:10px;">${escapeHtml(r.tariffName)}</small>` : ''}
                </td>
                <td style="text-align:right; font-weight:${isWinner ? '700' : (isSupported ? '600' : '400')};">${priceStr}</td>
              </tr>
            `;
          }).join('');
        }
      } else {
        activePriceInfo = null;
        updateFavoriteButtonState();
        if (tbody) tbody.innerHTML = `<tr><td colspan="2" style="text-align:center; padding:10px; opacity:0.7;">Žiadne dostupné ceny pre túto sieť.</td></tr>`;
      }
    } catch (err) {
      console.error('[EV HUD] updateStationPricingUI error:', err);
      activePriceInfo = null;
      updateFavoriteButtonState();
      const tbody = document.getElementById('evuCardsTbody');
      if (tbody) tbody.innerHTML = `<tr><td colspan="2" style="padding:8px; opacity:0.75;">Chyba výpočtu cien: ${escapeHtml(err.message)}</td></tr>`;
    }
  }

  // Listen for dynamically discovered chargers from ABRP API (_search/geopoint, _get/geo-chargers, etc.)
  window.addEventListener('ev-abrp-chargers-discovered', (ev) => {
    const list = extractAllAbrpChargers(ev.detail);
    if (list.length > 0) {
      let added = 0;
      for (const st of list) {
        if (!st || !st.id || !Number.isFinite(Number(st.lat)) || !Number.isFinite(Number(st.lng))) continue;
        if (!discoveredAbrpStations.has(st.id)) {
          discoveredAbrpStations.set(st.id, st);
          added++;
        } else {
          const prev = discoveredAbrpStations.get(st.id);
          const merged = Object.assign({}, prev, st);
          if (!Number.isFinite(Number(merged.lat)) || !Number.isFinite(Number(merged.lng))) {
            merged.lat = prev.lat;
            merged.lng = prev.lng;
          }
          discoveredAbrpStations.set(st.id, merged);
        }
      }
      if (added > 0 || !renderedPins.length) {
        debouncedRefreshMapPriceTags();
      }
    }
  });

  // Listen for live charger clicks inside ABRP map!
  window.addEventListener('ev-abrp-charger-selected', (ev) => {
    const list = extractAllAbrpChargers(ev.detail);
    const parsed = list[0] || normalizeAbrpDetailedCharger(ev.detail);
    if (parsed) {
      const existing = discoveredAbrpStations.get(parsed.id);
      if ((!Number.isFinite(Number(parsed.lat)) || !Number.isFinite(Number(parsed.lng))) && existing) {
        parsed.lat = existing.lat;
        parsed.lng = existing.lng;
      }
      if (Number.isFinite(Number(parsed.lat)) && Number.isFinite(Number(parsed.lng))) {
        discoveredAbrpStations.set(parsed.id, parsed);
        activeStation = parsed;
        updateStationPricingUI();
        debouncedRefreshMapPriceTags();
      }
    }
  });

  // Listen for live ABRP card prices from iternio API!
  window.addEventListener('ev-abrp-charger-prices', (ev) => {
    try {
      const items = ev.detail?.data?.items;
      const urlStr = String(ev.detail?.url || '');
      const m = urlStr.match(/\/charger\/(\d+)\/prices/i);
      const chargerId = m ? m[1] : null;

      if (Array.isArray(items) && items.length > 0 && chargerId) {
        console.log(`[ABRP Live Prices] Intercepted ${items.length} prices for charger ${chargerId}`);
        const parsedList = [];
        for (const it of items) {
          if (!it) continue;
          const pName = it.product?.name || it.product?.description || 'Neznáma karta';
          const desc = it.product?.description || (it.product?.subscription ? `${it.product.subscription.fee || 0} €/mes.` : '');
          let energyRateEur = 0;
          let timeRateEur = 0;
          let flatFeeEur = 0;
          if (Array.isArray(it.currentPrice)) {
            for (const cp of it.currentPrice) {
              if (cp.type === 'ENERGY') energyRateEur = Number(cp.price) || 0;
              else if (cp.type === 'TIME') timeRateEur = Number(cp.price) || 0;
              else if (cp.type === 'FLAT') flatFeeEur = Number(cp.price) || 0;
            }
          }
          parsedList.push({
            name: pName,
            description: desc,
            currency: it.product?.currency || 'EUR',
            energyRateEur,
            timeRateEur,
            flatFeeEur
          });
        }
        abrpNativePricesMap.set(String(chargerId), parsedList);

        // If the active station matches this charger, refresh the UI immediately
        if (activeStation) {
          const asAbrpId = String(activeStation.abrpId || (String(activeStation.id).startsWith('ABRP_') ? String(activeStation.id).replace('ABRP_', '') : ''));
          if (asAbrpId === String(chargerId)) {
            updateStationPricingUI();
          }
        }
      }
    } catch (e) {
      console.warn('[ABRP Live Prices] Error processing intercepted prices:', e);
    }
  });

  // Listen for live EVSE real-time status and CPO operator detection from ABRP API
  window.addEventListener('ev-abrp-evse-status', (ev) => {
    const items = ev.detail?.items;
    if (!Array.isArray(items) || items.length === 0) return;
    let didUpdate = false;
    for (const it of items) {
      if (!it || !it.chargerId) continue;
      const stId = `ABRP_${it.chargerId}`;
      const evses = it.evses || {};
      let detectedOp = null;
      for (const k of Object.keys(evses)) {
        const uk = k.toUpperCase();
        if (uk.startsWith('CZ*PRE*')) { detectedOp = 'PRE POINT'; break; }
        if (uk.startsWith('CZ*CEZ*')) { detectedOp = 'ČEZ'; break; }
        if (uk.startsWith('CZ*EON*')) { detectedOp = 'E.ON Drive'; break; }
        if (uk.startsWith('CZ*OLI*')) { detectedOp = 'Olife Energy'; break; }
        if (uk.startsWith('CZ*MOL*')) { detectedOp = 'MOL Plugee'; break; }
        if (uk.startsWith('SK*ZSE*')) { detectedOp = 'ZSE Drive'; break; }
      }
      if (detectedOp) {
        const existing = discoveredAbrpStations.get(stId);
        if (existing && (!existing.operator || existing.operator.includes('ostatn') || existing.operator.includes('nezávisl') || existing.operator.includes('Verejn'))) {
          existing.operator = detectedOp;
          existing.network = detectedOp;
          didUpdate = true;
        }
        if (renderedPins && renderedPins.length > 0) {
          for (const rp of renderedPins) {
            if (String(rp.station?.id) === stId || String(rp.station?.abrpId) === String(it.chargerId)) {
              rp.station.operator = detectedOp;
              rp.station.network = detectedOp;
              rp.el.innerHTML = renderPinHtml(rp.station, rp.priceInfo, speedFilter);
              didUpdate = true;
            }
          }
        }
      }
    }
    if (didUpdate) {
      recolorVisiblePinsInViewport();
    }
  });

  // Load initial nearby stations from our server
  async function loadInitialStations(lat = 50.0755, lng = 14.4378, specificStationId = null) {
    try {
      const q = new URLSearchParams({
        nearLat: String(lat),
        nearLng: String(lng),
        radiusKm: '25',
        limit: '40'
      });
      if (speedFilter && speedFilter !== 'ALL') {
        q.set('speed', speedFilter);
      }
      const res = await fetch(`/api/stations?${q.toString()}`);
      if (res.status === 401) {
        if (appAuth.requireAuth) openAppAuthModal(true);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.stations || []);
      if (list.length > 0) {
        nearbyStations = list;
        if (specificStationId) {
          const foundIdx = list.findIndex((s) => String(s.id) === String(specificStationId));
          stationIndex = foundIdx >= 0 ? foundIdx : 0;
        } else {
          stationIndex = 0;
        }
        activeStation = nearbyStations[stationIndex];
        await updateStationPricingUI();
      }
    } catch (_) {}
  }

  // Speed filter chips (primary unified speed & tech control with multi-select support)
  function syncSpeedFilterChipsUI() {
    const isAll = selectedSpeeds.has('ALL');
    document.querySelectorAll('#evuSpeedFilterChips button[data-speed]').forEach((b) => {
      const s = (b.getAttribute('data-speed') || 'ALL').toUpperCase();
      b.classList.toggle('active', isAll ? s === 'ALL' : selectedSpeeds.has(s));
    });
    document.querySelectorAll('#evuMiniSpeedChips button[data-speed]').forEach((b) => {
      const s = (b.getAttribute('data-speed') || 'ALL').toUpperCase();
      b.classList.toggle('active', isAll ? s === 'ALL' : selectedSpeeds.has(s));
    });
  }

  function toggleSpeedFilter(rawSpeed) {
    const s = String(rawSpeed || 'ALL').toUpperCase();
    if (s === 'ALL') {
      selectedSpeeds.clear();
      selectedSpeeds.add('ALL');
    } else {
      selectedSpeeds.delete('ALL');
      if (selectedSpeeds.has(s)) {
        selectedSpeeds.delete(s);
      } else {
        selectedSpeeds.add(s);
      }
      if (selectedSpeeds.size === 0) {
        selectedSpeeds.add('ALL');
      }
    }

    speedFilter = selectedSpeeds.has('ALL') ? 'ALL' : Array.from(selectedSpeeds).join(',');

    // Synchronize active classes on both chip groups
    syncSpeedFilterChipsUI();

    // 1. Immediately apply filter to map pins
    applySpeedFilterToPins();

    // 2. Align simulation technology with selected filter
    if (selectedSpeeds.has('ALL')) {
      simTech = 'AUTO';
    } else if (selectedSpeeds.has('AC') && selectedSpeeds.size === 1) {
      simTech = 'AC';
    } else {
      simTech = 'DC';
    }
    simMinutes = simTech === 'AC' ? Math.round(simKwh * 6) : Math.round(simKwh * 1.2);

    // 3. Update right HUD panel if station selected
    if (activeStation) updateStationPricingUI();

    // 4. Fetch updated stations & price tags
    const c = activeStation || { lat: 50.0755, lng: 14.4378 };
    loadInitialStations(c.lat, c.lng);
    debouncedRefreshMapPriceTags();
  }

  function setSpeedFilter(newSpeed) {
    toggleSpeedFilter(newSpeed);
  }

  document.querySelectorAll('#evuSpeedFilterChips button[data-speed]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleSpeedFilter(btn.getAttribute('data-speed') || 'ALL');
    });
  });

  document.querySelectorAll('#evuMiniSpeedChips button[data-speed]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleSpeedFilter(btn.getAttribute('data-speed') || 'ALL');
    });
  });

  function toggleUnlimitedFilter() {
    filterUnlimited = !filterUnlimited;
    const b1 = document.getElementById('evuFilterUnlimitedChip');
    const b2 = document.getElementById('evuMiniFilterUnlimitedChip');
    if (b1) b1.classList.toggle('active', filterUnlimited);
    if (b2) b2.classList.toggle('active', filterUnlimited);
    applySpeedFilterToPins();
    updatePinPositions();
  }

  const btnUnl1 = document.getElementById('evuFilterUnlimitedChip');
  if (btnUnl1) {
    btnUnl1.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleUnlimitedFilter();
    });
  }

  const btnUnl2 = document.getElementById('evuMiniFilterUnlimitedChip');
  if (btnUnl2) {
    btnUnl2.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleUnlimitedFilter();
    });
  }

  document.getElementById('evuCurrency').addEventListener('change', (e) => {
    targetCurrency = e.target.value || 'CZK';
    updateStationPricingUI();
    debouncedRefreshMapPriceTags();
  });

  document.getElementById('evuCacheDays').addEventListener('change', (e) => {
    cacheDays = Math.max(1, Math.min(365, Number(e.target.value) || 30));
    e.target.value = String(cacheDays);
    localStorage.setItem(CACHE_DAYS_KEY, String(cacheDays));
    updateStationPricingUI();
    debouncedRefreshMapPriceTags();
  });

  document.getElementById('evuBtnNextSt').addEventListener('click', () => {
    if (nearbyStations.length === 0) return;
    stationIndex = (stationIndex + 1) % nearbyStations.length;
    activeStation = nearbyStations[stationIndex];
    updateStationPricingUI();
  });

  document.getElementById('evuBtnCenterAbrp').addEventListener('click', () => {
    if (!activeStation) return;
    const lat = Number(activeStation.lat).toFixed(5);
    const lng = Number(activeStation.lng).toFixed(5);
    const isMissing = isStationMissingInAbrp(activeStation);
    const stParam = isMissing ? '' : `&station=${encodeURIComponent(activeStation.id || '')}`;
    const currentBase = window.location.pathname.startsWith('/ChargePrices')
      ? '/ChargePrices'
      : (window.location.pathname.startsWith('/ChargingPrices')
          ? '/ChargingPrices'
          : (window.location.pathname.startsWith('/abrp') ? '/abrp' : '/tesla'));
    window.location.href = `${currentBase}?lat=${lat}&lng=${lng}${stParam}&center=${lat},${lng}&plan=coords:${lat},${lng}`;
  });

  // Address Search & Quick Chips
  const searchInput = document.getElementById('evuSearchInput');
  const dropdown = document.getElementById('evuSearchDropdown');
  const miniSearchInput = document.getElementById('evuMiniSearchInput');
  const miniDropdown = document.getElementById('evuMiniSearchDropdown');
  const miniBtnSearch = document.getElementById('evuMiniBtnSearch');
  let debounceTimer = null;
  let miniDebounceTimer = null;
  let pendingFlyTo = null;

  async function selectGeocodeDestination(lat, lng, label) {
    if (dropdown) dropdown.style.display = 'none';
    if (miniDropdown) miniDropdown.style.display = 'none';
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return;

    if (mapInstance && typeof mapInstance.flyTo === 'function') {
      try {
        mapInstance.flyTo({
          center: [numLng, numLat],
          zoom: Math.max(13, typeof mapInstance.getZoom === 'function' ? mapInstance.getZoom() : 13),
          essential: true
        });
      } catch (err) {
        console.warn('[ABRP Map] flyTo error:', err);
      }
    } else {
      pendingFlyTo = { lng: numLng, lat: numLat, zoom: 14 };
    }

    try {
      const currentPath = window.location.pathname && window.location.pathname !== '/' ? window.location.pathname : '/';
      window.history.replaceState({}, '', `${currentPath}?lat=${numLat.toFixed(5)}&lng=${numLng.toFixed(5)}`);
    } catch (_) {}

    await loadInitialStations(numLat, numLng);
    debouncedRefreshMapPriceTags();
  }

  async function runGeocodeSearch(query, autoPickFirst = false, targetDropdown = dropdown, targetInput = searchInput) {
    const dd = targetDropdown || dropdown;
    const inp = targetInput || searchInput;
    if (!query || query.trim().length < 2) {
      if (dd) dd.style.display = 'none';
      return;
    }
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
      if (!res.ok) return;
      const data = await res.json();
      const items = Array.isArray(data) ? data : (Array.isArray(data?.results) ? data.results : []);
      if (items.length === 0) {
        if (dd) {
          dd.innerHTML = '<div class="evu-dropdown-item" style="opacity:0.7; padding:8px 12px;">Žiadne výsledky</div>';
          dd.style.display = 'block';
        }
        return;
      }
      if (autoPickFirst) {
        const first = items[0];
        const fLat = Number(first.lat);
        const fLng = Number(first.lng ?? first.lon);
        const fName = first.label || first.display_name || first.address || first.city || query;
        if (inp) inp.value = fName;
        if (searchInput && inp !== searchInput) searchInput.value = fName;
        if (miniSearchInput && inp !== miniSearchInput) miniSearchInput.value = fName;
        await selectGeocodeDestination(fLat, fLng, fName);
        return;
      }
      if (dd) {
        dd.innerHTML = items.slice(0, 5).map((r) => {
          const lat = Number(r.lat);
          const lng = Number(r.lng ?? r.lon);
          const label = r.label || r.display_name || r.address || `${lat}, ${lng}`;
          return `
            <div class="evu-dropdown-item" data-lat="${lat}" data-lng="${lng}" data-name="${escapeHtml(label)}">
              📍 ${escapeHtml(label)}
            </div>
          `;
        }).join('');
        dd.style.display = 'block';
        dd.querySelectorAll('.evu-dropdown-item').forEach((el) => {
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            const lat = Number(el.getAttribute('data-lat'));
            const lng = Number(el.getAttribute('data-lng'));
            const name = el.getAttribute('data-name');
            if (inp) inp.value = name;
            if (searchInput && inp !== searchInput) searchInput.value = name;
            if (miniSearchInput && inp !== miniSearchInput) miniSearchInput.value = name;
            selectGeocodeDestination(lat, lng, name);
          });
        });
      }
    } catch (_) {}
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => runGeocodeSearch(e.target.value, false, dropdown, searchInput), 280);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runGeocodeSearch(searchInput.value, true, dropdown, searchInput);
      }
    });
  }

  if (miniSearchInput) {
    miniSearchInput.addEventListener('input', (e) => {
      clearTimeout(miniDebounceTimer);
      miniDebounceTimer = setTimeout(() => runGeocodeSearch(e.target.value, false, miniDropdown, miniSearchInput), 280);
    });

    miniSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runGeocodeSearch(miniSearchInput.value, true, miniDropdown, miniSearchInput);
      }
    });
  }

  document.getElementById('evuBtnSearch')?.addEventListener('click', () => {
    if (searchInput) runGeocodeSearch(searchInput.value, true, dropdown, searchInput);
  });

  miniBtnSearch?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (miniSearchInput) runGeocodeSearch(miniSearchInput.value, true, miniDropdown, miniSearchInput);
  });

  document.querySelectorAll('.evu-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const dest = chip.getAttribute('data-dest');
      if (dest) {
        searchInput.value = dest;
        runGeocodeSearch(dest, true);
      }
    });
  });

  // Boot initial station pricing & check app authentication status
  checkAppAuth().then((auth) => {
    updateAppAuthHudState();
    if (auth.requireAuth && !auth.authenticated) {
      openAppAuthModal(true);
    }
  });

  const initLat = Number(initParams.lat) || 50.0755;
  const initLng = Number(initParams.lng) || 14.4378;
  loadInitialStations(initLat, initLng, initParams.station || null);

  // Mapbox GL Dynamic Price Overlay & Colored Badges
  let mapInstance = null;
  let mapOverlayEl = null;
  let renderedPins = [];
  let isResolvingMapPrices = false;

  function debounce(fn, wait) {
    let timer = null;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  const debouncedRefreshMapPriceTags = debounce(refreshMapPriceTags, 300);

  function updatePinPositions() {
    if (!mapInstance || !mapOverlayEl || renderedPins.length === 0) return;
    const container = typeof mapInstance.getContainer === 'function' ? mapInstance.getContainer() : null;
    const w = container ? container.clientWidth : window.innerWidth;
    const h = container ? container.clientHeight : window.innerHeight;

    for (let i = 0; i < renderedPins.length; i++) {
      const pin = renderedPins[i];
      if (!stationMatchesFilter(pin.station, pin.priceInfo, speedFilter)) {
        pin.el.style.display = 'none';
        continue;
      }
      try {
        const pt = mapInstance.project([pin.lng, pin.lat]);
        if (!pt || pt.x < -60 || pt.x > w + 60 || pt.y < -60 || pt.y > h + 60) {
          pin.el.style.display = 'none';
        } else {
          pin.el.style.display = 'inline-flex';
          pin.el.style.left = `${Math.round(pt.x)}px`;
          pin.el.style.top = `${Math.round(pt.y)}px`;
        }
      } catch (_) {}
    }

    recolorVisiblePinsInViewport();
  }

  /**
   * Evaluates and recolors visible pins dynamically based strictly on visible pins inside current map viewport.
   * If 1 price: all green.
   * If 2 prices: cheaper green, expensive red.
   * If 3+ prices: bottom tertile green, middle tertile yellow, top tertile red.
   */
  function recolorVisiblePinsInViewport() {
    if (!mapInstance || !renderedPins || renderedPins.length === 0) return;
    const container = typeof mapInstance.getContainer === 'function' ? mapInstance.getContainer() : null;
    const w = container ? container.clientWidth : window.innerWidth;
    const h = container ? container.clientHeight : window.innerHeight;

    const visibleItems = [];
    for (let i = 0; i < renderedPins.length; i++) {
      const pin = renderedPins[i];
      if (!stationMatchesFilter(pin.station, pin.priceInfo, speedFilter)) continue;
      try {
        const pt = mapInstance.project([pin.lng, pin.lat]);
        if (pt && pt.x >= 0 && pt.x <= w && pt.y >= 0 && pt.y <= h) {
          const rawSp = Array.isArray(pin.priceInfo?.speedPrices) ? pin.priceInfo.speedPrices : null;
          const matchingSp = rawSp ? filterSpeedPrices(rawSp, speedFilter) : null;
          let effPrice = null;
          const curr = pin.priceInfo?.currency || targetCurrency;
          if (matchingSp && matchingSp.length === 1) {
            effPrice = Number(matchingSp[0].bestPricePerKwh);
          } else if (pin.priceInfo?.bestPricePerKwh != null) {
            effPrice = Number(pin.priceInfo.bestPricePerKwh);
          }
          if (effPrice != null && Number.isFinite(effPrice) && effPrice > 0) {
            const priceNorm = curr === 'EUR' ? effPrice * 24.5 : effPrice;
            visibleItems.push({ pin, effPrice, priceNorm, curr });
          }
        }
      } catch (_) {}
    }

    if (visibleItems.length === 0) return;

    const uniqueSortedPrices = Array.from(new Set(visibleItems.map(v => v.priceNorm))).sort((a, b) => a - b);

    for (const item of visibleItems) {
      let dynamicTier = 'yellow';
      if (uniqueSortedPrices.length === 1) {
        dynamicTier = 'green';
      } else if (uniqueSortedPrices.length === 2) {
        dynamicTier = item.priceNorm === uniqueSortedPrices[0] ? 'green' : 'red';
      } else {
        const p33 = uniqueSortedPrices[Math.floor((uniqueSortedPrices.length - 1) / 3)];
        const p66 = uniqueSortedPrices[Math.floor(((uniqueSortedPrices.length - 1) * 2) / 3)];
        if (item.priceNorm <= p33) {
          dynamicTier = 'green';
        } else if (item.priceNorm <= p66) {
          dynamicTier = 'yellow';
        } else {
          dynamicTier = 'red';
        }
      }

      item.pin.el.classList.remove('tier-green', 'tier-yellow', 'tier-red');
      item.pin.el.classList.add(`tier-${dynamicTier}`);

      const dotEl = item.pin.el.querySelector('.pin-tier-dot');
      if (dotEl) {
        dotEl.textContent = dynamicTier === 'green' ? '🟢' : (dynamicTier === 'yellow' ? '🟡' : '🔴');
      }
    }
  }

  let hasPendingRefresh = false;

  async function refreshMapPriceTags() {
    if (!mapInstance) {
      setTimeout(refreshMapPriceTags, 350);
      return;
    }
    if (isResolvingMapPrices) {
      hasPendingRefresh = true;
      return;
    }
    try {
      let bounds = null;
      let center = null;
      try {
        bounds = typeof mapInstance.getBounds === 'function' ? mapInstance.getBounds() : null;
        center = typeof mapInstance.getCenter === 'function' ? mapInstance.getCenter() : null;
      } catch (_) {}
      if (!bounds || !center) {
        setTimeout(refreshMapPriceTags, 350);
        return;
      }

      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      const latDiff = Math.abs(ne.lat - sw.lat) * 111 / 2;
      const lngDiff = Math.abs(ne.lng - sw.lng) * 111 * Math.cos(center.lat * Math.PI / 180) / 2;
      const radiusKm = Math.min(120, Math.max(5, Math.round(Math.hypot(latDiff, lngDiff))));

      isResolvingMapPrices = true;

      const q = new URLSearchParams({
        nearLat: String(center.lat.toFixed(5)),
        nearLng: String(center.lng.toFixed(5)),
        radiusKm: String(radiusKm),
        limit: '80'
      });
      if (speedFilter && speedFilter !== 'ALL') {
        q.set('speed', speedFilter);
      }

      let dbStations = [];
      try {
        const res = await fetch(`/api/stations?${q.toString()}`);
        if (res.ok) {
          const data = await res.json();
          dbStations = Array.isArray(data) ? data : (data.stations || []);
        }
      } catch (_) {}

      // Collect all discovered ABRP stations visible within current viewport bounds (plus small padding)
      const padLat = Math.abs(ne.lat - sw.lat) * 0.15 + 0.02;
      const padLng = Math.abs(ne.lng - sw.lng) * 0.15 + 0.02;
      const minLat = Math.min(sw.lat, ne.lat) - padLat;
      const maxLat = Math.max(sw.lat, ne.lat) + padLat;
      const minLng = Math.min(sw.lng, ne.lng) - padLng;
      const maxLng = Math.max(sw.lng, ne.lng) + padLng;

      const discoveredVisible = [];
      for (const st of discoveredAbrpStations.values()) {
        const sLat = Number(st.lat);
        const sLng = Number(st.lng);
        if (sLat >= minLat && sLat <= maxLat && sLng >= minLng && sLng <= maxLng) {
          discoveredVisible.push(st);
        }
      }

      // Merge DB stations, discovered ABRP stations, and activeStation
      const stationMap = new Map();
      dbStations.forEach((s) => stationMap.set(String(s.id), s));
      discoveredVisible.forEach((s) => {
        const sid = String(s.id);
        if (!stationMap.has(sid)) {
          stationMap.set(sid, s);
        }
      });
      if (activeStation && Number.isFinite(activeStation.lat) && Number.isFinite(activeStation.lng)) {
        const asId = String(activeStation.id || `ST_${activeStation.lat}_${activeStation.lng}`);
        stationMap.set(asId, activeStation);
      }

      const stations = Array.from(stationMap.values());
      if (stations.length === 0) return;

      const lightStations = stations.slice(0, 150).map((s) => ({
        id: s.id,
        abrpId: s.abrpId,
        name: s.name,
        operator: s.operator,
        network: s.network,
        networkName: s.networkName,
        country: s.country,
        lat: s.lat,
        lng: s.lng,
        maxPowerKw: s.maxPowerKw,
        technologies: s.technologies,
        ports: Array.isArray(s.ports) ? s.ports.slice(0, 10).map((p) => ({ id: p.id, powerKw: p.powerKw, technology: p.technology })) : []
      }));

      let priceMap = {};
      try {
        const resolveRes = await fetch('/api/stations/prices/resolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stations: lightStations,
            days: cacheDays,
            sessionParams: {
              technology: simTech,
              kwh: simKwh,
              minutes: simMinutes,
              targetCurrency
            }
          })
        });
        if (resolveRes.ok) {
          const resolveData = await resolveRes.json();
          priceMap = resolveData?.stations || {};
          if (resolveData && Array.isArray(resolveData.providerErrors)) {
            activeProviderErrors = resolveData.providerErrors;
            renderProviderWarningBanner(activeProviderErrors);
          }
        }
      } catch (err) {
        console.warn('[ABRP Map Price Overlay] Resolve fallback to station data:', err);
      }

      if (!mapOverlayEl || !mapOverlayEl.parentElement || !document.contains(mapOverlayEl)) {
        initOverlayContainer(mapInstance);
      }
      if (!mapOverlayEl) {
        setTimeout(refreshMapPriceTags, 350);
        return;
      }

      mapOverlayEl.innerHTML = '';
      renderedPins = [];

      // Calculate min & max prices across all stations visible in current zoom
      const zoomPricesCzk = [];
      stations.forEach((st) => {
        let pInfo = priceMap[st.id] ||
          priceMap[`${st.lat}_${st.lng}`] ||
          (st.abrpId && priceMap[`ABRP_${st.abrpId}`]) ||
          (st.abrpId && priceMap[st.abrpId]);
        if (!pInfo && st.bestPrice) {
          const effKwh = Number(st.bestPrice.effectivePricePerKwh) || (st.bestPrice.totalPrice ? Number((st.bestPrice.totalPrice / (simKwh || 40)).toFixed(2)) : null);
          if (effKwh) {
            pInfo = {
              bestPricePerKwh: effKwh,
              currency: st.bestPrice.currency || targetCurrency
            };
          }
        }
        if (pInfo && pInfo.bestPricePerKwh > 0) {
          const c = pInfo.currency || targetCurrency;
          const czk = c === 'EUR' ? pInfo.bestPricePerKwh * 24.5 : pInfo.bestPricePerKwh;
          zoomPricesCzk.push(czk);
        }
      });

      if (zoomPricesCzk.length >= 2) {
        currentZoomMinPrice = Math.min(...zoomPricesCzk);
        currentZoomMaxPrice = Math.max(...zoomPricesCzk);
      } else if (zoomPricesCzk.length === 1) {
        currentZoomMinPrice = zoomPricesCzk[0];
        currentZoomMaxPrice = zoomPricesCzk[0];
      } else {
        currentZoomMinPrice = null;
        currentZoomMaxPrice = null;
      }

      stations.forEach((st) => {
        let priceInfo = priceMap[st.id] ||
          priceMap[`${st.lat}_${st.lng}`] ||
          (st.abrpId && priceMap[`ABRP_${st.abrpId}`]) ||
          (st.abrpId && priceMap[st.abrpId]);
        if (!priceInfo && st.bestPrice) {
          const effKwh = Number(st.bestPrice.effectivePricePerKwh) || (st.bestPrice.totalPrice ? Number((st.bestPrice.totalPrice / (simKwh || 40)).toFixed(2)) : null);
          if (effKwh) {
            priceInfo = {
              bestPricePerKwh: effKwh,
              currency: st.bestPrice.currency || targetCurrency,
              bestOperator: st.bestPrice.cardOwner || st.bestPrice.network || st.operator || st.network,
              tier: st.bestPrice.tier || (effKwh <= 9.0 ? 'green' : (effKwh <= 14.5 ? 'yellow' : 'red')),
              maxPowerKw: st.maxPowerKw
            };
          }
        }
        if (!priceInfo || priceInfo.bestPricePerKwh == null) return;

        // Apply dynamic zoom-relative tier
        const czkVal = (priceInfo.currency || targetCurrency) === 'EUR' ? priceInfo.bestPricePerKwh * 24.5 : priceInfo.bestPricePerKwh;
        const dynTier = getPriceTier(czkVal);
        priceInfo.tier = dynTier.tier;
        if (Array.isArray(priceInfo.speedPrices)) {
          priceInfo.speedPrices.forEach((sp) => {
            const spCzk = (priceInfo.currency || targetCurrency) === 'EUR' ? sp.bestPricePerKwh * 24.5 : sp.bestPricePerKwh;
            sp.tier = getPriceTier(spCzk).tier;
          });
        }

        // Deduplicate overlapping pins from different providers (OSM, MPO, ABRP) for the same physical location
        let duplicateExistingPin = null;
        const isDuplicateSameSpot = renderedPins.some((rp) => {
          const dLat = Math.abs(rp.lat - Number(st.lat));
          const dLng = Math.abs(rp.lng - Number(st.lng));
          // Further than ~120m - definitely different location
          if (dLat >= 0.0012 || dLng >= 0.0018) return false;

          // Close physical proximity (< ~45 meters): definitely same physical location
          if (dLat < 0.0004 && dLng < 0.00055) {
            duplicateExistingPin = rp;
            return true;
          }

          const op1 = String(rp.station.operator || rp.station.network || rp.priceInfo?.bestOperator || '').toLowerCase();
          const op2 = String(st.operator || st.network || priceInfo?.bestOperator || '').toLowerCase();
          const nm1 = String(rp.station.name || '').toLowerCase();
          const nm2 = String(st.name || '').toLowerCase();
          const kw1 = Number(rp.station.maxPowerKw) || Number(rp.priceInfo?.maxPowerKw) || 0;
          const kw2 = Number(st.maxPowerKw) || Number(priceInfo?.maxPowerKw) || 0;

          const isGen1 = !op1 || op1.includes('ostatn') || op1.includes('nezávisl') || op1.includes('unknown');
          const isGen2 = !op2 || op2.includes('ostatn') || op2.includes('nezávisl') || op2.includes('unknown');

          // Within ~40m: generic operator or operator match
          if (dLat < 0.0004 && dLng < 0.0006) {
            if (isGen1 || isGen2 || op1 === op2 || op1.includes(op2.slice(0, 5)) || op2.includes(op1.slice(0, 5))) {
              duplicateExistingPin = rp;
              return true;
            }
          }

          // Within ~130m: same brand/operator (e.g. Lidl, Supercharger, IONITY, PRE POINT, CEZ, E.ON)
          const brandPatterns = ['lidl', 'kaufland', 'supercharger', 'tesla', 'ionity', 'cez', 'čez', 'pre', 'e.on', 'eon', 'zse'];
          for (const bp of brandPatterns) {
            if ((op1.includes(bp) || nm1.includes(bp)) && (op2.includes(bp) || nm2.includes(bp))) {
              duplicateExistingPin = rp;
              return true;
            }
          }

          // Within ~130m: if resolved bestOperator is identical and power is identical
          if (dLat < 0.0012 && dLng < 0.0018) {
            const sameResolvedOp = rp.priceInfo?.bestOperator && priceInfo?.bestOperator &&
              String(rp.priceInfo.bestOperator).toLowerCase() === String(priceInfo.bestOperator).toLowerCase();
            const sameKw = kw1 === kw2 || Math.abs(kw1 - kw2) <= 5;
            if (sameResolvedOp && sameKw) {
              duplicateExistingPin = rp;
              return true;
            }
          }

          return false;
        });

        if (isDuplicateSameSpot) {
          // If existing pin had generic/unknown operator or incoming is ABRP station, upgrade existing pin
          if (duplicateExistingPin) {
            const isCurAbrp = String(duplicateExistingPin.station.id).startsWith('ABRP_');
            const isNewAbrp = String(st.id).startsWith('ABRP_');
            if (!isCurAbrp && isNewAbrp) {
              const curOp = duplicateExistingPin.station.operator || duplicateExistingPin.station.network;
              duplicateExistingPin.station = {
                ...st,
                operator: (curOp && !curOp.includes('ostatn') && !curOp.includes('nezávisl') && !curOp.includes('Verejn')) ? curOp : (st.operator || st.network)
              };
              duplicateExistingPin.priceInfo = priceInfo;
              duplicateExistingPin.lat = Number(st.lat);
              duplicateExistingPin.lng = Number(st.lng);
              duplicateExistingPin.el.setAttribute('data-station-id', String(st.id));
              duplicateExistingPin.el.innerHTML = renderPinHtml(duplicateExistingPin.station, priceInfo, speedFilter);
            } else {
              const curOp = String(duplicateExistingPin.station.operator || duplicateExistingPin.station.network || '').toLowerCase();
              const newOp = String(st.operator || st.network || '').toLowerCase();
              const isCurGeneric = !curOp || curOp.includes('ostatn') || curOp.includes('nezávisl') || curOp.includes('verejn');
              const isNewGeneric = !newOp || newOp.includes('ostatn') || newOp.includes('nezávisl') || newOp.includes('verejn');
              if (isCurGeneric && !isNewGeneric) {
                duplicateExistingPin.station = st;
                duplicateExistingPin.priceInfo = priceInfo;
                duplicateExistingPin.el.innerHTML = renderPinHtml(st, priceInfo, speedFilter);
              }
            }
          }
          return;
        }

        const tier = priceInfo.tier || 'yellow';
        const stKw = Number(st.maxPowerKw) || Number(priceInfo.maxPowerKw) || 50;
        const isSelected = activeStation && String(activeStation.id) === String(st.id);
        const matchesSpeed = stationMatchesFilter(st, priceInfo, speedFilter);
        const isMissing = isStationMissingInAbrp(st);

        const pinEl = document.createElement('div');
        pinEl.className = `ev-map-price-pin tier-${tier}${isSelected ? ' selected' : ''}${isMissing ? ' ev-missing-abrp-pin' : ''}`;
        pinEl.setAttribute('data-station-id', String(st.id));
        pinEl.style.display = matchesSpeed ? 'inline-flex' : 'none';

        const rawSp = Array.isArray(priceInfo.speedPrices) ? priceInfo.speedPrices : null;
        const matchingSp = rawSp ? filterSpeedPrices(rawSp, speedFilter) : null;
        let titleStr = matchingSp && matchingSp.length > 0
          ? `${st.name || ''} • ` + matchingSp.map(sp => `${sp.powerKw} kW: ${sp.bestPricePerKwh.toFixed(2)} ${priceInfo.currency || targetCurrency}/kWh (${sp.bestOperator})`).join(' | ')
          : `${st.name || ''} • ⚡ ${stKw} kW • ${Number(priceInfo.bestPricePerKwh).toFixed(2)} ${priceInfo.currency || targetCurrency}/kWh (${priceInfo.bestOperator || ''})`;
        if (isMissing) {
          titleStr = `📍 [Doplnený pinpoint] ${titleStr} (Táto reálna nabíjacia stanica nie je v mapách ABRP)`;
        }
        pinEl.setAttribute('title', titleStr);
        pinEl.innerHTML = renderPinHtml(st, priceInfo, speedFilter);

        pinEl.addEventListener('click', (e) => {
          e.stopPropagation();
          activeStation = st;
          updateStationPricingUI();
          if (mapOverlayEl) {
            mapOverlayEl.querySelectorAll('.ev-map-price-pin').forEach((p) => p.classList.remove('selected'));
          }
          pinEl.classList.add('selected');
          triggerAbrpMapClick(st);
        });

        mapOverlayEl.appendChild(pinEl);
        renderedPins.push({
          station: st,
          priceInfo: priceInfo,
          el: pinEl,
          lng: Number(st.lng),
          lat: Number(st.lat)
        });
      });

      updatePinPositions();
      updateDynamicTimeFilters(renderedPins);
    } catch (err) {
      console.warn('[ABRP Map Price Overlay] Error:', err);
    } finally {
      isResolvingMapPrices = false;
      if (hasPendingRefresh) {
        hasPendingRefresh = false;
        setTimeout(refreshMapPriceTags, 150);
      }
    }
  }

  function initOverlayContainer(map) {
    const container = (map && typeof map.getContainer === 'function') ? map.getContainer() : (document.querySelector('.mapboxgl-map') || document.body);
    if (!container) return null;

    // Clean up any stale/orphan overlays
    const existingOverlays = document.querySelectorAll('#evAbrpPriceOverlay');
    if (existingOverlays.length > 0) {
      existingOverlays.forEach((el, idx) => {
        if (idx === 0 && el.parentElement === container) {
          mapOverlayEl = el;
        } else {
          el.remove();
        }
      });
    }

    if (!mapOverlayEl || !mapOverlayEl.parentElement) {
      const overlay = document.createElement('div');
      overlay.id = 'evAbrpPriceOverlay';
      overlay.className = 'ev-abrp-price-overlay';
      container.appendChild(overlay);
      mapOverlayEl = overlay;
    }
    return mapOverlayEl;
  }

  let initialRefreshSweepTimer = null;

  function initMapPriceOverlay(map) {
    if (!map || map.__evOverlayInitialized) return;
    map.__evOverlayInitialized = true;
    mapInstance = map;
    initOverlayContainer(map);

    if (pendingFlyTo) {
      try {
        map.flyTo({
          center: [pendingFlyTo.lng, pendingFlyTo.lat],
          zoom: pendingFlyTo.zoom || 14,
          essential: true
        });
        pendingFlyTo = null;
      } catch (_) {}
    }

    if (typeof map.on === 'function') {
      map.on('move', updatePinPositions);
      map.on('zoom', updatePinPositions);
      map.on('rotate', updatePinPositions);
      map.on('pitch', updatePinPositions);
      map.on('resize', () => {
        updatePinPositions();
        updateDynamicTimeFilters(renderedPins);
        debouncedRefreshMapPriceTags();
      });
      map.on('moveend', debounce(refreshMapPriceTags, 250));
      map.on('idle', debounce(refreshMapPriceTags, 300));
      map.on('load', refreshMapPriceTags);
    }

    refreshMapPriceTags();
    setTimeout(refreshMapPriceTags, 400);
    setTimeout(refreshMapPriceTags, 1000);
    setTimeout(refreshMapPriceTags, 2500);

    // Initial sweep to guarantee pins appear even before any user pan/zoom
    let sweepCount = 0;
    if (initialRefreshSweepTimer) clearInterval(initialRefreshSweepTimer);
    initialRefreshSweepTimer = setInterval(() => {
      sweepCount++;
      if (renderedPins.length > 0 || sweepCount > 15) {
        clearInterval(initialRefreshSweepTimer);
        initialRefreshSweepTimer = null;
      } else {
        refreshMapPriceTags();
      }
    }, 1200);
  }

  function hookMapboxInstance() {
    function tryHook(map) {
      if (map && typeof map.project === 'function') {
        initMapPriceOverlay(map);
        return true;
      }
      return false;
    }

    if (tryHook(window.__EV_MAPBOX_MAP__)) return;

    window.addEventListener('ev-mapbox-map-ready', (ev) => {
      if (ev.detail) tryHook(ev.detail);
    });

    // Vector B: Direct Metro require if Mapbox module is in registry (6766 in ABRP 8.0.3, 255/6085 in other builds)
    function scanMetroRegistry() {
      try {
        if (typeof window.__r === 'function') {
          const modIds = [6766, 255, 6085];
          for (const modId of modIds) {
            try {
              const mb = window.__r(modId);
              const mClass = mb?.Map || mb?.default?.Map;
              if (typeof mClass === 'function') {
                if (!mClass.__evConstructorHooked) {
                  mClass.__evConstructorHooked = true;
                  function EvMapWrapper() {
                    let inst;
                    try {
                      inst = (typeof Reflect !== 'undefined' && Reflect.construct)
                        ? Reflect.construct(mClass, arguments, new.target || EvMapWrapper)
                        : new (mClass.bind.apply(mClass, [null].concat(Array.prototype.slice.call(arguments))))();
                    } catch (e) {
                      inst = new mClass(arguments[0], arguments[1], arguments[2]);
                    }
                    tryHook(inst);
                    return inst;
                  }
                  EvMapWrapper.prototype = mClass.prototype;
                  try {
                    Object.setPrototypeOf(EvMapWrapper, mClass);
                  } catch (_) {}
                  if (mb.Map) mb.Map = EvMapWrapper;
                  if (mb.default && mb.default.Map) mb.default.Map = EvMapWrapper;
                }

                if (mClass.prototype && !mClass.__evProtoHooked) {
                  mClass.__evProtoHooked = true;
                  const protoMethods = ['_calcMatrices', '_constrain', 'resize', 'getBounds', 'getCenter', 'project', 'unproject', 'getContainer', 'getCanvasContainer', 'setCenter', 'jumpTo', 'flyTo', 'easeTo', 'on', 'once'];
                  for (const mName of protoMethods) {
                    const origM = mClass.prototype[mName];
                    if (typeof origM === 'function') {
                      mClass.prototype[mName] = function() {
                        tryHook(this);
                        return origM.apply(this, arguments);
                      };
                    }
                  }
                }
              }
            } catch (_) {}
          }
        }
      } catch (_) {}
    }
    scanMetroRegistry();

    // Vector C: DOM inspection (container, controls, canvas, React Fiber)
    function scanDomForMap() {
      if (tryHook(window.__EV_MAPBOX_MAP__)) return true;

      // 1. Direct container properties
      const mapDom = document.querySelector('.mapboxgl-map');
      if (mapDom && (mapDom._map || mapDom.__map)) {
        if (tryHook(mapDom._map || mapDom.__map)) return true;
      }

      // 2. Mapbox controls (.mapboxgl-ctrl stores control._map)
      const controls = document.querySelectorAll('.mapboxgl-ctrl');
      for (let i = 0; i < controls.length; i++) {
        const c = controls[i];
        if (c && c._map && tryHook(c._map)) return true;
      }

      // 3. Mapbox canvas and canvas container
      const canvasEl = document.querySelector('.mapboxgl-canvas');
      if (canvasEl && (canvasEl._map || canvasEl.__map) && tryHook(canvasEl._map || canvasEl.__map)) return true;
      const canvasCont = document.querySelector('.mapboxgl-canvas-container');
      if (canvasCont && (canvasCont._map || canvasCont.__map) && tryHook(canvasCont._map || canvasCont.__map)) return true;

      // 4. React Fiber on .mapboxgl-map, .mapboxgl-canvas, or .mapboxgl-canvas-container
      const targets = [mapDom, canvasEl, canvasCont].filter(Boolean);
      for (const t of targets) {
        for (const k in t) {
          if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
            let fiber = t[k];
            let depth = 0;
            while (fiber && depth < 30) {
              const cand = fiber.memoizedProps?.map ||
                fiber.memoizedState?.map ||
                fiber.stateNode?.map ||
                fiber.stateNode?._map ||
                fiber.memoizedProps?._map;
              if (cand && tryHook(cand)) return true;

              // Check React functional component hook linked list (useRef, useState)
              let hook = fiber.memoizedState;
              let hookDepth = 0;
              while (hook && hookDepth < 25) {
                const hookCand = hook.memoizedState?.current || hook.memoizedState;
                if (hookCand && tryHook(hookCand)) return true;
                hook = hook.next;
                hookDepth++;
              }

              fiber = fiber.return;
              depth++;
            }
          }
        }
      }
      return false;
    }

    if (scanDomForMap()) return;

    // Vector D: MutationObserver for map container insertion
    try {
      const observer = new MutationObserver(() => {
        if (scanDomForMap()) {
          observer.disconnect();
        }
      });
      observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    } catch (_) {}

    // Vector E: Polling interval
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      scanMetroRegistry();
      if (scanDomForMap() || attempts > 120) {
        clearInterval(interval);
      }
    }, 250);
  }

  hookMapboxInstance();
})();
