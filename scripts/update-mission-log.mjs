// Builds data/mission-log.json for the Mission Log page on spacerace2.ch.
// Runs every few hours on GitHub Actions. About 10 requests per run, spaced out
// to stay inside the free Launch Library 2 tier (about 15 requests per hour).
import { readFile, mkdir, writeFile } from 'node:fs/promises';

const BASE = 'https://ll.thespacedevs.com/2.3.0';
const GAP_MS = Number(process.env.LL2_GAP_MS ?? 20_000);
const COUNTRIES = ['USA', 'China', 'Russia', 'Europe', 'India', 'Japan'];
const EUROPE = new Set(['GUF', 'FRA', 'DEU', 'ITA', 'ESP', 'GBR', 'NLD', 'BEL', 'SWE', 'DNK', 'CHE', 'POL', 'HUN', 'CZE', 'AUT', 'NOR', 'PRT', 'FIN', 'IRL', 'GRC', 'ROU', 'LUX', 'EST', 'SVN', 'SVK', 'LTU', 'LVA', 'BGR', 'HRV']);
// Same rule as the app's statistics: only launches with a known result count.
const ATTEMPT = new Set(['Success', 'Failure', 'Partial Failure']);

function countryFromCode(code) {
  if (!code) return null;
  if (code === 'USA') return 'USA';
  if (code === 'CHN') return 'China';
  if (code === 'RUS' || code === 'KAZ' || code === 'SUN') return 'Russia';
  if (code === 'IND') return 'India';
  if (code === 'JPN') return 'Japan';
  if (EUROPE.has(code)) return 'Europe';
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let first = true;

async function get(url) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    if (!first) await sleep(GAP_MS);
    first = false;
    console.log(`GET ${url}`);
    const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'space-race-2 mission log job' } });
    if (res.ok) return res.json();
    console.log(`  -> HTTP ${res.status}`);
    if (res.status === 429) await sleep(10 * 60_000);
    else if (attempt === 4) throw new Error(`HTTP ${res.status} for ${url}`);
  }
  throw new Error(`Giving up on ${url}`);
}

async function all(url) {
  const out = [];
  let next = url;
  while (next) {
    const page = await get(next);
    out.push(...(page.results ?? []));
    next = page.next;
  }
  return out;
}

const codeOf = (l) => l.pad?.country?.alpha_3_code ?? l.pad?.location?.country?.alpha_3_code ?? '';
const cleanMission = (name) => (name ?? '').replace(/\s+(TBD|TBC)\??$/i, '').trim() || 'Mission';
const zero = () => Object.fromEntries(COUNTRIES.map((c) => [c, 0]));

// Milestones from the app's own list (src/data/race.ts) reached in the given year.
async function milestonesOf(year) {
  try {
    const src = await readFile('src/data/race.ts', 'utf8');
    const block = src.split('export const MILESTONES')[1]?.split('];')[0] ?? '';
    const out = [];
    for (const m of block.matchAll(/name: '([^']+)'[^\n]*?first: '([^']+)'[^\n]*?reachedBy: \[(.*)\] \}/g)) {
      for (const p of m[3].matchAll(/\['([A-Za-z]+)', (\d{4})\]/g)) {
        if (Number(p[2]) === year) out.push({ name: m[1], country: p[1], first: m[2] });
      }
    }
    return out;
  } catch (e) {
    console.log(`Could not read milestones: ${e.message}`);
    return [];
  }
}

function parsePeople(results) {
  const seen = new Set();
  const out = [];
  for (const e of results) {
    const sn = e.spacestation?.name ?? '';
    const station = sn.includes('International') ? 'ISS' : sn.includes('Tiangong') ? 'Tiangong' : 'Other';
    for (const c of e.crew ?? []) {
      const a = c.astronaut;
      if (!a || a.in_space === false || seen.has(a.id)) continue;
      seen.add(a.id);
      const nat = a.nationality?.[0];
      out.push({ name: a.name, station, country: countryFromCode(nat?.alpha_3_code), nationality: nat?.name ?? '', agency: a.agency?.abbrev ?? '' });
    }
  }
  return out;
}

async function main() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const prevStart = new Date(Date.UTC(year - 1, 0, 1));

  // 1. Every launch since 1 January last year, for this year and last year's comparison.
  const launches = await all(`${BASE}/launches/previous/?mode=normal&limit=100&ordering=net&net__gte=${prevStart.toISOString()}`);
  const thisYear = zero();
  const prevYear = zero();
  const months = Object.fromEntries(COUNTRIES.map((c) => [c, Array(12).fill(0)]));
  const worldMonths = Array(12).fill(0);
  const world = { thisYear: 0, prevYear: 0 };
  for (const l of launches) {
    if (!ATTEMPT.has(l.status?.abbrev)) continue;
    const t = new Date(l.net);
    const c = countryFromCode(codeOf(l));
    if (t >= yearStart) {
      world.thisYear += 1;
      worldMonths[t.getUTCMonth()] += 1;
      if (c) {
        thisYear[c] += 1;
        months[c][t.getUTCMonth()] += 1;
      }
    } else if (t >= prevStart) {
      world.prevYear += 1;
      if (c) prevYear[c] += 1;
    }
  }

  // 2. Crewed orbital launches this year, for the milestones timeline.
  const crewedRaw = await all(`${BASE}/launches/previous/?mode=normal&limit=100&ordering=net&is_crewed=true&include_suborbital=false&net__gte=${yearStart.toISOString()}`);
  const crewed = crewedRaw
    .filter((l) => ATTEMPT.has(l.status?.abbrev))
    .map((l) => ({ net: l.net, country: countryFromCode(codeOf(l)), rocket: l.rocket?.configuration?.name ?? 'Rocket', mission: cleanMission(l.mission?.name ?? l.name) }));

  // 3. The next launches worldwide, for the countdown.
  const upcomingRaw = (await get(`${BASE}/launches/upcoming/?mode=normal&limit=12&hide_recent_previous=true`)).results ?? [];
  const upcoming = upcomingRaw.map((l) => ({
    net: l.net,
    rocket: l.rocket?.configuration?.name ?? 'Rocket',
    mission: cleanMission(l.mission?.name ?? l.name),
    site: (l.pad?.location?.name ?? l.pad?.name ?? '').split(',')[0],
    country: countryFromCode(codeOf(l)),
    status: l.status?.abbrev ?? 'TBD',
    crewed: /human/i.test(l.mission?.type ?? ''),
  }));

  // 4. Everyone in space right now.
  const people = parsePeople((await get(`${BASE}/expeditions/?is_active=true&mode=detailed&limit=20`)).results ?? []);

  const log = {
    updated: now.toISOString(),
    source: 'Launch Library 2 by The Space Devs',
    year,
    countries: COUNTRIES,
    launches: { thisYear, prevYear, world, months, worldMonths },
    crewed,
    milestones: await milestonesOf(year),
    upcoming,
    people,
  };
  await mkdir('data', { recursive: true });
  await writeFile('data/mission-log.json', `${JSON.stringify(log, null, 1)}\n`);
  console.log(`Wrote data/mission-log.json: ${world.thisYear} launches in ${year}, ${people.length} people in space`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
