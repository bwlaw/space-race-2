// Builds data/mission-log-<year>.json and data/mission-log-years.json for the Mission Log page on spacerace2.ch.
// A finished year is frozen in the first week of January with every launch up to 31 December 24:00 UTC.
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
      out.push({ id: a.id, name: a.name, station, country: countryFromCode(nat?.alpha_3_code), nationality: nat?.name ?? '', agency: a.agency?.abbrev ?? '' });
    }
  }
  return out;
}

// Station of someone in space, from the spacecraft of their latest flight (same rule as the app).
function stationFromFlights(a) {
  const latest = [...(a.flights ?? [])].sort((x, y) => Date.parse(y.net ?? '') - Date.parse(x.net ?? ''))[0]?.name ?? '';
  if (/shenzhou|mengzhou/i.test(latest)) return 'Tiangong';
  if (/soyuz|dragon|crew-\d|starliner|axiom|\bax-\d/i.test(latest)) return 'ISS';
  const code = a.nationality?.[0]?.alpha_3_code;
  return code === 'CHN' ? 'Tiangong' : latest ? 'Other' : 'ISS';
}

// Adds everyone Launch Library 2 marks as in space but who is on no active expedition,
// such as a crew member who stays aboard after their own crew has gone home.
function addInSpace(people, astronauts) {
  const ids = new Set(people.map((p) => p.id));
  for (const a of astronauts) {
    if (!a || ids.has(a.id)) continue;
    const nat = a.nationality?.[0];
    people.push({ id: a.id, name: a.name, station: stationFromFlights(a), country: countryFromCode(nat?.alpha_3_code), nationality: nat?.name ?? '', agency: a.agency?.abbrev ?? '' });
  }
  return people.map(({ id, ...p }) => p);
}

// People in space at the end of last year: last year's final list, completed with everyone in space now
// as long as no crewed launch has happened this year (so they were all aboard on 31 December too).
function yearEndPeople(oldPeople, nowPeople, crewedRaw, year) {
  const crewedThisYear = crewedRaw.some((l) => Date.parse(l.net) >= Date.UTC(year, 0, 1));
  if (crewedThisYear) return oldPeople;
  const names = new Set(oldPeople.map((p) => p.name));
  return [...oldPeople, ...nowPeople.filter((p) => !names.has(p.name))];
}

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

// Counts for one calendar year from the shared launch lists.
function yearSummary(year, launches, crewedRaw) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const prevStart = Date.UTC(year - 1, 0, 1);
  const thisYear = zero();
  const prevYear = zero();
  const months = Object.fromEntries(COUNTRIES.map((c) => [c, Array(12).fill(0)]));
  const worldMonths = Array(12).fill(0);
  const world = { thisYear: 0, prevYear: 0 };
  for (const l of launches) {
    if (!ATTEMPT.has(l.status?.abbrev)) continue;
    const t = Date.parse(l.net);
    const c = countryFromCode(codeOf(l));
    const m = new Date(t).getUTCMonth();
    if (t >= start && t < end) {
      world.thisYear += 1;
      worldMonths[m] += 1;
      if (c) {
        thisYear[c] += 1;
        months[c][m] += 1;
      }
    } else if (t >= prevStart && t < start) {
      world.prevYear += 1;
      if (c) prevYear[c] += 1;
    }
  }
  const crewed = crewedRaw
    .filter((l) => ATTEMPT.has(l.status?.abbrev) && Date.parse(l.net) >= start && Date.parse(l.net) < end)
    .map((l) => ({ net: l.net, country: countryFromCode(codeOf(l)), rocket: l.rocket?.configuration?.name ?? 'Rocket', mission: cleanMission(l.mission?.name ?? l.name) }));
  return { launches: { thisYear, prevYear, world, months, worldMonths }, crewed };
}

async function main() {
  const now = new Date();
  const year = now.getUTCFullYear();
  // In the first week of January, last year is counted once more up to 31 December 24:00 UTC, then frozen.
  const finalizePrev = now.getUTCMonth() === 0 && now.getUTCDate() <= 7;
  const from = new Date(Date.UTC(year - (finalizePrev ? 2 : 1), 0, 1));

  // 1. Every launch since 1 January of the comparison year.
  const launches = await all(`${BASE}/launches/previous/?mode=normal&limit=100&ordering=net&net__gte=${from.toISOString()}`);
  // 2. Crewed orbital launches in the same period, for the milestones timeline.
  const crewedRaw = await all(`${BASE}/launches/previous/?mode=normal&limit=100&ordering=net&is_crewed=true&include_suborbital=false&net__gte=${from.toISOString()}`);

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
  const onExpeditions = parsePeople((await get(`${BASE}/expeditions/?is_active=true&mode=detailed&limit=20`)).results ?? []);
  let inSpace = [];
  try {
    inSpace = (await get(`${BASE}/astronauts/?in_space=true&is_human=true&mode=detailed&limit=40`)).results ?? [];
  } catch (e) {
    console.log(`Could not read astronauts in space: ${e.message}`);
  }
  const people = addInSpace(onExpeditions, inSpace);

  await mkdir('data', { recursive: true });
  const base = { source: 'Launch Library 2 by The Space Devs', countries: COUNTRIES };
  const index = await readJson('data/mission-log-years.json', { years: [] });
  const mark = (y, final) => {
    const e = index.years.find((x) => x.year === y);
    if (e) e.final = final;
    else index.years.push({ year: y, final });
  };

  // The current year, live.
  const current = { ...base, updated: now.toISOString(), year, final: false, ...yearSummary(year, launches, crewedRaw), milestones: await milestonesOf(year), upcoming, people };
  await writeFile(`data/mission-log-${year}.json`, `${JSON.stringify(current, null, 1)}\n`);
  mark(year, false);

  // Last year, final. People in space stay as they were in last year's last update.
  if (finalizePrev) {
    const prev = year - 1;
    const old = await readJson(`data/mission-log-${prev}.json`, {});
    const final = {
      ...base,
      updated: now.toISOString(),
      year: prev,
      final: true,
      asOf: `${year}-01-01T00:00:00Z`,
      ...yearSummary(prev, launches, crewedRaw),
      milestones: await milestonesOf(prev),
      upcoming: [],
      people: yearEndPeople(old.people ?? [], people, crewedRaw, year),
      peopleAsOf: (old.final ? old.peopleAsOf : old.updated) ?? null,
    };
    await writeFile(`data/mission-log-${prev}.json`, `${JSON.stringify(final, null, 1)}\n`);
    mark(prev, true);
  }

  index.years.sort((a, b) => a.year - b.year);
  index.updated = now.toISOString();
  await writeFile('data/mission-log-years.json', `${JSON.stringify(index, null, 1)}\n`);
  console.log(`Wrote Mission Log data for ${year}${finalizePrev ? ` and final ${year - 1}` : ''}: ${current.launches.world.thisYear} launches, ${people.length} people in space`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
