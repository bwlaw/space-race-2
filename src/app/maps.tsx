import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { Flag } from '@/components/flag';
import { Chevron, Section } from '@/components/section';
import type { Country } from '@/data/countries';
import { LivePill, Screen } from '@/components/screen';
import { Segmented } from '@/components/toggles';
import { C, F } from '@/constants/theme';
import { ARTEMIS_REGION, BODY_INFO, BODY_STATS, MARS_ORBITERS, MOON_FLYBYS, MOON_ORBITERS, PLACES, type Body } from '@/data/places';
import { GENERAL_FACTS, SITE_FACTS, siteFor } from '@/data/site-facts';
import { parseAllLaunches, relative, UPCOMING_URL } from '@/lib/ll2';
import { MAP_H, MAP_W, ORBITS, project, stationAt, trackPath } from '@/lib/maps';
import { HOUR, MINUTE, useRemote } from '@/lib/remote';
import { dateTime } from '@/lib/time';
import { fixAt, groundTrack, parseTle, satrecFrom, TLE_URLS } from '@/lib/stations';

type Orbit = 'None' | 'ISS' | 'Tiangong' | 'Both';

const MAP_IMAGES: Record<Body, number> = {
  Earth: require('@/assets/images/scenes/earth.png'),
  Moon: require('@/assets/images/scenes/moon.png'),
  Mars: require('@/assets/images/scenes/mars.png'),
};

const ISS_TRACK = trackPath(ORBITS.ISS.inclination, ORBITS.ISS.offset);
const TG_TRACK = trackPath(ORBITS.Tiangong.inclination, ORBITS.Tiangong.offset);

function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

const toPath = (segments: [number, number][][]) =>
  segments
    .map((seg) => seg.map(([lon, lat], i) => { const [x, y] = project(lon, lat); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(''))
    .join('');

type ItemProps = {
  on: boolean;
  onPress: () => void;
  name: string;
  sub: string;
  country: Country | null;
  code?: string;
  dot: 'orange' | 'mars' | 'sky' | 'crewed';
  helmets?: number;
  crew?: string;
  accent: string;
  kind: string;
  inUse: string;
  note: string;
};

function MiniHelmet() {
  return (
    <Svg width={15} height={15} viewBox="0 0 40 40">
      <Circle cx={20} cy={18} r={15} fill="#E9EEF7" />
      <Path d="M9 17 C9 10 31 10 31 17 C31 24 26 27 20 27 C14 27 9 24 9 17 Z" fill="#1C5BB0" />
      <Path d="M13 14 C15 12 19 11 22 12" stroke={C.skySoft} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Rect x={11} y={31} width={18} height={6} rx={3} fill="#B9C6DC" />
    </Svg>
  );
}

function ItemRow({ on, onPress, name, sub, country, code, dot, accent, kind, inUse, note, helmets = 0, crew }: ItemProps) {
  const dotStyle =
    dot === 'mars'
      ? { backgroundColor: C.text, borderWidth: 2.5, borderColor: C.sky }
      : dot === 'sky'
        ? { backgroundColor: C.sky, borderWidth: 1.5, borderColor: C.text }
        : dot === 'crewed'
          ? { backgroundColor: C.text, borderWidth: 2.5, borderColor: C.orange }
          : { backgroundColor: C.orange };
  const tint = accent === C.sky ? 'rgba(90,176,255,0.12)' : 'rgba(255,159,67,0.12)';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: on }} style={[styles.item, on && { borderColor: accent, backgroundColor: tint }]}>
      <View style={styles.itemHead}>
        <View style={[styles.rowDot, dotStyle]} />
        <Flag country={country} code={code} width={24} />
        <View style={styles.nameWrap}>
          <Text style={styles.rowNameFit} numberOfLines={on ? 2 : 1}>{name}</Text>
        </View>
        {helmets > 0 && (
          <View style={styles.helmets} accessible accessibilityLabel={`${helmets} crew`}>
            {Array.from({ length: helmets }, (_, i) => <MiniHelmet key={i} />)}
          </View>
        )}
        <Text style={[styles.small, styles.rowSub]}>{sub}</Text>
        <Chevron open={on} />
      </View>
      {on && (
        <View style={styles.itemBody}>
          {!!kind && <Text style={styles.small}>{kind}</Text>}
          <Text style={styles.inUse}>{inUse}</Text>
          {!!crew && <Text style={styles.crewLine}>{crew}</Text>}
          <Text style={styles.infoNote}>{note}</Text>
        </View>
      )}
    </Pressable>
  );
}

