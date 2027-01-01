import type { Country } from '@/data/countries';

/** Launch Library 2 by The Space Devs (free tier, cached on the device). */
const BASE = 'https://ll.thespacedevs.com/2.3.0';

export const UPCOMING_URL = `${BASE}/launches/upcoming/?limit=40&mode=detailed&hide_recent_previous=true`;
export const PREVIOUS_URL = `${BASE}/launches/previous/?limit=40&mode=detailed`;
export const EXPEDITIONS_URL = `${BASE}/expeditions/?is_active=true&mode=detailed&limit=20`;
// Everyone Launch Library 2 marks as in space, also people not (or no longer) on an active expedition,
// such as a crew member who stays aboard after their own crew has gone home.
export const IN_SPACE_URL = `${BASE}/astronauts/?in_space=true&is_human=true&mode=detailed&limit=40`;

const EUROPE = new Set(['GUF', 'FRA', 'DEU', 'ITA', 'ESP', 'GBR', 'NLD', 'BEL', 'SWE', 'DNK', 'CHE', 'POL', 'HUN', 'CZE', 'AUT', 'NOR', 'PRT', 'FIN', 'IRL', 'GRC', 'ROU', 'LUX', 'EST', 'SVN', 'SVK', 'LTU', 'LVA', 'BGR', 'HRV']);

/** Maps an ISO alpha-3 code to one of the six race countries (null for everyone else). */
export function countryFromCode(code?: string | null): Country | null {
  if (!code) return null;
  if (code === 'USA') return 'USA';
  if (code === 'CHN') return 'China';
  if (code === 'RUS' || code === 'KAZ') return 'Russia';
  if (code === 'IND') return 'India';
  if (code === 'JPN') return 'Japan';
  if (EUROPE.has(code)) return 'Europe';
  return null;
}

/** Launch Library writes placeholders like "Group TBD?" until the batch number is known. */
export const cleanMission = (name: string) => name.replace(/\s+(TBD|TBC)\??$/i, '').trim() || 'Mission';

/** People on board: a named crew, a human-spaceflight mission, or a known crewed spacecraft. */
const CREWED_NAMES = /shenzhou|crew dragon|\bcrew-\d|soyuz ms|starliner|orion|artemis (ii|iii|iv|v)\b|axiom|\bax-\d|polaris|mengzhou/i;
function isCrewed(l: RawLaunch): boolean {
  if ((l.rocket?.spacecraft_stage?.launch_crew?.length ?? 0) > 0) return true;
  if (/human/i.test(l.mission?.type ?? '')) return true;
  const text = `${l.name ?? ''} ${l.mission?.name ?? ''} ${l.rocket?.spacecraft_stage?.spacecraft?.spacecraft_config?.name ?? ''}`;
  return CREWED_NAMES.test(text) && !/uncrewed|cargo/i.test(text);
}

type BaseLaunch = {
  /** Whether people are on board, as far as the data shows. */
  crewed?: boolean;
  id: string;
  rocket: string;
  mission: string;
  site: string;
  net: number;
  status: string;
  stream?: string;
  /** True when the link is a real livestream, false for the provider's launch page. */
  streamIsLive: boolean;
  /** ISO alpha-3 code of the launch site's country. */
  code: string;
};

/** Any launch worldwide; country is null outside the six race countries. */
export type WorldLaunch = BaseLaunch & { country: Country | null };
/** A launch from one of the six race countries. */
export type Launch = BaseLaunch & { country: Country };

/** Official launch pages, used when no livestream link is listed yet. */
const PROVIDER_PAGES: [RegExp, string][] = [
  [/spacex/i, 'https://www.spacex.com/launches/'],
  [/indian space research|isro/i, 'https://www.isro.gov.in/'],
  [/united launch alliance|ula/i, 'https://www.ulalaunch.com/'],
  [/arianespace|european space agency/i, 'https://www.arianespace.com/'],
  [/japan aerospace|jaxa|mitsubishi/i, 'https://global.jaxa.jp/'],
  [/blue origin/i, 'https://www.blueorigin.com/'],
  [/nasa|national aeronautics/i, 'https://plus.nasa.gov/'],
  [/rocket lab/i, 'https://www.rocketlabusa.com/'],
];

