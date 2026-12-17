'use strict';

// Kleine Überraschungen: seltene, teils saisonale Animationen über der Karte (Einstellung „surprises“).
// Sie laufen als SVG oder kleines eigenes Canvas in einer Ebene über der Karte, damit diese
// währenddessen nicht neu gezeichnet wird, und nehmen keine Mausereignisse an.
//
// Jeder Eintrag in SURPRISES hat
//   active(d): passt der Zeitpunkt (Ortszeit)?
//   chance(d): Wahrscheinlichkeit, dass die Überraschung kurz nach dem Öffnen des Tabs kommt
//   again(d):  Wahrscheinlichkeit je späterem Versuch in offenen Tabs (ohne Angabe 1)
//   next(d):   optional, fester Startzeitpunkt (ms) nach d, unabhängig vom Zufall
//   play(d, demo): startet die Animation und liefert { el, anim } oder null, wenn kein Platz ist;
//              demo = über den Testparameter gestartet, also womöglich außerhalb der Saison
//
// Zum Testen außerhalb der Saison: newtab.html?surprise=<id>, z. B. ?surprise=santa, oder ?surprise=all für alle zugleich,
// mehrere mit Komma getrennt: ?surprise=whale,kraken.

// Vorschau: Die hier genannten Überraschungen (id, mehrere mit Komma getrennt, oder 'all') starten beim Öffnen jedes Tabs sofort,
// unabhängig von Datum und Zufall, wie mit ?surprise=<id>. Für den normalen Betrieb leer lassen.
const SURPRISE_PREVIEW = '';
const SURPRISE_FIRST_DELAY = [3000, 8000];             // ms nach dem Öffnen des Tabs
const SURPRISE_PAUSE = [10 * 60000, 20 * 60000];       // ms zwischen zwei Versuchen in offenen Tabs
const SURPRISE_FIXED_CHECK = 3600000;                  // ms, so oft nach festen Startzeitpunkten sehen
const HOUR = 3600000;
const ARCTIC_CIRCLE = 66.56;

const randomBetween = (lo, hi) => lo + Math.random() * (hi - lo);

// 1. Advent bis einschließlich Heiligabend. Der 4. Advent ist der letzte Sonntag bis zum 24.12.
function isAdvent(d) {
  const y = d.getFullYear();
  const firstAdvent = new Date(y, 11, 24 - new Date(y, 11, 24).getDay() - 21);
  return d >= firstAdvent && d < new Date(y, 11, 25);
}

// Liegt das Datum (Monat 1 … 12) zwischen den beiden Tagen einschließlich?
const isBetweenDays = (d, month, from, to) => d.getMonth() + 1 === month && d.getDate() >= from && d.getDate() <= to;

const isPirateDay = d => isBetweenDays(d, 9, 19, 19);

const SURPRISES = [
  {
    id: 'santa',
    active: isAdvent,
    chance: d => (d.getMonth() === 11 && d.getDate() === 24 ? 0.6 : 0.15),
    play: playSanta,
  },
  {
    id: 'newyear',
    active: d => newYearPlaces(d).length > 0,
    chance: () => 0.6,
    again: () => 0,      // in offenen Tabs nur zu jedem Jahreswechsel (next)
    next: nextNewYear,
    play: playFireworks,
  },
  {
    id: 'pirates',      // ganzjährig, am Sprich-wie-ein-Pirat-Tag (19. September) deutlich häufiger
    active: () => true,
    chance: d => (isPirateDay(d) ? 0.4 : 0.02),
    again: d => (isPirateDay(d) ? 1 : 0.05),
    play: playPirates,
  },
  {
    id: 'witch',      // Walpurgisnacht und Halloween, jeweils bis 4 Uhr am nächsten Morgen
    active: d => {
      const evening = new Date(d.getTime() - 4 * HOUR);
      return isBetweenDays(evening, 4, 30, 30) || isBetweenDays(evening, 10, 31, 31);
    },
    chance: () => 0.4,
    play: playWitch,
  },
  {
    id: 'meteors',      // Perseiden und Geminiden um ihr Maximum
    active: d => isBetweenDays(d, 8, 10, 14) || isBetweenDays(d, 12, 12, 15),
    chance: () => 0.3,
    play: playMeteors,
  },
  {
    id: 'whale',
    active: () => true,
    chance: () => 0.02,
    again: () => 0.05,
    play: playWhale,
  },
  {
    id: 'nautilus',      // Kapitän Nemos U-Boot aus „20.000 Meilen unter dem Meer“
    active: () => true,
    chance: () => 0.02,
    again: () => 0.05,
    play: playNautilus,
  },
  {
    id: 'kraken',
    active: () => true,
    chance: () => 0.02,
    again: () => 0.05,
    play: playKraken,
  },
  {
    id: 'bigfoot',
    active: () => true,
    chance: () => 0.02,
    again: () => 0.05,
    play: playBigfoot,
  },
  {
    id: 'yeti',
    active: () => true,
    chance: () => 0.02,
    again: () => 0.05,
    play: playYeti,
  },
];

// ---------- Ablauf ----------

let surprisesOn = false;
let surpriseTimer = 0;
let surpriseFixedTimer = 0;
const surpriseRuns = new Set();      // laufende Animationen { el, anim }; mehrere nur in der Vorschau

// Nach dem Laden und bei jeder Änderung der Einstellungen aufrufen.
function setSurprises(on) {
  if (on === surprisesOn) return;
  surprisesOn = on;
  clearTimeout(surpriseTimer);
  clearTimeout(surpriseFixedTimer);
  if (!on) { cancelSurprise(); return; }

  const now = new Date();
  const ids = (new URLSearchParams(location.search).get('surprise') || SURPRISE_PREVIEW).split(',');
  const demo = SURPRISES.filter(s => ids.includes('all') || ids.includes(s.id));
  const first = demo.length ? null : pickSurprise(now, s => s.chance(now));
  if (demo.length) scheduleSurprise([500, 500], demo, true);
  else if (first) scheduleSurprise(SURPRISE_FIRST_DELAY, [first]);
  else scheduleSurprise(SURPRISE_PAUSE);
  scheduleFixedSurprise();
}

// Würfelt die gerade passenden Überraschungen in zufälliger Reihenfolge aus; meist undefined.
function pickSurprise(now, probability) {
  return shuffled(SURPRISES).find(s => s.active(now) && Math.random() < probability(s));
}

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}

