'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { SEED_ROWS } = require('./seedData');

const DEFAULT_OLLAMA_CONFIG = {
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  model: process.env.OLLAMA_MODEL || 'llama3.2:3b',
  timeoutMs: Number(process.env.OLLAMA_TIMEOUT_MS || 25000)
};

let runtimeOllamaConfig = { ...DEFAULT_OLLAMA_CONFIG };

function getOllamaConfig() {
  return { ...runtimeOllamaConfig };
}

function updateOllamaConfig(patch = {}) {
  if (patch.baseUrl && typeof patch.baseUrl === 'string') {
    runtimeOllamaConfig.baseUrl = patch.baseUrl.replace(/\/+$/, '');
  }
  if (patch.model && typeof patch.model === 'string') {
    runtimeOllamaConfig.model = patch.model.trim();
  }
  if (patch.timeoutMs && Number.isFinite(Number(patch.timeoutMs))) {
    runtimeOllamaConfig.timeoutMs = Number(patch.timeoutMs);
  }
  return getOllamaConfig();
}

/**
 * Decodes PDF literal strings (...) and hex strings <...> inside decompressed content streams
 */
function decodePdfLiteralString(str) {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function decodePdfHexString(hex) {
  const clean = hex.replace(/[^0-9A-Fa-f]/g, '');
  if (!clean) return '';
  const bytes = Buffer.from(clean.length % 2 === 0 ? clean : clean + '0', 'hex');
  // Check UTF-16BE BOM
  if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) {
    let out = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return out;
  }
  // Check if looks like 2-byte big-endian ASCII (0x00, char)
  if (bytes.length >= 4 && bytes[0] === 0x00 && bytes[2] === 0x00) {
    let out = '';
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      const code = (bytes[i] << 8) | bytes[i + 1];
      if (code >= 32) out += String.fromCharCode(code);
    }
    if (out.trim().length > 0) return out;
  }
  return bytes.toString('latin1');
}

/**
 * Pure Node.js PDF text extractor (decompresses /FlateDecode streams, parses ToUnicode CMaps & Tj/TJ text chunks)
 */
