import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Flag } from '@/components/flag';
import { OrbitingStation } from '@/components/orbiting-station';
import { LivePill, Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { Segmented } from '@/components/toggles';
import { C } from '@/constants/theme';
import type { Country } from '@/data/countries';
import type { Station } from '@/data/crew';
import { STATIONS } from '@/data/places';
import { CREWED_URL, dockedUrl, enRoute, type WorldLaunch, EXPEDITIONS_URL, IN_SPACE_URL, mergeCrew, parseAllLaunches, parseDocked, parseExpeditions, parseInSpace, parseLaunches, PREVIOUS_URL, relative, UPCOMING_URL } from '@/lib/ll2';
import { HOUR, useRemote } from '@/lib/remote';
import { dateTime } from '@/lib/time';
import { fixAt, parseTle, satrecFrom, TLE_URLS } from '@/lib/stations';

const ORBIT_ART = require('@/assets/images/scenes/orbit-bg.png');

function Helmet() {
  return (
    <Svg width={42} height={42} viewBox="0 0 40 40">
      <Circle cx={20} cy={18} r={15} fill="#E9EEF7" />
      <Path d="M9 17 C9 10 31 10 31 17 C31 24 26 27 20 27 C14 27 9 24 9 17 Z" fill="#1C5BB0" />
      <Path d="M13 14 C15 12 19 11 22 12" stroke={C.skySoft} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Rect x={11} y={31} width={18} height={6} rx={3} fill="#B9C6DC" />
    </Svg>
  );
}

export default function SpaceScreen() {
  const [view, setView] = useState<Station | 'Spacecraft'>('ISS');
  const station: Station = view === 'Tiangong' ? 'Tiangong' : 'ISS';
  const [open, setOpen] = useState<number>(0);
  const [openLaunches, setOpenLaunches] = useState(true);
  const router = useRouter();
  const [dockUrl] = useState(() => dockedUrl());
  const docked = useRemote('ll2-docked-v2', dockUrl, HOUR, parseDocked);
  // Same list (and cache) as the Race screen's latest launches, to catch visitors without a docking record yet.
  const recent = useRemote('ll2-previous-v2', PREVIOUS_URL, 30 * 60 * 1000, parseLaunches);
  const crewed = useRemote('ll2-crewed', CREWED_URL, HOUR, parseAllLaunches);
  // The Launch screen's list (same cache) also catches crewed flights the filtered query misses.
  const upcomingAll = useRemote('ll2-upcoming-v3', UPCOMING_URL, 30 * 60 * 1000, parseAllLaunches);

  const { data, state } = useRemote('ll2-crew', EXPEDITIONS_URL, HOUR, parseExpeditions);
  const inSpace = useRemote('ll2-in-space', IN_SPACE_URL, HOUR, parseInSpace);
  const [now] = useState(() => Date.now());
  const issTle = useRemote('tle-iss', TLE_URLS.ISS, 6 * HOUR, parseTle, true);
  const tgTle = useRemote('tle-tiangong', TLE_URLS.Tiangong, 6 * HOUR, parseTle, true);
  const sat = useMemo(() => satrecFrom(station === 'ISS' ? issTle.data : tgTle.data), [station, issTle.data, tgTle.data]);
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 3000);
    return () => clearInterval(id);
  }, []);
  const fix = sat ? fixAt(sat, new Date(tick)) : null;
  const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const everyone = useMemo(() => mergeCrew(data ?? null, inSpace.data ?? null), [data, inSpace.data]);
  const crew = everyone.filter((p) => p.station === station).sort((a, b) => a.lastFlight - b.lastFlight || b.totalDays - a.totalDays);
  const count = (s: Station) => everyone.filter((p) => p.station === s).length;
  const tally = useMemo(() => {
    const counts = new Map<string, { country: Country | null; code: string; n: number }>();
    for (const p of everyone) {
      const key = p.country ?? p.code;
      const cur = counts.get(key) ?? { country: p.country, code: p.code, n: 0 };
      cur.n += 1;
      counts.set(key, cur);
    }
    return [...counts.values()].sort((a, b) => b.n - a.n);
  }, [everyone]);

  const pickView = (v: Station | 'Spacecraft') => {
    setView(v);
    setOpen(0);
  };
  const craft = useMemo(() => {
    const known = docked.data ?? [];
    const all = [...known, ...enRoute(recent.data ?? [], known, now)];
    const onWay = (c: (typeof all)[number]) => !c.docked || c.docked > now;
    // On their way first (newest launch first), then docked: ISS, then Tiangong, longest docked first.
    return all.sort((a, b) =>
      onWay(a) !== onWay(b) ? (onWay(a) ? -1 : 1)
      : onWay(a) ? (b.launched ?? 0) - (a.launched ?? 0)
      : a.station !== b.station ? (a.station === 'ISS' ? -1 : 1)
      : a.docked - b.docked,
    ).map((c) => ({ ...c, onWay: onWay(c) }));
  }, [docked.data, recent.data, now]);
  const nextCrewed = useMemo(() => {
    const byId = new Map<string, WorldLaunch>();
    for (const l of crewed.data ?? []) byId.set(l.id, l);
    for (const l of upcomingAll.data ?? []) if (l.crewed) byId.set(l.id, l);
    return [...byId.values()].filter((l) => l.net > now - 3600000).sort((a, b) => a.net - b.net);
  }, [crewed.data, upcomingAll.data, now]);

  return (
    <Screen title="In Space" right={<LivePill state={state} />}>
      <View style={styles.hero}>
        <Image source={ORBIT_ART} style={styles.fill} contentFit="cover" accessible={false} />
        <OrbitingStation />
        <View style={styles.heroText}>
          <Text style={styles.count} accessibilityLabel={`${everyone.length} people off Earth`}>{everyone.length}</Text>
          <Text style={styles.countLabel}>People off Earth</Text>
        </View>
        <View style={styles.tally}>
          {tally.slice(0, 6).map((t) => (
            <View key={t.country ?? t.code} style={styles.tallyChip} accessible accessibilityLabel={`${t.country ?? t.code}: ${t.n}`}>
              <Flag country={t.country} code={t.code} width={18} />
              <Text style={styles.tallyText}>{t.n}</Text>
            </View>
          ))}
        </View>
      </View>

      <Segmented
        options={[
          { value: 'ISS', label: `ISS (${count('ISS')})` },
          { value: 'Tiangong', label: `Tiangong (${count('Tiangong')})` },
          { value: 'Spacecraft', label: 'Spacecraft' },
        ]}
        value={view}
        onChange={pickView}
      />
      {view === 'Spacecraft' ? (
        <View style={{ gap: 8 }}>
          {craft.map((c) => {
            const where = c.station === 'ISS' ? 'the ISS' : 'Tiangong';
            const days = Math.max(0, Math.floor((now - c.docked) / 86400000));
            const since = c.launched ? relative(c.launched, now).replace(/ ago$/, '') : null;
            const label = c.onWay ? `${c.name}, ${c.kind}, on the way to ${where}${since ? `, launched ${since} ago` : ''}` : `${c.name}, ${c.kind}, docked at ${where}, ${days} days`;
            return (
              <View key={c.id} style={styles.card} accessible accessibilityLabel={label}>
                <View style={styles.cardRow}>
                  <Flag country={c.country} code={c.code} width={30} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.craftHead}>
                      <Text style={[styles.name, { flexShrink: 1 }]} numberOfLines={1}>{c.name}</Text>
                      <View style={[styles.kindTag, c.kind === 'Cargo' && styles.kindCargo]}>
                        <Text style={[styles.kindText, c.kind === 'Cargo' && { color: C.muted }]}>{c.kind}</Text>
                      </View>
                    </View>
                    <Text style={[styles.role, c.onWay && { color: C.orangeSoft }]}>
                      {c.onWay ? `On the way to ${where}` : `Docked at ${where}${c.port ? `, ${c.port}` : ''}`}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.days}>{c.onWay ? since ?? '–' : days}</Text>
                    <Text style={styles.tiny}>{c.onWay ? 'since launch' : 'days docked'}</Text>
                  </View>
                </View>
              </View>
            );
          })}
          {craft.length === 0 && (
            <Text style={styles.role}>{docked.state === 'loading' ? 'Loading spacecraft…' : docked.state === 'error' ? 'Spacecraft could not be loaded. Check your connection.' : 'No spacecraft docked right now.'}</Text>
          )}
          <Text style={styles.note}>Crew and cargo spacecraft at the ISS and Tiangong, and those on their way. The crew spacecraft are the crews’ ride home.</Text>
        </View>
      ) : (
      <>
      <View style={styles.stationCard}>
        <View style={styles.stationFlags}>
          {STATIONS[station].countries.map((c) => <Flag key={c} country={c} width={27} label />)}
          {(STATIONS[station].codes ?? []).map((c) => <Flag key={c} country={null} code={c} width={27} label />)}
        </View>
        <Text style={styles.stationName}>{STATIONS[station].name}</Text>
        <Text style={styles.stationUse}>{STATIONS[station].inUse}</Text>
        <Text style={styles.stationNote}>{STATIONS[station].note}</Text>
        <Text style={styles.stationLive}>{fix ? `Right now: ${fmt(fix.altKm)} km up, ${fmt(fix.speedKmh)} km/h` : STATIONS[station].kind}</Text>
      </View>

      <View style={{ gap: 8 }}>
        {crew.map((p, i) => {
          const expanded = open === i;
          const daysUp = Math.max(0, Math.floor((now - p.lastFlight) / 86400000));
          return (
            <Pressable
              key={p.id}
              onPress={() => setOpen(expanded ? -1 : i)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={`${p.name}, ${p.role}, ${p.nationality}, ${daysUp} days in space`}
              style={styles.card}>
              <View style={styles.cardRow}>
                <View style={styles.avatar}>
                  <Helmet />
                  <View style={styles.badge}>
                    <Flag country={p.country} code={p.code} width={20} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.role}>{p.role}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.days}>{daysUp}</Text>
                  <Text style={styles.tiny}>days up</Text>
                </View>
              </View>
              {expanded && (
                <View style={styles.details}>
                  {([['Country', p.nationality || p.code], ['Agency', p.agency || '–'], ['In space total', `${p.totalDays} days`]] as const).map(([k, v]) => (
                    <View key={k} style={styles.detail}>
                      <Text style={styles.tiny}>{k}</Text>
                      <Text style={styles.detailValue}>{v}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Pressable>
          );
        })}
        {crew.length === 0 && (
          <Text style={styles.role}>{state === 'loading' ? 'Loading crews…' : state === 'error' ? 'Crews could not be loaded. Check your connection.' : 'Nobody on board right now.'}</Text>
        )}
      </View>
      </>
      )}

      <Section title="Next crewed launches" count={nextCrewed.length} open={openLaunches} onToggle={() => setOpenLaunches(!openLaunches)}>
        {nextCrewed.slice(0, 5).map((l) => (
          <Pressable
            key={l.id}
            onPress={() => router.navigate({ pathname: '/', params: { launch: l.id, t: String(Date.now()) } })}
            accessibilityRole="button"
            accessibilityHint="Opens this launch on the Launch screen"
            accessibilityLabel={`${l.rocket}, ${l.mission}, ${relative(l.net, now)}`}
            style={styles.card}>
            <View style={styles.cardRow}>
              <Flag country={l.country} code={l.code} width={30} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{l.mission}</Text>
                <Text style={styles.role}>{`${l.rocket}, ${l.site}`}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.soon}>{relative(l.net, now)}</Text>
                <Text style={styles.tiny}>{dateTime(l.net)}</Text>
              </View>
            </View>
          </Pressable>
        ))}
        {nextCrewed.length === 0 && (
          <Text style={styles.role}>{crewed.state === 'loading' ? 'Loading crewed launches…' : 'No crewed launches announced right now.'}</Text>
        )}
      </Section>
      <Text style={styles.credit}>Crew data: Launch Library 2 by The Space Devs</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  hero: { height: 200, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: '#050E24' },
  heroText: { position: 'absolute', left: 18, top: 16 },
  count: { fontWeight: '700', fontSize: 72, lineHeight: 76, color: C.text, fontVariant: ['tabular-nums'] },
  countLabel: { fontSize: 15, color: '#CFE3FF' },
  tally: { position: 'absolute', left: 18, bottom: 14, flexDirection: 'row', gap: 6 },
  tallyChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 4, paddingRight: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(6,18,43,0.8)' },
  tallyText: { fontSize: 12, fontWeight: '600', color: C.text },
  note: { fontSize: 13, color: C.muted, marginTop: -4 },
  card: { borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingVertical: 10, paddingHorizontal: 12, gap: 8 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 42, height: 42 },
  badge: { position: 'absolute', right: -4, bottom: -1, borderWidth: 1.5, borderColor: C.bg, borderRadius: 3 },
  name: { fontSize: 15, fontWeight: '600', color: C.text },
  role: { fontSize: 13, color: C.muted },
  craftHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kindTag: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, borderWidth: 1, borderColor: C.sky },
  kindCargo: { borderColor: C.line },
  kindText: { fontSize: 11, fontWeight: '600', color: C.skySoft },
  soon: { fontSize: 14, fontWeight: '600', color: C.orangeSoft },
  days: { fontWeight: '700', fontSize: 17, color: C.sky, fontVariant: ['tabular-nums'] },
  tiny: { fontSize: 11, color: C.muted },
  credit: { fontSize: 11, color: C.dim },
  stationCard: { borderWidth: 1, borderColor: C.sky, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: 'rgba(13,33,71,0.9)', gap: 3 },
  stationFlags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 4 },
  stationName: { fontSize: 16, fontWeight: '600', color: C.text },
  stationUse: { fontSize: 13, fontWeight: '600', color: C.skySoft },
  stationNote: { fontSize: 13, lineHeight: 19, color: C.text },
  stationLive: { fontSize: 13, fontWeight: '600', color: C.green, marginTop: 4 },
  details: { flexDirection: 'row', gap: 8 },
  detail: { flex: 1, borderRadius: 10, padding: 8, backgroundColor: 'rgba(6,18,43,0.7)' },
  detailValue: { fontSize: 14, fontWeight: '600', color: C.text },
});
