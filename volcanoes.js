'use strict';

// Laufende Vulkanausbrüche aus der Datenbank des Global Volcanism Program (Smithsonian
// Institution), abgefragt über deren öffentlichen WFS-Dienst (kostenlos, ohne API-Schlüssel).
// Je Ausbruch liefert der Dienst den höchsten bisher erreichten Vulkanexplosivitätsindex (VEI).
// Der Dienst sendet keine CORS-Header; die Erweiterung braucht deshalb die optionale
// Host-Berechtigung VOLCANO_ORIGIN, die die Einstellungsseite beim Einschalten anfragt.
// Die eingestellte Mindeststärke wird beim Zeichnen gefiltert.

const VOLCANO_TTL = 6 * 3600 * 1000;   // GVP pflegt die Liste wöchentlich, 6 h Cache genügen
const VOLCANO_CACHE_KEY = 'volcanoCache';
const VOLCANO_ORIGIN = 'https://webservices.volcano.si.edu/*';
const VOLCANO_URL = 'https://webservices.volcano.si.edu/geoserver/GVP-VOTW/ows?service=WFS&version=2.0.0'
  + '&request=GetFeature&typeName=GVP-VOTW:E3WebApp_Eruptions1960&outputFormat=application/json'
  + '&CQL_FILTER=' + encodeURIComponent("ContinuingEruption='True'");

// "YYYYMMDD" (Tag/Monat können fehlen oder 00 sein) → { y, m, d } bzw. null.
function parseGvpDate(s) {
  const m = /^(\d{4})(\d{2})?(\d{2})?$/.exec(String(s || '').trim());
  if (!m) return null;
  return { y: +m[1], m: +m[2] || 0, d: +m[3] || 0 };
}

// Liefert die Ausbrüche als Liste { id, name, lat, lon, vei, start }.
// vei ist null, wenn unbekannt; start ist { y, m, d } oder null.
// Bei Fehlern (offline, Berechtigung fehlt) werden die zuletzt geladenen Daten weiterverwendet,
// ohne solche liefert die Funktion null.
async function fetchVolcanoes() {
  const hasLocal = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  let cached = null;
  try {
    cached = hasLocal
      ? (await chrome.storage.local.get(VOLCANO_CACHE_KEY))[VOLCANO_CACHE_KEY]
      : JSON.parse(localStorage.getItem(VOLCANO_CACHE_KEY));
  } catch { /* Cache ist optional */ }

  const now = Date.now();
  if (cached && now - cached.ts < VOLCANO_TTL) return cached.volcanoes;

  try {
    const res = await fetch(VOLCANO_URL);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const volcanoes = (data.features || []).flatMap(f => {
      const p = f.properties || {};
      const [lon, lat] = (f.geometry && f.geometry.coordinates) || [];
      if (![lon, lat].every(Number.isFinite)) return [];
      const vei = Number.isFinite(p.ExplosivityIndexMax) ? p.ExplosivityIndexMax : null;
      return [{
        id: p.Activity_ID ?? f.id,
        vn: p.VolcanoNumber ?? null,
        name: p.VolcanoName || '',
        lat, lon, vei,
        start: parseGvpDate(p.StartDate),
      }];
    });
    const entry = { volcanoes, ts: now };
    try {
      if (hasLocal) await chrome.storage.local.set({ [VOLCANO_CACHE_KEY]: entry });
      else localStorage.setItem(VOLCANO_CACHE_KEY, JSON.stringify(entry));
    } catch { /* Cache ist optional */ }
    return volcanoes;
  } catch (e) {
    console.warn('Vulkandaten konnten nicht geladen werden:', e);
    return cached ? cached.volcanoes : null;
  }
}
