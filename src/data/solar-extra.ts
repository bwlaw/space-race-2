import type { Country } from '@/data/countries';
import type { Planet } from '@/lib/solar';

// Hand-checked facts for the Solar map (December 2026). Moon counts keep
// growing as astronomers find small moons; checked against the 2026 totals.

/** A flag: one of the race countries, or another country by its code (e.g. ARE). */
export type FlagRef = { country: Country | null; code?: string };
const F = (c: Country): FlagRef => ({ country: c });

export type PlanetInfo = {
  planet: Planet;
  order: string;
  fromSun: string;
  year: string;
  day: string;
  moons: number;
  fact: string;
  /** Countries whose spacecraft have flown past, orbited or landed. */
  reachedBy: FlagRef[];
  link: string;
};

export const PLANET_INFO: PlanetInfo[] = [
  {
    planet: 'Mercury', order: 'Closest planet to the Sun', fromSun: '58 million km', year: '88 days', day: '59 days', moons: 0,
    fact: 'The smallest planet. Its days are scorching and its nights freezing, and there is water ice in craters at its poles that never see sunlight.',
    reachedBy: [F('USA'), F('Europe'), F('Japan')], link: 'https://science.nasa.gov/mercury/',
  },
  {
    planet: 'Venus', order: '2nd planet from the Sun', fromSun: '108 million km', year: '225 days', day: '243 days', moons: 0,
    fact: 'The hottest planet, at about 465 °C under thick clouds of sulphuric acid. It turns backwards, and more slowly than it goes around the Sun.',
    reachedBy: [F('Russia'), F('USA'), F('Europe'), F('Japan')], link: 'https://science.nasa.gov/venus/',
  },
  {
    planet: 'Earth', order: '3rd planet from the Sun', fromSun: '150 million km', year: '365 days', day: '24 hours', moons: 1,
    fact: 'The only place known to have life. Every spacecraft on this map started here.',
    reachedBy: [], link: 'https://science.nasa.gov/earth/',
  },
  {
    planet: 'Mars', order: '4th planet from the Sun', fromSun: '228 million km', year: '687 days', day: '24.6 hours', moons: 2,
    fact: 'Home to Olympus Mons, the largest volcano in the solar system, about 22 km high. The Mars map shows its landers, rovers and orbiters.',
    reachedBy: [F('USA'), F('Russia'), F('Europe'), F('India'), { country: null, code: 'ARE' }, F('China')], link: 'https://science.nasa.gov/mars/',
  },
  {
    planet: 'Jupiter', order: '5th planet from the Sun', fromSun: '778 million km', year: '11.9 years', day: '9.9 hours', moons: 115,
    fact: 'More than twice as massive as all the other planets together. Its Great Red Spot is a storm wider than Earth.',
    reachedBy: [F('USA'), F('Europe')], link: 'https://science.nasa.gov/jupiter/',
  },
  {
    planet: 'Saturn', order: '6th planet from the Sun', fromSun: '1.4 billion km', year: '29.4 years', day: '10.7 hours', moons: 292,
    fact: 'Light enough to float on water, if there were a bath big enough. Its main rings span about 270,000 km but in places are only about ten metres thick.',
    reachedBy: [F('USA'), F('Europe')], link: 'https://science.nasa.gov/saturn/',
  },
  {
    planet: 'Uranus', order: '7th planet from the Sun', fromSun: '2.9 billion km', year: '84 years', day: '17.2 hours', moons: 29,
    fact: 'Spins on its side, tilted by 98 degrees, so each pole has about 42 years of sunlight followed by 42 years of darkness.',
    reachedBy: [F('USA')], link: 'https://science.nasa.gov/uranus/',
  },
  {
    planet: 'Neptune', order: '8th planet from the Sun', fromSun: '4.5 billion km', year: '165 years', day: '16.1 hours', moons: 16,
    fact: 'Has the fastest winds in the solar system, up to about 2,000 km/h. Only Voyager 2 has been there, in 1989.',
    reachedBy: [F('USA')], link: 'https://science.nasa.gov/neptune/',
  },
];

/** Where a past mission worked, marked on the map when it is selected. */
export type Target = Planet | 'belt' | 'sun' | null;

export type PastMission = {
  key: string;
  name: string;
  flags: FlagRef[];
  years: string;
  /** Year it ended, for sorting (newest first). */
  ended: number;
  kind: string;
  where: string;
  note: string;
  target: Target;
  link: string;
};

const NSSDCA = (id: string) => `https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=${id}`;