// Ohne feste Vorgabe wird erst beim Ablauf unter den dann passenden Überraschungen gewählt.
function scheduleSurprise([lo, hi], chosen, demo = false) {
  surpriseTimer = setTimeout(() => {
    const now = new Date();
    const next = chosen || [pickSurprise(now, s => (s.again ? s.again(now) : 1))].filter(Boolean);
    for (const s of next) startSurprise(s, now, demo);
    scheduleSurprise(SURPRISE_PAUSE);
  }, randomBetween(lo, hi));
}

// Überraschungen mit festem Startzeitpunkt. Regelmäßig neu nachsehen statt einmal lange zu warten:
// Das übersteht den Ruhezustand und die Höchstdauer von setTimeout.
function scheduleFixedSurprise() {
  const now = new Date();
  let at = Infinity, surprise = null;
  for (const s of SURPRISES) {
    const t = s.next ? s.next(now) : Infinity;
    if (t < at) { at = t; surprise = s; }
  }
  surpriseFixedTimer = setTimeout(() => {
    const then = new Date();
    if (then.getTime() >= at && !document.hidden) {
      cancelSurprise();      // der feste Termin hat Vorrang
      startSurprise(surprise, then);
    }
    scheduleFixedSurprise();
  }, Math.min(at - now.getTime(), SURPRISE_FIXED_CHECK));
}

function startSurprise(surprise, now = new Date(), demo = false) {
  if ((surpriseRuns.size && !demo) || document.hidden || reducedMotion.matches) return;
  const run = surprise.play(now, demo);
  if (!run) return;
  surpriseRuns.add(run);
  run.anim.onfinish = () => endSurprise(run);
}

function endSurprise(run) {
  surpriseRuns.delete(run);
  run.anim.onfinish = null;
  run.anim.cancel();
  run.el.remove();
}

// Beendet alles Laufende, auch wenn sich Kartengröße oder Ausschnitt ändern (resize).
function cancelSurprise() {
  for (const run of surpriseRuns) endSurprise(run);
}

// Ebene genau über der Karte, schneidet am Kartenrand ab.
function surpriseLayer() {
  const layer = document.createElement('div');
  layer.className = 'surprise-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.width = cssW + 'px';
  layer.style.height = cssH + 'px';
  document.getElementById('mapBox').append(layer);
  return layer;
}

// Figur aus einem festen SVG-Text in die Ebene setzen, Ursprung oben links.
function surpriseSprite(layer, w, h, svg) {
  const el = document.createElement('div');
  el.className = 'surprise-sprite';
  el.style.width = w + 'px';
  el.style.height = h + 'px';
  el.innerHTML = svg;
  layer.append(el);
  return el;
}

// Animation auf einem eigenen Canvas: draw(c, t) zeichnet das Bild zur Zeit t (ms) in CSS-Pixeln.
// anim hat wie eine Web Animation onfinish und cancel().
function canvasAnimation(duration, draw) {
  const el = surpriseLayer();
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  el.append(layer);
  const c = layer.getContext('2d');
  let start = null, raf = 0;
  const anim = { onfinish: null, cancel: () => cancelAnimationFrame(raf) };
  const frame = ms => {
    start ??= ms;
    if (ms - start >= duration) { if (anim.onfinish) anim.onfinish(); return; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, cssW, cssH);
    draw(c, ms - start);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { el, anim };
}

// ---------- Rentiergespann ----------

const SANTA_W = 200, SANTA_H = 40;      // viewBox, Flugrichtung nach rechts

function santaSvg() {
  // Ein Rentier, 26 Einheiten breit, steht mit den Hufen bei y = 24.
  const reindeer = (x, i, red) => `<g transform="translate(${x} 8)"><g class="santa-deer" style="animation-delay:${-i * 0.23}s">
    <ellipse class="santa-fill" cx="10" cy="14.5" rx="7" ry="3.2"/>
    <path class="santa-fill" d="M12.5 13L17.5 5.5L20.5 8L16.5 16Z"/>
    <ellipse class="santa-fill" cx="20.5" cy="7.2" rx="3" ry="1.7" transform="rotate(18 20.5 7.2)"/>
    <path class="santa-line" d="M15 16L20 17.5L22.5 21M13.5 17L17 20.5L20.5 22.5M5 16L1.5 19L-1.5 22M6.5 17L4.5 21L1 24M3.5 13L1.5 11.5"/>
    <path class="santa-line thin" d="M18.5 5.5Q16 3 16.8-1M16.7 2.2L14 .8M19.3 5.5Q19.5 2.5 21.8 0M19.9 2.7L18.8 .2"/>
    ${red ? '<circle class="santa-red santa-nose" cx="23.6" cy="8.2" r="1.5"/>' : ''}
  </g></g>`;
  const sparkles = [[2, 27, 0.7], [9, 21, 1], [14, 31, 0.8], [20, 25, 1.2], [26, 34, 0.9], [29, 20, 0.8], [34, 28, 1.4], [40, 33, 1.1], [43, 22, 1]]
    .map(([x, y, r], i) => `<circle class="santa-sparkle" cx="${x}" cy="${y}" r="${r}" style="animation-delay:${-(i * 0.37) % 1.4}s"/>`).join('');
  return `<svg viewBox="0 0 ${SANTA_W} ${SANTA_H}">
    ${sparkles}
    <path class="santa-line thin" d="M84 20Q100 17 118 21T146 21T172 21"/>
    ${[100, 127, 154].map((x, i) => reindeer(x, i, i === 2)).join('')}
    <circle class="santa-fill" cx="62" cy="17" r="7"/>
    <path class="santa-red" d="M70 26L72 17Q76 12.5 80 17L82 26Z"/>
    <path class="santa-red" d="M78 17L87 19.5L86.3 22L78 21Z"/>
    <circle class="santa-white" cx="77.5" cy="12.5" r="3.8"/>
    <circle class="santa-skin" cx="79.2" cy="11.8" r="1.9"/>
    <path class="santa-red" d="M73.5 11L81.5 10Q79 4.5 71 6.5Z"/>
    <circle class="santa-white" cx="71" cy="7" r="1.5"/>
    <path class="santa-fill" d="M50 17Q47 31 60 32L86 32Q94 31 94 21Q90 25 84 24.5L66 24.5Q58 24 56 18Q53 14 50 17Z"/>
    <path class="santa-line" d="M52 37H91Q99 37 98 30M62 32V37M83 32V37"/>
  </svg>`;
}

// Fliegt in flachem Bogen über den Streifen nördlich des Polarkreises.
function playSanta() {
  const strip = Math.min(projY(ARCTIC_CIRCLE), cssH);
  if (strip < 24) return null;      // Gegend im Ausschnitt nicht (ausreichend) zu sehen
  const h = clampNum(strip * 0.5, 16, 34);
  const w = h * SANTA_W / SANTA_H;
  const dist = cssW + w;
  // Grenzen für die Mitte des Gespanns; am Rand der Flugbahn braucht es geneigt mehr Platz nach unten.
  const maxRise = Math.min(strip - h * 1.2, cssW * 0.08);
  const top = h * 0.6, bottom = strip - h * 0.6 - w / 2 * maxRise * Math.PI / dist;
  const low = bottom - randomBetween(0, 0.25) * (bottom - top);
  const rise = Math.min(low - top, maxRise);
  const dir = Math.random() < 0.5 ? 1 : -1;

  const el = surpriseLayer();
  const sled = surpriseSprite(el, w, h, santaSvg());

  // Bogen aus Stützpunkten; die Neigung folgt der Steigung, nach links wird gespiegelt.
  const steps = 24;
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const x = dir > 0 ? -w + t * dist : cssW - t * dist;
    const y = low - rise * Math.sin(Math.PI * t) - h / 2;
    const tilt = -Math.atan(rise * Math.PI * Math.cos(Math.PI * t) / dist) * 180 / Math.PI;
    return { transform: `translate(${x}px, ${y}px) scaleX(${dir}) rotate(${tilt}deg)` };
  });
  return { el, anim: sled.animate(frames, { duration: 20000, easing: 'linear', fill: 'both' }) };
}

