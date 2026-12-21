import type { Country } from './countries';

export type Body = 'Earth' | 'Moon' | 'Mars';

export type Place = {
  name: string;
  /** Null for sites outside the six race countries; then `code` names the country. */
  country: Country | null;
  code?: string;
  lon: number;
  lat: number;
  /** Label offset from the dot, in map units (350 × 240). */
  dx: number;
  dy: number;
  anchor: 'start' | 'middle' | 'end';
  /** Short text on the right of the list row. */
  sub: string;
  kind: string;
  inUse: string;
  note: string;
  /** Year used for sorting landers and rovers, newest first. */
  year: number;
  /** False: only a dot on the map, the name shows when selected. */
  label?: boolean;
  /** A landing with people on board (drawn as a white dot with an orange ring). */
  crewed?: boolean;
  /** Crew of a crewed landing: who walked on the Moon and who stayed in orbit. */
  crew?: { surface: string[]; orbit: string[] };
};

export const PLACES: Record<Body, Place[]> = {
  Earth: [
    { name: 'Vandenberg', country: 'USA', lon: -120.6, lat: 34.6, dx: -8, dy: -4, anchor: 'end', sub: 'since 1959', kind: 'Launch site, California', inUse: 'In use since 1959, by SpaceX since 2013', note: 'California’s spaceport for polar orbits. SpaceX launches Falcon 9 rockets from here several times a month. Its rockets head south over the Pacific.', year: 1959 },
    { name: 'Starbase', country: 'USA', lon: -97.15, lat: 25.99, dx: 0, dy: 15, anchor: 'middle', sub: 'since 2019', kind: 'Launch site, Texas', inUse: 'In use since 2019', note: 'SpaceX’s Starship base on the Gulf Coast, home of the largest rocket ever flown. Boosters return here to be caught by the launch tower.', year: 2019 },
    { name: 'Cape Canaveral', country: 'USA', lon: -80.6, lat: 28.5, dx: 8, dy: 6, anchor: 'start', sub: 'since 1958', kind: 'Launch site, Florida', inUse: 'In use since 1958', note: 'Explorer 1, Apollo 11 and today’s crewed flights to the ISS all left from here. Today it is the busiest spaceport in the world.', year: 1958 },
    { name: 'Kourou', country: 'Europe', lon: -52.8, lat: 5.2, dx: 9, dy: 4, anchor: 'start', sub: 'since 1970', kind: 'Launch site, French Guiana', inUse: 'In use since 1970', note: 'Europe’s spaceport close to the equator, home of Ariane 6. Being near the equator gives rockets an extra boost from Earth’s rotation.', year: 1970 },
    { name: 'Baikonur', country: 'Russia', lon: 63.3, lat: 45.9, dx: -8, dy: 6, anchor: 'end', sub: 'since 1957', kind: 'Launch site, Kazakhstan', inUse: 'In use since 1957', note: 'Sputnik and Yuri Gagarin launched from here; Soyuz crews still do. Russia leases the site from Kazakhstan.', year: 1957 },
    { name: 'Sriharikota', country: 'India', lon: 80.2, lat: 13.7, dx: -9, dy: 4, anchor: 'end', sub: 'since 1979', kind: 'Launch site, India', inUse: 'In use since 1979', note: 'India’s spaceport, where the Chandrayaan Moon missions began. It sits on an island off India’s east coast.', year: 1979 },
    { name: 'Wenchang', country: 'China', lon: 110.9, lat: 19.6, dx: 8, dy: 13, anchor: 'start', sub: 'since 2016', kind: 'Launch site, Hainan island', inUse: 'In use since 2016', note: 'China’s newest site for heavy rockets and the Tiangong station modules. Its southern location lets rockets carry heavier loads.', year: 2016 },
    { name: 'Mahia', country: null, code: 'NZL', lon: 177.87, lat: -39.26, dx: -9, dy: 4, anchor: 'end', sub: 'since 2017', kind: 'Launch site, New Zealand', inUse: 'In use since 2017', note: 'Rocket Lab’s private spaceport, where its Electron rockets lift off. It was the first private site to host an orbital launch attempt.', year: 2017 },
    { name: 'Jiuquan', country: 'China', lon: 100.3, lat: 41.0, dx: -2, dy: -12, anchor: 'end', sub: 'since 1970', kind: 'Launch site, Gobi Desert', inUse: 'In use since 1970', note: 'China’s first satellite and every crewed Shenzhou flight lifted off from here. It lies in the Gobi Desert, far from any coast.', year: 1970 },
    { name: 'Xichang', country: 'China', lon: 102.0, lat: 28.2, dx: 0, dy: 14, anchor: 'middle', sub: 'since 1984', kind: 'Launch site, Sichuan', inUse: 'In use since 1984', note: 'Launched China’s Chang’e Moon missions up to Chang’e 4. It is also China’s main site for navigation satellites.', year: 1984, label: false },
    { name: 'Taiyuan', country: 'China', lon: 111.6, lat: 38.8, dx: 8, dy: 4, anchor: 'start', sub: 'since 1988', kind: 'Launch site, Shanxi', inUse: 'In use since 1988', note: 'China’s site for weather and Earth observation satellites in polar orbits. It lies in the mountains of northern China.', year: 1988, label: false },
    { name: 'Plesetsk', country: 'Russia', lon: 40.6, lat: 62.9, dx: 0, dy: -9, anchor: 'middle', sub: 'since 1966', kind: 'Launch site, northern Russia', inUse: 'In use since 1966', note: 'Russia’s military spaceport, once the busiest launch site in the world. Its far northern location suits polar orbits.', year: 1966 },
    { name: 'Vostochny', country: 'Russia', lon: 128.3, lat: 51.9, dx: 8, dy: -6, anchor: 'start', sub: 'since 2016', kind: 'Launch site, Russian Far East', inUse: 'In use since 2016', note: 'Russia’s newest spaceport, built so it can launch from its own soil instead of Baikonur. Russia’s Luna 25 Moon mission left from here in 2023.', year: 2016, label: false },
    { name: 'Wallops', country: 'USA', lon: -75.5, lat: 37.9, dx: 8, dy: -6, anchor: 'start', sub: 'since 1961', kind: 'Launch site, Virginia', inUse: 'In use since 1961', note: 'NASA’s site on the Atlantic coast, used today by Northrop Grumman and Rocket Lab. Rockets have been launched here since 1945.', year: 1961, label: false },
    { name: 'Uchinoura', country: 'Japan', lon: 131.1, lat: 31.25, dx: 8, dy: 4, anchor: 'start', sub: 'since 1970', kind: 'Launch site, Kagoshima', inUse: 'In use since 1970', note: 'Japan’s first satellite, Ohsumi, launched here. Today it hosts Epsilon science missions. It sits on a hilltop overlooking the Pacific.', year: 1970, label: false },
    { name: 'Tanegashima', country: 'Japan', lon: 131, lat: 30.4, dx: 8, dy: 10, anchor: 'start', sub: 'since 1975', kind: 'Launch site, Japan', inUse: 'In use since 1975', note: 'Japan’s main spaceport, where H3 rockets lift off. It is often called the most beautiful launch site in the world.', year: 1975 },
  ],
  Moon: [
    { name: 'Apollo 12', country: 'USA', lon: -23.4, lat: -3.0, dx: -9, dy: 4, anchor: 'end', sub: '1969', kind: 'Crewed landing', inUse: 'On the surface 19–21 November 1969', note: 'Landed right next to the robotic Surveyor 3 probe, and the crew brought parts of it back to Earth.', year: 1969, label: false, crewed: true, crew: { surface: ['Pete Conrad', 'Alan Bean'], orbit: ['Richard Gordon'] } },
    { name: 'Apollo 14', country: 'USA', lon: -17.5, lat: -3.6, dx: 9, dy: 9, anchor: 'start', sub: '1971', kind: 'Crewed landing', inUse: 'On the surface 5–6 February 1971', note: 'Alan Shepard, the first American in space, hit two golf balls on the Moon.', year: 1971, label: false, crewed: true, crew: { surface: ['Alan Shepard', 'Edgar Mitchell'], orbit: ['Stuart Roosa'] } },
    { name: 'Apollo 15', country: 'USA', lon: 3.6, lat: 26.1, dx: 0, dy: -10, anchor: 'middle', sub: '1971', kind: 'Crewed landing', inUse: 'On the surface 30 July – 2 August 1971', note: 'The first mission with the Lunar Roving Vehicle. The crew drove almost 28 km near the Hadley Rille.', year: 1971, label: false, crewed: true, crew: { surface: ['David Scott', 'James Irwin'], orbit: ['Alfred Worden'] } },
    { name: 'Apollo 16', country: 'USA', lon: 15.5, lat: -9.0, dx: -9, dy: 4, anchor: 'end', sub: '1972', kind: 'Crewed landing', inUse: 'On the surface 21–24 April 1972', note: 'The first landing in the lunar highlands, where the crew spent almost three days.', year: 1972, label: false, crewed: true, crew: { surface: ['John Young', 'Charles Duke'], orbit: ['Ken Mattingly'] } },
    { name: 'Apollo 17', country: 'USA', lon: 30.8, lat: 20.2, dx: 9, dy: -4, anchor: 'start', sub: '1972', kind: 'Crewed landing', inUse: 'On the surface 11–14 December 1972', note: 'The last crewed landing so far. Eugene Cernan was the last person to walk on the Moon.', year: 1972, label: false, crewed: true, crew: { surface: ['Eugene Cernan', 'Harrison Schmitt'], orbit: ['Ronald Evans'] } },
    { name: 'Apollo 11', country: 'USA', lon: 23.5, lat: 0.7, dx: 9, dy: -2, anchor: 'start', sub: '1969', kind: 'Crewed lander', inUse: 'On the surface 20–21 July 1969', note: 'First humans on the Moon, in the Sea of Tranquillity. Neil Armstrong and Buzz Aldrin walked on the surface for about two and a half hours.', year: 1969 , crewed: true, crew: { surface: ['Neil Armstrong', 'Buzz Aldrin'], orbit: ['Michael Collins'] } },
    { name: 'Chang’e 5', country: 'China', lon: -51.9, lat: 43.1, dx: 0, dy: -10, anchor: 'middle', sub: '2020', kind: 'Lander and sample return', inUse: 'In use 1–3 December 2020', note: 'Brought fresh Moon samples to Earth from the Ocean of Storms. Its 1.7 kg of rock and soil were the first lunar samples since 1976.', year: 2020 },
    { name: 'SLIM', country: 'Japan', lon: 25.2, lat: -13.3, dx: 9, dy: 9, anchor: 'start', sub: '2024', kind: 'Lander', inUse: 'In use January–August 2024', note: 'Japan’s precision lander touched down within about 100 m of its target. It ended up upside down but still sent images and survived several lunar nights.', year: 2024 },
    { name: 'Chandrayaan-3', country: 'India', lon: 32.3, lat: -69.4, dx: 9, dy: 4, anchor: 'start', sub: '2023', kind: 'Lander and rover', inUse: 'In use August–September 2023', note: 'Vikram and the Pragyan rover landed near the lunar south pole. Pragyan drove about 100 m and detected sulphur in the lunar soil.', year: 2023 },
    { name: 'Chang’e 4', country: 'China', lon: 177.6, lat: -45.4, dx: -9, dy: 4, anchor: 'end', sub: '2019', kind: 'Lander and rover', inUse: 'In use since January 2019', note: 'First landing on the far side, in Von Kármán crater. Its Yutu-2 rover has driven well over a kilometre.', year: 2019 },
  ],
  Mars: [
    { name: 'Mars 3', country: 'Russia', lon: -158, lat: -45, dx: 9, dy: 4, anchor: 'start', sub: '1971', kind: 'Lander', inUse: 'In use December 1971, for about 20 seconds', note: 'The first spacecraft to land softly on Mars. It began sending a picture, then fell silent after about 20 seconds, probably because of a dust storm.', year: 1971 },
    { name: 'Viking 2', country: 'USA', lon: -134.3, lat: 48.0, dx: -9, dy: 4, anchor: 'end', sub: '1976', kind: 'Lander', inUse: 'In use 1976–1980', note: 'Landed on Utopia Planitia, far north of Viking 1, and photographed frost on the ground during the Martian winter.', year: 1976 },
    { name: 'Mars Pathfinder', country: 'USA', lon: -33.2, lat: 19.1, dx: 9, dy: 6, anchor: 'start', sub: '1997', kind: 'Lander and rover', inUse: 'In use July–September 1997', note: 'Bounced down on airbags in Ares Vallis and released Sojourner, the first rover to drive on Mars.', year: 1997, label: false },
    { name: 'Spirit', country: 'USA', lon: 175.5, lat: -14.6, dx: -9, dy: 7, anchor: 'end', sub: '2004', kind: 'Rover', inUse: 'In use 2004–2010', note: 'Opportunity’s twin explored Gusev crater and found signs of ancient hot springs. It got stuck in soft sand in 2009.', year: 2004 },
    { name: 'Phoenix', country: 'USA', lon: -125.7, lat: 68.2, dx: 9, dy: 4, anchor: 'start', sub: '2008', kind: 'Lander', inUse: 'In use May–November 2008', note: 'Landed on the Arctic plains near the north pole and dug down to water ice just below the surface.', year: 2008 },
    { name: 'InSight', country: 'USA', lon: 135.6, lat: 4.5, dx: -9, dy: -5, anchor: 'end', sub: '2018', kind: 'Lander', inUse: 'In use 2018–2022', note: 'Listened to the inside of Mars from Elysium Planitia. It recorded more than 1,300 marsquakes and measured the size of the planet’s core.', year: 2018 },
    { name: 'Viking 1', country: 'USA', lon: -48, lat: 22.3, dx: -9, dy: 4, anchor: 'end', sub: '1976', kind: 'Lander', inUse: 'In use 1976–1982', note: 'First successful US landing on Mars, in Chryse Planitia. It took the first clear photos from the surface of Mars.', year: 1976 },
    { name: 'Opportunity', country: 'USA', lon: -5.5, lat: -1.9, dx: -9, dy: 4, anchor: 'end', sub: '2004', kind: 'Rover', inUse: 'In use 2004–2018', note: 'Drove across Meridiani Planum for more than 14 years. Its 45 km are still the record for driving on another world.', year: 2004 },
    { name: 'Perseverance', country: 'USA', lon: 77.5, lat: 18.4, dx: -9, dy: -4, anchor: 'end', sub: '2021', kind: 'Rover', inUse: 'In use since 2021', note: 'Collecting rock samples in Jezero crater, an ancient lake bed. It brought Ingenuity, the first helicopter to fly on another planet.', year: 2021 },
    { name: 'Zhurong', country: 'China', lon: 109.9, lat: 25.1, dx: 9, dy: -2, anchor: 'start', sub: '2021', kind: 'Rover', inUse: 'In use 2021–2022', note: 'China’s first Mars rover, exploring Utopia Planitia. It drove almost 2 km before going into hibernation in 2022.', year: 2021 },
    { name: 'Curiosity', country: 'USA', lon: 137.4, lat: -4.6, dx: -9, dy: 4, anchor: 'end', sub: '2012', kind: 'Rover', inUse: 'In use since 2012', note: 'Climbing Mount Sharp inside Gale crater. It showed that Mars once had conditions that could have supported microbes.', year: 2012 },
  ],
};

