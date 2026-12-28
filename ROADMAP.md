# Space Race 2.0 – Roadmap

Rhythm: one larger update about every two weeks after launch. Dates are targets, not promises; each update goes through TestFlight and Apple review (usually one to three days).

## 1.0 – Launch (target: mid-November 2026)
- First build with EAS, TestFlight testing, App Store listing, review and release.

## 1.1 – Crewed missions (target: end of November 2026)
- In Space: third toggle "Spacecraft" with every crewed spacecraft in space (docked or free-flying), crew helmets, days in space.
- In Space: "Missions on board now" with progress bars, and "Next crewed launches".
- Maps, Moon: Apollo landing sites with timeline (Apollo 11–17), Artemis target region from live data, crewed flybys (Apollo 8, 10, 13).
- One common font for all numbers across the app.
- Live altitude for the ISS on the In Space header.

## 1.2 – Solar system (live since 18 December 2026)
- Maps: fourth tab "Solar" (Solar system) with live planet positions and active deep-space missions (Europa Clipper, Juice, BepiColombo, Psyche, Lucy, Tianwen-2, Parker, Solar Orbiter, Voyager 1 and 2).
- Spacecraft positions daily from NASA JPL Horizons via the nightly job; mission details as a hand-checked list.
- Moon and Mars: when an orbiter that is still in use is selected, a small dot marks it on the dashed orbit ring.
  - Each orbiter has its own place on the ring, so switching between them moves the dot around the planet.
  - Only the selected orbiter is shown; with nothing selected, or a past orbiter selected, the ring stays empty.
- Moon: when a crewed flight around the Moon is selected (Apollo 8, 10, 13, Artemis II), a small spacecraft is drawn on the ring around the Moon in the same way.
- In Space → Spacecraft: all visiting spacecraft, crewed and cargo.
  - Cargo spacecraft docked at the ISS and Tiangong are listed too (e.g. Cargo Dragon, Cygnus, Progress, HTV-X, Tianzhou), each marked "Crew" or "Cargo".
  - Spacecraft on their way: after launch and before docking, a flight is shown as "On the way to the ISS" (or Tiangong) with the time since launch, then switches to "Docked".
  - Data: Launch Library docking records for docked spacecraft; recent launches of known visiting vehicles for those still on the way.

## 1.2.1 – Solar system details (built, release planned for early January 2027)
- Planets: tapping a planet opens an info card (distance from the Sun, length of a year and a day, number of moons, a short fact, which countries have reached it), and the planets get their own list below the missions.
- Past missions: a new list of successful missions that have ended, newest first, e.g. Juno, Cassini–Huygens, Rosetta, Dawn, MESSENGER, Galileo, Hayabusa, Akatsuki, Chang'e 2, Magellan, Venera, Pioneer 10 and 11, Mariner 10.
  - Each with country flag, years, what it achieved and where it ended ("Ended at Saturn, 2017").
  - Selecting one marks the planet or body it explored on the map; there is no live position.