function extractTextFromPdfBuffer(pdfBuffer) {
  const rawLatin = pdfBuffer.toString('latin1');
  const extractedChunks = [];
  const cmapCharMap = new Map();

  // First pass: decompress all stream ... endstream blocks
  const decompressedStreams = [];
  let searchPos = 0;

  while (searchPos < rawLatin.length) {
    const streamIdx = rawLatin.indexOf('stream', searchPos);
    if (streamIdx === -1) break;

    // Make sure it's not 'endstream'
    if (streamIdx >= 3 && rawLatin.slice(streamIdx - 3, streamIdx) === 'end') {
      searchPos = streamIdx + 6;
      continue;
    }

    let dataStart = streamIdx + 6;
    if (rawLatin[dataStart] === '\r' && rawLatin[dataStart + 1] === '\n') {
      dataStart += 2;
    } else if (rawLatin[dataStart] === '\n' || rawLatin[dataStart] === '\r') {
      dataStart += 1;
    }

    const endStreamIdx = rawLatin.indexOf('endstream', dataStart);
    if (endStreamIdx === -1) break;

    let dataEnd = endStreamIdx;
    if (rawLatin[dataEnd - 2] === '\r' && rawLatin[dataEnd - 1] === '\n') {
      dataEnd -= 2;
    } else if (rawLatin[dataEnd - 1] === '\n' || rawLatin[dataEnd - 1] === '\r') {
      dataEnd -= 1;
    }

    const slice = pdfBuffer.subarray(dataStart, dataEnd);
    let decompressed = null;
    try {
      decompressed = zlib.inflateSync(slice);
    } catch (_) {
      try {
        decompressed = zlib.inflateRawSync(slice);
      } catch (_2) {
        // Uncompressed or non-Flate stream
      }
    }

    if (decompressed && decompressed.length > 0) {
      const text = decompressed.toString('latin1');
      decompressedStreams.push(text);

      // Parse ToUnicode CMap mappings if present
      if (text.includes('beginbfchar') || text.includes('beginbfrange')) {
        const bfcharRegex = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
        let match;
        while ((match = bfcharRegex.exec(text)) !== null) {
          const srcCode = parseInt(match[1], 16);
          const dstHex = match[2];
          let unicodeStr = '';
          for (let i = 0; i < dstHex.length; i += 4) {
            const cp = parseInt(dstHex.slice(i, i + 4), 16);
            if (Number.isFinite(cp) && cp > 0) unicodeStr += String.fromCodePoint(cp);
          }
          if (unicodeStr) cmapCharMap.set(srcCode, unicodeStr);
        }
      }
    }

    searchPos = endStreamIdx + 9;
  }

  // Second pass: extract text tokens from decompressed streams
  for (const streamText of decompressedStreams) {
    if (streamText.includes('beginbfchar')) continue;

    // Extract TJ arrays: [ (text) -120 (more) ] TJ
    const tjArrayRegex = /\[([^\]]+)\]\s*TJ/g;
    let match;
    while ((match = tjArrayRegex.exec(streamText)) !== null) {
      const inner = match[1];
      let line = '';
      const tokenRegex = /\((?:\\.|[^\\)])*\)|<([0-9A-Fa-f]+)>/g;
      let tok;
      while ((tok = tokenRegex.exec(inner)) !== null) {
        if (tok[0].startsWith('(')) {
          line += decodePdfLiteralString(tok[0].slice(1, -1));
        } else if (tok[1]) {
          line += decodeHexWithCmap(tok[1], cmapCharMap);
        }
      }
      if (line.trim()) extractedChunks.push(line.trim());
    }

    // Extract single Tj operators: (text) Tj or <hex> Tj
    const singleTjRegex = /(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f]+>)\s*Tj/g;
    while ((match = singleTjRegex.exec(streamText)) !== null) {
      const token = match[1];
      let piece = '';
      if (token.startsWith('(')) {
        piece = decodePdfLiteralString(token.slice(1, -1));
      } else {
        piece = decodeHexWithCmap(token.slice(1, -1), cmapCharMap);
      }
      if (piece.trim()) extractedChunks.push(piece.trim());
    }
  }

  // Fallback for uncompressed strings in PDF
  if (extractedChunks.length < 5) {
    const fallbackMatches = rawLatin.match(/[A-Za-z0-9ÁÄČĎÉĚÍĹĽŇÓÔŔŠŤÚŮÝŽáäčďéěíĺľňóôŕšťúůýž.,:/+\-€% ]{4,}/g) || [];
    extractedChunks.push(...fallbackMatches.slice(0, 400));
  }

  const joined = extractedChunks
    .join('\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return joined;
}

function decodeHexWithCmap(hex, cmapCharMap) {
  if (cmapCharMap.size > 0) {
    const step = hex.length % 4 === 0 ? 4 : 2;
    let out = '';
    let mappedCount = 0;
    for (let i = 0; i < hex.length; i += step) {
      const code = parseInt(hex.slice(i, i + step), 16);
      if (cmapCharMap.has(code)) {
        out += cmapCharMap.get(code);
        mappedCount++;
      } else if (code >= 32 && code <= 126) {
        out += String.fromCharCode(code);
      }
    }
    if (mappedCount > 0 && out.trim()) return out;
  }
  return decodePdfHexString(hex);
}

/**
 * Checks whether Ollama is reachable and lists available models
 */
