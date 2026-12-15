'use strict';

// Aktuelle Bewölkung aus „Live Cloud Maps“ (Matt Eason, gemeinfrei nach CC0). Grundlage sind
// Infrarotbilder der geostationären Wettersatelliten von EUMETSAT, zu einer Weltkarte in
// Plattkarten-Projektion (180° W … 180° O, 90° N … 90° S) zusammengesetzt und alle 3 Stunden
// neu erzeugt. Das Graustufenbild (hell = dichte, hohe Wolken) liegt als Data-URL im Cache.

const CLOUDS_URL = 'https://clouds.matteason.co.uk/images/2048x1024/clouds.jpg';
const CLOUDS_TTL = 30 * 60 * 1000;      // Quelle erneuert sich alle 3 h; per ETag ist Nachfragen billig
const CLOUDS_MAX_AGE = 12 * 3600 * 1000;   // ältere Bilder offline nicht mehr anzeigen
const CLOUDS_CACHE_KEY = 'cloudsCache';
// Grauwerte unterhalb gelten als wolkenfrei, ab dem oberen Wert als volle Deckkraft. Die untere
// Schwelle blendet kalten Erdboden (Winter, Wüsten bei Nacht) aus, den das Infrarotbild leicht grau zeigt.
const CLOUDS_GRAY_MIN = 70;
const CLOUDS_GRAY_FULL = 220;

const blobToDataUrl = blob => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});

const loadImage = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Wolkenbild nicht lesbar'));
  img.src = src;
});

// Schneidet das Bild auf die Breiten latMax … latMin zu und rechnet die Grauwerte in eine
// Wolkendichte 0–255 um. Liefert { density, w, h, latTop, latBottom }; latTop/latBottom sind die
// Breiten der Ober- und Unterkante der zugeschnittenen Zeilen.
function cloudDensity(img, latMax, latMin) {
  const W = img.naturalWidth, H = img.naturalHeight;
  const r0 = Math.max(0, Math.floor((90 - latMax) / 180 * H));
  const r1 = Math.min(H, Math.ceil((90 - latMin) / 180 * H));
  const h = r1 - r0;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, r0, W, h, 0, 0, W, h);
  const px = g.getImageData(0, 0, W, h).data;
  const density = new Uint8Array(W * h);
  const span = CLOUDS_GRAY_FULL - CLOUDS_GRAY_MIN;
  for (let i = 0; i < density.length; i++) {
    const f = (px[i * 4] - CLOUDS_GRAY_MIN) / span;
    if (f > 0) density[i] = Math.round(Math.min(1, f) * 255);
  }
  return { density, w: W, h, latTop: 90 - r0 * 180 / H, latBottom: 90 - r1 * 180 / H };
}

// Liefert { density, w, h, latTop, latBottom, ts } (ts = Zeitpunkt des Abrufs) oder null.
// Bei Fehlern (z. B. offline) wird das letzte Bild weiterverwendet, solange es höchstens 12 h alt ist.
async function fetchClouds(latMax, latMin) {
  const hasLocal = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  let cached = null;
  try {
    cached = hasLocal
      ? (await chrome.storage.local.get(CLOUDS_CACHE_KEY))[CLOUDS_CACHE_KEY]
      : JSON.parse(localStorage.getItem(CLOUDS_CACHE_KEY));
  } catch { /* Cache ist optional */ }
  const fromCache = async () => ({ ...cloudDensity(await loadImage(cached.image), latMax, latMin), ts: cached.ts });

  const now = Date.now();
  if (cached && now - cached.ts < CLOUDS_TTL) {
    try { return await fromCache(); } catch { cached = null; }
  }

  try {
    // no-cache: Der Browser fragt per ETag nach, statt bis zu 2 h ein altes Bild aus dem HTTP-Cache zu liefern.
    const res = await fetch(CLOUDS_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const image = await blobToDataUrl(await res.blob());
    const result = { ...cloudDensity(await loadImage(image), latMax, latMin), ts: now };
    const entry = { image, ts: now };
    try {
      if (hasLocal) await chrome.storage.local.set({ [CLOUDS_CACHE_KEY]: entry });
      else localStorage.setItem(CLOUDS_CACHE_KEY, JSON.stringify(entry));
    } catch { /* Cache ist optional (localStorage ist für das Bild evtl. zu klein) */ }
    return result;
  } catch (e) {
    console.warn('Wolkenbild konnte nicht geladen werden:', e);
    if (!cached || now - cached.ts >= CLOUDS_MAX_AGE) return null;
    try { return await fromCache(); } catch { return null; }
  }
}
