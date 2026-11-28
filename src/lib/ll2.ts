import type { Country } from '@/data/countries';

/** Launch Library 2 by The Space Devs (free tier, cached on the device). */
const BASE = 'https://ll.thespacedevs.com/2.3.0';

export const UPCOMING_URL = `${BASE}/launches/upcoming/?limit=40&mode=detailed&hide_recent_previous=true`;
export const PREVIOUS_URL = `${BASE}/launches/previous/?limit=40&mode=detailed`;
export const EXPEDITIONS_URL = `${BASE}/expeditions/?is_active=true&mode=detailed&limit=20`;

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
  return `${BASE}/docking_events/?limit=60&docking__gte=${since}`;
}

/** Crewed launches still to come. */
export const CREWED_URL = `${BASE}/launches/upcoming/?limit=10&mode=normal&is_crewed=true&include_suborbital=false`;

export type DockedCraft = { id: number; name: string; country: Country | null; station: 'ISS' | 'Tiangong'; docked: number; port: string };

const CREWED_CRAFT: [RegExp, Country][] = [
  [/crew dragon/i, 'USA'],
  [/starliner/i, 'USA'],
  [/orion/i, 'USA'],
  [/soyuz/i, 'Russia'],
  [/shenzhou/i, 'China'],
  [/mengzhou/i, 'China'],
  [/gaganyaan/i, 'India'],
];

type RawDocking = {
  id: number;
  docking: string;
  departure: string | null;
  docking_location?: { name?: string; spacestation?: { name?: string } };
  space_station_target?: { name?: string };
  flight_vehicle_chaser?: { spacecraft?: { name?: string; spacecraft_config?: { name?: string } } } | null;
};

/** Crewed spacecraft currently docked at the ISS or Tiangong. */
export function parseDocked(raw: unknown): DockedCraft[] {
  const results = ((raw as { results?: RawDocking[] })?.results ?? []) as RawDocking[];
  if (!Array.isArray(results)) throw new Error('Bad data');
  const out: DockedCraft[] = [];
  for (const d of results) {
    if (d.departure) continue;
    const craft = d.flight_vehicle_chaser?.spacecraft;
    const label = `${craft?.spacecraft_config?.name ?? ''} ${craft?.name ?? ''}`;
    const match = CREWED_CRAFT.find(([re]) => re.test(label));
    if (!craft?.name || !match || /cargo/i.test(label)) continue;
    const stationName = d.space_station_target?.name ?? d.docking_location?.spacestation?.name ?? '';
    const station = /tiangong/i.test(stationName) ? 'Tiangong' : /international|iss/i.test(stationName) ? 'ISS' : null;
    if (!station) continue;
    out.push({ id: d.id, name: craft.name, country: match[1], station, docked: Date.parse(d.docking), port: d.docking_location?.name ?? '' });
  }
  return out.sort((a, b) => a.docked - b.docked);
}
