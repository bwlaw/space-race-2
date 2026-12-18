// Builds data/deepspace.json with today's position of deep-space missions,
// taken from NASA JPL Horizons (heliocentric, ecliptic J2000, in AU).
// Runs in the nightly workflow before the launch statistics. Horizons has no
// key or request limit for this use, but requests are still made one by one.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const API = 'https://ssd.jpl.nasa.gov/api/horizons.api';

// key (as in the app's mission list) -> Horizons targets to try, in order.
// A spacecraft that is staying at a small body uses that body's position
// (marked proxy), because Horizons does not always carry the spacecraft itself.
const TARGETS = {
  'europa-clipper': [{ cmd: '-159' }],
  juice: [{ cmd: '-28' }],
  psyche: [{ cmd: '-255' }],
  lucy: [{ cmd: '-49' }],
  'osiris-apex': [{ cmd: '-64' }],
  hayabusa2: [{ cmd: '-37' }],
  hera: [{ cmd: '-91' }, { cmd: '65803;', proxy: true }],
  tianwen2: [{ cmd: '469219;', proxy: true }],
  bepicolombo: [{ cmd: '-121' }, { cmd: '199', proxy: true }],
  parker: [{ cmd: '-96' }],
  'solar-orbiter': [{ cmd: '-144' }],
  'new-horizons': [{ cmd: '-98' }],
  voyager1: [{ cmd: '-31' }],
  voyager2: [{ cmd: '-32' }],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const day = (d) => d.toISOString().slice(0, 10);

function url(cmd, start, stop, step) {
  const q = {
    format: 'json',
    COMMAND: `'${cmd}'`,
    OBJ_DATA: "'NO'",
    MAKE_EPHEM: "'YES'",
    EPHEM_TYPE: "'VECTORS'",
    CENTER: "'500@10'",
    START_TIME: `'${start}'`,
    STOP_TIME: `'${stop}'`,
    STEP_SIZE: `'${step}'`,
    VEC_TABLE: "'1'",
    REF_PLANE: "'ECLIPTIC'",
    OUT_UNITS: "'AU-D'",
    CSV_FORMAT: "'YES'",
  };
  return `${API}?${Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

/** Rows of [x, y, z] in AU, or null if Horizons returned no ephemeris. */
async function vectors(cmd, start, stop, step) {
  const res = await fetch(url(cmd, start, stop, step), { headers: { 'User-Agent': 'space-race-2 deep-space job' } });
  if (!res.ok) {
    console.log(`  -> HTTP ${res.status}`);
    return null;
  }
  const text = (await res.json()).result ?? '';
  const a = text.indexOf('$$SOE');
  const b = text.indexOf('$$EOE');
  if (a < 0 || b < 0) {
    console.log(`  -> no ephemeris: ${text.split('\n').find((l) => /error|no ephemeris|cannot|not found/i.test(l)) ?? 'unknown reason'}`);
    return null;
  }
  const rows = text
    .slice(a + 5, b)
    .split('\n')
    .map((l) => l.split(',').map((s) => s.trim()))
    .filter((p) => p.length >= 5)
    .map((p) => [Number(p[2]), Number(p[3]), Number(p[4])])
    .filter((v) => v.every(Number.isFinite));
  return rows.length ? rows : null;
}

const round = (n) => Math.round(n * 10000) / 10000;

async function main() {
  const now = new Date();
  const today = day(now);
  const past = day(new Date(now.getTime() - 180 * 86400000));
  const tomorrow = day(new Date(now.getTime() + 86400000));

  let previous = {};
  try {
    previous = JSON.parse(await readFile('data/deepspace.json', 'utf8')).probes ?? {};
  } catch {
    // first run
  }

  const probes = {};
  for (const [key, targets] of Object.entries(TARGETS)) {
    for (const t of targets) {
      console.log(`${key}: ${t.cmd}`);
      // Today plus the last 180 days every 10 days (for the trail); if the
      // ephemeris does not reach back that far, today only.
      let rows = await vectors(t.cmd, past, today, '10 d');
      await sleep(1500);
      if (!rows) {
        rows = await vectors(t.cmd, today, tomorrow, '1 d');
        if (rows) rows = rows.slice(0, 1);
        await sleep(1500);
      }
      if (!rows) continue;
      const [x, y, z] = rows[rows.length - 1];
      probes[key] = {
        x: round(x),
        y: round(y),
        z: round(z),
        track: t.proxy ? [] : rows.map(([px, py]) => [round(px), round(py)]),
        proxy: !!t.proxy,
        date: today,
      };
      break;
    }
    if (!probes[key] && previous[key]) {
      console.log(`  -> keeping the previous position of ${key}`);
      probes[key] = previous[key];
    }
  }

  const out = {
    updated: now.toISOString(),
    source: 'NASA JPL Horizons',
    frame: 'heliocentric ecliptic J2000, AU',
    probes,
  };
  await mkdir('data', { recursive: true });
  await writeFile('data/deepspace.json', `${JSON.stringify(out, null, 1)}\n`);
  console.log(`Wrote ${Object.keys(probes).length} of ${Object.keys(TARGETS).length} positions.`);
}

main().catch((e) => {
  // Never break the nightly statistics because of this step.
  console.error(e);
  process.exit(0);
});
