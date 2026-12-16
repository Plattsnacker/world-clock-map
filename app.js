'use strict';

// Sichtbarer Breitenbereich (LAT_MAX, LAT_MIN) und Kartenausschnitt stehen in cities.js.

// Wird beim Start und bei Änderungen in den Einstellungen aus dem Speicher geladen (cities.js).
let CITIES = resolveCities(DEFAULT_SETTINGS);
let SHOW_WEATHER = DEFAULT_SETTINGS.showWeather;
let SHOW_AIR = DEFAULT_SETTINGS.showAirQuality;
let SHOW_SUN = DEFAULT_SETTINGS.showSun;
let SHOW_MOON = DEFAULT_SETTINGS.showMoon;
let SHOW_PLANETS = DEFAULT_SETTINGS.showPlanets;
let SHOW_FLAGS = DEFAULT_SETTINGS.showFlags;
let CENTER_NOON = DEFAULT_SETTINGS.centerNoon;
// Sichtbarkeit je Raumstation/Teleskop (satellites.js), z. B. SHOW_SAT.iss.
let SHOW_SAT = satVisibility(DEFAULT_SETTINGS);
let SHOW_SAT_TRACK = satTrackVisibility(DEFAULT_SETTINGS);
let TEMP_UNIT = DEFAULT_SETTINGS.tempUnit;
let CLOCK = DEFAULT_SETTINGS.clock;
let SHOW_QUAKES = DEFAULT_SETTINGS.showQuakes;
let QUAKE_MIN_MAG = DEFAULT_SETTINGS.quakeMinMag;
let SHOW_VOLCANOES = DEFAULT_SETTINGS.showVolcanoes;
let VOLCANO_MIN_VEI = DEFAULT_SETTINGS.volcanoMinVei;
let SHOW_AURORA = DEFAULT_SETTINGS.showAurora;
let SHOW_CLOUDS = DEFAULT_SETTINGS.showClouds;
let SHOW_GRID = DEFAULT_SETTINGS.showGrid;
let SHOW_OTHER_DAY = DEFAULT_SETTINGS.showOtherDay;
let SHOW_TWILIGHT = DEFAULT_SETTINGS.showTwilight;
let SHOW_GOLDEN = DEFAULT_SETTINGS.showGoldenHour;
let SHOW_WORK = DEFAULT_SETTINGS.showWorkHours;
let SHOW_STORMS = DEFAULT_SETTINGS.showStorms;
let MAP_STYLE = DEFAULT_SETTINGS.mapStyle;
let NIGHT_SHADE = DEFAULT_SETTINGS.nightShade;
let MAP_VIEW = validMapView(DEFAULT_SETTINGS.mapView);   // gewählter Ausschnitt
let weather = new Map();   // weatherKey(city) -> { temp, code, day } (weather.js)
let weatherLoadedAt = 0;
let airQuality = new Map();   // weatherKey(city) -> { aqi, pm25 } (airquality.js)
let airLoadedAt = 0;

const LAND_TONES = 5;    // Abstufungen der Landfarbe im Stil „Politisch“
// Fünf „Pigmente“ (eins je Farbton, LAND_TONES) für Buntstift und Aquarell, aus den Theme-Farben.
const artPigments = t => [t.border, t.accent, t.local, t.sun, mixHex(t.accent, t.sun, 0.5)];
const DOT_MIN_CONTRAST = 1.8;   // Mindestkontrast der Punkte zum Meer im Stil „Punktraster“
const ASCII_MIN_CONTRAST = 4;   // Mindestkontrast der Landzeichen zum Meer im Stil „ASCII-Kunst“

// Canvas-Farben, abgeleitet aus dem aktiven Theme (themes.js).
let COLORS = canvasColors(resolveTheme(DEFAULT_THEME_STATE));

// Kontrastverhältnis zweier Farben (1 = gleich hell, 21 = Schwarz auf Weiß).
function contrastRatio(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Punktfarbe fürs Punktraster: Landfarbe, schrittweise stärker zur Grenzfarbe gemischt, bis
// sich die Punkte deutlich vom Meer abheben. Bei hellem Land (Themes „Hell“, „Atlas“, „Rosé“)
// wären sie sonst fast so hell wie das Meer; dunkle Themes bleiben bei 30 %.
function dotColor(t) {
  const ocean = mixHex(t.oceanTop, t.oceanBottom, 0.5);
  let f = 0.3;
  while (f < 1 && contrastRatio(mixHex(t.land, t.border, f), ocean) < DOT_MIN_CONTRAST) f += 0.05;
  return mixHex(t.land, t.border, Math.min(1, f));
}

// Zeichenfarbe für die ASCII-Kunst: Grenzfarbe, schrittweise zur Textfarbe gemischt, bis sie
// sich klar vom Meer abhebt. Die dünnen Zeichen tragen viel weniger Farbe als eine Fläche,
// deshalb ist der Mindestkontrast höher als beim Punktraster.
function asciiColor(t) {
  const ocean = mixHex(t.oceanTop, t.oceanBottom, 0.5);
  let f = 0;
  while (f < 1 && contrastRatio(mixHex(t.border, t.text, f), ocean) < ASCII_MIN_CONTRAST) f += 0.05;
  return mixHex(t.border, t.text, Math.min(1, f));
}

// Farbverlauf für „Ohne Wasser“ über die Grauwerte des Höhenbilds (128 = Meeresspiegel,
// siehe tools/PrepDrained.java). Der Meeresboden bekommt keine Wasserfarbe, sondern die
// Landfarbe, mit der Tiefe zur Nachtfarbe abgedunkelt und nur leicht zum Meer getönt; so wirken
// Schelfe wie Tiefland und Tiefseebecken wie trockene Senken. Nach oben geht es über die
// Grenzfarbe zur Textfarbe. Liefert 256 × RGB.
function drainedRamp(t) {
  const stops = [
    [0,   mixHex(t.land, t.night, 0.8)],                               // −11 000 m
    [64,  mixHex(mixHex(t.land, t.oceanBottom, 0.3), t.night, 0.5)],   // −5 500 m
    [100, mixHex(mixHex(t.land, t.oceanTop, 0.2), t.night, 0.28)],     // −2 400 m
    [122, mixHex(t.land, t.night, 0.1)],                               // −500 m
    [128, t.land],                                                     // Meeresspiegel
    [150, mixHex(t.land, t.border, 0.15)],                             // 270 m
    [185, mixHex(t.land, t.border, 0.45)],                             // 1 750 m
    [255, mixHex(t.border, t.text, 0.5)],                              // 8 800 m
  ].map(([g, c]) => [g, hexToRgb(c)]);
  const lut = new Uint8ClampedArray(256 * 3);
  for (let g = 0, i = 0; g < 256; g++) {
    while (g > stops[i + 1][0]) i++;
    const [g0, c0] = stops[i], [g1, c1] = stops[i + 1];
    const f = (g - g0) / (g1 - g0);
    for (let k = 0; k < 3; k++) lut[g * 3 + k] = c0[k] + (c1[k] - c0[k]) * f;
  }
  return lut;
}

function canvasColors(t) {
  const dark = luminance(t.bg) < 0.4;
  return {
    oceanTop: t.oceanTop,
    oceanBottom: t.oceanBottom,
    land: t.land,
    border: rgba(t.border, dark ? 0.25 : 0.45),
    coast: t.border,                  // Wasserlinien und ASCII-Wellen; Deckkraft über coastAlpha
    coastAlpha: dark ? 0.5 : 0.7,
    landDot: dotColor(t),             // Punktraster
    asciiLand: asciiColor(t),         // ASCII-Kunst
    // Politisch: Landfarbe schrittweise zur Grenzfarbe gemischt; helles Land braucht
    // stärkere Schritte, damit die Abstufungen sichtbar bleiben.
    landTones: Array.from({ length: LAND_TONES }, (_, i) =>
      mixHex(t.land, t.border, i * (luminance(t.land) > 0.6 ? 0.09 : 0.07))),
    // Buntstift und Aquarell: je Land ein Farbton aus der Landfarbe, gemischt mit den übrigen
    // Theme-Farben (Nachbarländer verschieden wie bei „Politisch“).
    pencilTones: artPigments(t).map(c => mixHex(t.land, c, 0.4)),
    waterTones: artPigments(t).map(c => mixHex(t.land, c, 0.3)),
    waterEdges: artPigments(t).map(c => mixHex(mixHex(t.land, c, 0.3), t.border, 0.45)),
    pencilLine: rgba(t.border, dark ? 0.6 : 0.8),
    oceanWash: mixHex(t.oceanBottom, t.border, 0.35),
    drainedRamp: drainedRamp(t),      // Ohne Wasser: Farbe je Grauwert des Höhenbilds
    // Wolken: auf dunklen Karten fast weiß; auf hellen wäre Weiß unsichtbar, dort ein Grau aus
    // Text- und Meeresfarbe mit geringerer Deckkraft.
    cloud: dark ? '#f4f7fb' : mixHex(t.text, t.oceanBottom, 0.45),
    cloudAlpha: dark ? 0.7 : 0.45,
    band: rgba(t.text, 0.025),
    bandLine: rgba(t.text, 0.05),
    city: t.accent,
    local: t.local,
    localBand: rgba(t.local, 0.07),
    otherDay: rgba(t.text, dark ? 0.09 : 0.12),
    twilight: [0.85, 0.65, 0.5].map(a => rgba(t.sun, dark ? a : a + 0.15)),   // −6°, −12°, −18°
    sun: t.sun,
    sunGlow: rgba(t.sun, 0.55),
    sunGlowEnd: rgba(t.sun, 0),
    moonLit: '#f2f0e6',
    moonDark: rgba(t.night, dark ? 0.85 : 0.55),
    moonRim: dark ? 'rgba(242, 240, 230, 0.45)' : rgba(t.night, 0.45),
    moonGlow: dark ? 'rgba(242, 240, 230, 0.08)' : rgba(t.night, 0.08),
    night: hexToRgb(t.night),
    nightAlpha: t.nightAlpha,
    leader: rgba(t.text, 0.45),
    labelBg: rgba(t.label, dark ? 0.72 : 0.85),
    labelName: mixHex(t.muted, t.text, 0.3),
    labelTime: t.text,
    flagRim: rgba(t.text, 0.25),
    dotStroke: dark ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.85)',
    weather: {
      sun: t.sun,
      moon: mixHex(t.muted, t.text, 0.6),
      cloud: mixHex(t.muted, t.text, dark ? 0.35 : 0.1),
      rain: t.accent,
      bolt: t.local,
    },
    labelTemp: mixHex(t.muted, t.text, 0.55),
    // Luftqualität: feste Ampelfarben je EAQI-Stufe (angelehnt an die Europäische Umweltagentur),
    // für dunkle Themes aufgehellt. Die Windlinien im Symbol haben die Label-Farbe.
    air: dark
      ? { good: '#50f0e6', fair: '#50ccaa', moderate: '#f0e641', poor: '#ff5050', veryPoor: '#e0306e', extremelyPoor: '#b45ad2' }
      : { good: '#1fb8ad', fair: '#2fa47f', moderate: '#d9bf00', poor: '#e03131', veryPoor: '#960032', extremelyPoor: '#7d2181' },
    airCutout: t.label,
    airRim: rgba(t.text, dark ? 0.35 : 0.3),
    // Raumstationen und Teleskope: ISS in Theme-Farben, Tiangong (rosé) und Hubble (violett)
    // in festen Farben, damit sich die Bahnspuren unterscheiden lassen.
    sat: {
      iss: satColors(t.text, t.accent, t.text, dark),
      tiangong: satColors(t.text, dark ? '#ff6f91' : '#d6336c', dark ? '#ff6f91' : '#d6336c', dark),
      hubble: satColors(t.text, dark ? '#b197fc' : '#7048e8', dark ? '#b197fc' : '#7048e8', dark),
    },
    // Erdbeben in festem Rot, damit sie sich von Städten und eigener Zeitzone abheben.
    quake: dark ? '#ff5d4f' : '#d7362a',
    // Vulkane als dunkler Kegel mit pulsierendem Glutschein, ebenfalls unabhängig vom Theme.
    volcano: dark ? '#6e5a50' : '#4f3e36',
    volcanoEdge: dark ? '#a08a7e' : '#3a2c26',
    volcanoGlow: dark ? '#ffd43b' : '#f59f00',
    volcanoEmber: dark ? '#ff6b1a' : '#e8590c',
    grid: rgba(t.text, dark ? 0.07 : 0.1),
    gridLine: rgba(t.text, dark ? 0.3 : 0.4),
    gridLabel: rgba(t.text, dark ? 0.5 : 0.6),
    dateLine: rgba(t.accent, 0.75),
    // Arbeitszeit und Wirbelsturm-Kategorien in festen Farben, unabhängig vom Theme.
    work: dark ? '#4ad68a' : '#1f9d55',
    stormTD: dark ? '#6cb4ff' : '#2f7fd6',
    stormTS: dark ? '#ffd24d' : '#c99400',
    stormHU: dark ? '#ff6b3d' : '#d9481c',
    stormTrack: rgba(t.text, dark ? 0.55 : 0.6),
    stormCone: rgba(t.text, dark ? 0.08 : 0.1),
    stormConeEdge: rgba(t.text, dark ? 0.3 : 0.35),
  };
}

function satColors(body, panel, track, dark) {
  return {
    body,
    panel,
    track: rgba(track, dark ? 0.45 : 0.55),
    trackPast: rgba(track, dark ? 0.18 : 0.25),
  };
}

// ---------- Wetter ----------

async function refreshWeather() {
  if (!SHOW_WEATHER || !CITIES.length) return;
  weatherLoadedAt = Date.now();
  weather = await fetchWeather(CITIES);
  render(new Date());
}

// ---------- Luftqualität ----------

async function refreshAirQuality() {
  if (!SHOW_AIR || !CITIES.length) return;
  airLoadedAt = Date.now();
  airQuality = await fetchAirQuality(CITIES);
  render(new Date());
}

// ---------- Raumstationen und Teleskope (ISS, Tiangong, Hubble) ----------

// Je Objekt (satellites.js): Bahnelemente, null solange keine geladen sind, und Ladezeitpunkt.
const sats = Object.fromEntries(SATELLITES.map(s => [s.id, { el: null, loadedAt: 0 }]));
const anySatShown = () => SATELLITES.some(s => SHOW_SAT[s.id]);

async function refreshSat(sat) {
  if (!SHOW_SAT[sat.id]) return;
  const state = sats[sat.id];
  state.loadedAt = Date.now();
  state.el = await fetchTle(sat);
  // Ohne Bahnelemente (z. B. offline) nach 15 Minuten erneut versuchen statt erst nach 6 Stunden.
  if (!state.el) state.loadedAt = Date.now() - TLE_TTL + 15 * 60 * 1000;
  render(new Date());
}

function refreshSats(onlyMissing = false) {
  for (const sat of SATELLITES) {
    if (SHOW_SAT[sat.id] && !(onlyMissing && sats[sat.id].el)) refreshSat(sat);
  }
}

// Bahnspur als Linie; am Umbruch der Längen (Sprung um mehr als 180°) wird sie unterbrochen.
function strokeTrack(pts) {
  ctx.beginPath();
  let prevX = null;
  for (const [lon, lat] of pts) {
    const x = projX(lon), y = projY(lat);
    if (prevX === null || Math.abs(x - prevX) > worldW() / 2) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    prevX = x;
  }
  ctx.stroke();
}

// Gefülltes Rechteck mit hellem bzw. dunklem Rand, damit es auf Land und Meer sichtbar bleibt.
function satBox(x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
}

// Verbindungslinie (Gitterträger, Ausleger) mit Rand.
function satStrut(x0, y0, x1, y1, color) {
  ctx.strokeStyle = COLORS.dotStroke;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = COLORS.dotStroke;
  ctx.lineWidth = 1;
}

// ISS: waagerechter Gitterträger mit Solarflügeln an beiden Enden.
function drawIss(x, y, s, c) {
  satStrut(x - s, y, x + s, y, c.body);
  const pw = s * 0.6, ph = s * 0.8;
  for (const px of [x - s, x + s - pw]) satBox(px, y - ph, pw, ph * 2, c.panel);
  const b = s * 0.4;
  satBox(x - b / 2 - 0.5, y - b / 2 - 0.5, b + 1, b + 1, c.body);
}