export const BODY_STATS: Record<Body | 'ISS' | 'Tiangong' | 'Both', { label: string; value: string; unit: string }[]> = {
  ISS: [{ label: 'ISS speed', value: '~28,000', unit: 'km/h' }, { label: 'Altitude', value: '~400', unit: 'km' }, { label: 'Orbit tilt', value: '51.6°', unit: 'to equator' }],
  Tiangong: [{ label: 'Tiangong speed', value: '~28,000', unit: 'km/h' }, { label: 'Altitude', value: '~390', unit: 'km' }, { label: 'Orbit tilt', value: '41.5°', unit: 'to equator' }],
  Both: [{ label: 'ISS altitude', value: '~400', unit: 'km' }, { label: 'Tiangong', value: '~390', unit: 'km' }, { label: 'One orbit', value: '~92', unit: 'minutes each' }],
  Earth: [],
  Moon: [{ label: 'Distance', value: '~384,000', unit: 'km' }, { label: 'Travel time', value: '~3', unit: 'days' }, { label: 'Sites shown', value: '10', unit: 'landings' }],
  Mars: [{ label: 'Distance', value: '55–400', unit: 'million km' }, { label: 'Travel time', value: '7–9', unit: 'months' }, { label: 'Sites shown', value: '11', unit: 'landings' }],
};