// ---------- Silvesterfeuerwerk ----------

const FIREWORK_COLORS = ['#ffd54a', '#ff5a5f', '#4fd1ff', '#7df08a', '#ff8ae2', '#ffffff'];

// Zeitpunkt (ms), zu dem in der Zeitzone das neue Jahr beginnt: das nächste oder, Anfang Januar, das gerade begonnene.
function newYearMoment(tz, now) {
  const utc = Date.UTC(new Date(now.getTime() + 14 * 24 * HOUR).getUTCFullYear(), 0, 1);
  return utc - currentOffsetHours(tz, new Date(utc)) * HOUR;
}

// Außerhalb dieser Spanne (UTC+14 bis UTC−12, etwas Reserve) beginnt nirgends das neue Jahr.
function nearNewYear(now) {
  const t = now.getTime(), utc = Date.UTC(new Date(t + 14 * 24 * HOUR).getUTCFullYear(), 0, 1);
  return t > utc - 16 * HOUR && t < utc + 14 * HOUR;
}

// Alle Orte, auch nicht ausgewählte: Katalog und eigene Städte.
const fireworkCities = () => [...new Set([...CATALOG, ...CITIES])];

// Orte, an denen das neue Jahr höchstens eine Stunde alt ist.
function newYearPlaces(now) {
  if (!nearNewYear(now)) return [];
  return fireworkCities().filter(c => {
    const age = now.getTime() - newYearMoment(c.tz, now);
    return age >= 0 && age < HOUR;
  });
}

function nextNewYear(now) {
  if (!nearNewYear(now)) return Infinity;
  return Math.min(...fireworkCities().map(c => newYearMoment(c.tz, now)).filter(t => t > now.getTime()));
}

// Orte, an denen zuletzt Mitternacht war (Vorführung an einem beliebigen Tag).
function latestMidnightPlaces(now) {
  const aged = fireworkCities().map(c => ({ c, age: mod(now.getTime() + currentOffsetHours(c.tz, now) * HOUR, 24 * HOUR) }));
  const youngest = Math.min(...aged.map(a => a.age));
  return aged.filter(a => a.age < youngest + HOUR / 2).map(a => a.c);
}