// Tiangong: langgestrecktes Kernmodul, die Solarflügel stehen in der Mitte nach oben und unten ab.
function drawTiangong(x, y, s, c) {
  satStrut(x, y - s, x, y + s, c.body);
  const pw = s * 0.7, ph = s * 0.6;
  for (const py of [y - s, y + s - ph]) satBox(x - pw / 2, py, pw, ph, c.panel);
  const bw = s * 1.8, bh = s * 0.45;
  satBox(x - bw / 2, y - bh / 2, bw, bh, c.body);
}

// Hubble: Teleskoprohr mit dunkler Öffnung, darüber und darunter je ein langer, schmaler Solarflügel.
function drawHubble(x, y, s, c) {
  satStrut(x, y - s * 0.8, x, y + s * 0.8, c.body);
  const pw = s * 1.3, ph = s * 0.32;
  for (const py of [y - s * 0.95, y + s * 0.95 - ph]) satBox(x - pw / 2, py, pw, ph, c.panel);
  const bw = s * 1.7, bh = s * 0.6;
  satBox(x - bw / 2, y - bh / 2, bw, bh, c.body);
  satBox(x + bw / 2 - s * 0.3, y - bh / 2, s * 0.3, bh, COLORS.dotStroke);
}

const SAT_DRAW = { iss: drawIss, tiangong: drawTiangong, hubble: drawHubble };
const satTitle = id => (id === 'iss' ? 'ISS' : tr('sat.' + id));

function renderSats(now) {
  const t = now.getTime();
  const shown = SATELLITES.filter(sat => SHOW_SAT[sat.id] && sats[sat.id].el);

  // Erst alle Bahnspuren (sofern nicht abgeschaltet): halber Umlauf zurück (blasser), ein Umlauf voraus (gestrichelt).
  ctx.lineWidth = 1.2;
  for (const sat of shown.filter(s => SHOW_SAT_TRACK[s.id])) {
    const el = sats[sat.id].el, c = COLORS.sat[sat.id];
    const period = 86400000 / el.n;   // Dauer eines Umlaufs (ISS ~92 min, Hubble ~95 min)
    ctx.strokeStyle = c.trackPast;
    ctx.setLineDash([]);
    strokeTrack(satTrack(el, t - period / 2, t));
    ctx.strokeStyle = c.track;
    ctx.setLineDash([4, 4]);
    strokeTrack(satTrack(el, t, t + period));
  }
  ctx.setLineDash([]);

  // Dann die Symbole darüber; das letzte Objekt (ISS) liegt oben.
  for (const sat of shown) {
    const pos = satPosition(sats[sat.id].el, t);
    const x = projX(pos.lon), y = projY(pos.lat);
    ctx.strokeStyle = COLORS.dotStroke;
    ctx.lineWidth = 1;
    SAT_DRAW[sat.id](x, y, 9, COLORS.sat[sat.id]);
    hoverTargets.push({
      x, y, r: 12,
      title: satTitle(sat.id),
      lines: [tr('sat.pos', { coords: formatLatLon(pos.lat, pos.lon, 1), alt: Math.round(pos.alt) })],
    });
  }
}

// ---------- Erdbeben ----------

let quakes = [];        // Beben der letzten 24 h (earthquakes.js)
let quakesLoadedAt = 0;
let quakesLoaded = false;
let quakeFeedLoaded = null;

async function refreshQuakes() {
  if (!SHOW_QUAKES) return;
  quakesLoadedAt = Date.now();
  quakeFeedLoaded = quakeFeed(QUAKE_MIN_MAG);
  quakes = await fetchQuakes(QUAKE_MIN_MAG);
  quakesLoaded = true;
  render(new Date());
}

// Radius wächst mit der Stärke: M 2,5 → 3 px, M 4,5 → 6 px, M 7 → 10 px.
const quakeRadius = mag => Math.max(3, 3 + (mag - 2.5) * 1.6);

function formatAgo(ms) {
  const mins = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(mins / 60), m = mins % 60;
  const span = mins < 60 ? `${mins} min` : m ? `${h} h ${m} min` : `${h} h`;
  return tr('ago', { t: span });
}

// Sichtbare Beben mit Bildschirmposition; wird in render() bestimmt und von drawQuakes()
// in jedem Animationsbild gezeichnet.
let quakeMarks = [];

// Langsames „Atmen“: Zyklusdauer in ms. Jedes Beben bekommt einen eigenen Versatz,
// damit nicht alle im Gleichtakt pulsieren.
const QUAKE_PERIOD = 3800;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const markPhase = id => {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 1000) / 1000;
};

function renderQuakes(now) {
  quakeMarks = [];
  if (!SHOW_QUAKES) return;
  const t = now.getTime();
  // Schwache Beben zuerst, damit starke obenauf liegen.
  const visible = quakes
    .filter(q => q.mag >= QUAKE_MIN_MAG && t - q.time <= QUAKE_WINDOW && q.lat <= LAT_MAX && q.lat >= LAT_MIN)
    .sort((a, b) => a.mag - b.mag);

  for (const q of visible) {
    const x = projX(q.lon), y = projY(q.lat), r = quakeRadius(q.mag);
    if (!onMap(x, y, r + 30)) continue;   // außerhalb des Ausschnitts: auch nicht animieren
    const age = Math.min(1, Math.max(0, (t - q.time) / QUAKE_WINDOW));   // 0 = gerade eben, 1 = vor 24 h
    quakeMarks.push({ x, y, r, age, fresh: t - q.time < 3600000, phase: markPhase(q.id) });

    const when = new Date(q.time);
    const lines = [];
    if (q.place) lines.push(q.place);
    lines.push(tr('quake.when', { ago: formatAgo(t - q.time), time: timeIn(LOCAL_TZ, when) }));
    lines.push(formatLatLon(q.lat, q.lon, 2)
      + (q.depth != null ? ` · ${tr('quake.depth', { d: Math.round(q.depth) })}` : ''));
    hoverTargets.push({
      x, y, r: Math.max(r + 2, 7),
      title: tr('quake.title', { m: formatNumber(q.mag, 1) }),
      lines,
    });
  }
}

// Zeichnet die Beben zum Zeitpunkt ms (performance.now()). Der Kreis atmet leicht,
// dazu läuft eine blasse Welle nach außen; frische Beben (letzte Stunde) senden zwei Wellen.
function drawQuakes(ms) {
  const still = reducedMotion.matches;
  for (const m of quakeMarks) {
    const k = still ? 0 : mod(ms / QUAKE_PERIOD + m.phase, 1);   // 0…1 im Zyklus
    const breathe = still ? 1 : 1 + 0.08 * Math.sin(k * Math.PI * 2);
    const r = m.r * breathe;

    if (still) {
      if (m.fresh) {
        ctx.strokeStyle = rgba(COLORS.quake, 0.5);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 4, 0, Math.PI * 2); ctx.stroke();
      }
    } else {
      const strength = m.fresh ? 0.6 : 0.4 * (1 - m.age * 0.6);
      for (const offset of m.fresh ? [0, 0.5] : [0]) {
        const w = mod(k + offset, 1);
        const ease = 1 - (1 - w) ** 2;   // anfangs schneller, dann auslaufend
        ctx.strokeStyle = rgba(COLORS.quake, strength * (1 - w) ** 1.5);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 1 + ease * (m.r + 8), 0, Math.PI * 2); ctx.stroke();
      }
    }

    ctx.fillStyle = rgba(COLORS.quake, 0.7 - m.age * 0.45);
    ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.dotStroke;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = rgba(COLORS.quake, 0.95);
    ctx.beginPath(); ctx.arc(m.x, m.y, Math.max(0.5, r - 0.5), 0, Math.PI * 2); ctx.stroke();
  }
}

// ---------- Vulkane ----------

let volcanoes = [];      // laufende Ausbrüche (volcanoes.js)
let volcanoesLoadedAt = 0;
let volcanoesLoaded = false;
const VOLCANO_RETRY = 10 * 60 * 1000;   // nach einem Fehlschlag (offline, Berechtigung fehlt)

async function refreshVolcanoes() {
  if (!SHOW_VOLCANOES) return;
  volcanoesLoadedAt = Date.now();
  const list = await fetchVolcanoes();
  if (list) {
    volcanoes = list;
    volcanoesLoaded = true;
  } else {
    volcanoesLoadedAt = Date.now() - VOLCANO_TTL + VOLCANO_RETRY;
  }
  render(new Date());
}

// Unbekannter VEI zählt als 0, damit solche Ausbrüche bei „alle“ erscheinen.
const visibleVolcanoes = () => volcanoes
  .filter(v => (v.vei ?? 0) >= VOLCANO_MIN_VEI && v.lat <= LAT_MAX && v.lat >= LAT_MIN);

// Beginn des Ausbruchs in der Genauigkeit, in der GVP ihn kennt (Tag, Monat oder nur Jahr).
function formatEruptionStart(s) {
  if (!s.m) return String(s.y);
  const own = ownDateNames();
  if (own) return s.d ? `${s.d}. ${own.months[s.m - 1]} ${s.y}` : `${own.months[s.m - 1]} ${s.y}`;
  const date = new Date(s.y, s.m - 1, s.d || 1);
  return date.toLocaleDateString(LOCALE, s.d
    ? { day: 'numeric', month: 'long', year: 'numeric' }
    : { month: 'long', year: 'numeric' });
}

// Sichtbare Vulkane mit Bildschirmposition; wird in render() bestimmt und von drawVolcanoes()
// in jedem Animationsbild gezeichnet.
let volcanoMarks = [];
const VOLCANO_PERIOD = 2900;   // Zyklusdauer des Glutscheins in ms

// Maße des Kegelstumpfs; Breite wächst mit dem VEI (0 → 9 px, 4 → 18 px).
const volcanoSize = vei => {
  const w = 9 + vei * 2.25, h = w * 0.78;
  return { w, h, top: w * 0.3, r: Math.max(w / 2, h * 0.6) };
};

// Glutstärke 0…1 zum Zeitpunkt ms: langsames Atmen, von einer schnelleren, schwächeren
// Welle überlagert, damit es nicht mechanisch wirkt. Ohne Bewegung ein fester Mittelwert.
function volcanoHeat(ms, phase) {
  if (reducedMotion.matches) return 0.6;
  const k = ms / VOLCANO_PERIOD + phase;
  return 0.5 + 0.35 * Math.sin(k * Math.PI * 2) + 0.15 * Math.sin(k * Math.PI * 2 * 2.7 + phase * 5);
}

// Dunkler Kegelstumpf, aus dessen Krater ein pulsierender Glutschein leuchtet.
function drawVolcano(m, ms) {
  const { x, y, vei } = m;
  const { w, h, top } = volcanoSize(vei);
  const yTop = y - h * 0.6, yBase = y + h * 0.4;
  const heat = volcanoHeat(ms, m.phase);

  // Glutschein hinter dem Kegel: Radius und Helligkeit atmen mit.
  const gr = (top + 4 + vei) * (0.85 + 0.35 * heat);
  const glow = ctx.createRadialGradient(x, yTop, 0, x, yTop, gr);
  glow.addColorStop(0, rgba(COLORS.volcanoGlow, 0.45 + 0.45 * heat));
  glow.addColorStop(0.45, rgba(COLORS.volcanoEmber, 0.25 + 0.3 * heat));
  glow.addColorStop(1, rgba(COLORS.volcanoEmber, 0));
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, yTop, gr, 0, Math.PI * 2); ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x - w / 2, yBase);
  ctx.lineTo(x - top / 2, yTop);
  ctx.lineTo(x + top / 2, yTop);
  ctx.lineTo(x + w / 2, yBase);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = rgba(COLORS.volcano, 0.92);
  ctx.fill();
  ctx.strokeStyle = COLORS.dotStroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = COLORS.volcanoEdge;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Glut im Krater, die mit dem Schein heller und dunkler wird.
  ctx.strokeStyle = rgba(COLORS.volcanoGlow, 0.7 + 0.3 * heat);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - top / 2, yTop); ctx.lineTo(x + top / 2, yTop); ctx.stroke();
}

function drawVolcanoes(ms) {
  for (const m of volcanoMarks) drawVolcano(m, ms);
}

function renderVolcanoes() {
  volcanoMarks = [];
  if (!SHOW_VOLCANOES) return;
  // Schwache zuerst, damit starke obenauf liegen.
  for (const v of visibleVolcanoes().sort((a, b) => (a.vei ?? 0) - (b.vei ?? 0))) {
    const x = projX(v.lon), y = projY(v.lat), vei = v.vei ?? 0;
    if (!onMap(x, y, 40)) continue;
    volcanoMarks.push({ x, y, vei, phase: markPhase(`${v.name}|${v.lat}|${v.lon}`) });
    const r = volcanoSize(vei).r;
    const lines = [];
    if (v.start) lines.push(tr('volcano.since', { date: formatEruptionStart(v.start) }));
    lines.push(v.vei != null ? tr('volcano.vei', { v: v.vei }) : tr('volcano.veiUnknown'));
    lines.push(formatLatLon(v.lat, v.lon, 2));
    hoverTargets.push({ x, y, r: Math.max(r + 2, 8), title: tr('volcano.title', { name: v.name }), lines });
  }
}

// ---------- Ebenen und Animation ----------

// render() zeichnet zwei zwischengespeicherte Ebenen: darunter Karte, Nacht und Polarlicht,
// darüber Mond, Sonne, Städte, ISS, Tiangong und Hubble. compose() setzt sie mit Vulkanen und Beben
// dazwischen zusammen, sodass für die Animation nicht die ganze Karte neu berechnet werden muss.
const underLayer = document.createElement('canvas');
const overLayer = document.createElement('canvas');
const ANIM_FPS = 24;   // für die langsame Bewegung genügt das
let animId = 0, lastFrame = 0;

function compose(ms) {
  if (!underLayer.width) return;   // noch nicht dimensioniert (vor dem ersten resize)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(underLayer, 0, 0);
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawVolcanoes(ms);
  drawQuakes(ms);
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(overLayer, 0, 0);
}

const hasAnimatedMarks = () => (quakeMarks.length > 0 || volcanoMarks.length > 0) && !reducedMotion.matches;

function animateMarks(ms) {
  animId = 0;
  if (!hasAnimatedMarks()) return;
  if (ms - lastFrame >= 1000 / ANIM_FPS - 2) {
    lastFrame = ms;
    compose(ms);
  }
  animId = requestAnimationFrame(animateMarks);
}

function startMarkAnimation() {
  if (!animId && hasAnimatedMarks()) animId = requestAnimationFrame(animateMarks);
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) cancelSurprise();
  compose(performance.now());
  startMarkAnimation();
});

// ---------- Polarlicht ----------

let aurora = null;        // { grid, forecast } (aurora.js), null solange keine Daten vorliegen
let auroraLoadedAt = 0;
const AURORA_ROWS = LAT_MAX - LAT_MIN + 1;   // Rasterzeilen im sichtbaren Ausschnitt (84° N … 60° S)
const auroraLayer = document.createElement('canvas');
auroraLayer.width = AURORA_W;
auroraLayer.height = AURORA_ROWS;

async function refreshAurora() {
  if (!SHOW_AURORA) return;
  auroraLoadedAt = Date.now();
  aurora = await fetchAurora();
  // Ohne Daten (z. B. offline) nach 2 Minuten erneut versuchen.
  if (!aurora) auroraLoadedAt = Date.now() - AURORA_TTL + 2 * 60 * 1000;
  buildAuroraLayer();
  render(new Date());
}

// Farbe nach Wahrscheinlichkeit: Grün, ab 30 % über Gelb nach Rot (wie bei NOAA).
const AURORA_STOPS = [[0, [60, 255, 122]], [30, [60, 255, 122]], [60, [255, 225, 77]], [90, [255, 77, 77]]];
function auroraColor(p) {
  let i = 1;
  while (i < AURORA_STOPS.length - 1 && p > AURORA_STOPS[i][0]) i++;
  const [p0, c0] = AURORA_STOPS[i - 1], [p1, c1] = AURORA_STOPS[i];
  const f = Math.max(0, Math.min(1, (p - p0) / (p1 - p0)));
  return c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
}

// Ein Pixel je Rasterpunkt; Spalte i = Länge −180° + i, Zeile j = Breite 84° − j.
function buildAuroraLayer() {
  const a = auroraLayer.getContext('2d');
  a.clearRect(0, 0, AURORA_W, AURORA_ROWS);
  if (!aurora) return;
  const img = a.createImageData(AURORA_W, AURORA_ROWS);
  for (let j = 0; j < AURORA_ROWS; j++) {
    for (let i = 0; i < AURORA_W; i++) {
      const p = auroraAt(aurora, LAT_MAX - j, i - 180);
      if (p < 3) continue;   // Grundrauschen ausblenden
      const [r, g, b] = auroraColor(p);
      const k = (j * AURORA_W + i) * 4;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b;
      img.data[k + 3] = Math.round(Math.min(1, (p - 2) / 40) * 0.8 * 255);
    }
  }
  a.putImageData(img, 0, 0);
}