type RawLaunch = {
  id: string;
  net: string;
  status?: { abbrev?: string };
  rocket?: { configuration?: { name?: string }; spacecraft_stage?: { launch_crew?: unknown[]; spacecraft?: { spacecraft_config?: { name?: string } } } | null };
  launch_service_provider?: { name?: string; abbrev?: string };
  mission?: { name?: string; type?: string; vid_urls?: { url?: string }[] } | null;
  name?: string;
  vid_urls?: { url?: string }[];
  pad?: { name?: string; country?: { alpha_3_code?: string }; location?: { name?: string; country?: { alpha_3_code?: string } } };
};

function toLaunches(raw: unknown): WorldLaunch[] {
  const results = ((raw as { results?: RawLaunch[] })?.results ?? []) as RawLaunch[];
  return results.map((l) => {
    const code = l.pad?.country?.alpha_3_code ?? l.pad?.location?.country?.alpha_3_code ?? '';
    const video = [...(l.vid_urls ?? []), ...(l.mission?.vid_urls ?? [])].find((v) => v.url)?.url;
    const provider = `${l.launch_service_provider?.name ?? ''} ${l.launch_service_provider?.abbrev ?? ''}`;
    const page = PROVIDER_PAGES.find(([re]) => re.test(provider))?.[1];
    return {
      id: l.id,
      rocket: l.rocket?.configuration?.name ?? 'Rocket',
      mission: cleanMission(l.mission?.name ?? 'Mission'),
      site: (l.pad?.location?.name ?? l.pad?.name ?? '').split(',')[0],
      net: Date.parse(l.net),
      status: l.status?.abbrev ?? 'TBD',
      stream: video ?? page,
      streamIsLive: !!video,
      crewed: isCrewed(l),
      code,
      country: countryFromCode(code),
    };
  });
}

/** Launches from the six race countries only (for the race and its statistics). */
export function parseLaunches(raw: unknown): Launch[] {
  return toLaunches(raw).filter((l): l is Launch => l.country !== null);
}

/** Every launch worldwide (for the Launch screen and the map). */
export function parseAllLaunches(raw: unknown): WorldLaunch[] {
  return toLaunches(raw);
}

export type CrewMember = {
  id: number;
  name: string;
  role: string;
  country: Country | null;
  code: string;
  nationality: string;
  station: 'ISS' | 'Tiangong' | 'Other';
  lastFlight: number;
  totalDays: number;
  agency: string;
};

type RawCrew = {
  role?: { role?: string };
  astronaut?: {
    id: number;
    name: string;
    in_space?: boolean;
    last_flight?: string;
    time_in_space?: string;
    agency?: { abbrev?: string };
    nationality?: { alpha_3_code?: string; name?: string }[];
  };
};

function durationDays(iso?: string): number {
  const m = iso?.match(/^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?/);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 365 + Number(m[2] ?? 0) * 30 + Number(m[3] ?? 0);
}

export function parseExpeditions(raw: unknown): CrewMember[] {
  const results = ((raw as { results?: { spacestation?: { name?: string }; crew?: RawCrew[] }[] })?.results ?? []);
  const seen = new Set<number>();
  const out: CrewMember[] = [];
  for (const e of results) {
    const sn = e.spacestation?.name ?? '';
    const station = sn.includes('International') ? 'ISS' : sn.includes('Tiangong') ? 'Tiangong' : 'Other';
    for (const c of e.crew ?? []) {
      const a = c.astronaut;
      if (!a || a.in_space === false || seen.has(a.id)) continue;
      seen.add(a.id);
      const nat = a.nationality?.[0];
      out.push({
        id: a.id,
        name: a.name,
        role: c.role?.role ?? 'Crew member',
        country: countryFromCode(nat?.alpha_3_code),
        code: nat?.alpha_3_code ?? '',
        nationality: nat?.name ?? '',
        station,
        lastFlight: a.last_flight ? Date.parse(a.last_flight) : Date.now(),
        totalDays: durationDays(a.time_in_space),
        agency: a.agency?.abbrev ?? '',
      });
    }
  }
  return out;
}