function playFireworks(now, demo) {
  let places = newYearPlaces(now);
  if (demo && !places.length) places = latestMidnightPlaces(now);
  const points = shuffled(places.map(c => ({ x: projX(c.lon), y: projY(c.lat) })).filter(p => onMap(p.x, p.y))).slice(0, 16);
  if (!points.length) return null;

  const duration = 14000, RISE = 600, GLOW = 1300;      // ms: gesamt, Aufstieg, Verglühen
  const perPlace = Math.max(5, Math.round(24 / points.length));      // wenige Orte feuern dafür öfter
  const shells = points.flatMap(p => Array.from({ length: perPlace }, (_, i) => ({
    x: p.x, y: p.y,
    start: (i + Math.random()) / perPlace * (duration - RISE - GLOW),
    tx: p.x + randomBetween(-14, 14), ty: p.y - randomBetween(18, 40),
    radius: randomBetween(14, 28),
    color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
    sparks: Array.from({ length: 20 }, (_, k) => ({ a: (k + Math.random() * 0.6) / 20 * 2 * Math.PI, v: randomBetween(0.55, 1) })),
  })));

  return canvasAnimation(duration, (c, t) => {
    c.lineCap = 'round';
    for (const s of shells) {
      const age = t - s.start;
      if (age < 0 || age > RISE + GLOW) continue;
      c.strokeStyle = c.fillStyle = s.color;
      if (age < RISE) {
        const at = k => 1 - (1 - k) ** 2;
        const a = at(age / RISE), b = at(Math.max(0, age / RISE - 0.15));
        c.globalAlpha = 0.8;
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(s.x + (s.tx - s.x) * b, s.y + (s.ty - s.y) * b);
        c.lineTo(s.x + (s.tx - s.x) * a, s.y + (s.ty - s.y) * a);
        c.stroke();
        continue;
      }
      const k = (age - RISE) / GLOW;
      const spread = q => s.radius * (1 - (1 - q) ** 3), fall = q => 10 * q * q;
      const tail = Math.max(0, k - 0.12);
      c.globalAlpha = 1 - k * k;
      c.lineWidth = 1.5 * (1 - k * 0.5);
      c.beginPath();
      for (const { a, v } of s.sparks) {
        c.moveTo(s.tx + Math.cos(a) * v * spread(tail), s.ty + Math.sin(a) * v * spread(tail) + fall(tail));
        c.lineTo(s.tx + Math.cos(a) * v * spread(k), s.ty + Math.sin(a) * v * spread(k) + fall(k));
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  });
}

// ---------- Sternschnuppen ----------

// Nur dort, wo es gerade dunkel ist; alle fliegen ungefähr in dieselbe Richtung.
function playMeteors(now) {
  const sun = sunPosition(now);
  const dark = (x, y) => onMap(x, y) && sunAltitude(unprojY(y), unprojX(x), sun) < -8;
  const heading = Math.random() < 0.5 ? randomBetween(20, 50) : randomBetween(130, 160);
  const duration = 16000, FLIGHT = 1300;
  const meteors = [];
  for (let i = 0; i < 400 && meteors.length < 20; i++) {
    const a = (heading + randomBetween(-6, 6)) * Math.PI / 180, len = randomBetween(70, 150);
    const x = Math.random() * cssW, y = Math.random() * cssH;
    const dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    if (dark(x, y) && dark(x + dx, y + dy)) meteors.push({ x, y, dx, dy, width: randomBetween(1.8, 3) });
  }
  if (meteors.length < 4) return null;      // im Ausschnitt ist es (fast) überall hell
  meteors.forEach((m, i) => { m.start = (i + Math.random()) / meteors.length * (duration - FLIGHT); });

  return canvasAnimation(duration, (c, t) => {
    c.lineCap = 'round';
    c.shadowColor = '#bfe3ff';
    c.shadowBlur = 8 * dpr;
    for (const m of meteors) {
      const k = (t - m.start) / FLIGHT;
      if (k < 0 || k > 1) continue;
      const tail = Math.max(0, k - 0.45);
      const x0 = m.x + m.dx * tail, y0 = m.y + m.dy * tail, x1 = m.x + m.dx * k, y1 = m.y + m.dy * k;
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(255, 255, 255, 0)');
      g.addColorStop(1, '#ffffff');
      c.globalAlpha = Math.sin(Math.PI * Math.min(1, k + 0.15));
      c.strokeStyle = g;
      c.lineWidth = m.width;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(x1, y1, m.width * 0.9, 0, 2 * Math.PI);
      c.fill();
    }
    c.globalAlpha = 1;
  });
}

// ---------- Piratenschiff ----------

const PIRATE_ROUTE = { lat: 15.2, west: -80.5, east: -63.5 };      // Karibik, südlich der Großen Antillen

const PIRATE_SVG = `<svg viewBox="0 0 48 44"><g class="pirate-ship">
  <path class="pirate-mast" d="M15 33V7M28 33V3M42 29L47 25"/>
  <path class="pirate-sail" d="M8.5 10H20.5Q23.5 19 20.5 28H8.5Q11.5 19 8.5 10Z"/>
  <path class="pirate-sail" d="M22 8H35.5Q39.5 18 35.5 28H22Q25.5 18 22 8Z"/>
  <circle class="pirate-skull" cx="30.5" cy="15.5" r="3.2"/>
  <path class="pirate-skull" d="M28.8 17.5H32.2V20.2H28.8Z"/>
  <path class="pirate-bones" d="M26.5 21.2L34.5 25M34.5 21.2L26.5 25"/>
  <circle class="pirate-sail" cx="29.3" cy="15.6" r=".85"/><circle class="pirate-sail" cx="31.7" cy="15.6" r=".85"/>
  <path class="pirate-flag" d="M28 2.5Q24 .5 20 3Q24 4 20 6.5Q24 5 28 7Z"/>
  <path class="pirate-hull" d="M3 27L9 30H37L45 28Q42 39 36 40H11Q5 38 3 27Z"/>
  <circle class="pirate-port" cx="14" cy="34.5" r="1.2"/><circle class="pirate-port" cx="21" cy="34.5" r="1.2"/><circle class="pirate-port" cx="28" cy="34.5" r="1.2"/><circle class="pirate-port" cx="35" cy="34.5" r="1.2"/>
  </g><path class="sea-line" d="M1 40Q5 37.5 9 40T17 40T25 40T33 40T41 40T48 40"/>
</svg>`;

function playPirates() {
  const x0 = projX(PIRATE_ROUTE.west), x1 = x0 + (PIRATE_ROUTE.east - PIRATE_ROUTE.west) * VIEW.kx;
  const y = projY(PIRATE_ROUTE.lat);
  if (!onMap(x0, y) || !onMap(x1, y)) return null;
  const w = clampNum((x1 - x0) * 0.4, 30, 64), h = w * 44 / 48;
  const east = Math.random() < 0.5;
  const at = k => `translate(${(east ? x0 + (x1 - x0) * k : x1 - (x1 - x0) * k) - w / 2}px, ${y - h / 2}px) scaleX(${east ? 1 : -1})`;
  const el = surpriseLayer();
  const ship = surpriseSprite(el, w, h, PIRATE_SVG);
  return {
    el,
    anim: ship.animate([
      { transform: at(0), opacity: 0 },
      { transform: at(0.08), opacity: 1, offset: 0.08 },
      { transform: at(0.92), opacity: 1, offset: 0.92 },
      { transform: at(1), opacity: 0 },
    ], { duration: 26000, fill: 'both' }),
  };
}

// ---------- Hohe See ----------

// Stellen weit weg von Land [Breite, Länge], für Wal, Nautilus und Riesenkrake.
const OCEAN_SPOTS = [
  [40, -42], [52, -30], [28, -45], [-30, -18], [-46, -25], [45, -150], [33, -140], [42, 175],
  [-15, -115], [-42, -125], [-45, -160], [-35, 80], [-46, 60], [-22, 85], [-48, 120],
];

// Zufällige der Stellen in Kartenpixeln, um die herum ringsum „margin“ Platz ist; null, wenn keine im Ausschnitt liegt.
function randomSpot(places, margin) {
  const spots = places.map(([lat, lon]) => ({ x: projX(lon), y: projY(lat) })).filter(p => onMap(p.x, p.y, -margin));
  return spots.length ? spots[Math.floor(Math.random() * spots.length)] : null;
}

// ---------- Wal ----------

const WHALE_SVG = `<svg viewBox="0 0 64 52">
  <defs><clipPath id="whaleWater"><rect x="-10" y="-20" width="84" height="60"/></clipPath></defs>
  <g clip-path="url(#whaleWater)">
    <g class="whale-body"><path d="M5 46Q5 25 26 23Q45 22 58 46Z"/><path class="whale-fin" d="M40 26.5Q45 22 47 23.5Q45.5 27 46.5 30Z"/><circle class="whale-eye" cx="13.5" cy="35" r="1.3"/></g>
    <path class="whale-tail" d="M30 52Q32 36 31.5 27Q22 27 17 18Q27 16 33 23Q39 16 49 18Q44 27 35.5 27Q36 38 40 52Z"/>
  </g>
  <path class="whale-spout" d="M22 21V11M22 12Q21 5 14 7Q11.5 8 11 11M22 12Q23 5 30 7Q32.5 8 33 11M22 10Q21.5 4 22 2"/>
  <path class="sea-line" d="M2 40Q7 37.5 12 40T22 40T32 40T42 40T52 40T62 40M12 45Q17 43 22 45T32 45T42 45T52 45"/>
</svg>`;

function playWhale() {
  const w = 46, h = w * 52 / 64;
  const spot = randomSpot(OCEAN_SPOTS, w / 2);
  if (!spot) return null;
  const { x, y } = spot;
  const dir = Math.random() < 0.5 ? 1 : -1;
  const el = surpriseLayer();
  const whale = surpriseSprite(el, w, h, WHALE_SVG);
  whale.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) scaleX(${dir})`;

  // Rücken taucht auf, bläst, taucht ab; danach hebt sich kurz die Schwanzflosse.
  const opts = { duration: 11000, easing: 'linear', fill: 'both' };
  const rise = (sel, hidden, [up0, up1, down0, down1]) => {
    const below = { transform: `translateY(${hidden}px)`, easing: 'ease-in-out' }, above = { transform: 'none', easing: 'ease-in-out' };
    whale.querySelector(sel).animate([
      { ...below, offset: 0 }, { ...below, offset: up0 }, { ...above, offset: up1 },
      { ...above, offset: down0 }, { ...below, offset: down1 }, { ...below, offset: 1 },
    ], opts);
  };
  rise('.whale-body', 22, [0.06, 0.2, 0.52, 0.64]);
  rise('.whale-tail', 26, [0.64, 0.74, 0.82, 0.92]);
  whale.querySelector('.whale-spout').animate([
    { opacity: 0, transform: 'scaleY(0)', offset: 0 }, { opacity: 0, transform: 'scaleY(0)', offset: 0.22 },
    { opacity: 1, transform: 'scaleY(1)', offset: 0.28 }, { opacity: 1, transform: 'scaleY(0.85)', offset: 0.38 },
    { opacity: 0, transform: 'scaleY(1)', offset: 0.48 }, { opacity: 0, transform: 'scaleY(1)', offset: 1 },
  ], opts);
  const anim = whale.animate([
    { opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.93 }, { opacity: 0 },
  ], opts);
  return { el, anim };
}

// ---------- Nautilus ----------

// Spindelförmiger Rumpf mit Rammsporn, Steuerhaus und Scheinwerfer, Bug rechts; Wasserlinie bei y = 32.
const NAUTILUS_SVG = `<svg viewBox="0 0 84 44">
  <defs>
    <clipPath id="nautilusWater"><rect x="-20" y="-20" width="140" height="52"/></clipPath>
    <linearGradient id="nautilusBeam"><stop offset="0" stop-color="#ffe28a" stop-opacity=".85"/><stop offset="1" stop-color="#ffe28a" stop-opacity="0"/></linearGradient>
  </defs>
  <g clip-path="url(#nautilusWater)"><g class="nautilus-boat">
    <path class="nautilus-beam" d="M53 15.5L84 8V23L53 17.5Z" fill="url(#nautilusBeam)"/>
    <path class="nautilus-brass" d="M12 25L3 15.5Q10 16 19 22Z"/>
    <path class="nautilus-brass" d="M70 25.5L83 28.5L70 31.5Z"/>
    <path class="nautilus-hull" d="M4 29Q20 19 42 19Q62 19 74 28.5Q62 38 42 38Q20 38 4 29Z"/>
    <path class="nautilus-brass" d="M24 20.8L27 17.5L29 20L32 16.5L34 19.5L37 15.5L38.5 19.5L36 21Z"/>
    <path class="nautilus-hull" d="M36 20.5Q37 12 45 12Q52 12 54.5 20.5Z"/>
    <path class="nautilus-seam" d="M9 28.5Q40 24.5 70 28.2M22 22.5Q20.5 28 22 34M61 22Q63 28 61 34"/>
    <circle class="nautilus-window" cx="44.5" cy="17" r="2.1"/><circle class="nautilus-window" cx="51" cy="16.5" r="1.7"/>
    <circle class="nautilus-window" cx="31" cy="23.6" r="1.2"/><circle class="nautilus-window" cx="37" cy="23.3" r="1.2"/><circle class="nautilus-window" cx="54" cy="23.4" r="1.2"/>
  </g></g>
  <g class="nautilus-bubbles"><circle cx="34" cy="29" r="1.8"/><circle cx="41" cy="25.5" r="2.4"/><circle cx="48" cy="29" r="1.5"/><circle cx="45" cy="20.5" r="1.3"/></g>
  <path class="sea-line" d="M2 32Q7 29.5 12 32T22 32T32 32T42 32T52 32T62 32T72 32T82 32M14 37Q19 35 24 37T34 37T44 37T54 37T64 37"/>
</svg>`;

// Blasen kündigen das Boot an, es taucht mit dem Bug voran auf, fährt mit Licht ein Stück und taucht wieder ab.
function playNautilus() {
  const w = 64, h = w * 44 / 84, way = 36;      // way: Fahrstrecke in px
  const spot = randomSpot(OCEAN_SPOTS, (w + way) / 2);
  if (!spot) return null;
  const { x, y } = spot;
  const dir = Math.random() < 0.5 ? 1 : -1;
  const el = surpriseLayer();
  const sub = surpriseSprite(el, w, h, NAUTILUS_SVG);
  const opts = { duration: 14000, easing: 'linear', fill: 'both' };

  const below = angle => ({ transform: `translateY(34px) rotate(${angle}deg)`, easing: 'ease-in-out' });
  const above = { transform: 'none', easing: 'ease-in-out' };
  sub.querySelector('.nautilus-boat').animate([
    { ...below(-16), offset: 0 }, { ...below(-16), offset: 0.12 }, { ...above, offset: 0.3 },
    { ...above, offset: 0.74 }, { ...below(16), offset: 0.92 }, { ...below(16), offset: 1 },
  ], opts);
  sub.querySelector('.nautilus-beam').animate([
    { opacity: 0, offset: 0 }, { opacity: 0, offset: 0.32 }, { opacity: 1, offset: 0.37 },
    { opacity: 1, offset: 0.68 }, { opacity: 0, offset: 0.73 }, { opacity: 0, offset: 1 },
  ], opts);
  sub.querySelector('.nautilus-bubbles').animate([
    { opacity: 0, transform: 'translateY(6px)', offset: 0 }, { opacity: 1, transform: 'translateY(2px)', offset: 0.07 },
    { opacity: 0, transform: 'translateY(-5px)', offset: 0.17 }, { opacity: 0, transform: 'translateY(6px)', offset: 0.86 },
    { opacity: 1, transform: 'translateY(2px)', offset: 0.91 }, { opacity: 0, transform: 'translateY(-5px)', offset: 1 },
  ], opts);
  const at = k => `translate(${x + dir * way * (k - 0.5) - w / 2}px, ${y - h / 2}px) scaleX(${dir})`;
  const anim = sub.animate([
    { transform: at(0), opacity: 0 }, { transform: at(0.05), opacity: 1, offset: 0.05 },
    { transform: at(0.94), opacity: 1, offset: 0.94 }, { transform: at(1), opacity: 0 },
  ], opts);
  return { el, anim };
}

// ---------- Riesenkrake ----------

// Linke Fangarme (außen, innen), rechts gespiegelt; Wasserlinie bei y = 46.
const KRAKEN_ARMS = [
  `<g class="kraken-sway"><path class="kraken-skin" d="M10 66C9 48 17 39 17 30C17 23 11 20 8 23C6 25 7.5 28 10 27C8 30 3 28 3.5 23C4 15 14 12 19.5 19C26 28 19 44 20 66Z"/>
    <g class="kraken-sucker"><circle cx="18.6" cy="26" r="1.2"/><circle cx="18.6" cy="31.5" r="1.3"/><circle cx="17.2" cy="37" r="1.4"/><circle cx="15.6" cy="42.5" r="1.5"/></g></g>`,
  `<g class="kraken-sway late"><path class="kraken-skin" d="M21 66C21 53 26 46 25 39C24 34 19.5 33.5 18 36C17 38 19 39.5 20.5 38.5C19 41.5 14 40 15 35.5C16.5 29 25.5 28.5 29 35C32 42 29 53 30 66Z"/>
    <g class="kraken-sucker"><circle cx="26.8" cy="37" r="1"/><circle cx="27" cy="41.5" r="1.1"/></g></g>`,
];

const KRAKEN_SVG = `<svg viewBox="0 0 84 56">
  <defs><clipPath id="krakenWater"><rect x="-20" y="-20" width="124" height="66"/></clipPath></defs>
  <g clip-path="url(#krakenWater)">
    <g class="kraken-head">
      <path class="kraken-skin" d="M30 66Q33 50 30 41C23 28 29 10 42 10C55 10 61 28 54 41Q51 50 54 66Z"/>
      <g class="kraken-spot"><circle cx="38" cy="17" r="1.8"/><circle cx="45.5" cy="15.5" r="1.2"/><circle cx="47" cy="21" r="2"/><circle cx="40.5" cy="23" r="1.1"/></g>
      <g class="kraken-eyes"><circle class="kraken-eye" cx="36" cy="34" r="4"/><circle class="kraken-eye" cx="48" cy="34" r="4"/>
        <g class="kraken-pupils"><rect x="33.6" y="33" width="4.8" height="2.2" rx="1.1"/><rect x="45.6" y="33" width="4.8" height="2.2" rx="1.1"/></g></g>
    </g>
    <g class="kraken-arm">${KRAKEN_ARMS[0]}</g>
    <g transform="translate(84 0) scale(-1 1)"><g class="kraken-arm">${KRAKEN_ARMS[0]}</g></g>
    <g class="kraken-arm">${KRAKEN_ARMS[1]}</g>
    <g transform="translate(84 0) scale(-1 1)"><g class="kraken-arm">${KRAKEN_ARMS[1]}</g></g>
  </g>
  <path class="sea-line" d="M2 46Q7 43.5 12 46T22 46T32 46T42 46T52 46T62 46T72 46T82 46M14 51Q19 49 24 51T34 51T44 51T54 51T64 51"/>
</svg>`;

// Ein Fangarm nach dem anderen kommt aus dem Wasser, dann der Kopf; er sieht sich um, blinzelt und versinkt vor den Armen.
function playKraken() {
  const w = 64, h = w * 56 / 84;
  const spot = randomSpot(OCEAN_SPOTS, w / 2);
  if (!spot) return null;
  const { x, y } = spot;
  const dir = Math.random() < 0.5 ? 1 : -1;
  const el = surpriseLayer();
  const kraken = surpriseSprite(el, w, h, KRAKEN_SVG);
  kraken.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) scaleX(${dir})`;

  const opts = { duration: 14000, easing: 'linear', fill: 'both' };
  const rise = (part, [up0, up1, down0, down1]) => {
    const below = { transform: 'translateY(42px)', easing: 'ease-in-out' }, above = { transform: 'none', easing: 'ease-in-out' };
    part.animate([
      { ...below, offset: 0 }, { ...below, offset: up0 }, { ...above, offset: up1 },
      { ...above, offset: down0 }, { ...below, offset: down1 }, { ...below, offset: 1 },
    ], opts);
  };
  const arms = kraken.querySelectorAll('.kraken-arm');
  rise(arms[0], [0.05, 0.16, 0.8, 0.92]);
  rise(arms[1], [0.11, 0.22, 0.77, 0.89]);
  rise(arms[2], [0.17, 0.27, 0.73, 0.84]);
  rise(arms[3], [0.2, 0.3, 0.71, 0.82]);
  rise(kraken.querySelector('.kraken-head'), [0.25, 0.4, 0.66, 0.8]);
  const look = (dx, offset) => ({ transform: `translateX(${dx}px)`, offset });
  kraken.querySelector('.kraken-pupils').animate([
    look(0, 0), look(0, 0.42), look(-1.4, 0.44), look(-1.4, 0.49), look(1.4, 0.52), look(1.4, 0.57), look(0, 0.59), look(0, 1),
  ], opts);
  const lid = (k, offset) => ({ transform: `scaleY(${k})`, offset });
  kraken.querySelector('.kraken-eyes').animate([
    lid(1, 0), lid(1, 0.61), lid(0.1, 0.618), lid(1, 0.626), lid(1, 1),
  ], opts);
  const anim = kraken.animate([
    { opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.94 }, { opacity: 0 },
  ], opts);
  return { el, anim };
}

// ---------- Bigfoot ----------

// Wo Bigfoot gesehen worden sein soll [Breite, Länge]: Wälder im pazifischen Nordwesten Nordamerikas.
const BIGFOOT_SPOTS = [
  [41.3, -122.5],      // Bluff Creek, Nordkalifornien
  [44.3, -121.5],      // Kaskaden, Oregon
  [47, -120.5],        // Kaskaden, Washington
  [51, -120.5],        // British Columbia
  [54.5, -124.5],
];

// Tanne mit Spitze bei (x, y) und Boden bei y = 50.
const firSvg = (x, y) => {
  const k = (50 - y) / 48;
  return `<g transform="translate(${x} ${y}) scale(${k})"><path class="bigfoot-trunk" d="M-2 40H2V48H-2Z"/>
    <path class="bigfoot-fir" d="M0 0L7 15H4L10 28H6L13 42H-13L-6 28H-10L-4 15H-7Z"/></g>`;
};

// Läuft nach rechts; der Ausschnitt endet in der Mitte der beiden äußeren Tannen, dahinter ist er unsichtbar.
const BIGFOOT_SVG = `<svg viewBox="0 0 84 56">
  <defs><clipPath id="bigfootGap"><rect x="14" y="-10" width="56" height="70"/></clipPath></defs>
  <g clip-path="url(#bigfootGap)"><g class="bigfoot-walk">
    <g class="bigfoot-far"><path class="bigfoot-limb late" d="M42 35L43 42L41.5 48.5H46"/><path class="bigfoot-arm" d="M43 24L45 31L48 36"/></g>
    <path class="bigfoot-fur" d="M37 38Q34.5 28 37 22Q39 17.5 44 18.5Q48 21 47.5 28Q47.5 34 46.5 38Q42 40.5 37 38Z"/>
    <path class="bigfoot-limb" d="M42 35L43 42L41.5 48.5H46"/>
    <path class="bigfoot-arm late" d="M41 23L40.5 31L43.5 37"/>
    <path class="bigfoot-fur" d="M39.5 21Q39 14 43 11Q45 10 47 12.5Q49.5 16 48.5 20Q46 23.5 41.5 22.5Z"/>
    <g class="bigfoot-profile"><path class="bigfoot-face" d="M46.5 14.5Q49 14.5 48.8 16.5L50 18Q49.5 20.5 46.8 20.3Q45.2 17.5 46.5 14.5Z"/><circle class="bigfoot-eye" cx="47.6" cy="16" r=".6"/></g>
    <g class="bigfoot-front"><ellipse class="bigfoot-face" cx="44" cy="17.4" rx="3.2" ry="3.4"/><circle class="bigfoot-eye" cx="42.8" cy="16.6" r=".75"/><circle class="bigfoot-eye" cx="45.2" cy="16.6" r=".75"/><path class="bigfoot-mouth" d="M42.8 19.2H45.2"/></g>
  </g></g>
  ${firSvg(5, 16)}${firSvg(79, 18)}${firSvg(14, 4)}${firSvg(70, 6)}
  <path class="bigfoot-ground" d="M0 50H84"/>
</svg>`;

// Kommt hinter den Tannen hervor, schaut unterwegs wie im Film von 1967 in die Kamera und verschwindet hinter den nächsten.
function playBigfoot() {
  const w = 64, h = w * 56 / 84;
  const spot = randomSpot(BIGFOOT_SPOTS, w / 2);
  if (!spot) return null;
  const { x, y } = spot;
  const dir = Math.random() < 0.5 ? 1 : -1;
  const el = surpriseLayer();
  const scene = surpriseSprite(el, w, h, BIGFOOT_SVG);
  scene.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) scaleX(${dir})`;

  const opts = { duration: 14000, easing: 'linear', fill: 'both' };
  const at = (dx, offset) => ({ transform: `translateX(${dx}px)`, offset });
  scene.querySelector('.bigfoot-walk').animate([at(-38, 0), at(-38, 0.08), at(38, 0.92), at(38, 1)], opts);
  const show = (sel, a, b) => scene.querySelector(sel).animate([
    { opacity: a, offset: 0 }, { opacity: a, offset: 0.42 }, { opacity: b, offset: 0.44 },
    { opacity: b, offset: 0.6 }, { opacity: a, offset: 0.62 }, { opacity: a, offset: 1 },
  ], opts);
  show('.bigfoot-profile', 1, 0);
  show('.bigfoot-front', 0, 1);
  const anim = scene.animate([
    { opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.94 }, { opacity: 0 },
  ], opts);
  return { el, anim };
}

// ---------- Yeti ----------

// Wo der Yeti hausen soll [Breite, Länge]: Himalaya von Nordindien bis Osttibet.
const YETI_SPOTS = [
  [31, 79],            // Garhwal
  [28.7, 83.8],        // Annapurna
  [28, 86.9],          // Mount Everest
  [27.9, 90.4],        // Bhutan
  [29.6, 95],          // Namcha Barwa
];

const YETI_ARM = '<path class="yeti-fur" d="M34 33Q27 31 24 22Q22.5 17 25.5 16Q28.5 15.5 29.5 20Q31 25 37 26Z"/><path class="yeti-claw" d="M24 17L22.5 14.5M25.7 16L25.3 13.2M27.5 16.5L28.3 14"/>';

// Gipfel hinten, davor der Yeti, vorn eine Schneewehe, die ihn anfangs verdeckt; Boden bei y = 52.
const YETI_SVG = `<svg viewBox="0 0 84 56">
  <defs><clipPath id="yetiSnow"><rect x="-10" y="-20" width="104" height="70"/></clipPath></defs>
  <path class="yeti-rock" d="M2 51L20 17L29 31L46 3L62 27L68 20L82 51Z"/>
  <path class="yeti-snow" d="M20 17L14 28.3L18 26L20.5 30L23.5 26.5L26.3 26.8ZM46 3L36 19.5L41 17L45 22L49 16.5L55.4 17.1ZM68 20L62.7 26.4L66.5 27L69 30L72.8 30.6Z"/>
  <g clip-path="url(#yetiSnow)"><g class="yeti-body">
    <g class="yeti-arm">${YETI_ARM}</g>
    <g transform="translate(84 0) scale(-1 1)"><g class="yeti-arm">${YETI_ARM}</g></g>
    <path class="yeti-fur" d="M29 60Q28 40 31.5 31Q32 14 42 13Q52 14 52.5 31Q56 40 55 60L51 57L48 60L45 57L42 60L39 57L36 60L33 57Z"/>
    <path class="yeti-face" d="M35.5 24Q35.5 18.5 39 19Q42 20.5 45 19Q48.5 18.5 48.5 24Q48.5 31.5 42 31.5Q35.5 31.5 35.5 24Z"/>
    <circle class="yeti-eye" cx="39.3" cy="23" r="1.1"/><circle class="yeti-eye" cx="44.7" cy="23" r="1.1"/>
    <g class="yeti-mouth"><ellipse class="yeti-eye" cx="42" cy="27.8" rx="3" ry="2.2"/><path class="yeti-tooth" d="M39.8 26.4H41.2L40.5 28ZM42.8 26.4H44.2L43.5 28Z"/></g>
  </g></g>
  <path class="yeti-snow" d="M0 52Q6 43 17 42Q26 35 41 37Q56 34 66 41Q78 42 84 52Z"/>
  <g class="yeti-flakes"><circle cx="10" cy="12" r="1.2"/><circle cx="31" cy="6" r="1"/><circle cx="61" cy="9" r="1.2"/><circle cx="76" cy="14" r="1"/><circle cx="6" cy="30" r="1"/><circle cx="79" cy="32" r="1.2"/></g>
</svg>`;

// Lugt erst über die Schneewehe, richtet sich dann auf, brüllt mit erhobenen Armen und duckt sich wieder weg.
function playYeti() {
  const w = 64, h = w * 56 / 84;
  const spot = randomSpot(YETI_SPOTS, w / 2);
  if (!spot) return null;
  const { x, y } = spot;
  const el = surpriseLayer();
  const scene = surpriseSprite(el, w, h, YETI_SVG);
  scene.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px)`;

  const opts = { duration: 13000, easing: 'linear', fill: 'both' };
  const at = (dy, offset) => ({ transform: `translateY(${dy}px)`, easing: 'ease-in-out', offset });
  scene.querySelector('.yeti-body').animate([
    at(38, 0), at(38, 0.1), at(12, 0.2), at(12, 0.34), at(0, 0.42), at(0, 0.78), at(38, 0.9), at(38, 1),
  ], opts);
  const open = (k, offset) => ({ transform: `scaleY(${k})`, offset });
  scene.querySelector('.yeti-mouth').animate([
    open(0.2, 0), open(0.2, 0.44), open(1, 0.48), open(1, 0.68), open(0.2, 0.72), open(0.2, 1),
  ], opts);
  // Arme hängen zunächst hinter der Schneewehe und fuchteln beim Brüllen.
  const turn = (deg, offset) => ({ transform: `rotate(${deg}deg)`, easing: 'ease-in-out', offset });
  for (const arm of scene.querySelectorAll('.yeti-arm')) {
    arm.animate([
      turn(-75, 0), turn(-75, 0.38), turn(0, 0.46), turn(-14, 0.5), turn(4, 0.54), turn(-14, 0.58),
      turn(4, 0.62), turn(-14, 0.66), turn(0, 0.7), turn(-75, 0.78), turn(-75, 1),
    ], opts);
  }
  const anim = scene.animate([
    { opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.94 }, { opacity: 0 },
  ], opts);
  return { el, anim };
}