function renderAurora() {
  if (!SHOW_AURORA || !aurora) return;
  // Pixelmitte = Rasterpunkt, deshalb um einen halben Grad versetzt; am Kartenrand umbrechen.
  const x = projX(-180.5);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  forEachWrap(off => drawLatImage(ctx, auroraLayer, LAT_MAX + 0.5, LAT_MIN - 0.5, x + off, worldW(), 3));
}

// Tooltip für die Polarlicht-Ebene an der Mausposition (wenn dort kein anderes Objekt liegt).
function auroraHoverTarget(m) {
  if (!SHOW_AURORA || !aurora) return null;
  const lat = unprojY(m.y);
  const lon = unprojX(m.x);
  const p = auroraAt(aurora, lat, lon);
  if (p < 3) return null;
  return {
    x: m.x, y: m.y, r: 6,
    title: tr('aurora.title'),
    lines: [tr('aurora.here', { p }), tr('aurora.forecast', { time: timeIn(LOCAL_TZ, new Date(aurora.forecast)) })],
  };
}

// ---------- Bewölkung ----------

let clouds = null;        // { density, w, h, latTop, latBottom, ts } (clouds.js), null solange keine Daten vorliegen
let cloudsLoadedAt = 0;
const cloudLayer = document.createElement('canvas');

async function refreshClouds() {
  if (!SHOW_CLOUDS) return;
  cloudsLoadedAt = Date.now();
  clouds = await fetchClouds(LAT_MAX, LAT_MIN);
  // Ohne Daten (z. B. offline) nach 2 Minuten erneut versuchen.
  if (!clouds) cloudsLoadedAt = Date.now() - CLOUDS_TTL + 2 * 60 * 1000;
  buildCloudLayer();
  render(new Date());
}

// Färbt die Wolkendichte ein: ein Pixel je Bildpunkt, Deckkraft nach Dichte. Muss nach einem
// Wechsel von Theme oder Kartenstil neu laufen, weil die Wolkenfarbe davon abhängt.
function buildCloudLayer() {
  if (!clouds) return;
  const { density, w, h } = clouds;
  if (cloudLayer.width !== w || cloudLayer.height !== h) { cloudLayer.width = w; cloudLayer.height = h; }
  const c = cloudLayer.getContext('2d');
  // Auf dem Satellitenbild sind Wolken immer weiß, sonst kommt die Farbe aus dem Theme.
  const sat = MAP_STYLE === 'satellite';
  const [r, g, b] = hexToRgb(sat ? '#ffffff' : COLORS.cloud);
  const maxA = (sat ? 0.85 : COLORS.cloudAlpha) * 255;
  const img = c.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < density.length; i++) {
    if (!density[i]) continue;
    const k = i * 4;
    d[k] = r; d[k + 1] = g; d[k + 2] = b;
    d[k + 3] = Math.round(density[i] / 255 * maxA);
  }
  c.putImageData(img, 0, 0);
}

function renderClouds() {
  if (!SHOW_CLOUDS || !clouds) return;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  forEachWrap(off => drawLatImage(ctx, cloudLayer, clouds.latTop, clouds.latBottom, projX(-180) + off, worldW(), 3));
}

// ---------- Gradnetz und Linien ----------

const OBLIQUITY = 23.44;   // Schiefe der Ekliptik; ändert sich nur um etwa 0,013° pro Jahrhundert
const GRID_STEP = 30;
const GRID_LINES = [
  { lat: 90 - OBLIQUITY, key: 'grid.arctic' },
  { lat: OBLIQUITY, key: 'grid.cancer' },
  { lat: 0, key: 'grid.equator' },
  { lat: -OBLIQUITY, key: 'grid.capricorn' },
  // Südlicher Polarkreis (−66,56°) liegt außerhalb des Kartenausschnitts.
];

// Datumsgrenze als [Breite, Länge], vereinfacht: Sie folgt dem 180. Meridian und weicht
// an der Beringstraße, den Aleuten, um Kiribati sowie zwischen Samoa und Amerikanisch-Samoa
// bzw. östlich von Tonga und den Chatham-Inseln ab. Einzelne kleine Inseln liegen nicht exakt.
const DATE_LINE = [
  [90, 180], [75, 180], [68, -169], [65, -169], [53, 170], [48, 180],
  [5, 180], [5, -150], [-12, -150], [-12, -171.2], [-15, -171.2], [-45, -175], [-51, 180], [-90, 180],
];

function renderGrid() {
  if (!SHOW_GRID) return;
  const px = v => Math.round(v) + 0.5;   // scharfe 1-px-Linien
  ctx.save();
  ctx.lineWidth = 1;

  // Gradnetz; in kleinen Ausschnitten enger, damit noch Linien zu sehen sind.
  const step = VIEW.lonSpan <= 60 ? 10 : VIEW.lonSpan <= 150 ? 15 : GRID_STEP;
  ctx.strokeStyle = COLORS.grid;
  ctx.beginPath();
  for (let lon = -180; lon < 180; lon += step) {
    const x = px(projX(lon));
    ctx.moveTo(x, 0); ctx.lineTo(x, cssH);
  }
  for (let lat = LAT_MIN + step; lat < LAT_MAX; lat += step) {
    if (lat === 0) continue;   // der Äquator wird unten hervorgehoben gezeichnet
    const y = px(projY(lat));
    ctx.moveTo(0, y); ctx.lineTo(cssW, y);
  }
  ctx.stroke();

  // Äquator, Wendekreise, Polarkreis mit Beschriftung am linken Rand
  ctx.font = '10px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'left';
  for (const { lat, key } of GRID_LINES) {
    const y = px(projY(lat));
    ctx.strokeStyle = COLORS.gridLine;
    ctx.setLineDash(lat === 0 ? [] : [6, 4]);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cssW, y); ctx.stroke();
    ctx.fillStyle = COLORS.gridLabel;
    ctx.fillText(tr(key), 6, y - 2);
  }

  // Datumsgrenze: Längen um 180° stetig machen und an beiden Kartenrändern umgebrochen zeichnen.
  const x180 = projX(180);
  const pts = DATE_LINE.map(([lat, lon]) => [x180 + ((lon < 0 ? lon + 360 : lon) - 180) * VIEW.kx, projY(lat)]);
  ctx.strokeStyle = COLORS.dateLine;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 3]);
  forEachWrap(off => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + off, y) : ctx.moveTo(x + off, y)));
    ctx.stroke();
  });
  ctx.setLineDash([]);
  // Beschriftung oben an der Linie, sofern sie im Ausschnitt liegt.
  const lx = [x180 - worldW(), x180, x180 + worldW()].find(x => x >= 0 && x <= cssW);
  if (lx !== undefined) {
    ctx.fillStyle = COLORS.dateLine;
    ctx.textBaseline = 'top';
    const label = tr('grid.dateline');
    const right = lx + 4 + ctx.measureText(label).width > cssW;
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillText(label, right ? lx - 4 : lx + 4, 4);
  }
  ctx.restore();
}

// ---------- Wirbelstürme ----------

let storms = [];          // aktive Stürme (storms.js)
let stormsLoaded = false;
let stormsLoadedAt = 0;

async function refreshStorms() {
  if (!SHOW_STORMS) return;
  stormsLoadedAt = Date.now();
  storms = await fetchStorms();
  stormsLoaded = true;
  render(new Date());
}

// Bildschirmpunkte zu [lon, lat], über die Datumsgrenze hinweg stetig (x kann über den Kartenrand
// hinausgehen). Gezeichnet wird mit forEachWrap() dreimal versetzt, damit beide Ränder stimmen.
function unwrappedXY(pts) {
  if (!pts.length) return [];
  const x0 = projX(pts[0][0]);
  let prev = pts[0][0], acc = 0;
  return pts.map(([lon, lat]) => {
    const d = lon - prev;
    acc += d - 360 * Math.round(d / 360);
    prev = lon;
    return [x0 + acc * VIEW.kx, projY(lat)];
  });
}
const forEachWrap = fn => { const w = worldW(); for (const off of [-w, 0, w]) fn(off); };

const stormColor = cat => COLORS['storm' + cat] || COLORS.stormTrack;
const STORM_CAT_KEYS = { TD: 'storm.td', TS: 'storm.ts', HU: 'storm.hu' };

