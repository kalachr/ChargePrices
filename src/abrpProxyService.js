'use strict';

if (!process.env.NODE_TLS_REJECT_UNAUTHORIZED) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const fs = require('fs');
const path = require('path');
const { ensureFreshAbrpSession } = require('./abrpAuthService');

/**
 * Server-Side ABRP Screen & Static Asset Mapping Service
 *
 * Maps https://abetterrouteplanner.com directly onto the local Node.js origin
 * (Zero cross-origin iframe, zero Storage Partitioning, zero X-Frame-Options: DENY).
 * Pre-seeds localforage IndexedDB ('persist:@iternio-abrp-v2') with fresh OAuth2
 * tokens before ABRP's Expo bundle boots, so ABRP opens 100% natively logged in
 * inside the exact same browser window alongside the EV Charging Price HUD.
 */

const ABRP_ORIGIN = 'https://abetterrouteplanner.com';

const ASSET_MIME_MAP = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

// Bounded in-memory cache for immutable ABRP hashed assets (_expo/static/*, /assets/*)
const MAX_CACHE_ENTRIES = 80;
const MAX_CACHE_BYTES = 64 * 1024 * 1024; // 64 MB
const assetCache = new Map();
let currentCacheBytes = 0;

const ABRP_CACHE_FILE = path.resolve(__dirname, '../data/abrp_index_cache.html');
let cachedIndexHtml = null;
let cachedIndexAt = 0;
const INDEX_HTML_TTL_MS = 10 * 60 * 1000; // 10 minutes

function isAbrpAssetPath(pathname) {
  if (!pathname || typeof pathname !== 'string') return false;
  return (
    pathname.startsWith('/_expo/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/site-assets/') ||
    pathname.startsWith('/icon/') ||
    pathname === '/favicon-192.png' ||
    pathname === '/apple-touch-icon.png'
  );
}

function putAssetCache(key, entry) {
  if (entry.buffer.length > 25 * 1024 * 1024) return; // skip gigantic files > 25 MB
  while (
    assetCache.size >= MAX_CACHE_ENTRIES ||
    (currentCacheBytes + entry.buffer.length > MAX_CACHE_BYTES && assetCache.size > 0)
  ) {
    const oldestKey = assetCache.keys().next().value;
    const oldest = assetCache.get(oldestKey);
    if (oldest) currentCacheBytes -= oldest.buffer.length;
    assetCache.delete(oldestKey);
  }
  assetCache.set(key, entry);
  currentCacheBytes += entry.buffer.length;
}

async function proxyAbrpAsset(pathname, search, res, method = 'GET') {
  const cacheKey = `${pathname}${search || ''}`;
  const isHead = method === 'HEAD';
  const cached = assetCache.get(cacheKey);
  if (cached) {
    res.writeHead(200, {
      'Content-Type': cached.contentType,
      'Content-Length': cached.buffer.length,
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*'
    });
    if (isHead) {
      res.end();
    } else {
      res.end(cached.buffer);
    }
    return;
  }

  const upstreamUrl = `${ABRP_ORIGIN}${pathname}${search || ''}`;
  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: isHead ? 'HEAD' : 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: '*/*'
      },
      signal: AbortSignal.timeout(25000)
    });

    if (!upstreamRes.ok) {
      res.writeHead(upstreamRes.status, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(isHead ? undefined : `Upstream ABRP asset returned ${upstreamRes.status}`);
      return;
    }

    const ext = path.extname(pathname).toLowerCase();
    const contentType =
      ASSET_MIME_MAP[ext] ||
      upstreamRes.headers.get('content-type') ||
      'application/octet-stream';

    if (isHead) {
      const contentLength = upstreamRes.headers.get('content-length');
      const headHeaders = {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*'
      };
      if (contentLength) headHeaders['Content-Length'] = contentLength;
      res.writeHead(200, headHeaders);
      res.end();
      return;
    }

    const arrayBuf = await upstreamRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);

    putAssetCache(cacheKey, { buffer, contentType });

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': buffer.length,
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(buffer);
  } catch (err) {
    const ext = path.extname(pathname).toLowerCase();
    if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp' || ext === '.ico') {
      // Fallback 1x1 transparent PNG if upstream ABRP network is unreachable
      const fallbackPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': fallbackPng.length,
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(isHead ? undefined : fallbackPng);
      return;
    }
    if (ext === '.js') {
      const emptyJs = Buffer.from('/* ABRP offline asset placeholder */');
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Content-Length': emptyJs.length,
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(isHead ? undefined : emptyJs);
      return;
    }
    res.writeHead(502, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(isHead ? undefined : JSON.stringify({ ok: false, error: `ABRP asset proxy failed: ${err.message}` }));
  }
}