export type InfoCard = { name: string; countries: Country[]; codes?: string[]; kind: string; inUse: string; note: string };

export const STATIONS: Record<'ISS' | 'Tiangong', InfoCard> = {
  ISS: {
    name: 'International Space Station',
    countries: ['USA', 'Russia', 'Europe', 'Japan'],
    codes: ['CAN'],
    kind: 'Space station, about 400 km up',
    inUse: 'In orbit since 1998, crewed since 2000',
    note: 'Built by the USA, Russia, Europe, Japan and Canada. It circles Earth about 16 times a day and has been crewed nonstop since November 2000.',
  },
  Tiangong: {
    name: 'Tiangong',
    countries: ['China'],
    kind: 'Space station, about 390 km up',
    inUse: 'In orbit since 2021',
    note: 'China’s own station with three modules. Crews of three arrive on Shenzhou spacecraft, and like the ISS it circles Earth about 16 times a day.',
  },
};

/** Shown when nothing is selected on the Moon or Mars map. */
export const BODY_INFO: Record<'Moon' | 'Mars', InfoCard> = {
  Moon: {
    name: 'Moon',
    countries: ['USA', 'Russia', 'China', 'India', 'Japan'],
    kind: '',
    inUse: '12 people walked on the Moon between 1969 and 1972',
    note: 'The USA, the Soviet Union, China, India and Japan have all landed softly on the Moon. China was the first to land on its far side, in 2019.',
  },
  Mars: {
    name: 'Mars',
    countries: ['USA', 'China'],
    kind: '',
    inUse: 'Rovers have driven on Mars since 1997',
    note: 'Only the USA and China have landed working rovers on Mars. Orbiters from the USA, the Soviet Union, Europe, India, China and the United Arab Emirates have circled it.',
  },
};