// Wirbelsturm-Symbol: Auge mit zwei Spiralarmen; auf der Südhalbkugel gespiegelt,
// weil sich Stürme dort im Uhrzeigersinn drehen.
function drawCyclone(x, y, r, color, south) {
  ctx.save();
  ctx.translate(x, y);
  if (south) ctx.scale(-1, 1);
  const a = r * 0.4;
  const shape = new Path2D();
  for (const s of [1, -1]) {
    shape.moveTo(s * a, 0);
    shape.quadraticCurveTo(s * a, -s * r, -s * r * 0.6, -s * r * 0.95);
  }
  shape.moveTo(a, 0);
  shape.arc(0, 0, a, 0, Math.PI * 2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.dotStroke;
  ctx.lineWidth = r * 0.42;
  ctx.stroke(shape);
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.24;
  ctx.stroke(shape);
  ctx.restore();
}

function renderStorms() {
  if (!SHOW_STORMS) return;
  ctx.save();
  for (const s of storms) {
    // Unsicherheitskegel der Vorhersage
    ctx.fillStyle = COLORS.stormCone;
    ctx.strokeStyle = COLORS.stormConeEdge;
    ctx.lineWidth = 1;
    for (const ring of s.cone) {
      const xy = unwrappedXY(ring);
      forEachWrap(off => {
        ctx.beginPath();
        xy.forEach(([x, y], i) => (i ? ctx.lineTo(x + off, y) : ctx.moveTo(x + off, y)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    // Zugbahn: beobachtet durchgezogen, Vorhersage gestrichelt, eingefärbt nach Kategorie.
    const xy = unwrappedXY(s.points);
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    for (let i = 1; i < xy.length; i++) {
      const [, , , cat, fc] = s.points[i];
      ctx.strokeStyle = stormColor(cat);
      ctx.setLineDash(fc ? [4, 4] : []);
      forEachWrap(off => {
        ctx.beginPath();
        ctx.moveTo(xy[i - 1][0] + off, xy[i - 1][1]);
        ctx.lineTo(xy[i][0] + off, xy[i][1]);
        ctx.stroke();
      });
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    s.points.forEach(([, , , cat, fc], i) => {
      if (!fc) return;
      ctx.fillStyle = COLORS.labelBg;
      ctx.strokeStyle = stormColor(cat);
      forEachWrap(off => { ctx.beginPath(); ctx.arc(xy[i][0] + off, xy[i][1], 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    });

    // Aktuelle Position
    if (s.lat > LAT_MAX || s.lat < LAT_MIN) continue;
    const x = projX(s.lon), y = projY(s.lat);
    drawCyclone(x, y, 9, stormColor(s.cat), s.lat < 0);
    const lines = [];
    if (STORM_CAT_KEYS[s.cat]) lines.push(tr(STORM_CAT_KEYS[s.cat]));
    if (s.wind) lines.push(tr('storm.wind', { v: s.wind }));
    lines.push(formatLatLon(s.lat, s.lon, 1));
    if (s.advisory) lines.push(tr('storm.updated', { time: `${weekdayIn(LOCAL_TZ, new Date(s.advisory))} ${timeIn(LOCAL_TZ, new Date(s.advisory))}` }));
    hoverTargets.push({ x, y, r: 12, title: tr('storm.title', { name: s.name }), lines });
  }
  ctx.restore();
}

// ---------- Arbeitszeit ----------

// Übliche Bürozeit in Ortszeit. Arbeitswoche Mo–Fr, außer in Ländern mit Wochenende
// Freitag/Samstag (So–Do) bzw. Donnerstag/Freitag (Sa–Mi). Feiertage bleiben unberücksichtigt.
const WORK_START = 9, WORK_END = 17;
const WORKWEEK_SUN_THU = new Set(['bh', 'dz', 'eg', 'il', 'iq', 'jo', 'kw', 'ly', 'om', 'qa', 'sa', 'sd', 'sy', 'ye']);
const WORKWEEK_SAT_WED = new Set(['af', 'ir']);
const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const workFmt = new Map();

function isWorkTime(c, now) {
  if (!workFmt.has(c.tz)) {
    workFmt.set(c.tz, new Intl.DateTimeFormat('en-US', { timeZone: c.tz, weekday: 'short', hour: 'numeric', hourCycle: 'h23' }));
  }
  const parts = workFmt.get(c.tz).formatToParts(now).reduce((o, p) => (o[p.type] = p.value, o), {});
  const day = WEEKDAY_INDEX[parts.weekday];
  const hour = +parts.hour;
  const country = (c.country || '').toLowerCase();
  const days = WORKWEEK_SUN_THU.has(country) ? [0, 1, 2, 3, 4]
    : WORKWEEK_SAT_WED.has(country) ? [6, 0, 1, 2, 3] : [1, 2, 3, 4, 5];
  return days.includes(day) && hour >= WORK_START && hour < WORK_END;
}

// Aktentasche (s = Kantenlänge, x/y = linke obere Ecke).
function drawBriefcase(x, y, s, color) {
  const h = s * 0.66, top = y + s - h;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, s / 9);
  ctx.strokeRect(x + s * 0.33, top - s * 0.2, s * 0.34, s * 0.2);
  ctx.fillStyle = color;
  roundRect(x, top, s, h, s * 0.12);
  ctx.fill();
  ctx.fillStyle = COLORS.labelBg;
  ctx.fillRect(x, top + h * 0.38, s, Math.max(1, s / 10));
}

// ---------- Flaggen ----------

const flagImages = new Map();   // Ländercode -> HTMLImageElement
let flagRenderPending = false;

// Liefert die Flagge, sobald sie geladen ist; lädt sie sonst nach und zeichnet dann neu.
function flagImage(code) {
  if (!hasFlag(code)) return null;
  const key = code.toLowerCase();
  let img = flagImages.get(key);
  if (!img) {
    img = new Image();
    img.onload = () => {
      if (flagRenderPending) return;
      flagRenderPending = true;
      requestAnimationFrame(() => { flagRenderPending = false; render(new Date()); });
    };
    img.src = flagUrl(key);
    flagImages.set(key, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

const formatDeg = (v, digits) => formatNumber(Math.abs(v), digits) + '°';
const formatLatLon = (lat, lon, digits) =>
  `${formatDeg(lat, digits)} ${tr(lat >= 0 ? 'dir.n' : 'dir.s')}, ${formatDeg(lon, digits)} ${tr(lon >= 0 ? 'dir.e' : 'dir.w')}`;

// Tooltip-Zeilen einer Stadt: Koordinaten sowie Sonnenauf- und -untergang in Ortszeit.
function cityTooltipLines(c, now) {
  const lines = [formatLatLon(c.lat, c.lon, 2)];
  const sun = sunTimes(c.lat, c.lon, c.tz, now);
  if (sun.polar === 'day') {
    lines.push(tr('sun.polarDay'));
  } else if (sun.polar === 'night') {
    lines.push(tr('sun.polarNight'));
  } else {
    const mins = Math.round(sun.dayMs / 60000);
    lines.push(tr('sun.times', { rise: timeIn(c.tz, sun.rise), set: timeIn(c.tz, sun.set) }));
    lines.push(tr('sun.dayLength', { h: Math.floor(mins / 60), m: mins % 60 }));
  }
  const phase = sunPhaseLine(c.lat, c.lon, now);
  if (phase) lines.push(phase);
  const p = SHOW_AURORA ? auroraAt(aurora, c.lat, c.lon) : 0;
  if (p > 0) lines.push(tr('aurora.city', { p }));
  if (SHOW_WORK) lines.push(tr(isWorkTime(c, now) ? 'work.now' : 'work.off'));
  const air = SHOW_AIR ? airQuality.get(weatherKey(c)) : null;
  if (air) {
    lines.push(tr('air.line', { level: tr('air.' + airLevel(air.aqi)), v: Math.round(air.aqi) }));
    if (air.pm25 != null) lines.push(tr('air.pm25', { v: formatNumber(air.pm25, 1) }));
  }
  return lines;
}

function setTheme(state) {
  const theme = resolveTheme(state);
  COLORS = canvasColors(theme);
  applyThemeCss(theme);
  buildCloudLayer();
  if (cssW) { buildBaseLayer(); render(new Date()); }
}

const LOCAL_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

const canvas = document.getElementById('map');
const mainCtx = canvas.getContext('2d');
// Zeichenziel aller Zeichenfunktionen; render() lenkt es vorübergehend auf die Ebenen um.
let ctx = mainCtx;
const mapWrap = document.getElementById('mapWrap');
const bandsEl = document.getElementById('bands');

let rings = [];          // Länderumrisse als Arrays von [lon, lat]
let ringTones = [];      // je Ring: Abstufung 0 … LAND_TONES−1 für den Stil „Politisch“
let ringBounds = [];     // je Ring: [kleinste, größte Länge], für das Umbrechen in traceRings()
let cssW = 0, cssH = 0, dpr = 1;
let baseLayer = null;    // gecachte Karte ohne zeitabhängige Elemente
let lastSlot = -1;          // letzter Zeichen-Zeitschlitz (tick)

// ---------- Zeitformatierung ----------

const fmtCache = new Map();
function formatter(key, opts) {
  key = LOCALE + key;
  if (!fmtCache.has(key)) fmtCache.set(key, new Intl.DateTimeFormat(LOCALE, opts));
  return fmtCache.get(key);
}
const timeIn = (tz, d) => formatClock(
  formatter('t' + tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz }).format(d), CLOCK);
// Wochentag 0 (So) … 6 (Sa) in einer Zeitzone.
const weekdayFmt = new Map();
function weekdayIndexIn(tz, d) {
  if (!weekdayFmt.has(tz)) weekdayFmt.set(tz, new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: tz }));
  return WEEKDAY_INDEX[weekdayFmt.get(tz).format(d)];
}
const weekdayIn = (tz, d) => {
  const own = ownDateNames();
  if (own) return own.weekdaysShort[weekdayIndexIn(tz, d)];
  return formatter('w' + tz, { weekday: 'short', timeZone: tz }).format(d).replace('.', '');
};
const dayKeyIn = (tz, d) =>
  new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz }).format(d);
// Datumsabstand der nominellen Zone UTC+o zum eigenen Datum in Tagen (−1 = noch gestern, +1 = schon morgen).
const zoneDayDiff = (now, o) =>
  Math.floor((now.getTime() + o * 3600000) / 86400000) -
  Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);

function offsetLabel(hours) {
  if (hours === 0) return 'UTC';
  const sign = hours > 0 ? '+' : '−';
  const abs = Math.abs(hours);
  const h = Math.floor(abs);
  const m = Math.round((abs - h) * 60);
  return `UTC${sign}${h}${m ? ':' + String(m).padStart(2, '0') : ''}`;
}

function currentOffsetHours(tz, d) {
  // Differenz zwischen Wanduhrzeit in tz und UTC.
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(d).reduce((o, p) => (o[p.type] = p.value, o), {});
  const asUtc = Date.UTC(+parts.year, parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return Math.round((asUtc - Math.floor(d.getTime() / 60000) * 60000) / 60000) / 60;
}

// ---------- TopoJSON laden ----------

async function loadMap() {
  const res = await fetch('data/countries-110m.json');
  const topo = await res.json();
  const [sx, sy] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;

  const arcs = topo.arcs.map(arc => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      x += dx; y += dy;
      return [x * sx + tx, y * sy + ty];
    });
  });

  const ring = indices => {
    const pts = [];
    for (const i of indices) {
      const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse();
      a.forEach((p, k) => { if (k > 0 || pts.length === 0) pts.push(p); });
    }
    return pts;
  };

  // Abstufung je Land für den Stil „Politisch“: Länder, die eine Grenzlinie (Arc) teilen,
  // sind Nachbarn. Gierige Färbung, Länder mit vielen Nachbarn zuerst; reichen die Töne
  // nicht, gewinnt der Ton, den die wenigsten Nachbarn haben.
  const geoms = topo.objects.countries.geometries.filter(g => g.id !== '010'); // ohne Antarktis
  const arcOwners = new Map();
  geoms.forEach((g, gi) => {
    const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
    for (const poly of polys) for (const r of poly) for (const a of r) {
      const k = a < 0 ? ~a : a;
      if (!arcOwners.has(k)) arcOwners.set(k, new Set());
      arcOwners.get(k).add(gi);
    }
  });
  const neighbors = geoms.map(() => new Set());
  for (const owners of arcOwners.values()) {
    for (const a of owners) for (const b of owners) if (a !== b) neighbors[a].add(b);
  }
  const tone = new Array(geoms.length).fill(-1);
  [...geoms.keys()].sort((a, b) => neighbors[b].size - neighbors[a].size).forEach(gi => {
    const used = new Array(LAND_TONES).fill(0);
    for (const n of neighbors[gi]) if (tone[n] >= 0) used[tone[n]]++;
    // Bei Gleichstand ab einem vom Land abhängigen Ton suchen, damit Inseln ohne
    // Nachbarn nicht alle denselben Ton bekommen.
    let best = 0;
    for (let s = 0; s < LAND_TONES; s++) {
      const t = (gi + s) % LAND_TONES;
      if (used[t] < used[best] || s === 0) best = t;
    }
    tone[gi] = best;
  });

  // Ringe, die die Datumsgrenze überqueren (Russland, Fidschi), werden "abgewickelt";
  // traceRings() zeichnet sie bei Bedarf zusätzlich um ±360° verschoben.
  const out = [], tones = [], bounds = [];
  const add = (pts, t) => {
    let prev = pts[0][0], shift = 0, min = Infinity, max = -Infinity;
    const unwrapped = pts.map(([lon, lat]) => {
      if (lon - prev > 180) shift -= 360;
      else if (lon - prev < -180) shift += 360;
      prev = lon;
      const l = lon + shift;
      min = Math.min(min, l); max = Math.max(max, l);
      return [l, lat];
    });
    out.push(unwrapped); tones.push(t); bounds.push([min, max]);
  };

  geoms.forEach((g, gi) => {
    if (g.type === 'Polygon') g.arcs.forEach(r => add(ring(r), tone[gi]));
    else if (g.type === 'MultiPolygon') g.arcs.forEach(poly => poly.forEach(r => add(ring(r), tone[gi])));
  });
  return { rings: out, tones, bounds };
}

// ---------- Projektion ----------

// Wählbare Kartenprojektionen (MAP_PROJECTIONS in cities.js). Alle sind zylindrisch: Die Länge
// geht linear in x ein, Meridiane bleiben senkrechte Geraden, und die Karte läuft am Rand
// nahtlos weiter. Nur die Nord-Süd-Achse unterscheidet sich: y(lat) liefert sie in
// „Äquatorgrad“ (gleicher Maßstab wie die Länge), lat(y) ist die Umkehrung.
const PROJ_RAD = Math.PI / 180;
const PROJECTIONS = {
  // Plattkarte: Breite unverändert.
  equirect: { y: lat => lat, lat: y => y },
  // Mercator: winkeltreu, zu den Polen stark vergrößert (bei 90° unendlich, daher begrenzt).
  mercator: {
    y: lat => Math.log(Math.tan(Math.PI / 4 + Math.max(-89, Math.min(89, lat)) * PROJ_RAD / 2)) / PROJ_RAD,
    lat: y => (2 * Math.atan(Math.exp(y * PROJ_RAD)) - Math.PI / 2) / PROJ_RAD,
  },
  // Miller: Kompromiss zwischen Mercator und Plattkarte, Pole endlich.
  miller: {
    y: lat => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * PROJ_RAD)) / PROJ_RAD,
    lat: y => (2.5 * Math.atan(Math.exp(0.8 * y * PROJ_RAD)) - 0.625 * Math.PI) / PROJ_RAD,
  },
  // Gall-Peters: flächentreu, längentreu auf 45° N/S (x = λ·cos 45°, y = sin φ / cos 45°).
  gallPeters: {
    y: lat => 2 * Math.sin(lat * PROJ_RAD) / PROJ_RAD,
    lat: y => Math.asin(Math.max(-1, Math.min(1, y * PROJ_RAD / 2))) / PROJ_RAD,
  },
};
let PROJ = PROJECTIONS[DEFAULT_SETTINGS.projection];
const isEquirect = () => PROJ === PROJECTIONS.equirect;

// Sichtbarer Ausschnitt, in resize() aus MAP_VIEW, Projektion und Fensterformat bestimmt:
// Ausdehnung (lonSpan in Grad, ySpan in projizierten Äquatorgrad), Nordrand (yN, projiziert)
// und Pixel je Einheit (kx, ky). Bei voller Breite (lonSpan 360°) läuft die Karte am Rand
// nahtlos weiter und darf für „Mittag in der Mitte“ verschoben werden; sonst ist sie ein fester
// Ausschnitt. Symbole, Beschriftungen und Linienstärken bleiben unabhängig vom Ausschnitt
// gleich groß, nur die Positionen skalieren.
const VIEW = { lon: 0, yN: LAT_MAX, lonSpan: 360, ySpan: LAT_RANGE, kx: 1, ky: 1 };
const wrapsAround = () => VIEW.lonSpan >= 360;
// Breite von 360° in CSS-Pixeln (bei voller Breite = Kartenbreite).
const worldW = () => 360 * VIEW.kx;

// Längengrad in der Kartenmitte: der des Ausschnitts (meist 0°, Greenwich) oder, mit
// „Mittag in der Mitte“, der Längengrad des Sonnenhöchststands. Wird in render() gesetzt.
let centerLon = 0;
// Längengrad in der Mitte der gecachten Grundkarte (bei voller Breite 0°, render() verschiebt sie).
let baseLon = 0;

const mod = (a, n) => ((a % n) + n) % n;
// Feste Projektion für die gecachte Grundkarte; Längen über ±180° erlaubt.
const baseX = lon => cssW / 2 + (lon - baseLon) * VIEW.kx;
// Projektion für alles Zeitabhängige: berücksichtigt die Verschiebung und bricht um.
const projX = lon => cssW / 2 + (mod(lon - centerLon + 180, 360) - 180) * VIEW.kx;
const projY = lat => (VIEW.yN - PROJ.y(lat)) * VIEW.ky;
const unprojX = x => centerLon + (x - cssW / 2) / VIEW.kx;
const unprojY = y => PROJ.lat(VIEW.yN - y / VIEW.ky);
// Liegt der Punkt (mit Rand m) im sichtbaren Ausschnitt?
const onMap = (x, y, m = 0) => x >= -m && x <= cssW + m && y >= -m && y <= cssH + m;
// Sichtbare Bildschirmabschnitte [x0, x1] eines Längenbereichs; am Kartenrand ggf. zweigeteilt.
function lonSpans(lon0, lon1) {
  const x0 = projX(lon0), w = (lon1 - lon0) * VIEW.kx, out = [];
  forEachWrap(off => {
    const a = Math.max(0, x0 + off), b = Math.min(cssW, x0 + off + w);
    if (b > a) out.push([a, b]);
  });
  return out;
}

// ---------- Layout ----------

// Erweitert den gewählten Ausschnitt so, dass er das verfügbare Format ausfüllt (höchstens bis
// zur ganzen Welt), und bestimmt die Kartengröße in CSS-Pixeln.
// Der Ausschnitt ist in Grad gespeichert; Höhe und Lage werden in der gewählten Projektion bestimmt.
function fitView(availW, availH) {
  const v = MAP_VIEW;
  const yTop = PROJ.y(LAT_MAX), yBottom = PROJ.y(LAT_MIN);
  const yN0 = PROJ.y(v.lat + v.latSpan / 2), yS0 = PROJ.y(v.lat - v.latSpan / 2);
  let lonSpan = v.lonSpan, ySpan = yN0 - yS0;
  availW = Math.max(300, availW);
  availH = Math.max(120, availH);
  const ratio = availW / availH;
  if (lonSpan / ySpan < ratio) lonSpan = Math.min(360, ySpan * ratio);
  else ySpan = Math.min(yTop - yBottom, lonSpan / ratio);
  const w = Math.max(300, Math.floor(Math.min(availW, availH * lonSpan / ySpan)));
  const h = Math.floor(w * ySpan / lonSpan);
  const yN = Math.min(yTop, Math.max(yBottom + ySpan, (yN0 + yS0) / 2 + ySpan / 2));
  Object.assign(VIEW, { lon: lonSpan >= 360 ? 0 : v.lon, yN, lonSpan, ySpan, kx: w / lonSpan, ky: h / ySpan });
  return { w, h };
}

function resize() {
  cancelSurprise();   // Flugbahn gilt nur für die bisherige Kartengröße
  const availW = mapWrap.clientWidth - 48;
  const availH = mapWrap.clientHeight - 32 - 50; // Padding + Zeitzonenleiste
  ({ w: cssW, h: cssH } = fitView(availW, availH));
  dpr = window.devicePixelRatio || 1;
  // Nachtschatten im Seitenverhältnis des Ausschnitts (bei der ganzen Welt in der Plattkarte 720 × 288).
  const nightH = Math.max(1, Math.min(NIGHT_W, Math.round(NIGHT_W * VIEW.ySpan / VIEW.lonSpan)));
  if (nightLayer.height !== nightH) nightLayer.height = nightH;

  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  for (const layer of [underLayer, overLayer]) {
    layer.width = canvas.width;
    layer.height = canvas.height;
  }
  bandsEl.style.width = cssW + 'px';

  buildBaseLayer();
  render(new Date());
}

function buildBaseLayer() {
  baseLayer = document.createElement('canvas');
  baseLayer.width = canvas.width;
  baseLayer.height = canvas.height;
  const b = baseLayer.getContext('2d');
  b.scale(dpr, dpr);
  // Bei voller Breite wird die Grundkarte auf 0° gezeichnet und in render() verschoben,
  // ein Ausschnitt dagegen fest auf seine Mitte.
  baseLon = wrapsAround() ? 0 : VIEW.lon;

  // Farbverlauf über den ganzen Breitenbereich, damit ein Ausschnitt den passenden Teil zeigt.
  const grad = b.createLinearGradient(0, projY(LAT_MAX), 0, projY(LAT_MIN));
  grad.addColorStop(0, COLORS.oceanTop);
  grad.addColorStop(1, COLORS.oceanBottom);
  b.fillStyle = grad;
  b.fillRect(0, 0, cssW, cssH);

  // Länder
  if (MAP_STYLE === 'waterlines') drawWaterlines(b);
  if (MAP_STYLE === 'dots') {
    drawDots(b);
  } else if (MAP_STYLE === 'pencil') {
    drawPencil(b);
  } else if (MAP_STYLE === 'watercolor') {
    drawWatercolor(b);
  } else if (MAP_STYLE === 'ascii') {
    drawAscii(b);
  } else {
    if (MAP_STYLE === 'political') {
      fillPolitical(b);
      traceLand(b);
    } else {
      traceLand(b);
      b.fillStyle = COLORS.land;
      b.fill('evenodd');
    }
    if (MAP_STYLE === 'relief') drawRelief(b);
    const satellite = MAP_STYLE === 'satellite' && drawSatellite(b);
    // Ohne Wasser: keine Küsten und Grenzen, nur das Relief (solange die Bilder laden,
    // bleibt die flache Karte mit Umrissen stehen).
    const drained = MAP_STYLE === 'drained' && drawDrained(b);
    if (!drained) {
      b.strokeStyle = satellite ? 'rgba(255, 255, 255, 0.3)' : COLORS.border;
      b.lineWidth = 0.6;
      b.stroke();
    }
  }

  // Nominelle Zeitzonen-Streifen (15° breit, zentriert auf Vielfachen von 15°)
  for (let o = -12; o <= 12; o++) {
    for (const s of baseShifts(-180, 180)) {
      const x0 = baseX(Math.max(-180, o * 15 - 7.5) + s);
      const x1 = baseX(Math.min(180, o * 15 + 7.5) + s);
      if (o % 2 === 0) {
        b.fillStyle = COLORS.band;
        b.fillRect(x0, 0, x1 - x0, cssH);
      }
      b.strokeStyle = COLORS.bandLine;
      b.lineWidth = 1;
      b.beginPath();
      b.moveTo(Math.round(x0) + 0.5, 0);
      b.lineTo(Math.round(x0) + 0.5, cssH);
      b.stroke();
    }
  }
}

// Verschiebungen um ±360°, mit denen der Längenbereich [min, max] (plus Rand in Grad) in der
// Grundkarte sichtbar ist. So erscheinen Länder an der Datumsgrenze auf beiden Seiten.
function baseShifts(min, max, margin = 0) {
  const lo = baseLon - VIEW.lonSpan / 2 - margin, hi = baseLon + VIEW.lonSpan / 2 + margin;
  return [-360, 0, 360].filter(s => min + s < hi && max + s > lo);
}

// Hängt die Ringe, für die keep(k) gilt, an den aktuellen Pfad an (ohne Füllen oder Zeichnen).
// jitter (CSS-Pixel) verschiebt jeden Punkt pseudozufällig für eine „handgezeichnete“ Linie;
// der Versatz hängt nur von der Koordinate ab, gemeinsame Grenzen bleiben also deckungsgleich.
function traceRings(c, keep = () => true, margin = 0, jitter = 0, salt = 0) {
  rings.forEach((r, k) => {
    if (!keep(k)) return;
    for (const s of baseShifts(ringBounds[k][0], ringBounds[k][1], margin)) {
      r.forEach(([lon, lat], i) => {
        let x = baseX(lon + s), y = projY(lat);
        if (jitter) {
          x += jitter * hashJitter(lon, lat, salt);
          y += jitter * hashJitter(lon, lat, salt + 1);
        }
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      });
      c.closePath();
    }
  });
}

// Legt alle Länderumrisse als einen Pfad an; margin (Grad) nimmt auch knapp außerhalb liegende mit.
function traceLand(c, margin = 0) {
  c.beginPath();
  traceRings(c, undefined, margin);
}

// Kartenstil „Politisch“: jedes Land in einer von LAND_TONES Abstufungen der Landfarbe
// (ringTones aus loadMap, Nachbarländer verschieden). Ein Pfad je Ton; evenodd lässt
// Enklaven wie Lesotho offen, die als eigenes Land in einem anderen Ton gefüllt werden.
function fillPolitical(b) {
  for (let t = 0; t < LAND_TONES; t++) {
    b.beginPath();
    traceRings(b, k => ringTones[k] === t);
    b.fillStyle = COLORS.landTones[t];
    b.fill('evenodd');
  }
}

// Kartenstil „Wasserlinien“: Konturlinien im Meer parallel zur Küste wie auf alten Atlanten.
// Jede Linie entsteht aus einem breiten Strich um die Küste, dessen Inneres wieder
// ausgestanzt wird – von außen nach innen, damit die äußeren Linien erhalten bleiben.
// Gezeichnet auf einer eigenen Ebene; Küsten knapp jenseits des Kartenrands werden mit
// gezeichnet, damit die Linien nahtlos über den Rand laufen (die Grundkarte wird bei
// „Mittag in der Mitte“ verschoben). Das Land wird anschließend darübergefüllt.
const WATERLINES = 5;
function drawWaterlines(b) {
  const layer = document.createElement('canvas');
  layer.width = baseLayer.width;
  layer.height = baseLayer.height;
  const c = layer.getContext('2d');
  c.scale(dpr, dpr);
  c.lineJoin = 'round';
  c.strokeStyle = COLORS.coast;
  const gap = Math.max(2.5, cssW / 450);
  const lw = 0.8;
  const margin = (WATERLINES * gap + lw) / VIEW.kx;
  for (let i = WATERLINES; i >= 1; i--) {
    const d = i * gap;
    traceLand(c, margin);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = COLORS.coastAlpha * (1 - (i - 1) / WATERLINES);
    c.lineWidth = 2 * d + lw;
    c.stroke();
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = 1;
    c.lineWidth = 2 * d - lw;
    c.stroke();
  }
  b.drawImage(layer, 0, 0, cssW, cssH);
}

// Zeichnet ein Weltbild (360° × LAT_MAX … LAT_MIN) passend zum Ausschnitt, ggf. umgebrochen.
function drawWorldImage(b, img) {
  for (const s of baseShifts(-180, 180)) drawLatImage(b, img, LAT_MAX, LAT_MIN, baseX(-180 + s), worldW());
}

// Zeichnet ein Rasterbild, dessen Zeilen gleichmäßig in der Breite von latTop bis latBottom
// verteilt sind, ab x in der Breite w (c ist auf CSS-Pixel skaliert). In der Plattkarte genügt
// Strecken; in den anderen Projektionen wird das Bild in waagerechten Streifen von je step
// Gerätepixeln verteilt, sodass jede Bildzeile auf ihrer Breite liegt.
function drawLatImage(c, img, latTop, latBottom, x, w, step = 2) {
  if (x + w < 0 || x > cssW) return;
  const y0 = projY(latTop), y1 = projY(latBottom);
  if (isEquirect()) { c.drawImage(img, x, y0, w, y1 - y0); return; }
  const sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
  const row = y => (latTop - unprojY(y)) / (latTop - latBottom) * sh;   // Bildzeile an y (CSS-Pixel)
  const top = Math.max(0, Math.floor(y0 * dpr)), bottom = Math.min(Math.ceil(cssH * dpr), Math.ceil(y1 * dpr));
  for (let d = top; d < bottom; d += step) {
    const ya = d / dpr, yb = Math.min(bottom, d + step) / dpr;
    const ra = Math.max(0, row(ya)), rb = Math.min(sh, row(yb));
    if (rb > ra) c.drawImage(img, 0, ra, sw, rb - ra, x, ya, w, yb - ya);
  }
}

// Kartenstil „Punktraster“: Land als gleichmäßiges Punktraster statt als Fläche. Die
// Landmaske wird einmal in CSS-Pixeln gerendert und an den Rasterpunkten abgetastet.
// Die Spaltenzahl ist ganzzahlig, damit das Raster am Kartenrand nahtlos weiterläuft.
function drawDots(b) {
  const cols = Math.round(cssW / Math.max(4, cssW / 260));
  const step = cssW / cols;
  const rows = Math.floor(cssH / step);
  const offY = (cssH - rows * step) / 2;
  const mask = document.createElement('canvas');
  mask.width = cssW;
  mask.height = cssH;
  const m = mask.getContext('2d', { willReadFrequently: true });
  traceLand(m);
  m.fill('evenodd');
  const alpha = m.getImageData(0, 0, cssW, cssH).data;
  const r = step * 0.36;
  b.beginPath();
  for (let j = 0; j < rows; j++) {
    const y = offY + (j + 0.5) * step;
    const row = Math.floor(y) * cssW;
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) * step;
      if (alpha[(row + Math.floor(x)) * 4 + 3] < 128) continue;
      b.moveTo(x + r, y);
      b.arc(x, y, r, 0, 2 * Math.PI);
    }
  }
  b.fillStyle = COLORS.landDot;
  b.fill();
}