type RawInSpace = NonNullable<RawCrew['astronaut']> & { flights?: { name?: string; net?: string }[] };

/** Station of someone in space, from the spacecraft of their latest flight. */
function stationFromFlights(a: RawInSpace): CrewMember['station'] {
  const latest = [...(a.flights ?? [])].sort((x, y) => Date.parse(y.net ?? '') - Date.parse(x.net ?? ''))[0]?.name ?? '';
  if (/shenzhou|mengzhou/i.test(latest)) return 'Tiangong';
  if (/soyuz|dragon|crew-\d|starliner|axiom|\bax-\d/i.test(latest)) return 'ISS';
  const code = a.nationality?.[0]?.alpha_3_code;
  return code === 'CHN' ? 'Tiangong' : latest ? 'Other' : 'ISS';
}

/** People in space according to the astronaut list (see IN_SPACE_URL). */
export function parseInSpace(raw: unknown): CrewMember[] {
  const results = ((raw as { results?: RawInSpace[] })?.results ?? []);
  if (!Array.isArray(results)) throw new Error('Bad data');
  return results.map((a) => {
    const nat = a.nationality?.[0];
    return {
      id: a.id,
      name: a.name,
      role: 'Crew member',
      country: countryFromCode(nat?.alpha_3_code),
      code: nat?.alpha_3_code ?? '',
      nationality: nat?.name ?? '',
      station: stationFromFlights(a),
      lastFlight: a.last_flight ? Date.parse(a.last_flight) : Date.now(),
      totalDays: durationDays(a.time_in_space),
      agency: a.agency?.abbrev ?? '',
    };
  });
}

/** Expedition crews (with their roles), plus anyone else in space that the expeditions miss. */
export function mergeCrew(expeditions: CrewMember[] | null, inSpace: CrewMember[] | null): CrewMember[] {
  const out = [...(expeditions ?? [])];
  const ids = new Set(out.map((p) => p.id));
  for (const p of inSpace ?? []) if (!ids.has(p.id)) out.push(p);
  return out;
}

/** Relative time like "in 3 days", "in 5 h", "2 days ago". */
export function relative(ms: number, now = Date.now()): string {
  const diff = ms - now;
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 3600000);
  const d = Math.floor(abs / 86400000);
  // Hours up to two days, then whole days rounded down, so it never runs ahead of the real time.
  const text = abs < 3600000 ? 'less than an hour' : h < 48 ? `${h} h` : `${d} days`;
  return diff >= 0 ? `in ${text}` : `${text} ago`;
}

/** Docking events of the last year; those without a departure are still at a station. */
export function dockedUrl(now = Date.now()): string {
  const since = new Date(now - 365 * 86400000).toISOString().slice(0, 10);
  return `${BASE}/docking_events/?limit=60&ordering=-docking&docking__gte=${since}`;
}

/** Crewed launches still to come. */
export const CREWED_URL = `${BASE}/launches/upcoming/?limit=10&mode=normal&is_crewed=true&include_suborbital=false`;

export type CraftKind = 'Crew' | 'Cargo';
export type DockedCraft = {
  id: number | string;
  name: string;
  country: Country | null;
  code?: string;
  station: 'ISS' | 'Tiangong';
  kind: CraftKind;
  /** Docking time; in the future (or 0 when unknown) while the spacecraft is still on its way. */
  docked: number;
  /** Launch time, when known. */
  launched: number | null;
  port: string;
};

// Spacecraft that visit the ISS and Tiangong, with their country. Dragon flies
// both crew and cargo, so the kind comes from the spacecraft type where possible.
const VISITORS: [RegExp, Country | null, CraftKind | null, string?][] = [
  [/cargo dragon|\bcrs-\d/i, 'USA', 'Cargo'],
  [/crew dragon|dragon/i, 'USA', null],
  [/starliner/i, 'USA', 'Crew'],
  [/\bcrew-\d|\bax-\d|axiom/i, 'USA', 'Crew'],
  [/orion/i, 'USA', 'Crew'],
  [/cygnus/i, 'USA', 'Cargo'],
  [/dream chaser/i, 'USA', 'Cargo'],
  [/soyuz/i, 'Russia', 'Crew'],
  [/progress/i, 'Russia', 'Cargo'],
  [/shenzhou/i, 'China', 'Crew'],
  [/mengzhou/i, 'China', 'Crew'],
  [/tianzhou/i, 'China', 'Cargo'],
  [/htv|kounotori/i, 'Japan', 'Cargo'],
  [/gaganyaan/i, 'India', 'Crew'],
];