/** Spacecraft orbiting Mars today, plus the historic firsts. */
export const MARS_ORBITERS: (InfoCard & { key: string; country: Country | null; code?: string; sub: string; year: number; angle: number })[] = [
  { key: 'orb-odyssey', name: '2001 Mars Odyssey', country: 'USA', countries: ['USA'], sub: '2001', year: 2001, angle: 10, kind: 'Orbiter', inUse: 'In orbit since 2001', note: 'The longest-serving spacecraft at Mars, mapping minerals and water ice.' },
  { key: 'orb-express', name: 'Mars Express', country: 'Europe', countries: ['Europe'], sub: '2003', year: 2003, angle: 55, kind: 'Orbiter', inUse: 'In orbit since 2003', note: 'Europe’s first mission to Mars, mapping the planet in 3D.' },
  { key: 'orb-mro', name: 'Mars Reconnaissance Orbiter', country: 'USA', countries: ['USA'], sub: '2006', year: 2006, angle: 100, kind: 'Orbiter', inUse: 'In orbit since 2006', note: 'Its high-resolution camera scouts landing sites and it relays data from rovers.' },
  { key: 'orb-maven', name: 'MAVEN', country: 'USA', countries: ['USA'], sub: '2014', year: 2014, angle: 145, kind: 'Orbiter', inUse: 'In orbit since 2014', note: 'Studies how Mars lost most of its atmosphere to space.' },
  { key: 'orb-mom', name: 'Mangalyaan', country: 'India', countries: ['India'], sub: '2014', year: 2014, angle: 190, kind: 'Orbiter', inUse: 'In orbit 2014–2022', note: 'India’s first Mars mission, and the first to reach Mars orbit on a country’s first attempt.' },
  { key: 'orb-tgo', name: 'ExoMars Trace Gas Orbiter', country: 'Europe', countries: ['Europe'], sub: '2016', year: 2016, angle: 235, kind: 'Orbiter', inUse: 'In orbit since 2016', note: 'Sniffs out trace gases such as methane and relays data from rovers.' },
  { key: 'orb-hope', name: 'Hope', country: null, code: 'ARE', countries: [], codes: ['ARE'], sub: '2021', year: 2021, angle: 280, kind: 'Orbiter', inUse: 'In orbit since 2021', note: 'The United Arab Emirates’ weather satellite for the Martian atmosphere.' },
  { key: 'orb-tianwen', name: 'Tianwen-1', country: 'China', countries: ['China'], sub: '2021', year: 2021, angle: 325, kind: 'Orbiter', inUse: 'In orbit since 2021', note: 'Delivered the Zhurong rover and maps Mars from orbit.' },
  { key: 'orb-mgs', name: 'Mars Global Surveyor', country: 'USA', countries: ['USA'], sub: '1997', year: 1997, angle: 0, kind: 'Orbiter', inUse: 'In orbit 1997–2006', note: 'Mapped Mars in detail for nearly a decade and spotted gullies that may have been carved by water.' },
  { key: 'orb-viking1', name: 'Viking 1 orbiter', country: 'USA', countries: ['USA'], sub: '1976', year: 1976, angle: 0, kind: 'Orbiter', inUse: 'In orbit 1976–1980', note: 'Photographed the planet and relayed data from the Viking 1 lander, the first successful US landing on Mars.' },
  { key: 'orb-mars3', name: 'Mars 3 orbiter', country: 'Russia', countries: ['Russia'], sub: '1971', year: 1971, angle: 0, kind: 'Orbiter', inUse: 'In orbit 1971–1972', note: 'The Soviet orbiter that also delivered the first lander to touch down softly on Mars.' },
  { key: 'orb-mariner9', name: 'Mariner 9', country: 'USA', countries: ['USA'], sub: '1971', year: 1971, angle: 0, kind: 'Orbiter', inUse: 'In orbit 1971–1972', note: 'The first spacecraft to orbit another planet. It waited out a planet-wide dust storm, then mapped most of Mars.' },
];