// ---------- Kartenstil „ASCII-Kunst“ ----------
// Die Karte als Raster aus Zeichen in Festbreitenschrift. Wie beim Punktraster wird die
// Landmaske offscreen gerendert; je Zelle bestimmt der Landanteil (4 × 4 Stichproben) das
// Zeichen: Küstenzellen laufen über „. : +“ aus, volle Zellen werden „#“. Im Meer stehen
// Wellen „~“, dicht an der Küste und nach außen hin blasser, auf offener See nur vereinzelt.
// Die Spaltenzahl ist ganzzahlig und Nachbarn werden bei voller Breite umgebrochen, damit
// das Raster bei „Mittag in der Mitte“ nahtlos weiterläuft.
const ASCII_RAMP = ['.', ':', '+'];   // Küstenzellen nach steigendem Landanteil
const ASCII_FONT = 'Consolas, "Cascadia Mono", Menlo, "DejaVu Sans Mono", "Courier New", monospace';
function drawAscii(b) {
  const cols = Math.round(cssW / Math.max(7, cssW / 175));
  const cw = cssW / cols;
  const ch = cw * 1.75;   // Zeichenzellen sind etwa doppelt so hoch wie breit
  const rows = Math.floor(cssH / ch);
  const offY = (cssH - rows * ch) / 2;

  const mask = document.createElement('canvas');
  mask.width = cssW;
  mask.height = cssH;
  const m = mask.getContext('2d', { willReadFrequently: true });
  traceLand(m);
  m.fill('evenodd');
  const alpha = m.getImageData(0, 0, cssW, cssH).data;

  // Landanteil je Zelle aus 4 × 4 Stichproben.
  const S = 4;
  const cover = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let n = 0;
      for (let sy = 0; sy < S; sy++) {
        const y = Math.min(cssH - 1, Math.floor(offY + (j + (sy + 0.5) / S) * ch));
        for (let sx = 0; sx < S; sx++) {
          const x = Math.min(cssW - 1, Math.floor((i + (sx + 0.5) / S) * cw));
          if (alpha[(y * cssW + x) * 4 + 3] >= 128) n++;
        }
      }
      cover[j * cols + i] = n / (S * S);
    }
  }

  // Abstand jeder Meereszelle zur nächsten Landzelle (Schachbrett-Metrik, höchstens 3).
  const wrap = wrapsAround();
  const isLand = k => cover[k] >= 0.12;
  const dist = new Uint8Array(cols * rows).fill(3);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if (!isLand(j * cols + i)) continue;
      for (let dj = -2; dj <= 2; dj++) {
        const jj = j + dj;
        if (jj < 0 || jj >= rows) continue;
        for (let di = -2; di <= 2; di++) {
          let ii = i + di;
          if (wrap) ii = (ii + cols) % cols;
          else if (ii < 0 || ii >= cols) continue;
          const k = jj * cols + ii;
          dist[k] = Math.min(dist[k], Math.max(Math.abs(di), Math.abs(dj)));
        }
      }
    }
  }

  // Schriftgröße so wählen, dass ein Zeichen die Zellbreite ausfüllt.
  b.save();
  b.font = `bold 100px ${ASCII_FONT}`;
  const size = Math.min(ch * 0.95, cw * 0.98 * 100 / b.measureText('M').width);
  b.font = `bold ${size.toFixed(2)}px ${ASCII_FONT}`;
  b.textAlign = 'center';
  b.textBaseline = 'middle';

  // Zeichen nach Farbe gruppiert sammeln, damit fillStyle selten wechselt.
  const groups = new Map();
  const put = (style, c, i, j) => {
    if (!groups.has(style)) groups.set(style, []);
    groups.get(style).push(c, (i + 0.5) * cw, offY + (j + 0.5) * ch);
  };
  const waveNear = [rgba(COLORS.coast, COLORS.coastAlpha * 0.8), rgba(COLORS.coast, COLORS.coastAlpha * 0.5)];
  const waveFar = rgba(COLORS.coast, COLORS.coastAlpha * 0.3);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const c = cover[k];
      if (isLand(k)) {
        put(COLORS.asciiLand, c >= 0.8 ? '#' : ASCII_RAMP[Math.min(2, Math.floor((c - 0.12) / 0.23))], i, j);
      } else if (dist[k] < 3) {
        // Küstennahe Wellen: erste Reihe durchgehend, zweite jede zweite Zelle.
        if (dist[k] === 1 || (i + j) % 2 === 0) put(waveNear[dist[k] - 1], '~', i, j);
      } else {
        // Offene See: vereinzelte Wellen, pseudozufällig aus der Zellnummer (Spalte modulo
        // Spaltenzahl, damit es am umgebrochenen Rand passt).
        let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 7919, 0xc2b2ae35);
        h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f);
        h ^= h >>> 16;
        if ((h >>> 0) % 100 < 9) put(waveFar, (h >>> 8) % 3 === 0 ? '-' : '~', i, j);
      }
    }
  }
  for (const [style, list] of groups) {
    b.fillStyle = style;
    for (let n = 0; n < list.length; n += 3) b.fillText(list[n], list[n + 1], list[n + 2]);
  }
  b.restore();
}

// ---------- Kartenstile „Buntstift“ und „Aquarell“ ----------
// Beide kommen ohne zusätzliche Daten aus. Alle Zufallswerte sind deterministisch (fester
// Seed bzw. aus der Koordinate abgeleitet), damit die Karte bei jedem Neuaufbau gleich aussieht.
// Bei voller Breite ist alles horizontal periodisch, damit die Grundkarte bei „Mittag in der
// Mitte“ nahtlos umbricht.

// Zufallsgenerator mit festem Seed (mulberry32), liefert Werte in [0, 1).
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pseudozufall in [−1, 1) aus einer Koordinate; für alle ±360°-Kopien eines Punkts gleich.
function hashJitter(lon, lat, salt) {
  let h = Math.imul(Math.round(lon * 1000) ^ 0x9e3779b9, 0x85ebca6b);
  h ^= Math.imul(Math.round(lat * 1000) + salt * 7919, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 16;
  return (h >>> 0) / 2147483648 - 1;
}

// Leere Zeichenebene in Größe der Basisebene, bereits auf CSS-Pixel skaliert.
function scratchLayer() {
  const layer = document.createElement('canvas');
  layer.width = baseLayer.width;
  layer.height = baseLayer.height;
  const c = layer.getContext('2d');
  c.scale(dpr, dpr);
  return { layer, c };
}

// Weichzeichner für ctx.filter; die Filterlänge wird nicht mit der Transformation skaliert.
const blurPx = r => `blur(${r * dpr}px)`;

// Farbton-Index (0 … LAND_TONES−1) des Landes an einem Punkt, −1 im Meer. Die Länder werden
// dazu offscreen in Rotstufen gefüllt und einmal ausgelesen.
function toneLookup() {
  const mask = document.createElement('canvas');
  mask.width = cssW;
  mask.height = cssH;
  const m = mask.getContext('2d', { willReadFrequently: true });
  for (let t = 0; t < LAND_TONES; t++) {
    m.beginPath();
    traceRings(m, k => ringTones[k] === t);
    m.fillStyle = `rgb(${20 + t * 50}, 0, 0)`;
    m.fill('evenodd');
  }
  const d = m.getImageData(0, 0, cssW, cssH).data;
  return (x, y) => {
    const i = (Math.floor(y) * cssW + Math.floor(x)) * 4;
    if (d[i + 3] < 128) return -1;
    return Math.max(0, Math.min(LAND_TONES - 1, Math.round((d[i] - 20) / 50)));
  };
}

// Schraffur aus kurzen, annähernd parallelen Strichen an zufälligen Stellen. density = Striche
// je 1000 px², len = mittlere Länge, angle = Richtung (Bogenmaß). toneAt(x, y) wählt die Farbe
// aus colors (−1 = kein Strich). Striche nahe dem Rand werden bei voller Breite um ±Kartenbreite
// wiederholt, damit die Schraffur nahtlos weiterläuft.
function hatch(c, rnd, { density, len, angle, width, alpha, colors, toneAt = () => 0 }) {
  const W = cssW, H = cssH;
  const n = Math.round(W * H * density / 1000);
  const offsets = wrapsAround() ? [-W, 0, W] : [0];
  // Zwei Deckkraftstufen je Farbe, damit der Strich ungleichmäßig wirkt.
  const paths = colors.map(() => [new Path2D(), new Path2D()]);
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = rnd() * H;
    const l = len * (0.6 + 0.8 * rnd());
    const a = angle + (rnd() - 0.5) * 0.3;
    const soft = rnd() < 0.45 ? 1 : 0;
    const t = toneAt(x, y);
    if (t < 0) continue;
    const dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l / 2;
    const p = paths[t][soft];
    for (const off of offsets) {
      const cx = x + off;
      if (cx + Math.abs(dx) < 0 || cx - Math.abs(dx) > W) continue;
      p.moveTo(cx - dx, y - dy);
      p.lineTo(cx + dx, y + dy);
    }
  }
  c.save();
  c.lineCap = 'round';
  c.lineWidth = width;
  paths.forEach((pair, t) => pair.forEach((p, soft) => {
    c.strokeStyle = colors[t];
    c.globalAlpha = alpha * (soft ? 0.55 : 1);
    c.stroke(p);
  }));
  c.restore();
}

// Feines Korn (Papierstruktur, Pigmentkörnung) als wiederholte Rauschkachel. Das Korn hat
// keine Struktur, daher fällt die Kachelgrenze auch beim Umbrechen der Karte nicht auf.
function drawGrain(b, alpha, seed) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const tc = tile.getContext('2d');
  const img = tc.createImageData(128, 128);
  const rnd = seededRandom(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (rnd() + rnd() - 1) * 127;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  tc.putImageData(img, 0, 0);
  b.save();
  b.globalCompositeOperation = 'overlay';
  b.globalAlpha = alpha;
  b.fillStyle = b.createPattern(tile, 'repeat');
  b.fillRect(0, 0, cssW, cssH);
  b.restore();
}