// ---------- Hexe ----------

const WITCH_SVG = `<svg viewBox="0 0 64 44">
  <path class="witch-straw" d="M17 31.3L3 27Q0 33 1.5 40L18 34.5Z"/>
  <path class="witch-straw-line" d="M15 32.2L4 31M15 33L3.5 35.5"/>
  <path class="witch-broom" d="M15 33L61 27.5"/>
  <path class="witch-cape" d="M32 17.5Q21 20 16 28Q23 27.5 28 32Z"/>
  <path class="witch-leg" d="M34 31L40 35.5L38.5 39.5H42.5"/>
  <path class="witch-dress" d="M26 32.5Q25 22 31.5 17L37 17.5Q41 25 41 31Z"/>
  <path class="witch-arm" d="M34.5 21L45 28.5"/>
  <path class="witch-hair" d="M34 10Q27 13 25.5 21Q31 20 35.5 16Z"/>
  <path class="witch-skin" d="M39 11.8L43.8 14L39 15.4Z"/><circle class="witch-skin" cx="36.5" cy="13" r="3.8"/>
  <circle class="witch-eye" cx="38" cy="12.6" r=".7"/>
  <path class="witch-hat" d="M30 10Q30.5 4 24.5 1Q34 -.5 40.5 8.2Z"/><ellipse class="witch-hat" cx="35.5" cy="9.4" rx="8.5" ry="1.5" transform="rotate(-9 35.5 9.4)"/>
  <path class="witch-band" d="M30.1 8.6Q35 8.6 39.3 6.7L40.5 8.2Q35.5 10 30 10Z"/>
  <path class="witch-cat" d="M50 28.4Q49.5 23 53 22L52.3 18.2L54.3 19.5H56L57.8 18.2L57.5 22.5Q56.5 24 56 24.2L56.3 27.8Z"/><path class="witch-tail" d="M50.5 27.5Q46.5 25 48.5 21.5"/>
</svg>`;