- Links: "Official site ↗" at the bottom of every mission and planet card (agency mission pages, NASA's NSSDCA archive for older missions), opening in the in-app browser.
- Lists show the first 10 missions, with a "Show more missions" button for the rest (as for the orbiters).
- The date of the NASA position update moves out of the overview card to its own line below the tiles ("Positions updated 19 December 2026"), as on the Race screen.

## 1.3 – Satellites and map zoom (target: mid-January 2027)
- Space Race: third metric "Satellites" (countries: active satellites per country; companies: SpaceX Starlink, Eutelsat OneWeb, Amazon Kuiper, Planet, Qianfan, Spire, Iridium, other companies).
- Space Race: Countries | Companies switch for the whole race (Milestones, Launches and Satellites).
  - Design: a quiet grey word with a swap symbol in the top-right corner ("Countries ⇄" / "Companies ⇄"); the title stays "Space Race"; the "… leads" line names the leading country or company.
  - Company milestones: hand-checked commercial firsts (e.g. Falcon 1 to orbit 2008, Dragon at the ISS 2012, first private crewed orbital flight 2020, first private spacewalk 2024, commercial Moon landings 2024 and 2025, Landspace's methane rocket to orbit 2023), each company with its home-country flag.
  - Company launches: launch counts per provider from Launch Library 2 via the nightly job.
- Maps, Earth: satellites layer with selected satellites at live positions (Hubble, weather, GPS, Galileo, BeiDou, GLONASS).
  - The three buttons below the Earth map become ISS | Tiangong | Satellites ("Both" is replaced).
  - Each button switches its layer on or off independently, so any combination can be shown.
  - While Satellites is on, the launch-site dots are hidden on the map.
  - Constellations shown as moving swarms of dots, one colour each: Starlink, OneWeb, GPS, Galileo, BeiDou (and GLONASS); speed and spread follow the real orbits.
  - Chips below the map switch each constellation on and off; tapping a chip opens a short info card with the real total (e.g. "about 9,000 Starlink satellites, 300 shown").
  - "How high they fly": a small side view on a logarithmic scale, from Starlink (~550 km) to the navigation systems (20,000+ km), with the ISS and the geostationary ring as landmarks.
  - Data: the nightly job picks a representative sample per constellation from CelesTrak (a few hundred Starlink, all navigation satellites); the phone calculates live positions as for the ISS. Dots are drawn as one layer for performance.
  - Below the map: Launch Sites sorted by number of launches (busiest first) and showing the top 5 by default, with a "Show more launch sites" button for the rest, followed by a new list of the most important satellites.
  - Launch counts per site come from Launch Library 2 via the nightly job, so the order stays current.
- History: satellites in orbit per country over time.
- Data: CelesTrak satellite catalogue and constellation groups via the nightly job.
- Maps: zoom.
  - Pinch to zoom up to about 3× and drag the zoomed map with one finger; double-tap zooms in at that spot; a "⤢ Reset" button appears while zoomed in.
  - Dots and labels keep their size while the map grows, so neighbours separate.
  - One-finger dragging only moves the map while zoomed in; otherwise the page scrolls as usual.
  - Second tap on a list row zooms in and centres on that place instead of only scrolling up; ISS and Tiangong stay followed as they move.
  - Solar map: an "Inner" toggle redraws Mercury to the asteroid belt with recalculated distances.
  - Earth, Moon and Mars images redrawn at higher resolution so they stay sharp when zoomed (Mars from scripts/make-mars-map.py; Earth and Moon recreated the same way).

## 1.4 – Links, astronaut Instagram and Time Machine playback (target: end of January 2027)
- Official website for every mission, lander, rover, orbiter, launch site and station (the Solar map already has them from 1.2.1):
  - shown as a "Official site ↗" link at the bottom of each info card and dropdown, opening in the in-app browser;
  - agency pages from NASA, ESA, CNSA, ISRO, JAXA and Roscosmos where they exist;
  - for Soviet-era and ended missions without their own page, NASA's spacecraft archive (NSSDCA) as the official fallback;
  - every link checked by hand before release, and checked again automatically by the nightly job.
- In Space: Instagram link for astronauts who have an official account.
  - Shown as "Instagram ↗" on the crew member's card, opening in the in-app browser, like the official links.
  - Handles come from Launch Library 2's astronaut social media links where listed (to be confirmed when building), so new crews get theirs automatically; no link where an astronaut has no account.
  - Covered by the privacy policy's "Links to other websites" section.
- History, Time Machine: play button next to the year.
  - Plays from the selected year to today (from 1957 if already at the end), about 0.4 seconds per year.
  - Bars and the milestone list update as it runs; tap again to pause; dragging the slider stops playback.
  - Respects the system "Reduce Motion" setting by moving in larger steps.

## 1.5 – Predictions via Manifold (target: February 2027)
- Space Race: a "Predictions" section showing community forecasts from Manifold Markets (play money only, no real-money stakes) for the big milestones of the race.
  - 5–10 markets created and maintained on Manifold by Space Race 2.0, e.g. next crewed Moon landing and by which country, Artemis III launch year, China's first crewed lunar landing before 2030, first humans on Mars, who launches most this year.
  - Each question shows the current probability, a small trend arrow and "Predict on Manifold ↗", opening in the in-app browser.
  - Resolution, accounts and scoring are handled by Manifold; the app only displays.
- Data and privacy:
  - The nightly job fetches the probabilities from Manifold's public API and writes them into the app's data file; the app never contacts Manifold itself, so users' IP addresses are not shared (privacy label stays "Data Not Collected").
  - The privacy policy's "Links to other websites" section covers the Manifold links.
- Rules:
  - Always called "Predictions" or "forecasts", never betting; no mention of buying Mana in the app.
  - Check the App Store age-rating questions when submitting.
- Test phase: after a few weeks, check how many people trade on the markets (Manifold shows traders per market). Strong interest → own moon-rock system (see Later ideas).

## Later ideas
- Own predictions with moon rocks (moved from 1.5, only if the Manifold test shows real interest):
  - Questions the app resolves from its own data; correct predictions earn moon rocks, long shots more than favourites; moon-rock counter at the top of Space Race.
  - Moon rocks unlock samples named after sample-return missions (Apollo 11, Luna 16, Chang'e 5, later a Mars sample).
  - No stakes and no purchases; everything stored on the phone, no account; a shared leaderboard would need accounts and a server.
- Solar system time slider: move planets and probes forward to their arrival dates (moved from 1.2).
- In Space: "Explore the station" for the ISS and Tiangong.
  - A schematic of each station with tappable modules: name, country, year added and purpose (ISS e.g. Zarya, Unity, Zvezda, Destiny, Columbus, Kibo, Cupola, Nauka; Tiangong: Tianhe, Wentian, Mengtian).
  - What the stations can do: labs, docking ports, robotic arms, airlocks, solar arrays.
  - Featured experiments: a hand-picked, regularly updated selection (e.g. from NASA's and ESA's public research databases), with the country running each one.
- Launches by company (SpaceX, Rocket Lab, Arianespace, CASC, …).
- Re-enable "Last 12 months" for milestones once there is real data for it.
- Android release on Google Play.
- Astronaut portraits and mission images (after checking image rights).