// Weiches Wolkenrauschen (Value Noise, drei Oktaven) als Graustufenbild in Viertelauflösung.
// cells = Zellen über die Kartenbreite; das Gitter ist horizontal periodisch.
function cloudNoise(cells, seed) {
  const w = Math.max(16, Math.ceil(cssW / 4)), h = Math.max(8, Math.ceil(cssH / 4));
  const rnd = seededRandom(seed);
  const octaves = [1, 2, 4].map(f => {
    const nx = cells * f, ny = Math.ceil(nx * h / w) + 2;
    return { nx, ny, g: Float32Array.from({ length: nx * ny }, rnd), amp: 1 / f };
  });
  const smooth = t => t * t * (3 - 2 * t);
  const canvasN = document.createElement('canvas');
  canvasN.width = w;
  canvasN.height = h;
  const cn = canvasN.getContext('2d');
  const img = cn.createImageData(w, h);
  const norm = octaves.reduce((s, o) => s + o.amp, 0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (const { nx, ny, g, amp } of octaves) {
        const fx = x / w * nx, fy = y / w * nx;
        const i0 = Math.floor(fx), j0 = Math.min(ny - 2, Math.floor(fy));
        const tx = smooth(fx - i0), ty = smooth(fy - j0);
        const i1 = (i0 + 1) % nx;
        const top = g[j0 * nx + i0] + (g[j0 * nx + i1] - g[j0 * nx + i0]) * tx;
        const bot = g[(j0 + 1) * nx + i0] + (g[(j0 + 1) * nx + i1] - g[(j0 + 1) * nx + i0]) * tx;
        v += (top + (bot - top) * ty) * amp;
      }
      const k = (y * w + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(v / norm * 255);
      img.data[k + 3] = 255;
    }
  }
  cn.putImageData(img, 0, 0);
  return canvasN;
}

// Streifen im Meer entlang der Küste: paint(c) malt auf eine eigene Ebene, die dann auf einen
// weich auslaufenden Saum der Breite width um die Küste beschnitten wird (ohne das Land).
// soft = Weichzeichnung des Saums in CSS-Pixeln.
function drawCoastBand(b, width, paint, soft = width / 3) {
  const { layer, c } = scratchLayer();
  paint(c);
  c.globalCompositeOperation = 'destination-in';
  c.globalAlpha = 1;
  c.filter = blurPx(soft);
  c.lineJoin = 'round';
  c.lineWidth = width;
  c.strokeStyle = '#000';
  traceLand(c, width / VIEW.kx);
  c.stroke();
  c.filter = 'none';
  c.globalCompositeOperation = 'destination-out';
  traceLand(c);
  c.fill('evenodd');
  b.drawImage(layer, 0, 0, cssW, cssH);
}

// Kartenstil „Buntstift“: Papierkorn, schraffierter Küstensaum im Meer, jedes Land mit
// Schraffur in seinem Buntstiftton (zwei Richtungen) und zweimal leicht versetzt
// nachgezogene Umrisse.
function drawPencil(b) {
  const rnd = seededRandom(11);
  drawCoastBand(b, 14, c => hatch(c, rnd, {
    density: 55, len: 11, angle: -0.75, width: 1, alpha: 0.8, colors: [COLORS.oceanWash],
  }));

  b.beginPath();
  traceRings(b, undefined, 0, 0.7, 1);
  b.fillStyle = COLORS.land;
  b.fill('evenodd');
  b.save();
  b.clip('evenodd');
  const toneAt = toneLookup();
  const colors = COLORS.pencilTones;
  hatch(b, rnd, { density: 60, len: 12, angle: -0.75, width: 1.1, alpha: 0.6, colors, toneAt });
  hatch(b, rnd, { density: 18, len: 9, angle: 0.35, width: 0.9, alpha: 0.4, colors, toneAt });
  b.restore();

  drawGrain(b, 0.12, 5);

  b.save();
  b.lineJoin = 'round';
  b.strokeStyle = COLORS.pencilLine;
  for (const [salt, width, alpha] of [[1, 0.9, 1], [3, 0.6, 0.5]]) {
    b.beginPath();
    traceRings(b, undefined, 0, 0.7, salt);
    b.lineWidth = width;
    b.globalAlpha = alpha;
    b.stroke();
  }
  b.restore();
}

// Kartenstil „Aquarell“: wolkige Lasur im Meer mit dunklerem Saum an der Küste, Länder als
// scharf, aber unruhig begrenzte Farbflächen in ihrem Aquarellton; an der Kante sammelt sich
// das Pigment (dünne kräftige Linie, nach innen weich auslaufend), dazu ungleichmäßige
// Deckkraft und feine Körnung.
function drawWatercolor(b) {
  b.save();
  b.globalCompositeOperation = 'soft-light';
  b.globalAlpha = 0.55;
  b.drawImage(cloudNoise(8, 21), 0, 0, cssW, cssH);
  b.restore();
  drawCoastBand(b, 8, c => {
    c.fillStyle = COLORS.oceanWash;
    c.globalAlpha = 0.65;
    c.fillRect(0, 0, cssW, cssH);
  }, 1.5);

  const { layer, c } = scratchLayer();
  c.lineJoin = 'round';
  for (let t = 0; t < LAND_TONES; t++) {
    c.beginPath();
    traceRings(c, k => ringTones[k] === t, 0, 0.8, 7);
    // Scharf begrenzte Farbfläche; der unruhige Umriss kommt allein aus dem Versatz der Punkte.
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.92;
    c.filter = 'none';
    c.fillStyle = COLORS.waterTones[t];
    c.fill('evenodd');
    // Farbrand nur auf bereits bemalter Fläche: außen scharf, weil source-atop an der Kante
    // der Fläche abschneidet, nach innen weich auslaufend …
    c.globalCompositeOperation = 'source-atop';
    c.strokeStyle = COLORS.waterEdges[t];
    c.globalAlpha = 0.35;
    c.filter = blurPx(0.6);
    c.lineWidth = 3;
    c.stroke();
    // … und direkt an der Kante eine dünne, kräftige Pigmentlinie.
    c.globalAlpha = 0.85;
    c.filter = 'none';
    c.lineWidth = 1;
    c.stroke();
  }
  c.filter = 'none';
  b.drawImage(layer, 0, 0, cssW, cssH);

  // Ungleichmäßiger Farbauftrag im Land
  b.save();
  b.beginPath();
  traceRings(b, undefined, 0, 0.8, 7);
  b.clip('evenodd');
  b.globalCompositeOperation = 'soft-light';
  b.globalAlpha = 0.5;
  b.drawImage(cloudNoise(36, 33), 0, 0, cssW, cssH);
  b.restore();

  drawGrain(b, 0.09, 9);
}

// Rasterbilder der Kartenstile „Relief“, „Ohne Wasser“ und „Satellit“ (auf 84° N … 60° S
// zugeschnitten). Jedes Bild wird erst geladen, wenn sein Stil gewählt ist; bis dahin bleibt
// die Karte flach, danach wird die Basisebene neu aufgebaut.
const mapImages = {};
function mapImage(style, src) {
  let img = mapImages[src];
  if (!img) {
    img = mapImages[src] = new Image();
    img.onload = () => { if (MAP_STYLE === style && cssW) { buildBaseLayer(); render(new Date()); } };
    img.src = src;
  }
  return img.complete && img.naturalWidth ? img : null;
}

// Schummerung (Natural Earth, Land und Meer getrennt um Grau 128 normalisiert,
// siehe tools/PrepRelief.java).
const reliefImage = () => mapImage('relief', 'data/relief.jpg');

// Kartenstil „Satellit“: NASA Blue Marble Next Generation (Juli 2004, mit Relief und
// Meerestiefen, siehe tools/PrepSatellite.java). Ersetzt Meer- und Landfarben des Themes
// vollständig; Grenzen werden neutral hell darübergezeichnet. Liefert false, solange das
// Bild noch lädt.
function drawSatellite(b) {
  const img = mapImage('satellite', 'data/satellite.jpg');
  if (!img) return false;
  b.save();
  b.imageSmoothingQuality = 'high';
  drawWorldImage(b, img);
  b.restore();
  return true;
}

// Kartenstil „Ohne Wasser“: die ganze Erdoberfläche samt Meeresboden als Relief (ETOPO1,
// siehe tools/PrepDrained.java). Das Höhenbild wird über drainedRamp() in Theme-Farben
// umgesetzt und die Schummerung wie beim Relief per hard-light darübergelegt. Das Ergebnis
// in Bildauflösung wird je Theme einmal berechnet und gecacht. Liefert false, solange die
// Bilder noch laden.
let drainedCache = null;
function drawDrained(b) {
  const height = mapImage('drained', 'data/drained-height.jpg');
  const shade = mapImage('drained', 'data/drained-shade.jpg');
  if (!height || !shade) return false;
  if (drainedCache?.ramp !== COLORS.drainedRamp) {
    const w = height.naturalWidth, h = height.naturalHeight;
    const layer = document.createElement('canvas');
    layer.width = w;
    layer.height = h;
    const c = layer.getContext('2d', { willReadFrequently: true });
    c.drawImage(height, 0, 0);
    const img = c.getImageData(0, 0, w, h), d = img.data, lut = COLORS.drainedRamp;
    for (let i = 0; i < d.length; i += 4) {
      const g = d[i] * 3;
      d[i] = lut[g];
      d[i + 1] = lut[g + 1];
      d[i + 2] = lut[g + 2];
    }
    c.putImageData(img, 0, 0);
    c.globalCompositeOperation = 'hard-light';
    c.globalAlpha = 0.6;
    c.drawImage(shade, 0, 0, w, h);
    drainedCache = { ramp: COLORS.drainedRamp, layer };
  }
  b.save();
  b.imageSmoothingQuality = 'high';
  drawWorldImage(b, drainedCache.layer);
  b.restore();
  return true;
}

// Legt die Schummerung per hard-light über Meer und Land: Grau 128 lässt die Theme-Farbe
// unverändert, hellere Werte (Gebirge, Schelf) hellen auf, dunklere dunkeln ab. Anders als
// soft-light wirkt das auch auf fast weißem oder fast schwarzem Land (Themes „Hell“, „Nacht“).
function drawRelief(b) {
  const img = reliefImage();
  if (!img) return;
  b.save();
  b.globalCompositeOperation = 'hard-light';
  b.globalAlpha = 0.6;
  b.imageSmoothingQuality = 'high';
  drawWorldImage(b, img);
  b.restore();
}

// ---------- Sonnenstand / Tag-Nacht ----------

function sunPosition(d) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const doy = (d.getTime() - start) / 86400000;
  const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (doy + 10));
  const B = 2 * Math.PI * (doy - 81) / 364;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); // Minuten
  const utcHours = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
  let lon = -15 * (utcHours - 12 + eot / 60);
  lon = ((lon + 540) % 360) - 180;
  return { lat: decl, lon };
}

// Sonnenauf- und -untergang am heutigen Kalendertag der Zeitzone tz (Sonnenaufgangsgleichung,
// genau auf etwa eine Minute). Liefert { rise, set, dayMs } oder { polar: 'day' | 'night' }.
function sunTimes(lat, lon, tz, d) {
  const rad = Math.PI / 180;
  const [y, m, day] = dayKeyIn(tz, d).split('-').map(Number);
  const n = Date.UTC(y, m - 1, day) / 86400000 - 10957;     // Tage seit J2000.0 (12 Uhr UTC)
  const jStar = n - lon / 360;                               // ungefährer Sonnenhöchststand
  const M = mod(357.5291 + 0.98560028 * jStar, 360) * rad;   // mittlere Anomalie
  const C = 1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M);
  const lambda = mod(M / rad + C + 180 + 102.9372, 360) * rad; // ekliptikale Länge
  const transit = jStar + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * lambda);
  const sinD = Math.sin(lambda) * Math.sin(23.4397 * rad);
  const cosD = Math.cos(Math.asin(sinD));
  // −0,833°: Refraktion und Sonnenradius, d. h. der obere Rand berührt den Horizont.
  const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sinD) / (Math.cos(lat * rad) * cosD);
  if (cosW < -1) return { polar: 'day' };
  if (cosW > 1) return { polar: 'night' };
  const w = Math.acos(cosW) / rad / 360;                     // halber Tagbogen in Tagen
  const toDate = j => new Date((j + 10957.5) * 86400000);
  return { rise: toDate(transit - w), set: toDate(transit + w), dayMs: 2 * w * 86400000 };
}

// ---------- Mondstand / Mondphase ----------

// Vereinfachte Mondbahn (Hauptterme nach Meeus), genau auf etwa 1°.
// Liefert den Bildpunkt (Mond im Zenit) sowie Beleuchtung und Phase.
function moonPosition(d) {
  const rad = Math.PI / 180;
  const days = d.getTime() / 86400000 - 10957.5;        // Tage seit J2000.0
  const L = (218.316 + 13.176396 * days) * rad;         // mittlere Länge
  const M = (134.963 + 13.064993 * days) * rad;         // mittlere Anomalie
  const F = (93.272 + 13.229350 * days) * rad;          // Argument der Breite
  const l = L + 6.289 * rad * Math.sin(M);              // ekliptikale Länge
  const b = 5.128 * rad * Math.sin(F);                  // ekliptikale Breite
  const e = 23.4397 * rad;                              // Schiefe der Ekliptik

  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const gmst = (280.16 + 360.9856235 * days) * rad;     // Sternzeit Greenwich
  let lon = (ra - gmst) / rad;
  lon = ((lon % 360) + 540) % 360 - 180;

  // Elongation Mond–Sonne bestimmt die Phase.
  const Ms = (357.5291 + 0.98560028 * days) * rad;
  const sunLon = Ms + (1.9148 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms)) * rad + 282.9372 * rad;
  const elong = ((l - sunLon) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);

  return {
    lat: dec / rad,
    lon,
    illum: (1 - Math.cos(elong)) / 2,   // beleuchteter Anteil 0…1
    waxing: elong < Math.PI,
    elong: elong / rad,                 // 0° = Neumond, 180° = Vollmond
  };
}

// Acht Phasen ab Neumond (i18n.js).
const moonPhaseName = moon => tr('moon.phases')[Math.round(moon.elong / 45) % 8];

