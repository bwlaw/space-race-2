import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, Polygon, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { Flag } from '@/components/flag';
import { ItemRow, OfficialLink } from '@/components/item-row';
import { Section } from '@/components/section';
import { C } from '@/constants/theme';
import { MISSIONS, SOLAR_INFO } from '@/data/deepspace';
import { PAST_MISSIONS, PLANET_INFO, type FlagRef } from '@/data/solar-extra';
import { HOUR, useRemote } from '@/lib/remote';
import {
  DEEPSPACE_URL,
  distance,
  kmText,
  orbitPoints,
  parseDeepSpace,
  planetAt,
  planetColor,
  planetSize,
  PLANETS,
  ringRadius,
  signalTime,
  SOLAR_H,
  SOLAR_W,
  SUN,
  toScreen,
  type Planet,
} from '@/lib/solar';

const LABELLED: Planet[] = ['Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];

const pathOf = (pts: [number, number][]) =>
  pts.map(([x, y], i) => { const p = toScreen(x, y); return `${i ? 'L' : 'M'}${p.px.toFixed(1)} ${p.py.toFixed(1)}`; }).join('');

const FIRST = 10;

function Flags({ flags, label }: { flags: FlagRef[]; label?: string }) {
  if (!flags.length) return null;
  return (
    <View style={styles.infoFlags}>
      {!!label && <Text style={styles.flagLabel}>{label}</Text>}
      {flags.map((f) => <Flag key={f.country ?? f.code} country={f.country} code={f.code} width={27} label />)}
    </View>
  );
}

const dayText = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * Fourth Maps view: the planets where they are today (computed in the app) and
 * active deep-space missions (positions from NASA JPL Horizons, updated nightly).
 */
export function SolarView({ now, onShowMap }: { now: number; onShowMap: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [openList, setOpenList] = useState(true);
  const [openPast, setOpenPast] = useState(true);
  const [openPlanets, setOpenPlanets] = useState(true);
  const [allActive, setAllActive] = useState(false);
  const [allPast, setAllPast] = useState(false);
  const deep = useRemote('deepspace-v1', DEEPSPACE_URL, 6 * HOUR, parseDeepSpace);
  const day = Math.floor(now / 86400000);
  const dayMs = day * 86400000;

  const planets = useMemo(() => PLANETS.map((p) => ({ p, pos: planetAt(p, dayMs), orbit: pathOf(orbitPoints(p, dayMs)) })), [dayMs]);
  const earth = planets.find((x) => x.p === 'Earth')!.pos;
  const probes = deep.data?.probes ?? {};

  const rows = MISSIONS.map((m) => {
    const pos = probes[m.key];
    const xyz: [number, number, number] | null = pos ? [pos.x, pos.y, pos.z] : null;
    const fromSun = xyz ? Math.hypot(...xyz) : null;
    const fromEarth = xyz ? distance(xyz, earth) : null;
    return { m, pos, fromSun, fromEarth, screen: pos ? toScreen(pos.x, pos.y) : null };
  });
  const placed = rows.filter((r) => r.screen);
  const cur = rows.find((r) => r.m.key === sel) ?? null;
  // Keys: active missions by their own key, planets as "p:Mars", past missions as "x:juno".
  const curPlanet = sel?.startsWith('p:') ? PLANET_INFO.find((i) => `p:${i.planet}` === sel) ?? null : null;
  const curPast = sel?.startsWith('x:') ? PAST_MISSIONS.find((m) => `x:${m.key}` === sel) ?? null : null;
  const marked = curPlanet?.planet ?? (curPast && curPast.target !== 'belt' && curPast.target !== 'sun' ? curPast.target : null);
  const markColor = curPlanet ? C.sky : C.orange;
  const farthest = [...placed].sort((a, b) => (b.fromEarth ?? 0) - (a.fromEarth ?? 0))[0] ?? null;
  const signal = farthest?.fromEarth ? signalTime(farthest.fromEarth) : null;

  const extraFor = (r: (typeof rows)[number]) => {
    if (r.fromEarth == null) return deep.state === 'loading' ? 'Loading position…' : 'Position not available yet';
    const s = signalTime(r.fromEarth);
    return `${kmText(r.fromEarth)} from Earth, radio signal ${s.value} ${s.unit}`;
  };

  const onMap = (key: string) =>
    key.startsWith('p:') ? true : key.startsWith('x:') ? !!PAST_MISSIONS.find((m) => `x:${m.key}` === key)?.target : !!rows.find((r) => r.m.key === key)?.screen;
  const pick = (key: string, fromList: boolean) => {
    if (sel !== key) setSel(key);
    else if (fromList && onMap(key)) onShowMap();
    else setSel(null);
  };
  const planetLine = (p: (typeof PLANET_INFO)[number]) => {
    if (p.planet === 'Earth') return '';
    const pos = planets.find((x) => x.p === p.planet)!.pos;
    const d = distance(pos, earth);
    const s = signalTime(d);
    return `Today ${kmText(d)} from Earth, light takes ${s.value} ${s.unit}`;
  };

  const belt = [ringRadius(2.2), ringRadius(3.3)];

  // Planet labels, as boxes, so the selected mission's name can avoid them.
  type Box = { x0: number; y0: number; x1: number; y1: number };
  const hits = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const planetLabels = planets
    .filter(({ p }) => LABELLED.includes(p) || p === marked)
    .map(({ p, pos }) => {
      const sc = toScreen(pos[0], pos[1]);
      const anchor: 'start' | 'middle' | 'end' = sc.px > SOLAR_W - 24 ? 'end' : sc.px < 24 ? 'start' : 'middle';
      const x = anchor === 'end' ? sc.px + 3 : anchor === 'start' ? sc.px - 3 : sc.px;
      const y = sc.py - planetSize(p) - 3;
      const w = p.length * 4.6;
      const x0 = anchor === 'end' ? x - w : anchor === 'start' ? x : x - w / 2;
      return { p, x, y, anchor, box: { x0, y0: y - 7, x1: x0 + w, y1: y + 1 } };
    });
  // Try the four corners around the dot and take the one that covers the fewest
  // planet labels, planets and other missions; labels it still covers are hidden.
  const curLabel = (() => {
    if (!cur?.screen) return null;
    const { px, py } = cur.screen;
    const w = cur.m.name.length * 5.8 + 4;
    const dots: Box[] = [
      ...planets.map(({ pos }) => { const q = toScreen(pos[0], pos[1]); return { x0: q.px - 4, y0: q.py - 4, x1: q.px + 4, y1: q.py + 4 }; }),
      ...placed.filter((o) => o !== cur).map((o) => ({ x0: o.screen!.px - 3, y0: o.screen!.py - 3, x1: o.screen!.px + 3, y1: o.screen!.py + 3 })),
      { x0: SUN.x - 9, y0: SUN.y - 9, x1: SUN.x + 9, y1: SUN.y + 9 },
    ];
    const options = [
      { dx: 9, dy: -7, anchor: 'start' as const },
      { dx: 9, dy: 15, anchor: 'start' as const },
      { dx: -9, dy: -7, anchor: 'end' as const },
      { dx: -9, dy: 15, anchor: 'end' as const },
    ].map((o) => {
      const x = px + o.dx;
      const y = py + o.dy;
      const x0 = o.anchor === 'end' ? x - w : x;
      const box = { x0, y0: y - 9, x1: x0 + w, y1: y + 2 };
      const outside = box.x0 < 2 || box.x1 > SOLAR_W - 2 || box.y0 < 2 || box.y1 > SOLAR_H - 2;
      const score = (outside ? 100 : 0) + planetLabels.filter((l) => hits(box, l.box)).length * 3 + dots.filter((d) => hits(box, d)).length;
      return { x, y, anchor: o.anchor, box, score };
    });
    return options.sort((a, b) => a.score - b.score)[0];
  })();
  const hiddenLabels = new Set(curLabel ? planetLabels.filter((l) => hits(curLabel.box, l.box)).map((l) => l.p) : []);

  return (
    <>
      <View style={styles.map}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${SOLAR_W} ${SOLAR_H}`} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <RadialGradient id="sun" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFE9A8" stopOpacity={1} />
              <Stop offset="0.35" stopColor="#FFB547" stopOpacity={0.9} />
              <Stop offset="1" stopColor="#FF9F43" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={SUN.x} cy={SUN.y} rx={((belt[0] + belt[1]) / 2) * 1.45} ry={(belt[0] + belt[1]) / 2} fill="none" stroke="#8C99B3" strokeOpacity={0.14} strokeWidth={belt[1] - belt[0]} />
          {planets.map(({ p, orbit }) => (
            <Path key={`o-${p}`} d={orbit} fill="none" stroke={p === 'Earth' ? C.sky : '#8FA3C7'} strokeOpacity={p === 'Earth' ? 0.5 : 0.28} strokeWidth={1} />
          ))}
          <Circle cx={SUN.x} cy={SUN.y} r={11} fill="url(#sun)" />
          <Circle cx={SUN.x} cy={SUN.y} r={3.6} fill="#FFE9A8" />
          {curPast?.target === 'belt' && (
            <Ellipse cx={SUN.x} cy={SUN.y} rx={((belt[0] + belt[1]) / 2) * 1.45} ry={(belt[0] + belt[1]) / 2} fill="none" stroke={C.orange} strokeOpacity={0.35} strokeWidth={belt[1] - belt[0]} />
          )}
          {curPast?.target === 'sun' && <Circle cx={SUN.x} cy={SUN.y} r={13} fill="none" stroke={C.orange} strokeWidth={1.5} />}
          {marked && (() => {
            const pos = planets.find((x) => x.p === marked)!.pos;
            const q = toScreen(pos[0], pos[1]);
            return <Circle cx={q.px} cy={q.py} r={planetSize(marked) + 4.5} fill="none" stroke={markColor} strokeWidth={1.5} />;
          })()}
          {cur?.pos && cur.pos.track.length > 1 && (
            <Path d={pathOf(cur.pos.track)} fill="none" stroke={C.orange} strokeOpacity={0.7} strokeWidth={1.2} strokeDasharray="2 3" />
          )}
          {planets.map(({ p, pos }) => {
            const s = toScreen(pos[0], pos[1]);
            return (
              <G key={p}>
                <Circle cx={s.px} cy={s.py} r={planetSize(p)} fill={planetColor(p)} />
                {(() => {
                  const l = planetLabels.find((x) => x.p === p);
                  if (!l || hiddenLabels.has(p)) return null;
                  return (
                    <SvgText x={l.x} y={l.y - (p === marked ? 3 : 0)} fontSize={p === marked ? 10 : 8} fontWeight="600" fill={p === marked ? (curPlanet ? C.skySoft : C.orangeSoft) : C.muted} textAnchor={l.anchor}>
                      {p}
                    </SvgText>
                  );
                })()}
              </G>
            );
          })}
          {placed.map((r) => {
            const { px, py, edge } = r.screen!;
            if (!edge) return null;
            // Pointer toward the Sun's opposite side: a small triangle showing the direction.
            const a = Math.atan2(py - SUN.y, px - SUN.x);
            const tip = [px + Math.cos(a) * 6, py + Math.sin(a) * 6];
            const l = [px + Math.cos(a + 2.4) * 4, py + Math.sin(a + 2.4) * 4];
            const rr = [px + Math.cos(a - 2.4) * 4, py + Math.sin(a - 2.4) * 4];
            return <Polygon key={`e-${r.m.key}`} points={`${tip.join(',')} ${l.join(',')} ${rr.join(',')}`} fill={r.m.key === sel ? C.orange : C.orangeSoft} opacity={0.9} />;
          })}
          {curLabel && cur && (
            <G>
              <SvgText x={curLabel.x} y={curLabel.y} fontSize={10} fontWeight="600" fill={C.bg} stroke={C.bg} strokeWidth={3} strokeLinejoin="round" textAnchor={curLabel.anchor}>
                {cur.m.name}
              </SvgText>
              <SvgText x={curLabel.x} y={curLabel.y} fontSize={10} fontWeight="600" fill={C.orangeSoft} textAnchor={curLabel.anchor}>
                {cur.m.name}
              </SvgText>
            </G>
          )}
        </Svg>
        {planets.map(({ p, pos }) => {
          const q = toScreen(pos[0], pos[1]);
          return (
            <Pressable
              key={`hit-${p}`}
              onPress={() => pick(`p:${p}`, false)}
              accessibilityRole="button"
              accessibilityState={{ selected: sel === `p:${p}` }}
              accessibilityLabel={p}
              style={[styles.hit, { left: `${(q.px / SOLAR_W) * 100}%`, top: `${(q.py / SOLAR_H) * 100}%` }]}
            />
          );
        })}
        {placed.map((r) => {
          const { px, py, edge } = r.screen!;
          const on = r.m.key === sel;
          const size = on ? 12 : 7;
          return (
            <Pressable
              key={r.m.key}
              onPress={() => pick(r.m.key, false)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${r.m.name}, ${r.m.inUse}`}
              style={[styles.hit, { left: `${(px / SOLAR_W) * 100}%`, top: `${(py / SOLAR_H) * 100}%` }]}>
              {!edge && (
                <View
                  style={{
                    width: size,
                    height: size,
                    borderRadius: 999,
                    backgroundColor: C.orange,
                    borderWidth: 1.5,
                    borderColor: on ? '#FFFFFF' : C.bg,
                    boxShadow: on ? '0 0 0 4px rgba(255,159,67,0.35)' : undefined,
                  }}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => setSel(null)}
        disabled={!sel}
        accessibilityRole={sel ? 'button' : undefined}
        accessibilityHint={sel ? 'Closes this card' : undefined}
        style={[styles.info, { borderColor: cur || curPast ? C.orange : C.sky }]}>
        <View style={{ flex: 1, gap: 3 }}>
          {cur ? (
            <>
              <Flags flags={cur.m.countries.map((c) => ({ country: c }))} />
              <Text style={styles.infoName}>{cur.m.name}</Text>
              <Text style={styles.small}>{`${cur.m.kind}, launched ${cur.m.year}`}</Text>
              <Text style={styles.inUse}>{cur.m.inUse}</Text>
              <Text style={styles.small}>{extraFor(cur)}</Text>
              <Text style={styles.infoNote}>{cur.m.note}</Text>
              <OfficialLink url={cur.m.link} />
            </>
          ) : curPlanet ? (
            <>
              <Flags flags={curPlanet.reachedBy} label="Visited by" />
              <Text style={styles.infoName}>{curPlanet.planet}</Text>
              <Text style={styles.small}>{curPlanet.order}</Text>
              <Text style={styles.inUse}>{`${curPlanet.fromSun} from the Sun`}</Text>
              <Text style={styles.small}>{`Year ${curPlanet.year} · Day ${curPlanet.day} · ${curPlanet.moons === 1 ? '1 moon' : `${curPlanet.moons} moons`}`}</Text>
              {curPlanet.planet !== 'Earth' && <Text style={styles.small}>{planetLine(curPlanet)}</Text>}
              <Text style={styles.infoNote}>{curPlanet.fact}</Text>
              <OfficialLink url={curPlanet.link} />
            </>
          ) : curPast ? (
            <>
              <Flags flags={curPast.flags} />
              <Text style={styles.infoName}>{curPast.name}</Text>
              <Text style={styles.small}>{`${curPast.kind}, ${curPast.years}`}</Text>
              <Text style={styles.inUse}>{curPast.where}</Text>
              <Text style={styles.infoNote}>{curPast.note}</Text>
              <OfficialLink url={curPast.link} />
            </>
          ) : (
            <>
              <Text style={styles.infoName}>{SOLAR_INFO.name}</Text>
              <Text style={styles.small}>{SOLAR_INFO.kind}</Text>
              <Text style={styles.inUse}>{`8 planets, ${MISSIONS.length} active and ${PAST_MISSIONS.length} past missions`}</Text>
              <Text style={styles.infoNote}>{SOLAR_INFO.note}</Text>
            </>
          )}
        </View>
      </Pressable>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.tiny}>Active missions</Text>
          <Text style={styles.statValue}>{MISSIONS.length}</Text>
          <Text style={styles.tiny}>on this map</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.tiny} numberOfLines={1}>{farthest?.m.name ?? 'Farthest'}</Text>
          <Text style={styles.statValue}>{farthest?.fromEarth ? (farthest.fromEarth * 0.1495978707).toFixed(1) : '–'}</Text>
          <Text style={styles.tiny}>{farthest ? 'billion km away' : ''}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.tiny}>Signal time</Text>
          <Text style={styles.statValue}>{signal?.value ?? '–'}</Text>
          <Text style={styles.tiny}>{signal ? `${signal.unit}, one way` : ''}</Text>
        </View>
      </View>

      <Text style={styles.updated}>
        {deep.data?.updated
          ? `Positions from NASA JPL, updated ${dayText(deep.data.updated)}`
          : deep.state === 'loading' ? 'Loading mission positions…' : 'Mission positions are not available yet'}
      </Text>

      <Section title="Active Missions" count={MISSIONS.length} open={openList} onToggle={() => setOpenList(!openList)}>
        {(allActive ? rows : rows.slice(0, FIRST)).map((r) => (
          <ItemRow
            key={r.m.key}
            on={r.m.key === sel}
            onPress={() => pick(r.m.key, true)}
            name={r.m.name}
            sub={String(r.m.year)}
            country={r.m.countries[0]}
            dot="orange"
            accent={C.orange}
            kind={r.m.kind}
            inUse={r.m.inUse}
            extra={extraFor(r)}
            note={r.m.note}
            link={r.m.link}
          />
        ))}
        {rows.length > FIRST && (
          <Pressable onPress={() => setAllActive(!allActive)} accessibilityRole="button" accessibilityState={{ expanded: allActive }} style={styles.moreBtn}>
            <Text style={styles.moreText}>{allActive ? 'Show fewer' : 'Show more missions'}</Text>
          </Pressable>
        )}
      </Section>

      <Section title="Past Missions" count={PAST_MISSIONS.length} open={openPast} onToggle={() => setOpenPast(!openPast)}>
        {(allPast ? PAST_MISSIONS : PAST_MISSIONS.slice(0, FIRST)).map((m) => (
          <ItemRow
            key={m.key}
            on={`x:${m.key}` === sel}
            onPress={() => pick(`x:${m.key}`, true)}
            name={m.name}
            sub={String(m.ended)}
            country={m.flags[0].country}
            code={m.flags[0].code}
            dot="crewed"
            accent={C.orange}
            kind={`${m.kind}, ${m.years}`}
            inUse={m.where}
            note={m.note}
            link={m.link}
          />
        ))}
        {PAST_MISSIONS.length > FIRST && (
          <Pressable onPress={() => setAllPast(!allPast)} accessibilityRole="button" accessibilityState={{ expanded: allPast }} style={styles.moreBtn}>
            <Text style={styles.moreText}>{allPast ? 'Show fewer' : 'Show more missions'}</Text>
          </Pressable>
        )}
      </Section>

      <Section title="Planets" count={PLANET_INFO.length} open={openPlanets} onToggle={() => setOpenPlanets(!openPlanets)}>
        {PLANET_INFO.map((p) => (
          <ItemRow
            key={p.planet}
            on={`p:${p.planet}` === sel}
            onPress={() => pick(`p:${p.planet}`, true)}
            name={p.planet}
            sub=""
            country={null}
            hideFlag
            dot="sky"
            dotColor={planetColor(p.planet)}
            accent={C.sky}
            kind={p.order}
            inUse={`${p.fromSun} from the Sun`}
            extra={`Year ${p.year} · Day ${p.day} · ${p.moons === 1 ? '1 moon' : `${p.moons} moons`}`}
            note={p.fact}
            link={p.link}
          />
        ))}
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  map: { width: '100%', aspectRatio: SOLAR_W / SOLAR_H, marginVertical: 4 },
  hit: { position: 'absolute', width: 24, height: 24, marginLeft: -12, marginTop: -12, alignItems: 'center', justifyContent: 'center' },
  info: { minHeight: 168, flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderWidth: 1, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: 'rgba(13,33,71,0.9)' },
  infoFlags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, marginBottom: 4 },
  infoName: { fontSize: 16, fontWeight: '600', color: C.text },
  inUse: { fontSize: 13, fontWeight: '600', color: C.skySoft },
  infoNote: { fontSize: 13, lineHeight: 19, color: C.text },
  small: { fontSize: 13, color: C.muted },
  tiny: { fontSize: 11, color: C.muted },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  updated: { fontSize: 12, color: C.muted, marginTop: -2 },
  flagLabel: { fontSize: 12, color: C.muted, marginRight: 2 },
  moreBtn: { height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: 14, fontWeight: '600', color: C.text },
  statValue: { fontWeight: '700', fontSize: 18, color: C.text, fontVariant: ['tabular-nums'] },
});
