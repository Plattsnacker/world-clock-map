'use strict';

// Aktuelle Luftqualität je Stadt über die Luftqualitäts-API von Open-Meteo (CAMS-Modelle,
// kostenlos, ohne API-Schlüssel, mit CORS). Ergebnisse werden in chrome.storage.local
// zwischengespeichert, damit nicht jeder neue Tab eine Anfrage auslöst.
// Nutzt weatherKey() aus weather.js als Schlüssel je Stadt.

const AIR_TTL = 30 * 60 * 1000;   // Cache-Gültigkeit (die Modellwerte ändern sich stündlich)
const AIR_CACHE_KEY = 'airQualityCache';

async function readAirCache() {
  try {
    if (hasLocalStorageArea) return (await chrome.storage.local.get(AIR_CACHE_KEY))[AIR_CACHE_KEY] || {};
    return JSON.parse(localStorage.getItem(AIR_CACHE_KEY)) || {};
  } catch { return {}; }
}

async function writeAirCache(cache) {
  // Veraltete Einträge verwerfen, damit der Cache nicht unbegrenzt wächst.
  const now = Date.now();
  for (const k of Object.keys(cache)) if (now - cache[k].ts > 24 * 3600 * 1000) delete cache[k];
  try {
    if (hasLocalStorageArea) await chrome.storage.local.set({ [AIR_CACHE_KEY]: cache });
    else localStorage.setItem(AIR_CACHE_KEY, JSON.stringify(cache));
  } catch { /* Cache ist optional */ }
}

// Liefert eine Map key -> { aqi, pm25 } für alle Städte (aqi = Europäischer Luftqualitätsindex).
// Frische Werte kommen aus dem Cache, der Rest wird in Sammelanfragen geholt.
async function fetchAirQuality(cities) {
  const cache = await readAirCache();
  const now = Date.now();
  const unique = new Map();
  for (const c of cities) unique.set(weatherKey(c), c);

  const stale = [...unique.entries()].filter(([k]) => !cache[k] || now - cache[k].ts > AIR_TTL);

  // In Blöcken anfragen, um die URL-Länge zu begrenzen.
  for (let i = 0; i < stale.length; i += 50) {
    const chunk = stale.slice(i, i + 50);
    const url = 'https://air-quality-api.open-meteo.com/v1/air-quality'
      + '?latitude=' + chunk.map(([, c]) => c.lat.toFixed(2)).join(',')
      + '&longitude=' + chunk.map(([, c]) => c.lon.toFixed(2)).join(',')
      + '&current=european_aqi,pm2_5&timezone=GMT';
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      let data = await res.json();
      if (!Array.isArray(data)) data = [data];
      data.forEach((d, j) => {
        const cur = d && d.current;
        if (!cur || cur.european_aqi == null) return;
        cache[chunk[j][0]] = { aqi: cur.european_aqi, pm25: cur.pm2_5, ts: now };
      });
    } catch (e) {
      console.warn('Luftqualitätsdaten konnten nicht geladen werden:', e);
    }
  }

  if (stale.length) await writeAirCache(cache);

  const out = new Map();
  for (const k of unique.keys()) if (cache[k]) out.set(k, cache[k]);
  return out;
}

// Stufen des Europäischen Luftqualitätsindex (EAQI) mit ihren Obergrenzen.
const AIR_LEVELS = [
  { max: 20, id: 'good' },
  { max: 40, id: 'fair' },
  { max: 60, id: 'moderate' },
  { max: 80, id: 'poor' },
  { max: 100, id: 'veryPoor' },
  { max: Infinity, id: 'extremelyPoor' },
];

const airLevel = aqi => AIR_LEVELS.find(l => aqi <= l.max).id;

// Zeichnet ein rundes Luftqualitäts-Symbol der Größe s mit linker oberer Ecke (x, y):
// eine Scheibe in der Farbe der Stufe mit zwei ausgesparten Windlinien.
// cutout = Farbe der Windlinien (Label-Hintergrund), rim = feiner Rand für Kontrast.
function drawAirIcon(ctx, x, y, s, color, cutout, rim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);   // auf einem 16×16-Raster entworfen wie die Wettersymbole
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(8, 8, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = cutout;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, 6.6); ctx.lineTo(9.5, 6.6);
  ctx.arc(9.5, 5.4, 1.2, Math.PI / 2, -Math.PI / 2, true);
  ctx.moveTo(4, 9.6); ctx.lineTo(11, 9.6);
  ctx.arc(11, 10.8, 1.2, -Math.PI / 2, Math.PI / 2, false);
  ctx.stroke();
  ctx.restore();
}