// Mondscheibe mit Phase, wie von der Nordhalbkugel gesehen (zunehmend = rechts hell).
function drawMoon(x, y, r, moon) {
  ctx.fillStyle = COLORS.moonGlow;
  ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = COLORS.moonDark;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

  // Heller Rand von oben nach unten, dann Terminator (Halbellipse) zurück nach oben.
  const k = moon.illum;
  const s = moon.waxing ? 1 : -1;                  // Seite des hellen Randes
  const t = k < 0.5 ? s : -s;                      // Seite, zu der sich der Terminator wölbt
  const rx = r * Math.abs(1 - 2 * k);
  ctx.fillStyle = COLORS.moonLit;
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, s < 0);
  if (t > 0) ctx.ellipse(x, y, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
  else ctx.ellipse(x, y, rx, r, 0, Math.PI / 2, Math.PI * 1.5, false);
  ctx.fill();

  ctx.strokeStyle = COLORS.moonRim;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

// Planet als farbige Scheibe mit Rand und Schimmer (unterscheidet ihn von Städte-Punkten),
// Saturn zusätzlich mit Ring.
function drawPlanet(x, y, p) {
  const glowR = p.r * 3;
  const g = ctx.createRadialGradient(x, y, p.r * 0.5, x, y, glowR);
  g.addColorStop(0, rgba(p.color, 0.6));
  g.addColorStop(1, rgba(p.color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, glowR, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = p.color;
  ctx.strokeStyle = COLORS.dotStroke;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (p.ring) {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x, y, p.r * 2, p.r * 0.6, -0.35, 0, Math.PI * 2); ctx.stroke();
  }
}

// Nachtschatten für den sichtbaren Ausschnitt; die Höhe setzt resize() passend zum Format.
const NIGHT_W = 720;
const nightLayer = document.createElement('canvas');
nightLayer.width = NIGHT_W;
nightLayer.height = Math.round(NIGHT_W * LAT_RANGE / 360);
// Goldene und Blaue Stunde (optional), gleiche Auflösung wie der Nachtschatten.
const goldenLayer = document.createElement('canvas');

// Goldene Stunde: Sonne zwischen 6° über und 4° unter dem Horizont; Blaue Stunde: 4° bis 6° darunter.
// Feste Farben, damit beide in jedem Theme als warm bzw. blau erkennbar sind.
const GOLDEN_RGB = [255, 178, 70], GOLDEN_ALPHA = 0.26;
const BLUE_RGB = [70, 120, 235], BLUE_ALPHA = 0.34;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

function buildNightLayer(sun) {
  const n = nightLayer.getContext('2d');
  const NIGHT_H = nightLayer.height;
  const img = n.createImageData(NIGHT_W, NIGHT_H);
  const rad = Math.PI / 180;
  const sinD = Math.sin(sun.lat * rad), cosD = Math.cos(sun.lat * rad);
  const TWILIGHT = -12;    // Grad unter dem Horizont = volle Nacht
  const MAX_ALPHA = shadedNightAlpha(COLORS.nightAlpha, NIGHT_SHADE);
  const [nr, ng, nb] = COLORS.night;
  let gold = null;
  if (SHOW_GOLDEN) {
    goldenLayer.width = NIGHT_W;
    goldenLayer.height = NIGHT_H;
    gold = goldenLayer.getContext('2d').createImageData(NIGHT_W, NIGHT_H);
  }

  for (let y = 0; y < NIGHT_H; y++) {
    // Zeilen sind gleichmäßig in der Projektion verteilt, nicht in der Breite.
    const lat = PROJ.lat(VIEW.yN - (y + 0.5) / NIGHT_H * VIEW.ySpan) * rad;
    const sinL = Math.sin(lat), cosL = Math.cos(lat);
    for (let x = 0; x < NIGHT_W; x++) {
      const lon = (((x + 0.5) / NIGHT_W - 0.5) * VIEW.lonSpan + centerLon) * rad;
      const alt = Math.asin(sinL * sinD + cosL * cosD * Math.cos(lon - sun.lon * rad)) / rad;
      let a = 0;
      if (alt < 0) a = alt <= TWILIGHT ? MAX_ALPHA : (alt / TWILIGHT) * MAX_ALPHA;
      const i = (y * NIGHT_W + x) * 4;
      img.data[i] = nr; img.data[i + 1] = ng; img.data[i + 2] = nb;
      img.data[i + 3] = Math.round(a * 255);
      if (gold && alt < 6 && alt > -6.5) {
        // Weiche Ränder: oben über 1,5°, Übergang Gold → Blau bei −4° und Ausklang bei −6° je über 1°.
        const wg = clamp01((6 - alt) / 1.5) * clamp01(alt + 4.5) * GOLDEN_ALPHA;
        const wb = clamp01(-3.5 - alt) * clamp01(alt + 6.5) * BLUE_ALPHA;
        const ga = wg + wb;
        if (ga > 0) {
          gold.data[i] = (wg * GOLDEN_RGB[0] + wb * BLUE_RGB[0]) / ga;
          gold.data[i + 1] = (wg * GOLDEN_RGB[1] + wb * BLUE_RGB[1]) / ga;
          gold.data[i + 2] = (wg * GOLDEN_RGB[2] + wb * BLUE_RGB[2]) / ga;
          gold.data[i + 3] = Math.round(ga * 255);
        }
      }
    }
  }
  n.putImageData(img, 0, 0);
  if (gold) goldenLayer.getContext('2d').putImageData(gold, 0, 0);
}

// Dämmerungslinien (optional): Sonne 6°, 12° und 18° unter dem Horizont. Jede Linie ist ein
// Kleinkreis im Winkelabstand 90° + Tiefe um den Sonnenzenit, abgetastet über den Richtungswinkel.
const TWILIGHT_DEPTHS = [6, 12, 18];

function renderTwilight(sun) {
  if (!SHOW_TWILIGHT) return;
  const rad = Math.PI / 180;
  const sinS = Math.sin(sun.lat * rad), cosS = Math.cos(sun.lat * rad);
  ctx.save();
  ctx.lineWidth = 1.2;
  ctx.font = '10px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  TWILIGHT_DEPTHS.forEach((depth, k) => {
    const d = (90 + depth) * rad, sinDd = Math.sin(d), cosDd = Math.cos(d);
    const pts = [];
    let prev = null;
    for (let b = 0; b <= 360; b += 2) {
      const br = b * rad;
      const sinLat = sinS * cosDd + cosS * sinDd * Math.cos(br);
      let lon = sun.lon + Math.atan2(Math.sin(br) * sinDd * cosS, cosDd - sinS * sinLat) / rad;
      if (prev !== null) lon = prev + mod(lon - prev + 180, 360) - 180;   // stetig weiterführen
      prev = lon;
      pts.push([lon, Math.asin(sinLat) / rad]);
    }
    // Umschließt die Linie einen Pol, läuft sie einmal um die Erde; forEachWrap deckt beide Ränder ab.
    const ref = pts[0][0], xr = projX(ref);
    const xy = pts.map(([lon, lat]) => [xr + (lon - ref) * VIEW.kx, projY(lat)]);
    ctx.strokeStyle = ctx.fillStyle = COLORS.twilight[k];
    ctx.setLineDash([5, 4]);
    forEachWrap(off => {
      ctx.beginPath();
      xy.forEach(([x, y], i) => (i ? ctx.lineTo(x + off, y) : ctx.moveTo(x + off, y)));
      ctx.stroke();
    });
    // Beschriftung auf der Abendseite, 90° östlich vom Sonnenzenit (nahe am Äquator).
    const [lx, ly] = xy[45];
    forEachWrap(off => {
      if (onMap(lx + off, ly, -12)) ctx.fillText(`−${depth}°`, lx + off + 4, ly - 7);
    });
  });
  ctx.restore();
}

// Sonnenhöhe in Grad an einem Ort, aus dem Sonnenzenit von sunPosition().
function sunAltitude(lat, lon, sun) {
  const rad = Math.PI / 180;
  return Math.asin(Math.sin(lat * rad) * Math.sin(sun.lat * rad) +
    Math.cos(lat * rad) * Math.cos(sun.lat * rad) * Math.cos((lon - sun.lon) * rad)) / rad;
}

// Tooltip-Zeile mit Dämmerungsphase bzw. Goldener/Blauer Stunde und Sonnenhöhe, sonst null.
function sunPhaseLine(lat, lon, now) {
  if (!SHOW_TWILIGHT && !SHOW_GOLDEN) return null;
  const alt = sunAltitude(lat, lon, sunPosition(now));
  const names = [];
  if (SHOW_TWILIGHT) {
    names.push(tr(alt >= 0 ? 'twilight.day' : alt >= -6 ? 'twilight.civil' : alt >= -12 ? 'twilight.nautical'
      : alt >= -18 ? 'twilight.astro' : 'twilight.night'));
  }
  if (SHOW_GOLDEN && alt <= 6 && alt > -4) names.push(tr('twilight.golden'));
  else if (SHOW_GOLDEN && alt <= -4 && alt >= -6) names.push(tr('twilight.blue'));
  if (!names.length) return null;
  const r = Math.round(alt * 10) / 10;
  return tr('twilight.line', { phase: names.join(' · '), alt: (r < 0 ? '−' : '') + formatNumber(Math.abs(r), 1) + '°' });
}

// ---------- Rendering ----------

function render(now) {
  if (!baseLayer) return;
  try {
    renderLayers(now);
  } finally {
    ctx = mainCtx;
  }
  compose(performance.now());
  startMarkAnimation();
  updateTooltip();
  updateLegend();
}

let otherDayShown = false;   // ist eine Zone mit anderem Datum sichtbar (für die Legende)?

// Schraffur für Zonen mit anderem Datum: diagonale Linien, nahtlos kachelbar (8 × 8 CSS-Pixel).
function otherDayPattern() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 8;
  const t = tile.getContext('2d');
  t.strokeStyle = COLORS.otherDay;
  t.lineWidth = 1;
  t.beginPath();
  t.moveTo(0, 8); t.lineTo(8, 0);
  t.moveTo(-1, 1); t.lineTo(1, -1);
  t.moveTo(7, 9); t.lineTo(9, 7);
  t.stroke();
  return ctx.createPattern(tile, 'repeat');
}

// Zonen, in denen ein anderes Datum gilt als bei dir, schraffiert (optional).
function renderOtherDay(now) {
  otherDayShown = false;
  if (!SHOW_OTHER_DAY) return;
  ctx.fillStyle = otherDayPattern();
  for (let o = -12; o <= 12; o++) {
    if (!zoneDayDiff(now, o)) continue;
    for (const [x0, x1] of lonSpans(Math.max(-180, o * 15 - 7.5), Math.min(180, o * 15 + 7.5))) {
      ctx.fillRect(x0, 0, x1 - x0, cssH);
      otherDayShown = true;
    }
  }
}

function renderLayers(now) {
  const sun = sunPosition(now);
  // „Mittag in der Mitte“ nur bei voller Breite; ein Ausschnitt bleibt fest.
  centerLon = CENTER_NOON && wrapsAround() ? sun.lon : VIEW.lon;
  buildNightLayer(sun);

  // ----- untere Ebene: Karte, Nacht, Polarlicht -----
  ctx = underLayer.getContext('2d');

  // Grundkarte um die Kartenmitte verschoben, rechts umgebrochen (ganze Gerätepixel, damit keine Naht entsteht).
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, underLayer.width, underLayer.height);
  const shift = Math.round(mod((baseLon - centerLon) / 360, 1) * baseLayer.width);
  ctx.drawImage(baseLayer, shift, 0);
  if (shift) ctx.drawImage(baseLayer, shift - baseLayer.width, 0);
  ctx.scale(dpr, dpr);

  // Lokale Zeitzone hervorheben
  const localOff = -now.getTimezoneOffset() / 60;
  ctx.fillStyle = COLORS.localBand;
  for (const [x0, x1] of lonSpans(Math.max(-180, localOff * 15 - 7.5), Math.min(180, localOff * 15 + 7.5))) {
    ctx.fillRect(x0, 0, x1 - x0, cssH);
  }

  // Unter dem Nachtschatten, damit die Wolken auf der Nachtseite mit abgedunkelt werden.
  renderClouds();

  // Nacht
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(nightLayer, 0, 0, cssW, cssH);
  if (SHOW_GOLDEN) ctx.drawImage(goldenLayer, 0, 0, cssW, cssH);
  renderTwilight(sun);

  // Über der Nacht, damit die Schraffur auch auf der Nachtseite sichtbar bleibt.
  renderOtherDay(now);

  renderAurora();
  renderGrid();

  hoverTargets = [];

  renderStorms();

  // Vulkane und Beben: nur Positionen und Tooltips, gezeichnet werden sie in compose().
  renderVolcanoes();

  renderQuakes(now);

  // ----- obere Ebene: Mond, Planeten, Sonne, Städte, Raumstationen -----
  ctx = overLayer.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, overLayer.width, overLayer.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Mond
  if (SHOW_MOON) {
    const moon = moonPosition(now);
    if (moon.lat <= LAT_MAX && moon.lat >= LAT_MIN) {
      const mx = projX(moon.lon), my = projY(moon.lat);
      drawMoon(mx, my, 7, moon);
      hoverTargets.push({
        x: mx, y: my, r: 11,
        title: tr('moon.title'),
        lines: [tr('moon.lit', { phase: moonPhaseName(moon), p: Math.round(moon.illum * 100) })],
      });
    }
  }

  // Planeten (planets.js)
  if (SHOW_PLANETS) {
    for (const p of planetPositions(now)) {
      if (p.lat > LAT_MAX || p.lat < LAT_MIN) continue;
      const px = projX(p.lon), py = projY(p.lat);
      drawPlanet(px, py, p);
      hoverTargets.push({
        x: px, y: py, r: Math.max(8, p.r + 4),
        title: tr('planet.' + p.id),
        lines: [
          tr('planet.zenith', { coords: formatLatLon(p.lat, p.lon, 1) }),
          tr('planet.dist', formatPlanetDistance(p.distAu)),
        ],
      });
    }
  }

  // Sonne
  if (SHOW_SUN && sun.lat <= LAT_MAX && sun.lat >= LAT_MIN) {
    const sx = projX(sun.lon), sy = projY(sun.lat);
    hoverTargets.push({ x: sx, y: sy, r: 11, title: tr('sun.title'), lines: [tr('sun.zenith')] });
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 22);
    g.addColorStop(0, COLORS.sunGlow);
    g.addColorStop(1, COLORS.sunGlowEnd);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
  }

  drawCities(now, localOff);
  renderSats(now);
  renderBands(now, localOff);
}

// ---------- Tooltip für Sonne, Mond, Raumstationen und Städte ----------

// { x, y, r, title, lines, rects? } in CSS-Pixeln der Karte. Getroffen wird der Kreis um (x, y)
// oder eines der Rechtecke (z. B. das Label einer Stadt).
let hoverTargets = [];
let mouse = null;        // letzte Mausposition über der Karte
const tooltipEl = document.getElementById('mapTooltip');

function updateTooltip() {
  // Zuletzt gezeichnetes Objekt gewinnt bei Überlappung (ISS über Städten über Sonne über Mond).
  const hit = mouse && (hoverTargets.findLast(t =>
    Math.hypot(mouse.x - t.x, mouse.y - t.y) <= t.r ||
    (t.rects || []).some(r => mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h))
    || auroraHoverTarget(mouse));
  if (!hit) { tooltipEl.hidden = true; return; }
  tooltipEl.replaceChildren(
    Object.assign(document.createElement('strong'), { textContent: hit.title }),
    ...hit.lines.map(text => Object.assign(document.createElement('span'), { textContent: text })),
  );
  tooltipEl.hidden = false;
  // Über dem Objekt (samt Label) anzeigen, am Kartenrand nach innen bzw. unten ausweichen.
  let y0 = hit.y - hit.r, y1 = hit.y + hit.r;
  for (const r of hit.rects || []) { y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y + r.h); }
  const w = tooltipEl.offsetWidth, h = tooltipEl.offsetHeight;
  const left = Math.max(4, Math.min(cssW - w - 4, hit.x - w / 2));
  const top = y0 - h - 6 >= 4 ? y0 - h - 6 : y1 + 6;
  tooltipEl.style.left = left + 'px';
  tooltipEl.style.top = top + 'px';
}

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  updateTooltip();
});
canvas.addEventListener('mouseleave', () => { mouse = null; updateTooltip(); });

function updateLegend() {
  document.getElementById('legendSun').hidden = !SHOW_SUN;
  document.getElementById('legendMoon').hidden = !SHOW_MOON;
  document.getElementById('legendPlanets').hidden = !SHOW_PLANETS;
  for (const sat of SATELLITES) {
    const id = 'legend' + sat.id[0].toUpperCase() + sat.id.slice(1);
    document.getElementById(id).hidden = !(SHOW_SAT[sat.id] && sats[sat.id].el);
  }
  document.getElementById('legendQuake').hidden = !(SHOW_QUAKES && quakesLoaded);
  const legendVolcano = document.getElementById('legendVolcano');
  legendVolcano.hidden = !(SHOW_VOLCANOES && volcanoesLoaded);
  legendVolcano.querySelector('span').textContent = tr(visibleVolcanoes().length ? 'legend.volcano' : 'legend.volcanoNone');
  document.getElementById('legendAurora').hidden = !(SHOW_AURORA && aurora);
  document.getElementById('legendClouds').hidden = !(SHOW_CLOUDS && clouds);
  document.getElementById('legendWork').hidden = !SHOW_WORK;
  document.getElementById('legendOtherDay').hidden = !otherDayShown;
  document.getElementById('legendTwilight').hidden = !SHOW_TWILIGHT;
  document.getElementById('legendGolden').hidden = !SHOW_GOLDEN;
  document.getElementById('legendBlue').hidden = !SHOW_GOLDEN;
  const legendStorm = document.getElementById('legendStorm');
  legendStorm.hidden = !(SHOW_STORMS && stormsLoaded);
  legendStorm.querySelector('span').textContent = tr(storms.length ? 'legend.storm' : 'legend.stormNone');
}