export default function MapsScreen() {
  // Opens on the Moon, which has the most to explore.
  const [body, setBody] = useState<Body>('Moon');
  const [layers, setLayers] = useState({ iss: false, tg: false });
  const orbit: Orbit = layers.iss && layers.tg ? 'Both' : layers.iss ? 'ISS' : layers.tg ? 'Tiangong' : 'None';
  const scroll = useRef<ScrollViewInstance>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [openList, setOpenList] = useState(true);
  const [openOrbiters, setOpenOrbiters] = useState(true);
  const [openFlybys, setOpenFlybys] = useState(true);
  const [openCrewed, setOpenCrewed] = useState(true);
  const [showAllOrbiters, setShowAllOrbiters] = useState(false);
  const now = useNow(2000);
  const upcoming = useRemote('ll2-upcoming-v3', UPCOMING_URL, 30 * MINUTE, parseAllLaunches);
  const issTle = useRemote('tle-iss', TLE_URLS.ISS, 6 * HOUR, parseTle, true);
  const tgTle = useRemote('tle-tiangong', TLE_URLS.Tiangong, 6 * HOUR, parseTle, true);
  const issSat = useMemo(() => satrecFrom(issTle.data), [issTle.data]);
  const tgSat = useMemo(() => satrecFrom(tgTle.data), [tgTle.data]);
  const minute = Math.floor(now / 60000);
  const issTrack = useMemo(() => (issSat ? toPath(groundTrack(issSat, minute * 60000)) : ISS_TRACK), [issSat, minute]);
  const tgTrack = useMemo(() => (tgSat ? toPath(groundTrack(tgSat, minute * 60000)) : TG_TRACK), [tgSat, minute]);
  const issFix = issSat ? fixAt(issSat, new Date(now)) : null;
  const tgFix = tgSat ? fixAt(tgSat, new Date(now)) : null;
  const t = Math.floor(now / 200) % 360;
  const liveState = issTle.state === 'live' && tgTle.state === 'live' ? 'live' : issTle.state === 'loading' || tgTle.state === 'loading' ? 'loading' : issTle.data && tgTle.data ? 'saved' : 'error';

  const isEarth = body === 'Earth';
  const isMars = body === 'Mars';
  const accent = isMars ? C.sky : C.orange;
  const cardAccent = body === 'Moon' ? C.sky : accent;
  const orbiters = useMemo(() => [...(body === 'Mars' ? MARS_ORBITERS : body === 'Moon' ? MOON_ORBITERS : [])].sort((a, b) => b.year - a.year), [body]);
  const flybys = body === 'Moon' ? [...MOON_FLYBYS].sort((a, b) => b.year - a.year) : [];
  const orbiter = orbiters.find((o) => o.key === sel) ?? flybys.find((o) => o.key === sel) ?? null;
  const artemisSel = body === 'Moon' && sel === ARTEMIS_REGION.key;
  const places = useMemo(() => [...PLACES[body]].sort((a, b) => b.year - a.year), [body]);
  // Crewed landings get their own list; the robotic ones stay under Landers and Rovers.
  const crewedPlaces = places.filter((p) => p.crewed).sort((a, b) => b.name.localeCompare(a.name, 'en', { numeric: true }));
  const listPlaces = places.filter((p) => !p.crewed);
  const showIss = isEarth && (orbit === 'ISS' || orbit === 'Both');
  const showTg = isEarth && (orbit === 'Tiangong' || orbit === 'Both');
  const stationSel = (sel === 'ISS' && showIss) || (sel === 'Tiangong' && showTg) ? (sel as 'ISS' | 'Tiangong') : null;
  const place = places.find((p) => p.name === sel) ?? null;
  const curKey = stationSel ?? orbiter?.key ?? (artemisSel ? ARTEMIS_REGION.key : null) ?? place?.name ?? null;
  // With nothing selected, the Earth card shows the next launch and a fact about its site.
  // Launches from different sites within three days of the next one take turns, one per day.
  const candidates = useMemo(() => {
    if (!isEarth) return [];
    const withSite = (upcoming.data ?? [])
      .filter((l) => l.net > now)
      .sort((a, b) => a.net - b.net)
      .map((l) => ({ l, site: siteFor(l.site) }))
      .filter((x): x is { l: (typeof x)['l']; site: string } => !!x.site);
    if (!withSite.length) return [];
    const first = withSite[0].l.net;
    const seen = new Set<string>();
    return withSite.filter((x) => x.l.net - first < 3 * 86400000 && !seen.has(x.site) && !!seen.add(x.site)).slice(0, 3);
  }, [isEarth, upcoming.data, now]);
  const dayIndex = Math.floor(now / 86400000);
  const nextLaunch = candidates.length ? candidates[dayIndex % candidates.length] : null;
  const nextPlace = nextLaunch ? PLACES.Earth.find((p) => p.name === nextLaunch.site) ?? null : null;
  const fact = nextLaunch?.site ? SITE_FACTS[nextLaunch.site] : GENERAL_FACTS[Math.floor(now / 86400000) % GENERAL_FACTS.length];
  // A selected launch site shows its own next launch; without one, its info card.
  const siteLaunch = isEarth && place ? (upcoming.data ?? []).filter((l) => l.net > now && siteFor(l.site) === place.name).sort((a, b) => a.net - b.net)[0] ?? null : null;
  const showNext = isEarth && (!place || !!siteLaunch);
  const cardLaunch = place ? (siteLaunch ? { l: siteLaunch, site: place.name } : null) : nextLaunch;
  const cardPlace = place ?? nextPlace;
  // Each card shows the next launch from its site, so the title is the same before and after tapping.
  const cardTitle = 'Next launch';
  const cardFact = cardLaunch ? SITE_FACTS[cardLaunch.site] ?? fact : fact;
  const artemisLaunch = body === 'Moon' ? (upcoming.data ?? []).filter((l) => l.net > now && /artemis iv\b/i.test(`${l.mission} ${l.rocket}`)).sort((a, b) => a.net - b.net)[0] ?? null : null;
  const crewOf = (p: { crew?: { surface: string[]; orbit: string[] } } | null) =>
    p?.crew ? `On the Moon: ${p.crew.surface.join(' and ')}. In orbit: ${p.crew.orbit.join(', ')}.` : '';
  const crewLine = place ? crewOf(place) : orbiter && 'crew' in orbiter && Array.isArray(orbiter.crew) ? `Crew: ${orbiter.crew.join(', ')}` : '';
  const info = place
      ? { name: place.name, countries: place.country ? [place.country] : [], codes: place.code ? [place.code] : [], kind: place.kind, inUse: place.inUse, note: place.note, color: cardAccent }
      : orbiter
        ? { ...orbiter, color: C.sky }
      : artemisSel
        ? {
            name: ARTEMIS_REGION.name,
            countries: ['USA' as const],
            codes: [] as string[],
            kind: ARTEMIS_REGION.kind,
            inUse: artemisLaunch ? `Launch ${relative(artemisLaunch.net, now)}` : ARTEMIS_REGION.inUse,
            note: ARTEMIS_REGION.note,
            color: C.sky,
          }
      : { ...BODY_INFO[body === 'Mars' ? 'Mars' : 'Moon'], color: cardAccent };
  const iss = issFix ? project(issFix.lon, issFix.lat) : stationAt(t - 180, ORBITS.ISS.inclination, ORBITS.ISS.offset);
  const tg = tgFix ? project(tgFix.lon, tgFix.lat) : stationAt(((t + 150) % 360) - 180, ORBITS.Tiangong.inclination, ORBITS.Tiangong.offset);
  const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const liveStats = (name: string, f: typeof issFix) =>
    f
      ? [{ label: `${name} speed`, value: fmt(f.speedKmh), unit: 'km/h, live' }, { label: 'Altitude', value: fmt(f.altKm), unit: 'km, live' }, { label: 'Position', value: `${Math.abs(f.lat).toFixed(0)}°${f.lat >= 0 ? 'N' : 'S'}`, unit: `${Math.abs(f.lon).toFixed(0)}°${f.lon >= 0 ? 'E' : 'W'}` }]
      : null;
  const siteCountries = new Set(PLACES.Earth.map((p) => p.country ?? p.code)).size;
  const stats = !isEarth
    ? BODY_STATS[body]
    : orbit === 'None'
      ? [
          { label: 'Launch sites', value: String(PLACES.Earth.length), unit: 'on this map' },
          { label: 'Countries', value: String(siteCountries), unit: 'with sites shown' },
          { label: 'Next launch', value: candidates[0] ? relative(candidates[0].l.net, now).replace(/^in /, '') : '–', unit: candidates[0] ? 'from now' : '' },
        ]
      : orbit === 'ISS'
      ? liveStats('ISS', issFix) ?? BODY_STATS.ISS
      : orbit === 'Tiangong'
        ? liveStats('Tiangong', tgFix) ?? BODY_STATS.Tiangong
        : issFix && tgFix
          ? [{ label: 'ISS altitude', value: fmt(issFix.altKm), unit: 'km, live' }, { label: 'Tiangong', value: fmt(tgFix.altKm), unit: 'km, live' }, { label: 'One orbit', value: '~92', unit: 'minutes each' }]
          : BODY_STATS.Both;
  const toggle = (key: string) => setSel(sel === key ? null : key);

  // Each orbit button shows its layer; tapping the active button again hides the stations.
  // ISS and Tiangong are separate layers that can be combined; Both switches the two together.
  const pickOrbit = (o: Orbit) => {
    if (o === 'Both') setLayers(layers.iss && layers.tg ? { iss: false, tg: false } : { iss: true, tg: true });
    else if (o === 'ISS') setLayers({ ...layers, iss: !layers.iss });
    else if (o === 'Tiangong') setLayers({ ...layers, tg: !layers.tg });
    if (sel === 'ISS' || sel === 'Tiangong' || sel === 'Both') setSel(null);
  };
  // In the lists: the first tap opens the info, a second tap shows the place on the map.
  // Rows without a dot on the map (orbiters, crewed flybys) simply close on the second tap.
  const pickRow = (key: string, onMap = true) => {
    if (sel !== key) setSel(key);
    else if (onMap) scroll.current?.scrollTo({ y: 0, animated: true });
    else setSel(null);
  };

  const pickBody = (b: Body) => {
    setBody(b);
    setSel(null);
  };

  return (
    <Screen scrollRef={scroll} title="Maps" right={isEarth ? <LivePill state={liveState} /> : undefined}>
      <Segmented options={[{ value: 'Earth', label: 'Earth' }, { value: 'Moon', label: 'Moon' }, { value: 'Mars', label: 'Mars' }]} value={body} onChange={pickBody} />

      <View style={styles.map}>
        <Image source={MAP_IMAGES[body]} style={styles.fill} contentFit="contain" accessibilityLabel={`Map of ${body}`} />
        <Svg width="100%" height="100%" viewBox={`0 0 ${MAP_W} ${MAP_H}`} style={StyleSheet.absoluteFill} pointerEvents="none">
          {body === 'Moon' && (() => {
            const [ax, ay] = project(0, -84);
            return <Ellipse cx={ax} cy={ay} rx={34} ry={6} fill={artemisSel ? 'rgba(90,176,255,0.18)' : 'none'} stroke={C.sky} strokeWidth={1.2} strokeDasharray="3 3" />;
          })()}
          {!isEarth && <Ellipse cx={175} cy={120} rx={172} ry={115} fill="none" stroke={C.sky} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="3 5" />}
          {showIss && <Path d={issTrack} fill="none" stroke={ORBITS.ISS.color} strokeWidth={2} strokeDasharray="5 4" />}
          {showTg && <Path d={tgTrack} fill="none" stroke={ORBITS.Tiangong.color} strokeWidth={2} strokeDasharray="5 4" />}
          {showIss && (
            <>
              <Circle cx={iss[0]} cy={iss[1]} r={stationSel === 'ISS' ? 15 : 12} fill={ORBITS.ISS.color} opacity={stationSel === 'ISS' ? 0.4 : 0.25} />
              <Circle cx={iss[0]} cy={iss[1]} r={6} fill={C.text} stroke={ORBITS.ISS.color} strokeWidth={2.5} />
            </>
          )}
          {showTg && (
            <>
              <Circle cx={tg[0]} cy={tg[1]} r={stationSel === 'Tiangong' ? 15 : 12} fill={ORBITS.Tiangong.color} opacity={stationSel === 'Tiangong' ? 0.4 : 0.25} />
              <Circle cx={tg[0]} cy={tg[1]} r={6} fill={C.text} stroke={ORBITS.Tiangong.color} strokeWidth={2.5} />
            </>
          )}
        </Svg>
        {places.map((p) => {
          const [x, y] = project(p.lon, p.lat);
          const glow = !curKey && nextPlace?.name === p.name;
          const on = p.name === curKey || glow;
          const size = on ? 16 : 12;
          return (
            <Pressable
              key={p.name}
              onPress={() => toggle(p.name)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${p.name}, ${p.country ?? p.kind}${glow ? ', next launch' : ''}`}
              style={[styles.hit, { left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` }]}>
              <View
                style={[
                  { width: size, height: size, borderRadius: 999 },
                  isMars
                    ? { backgroundColor: C.text, borderWidth: 2.5, borderColor: C.sky, boxShadow: `0 0 0 ${on ? 5 : 4}px rgba(90,176,255,${on ? 0.35 : 0.2})` }
                    : p.crewed
                    ? { backgroundColor: C.text, borderWidth: 3, borderColor: C.orange, boxShadow: on ? '0 0 0 4px rgba(255,159,67,0.35)' : undefined }
                    : { backgroundColor: C.orange, borderWidth: 2, borderColor: on ? '#FFFFFF' : C.bg, boxShadow: on ? '0 0 0 4px rgba(255,159,67,0.35)' : undefined },
                ]}
              />
            </Pressable>
          );
        })}
        {places.filter((p) => p.label !== false || p.name === curKey || (!curKey && nextPlace?.name === p.name)).map((p) => {
          const [x, y] = project(p.lon, p.lat);
          const on = p.name === curKey || (!curKey && nextPlace?.name === p.name);
          const top = `${((y + p.dy - 9) / MAP_H) * 100}%` as const;
          const pos =
            p.anchor === 'start'
              ? { left: `${((x + p.dx) / MAP_W) * 100}%` as const, top }
              : p.anchor === 'end'
                ? { right: `${((MAP_W - x - p.dx) / MAP_W) * 100}%` as const, top }
                : { left: `${((x + p.dx) / MAP_W) * 100}%` as const, top, width: 120, marginLeft: -60, alignItems: 'center' as const };
          return (
            <Pressable key={`label-${p.name}`} onPress={() => toggle(p.name)} hitSlop={6} accessible={false} style={[styles.label, pos]}>
              <Text style={[styles.labelText, { color: on ? (isMars ? C.skySoft : C.orangeSoft) : C.text }]}>{p.name}</Text>
            </Pressable>
          );
        })}
        {body === 'Moon' && (() => {
          const [ax, ay] = project(0, -84);
          return (
            <Pressable
              onPress={() => toggle(ARTEMIS_REGION.key)}
              accessibilityRole="button"
              accessibilityLabel="Artemis IV, planned landing region"
              hitSlop={8}
              style={[styles.label, { right: `${((MAP_W - ax + 40) / MAP_W) * 100}%`, top: `${((ay - 8) / MAP_H) * 100}%` }]}>
              <Text style={[styles.labelText, { color: artemisSel ? C.skySoft : C.text }]}>Artemis IV</Text>
            </Pressable>
          );
        })()}
      </View>

      {showNext ? (
        <Pressable
          onPress={() => (place ? setSel(null) : nextPlace && setSel(nextPlace.name))}
          accessibilityRole="button"
          accessibilityHint={place ? 'Closes this card' : 'Opens the launch site on the map'}
          style={[styles.info, { borderColor: C.orange }]}>
          <View style={{ flex: 1, gap: 3 }}>
            {cardLaunch && cardPlace ? (
              <>
                <View style={styles.infoFlags}>
                  <Flag country={cardPlace.country} code={cardPlace.code} width={27} label />
                </View>
                <Text style={styles.infoName}>{`${cardTitle} from ${cardPlace.name}`}</Text>
                <Text style={styles.small}>{`${cardLaunch.l.rocket}, ${cardLaunch.l.mission}`}</Text>
                <Text style={styles.launchTime}>{dateTime(cardLaunch.l.net, true)}</Text>
              </>
            ) : (
              <Text style={styles.infoName}>{upcoming.state === 'loading' ? 'Loading the next launch…' : 'Launch sites'}</Text>
            )}
            <Text style={[styles.infoNote, { marginTop: 4 }]}>{cardFact.text}</Text>
          </View>
        </Pressable>
      ) : (
      <Pressable
        onPress={() => setSel(null)}
        disabled={!place && !orbiter && !artemisSel}
        accessibilityRole={place || orbiter || artemisSel ? 'button' : undefined}
        accessibilityHint={place || orbiter || artemisSel ? 'Closes this card' : undefined}
        style={[styles.info, { borderColor: info.color }]}>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={styles.infoFlags}>
            {info.countries.map((c) => <Flag key={c} country={c} width={27} label />)}
            {(info.codes ?? []).map((c) => <Flag key={c} country={null} code={c} width={27} label />)}
          </View>
          <Text style={styles.infoName}>{info.name}</Text>
          {!!info.kind && <Text style={styles.small}>{info.kind}</Text>}
          <Text style={styles.inUse}>{info.inUse}</Text>
          {!!crewLine && <Text style={styles.crewLine}>{crewLine}</Text>}
          <Text style={styles.infoNote}>{info.note}</Text>
        </View>
      </Pressable>
      )}

      {isEarth && (
        <View style={styles.orbits}>
          {(['ISS', 'Tiangong', 'Both'] as const).map((o) => {
            const on = o === 'Both' ? layers.iss && layers.tg : o === 'ISS' ? layers.iss : layers.tg;
            return (
              <Pressable key={o} onPress={() => pickOrbit(o)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.orbitBtn, on ? styles.orbitOn : styles.orbitOff]}>
                <View style={styles.orbitDot}>
                  {o !== 'Tiangong' && <View style={[styles.half, { backgroundColor: ORBITS.ISS.color }]} />}
                  {o !== 'ISS' && <View style={[styles.half, { backgroundColor: ORBITS.Tiangong.color }]} />}
                </View>
                <Text style={[styles.orbitText, { color: on ? C.text : C.muted }]}>{o}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <Text style={styles.tiny}>{s.label}</Text>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.tiny}>{s.unit}</Text>
          </View>
        ))}
      </View>

      <Section
        title={isEarth ? 'Launch Sites' : 'Landers and Rovers'}
        count={listPlaces.length}
        open={openList}
        onToggle={() => setOpenList(!openList)}>
        {listPlaces.map((p) => (
          <ItemRow
            key={p.name}
            on={p.name === curKey}
            onPress={() => pickRow(p.name)}
            name={p.name}
            sub={p.sub}
            country={p.country}
            code={p.code}
            dot={isMars ? 'mars' : p.crewed ? 'crewed' : 'orange'}
            accent={accent}
            kind={p.kind}
            inUse={p.inUse}
            note={p.note}
          />
        ))}
      </Section>
      {orbiters.length > 0 && (
        <Section title="Orbiters" count={orbiters.length} open={openOrbiters} onToggle={() => setOpenOrbiters(!openOrbiters)}>
          {(showAllOrbiters ? orbiters : orbiters.slice(0, 5)).map((o) => (
            <ItemRow
              key={o.key}
              on={o.key === curKey}
              onPress={() => pickRow(o.key, false)}
              name={o.name}
              sub={o.sub}
              country={o.country}
              code={o.code}
              dot="sky"
              accent={C.sky}
              kind={o.kind}
              inUse={o.inUse}
              note={o.note}
            />
          ))}
          {orbiters.length > 5 && (
            <Pressable onPress={() => setShowAllOrbiters(!showAllOrbiters)} accessibilityRole="button" accessibilityState={{ expanded: showAllOrbiters }} style={styles.moreBtn}>
              <Text style={styles.moreText}>{showAllOrbiters ? 'Show fewer' : 'Show more orbiters'}</Text>
            </Pressable>
          )}
        </Section>
      )}
      {crewedPlaces.length > 0 && (
        <Section title="Crewed landings" count={crewedPlaces.length} open={openCrewed} onToggle={() => setOpenCrewed(!openCrewed)}>
          {crewedPlaces.map((p) => (
            <ItemRow
              key={p.name}
              on={p.name === curKey}
              onPress={() => pickRow(p.name)}
              name={p.name}
              sub={p.sub}
              country={p.country}
              code={p.code}
              dot="crewed"
              accent={C.orange}
              kind={p.kind}
              inUse={p.inUse}
              note={p.note}
              helmets={p.crew ? p.crew.surface.length + p.crew.orbit.length : 0}
              crew={crewOf(p)}
            />
          ))}
        </Section>
      )}

      {flybys.length > 0 && (
        <Section title="Crewed flights around the Moon" count={flybys.length} open={openFlybys} onToggle={() => setOpenFlybys(!openFlybys)}>
          {flybys.map((o) => (
            <ItemRow
              key={o.key}
              on={o.key === curKey}
              onPress={() => pickRow(o.key, false)}
              name={o.name}
              sub={o.sub}
              country={o.country}
              code={o.code}
              dot="crewed"
              accent={C.orange}
              kind={o.kind}
              inUse={o.inUse}
              note={o.note}
              helmets={o.crew?.length ?? 0}
              crew={o.crew ? `Crew: ${o.crew.join(', ')}` : ''}
            />
          ))}
        </Section>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  map: { width: '100%', aspectRatio: MAP_W / MAP_H, marginVertical: 4 },
  label: { position: 'absolute' },
  rowSub: { minWidth: 34, textAlign: 'right', fontVariant: ['tabular-nums'] },
  moreBtn: { height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: 14, fontWeight: '600', color: C.text },
  nameWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowNameFit: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: C.text },
  helmets: { flexDirection: 'row', gap: 2 },
  crewLine: { fontSize: 13, color: C.text, lineHeight: 18 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, height: 36, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: C.orange, borderColor: C.orange },
  chipText: { fontSize: 15, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] },
  labelText: { fontSize: 10, fontWeight: '600', textShadowColor: C.bg, textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  stationHit: { width: 36, height: 36, marginLeft: -18, marginTop: -18 },
  hit: { position: 'absolute', width: 28, height: 28, marginLeft: -14, marginTop: -14, alignItems: 'center', justifyContent: 'center' },
  info: { minHeight: 168, flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderWidth: 1, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: 'rgba(13,33,71,0.9)' },
  infoFlags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 4 },
  infoName: { fontSize: 16, fontWeight: '600', color: C.text },
  launchTime: { fontSize: 13, fontWeight: '600', color: C.orangeSoft },
  inUse: { fontSize: 13, fontWeight: '600', color: C.skySoft },
  infoNote: { fontSize: 13, lineHeight: 19, color: C.text },
  small: { fontSize: 13, color: C.muted },
  tiny: { fontSize: 11, color: C.muted },
  orbits: { flexDirection: 'row', gap: 6 },
  orbitBtn: { flex: 1, height: 44, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  orbitOn: { borderWidth: 2, borderColor: C.sky, backgroundColor: 'rgba(90,176,255,0.18)' },
  orbitOff: { borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(13,33,71,0.8)' },
  orbitDot: { width: 10, height: 10, borderRadius: 999, overflow: 'hidden', flexDirection: 'row' },
  half: { flex: 1 },
  orbitText: { fontSize: 13, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  statValue: { fontWeight: '700', fontSize: 18, color: C.text, fontVariant: ['tabular-nums'] },
  h2: { fontFamily: F.display, fontSize: 22, color: C.text, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(13,33,71,0.8)' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginTop: 6 },
  sectionRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  item: { borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(13,33,71,0.8)', paddingHorizontal: 12 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  itemBody: { gap: 3, paddingBottom: 12, paddingLeft: 20 },
  rowDot: { width: 10, height: 10, borderRadius: 999 },
  rowName: { flex: 1, fontSize: 14, fontWeight: '600', color: C.text },
});