async function fetchAbrpIndexHtml() {
  const now = Date.now();
  if (cachedIndexHtml && now - cachedIndexAt < INDEX_HTML_TTL_MS) {
    return cachedIndexHtml;
  }

  try {
    const upstreamRes = await fetch(`${ABRP_ORIGIN}/`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml'
      },
      signal: AbortSignal.timeout(15000)
    });

    if (upstreamRes.ok) {
      const html = await upstreamRes.text();
      if (html && html.includes('_expo/static')) {
        cachedIndexHtml = html;
        cachedIndexAt = now;
        try {
          fs.writeFileSync(ABRP_CACHE_FILE, html, 'utf8');
        } catch (_) {}
        return html;
      }
    }
  } catch (fetchErr) {
    console.warn('[ABRP Proxy] Live fetch failed, attempting disk cache fallback:', fetchErr.message);
  }

  // 1. Fallback to persisted disk cache if live fetch failed
  if (fs.existsSync(ABRP_CACHE_FILE)) {
    try {
      const diskHtml = fs.readFileSync(ABRP_CACHE_FILE, 'utf8');
      if (diskHtml && diskHtml.includes('_expo/static')) {
        cachedIndexHtml = diskHtml;
        cachedIndexAt = now;
        return diskHtml;
      }
    } catch (_) {}
  }

  // 2. Fallback to previously cached in-memory HTML if available
  if (cachedIndexHtml) {
    return cachedIndexHtml;
  }

  throw new Error('ABRP index unavailable (live fetch failed and no disk cache found)');
}