function drawCities(now, localOff) {
  const scale = Math.min(1, Math.max(0.78, cssW / 1400));
  const nameSize = Math.round(11 * scale);
  const timeSize = Math.round(14 * scale);
  const padX = 6, padY = 4, gap = 2;
  const localDay = dayKeyIn(LOCAL_TZ, now);
  const placed = [];

  const overlapArea = r => placed.reduce((sum, p) => {
    const ox = Math.min(r.x + r.w + 2, p.x + p.w) - Math.max(r.x - 2, p.x);
    const oy = Math.min(r.y + r.h + 2, p.y + p.h) - Math.max(r.y - 2, p.y);
    return sum + (ox > 0 && oy > 0 ? ox * oy : 0);
  }, 0);
  const inside = r => r.x >= 2 && r.y >= 2 && r.x + r.w <= cssW - 2 && r.y + r.h <= cssH - 2;

  // Zuerst alle Punkte als Hindernisse registrieren; Städte außerhalb des Ausschnitts entfallen.
  const items = CITIES.filter(c => onMap(projX(c.lon), projY(c.lat))).map(c => {
    const x = projX(c.lon), y = projY(c.lat);
    placed.push({ x: x - 5, y: y - 5, w: 10, h: 10 });
    const isLocal = c.tz === LOCAL_TZ || currentOffsetHours(c.tz, now) === localOff;
    const day = dayKeyIn(c.tz, now);
    const name = day !== localDay ? `${c.name} · ${weekdayIn(c.tz, now)}` : c.name;
    const wx = SHOW_WEATHER ? weather.get(weatherKey(c)) : null;
    const flag = SHOW_FLAGS ? flagImage(c.country) : null;
    const work = SHOW_WORK && isWorkTime(c, now);
    const air = SHOW_AIR ? airQuality.get(weatherKey(c)) : null;
    return { c, x, y, isLocal, name, time: timeIn(c.tz, now), wx, flag, work, air };
  });

  // Flagge im Seitenverhältnis 4:3, so hoch wie die Großbuchstaben des Namens.
  const flagH = Math.round(nameSize * 0.85);
  const flagW = Math.round(flagH * 4 / 3);
  const flagGap = 4;

  const iconSize = Math.round(timeSize * 1.15);
  const tempSize = Math.round(12 * scale);
  const tempFont = `${tempSize}px "Segoe UI", system-ui, sans-serif`;
  const workSize = Math.round(timeSize * 0.8);
  const workGap = 6;
  const airSize = Math.round(timeSize * 1.05);
  const airGap = 6;

  for (const it of items) {
    ctx.font = `${nameSize}px "Segoe UI", system-ui, sans-serif`;
    const wName = ctx.measureText(it.name).width + (it.flag ? flagW + flagGap : 0);
    ctx.font = `600 ${timeSize}px "Segoe UI", system-ui, sans-serif`;
    const wTime = ctx.measureText(it.time).width;
    const wWork = it.work ? workGap + workSize : 0;
    let wWeather = 0;
    if (it.wx) {
      it.temp = formatTemp(it.wx.temp, TEMP_UNIT);
      ctx.font = tempFont;
      wWeather = 8 + iconSize + 3 + ctx.measureText(it.temp).width;
    }
    const wAir = it.air ? airGap + airSize : 0;
    const w = Math.max(wName, wTime + wWork + wWeather + wAir) + padX * 2;
    const h = nameSize + timeSize + gap + padY * 2;

    const { x, y } = it;
    const candidates = [
      { x: x + 9,      y: y - h / 2 },  // rechts
      { x: x - 9 - w,  y: y - h / 2 },  // links
      { x: x + 6,      y: y - 6 - h },  // oben rechts
      { x: x + 6,      y: y + 6 },      // unten rechts
      { x: x - 6 - w,  y: y - 6 - h },  // oben links
      { x: x - 6 - w,  y: y + 6 },      // unten links
      { x: x - w / 2,  y: y - 10 - h }, // oben
      { x: x - w / 2,  y: y + 10 },     // unten
      // weiter entfernt, mit Hilfslinie
      { x: x - w - 14, y: y + 14,         leader: true },
      { x: x + 14,     y: y + 14,         leader: true },
      { x: x - w - 14, y: y - 14 - h,     leader: true },
      { x: x + 14,     y: y - 14 - h,     leader: true },
      { x: x - w / 2,  y: y + 22,         leader: true },
      { x: x - w / 2,  y: y - 22 - h,     leader: true },
    ].map(p => ({ ...p, w, h }));

    // Erste Position ohne Überlappung, sonst die mit der geringsten.
    let box = null, best = Infinity;
    for (const r of candidates) {
      if (!inside(r)) continue;
      const a = overlapArea(r);
      if (a === 0) { box = r; break; }
      if (a < best) { best = a; box = r; }
    }
    box = box || candidates[0];
    placed.push(box);
    hoverTargets.push({
      x, y, r: 8,
      rects: [box],
      title: it.c.name,
      lines: cityTooltipLines(it.c, now),
    });

    const accent = it.isLocal ? COLORS.local : COLORS.city;

    if (box.leader) {
      const cx = Math.max(box.x, Math.min(x, box.x + box.w));
      const cy = Math.max(box.y, Math.min(y, box.y + box.h));
      ctx.strokeStyle = COLORS.leader;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(cx, cy); ctx.stroke();
    }

    // Label
    ctx.fillStyle = COLORS.labelBg;
    roundRect(box.x, box.y, box.w, box.h, 5);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(box.x, box.y + 4, 2, box.h - 8);

    ctx.textBaseline = 'top';
    ctx.font = `${nameSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = COLORS.labelName;
    let nameX = box.x + padX;
    if (it.flag) {
      const fy = Math.round(box.y + padY + (nameSize - flagH) / 2 + 1);
      ctx.drawImage(it.flag, nameX, fy, flagW, flagH);
      ctx.strokeStyle = COLORS.flagRim;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(nameX + 0.25, fy + 0.25, flagW - 0.5, flagH - 0.5);
      nameX += flagW + flagGap;
    }
    ctx.fillText(it.name, nameX, box.y + padY);
    ctx.font = `600 ${timeSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = it.isLocal ? COLORS.local : COLORS.labelTime;
    const rowY = box.y + padY + nameSize + gap;
    ctx.fillText(it.time, box.x + padX, rowY);

    if (it.work) {
      drawBriefcase(box.x + padX + wTime + workGap, rowY + (timeSize - workSize) / 2 + 1, workSize, COLORS.work);
    }

    if (it.wx) {
      const ix = box.x + padX + wTime + wWork + 8;
      const iy = rowY + (timeSize - iconSize) / 2 + 1;
      drawWeatherIcon(ctx, weatherKind(it.wx.code), it.wx.day, ix, iy, iconSize, COLORS.weather);
      ctx.font = tempFont;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.labelTemp;
      ctx.fillText(it.temp, ix + iconSize + 3, rowY + timeSize / 2 + 1);
      ctx.textBaseline = 'top';
    }

    // Luftqualität hinter Uhrzeit, Aktentasche und Wetter
    if (it.air) {
      const ax = box.x + padX + wTime + wWork + wWeather + airGap;
      const ay = rowY + (timeSize - airSize) / 2 + 1;
      drawAirIcon(ctx, ax, ay, airSize, COLORS.air[airLevel(it.air.aqi)], COLORS.airCutout, COLORS.airRim);
    }

    // Punkt
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.dotStroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderBands(now, localOff) {
  const roundedLocal = Math.round(localOff);
  const bandW = 15 * VIEW.kx;
  // Jede Zone als Abschnitt(e) unterhalb der Karte, passend zur aktuellen Verschiebung.
  const segs = [];
  for (let o = -12; o <= 12; o++) {
    for (const [x0, x1] of lonSpans(Math.max(-180, o * 15 - 7.5), Math.min(180, o * 15 + 7.5))) {
      if (x1 - x0 > 0.01) segs.push({ o, x0, x1 });
    }
  }
  segs.sort((a, b) => a.x0 - b.x0);

  const html = segs.map(({ o, x0, x1 }) => {
    const w = x1 - x0;
    const cls = ['band'];
    if (o === roundedLocal) cls.push('local');
    const t = new Date(now.getTime() + o * 3600000);
    const otherDay = SHOW_OTHER_DAY && zoneDayDiff(now, o) !== 0;
    if (otherDay) cls.push('other-day');
    if (w < bandW * 0.75) cls.push('edge');
    if (w < bandW * 0.99 && x0 < 0.5) cls.push('start');
    else if (w < bandW * 0.99 && x1 > cssW - 0.5) cls.push('end');
    let body = '';
    if (w >= bandW * 0.45) {
      const { time, period } = splitClock(
        formatter('utc', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' }).format(t), CLOCK);
      const label = Math.abs(o) === 12 ? (o > 0 ? '+12' : '−12') : offsetLabel(o).replace('UTC', '') || 'UTC';
      // Bei anderem Datum steht der Wochentag hinter dem Versatz, sofern der Abschnitt breit genug ist.
      const wd = otherDay && w >= bandW * 0.75 ? ` <span class="wd">${weekdayIn('UTC', t)}</span>` : '';
      body = `<div class="off">${label}${wd}</div><div class="time">${time}${period ? `<span class="ampm">${period}</span>` : ''}</div>`;
    }
    const title = otherDay ? `${offsetLabel(o)} · ${weekdayIn('UTC', t)}` : offsetLabel(o);
    return `<div class="${cls.join(' ')}" style="flex-grow:${w.toFixed(3)}" title="${title}">${body}</div>`;
  });
  bandsEl.innerHTML = html.join('');
}

// ---------- Kopfzeile ----------

const elTime = document.getElementById('localTime');
const elDate = document.getElementById('localDate');
const elZone = document.getElementById('localZone');
const elWeek = document.getElementById('localWeek');

function updateHeader(now) {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const { time, period } = splitClock(`${hh}:${mm}`, CLOCK);
  elTime.innerHTML = `${time}<span class="sec">:${ss}</span>${period ? `<span class="ampm">${period}</span>` : ''}`;
  const own = ownDateNames();
  elDate.textContent = own
    ? `${own.weekdays[now.getDay()]}, ${now.getDate()}. ${own.months[now.getMonth()]} ${now.getFullYear()}`
    : now.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  elZone.textContent = `${LOCAL_TZ.replace(/_/g, ' ')} · ${offsetLabel(-now.getTimezoneOffset() / 60)}`;
  elWeek.textContent = `${tr('header.week', { n: isoWeek(now) })} · ${tr('header.day', { n: dayOfYear(now) })}`;
}

// Kalenderwoche nach ISO 8601 (Woche mit dem ersten Donnerstag des Jahres ist KW 1).
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); // Donnerstag derselben Woche
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}

// Tag des Jahres, 1 … 366.
function dayOfYear(d) {
  return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 86400000 + 1;
}

// ---------- Start ----------

function tick() {
  const now = new Date();
  updateHeader(now);
  // ISS, Tiangong und Hubble legen pro Minute rund 4 Längengrade zurück, mit ihnen alle 10 Sekunden neu zeichnen.
  const step = anySatShown() ? 10000 : 60000;
  const slot = Math.floor(now.getTime() / step);
  if (slot !== lastSlot) {
    lastSlot = slot;
    render(now);
    if (SHOW_WEATHER && now.getTime() - weatherLoadedAt > WEATHER_TTL) refreshWeather();
    if (SHOW_AIR && now.getTime() - airLoadedAt > AIR_TTL) refreshAirQuality();
    for (const sat of SATELLITES) {
      if (SHOW_SAT[sat.id] && now.getTime() - sats[sat.id].loadedAt > TLE_TTL) refreshSat(sat);
    }
    if (SHOW_QUAKES && now.getTime() - quakesLoadedAt > QUAKE_TTL) refreshQuakes();
    if (SHOW_VOLCANOES && now.getTime() - volcanoesLoadedAt > VOLCANO_TTL) refreshVolcanoes();
    if (SHOW_AURORA && now.getTime() - auroraLoadedAt > AURORA_TTL) refreshAurora();
    if (SHOW_CLOUDS && now.getTime() - cloudsLoadedAt > CLOUDS_TTL) refreshClouds();
    if (SHOW_STORMS && now.getTime() - stormsLoadedAt > STORM_TTL) refreshStorms();
  }
}

(async function init() {
  applyI18n();
  updateHeader(new Date());
  const [map, settings, themeState] = await Promise.all([loadMap(), loadSettings(), loadThemeState()]);
  ({ rings, tones: ringTones, bounds: ringBounds } = map);
  if (settings.lang !== LANG) { setLanguage(settings.lang); applyI18n(); updateHeader(new Date()); }
  CITIES = resolveCities(settings);
  SHOW_WEATHER = settings.showWeather;
  SHOW_AIR = settings.showAirQuality;
  SHOW_SUN = settings.showSun;
  SHOW_MOON = settings.showMoon;
  SHOW_PLANETS = settings.showPlanets;
  SHOW_FLAGS = settings.showFlags;
  CENTER_NOON = settings.centerNoon;
  SHOW_SAT = satVisibility(settings);
  SHOW_SAT_TRACK = satTrackVisibility(settings);
  TEMP_UNIT = settings.tempUnit;
  CLOCK = settings.clock;
  SHOW_QUAKES = settings.showQuakes;
  QUAKE_MIN_MAG = settings.quakeMinMag;
  SHOW_VOLCANOES = settings.showVolcanoes;
  VOLCANO_MIN_VEI = settings.volcanoMinVei;
  SHOW_AURORA = settings.showAurora;
  SHOW_CLOUDS = settings.showClouds;
  SHOW_GRID = settings.showGrid;
  SHOW_OTHER_DAY = settings.showOtherDay;
  SHOW_TWILIGHT = settings.showTwilight;
  SHOW_GOLDEN = settings.showGoldenHour;
  SHOW_WORK = settings.showWorkHours;
  SHOW_STORMS = settings.showStorms;
  MAP_STYLE = settings.mapStyle;
  PROJ = PROJECTIONS[settings.projection];
  NIGHT_SHADE = settings.nightShade;
  MAP_VIEW = settings.mapView;
  setTheme(themeState);
  resize();
  refreshWeather();
  refreshAirQuality();
  refreshSats();
  refreshQuakes();
  refreshVolcanoes();
  refreshAurora();
  refreshClouds();
  refreshStorms();
  setSurprises(settings.surprises);

  onThemeChanged(setTheme);

  onSettingsChanged(s => {
    if (s.lang !== LANG) { setLanguage(s.lang); applyI18n(); }
    CITIES = resolveCities(s);
    SHOW_WEATHER = s.showWeather;
    SHOW_AIR = s.showAirQuality;
    SHOW_SUN = s.showSun;
    SHOW_MOON = s.showMoon;
    SHOW_PLANETS = s.showPlanets;
    SHOW_FLAGS = s.showFlags;
    CENTER_NOON = s.centerNoon;
    SHOW_SAT = satVisibility(s);
    SHOW_SAT_TRACK = satTrackVisibility(s);
    TEMP_UNIT = s.tempUnit;
    CLOCK = s.clock;
    SHOW_QUAKES = s.showQuakes;
    QUAKE_MIN_MAG = s.quakeMinMag;
    SHOW_VOLCANOES = s.showVolcanoes;
    VOLCANO_MIN_VEI = s.volcanoMinVei;
    SHOW_AURORA = s.showAurora;
    SHOW_CLOUDS = s.showClouds;
    SHOW_GRID = s.showGrid;
    SHOW_OTHER_DAY = s.showOtherDay;
    SHOW_TWILIGHT = s.showTwilight;
    SHOW_GOLDEN = s.showGoldenHour;
    SHOW_WORK = s.showWorkHours;
    SHOW_STORMS = s.showStorms;
    NIGHT_SHADE = s.nightShade;
    const styleChanged = s.mapStyle !== MAP_STYLE;
    // Eine andere Projektion ändert das Kartenformat wie ein neuer Ausschnitt.
    const viewChanged = !sameMapView(s.mapView, MAP_VIEW) || PROJECTIONS[s.projection] !== PROJ;
    MAP_STYLE = s.mapStyle;
    MAP_VIEW = s.mapView;
    PROJ = PROJECTIONS[s.projection];
    updateHeader(new Date());
    if (styleChanged) buildCloudLayer();   // Wolkenfarbe hängt am Stil (Satellit)
    if (viewChanged) resize();   // neues Kartenformat, baut Grundkarte und Ebenen neu auf
    else if (styleChanged) buildBaseLayer();
    if (!viewChanged) render(new Date());
    refreshWeather();   // holt nur fehlende/veraltete Städte nach (Cache)
    refreshAirQuality();
    refreshSats(true);   // nur eingeschaltete Objekte ohne Bahnelemente
    // Neu laden beim Einschalten oder wenn die Mindeststärke einen anderen Feed braucht.
    if (SHOW_QUAKES && (!quakesLoaded || quakeFeedLoaded !== quakeFeed(QUAKE_MIN_MAG))) refreshQuakes();
    if (SHOW_VOLCANOES && !volcanoesLoaded) refreshVolcanoes();
    if (SHOW_AURORA && !aurora) refreshAurora();
    if (SHOW_CLOUDS && !clouds) refreshClouds();
    if (SHOW_STORMS && !stormsLoaded) refreshStorms();
    setSurprises(s.surprises);
  });

  // openOptionsPage schlägt fehl, wenn Chrome noch ein Manifest ohne options_ui
  // geladen hat (Erweiterung nach Update nicht neu geladen). Dann direkt öffnen.
  document.getElementById('settingsBtn').addEventListener('click', async () => {
    try {
      await chrome.runtime.openOptionsPage();
    } catch {
      location.href = 'options.html';
    }
  });
  lastSlot = Math.floor(Date.now() / (anySatShown() ? 10000 : 60000));
  setInterval(tick, 1000);

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 100);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { lastSlot = -1; tick(); }
  });
})();