// Fliegt in Wellen quer über die Karte und dabei genau vor dem Mond vorbei. Ist er ausgeblendet
// oder nicht im Ausschnitt, geht es auf zufälliger Höhe durchs obere Kartendrittel.
function playWitch(now) {
  const w = 60, h = w * 44 / 64;
  if (cssH < h * 2) return null;
  const moon = moonPosition(now);
  const moonX = projX(moon.lon), moonY = projY(moon.lat);
  const toMoon = SHOW_MOON && onMap(moonX, moonY, -h / 2);
  const x0 = toMoon ? moonX : cssW / 2;
  const y0 = toMoon ? moonY : randomBetween(Math.min(h, cssH / 2), Math.max(cssH / 3, h));
  const dir = Math.random() < 0.5 ? 1 : -1;

  const steps = 60, dist = cssW + w, wave = Math.min(22, cssH * 0.06), length = Math.max(300, cssW / 3);
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const cx = dir > 0 ? -w / 2 + i / steps * dist : cssW + w / 2 - i / steps * dist;
    const phase = (cx - x0) / length * 2 * Math.PI;      // 0 am Mond: dort genau auf seiner Höhe
    const cy = clampNum(y0 + wave * Math.sin(phase), h / 2, cssH - h / 2);
    const tilt = dir * Math.atan(wave * Math.cos(phase) * 2 * Math.PI / length) * 180 / Math.PI;
    return { transform: `translate(${cx - w / 2}px, ${cy - h / 2}px) scaleX(${dir}) rotate(${tilt}deg)` };
  });
  const el = surpriseLayer();
  const witch = surpriseSprite(el, w, h, WITCH_SVG);
  return { el, anim: witch.animate(frames, { duration: 18000, easing: 'linear', fill: 'both' }) };
}