/** Crew or cargo, country, for a spacecraft name; null if it is not a known visitor. */
export function visitor(label: string, type = ''): { country: Country | null; kind: CraftKind } | null {
  const m = VISITORS.find(([re]) => re.test(label));
  if (!m) return null;
  const kind: CraftKind = m[2] ?? (/cargo/i.test(`${type} ${label}`) ? 'Cargo' : 'Crew');
  return { country: m[1], kind: /cargo/i.test(type) ? 'Cargo' : kind };
}

type RawDocking = {
  id: number;
  docking: string;
  departure: string | null;
  docking_location?: { name?: string; spacestation?: { name?: string } };
  space_station_target?: { name?: string };
  flight_vehicle_chaser?: {
    spacecraft?: { name?: string; spacecraft_config?: { name?: string; type?: { name?: string } } };
    launch?: { net?: string; name?: string };
  } | null;
};

const stationOf = (name: string) => (/tiangong/i.test(name) ? 'Tiangong' : /international|iss/i.test(name) ? 'ISS' : null);

/** Crewed and cargo spacecraft at the ISS or Tiangong, or on their way there. */
export function parseDocked(raw: unknown): DockedCraft[] {
  const results = ((raw as { results?: RawDocking[] })?.results ?? []) as RawDocking[];
  if (!Array.isArray(results)) throw new Error('Bad data');
  const out: DockedCraft[] = [];
  for (const d of results) {
    if (d.departure) continue;
    const craft = d.flight_vehicle_chaser?.spacecraft;
    const label = `${craft?.spacecraft_config?.name ?? ''} ${craft?.name ?? ''}`;
    const v = visitor(label, craft?.spacecraft_config?.type?.name ?? '');
    if (!craft?.name || !v) continue;
    const station = stationOf(d.space_station_target?.name ?? d.docking_location?.spacestation?.name ?? '');
    if (!station) continue;
    const launchNet = d.flight_vehicle_chaser?.launch?.net;
    out.push({
      id: d.id,
      name: craft.name,
      country: v.country,
      station,
      kind: v.kind,
      docked: Date.parse(d.docking) || 0,
      launched: launchNet ? Date.parse(launchNet) || null : null,
      port: d.docking_location?.name ?? '',
    });
  }
  return out.sort((a, b) => a.docked - b.docked);
}

/**
 * Visiting spacecraft launched in the last few days that have no docking record
 * yet: shown as on their way. Matched by name against the docking records.
 */
export function enRoute(recent: BaseLaunch[], known: DockedCraft[], now: number): DockedCraft[] {
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = known.map((k) => key(k.name));
  const out: DockedCraft[] = [];
  for (const l of recent) {
    if (l.net > now || now - l.net > 4 * 86400000) continue;
    if (/fail/i.test(l.status)) continue;
    const v = visitor(l.mission, l.crewed ? 'crew' : '');
    if (!v) continue;
    const mk = key(l.mission);
    if (names.some((n) => n && (mk.includes(n) || n.includes(mk)))) continue;
    // Docking records often name the capsule (Crew Dragon Endurance), not the mission (Crew-12).
    if (known.some((k) => k.launched && Math.abs(k.launched - l.net) < 3 * 3600000)) continue;
    out.push({
      id: l.id,
      name: l.mission,
      country: v.country,
      station: /shenzhou|tianzhou|mengzhou/i.test(l.mission) ? 'Tiangong' : 'ISS',
      kind: l.crewed ? 'Crew' : v.kind,
      docked: 0,
      launched: l.net,
      port: '',
    });
  }
  return out;
}