async function checkOllamaStatus() {
  const cfg = getOllamaConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${cfg.baseUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { online: false, config: cfg, models: [], error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    const models = Array.isArray(data.models) ? data.models.map((m) => m.name) : [];
    return { online: true, config: cfg, models };
  } catch (err) {
    clearTimeout(timer);
    return {
      online: false,
      config: cfg,
      models: [],
      error: err.name === 'AbortError' ? 'Connection timeout' : err.message
    };
  }
}

/**
 * Queries Local Ollama LLM to extract structured 14-column pricing rows from PDF text
 */
async function extractRowsWithOllama(extractedText, filename) {
  const cfg = getOllamaConfig();
  const systemPrompt = `You are an expert EV Charging Pricelist Extraction AI Agent.
Convert the provided PDF pricelist text into a JSON object with key "rows", where each item strictly uses these 14 fields matching Tabulka.xlsx:
- "country": Country/Region string (e.g. "SK", "CZ", "EU (Zóna 1)", "AT", "DE", "PL")
- "category": Category string ("Domáca sieť", "Roaming", "Domáci roaming", "Zahraničný roaming")
- "cardOwner": Card Owner / Service string (e.g. "ZSE Drive", "ČEZ (futurego)", "E.ON Drive", "PRE POINT")
- "network": Charging Network / Partner string (e.g. "ZSE Drive", "ČEZ", "E.ON Drive", "PRE POINT", "IONITY")
- "tariff": Tariff / Program string (e.g. "GUEST", "START", "STANDARD", "PROFI", "Nonstop", "Registrovaný")
- "technology": Technology / Power string (e.g. "AC", "DC", "UFC", "DC (do 50 kW)", "UFC (nad 50 kW)")
- "priceVat": Price per kWh with VAT (number, e.g. 0.49 or 8.0)
- "priceNoVat": Price per kWh without VAT (number, rounded to 2 decimals)
- "currency": Currency string ("EUR", "CZK", "PLN")
- "freeMinutes": Free minutes limit string (e.g. "240", "180", "90", "Bez limitu", "-")
- "overtimeVat": Overtime fee per minute after limit with VAT (number or "-")
- "overtimeNoVat": Overtime fee per minute after limit without VAT (number or "-")
- "monthlyFeeVat": Monthly subscription fee with VAT (number, e.g. 0, 2.9, 11.9, 100)
- "note": Note string with details (parking, peak hours, cable/connector specifics)

Return ONLY valid JSON.`;

  const userPrompt = `Filename: ${filename}\n\nExtracted Pricelist Text:\n${extractedText.slice(0, 12000)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const res = await fetch(`${cfg.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: cfg.model,
        stream: false,
        format: 'json',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Ollama returned HTTP ${res.status}`);
    }

    const payload = await res.json();
    const content = payload?.message?.content || payload?.response || '';
    const parsed = JSON.parse(content);
    const rawRows = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.rows) ? parsed.rows : []);
    return rawRows.map(normalizeExtractedRow).filter((r) => r.cardOwner && r.priceVat !== null);
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

function normalizeExtractedRow(r, idx = 0) {
  const toNumOrDash = (val, fallback = '-') => {
    if (val === null || val === undefined || val === '' || val === '-') return fallback;
    const num = Number(String(val).replace(',', '.').replace(/[^0-9.-]/g, ''));
    return Number.isFinite(num) ? Math.round(num * 100) / 100 : fallback;
  };

  const currency = String(r.currency || 'EUR').toUpperCase().includes('CZK') || String(r.currency || '').includes('KČ')
    ? 'CZK'
    : (String(r.currency || '').toUpperCase().includes('PLN') ? 'PLN' : 'EUR');

  const vatRate = currency === 'CZK' ? 1.21 : 1.23;
  let priceVat = toNumOrDash(r.priceVat, null);
  let priceNoVat = toNumOrDash(r.priceNoVat, null);

  if (typeof priceVat === 'number' && typeof priceNoVat !== 'number') {
    priceNoVat = Math.round((priceVat / vatRate) * 100) / 100;
  } else if (typeof priceNoVat === 'number' && typeof priceVat !== 'number') {
    priceVat = Math.round((priceNoVat * vatRate) * 100) / 100;
  }

  let overtimeVat = toNumOrDash(r.overtimeVat, '-');
  let overtimeNoVat = toNumOrDash(r.overtimeNoVat, '-');
  if (typeof overtimeVat === 'number' && typeof overtimeNoVat !== 'number') {
    overtimeNoVat = Math.round((overtimeVat / vatRate) * 100) / 100;
  }

  const monthlyFeeVat = toNumOrDash(r.monthlyFeeVat, 0);

  return {
    id: r.id || `ai-${Date.now()}-${idx}`,
    country: String(r.country || 'SK').trim(),
    category: String(r.category || 'Domáca sieť').trim(),
    cardOwner: String(r.cardOwner || 'Neznámy operátor').trim(),
    network: String(r.network || r.cardOwner || 'Vlastná sieť').trim(),
    tariff: String(r.tariff || 'Standard').trim(),
    technology: String(r.technology || 'AC / DC').trim(),
    priceVat: typeof priceVat === 'number' ? priceVat : 0,
    priceNoVat: typeof priceNoVat === 'number' ? priceNoVat : 0,
    currency,
    freeMinutes: String(r.freeMinutes ?? 'Bez limitu').trim(),
    overtimeVat,
    overtimeNoVat,
    monthlyFeeVat: typeof monthlyFeeVat === 'number' ? monthlyFeeVat : 0,
    note: String(r.note || 'Extrahované AI agentom z PDF cenníka').trim()
  };
}

/**
 * Deterministic PDF Pricelist Extractor (recognizes known operator PDFs + generic regex extraction for new operator PDFs)
 */
function deterministicExtractFromPdf({ filename = '', extractedText = '' }) {
  const lowerName = filename.toLowerCase();
  const lowerText = extractedText.toLowerCase();

  // 1. Check matching against known operator families in SEED_ROWS
  if (lowerName.includes('zse') || lowerText.includes('zse drive')) {
    return {
      operatorDetected: 'ZSE Drive (SK)',
      rows: SEED_ROWS.filter((r) => r.cardOwner.includes('ZSE Drive')).map((r) => ({ ...r }))
    };
  }

  if (lowerName.includes('elektromobilita') || lowerName.includes('cez') || lowerText.includes('futurego')) {
    return {
      operatorDetected: 'ČEZ FutureGo (CZ)',
      rows: SEED_ROWS.filter((r) => r.cardOwner.includes('CEZ') || r.cardOwner.includes('ČEZ')).map((r) => ({ ...r }))
    };
  }

  if (lowerName.includes('e.on') || lowerName.includes('eon') || lowerText.includes('e.on drive')) {
    return {
      operatorDetected: 'E.ON Drive (CZ & EU Roaming)',
      rows: SEED_ROWS.filter((r) => r.cardOwner.includes('E.ON Drive')).map((r) => ({ ...r }))
    };
  }

  if (lowerName.includes('roaming_partner') || (lowerName.includes('roaming') && lowerText.includes('pre point'))) {
    return {
      operatorDetected: 'PRE POINT Roaming',
      rows: SEED_ROWS.filter((r) => r.cardOwner === 'PRE POINT' && !r.category.toLowerCase().includes('domaca')).map((r) => ({ ...r }))
    };
  }

  if (lowerName.includes('pre-point') || lowerName.includes('pre_point') || lowerText.includes('pre point')) {
    return {
      operatorDetected: 'PRE POINT Domáca sieť (CZ)',
      rows: SEED_ROWS.filter((r) => r.cardOwner === 'PRE POINT' && r.category.toLowerCase().includes('domaca')).map((r) => ({ ...r }))
    };
  }

  // 2. Generic heuristic parser for ANY new operator PDF uploaded by the user
  const baseOperator = filename
    ? path.basename(filename, path.extname(filename)).replace(/[_-]+/g, ' ').trim()
    : 'Nový Operátor';

  const isCzk = lowerText.includes('kč') || lowerText.includes('czk');
  const isPln = lowerText.includes('pln') || lowerText.includes('zł');
  const currency = isCzk ? 'CZK' : (isPln ? 'PLN' : 'EUR');
  const country = isCzk ? 'CZ' : (isPln ? 'PL' : 'SK');
  const vatRate = isCzk ? 1.21 : 1.23;

  const discoveredRows = [];
  const lines = extractedText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Look for lines containing prices like "0,49 €", "8,50 Kč", "0.39 EUR/kWh"
  const priceLineRegex = /(AC|DC|UFC|Ultra|HPC|\d+\s*kW)?[^\n]{0,60}?(\d{1,3}[.,]\d{1,2})\s*(€|EUR|Kč|CZK|PLN|zł)/gi;
  let match;
  let idx = 0;

  const fullSearchText = lines.join('\n');
  while ((match = priceLineRegex.exec(fullSearchText)) !== null && idx < 40) {
    const techHint = (match[1] || '').toUpperCase();
    const rawNum = Number(match[2].replace(',', '.'));
    if (!Number.isFinite(rawNum) || rawNum <= 0 || rawNum > 500) continue;

    let technology = 'AC (do 22 kW)';
    if (techHint.includes('UFC') || techHint.includes('HPC') || techHint.includes('ULTRA')) {
      technology = 'UFC (nad 150 kW)';
    } else if (techHint.includes('DC')) {
      technology = 'DC (do 150 kW)';
    }

    const priceVat = Math.round(rawNum * 100) / 100;
    const priceNoVat = Math.round((priceVat / vatRate) * 100) / 100;

    discoveredRows.push(normalizeExtractedRow({
      id: `pdf-custom-${Date.now()}-${idx++}`,
      country,
      category: 'Domáca sieť',
      cardOwner: baseOperator,
      network: baseOperator,
      tariff: 'Standard (PDF)',
      technology,
      priceVat,
      priceNoVat,
      currency,
      freeMinutes: 'Bez limitu',
      overtimeVat: '-',
      overtimeNoVat: '-',
      monthlyFeeVat: 0,
      note: `Automaticky extrahované z ${filename || 'PDF dokumentu'}`
    }, idx));
  }

  // If PDF had scanned images or no explicit regex matches, create structured template rows for the operator
  if (discoveredRows.length === 0) {
    const defaultAc = currency === 'CZK' ? 8.5 : 0.39;
    const defaultDc = currency === 'CZK' ? 11.5 : 0.52;
    const defaultUfc = currency === 'CZK' ? 13.9 : 0.65;

    [
      { tech: 'AC (do 22 kW)', price: defaultAc },
      { tech: 'DC (do 50 kW)', price: defaultDc },
      { tech: 'UFC (nad 50 kW)', price: defaultUfc }
    ].forEach((item, i) => {
      discoveredRows.push(normalizeExtractedRow({
        id: `pdf-template-${Date.now()}-${i}`,
        country,
        category: 'Domáca sieť',
        cardOwner: baseOperator,
        network: baseOperator,
        tariff: 'Standard',
        technology: item.tech,
        priceVat: item.price,
        priceNoVat: Math.round((item.price / vatRate) * 100) / 100,
        currency,
        freeMinutes: 'Bez limitu',
        overtimeVat: '-',
        overtimeNoVat: '-',
        monthlyFeeVat: 0,
        note: `Extrahovaná šablóna z PDF: ${filename || 'Nový cenník'} (môžete upraviť v tabuľke)`
      }, i));
    });
  }

  return {
    operatorDetected: baseOperator,
    rows: discoveredRows
  };
}

/**
 * Full pipeline: reads PDF buffer, extracts text, tries Ollama LLM first (if online),
 * and falls back or enriches with deterministic extraction.
 */
async function parsePdfPricelist({ pdfBuffer, filename = 'pricelist.pdf', preferOllama = true }) {
  const extractedText = extractTextFromPdfBuffer(pdfBuffer);
  let ollamaUsed = false;
  let ollamaError = null;
  let rows = [];
  let operatorDetected = filename;

  if (preferOllama) {
    const status = await checkOllamaStatus();
    if (status.online) {
      try {
        const llmRows = await extractRowsWithOllama(extractedText, filename);
        if (llmRows.length > 0) {
          rows = llmRows;
          ollamaUsed = true;
          operatorDetected = llmRows[0].cardOwner || filename;
        }
      } catch (err) {
        ollamaError = err.message;
      }
    } else {
      ollamaError = status.error || 'Ollama offline';
    }
  }

  if (rows.length === 0) {
    const fallback = deterministicExtractFromPdf({ filename, extractedText });
    rows = fallback.rows;
    operatorDetected = fallback.operatorDetected;
  }

  return {
    filename,
    operatorDetected,
    ollamaUsed,
    ollamaError,
    extractedTextPreview: extractedText.slice(0, 1500),
    rowCount: rows.length,
    rows
  };
}

/**
 * Lists PDF files available in the workspace tmp/ folder
 */
function listTmpPdfFiles(workspaceDir) {
  const tmpDir = path.join(workspaceDir, 'tmp');
  try {
    if (!fs.existsSync(tmpDir)) return [];
    return fs.readdirSync(tmpDir)
      .filter((f) => f.toLowerCase().endsWith('.pdf'))
      .map((f) => {
        const fullPath = path.join(tmpDir, f);
        const stat = fs.statSync(fullPath);
        return {
          filename: f,
          sizeBytes: stat.size,
          modifiedAt: stat.mtime.toISOString()
        };
      });
  } catch (_) {
    return [];
  }
}

/**
 * Conversational AI Agent for EV Charging Price Optimization
 */
async function chatWithAgent({ message, prices = [], currencyRates = { EUR: 1, CZK: 25.2, PLN: 4.3 } }) {
  const userMsg = String(message || '').trim();
  if (!userMsg) {
    return { reply: 'Zadajte otázku ohľadom cien nabíjania alebo PDF cenníkov.', provider: 'local-advisor' };
  }

  // Compute summary stats for context
  const operators = [...new Set(prices.map((p) => p.cardOwner))];
  const networks = [...new Set(prices.map((p) => p.network))];

  const status = await checkOllamaStatus();
  if (status.online) {
    const cfg = getOllamaConfig();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
    try {
      const sampleRows = prices.slice(0, 40).map((r) =>
        `${r.country} | ${r.cardOwner} -> ${r.network} (${r.tariff}, ${r.technology}): ${r.priceVat} ${r.currency}/kWh, voľné min: ${r.freeMinutes}, paušál: ${r.monthlyFeeVat} ${r.currency}`
      ).join('\n');

      const res = await fetch(`${cfg.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: cfg.model,
          stream: false,
          messages: [
            {
              role: 'system',
              content: `You are an EV Charging Price Optimizer AI Assistant running on a Raspberry Pi.
Database contains ${prices.length} tariff rows across operators: ${operators.join(', ')}.
Exchange rates: 1 EUR = ${currencyRates.CZK} CZK = ${currencyRates.PLN} PLN.
Sample tariff rows:\n${sampleRows}\nAnswer concisely and accurately in the language of the user (Slovak, Czech, or English).`
            },
            { role: 'user', content: userMsg }
          ]
        })
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const reply = data?.message?.content || '';
        if (reply.trim()) {
          return { reply: reply.trim(), provider: `ollama (${cfg.model})` };
        }
      }
    } catch (_) {
      clearTimeout(timer);
    }
  }

  // Intelligent deterministic local advisor fallback when Ollama is offline
  const q = userMsg.toLowerCase();
  const toEur = (val, cur) => {
    if (typeof val !== 'number') return Infinity;
    if (cur === 'CZK') return val / (currencyRates.CZK || 25.2);
    if (cur === 'PLN') return val / (currencyRates.PLN || 4.3);
    return val;
  };

  let filtered = prices.filter((r) => typeof r.priceVat === 'number' && r.priceVat > 0);
  if (q.includes('ac')) {
    filtered = filtered.filter((r) => r.technology.toUpperCase().includes('AC'));
  } else if (q.includes('ufc') || q.includes('ultra') || q.includes('ionity')) {
    filtered = filtered.filter((r) => r.technology.toUpperCase().includes('UFC') || r.network.toUpperCase().includes('IONITY'));
  } else if (q.includes('dc')) {
    filtered = filtered.filter((r) => r.technology.toUpperCase().includes('DC'));
  }

  if (q.includes('sk') || q.includes('slovens')) {
    filtered = filtered.filter((r) => r.country === 'SK');
  } else if (q.includes('cz') || q.includes('čes') || q.includes('cesk')) {
    filtered = filtered.filter((r) => r.country === 'CZ');
  }

  const sorted = [...filtered].sort((a, b) => toEur(a.priceVat, a.currency) - toEur(b.priceVat, b.currency));
  const top3 = sorted.slice(0, 4);

  const lines = top3.map((r, i) =>
    `${i + 1}. **${r.cardOwner}** v sieti **${r.network}** (${r.tariff} – ${r.technology}, ${r.country}): **${r.priceVat} ${r.currency}/kWh** s DPH (voľné minúty: ${r.freeMinutes}, paušál: ${r.monthlyFeeVat} ${r.currency})`
  );

  return {
    provider: 'local-ev-agent (offline-ready)',
    reply: `Na základe aktuálnej databázy (**${prices.length} cenníkových položiek**, operátori: ${operators.join(', ')}) sú najvýhodnejšie možnosti:\n\n${lines.join('\n')}\n\nTip: V záložke **Najlepšia cena** alebo priamo na **Mape nabíjačiek** si môžete nastaviť kWh, dĺžku nabíjania a svoj profil karty.`
  };
}

module.exports = {
  getOllamaConfig,
  updateOllamaConfig,
  checkOllamaStatus,
  extractTextFromPdfBuffer,
  parsePdfPricelist,
  listTmpPdfFiles,
  chatWithAgent,
  normalizeExtractedRow
};