/** Spacecraft that orbit or have orbited the Moon: the active ones and the historic firsts. */
export const MOON_ORBITERS: typeof MARS_ORBITERS = [
  { key: 'moon-queqiao2', name: 'Queqiao-2', country: 'China', countries: ['China'], sub: '2024', year: 2024, angle: 300, kind: 'Relay orbiter', inUse: 'In orbit since 2024', note: 'Relays signals between Earth and landers on the Moon’s far side, which can never see Earth directly.' },
  { key: 'moon-danuri', name: 'Danuri', country: null, code: 'KOR', countries: [], codes: ['KOR'], sub: '2022', year: 2022, angle: 30, kind: 'Orbiter', inUse: 'In orbit since 2022', note: 'South Korea’s first Moon mission, mapping the surface and searching for ice near the poles.' },
  { key: 'moon-chandrayaan2', name: 'Chandrayaan-2 orbiter', country: 'India', countries: ['India'], sub: '2019', year: 2019, angle: 125, kind: 'Orbiter', inUse: 'In orbit since 2019', note: 'Still mapping the Moon after its lander, Vikram, was lost during its landing attempt.' },
  { key: 'moon-artemis', name: 'ARTEMIS P1 and P2', country: 'USA', countries: ['USA'], sub: '2011', year: 2011, angle: 215, kind: 'Two orbiters', inUse: 'In orbit since 2011', note: 'Two probes moved from an Earth mission to the Moon, where they study the space environment around it.' },
  { key: 'moon-grail', name: 'GRAIL (Ebb and Flow)', country: 'USA', countries: ['USA'], sub: '2012', year: 2012, angle: 0, kind: 'Two orbiters', inUse: 'In orbit 2012', note: 'Twin spacecraft flew in formation to map the Moon’s gravity in record detail, then were steered into a mountain near the north pole.' },
  { key: 'moon-lro', name: 'Lunar Reconnaissance Orbiter', country: 'USA', countries: ['USA'], sub: '2009', year: 2009, angle: 70, kind: 'Orbiter', inUse: 'In orbit since 2009', note: 'Maps the Moon in fine detail and has photographed the Apollo landing sites from orbit.' },
  { key: 'moon-chandrayaan1', name: 'Chandrayaan-1', country: 'India', countries: ['India'], sub: '2008', year: 2008, angle: 0, kind: 'Orbiter', inUse: 'In orbit 2008–2009', note: 'India’s first Moon mission, which helped discover water molecules on the lunar surface.' },
  { key: 'moon-change1', name: 'Chang’e 1', country: 'China', countries: ['China'], sub: '2007', year: 2007, angle: 0, kind: 'Orbiter', inUse: 'In orbit 2007–2009', note: 'China’s first Moon mission, which produced a complete map of the lunar surface.' },
  { key: 'moon-kaguya', name: 'Kaguya', country: 'Japan', countries: ['Japan'], sub: '2007', year: 2007, angle: 0, kind: 'Orbiter', inUse: 'In orbit 2007–2009', note: 'Japan’s large lunar orbiter, which filmed Earth rising over the Moon in high definition.' },
  { key: 'moon-smart1', name: 'SMART-1', country: 'Europe', countries: ['Europe'], sub: '2004', year: 2004, angle: 0, kind: 'Orbiter', inUse: 'In orbit 2004–2006', note: 'Europe’s first Moon mission, which reached the Moon with an ion engine.' },
  { key: 'moon-lunarorbiter1', name: 'Lunar Orbiter 1', country: 'USA', countries: ['USA'], sub: '1966', year: 1966, angle: 0, kind: 'Orbiter', inUse: 'In orbit 1966', note: 'The first of five US orbiters that photographed the Moon to find safe landing sites for Apollo.' },
  { key: 'moon-luna10', name: 'Luna 10', country: 'Russia', countries: ['Russia'], sub: '1966', year: 1966, angle: 0, kind: 'Orbiter', inUse: 'In orbit 1966', note: 'The first spacecraft ever to orbit the Moon, launched by the Soviet Union.' },
];

