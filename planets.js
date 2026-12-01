'use strict';

// Planeten des Sonnensystems (samt Pluto): Bildpunkt (Planet im Zenit) und Entfernung zur Erde.
// Keplersche Bahnelemente nach JPL (E. M. Standish, „Approximate Positions of the Planets“,
// gültig 1800–2050), bezogen auf Ekliptik und Äquinoktium J2000. Genau auf wenige
// Bogenminuten, für Pluto auf etwa ein Grad – mehr als genug für die Karte.
//   a [AE], e, I [°], L [°], ϖ [°], Ω [°], jeweils Wert und Änderung pro Jahrhundert.
const PLANETS = [
  { id: 'mercury', color: '#b9b2a8', r: 3,
    el: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
    rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081] },
  { id: 'venus', color: '#f3e2b3', r: 3.8,
    el: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
    rate: [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418] },
  { id: 'mars', color: '#e2583e', r: 3.4,
    el: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343] },
  { id: 'jupiter', color: '#d9a66c', r: 4.8,
    el: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106] },
  { id: 'saturn', color: '#e6cf8f', r: 4.2, ring: true,
    el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    rate: [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794] },
  { id: 'uranus', color: '#93dbe3', r: 3.8,
    el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503],
    rate: [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589] },
  { id: 'neptune', color: '#4f74e0', r: 3.8,
    el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    rate: [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664] },
  { id: 'pluto', color: '#c8a98c', r: 2.6,
    el: [39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684],
    rate: [-0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482] },
];

// Erde-Mond-Schwerpunkt, steht für die Erde (Abweichung < 5000 km).
const EARTH_ELEMENTS = {
  el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
  rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
};

const AU_KM = 149597870.7;

// Heliozentrische ekliptikale Koordinaten [AE] zum Zeitpunkt T (Julianische Jahrhunderte seit J2000).
function heliocentric(body, T) {
  const rad = Math.PI / 180;
  const [a, e, I, L, peri, node] = body.el.map((v, i) => v + body.rate[i] * T);
  const w = (peri - node) * rad;                       // Argument des Perihels
  const M = ((L - peri) % 360 + 540) % 360 - 180;      // mittlere Anomalie in −180…180°
  let E = M * rad + e * Math.sin(M * rad);             // Keplergleichung per Newton
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M * rad) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(node * rad), sO = Math.sin(node * rad);
  const cI = Math.cos(I * rad), sI = Math.sin(I * rad);
  return {
    x: (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    y: (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    z: sw * sI * xp + cw * sI * yp,
  };
}

// Bildpunkte aller Planeten: [{ id, color, r, ring, lat, lon, distAu }].
function planetPositions(d) {
  const rad = Math.PI / 180;
  const days = d.getTime() / 86400000 - 10957.5;       // Tage seit J2000.0
  const T = days / 36525;
  const earth = heliocentric(EARTH_ELEMENTS, T);
  const eps = 23.4393 * rad;                            // Schiefe der Ekliptik
  const prec = 1.3970 * T * rad;                        // Präzession J2000 → Datum (ekliptikale Länge)
  const gmst = (280.16 + 360.9856235 * days) * rad;     // Sternzeit Greenwich
  return PLANETS.map(p => {
    const h = heliocentric(p, T);
    const x = h.x - earth.x, y = h.y - earth.y, z = h.z - earth.z;
    const distAu = Math.hypot(x, y, z);
    const lam = Math.atan2(y, x) + prec;
    const beta = Math.asin(z / distAu);
    const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(beta) * Math.sin(eps), Math.cos(lam));
    const dec = Math.asin(Math.sin(beta) * Math.cos(eps) + Math.cos(beta) * Math.sin(eps) * Math.sin(lam));
    let lon = (ra - gmst) / rad;
    lon = ((lon % 360) + 540) % 360 - 180;
    return { id: p.id, color: p.color, r: p.r, ring: !!p.ring, lat: dec / rad, lon, distAu };
  });
}

// Entfernung in Millionen Kilometern, mit Tausendertrennung der Sprache (i18n.js).
function formatPlanetDistance(distAu) {
  return {
    km: new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(distAu * AU_KM / 1e6),
    au: formatNumber(distAu, 2),
  };
}