function buildAuthBootstrapScript(authData, initParams, includeHud) {
  const safeAuthJson = JSON.stringify(authData).replace(/<\//g, '<\\/');
  const safeInitJson = JSON.stringify(initParams || {}).replace(/<\//g, '<\\/');

  return `
<script id="ev-abrp-server-bootstrap">
(function() {
  'use strict';

  window.__ABRP_SERVER_AUTH__ = ${safeAuthJson};
  window.__EV_HUD_INIT__ = ${safeInitJson};
  window.__EV_ABRP_STORE__ = null;
  window.__EV_MAPBOX_MAP__ = null;

  // Intercept global mapboxgl to capture Mapbox GL map instance immediately upon creation
  var _realMapboxGl = undefined;
  try {
    Object.defineProperty(window, 'mapboxgl', {
      configurable: true,
      enumerable: true,
      get: function() { return _realMapboxGl; },
      set: function(val) {
        _realMapboxGl = val;
        try {
          if (val && typeof val.Map === 'function' && !val.Map.__evHooked) {
            var OrigMap = val.Map;
            val.Map = function EvMapboxMap(options) {
              options = options || {};
              var origTransformRequest = options.transformRequest;
              options.transformRequest = function(url, resourceType) {
                if (resourceType === 'Glyphs' || (typeof url === 'string' && url.indexOf('api.mapbox.com/fonts/v1/') !== -1)) {
                  if (url.indexOf('Noto%20Sans%20Regular') !== -1 || url.indexOf('Noto Sans Regular') !== -1) {
                    url = url.replace(/Noto%20Sans%20Regular|Noto Sans Regular/g, 'Open%20Sans%20Regular,Arial%20Unicode%20MS%20Regular');
                  }
                }
                if (typeof origTransformRequest === 'function') {
                  return origTransformRequest(url, resourceType);
                }
                return { url: url };
              };
              var instance = new OrigMap(options);
              window.__EV_MAPBOX_MAP__ = instance;
              try {
                window.dispatchEvent(new CustomEvent('ev-mapbox-map-ready', { detail: instance }));
              } catch (_) {}
              return instance;
            };
            val.Map.prototype = OrigMap.prototype;
            val.Map.__evHooked = true;
            for (var k in OrigMap) {
              if (Object.prototype.hasOwnProperty.call(OrigMap, k)) {
                val.Map[k] = OrigMap[k];
              }
            }
          }
        } catch (_) {}
      }
    });
  } catch (_) {}

  // 1. Intercept Metro __d module registry non-destructively to capture AbrpStore & Mapbox Map reference
  var origDefine = undefined;
  Object.defineProperty(window, '__d', {
    configurable: true,
    enumerable: true,
    get: function() { return origDefine; },
    set: function(fn) {
      if (typeof fn !== 'function') {
        origDefine = fn;
        return;
      }
      origDefine = function(factory, moduleId, dependencyMap) {
        var wrappedFactory = function(global, requireFn, importDefault, importAll, moduleObj, exportsObj, depMap) {
          var res = factory(global, requireFn, importDefault, importAll, moduleObj, exportsObj, depMap);
          try {
            var exp = (moduleObj && moduleObj.exports) || exportsObj;
            if (exp) {
              if (exp.AbrpStore && typeof exp.AbrpStore.getState === 'function') {
                window.__EV_ABRP_STORE__ = exp.AbrpStore;
              }
              var mClass = exp.Map || (exp.default && exp.default.Map);
              if (typeof mClass === 'function' && mClass.prototype && !mClass.__evHooked) {
                mClass.__evHooked = true;
                function evCaptureMap(inst) {
                  if (inst && typeof inst.project === 'function') {
                    window.__EV_MAPBOX_MAP__ = inst;
                    try {
                      if (inst._container) {
                        inst._container._map = inst;
                        inst._container.__map = inst;
                      }
                      window.dispatchEvent(new CustomEvent('ev-mapbox-map-ready', { detail: inst }));
                    } catch (_) {}
                  }
                }

                function EvMapWrapper() {
                  var args = Array.prototype.slice.call(arguments);
                  if (args[0] && typeof args[0] === 'object') {
                    var opts = args[0];
                    var origTr = opts.transformRequest;
                    opts.transformRequest = function(url, resourceType) {
                      if (resourceType === 'Glyphs' || (typeof url === 'string' && url.indexOf('api.mapbox.com/fonts/v1/') !== -1)) {
                        if (url.indexOf('Noto%20Sans%20Regular') !== -1 || url.indexOf('Noto Sans Regular') !== -1) {
                          url = url.replace(/Noto%20Sans%20Regular|Noto Sans Regular/g, 'Open%20Sans%20Regular,Arial%20Unicode%20MS%20Regular');
                        }
                      }
                      if (typeof origTr === 'function') {
                        return origTr(url, resourceType);
                      }
                      return { url: url };
                    };
                  }
                  var inst;
                  try {
                    inst = (typeof Reflect !== 'undefined' && Reflect.construct)
                      ? Reflect.construct(mClass, args, new.target || EvMapWrapper)
                      : new (mClass.bind.apply(mClass, [null].concat(args)))();
                  } catch (e) {
                    inst = new mClass(args[0], args[1], args[2]);
                  }
                  evCaptureMap(inst);
                  return inst;
                }
                EvMapWrapper.prototype = mClass.prototype;
                try {
                  Object.setPrototypeOf(EvMapWrapper, mClass);
                } catch (_) {}
                EvMapWrapper.__evHooked = true;

                if (exp.Map) exp.Map = EvMapWrapper;
                if (exp.default && exp.default.Map) exp.default.Map = EvMapWrapper;

                var protoMethods = ['_calcMatrices', '_constrain', 'resize', 'getBounds', 'getCenter', 'project', 'unproject', 'getContainer', 'getCanvasContainer', 'setCenter', 'jumpTo', 'flyTo', 'easeTo', 'on', 'once'];
                for (var pi = 0; pi < protoMethods.length; pi++) {
                  (function(methodName) {
                    var origM = mClass.prototype[methodName];
                    if (typeof origM === 'function') {
                      mClass.prototype[methodName] = function() {
                        evCaptureMap(this);
                        return origM.apply(this, arguments);
                      };
                    }
                  })(protoMethods[pi]);
                }
              }
            }
          } catch (_) {}
          return res;
        };
        return fn(wrappedFactory, moduleId, dependencyMap);
      };
    }
  });

  // 2. Intercept EventSource to proxy /2/tlm through local origin to eliminate CORS status 0 errors
  if (typeof window.EventSource === 'function') {
    var OrigEventSource = window.EventSource;
    window.EventSource = function EvEventSource(url, settings) {
      var finalUrl = url;
      var urlString = typeof url === 'string' ? url : (url && url.href ? url.href : String(url || ''));
      if (urlString.indexOf('api.iternio.com/2/tlm') !== -1) {
        finalUrl = urlString.replace(/https?:\/\/api\.iternio\.com\/2\/tlm/, '/api/abrp/proxy/tlm');
      }
      return new OrigEventSource(finalUrl, settings);
    };
    window.EventSource.prototype = OrigEventSource.prototype;
  }

  // 2b. Intercept XMLHttpRequest to proxy /2/tlm and /1/session/user_visit, mock Firebase, and rewrite missing Mapbox fonts
  if (typeof window.XMLHttpRequest === 'function') {
    var OrigXHR = window.XMLHttpRequest;
    var origXhrOpen = OrigXHR.prototype.open;
    var origXhrSend = OrigXHR.prototype.send;

    OrigXHR.prototype.open = function(method, url) {
      var finalUrl = url;
      if (typeof url === 'string') {
        if (url.indexOf('api.iternio.com/2/tlm') !== -1) {
          finalUrl = url.replace(/https?:\/\/api\.iternio\.com\/2\/tlm/, '/api/abrp/proxy/tlm');
        } else if (url.indexOf('api.iternio.com/1/session/user_visit') !== -1) {
          finalUrl = url.replace(/https?:\/\/api\.iternio\.com\/1\/session\/user_visit/, '/api/abrp/proxy/session/user_visit');
        } else if (url.indexOf('api.mapbox.com/fonts/v1/') !== -1 && (url.indexOf('Noto%20Sans%20Regular') !== -1 || url.indexOf('Noto Sans Regular') !== -1)) {
          finalUrl = url.replace(/Noto%20Sans%20Regular|Noto Sans Regular/g, 'Open%20Sans%20Regular,Arial%20Unicode%20MS%20Regular');
        } else if (url.indexOf('accounts.abetterrouteplanner.com/authorize') !== -1 && url.indexOf('redirect_uri=') !== -1) {
          finalUrl = url.replace(/redirect_uri=[^&]+/g, 'redirect_uri=' + encodeURIComponent('https://abetterrouteplanner.com/abrpAuthRedirect'));
        }
      }
      this.__evUrl = finalUrl;
      this.__evMethod = method;
      return origXhrOpen.apply(this, [method, finalUrl].concat(Array.prototype.slice.call(arguments, 2)));
    };

    OrigXHR.prototype.send = function(body) {
      var url = this.__evUrl || '';
      // Mock Firebase installations and webConfig to prevent 403 console errors
      if (url.indexOf('firebaseinstallations.googleapis.com') !== -1 || url.indexOf('firebase.googleapis.com') !== -1) {
        var self = this;
        setTimeout(function() {
          var mockData = url.indexOf('installations') !== -1
            ? JSON.stringify({ name: "projects/a-better-routeplanner/installations/mock", fid: "mock-fid", refreshToken: "mock", authToken: { token: "mock", expiresIn: "604800s" } })
            : JSON.stringify({ appId: "1:919041029908:web:fe91a6a777b4c15dd63401" });
          try {
            Object.defineProperty(self, 'readyState', { value: 4, writable: true });
            Object.defineProperty(self, 'status', { value: 200, writable: true });
            Object.defineProperty(self, 'statusText', { value: 'OK', writable: true });
            Object.defineProperty(self, 'responseText', { value: mockData, writable: true });
            Object.defineProperty(self, 'response', { value: mockData, writable: true });
          } catch (_) {}
          if (typeof self.onreadystatechange === 'function') self.onreadystatechange();
          if (typeof self.onload === 'function') self.onload();
          try { self.dispatchEvent(new Event('readystatechange')); } catch (_) {}
          try { self.dispatchEvent(new Event('load')); } catch (_) {}
        }, 1);
        return;
      }
      return origXhrSend.apply(this, arguments);
    };
  }

  // 3. Observe fetch responses from api.iternio.com so our HUD reacts live when user clicks a station on ABRP map
  var origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function(input, init) {
      var urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');

      // Intercept accounts.abetterrouteplanner.com/authorize redirect_uri
      if (urlStr.indexOf('accounts.abetterrouteplanner.com/authorize') !== -1 && urlStr.indexOf('redirect_uri=') !== -1) {
        var rewrittenAuthUrl = urlStr.replace(/redirect_uri=[^&]+/g, 'redirect_uri=' + encodeURIComponent('https://abetterrouteplanner.com/abrpAuthRedirect'));
        if (typeof input === 'string') {
          input = rewrittenAuthUrl;
        } else if (input && typeof input === 'object') {
          try { input = new Request(rewrittenAuthUrl, input); } catch (_) { input = rewrittenAuthUrl; }
        }
        urlStr = rewrittenAuthUrl;
      }

      // Mock Firebase installations & webConfig
      if (urlStr.indexOf('firebaseinstallations.googleapis.com') !== -1) {
        return Promise.resolve(new Response(JSON.stringify({
          name: "projects/a-better-routeplanner/installations/mock",
          fid: "mock-fid",
          refreshToken: "mock-refresh",
          authToken: { token: "mock-auth-token", expiresIn: "604800s" }
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      if (urlStr.indexOf('firebase.googleapis.com') !== -1) {
        return Promise.resolve(new Response(JSON.stringify({
          appId: "1:919041029908:web:fe91a6a777b4c15dd63401"
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }

      // Rewrite /2/tlm to proxy
      if (urlStr.indexOf('api.iternio.com/2/tlm') !== -1) {
        var tlmUrl = urlStr.replace(/https?:\/\/api\.iternio\.com\/2\/tlm/, '/api/abrp/proxy/tlm');
        if (typeof input === 'string') {
          input = tlmUrl;
        } else if (input && typeof input === 'object') {
          try { input = new Request(tlmUrl, input); } catch (_) { input = tlmUrl; }
        }
        urlStr = tlmUrl;
      }

      // Rewrite user_visit to proxy
      if (urlStr.indexOf('api.iternio.com/1/session/user_visit') !== -1) {
        var visitUrl = urlStr.replace(/https?:\/\/api\.iternio\.com\/1\/session\/user_visit/, '/api/abrp/proxy/session/user_visit');
        if (typeof input === 'string') {
          input = visitUrl;
        } else if (input && typeof input === 'object') {
          try { input = new Request(visitUrl, input); } catch (_) { input = visitUrl; }
        }
        urlStr = visitUrl;
      }

      // Rewrite Mapbox Noto Sans Regular to Open Sans Regular fallback
      if (urlStr.indexOf('api.mapbox.com/fonts/v1/') !== -1 && (urlStr.indexOf('Noto%20Sans%20Regular') !== -1 || urlStr.indexOf('Noto Sans Regular') !== -1)) {
        var fixedFontUrl = urlStr.replace(/Noto%20Sans%20Regular|Noto Sans Regular/g, 'Open%20Sans%20Regular,Arial%20Unicode%20MS%20Regular');
        if (typeof input === 'string') {
          input = fixedFontUrl;
        } else if (input && typeof input === 'object') {
          try { input = new Request(fixedFontUrl, input); } catch (_) { input = fixedFontUrl; }
        }
        urlStr = fixedFontUrl;
      }
      var p = origFetch.call(this, input, init);
      if (urlStr.indexOf('api.iternio.com/2/charger/') !== -1 ||
          urlStr.indexOf('api.iternio.com/1/session/get_session') !== -1 ||
          urlStr.indexOf('api.iternio.com/2/evse-status') !== -1 ||
          urlStr.indexOf('_evse-status') !== -1) {
        p.then(function(resp) {
          if (!resp || !resp.ok) return;
          resp.clone().json().then(function(json) {
            // Strictly ignore auxiliary non-charging endpoints (amenities, feedback, media, photos, sessions)
            var isAuxiliary = /\/(amenities|feedback|media|photos|reviews|charging-sessions|favorite)/i.test(urlStr);
            if (isAuxiliary) return;

            if (urlStr.indexOf('_get/details') !== -1) {
              window.dispatchEvent(new CustomEvent('ev-abrp-charger-selected', { detail: json }));
            } else if (urlStr.indexOf('/prices') !== -1) {
              window.dispatchEvent(new CustomEvent('ev-abrp-charger-prices', { detail: { url: urlStr, data: json } }));
            } else if (urlStr.indexOf('get_session') !== -1) {
              window.dispatchEvent(new CustomEvent('ev-abrp-session-loaded', { detail: json }));
            } else if (urlStr.indexOf('_evse-status') !== -1) {
              window.dispatchEvent(new CustomEvent('ev-abrp-evse-status', { detail: json }));
            }

            // Capture all discovered ABRP chargers strictly from verified charger endpoints (_search/geopoint, _get/geo-chargers, _get/details, etc.)
            var isBoundingBoxIds = urlStr.indexOf('bounding-boxes/ids') !== -1;
            var isChargerEndpoint = !isBoundingBoxIds && /(_search\/geopoint|_get\/geo-chargers|_get\/details|_get\/chargers|\/chargers)/i.test(urlStr);
            if (isChargerEndpoint && json && (Array.isArray(json.items) || Array.isArray(json.chargers) || Array.isArray(json.result && json.result.chargers))) {
              try {
                window.dispatchEvent(new CustomEvent('ev-abrp-chargers-discovered', { detail: json }));
              } catch (_) {}
            }
          }).catch(function() {});
        }).catch(function() {});
      }
      return p;
    };
  }

  // 4. Pre-seed abrp.auth.session in window.localStorage and localforage IndexedDB ('persist:@iternio-abrp-v2')
  window.__seedAbrpIndexedDbAuth__ = function(auth) {
    return new Promise(function(resolve) {
      var settled = false;
      function done(val) {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      }
      // Safety timeout: Never hang page load under any circumstances
      setTimeout(function() { done(false); }, 400);

      if (!auth || !auth.accessToken) {
        done(false);
        return;
      }

      var issuedAtSec = auth.issuedAt || Math.floor(Date.now() / 1000);
      var expiresInSec = auth.expiresIn || 3600;
      var expirationDateMs = Date.now() + 1000 * expiresInSec;

      // Seed localStorage 'abrp.auth.session' (Native AuthManager storage key used directly by ABRP web)
      try {
        var nativeSession = {
          access_token: auth.accessToken,
          refresh_token: auth.refreshToken || '',
          expiration_date: expirationDateMs,
          is_impersonated: false
        };
        window.localStorage.setItem('abrp.auth.session', JSON.stringify(nativeSession));
      } catch (_) {}

      var tokenResponseObj = {
        accessToken: auth.accessToken,
        idToken: auth.idToken,
        refreshToken: auth.refreshToken,
        scope: auth.scope,
        tokenType: 'bearer',
        issuedAt: issuedAtSec,
        expiresIn: expiresInSec
      };

      var abrpAuthSliceStr = JSON.stringify({
        tokenResponse: tokenResponseObj,
        lastLoginTimestamp: Date.now(),
        isImpersonated: false
      });

      // Seed localStorage 'persist:@iternio-abrp-v2' synchronously
      try {
        var rawPersist = window.localStorage.getItem('persist:@iternio-abrp-v2');
        var parsedPersist = {};
        if (rawPersist) {
          try { parsedPersist = JSON.parse(rawPersist) || {}; } catch (_) { parsedPersist = {}; }
        }
        parsedPersist.abrpAuthentication = abrpAuthSliceStr;
        if (!parsedPersist._persist) {
          parsedPersist._persist = JSON.stringify({ version: 27, rehydrated: true });
        }
        window.localStorage.setItem('persist:@iternio-abrp-v2', JSON.stringify(parsedPersist));
      } catch (_) {}

      if (!window.indexedDB) {
        done(true);
        return;
      }

      function writeToDb(db) {
        try {
          var tx = db.transaction(['keyvaluepairs'], 'readwrite');
          var store = tx.objectStore('keyvaluepairs');
          var getReq = store.get('persist:@iternio-abrp-v2');
          getReq.onsuccess = function() {
            var rootObj = {};
            try {
              if (typeof getReq.result === 'string') {
                rootObj = JSON.parse(getReq.result) || {};
              } else if (getReq.result && typeof getReq.result === 'object') {
                rootObj = Object.assign({}, getReq.result);
              }
            } catch (_) {
              rootObj = {};
            }
            rootObj.abrpAuthentication = abrpAuthSliceStr;
            if (!rootObj._persist) {
              rootObj._persist = JSON.stringify({ version: 27, rehydrated: true });
            }
            store.put(JSON.stringify(rootObj), 'persist:@iternio-abrp-v2');
          };
          tx.oncomplete = function() {
            try { db.close(); } catch (_) {}
            done(true);
          };
          tx.onerror = function() {
            try { db.close(); } catch (_) {}
            done(false);
          };
        } catch (_) {
          try { db.close(); } catch (_) {}
          done(false);
        }
      }

      try {
        var probeReq = window.indexedDB.open('localforage');
        probeReq.onblocked = function() { done(false); };
        probeReq.onsuccess = function() {
          var db = probeReq.result;
          if (db.objectStoreNames.contains('keyvaluepairs')) {
            writeToDb(db);
          } else {
            var nextVer = Math.max(2, (db.version || 1) + 1);
            db.close();
            var upgReq = window.indexedDB.open('localforage', nextVer);
            upgReq.onblocked = function() { done(false); };
            upgReq.onupgradeneeded = function() {
              var udb = upgReq.result;
              if (!udb.objectStoreNames.contains('keyvaluepairs')) {
                udb.createObjectStore('keyvaluepairs');
              }
              if (!udb.objectStoreNames.contains('local-forage-detect-blob-support')) {
                udb.createObjectStore('local-forage-detect-blob-support');
              }
            };
            upgReq.onsuccess = function() {
              writeToDb(upgReq.result);
            };
            upgReq.onerror = function() { done(false); };
          }
        };
        probeReq.onerror = function() { done(false); };
      } catch (_) {
        done(false);
      }
    });
  };

  // 5. Post-boot Redux verification & fallback direct dispatch to Redux store
  window.__verifyOrDispatchAbrpAuth__ = function() {
    var attempts = 0;
    var timer = setInterval(function() {
      attempts++;
      var store = window.__EV_ABRP_STORE__;
      if (store && typeof store.getState === 'function') {
        try {
          var st = store.getState();
          if (st && st.session && st.session.user && st.session.user.id) {
            clearInterval(timer);
            window.dispatchEvent(new CustomEvent('ev-abrp-user-ready', { detail: st.session.user }));
            return;
          }
          if (attempts >= 4 && window.__ABRP_SERVER_AUTH__ && window.__ABRP_SERVER_AUTH__.accessToken) {
            var a = window.__ABRP_SERVER_AUTH__;
            var dispatch = typeof store.dispatch === 'function' ? store.dispatch.bind(store) : (typeof store.getDispatch === 'function' ? store.getDispatch() : null);
            if (dispatch) {
              dispatch({
                type: 'abrpAuthentication/authSessionChanged'
              });
              dispatch({
                type: 'abrpAuthenticationLoggedInAction',
                payload: { method: 'abrp' }
              });
            }
          }
        } catch (_) {}
      }
      if (attempts > 80) clearInterval(timer);
    }, 250);
  };

  // 6. Preserve custom base path (e.g. /ChargePrices) against SPA / Expo routing resets to '/'
  try {
    var initialPathname = window.location.pathname;
    if (initialPathname && initialPathname !== '/') {
      var origReplaceState = window.history.replaceState;
      var origPushState = window.history.pushState;

      var preserveBase = function(url) {
        if (!url) return initialPathname + (window.location.search || '');
        try {
          var target = new URL(url, window.location.href);
          if (target.origin === window.location.origin) {
            if (target.pathname === '/' || (initialPathname.match(/^\/(ChargePrices|ChargingPrices|ChargingPrice|abrp|tesla)/i) && target.pathname === '/')) {
              target.pathname = initialPathname;
              if (!target.search && window.location.search) {
                target.search = window.location.search;
              }
              return target.pathname + target.search + target.hash;
            }
          }
          return url;
        } catch (_) {
          return url;
        }
      };

      window.history.replaceState = function(state, title, url) {
        return origReplaceState.call(window.history, state, title, preserveBase(url));
      };

      window.history.pushState = function(state, title, url) {
        return origPushState.call(window.history, state, title, preserveBase(url));
      };
    }
  } catch (_) {}

  // 6b. Ensure default map center coordinates without reloading
  try {
    var u = new URL(window.location.href);
    var init = window.__EV_HUD_INIT__ || {};
    if (init.lat && init.lng && !u.searchParams.has('center')) {
      u.searchParams.set('center', Number(init.lat).toFixed(5) + ',' + Number(init.lng).toFixed(5));
      u.searchParams.set('plan', 'coords:' + Number(init.lat).toFixed(5) + ',' + Number(init.lng).toFixed(5));
      window.history.replaceState(null, '', u.pathname + '?' + u.searchParams.toString());
    }
  } catch (_) {}

  // 7. Kick off background auth seeding & Redux watcher immediately
  try {
    window.__seedAbrpIndexedDbAuth__(window.__ABRP_SERVER_AUTH__);
  } catch (_) {}
  try {
    window.__verifyOrDispatchAbrpAuth__();
  } catch (_) {}
})();
</script>
${includeHud ? '<link rel="stylesheet" href="/abrp-unified-hud.css" />' : ''}
`;
}

function transformAbrpHtml(rawHtml, authData, initParams, includeHud) {
  const bootstrapHead = buildAuthBootstrapScript(authData, initParams, includeHud);
  const hudScriptTag = includeHud ? '<script src="/abrp-unified-hud.js" defer></script>\n' : '';

  let output = rawHtml.replace('</head>', `${bootstrapHead}\n</head>`);
  output = output.replace('</body>', `${hudScriptTag}</body>`);
  return output;
}

async function serveMappedAbrpScreen(req, res, parsedUrl, options = { includeHud: true }) {
  const includeHud = options.includeHud !== false;
  const authData = await ensureFreshAbrpSession();
  const initParams = Object.fromEntries(parsedUrl.searchParams.entries());

  try {
    const rawHtml = await fetchAbrpIndexHtml();
    const finalHtml = transformAbrpHtml(rawHtml, authData, initParams, includeHud);
    const bodyBuf = Buffer.from(finalHtml, 'utf8');

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': bodyBuf.length,
      'Cache-Control': 'no-store',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    res.end(bodyBuf);
  } catch (err) {
    // Graceful fallback if internet to abetterrouteplanner.com is unreachable
    const bootstrapHead = buildAuthBootstrapScript(authData, initParams, includeHud);
    const fallbackHtml = `<!doctype html>
<html lang="sk">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ABRP + EV Cenník (Offline)</title>
  ${bootstrapHead}
</head>
<body style="margin:0;background:#0f172a;color:#f8fafc;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;">
  <div id="root" style="padding:2rem;text-align:center;">
    <h2>⚠️ Server ABRP je momentálne nedostupný (${err.message})</h2>
    <p>Cenníkový HUD doplnok zostáva plne funkčný z lokálnej 30-dňovej vyrovnávacej pamäte.</p>
    <p><a href="/" style="color:#38bdf8;">← Späť do hlavnej aplikácie</a></p>
  </div>
  ${includeHud ? '<script src="/abrp-unified-hud.js" defer></script>' : ''}
</body>
</html>`;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fallbackHtml);
  }
}

module.exports = {
  isAbrpAssetPath,
  proxyAbrpAsset,
  serveMappedAbrpScreen
};