/** Crewed missions that flew around the Moon without landing. */
export const MOON_FLYBYS: ((typeof MARS_ORBITERS)[number] & { crew?: string[] })[] = [
  { key: 'flyby-artemis2', name: 'Artemis II', country: 'USA', countries: ['USA'], codes: ['CAN'], sub: '2026', year: 2026, angle: 20, kind: 'Crewed flyby', inUse: 'April 2026', note: 'The first crewed flight beyond Earth orbit since Apollo 17: four astronauts flew around the Moon on NASA’s Orion spacecraft.', crew: ['Reid Wiseman', 'Victor Glover', 'Christina Koch', 'Jeremy Hansen'] },
  { key: 'flyby-apollo13', name: 'Apollo 13', country: 'USA', countries: ['USA'], sub: '1970', year: 1970, angle: 335, kind: 'Crewed flyby', inUse: 'April 1970', note: 'An explosion on the way out cancelled the landing. The crew looped around the Moon and set a record at the time for the farthest humans have travelled from Earth.', crew: ['Jim Lovell', 'Jack Swigert', 'Fred Haise'] },
  { key: 'flyby-apollo10', name: 'Apollo 10', country: 'USA', countries: ['USA'], sub: '1969', year: 1969, angle: 160, kind: 'Crewed flight in lunar orbit', inUse: 'May 1969', note: 'The dress rehearsal for the landing: the lunar module flew down to about 15 km above the surface.', crew: ['Thomas Stafford', 'John Young', 'Eugene Cernan'] },
  { key: 'flyby-apollo8', name: 'Apollo 8', country: 'USA', countries: ['USA'], sub: '1968', year: 1968, angle: 200, kind: 'Crewed flight in lunar orbit', inUse: 'December 1968', note: 'The first humans to orbit the Moon, who photographed Earth rising over the lunar horizon.', crew: ['Frank Borman', 'Jim Lovell', 'William Anders'] },
];

/** The region near the south pole planned for NASA's next crewed landings. */
export const ARTEMIS_REGION = {
  key: 'artemis',
  name: 'Artemis IV',
  kind: 'Planned crewed landing',
  inUse: 'Targeted for 2028',
  note: 'NASA plans to land two astronauts near the lunar south pole for about a week, where ice may be hidden in craters that never see sunlight.',
};
