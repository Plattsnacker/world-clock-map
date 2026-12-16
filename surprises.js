'use strict';

// Kleine Überraschungen: seltene, saisonale Animationen über der Karte (Einstellung „surprises“).
// Sie laufen als SVG mit Web Animations in einer eigenen Ebene über dem Canvas, damit die Karte
// währenddessen nicht neu gezeichnet wird, und nehmen keine Mausereignisse an.
//
// Jeder Eintrag in SURPRISES hat
//   active(d): passt der Zeitpunkt (Ortszeit)?
//   chance(d): Wahrscheinlichkeit, dass die Überraschung kurz nach dem Öffnen des Tabs kommt
//   play():    startet die Animation und liefert { el, anim } oder null, wenn kein Platz ist
//
// Zum Testen außerhalb der Saison: newtab.html?surprise=<id>, z. B. ?surprise=santa.

const SURPRISE_FIRST_DELAY = [3000, 8000];             // ms nach dem Öffnen des Tabs
const SURPRISE_PAUSE = [10 * 60000, 20 * 60000];       // ms zwischen zwei Versuchen in offenen Tabs
const ARCTIC_CIRCLE = 66.56;

const randomBetween = (lo, hi) => lo + Math.random() * (hi - lo);

// 1. Advent bis einschließlich Heiligabend. Der 4. Advent ist der letzte Sonntag bis zum 24.12.
function isAdvent(d) {
  const y = d.getFullYear();
  const firstAdvent = new Date(y, 11, 24 - new Date(y, 11, 24).getDay() - 21);
  return d >= firstAdvent && d < new Date(y, 11, 25);
}

const SURPRISES = [
  {
    id: 'santa',
    active: isAdvent,
    chance: d => (d.getMonth() === 11 && d.getDate() === 24 ? 0.5 : 0.1),
    play: playSanta,
  },
];

// ---------- Ablauf ----------

let surprisesOn = false;
let surpriseTimer = 0;
let surpriseRun = null;      // laufende Animation { el, anim }

// Nach dem Laden und bei jeder Änderung der Einstellungen aufrufen.
function setSurprises(on) {
  if (on === surprisesOn) return;
  surprisesOn = on;
  clearTimeout(surpriseTimer);
  if (!on) { cancelSurprise(); return; }

  const forced = SURPRISES.find(s => s.id === new URLSearchParams(location.search).get('surprise'));
  const now = new Date();
  const first = forced || SURPRISES.find(s => s.active(now) && Math.random() < s.chance(now));
  if (first) scheduleSurprise(forced ? [500, 500] : SURPRISE_FIRST_DELAY, first);
  else scheduleSurprise(SURPRISE_PAUSE);
}

// Ohne feste Vorgabe wird erst beim Ablauf unter den dann passenden Überraschungen gewählt.
function scheduleSurprise([lo, hi], fixed) {
  surpriseTimer = setTimeout(() => {
    const now = new Date();
    const pool = SURPRISES.filter(s => s.active(now));
    const next = fixed || pool[Math.floor(Math.random() * pool.length)];
    if (next) startSurprise(next);
    scheduleSurprise(SURPRISE_PAUSE);
  }, randomBetween(lo, hi));
}

function startSurprise(surprise) {
  if (surpriseRun || document.hidden || reducedMotion.matches) return;
  const run = surprise.play();
  if (!run) return;
  surpriseRun = run;
  run.anim.onfinish = cancelSurprise;
}

// Beendet eine laufende Überraschung, auch wenn sich Kartengröße oder Ausschnitt ändern (resize).
function cancelSurprise() {
  if (!surpriseRun) return;
  const { el, anim } = surpriseRun;
  surpriseRun = null;
  anim.onfinish = null;
  anim.cancel();
  el.remove();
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
  const sled = document.createElement('div');
  sled.className = 'santa';
  sled.style.width = w + 'px';
  sled.style.height = h + 'px';
  sled.innerHTML = santaSvg();
  el.append(sled);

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