// Successful missions beyond the Moon and Mars that have ended (the Moon and
// Mars maps list their own). Newest first.
export const PAST_MISSIONS: PastMission[] = [
  {
    key: 'juno', name: 'Juno', flags: [F('USA')], years: '2011–2025', ended: 2025, kind: 'Jupiter orbiter',
    where: 'Mission ended at Jupiter, 2025', target: 'Jupiter', link: 'https://science.nasa.gov/mission/juno/',
    note: 'Orbited over Jupiter’s poles from 2016, found giant clusters of storms there and measured how much water the planet holds.',
  },
  {
    key: 'akatsuki', name: 'Akatsuki', flags: [F('Japan')], years: '2010–2025', ended: 2025, kind: 'Venus orbiter',
    where: 'Ended at Venus, 2025', target: 'Venus', link: 'https://global.jaxa.jp/press/2025/09/20250918-2_e.html',
    note: 'Japan’s first orbiter around another planet. It missed Venus in 2010, got there at the second try in 2015 and watched its clouds for over eight years.',
  },
  {
    key: 'dawn', name: 'Dawn', flags: [F('USA')], years: '2007–2018', ended: 2018, kind: 'Asteroid belt orbiter',
    where: 'Ended at Ceres, 2018', target: 'belt', link: 'https://science.nasa.gov/mission/dawn/',
    note: 'The only spacecraft to orbit two worlds in the asteroid belt: Vesta and the dwarf planet Ceres. Out of fuel, it still circles Ceres.',
  },
  {
    key: 'cassini', name: 'Cassini–Huygens', flags: [F('USA'), F('Europe')], years: '1997–2017', ended: 2017, kind: 'Saturn orbiter and Titan lander',
    where: 'Ended at Saturn, 2017', target: 'Saturn', link: 'https://science.nasa.gov/mission/cassini/',
    note: 'Orbited Saturn for 13 years and found an ocean under the ice of the moon Enceladus. ESA’s Huygens probe landed on Titan in 2005.',
  },
  {
    key: 'rosetta', name: 'Rosetta', flags: [F('Europe')], years: '2004–2016', ended: 2016, kind: 'Comet orbiter and lander',
    where: 'Ended on comet 67P, 2016', target: null, link: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta',
    note: 'The first spacecraft to fly alongside a comet and to land on one: its Philae lander touched down on comet 67P in 2014.',
  },
  {
    key: 'messenger', name: 'MESSENGER', flags: [F('USA')], years: '2004–2015', ended: 2015, kind: 'Mercury orbiter',
    where: 'Ended at Mercury, 2015', target: 'Mercury', link: 'https://science.nasa.gov/mission/messenger/',
    note: 'The first spacecraft to orbit Mercury. In four years it mapped the whole planet and found ice in the shadows of its polar craters.',
  },
  {
    key: 'change2', name: "Chang'e 2", flags: [F('China')], years: '2010–2012', ended: 2012, kind: 'Moon orbiter and asteroid flyby',
    where: 'Flew past asteroid Toutatis, 2012', target: null, link: NSSDCA('2010-050A'),
    note: 'After mapping the Moon, China’s second lunar orbiter flew on into deep space and past asteroid Toutatis, China’s first visit to an asteroid.',
  },
  {
    key: 'hayabusa', name: 'Hayabusa', flags: [F('Japan')], years: '2003–2010', ended: 2010, kind: 'Asteroid sample return',
    where: 'Returned to Earth, 2010', target: null, link: NSSDCA('2003-019A'),
    note: 'The first mission to bring back pieces of an asteroid, Itokawa. Despite broken engines and lost contact, its capsule landed in Australia in 2010.',
  },
  {
    key: 'ulysses', name: 'Ulysses', flags: [F('Europe'), F('USA')], years: '1990–2009', ended: 2009, kind: 'Sun mission',
    where: 'Ended orbiting the Sun, 2009', target: 'sun', link: NSSDCA('1990-090B'),
    note: 'The first spacecraft to fly over the Sun’s poles. It used a flyby of Jupiter to tilt its orbit steeply out of the plane of the planets.',
  },
  {
    key: 'galileo', name: 'Galileo', flags: [F('USA')], years: '1989–2003', ended: 2003, kind: 'Jupiter orbiter and probe',
    where: 'Ended at Jupiter, 2003', target: 'Jupiter', link: 'https://science.nasa.gov/mission/galileo/',
    note: 'The first spacecraft to orbit Jupiter. It dropped a probe into Jupiter’s atmosphere and found signs of an ocean under Europa’s ice.',
  },
  {
    key: 'pioneer10', name: 'Pioneer 10', flags: [F('USA')], years: '1972–2003', ended: 2003, kind: 'Jupiter flyby',
    where: 'Last heard from in 2003', target: 'Jupiter', link: 'https://science.nasa.gov/mission/pioneer-10/',
    note: 'The first spacecraft to cross the asteroid belt and to visit Jupiter, in 1973. It is now leaving the solar system.',
  },
  {
    key: 'pioneer11', name: 'Pioneer 11', flags: [F('USA')], years: '1973–1995', ended: 1995, kind: 'Jupiter and Saturn flyby',
    where: 'Last heard from in 1995', target: 'Saturn', link: 'https://science.nasa.gov/mission/pioneer-11/',
    note: 'The first spacecraft to study Saturn up close, in 1979, after passing Jupiter. It is now leaving the solar system.',
  },
  {
    key: 'magellan', name: 'Magellan', flags: [F('USA')], years: '1989–1994', ended: 1994, kind: 'Venus orbiter',
    where: 'Ended at Venus, 1994', target: 'Venus', link: 'https://science.nasa.gov/mission/magellan/',
    note: 'Mapped almost all of Venus with radar, looking through the thick clouds to reveal volcanoes and lava plains.',
  },
  {
    key: 'giotto', name: 'Giotto', flags: [F('Europe')], years: '1985–1992', ended: 1992, kind: 'Comet flyby',
    where: "Flew past Halley's Comet, 1986", target: null, link: NSSDCA('1985-056A'),
    note: "Europe's first deep-space mission took the first close-up pictures of a comet's core, passing Halley's Comet at just 596 km.",
  },
  {
    key: 'mariner10', name: 'Mariner 10', flags: [F('USA')], years: '1973–1975', ended: 1975, kind: 'Venus and Mercury flyby',
    where: 'Flew past Mercury three times, 1974–75', target: 'Mercury', link: 'https://science.nasa.gov/mission/mariner-10/',
    note: 'The first spacecraft to visit Mercury and the first to use one planet’s gravity, Venus’s, to swing on to another.',
  },
  {
    key: 'venera7', name: 'Venera 7', flags: [F('Russia')], years: '1970', ended: 1970, kind: 'Venus lander',
    where: 'Landed on Venus, 1970', target: 'Venus', link: NSSDCA('1970-060A'),
    note: 'The Soviet Union’s Venera 7 was the first spacecraft to send data back from the surface of another planet.',
  },
];
