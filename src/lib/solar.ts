// Planet positions from JPL's approximate Keplerian elements (E. M. Standish,
// valid 1800–2050, accurate to well under a degree), heliocentric ecliptic J2000.
// Spacecraft positions come from data/deepspace.json (NASA JPL Horizons, nightly).

export type Planet = 'Mercury' | 'Venus' | 'Earth' | 'Mars' | 'Jupiter' | 'Saturn' | 'Uranus' | 'Neptune';

type Elements = [a: number, e: number, i: number, L: number, peri: number, node: number];

// Values at J2000 and their change per Julian century.
const EL: Record<Planet, { at: Elements; rate: Elements; color: string; r: number }> = {
  Mercury: { at: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081], color: '#A9A39A', r: 2.2 },
  Venus: { at: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], rate: [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418], color: '#E8CF96', r: 3 },
  Earth: { at: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0], color: '#5AB0FF', r: 3.2 },
  Mars: { at: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343], color: '#E0703C', r: 2.6 },
  Jupiter: { at: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106], color: '#D9B38C', r: 5 },
  Saturn: { at: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], rate: [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794], color: '#E6D3A3', r: 4.4 },
  Uranus: { at: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503], rate: [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589], color: '#9FE3E8', r: 3.6 },
  Neptune: { at: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], rate: [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.01262724], color: '#5C7CFA', r: 3.6 },
};

export const PLANETS = Object.keys(EL) as Planet[];
export const planetColor = (p: Planet) => EL[p].color;
export const planetSize = (p: Planet) => EL[p].r;

const RAD = Math.PI / 180;
const centuries = (ms: number) => (ms / 86400000 + 2440587.5 - 2451545) / 36525;

function kepler(M: number, e: number) {
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

/** Position on the orbit for a given mean anomaly (radians), in AU. */
function onOrbit(el: Elements, M: number): [number, number, number] {
  const [a, e, i, , peri, node] = el;
  const w = (peri - node) * RAD;
  const O = node * RAD;
  const I = i * RAD;
  const E = kepler(M, e);
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
  return [
    (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    sw * sI * xp + cw * sI * yp,
  ];
}

function elementsAt(p: Planet, ms: number): Elements {
  const T = centuries(ms);
  const { at, rate } = EL[p];
  return at.map((v, k) => v + rate[k] * T) as Elements;
}

/** Heliocentric ecliptic position of a planet at a time, in AU. */
export function planetAt(p: Planet, ms: number): [number, number, number] {
  const el = elementsAt(p, ms);
  const M = ((((el[3] - el[4]) % 360) + 540) % 360 - 180) * RAD;
  return onOrbit(el, M);
}

/** Points around a planet's orbit (for drawing), in AU. */
export function orbitPoints(p: Planet, ms: number, n = 96): [number, number][] {
  const el = elementsAt(p, ms);
  return Array.from({ length: n + 1 }, (_, k) => {
    const [x, y] = onOrbit(el, (k / n) * 2 * Math.PI);
    return [x, y];
  });
}

// Drawing: the Sun sits in the middle of the 350 × 240 map. Distances are
// compressed (logarithmic) so Mercury and Neptune both fit; anything beyond
// 32 AU is pinned to the edge of the map in its true direction.
export const SOLAR_W = 350;
export const SOLAR_H = 240;
const CX = SOLAR_W / 2;
const CY = SOLAR_H / 2;
const RMAX = 112;
const K = 0.5;
// The plane is seen at a slight tilt, like the rings on the Moon and Mars maps,
// which also uses the width of the map.
const SX = 1.45;
export const EDGE_AU = 32;
const scale = (au: number) => (RMAX * Math.log(1 + au / K)) / Math.log(1 + EDGE_AU / K);

export const ringRadius = scale;

/** Screen position for a heliocentric x/y in AU; `edge` is true when pinned to the map edge. */
export function toScreen(x: number, y: number): { px: number; py: number; edge: boolean } {
  const r = Math.hypot(x, y);
  if (r === 0) return { px: CX, py: CY, edge: false };
  const ux = (x / r) * SX;
  const uy = -y / r;
  if (r <= EDGE_AU) {
    const s = scale(r);
    return { px: CX + ux * s, py: CY + uy * s, edge: false };
  }
  // Pin to the edge of the map, inset a little, along the true direction.
  const m = 9;
  const tx = ux ? (ux > 0 ? SOLAR_W - m - CX : m - CX) / ux : Infinity;
  const ty = uy ? (uy > 0 ? SOLAR_H - m - CY : m - CY) / uy : Infinity;
  const t = Math.min(tx, ty);
  return { px: CX + ux * t, py: CY + uy * t, edge: true };
}

export const SUN = { x: CX, y: CY };

export const AU_KM = 149597870.7;
const C_KM_S = 299792.458;

export const distance = (a: [number, number, number], b: [number, number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** One-way radio time for a distance in AU, as text ("8 min", "23.6 hours"). */
export function signalTime(au: number) {
  const s = (au * AU_KM) / C_KM_S;
  if (s < 3600) return { value: String(Math.max(1, Math.round(s / 60))), unit: 'min' };
  return { value: (s / 3600).toFixed(1), unit: 'hours' };
}

/** Distance in km as short text ("226 million km", "25.3 billion km"). */
export function kmText(au: number) {
  const km = au * AU_KM;
  if (km >= 1e9) return `${(km / 1e9).toFixed(1)} billion km`;
  return `${Math.round(km / 1e6)} million km`;
}

// Data written nightly by scripts/update-deepspace.mjs.
export const DEEPSPACE_URL = 'https://raw.githubusercontent.com/bwlaw/space-race-2/main/data/deepspace.json';

export type ProbePos = { x: number; y: number; z: number; track: [number, number][]; proxy: boolean; date: string };
export type DeepSpace = { updated: number; probes: Record<string, ProbePos> };

export function parseDeepSpace(raw: unknown): DeepSpace {
  const r = raw as { updated?: string; probes?: Record<string, Partial<ProbePos>> };
  const probes: Record<string, ProbePos> = {};
  for (const [k, p] of Object.entries(r?.probes ?? {})) {
    if (typeof p?.x !== 'number' || typeof p?.y !== 'number') continue;
    probes[k] = {
      x: p.x,
      y: p.y,
      z: typeof p.z === 'number' ? p.z : 0,
      track: Array.isArray(p.track) ? p.track.filter((q): q is [number, number] => Array.isArray(q) && q.length === 2) : [],
      proxy: !!p.proxy,
      date: String(p.date ?? ''),
    };
  }
  return { updated: r?.updated ? Date.parse(r.updated) : 0, probes };
}
