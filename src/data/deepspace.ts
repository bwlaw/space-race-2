import type { Country } from '@/data/countries';

// Active missions beyond the Moon and Mars, checked by hand (December 2026).
// Positions come nightly from NASA JPL Horizons (scripts/update-deepspace.mjs);
// the keys must match the ones in that script.
export type Mission = {
  key: string;
  name: string;
  countries: Country[];
  year: number;
  kind: string;
  inUse: string;
  note: string;
  link: string;
};

export const MISSIONS: Mission[] = [
  {
    key: 'tianwen2',
    name: 'Tianwen-2',
    countries: ['China'],
    year: 2025,
    kind: 'Asteroid sample mission',
    inUse: "At asteroid Kamo'oalewa since July 2026",
    note: "China's first asteroid sample mission collected its first samples in December 2026. It drops them off at Earth in 2027 and then flies on to comet 311P.",
    link: 'https://www.cnsa.gov.cn/english/',
  },
  {
    key: 'hera',
    name: 'Hera',
    countries: ['Europe'],
    year: 2024,
    kind: 'Asteroid mission',
    inUse: 'At asteroid Didymos since November 2026',
    note: "Studies Didymos and its small moon Dimorphos, which NASA's DART spacecraft hit in 2022 to test whether an asteroid can be pushed off course.",
    link: 'https://www.esa.int/Space_Safety/Hera',
  },
  {
    key: 'europa-clipper',
    name: 'Europa Clipper',
    countries: ['USA'],
    year: 2024,
    kind: 'Jupiter mission',
    inUse: 'Arrives at Jupiter in April 2030',
    note: "Will fly past Jupiter's moon Europa about 50 times to find out whether the ocean under its ice could support life.",
    link: 'https://science.nasa.gov/mission/europa-clipper/',
  },
  {
    key: 'juice',
    name: 'Juice',
    countries: ['Europe'],
    year: 2023,
    kind: 'Jupiter mission',
    inUse: 'Arrives at Jupiter in July 2031',
    note: "ESA's Jupiter Icy Moons Explorer studies Ganymede, Callisto and Europa, and will be the first spacecraft to orbit another planet's moon, Ganymede.",
    link: 'https://www.esa.int/Science_Exploration/Space_Science/Juice',
  },
  {
    key: 'psyche',
    name: 'Psyche',
    countries: ['USA'],
    year: 2023,
    kind: 'Asteroid mission',
    inUse: 'Arrives at asteroid Psyche in 2029',
    note: 'Flew past Mars in May 2026 for a boost. The asteroid Psyche may be the exposed metal core of an early planet.',
    link: 'https://science.nasa.gov/mission/psyche/',
  },
  {
    key: 'lucy',
    name: 'Lucy',
    countries: ['USA'],
    year: 2021,
    kind: 'Asteroid mission',
    inUse: "Reaches Jupiter's Trojan asteroids in 2027",
    note: 'The first visit to the Trojans, two swarms of asteroids that share Jupiter’s orbit. Lucy flies past eight asteroids in total.',
    link: 'https://science.nasa.gov/mission/lucy/',
  },
  {
    key: 'bepicolombo',
    name: 'BepiColombo',
    countries: ['Europe', 'Japan'],
    year: 2018,
    kind: 'Mercury mission',
    inUse: 'In orbit around Mercury since November 2026',
    note: 'Two orbiters from ESA and JAXA travelled together for eight years and have now separated. Their science work starts in 2027.',
    link: 'https://www.esa.int/Science_Exploration/Space_Science/BepiColombo',
  },
  {
    key: 'parker',
    name: 'Parker Solar Probe',
    countries: ['USA'],
    year: 2018,
    kind: 'Sun mission',
    inUse: 'Orbiting the Sun',
    note: "The fastest object ever built. It dips to 6.1 million km from the Sun's surface, flying right through its outer atmosphere, the corona.",
    link: 'https://science.nasa.gov/mission/parker-solar-probe/',
  },
  {
    key: 'solar-orbiter',
    name: 'Solar Orbiter',
    countries: ['Europe'],
    year: 2020,
    kind: 'Sun mission',
    inUse: 'Orbiting the Sun',
    note: "Takes the closest pictures of the Sun and was the first to see its poles, tilting its orbit with each flyby of Venus.",
    link: 'https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter',
  },
  {
    key: 'osiris-apex',
    name: 'OSIRIS-APEX',
    countries: ['USA'],
    year: 2016,
    kind: 'Asteroid mission',
    inUse: 'Arrives at asteroid Apophis in 2029',
    note: 'As OSIRIS-REx it brought samples of asteroid Bennu to Earth in 2023. It will meet Apophis just after it passes very close to Earth in April 2029.',
    link: 'https://science.nasa.gov/mission/osiris-apex/',
  },
  {
    key: 'hayabusa2',
    name: 'Hayabusa2',
    countries: ['Japan'],
    year: 2014,
    kind: 'Asteroid mission',
    inUse: 'Reaches asteroid 1998 KY26 in 2031',
    note: 'Brought samples of asteroid Ryugu to Earth in 2020 and flew past asteroid 2001 CC21 in July 2026. Its last target is a tiny asteroid that spins once every ten minutes.',
    link: 'https://www.isas.jaxa.jp/en/missions/spacecraft/current/hayabusa2.html',
  },
  {
    key: 'new-horizons',
    name: 'New Horizons',
    countries: ['USA'],
    year: 2006,
    kind: 'Kuiper Belt mission',
    inUse: 'In the Kuiper Belt, beyond Pluto',
    note: 'Flew past Pluto in 2015 and Arrokoth in 2019. In June 2026 it woke up from its longest hibernation, still in good health.',
    link: 'https://science.nasa.gov/mission/new-horizons/',
  },
  {
    key: 'voyager2',
    name: 'Voyager 2',
    countries: ['USA'],
    year: 1977,
    kind: 'Interstellar mission',
    inUse: 'In interstellar space since 2018',
    note: 'The only spacecraft to have visited Uranus and Neptune. It still sends data from beyond the bubble of the solar wind.',
    link: 'https://science.nasa.gov/mission/voyager/mission-overview/',
  },
  {
    key: 'voyager1',
    name: 'Voyager 1',
    countries: ['USA'],
    year: 1977,
    kind: 'Interstellar mission',
    inUse: 'In interstellar space since 2012',
    note: 'The farthest human-made object, and since November 2026 one light-day from Earth. It flew past Jupiter and Saturn and took the Pale Blue Dot picture in 1990.',
    link: 'https://science.nasa.gov/mission/voyager/mission-overview/',
  },
];

export const SOLAR_INFO = {
  name: 'Solar system',
  kind: 'Planets today and active missions',
  note: 'Distances from the Sun are compressed so that all eight planets fit. Missions farther out than Neptune are marked at the edge. Tap a planet or a mission to learn more.',
};
