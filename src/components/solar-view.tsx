import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, Polygon, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { Flag } from '@/components/flag';
import { ItemRow } from '@/components/item-row';
import { Section } from '@/components/section';
import { C } from '@/constants/theme';
import { MISSIONS, SOLAR_INFO } from '@/data/deepspace';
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

const dayText = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * Fourth Maps view: the planets where they are today (computed in the app) and
 * active deep-space missions (positions from NASA JPL Horizons, updated nightly).
 */
export function SolarView({ now, onShowMap }: { now: number; onShowMap: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [openList, setOpenList] = useState(true);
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
  const farthest = [...placed].sort((a, b) => (b.fromEarth ?? 0) - (a.fromEarth ?? 0))[0] ?? null;
  const signal = farthest?.fromEarth ? signalTime(farthest.fromEarth) : null;

  const extraFor = (r: (typeof rows)[number]) => {
    if (r.fromEarth == null) return deep.state === 'loading' ? 'Loading position…' : 'Position not available yet';
    const s = signalTime(r.fromEarth);
    return `${kmText(r.fromEarth)} from Earth, radio signal ${s.value} ${s.unit}`;
  };

  const pick = (key: string, fromList: boolean) => {
    if (sel !== key) setSel(key);
    else if (fromList && rows.find((r) => r.m.key === key)?.screen) onShowMap();
    else setSel(null);
  };

  const belt = [ringRadius(2.2), ringRadius(3.3)];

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
          {cur?.pos && cur.pos.track.length > 1 && (
            <Path d={pathOf(cur.pos.track)} fill="none" stroke={C.orange} strokeOpacity={0.7} strokeWidth={1.2} strokeDasharray="2 3" />
          )}
          {planets.map(({ p, pos }) => {
            const s = toScreen(pos[0], pos[1]);
            return (
              <G key={p}>
                <Circle cx={s.px} cy={s.py} r={planetSize(p)} fill={planetColor(p)} />
                {LABELLED.includes(p) && (
                  <SvgText
                    x={s.px > SOLAR_W - 24 ? s.px + 3 : s.px < 24 ? s.px - 3 : s.px}
                    y={s.py - planetSize(p) - 3}
                    fontSize={8}
                    fontWeight="600"
                    fill={C.muted}
                    textAnchor={s.px > SOLAR_W - 24 ? 'end' : s.px < 24 ? 'start' : 'middle'}>
                    {p}
                  </SvgText>
                )}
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
          {cur?.screen && (
            <SvgText
              x={cur.screen.px + (cur.screen.px > SOLAR_W - 90 ? -10 : 10)}
              y={cur.screen.py + (cur.screen.py < 16 ? 14 : -8)}
              fontSize={10}
              fontWeight="600"
              fill={C.orangeSoft}
              textAnchor={cur.screen.px > SOLAR_W - 90 ? 'end' : 'start'}>
              {cur.m.name}
            </SvgText>
          )}
        </Svg>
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
        disabled={!cur}
        accessibilityRole={cur ? 'button' : undefined}
        accessibilityHint={cur ? 'Closes this card' : undefined}
        style={[styles.info, { borderColor: cur ? C.orange : C.sky }]}>
        <View style={{ flex: 1, gap: 3 }}>
          {cur ? (
            <>
              <View style={styles.infoFlags}>
                {cur.m.countries.map((c) => <Flag key={c} country={c} width={27} label />)}
              </View>
              <Text style={styles.infoName}>{cur.m.name}</Text>
              <Text style={styles.small}>{`${cur.m.kind}, launched ${cur.m.year}`}</Text>
              <Text style={styles.inUse}>{cur.m.inUse}</Text>
              <Text style={styles.small}>{extraFor(cur)}</Text>
              <Text style={styles.infoNote}>{cur.m.note}</Text>
            </>
          ) : (
            <>
              <Text style={styles.infoName}>{SOLAR_INFO.name}</Text>
              <Text style={styles.small}>{SOLAR_INFO.kind}</Text>
              <Text style={styles.inUse}>
                {deep.data?.updated ? `Mission positions from NASA JPL, ${dayText(deep.data.updated)}` : deep.state === 'loading' ? 'Loading mission positions…' : 'Mission positions are not available yet'}
              </Text>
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
          <Text style={styles.tiny}>Farthest</Text>
          <Text style={styles.statValue}>{farthest?.fromEarth ? (farthest.fromEarth * 0.1495978707).toFixed(1) : '–'}</Text>
          <Text style={styles.tiny} numberOfLines={1}>{farthest ? `billion km, ${farthest.m.name}` : ''}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.tiny}>Signal time</Text>
          <Text style={styles.statValue}>{signal?.value ?? '–'}</Text>
          <Text style={styles.tiny}>{signal ? `${signal.unit}, one way` : ''}</Text>
        </View>
      </View>

      <Section title="Active Missions" count={MISSIONS.length} open={openList} onToggle={() => setOpenList(!openList)}>
        {rows.map((r) => (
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
  infoFlags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 4 },
  infoName: { fontSize: 16, fontWeight: '600', color: C.text },
  inUse: { fontSize: 13, fontWeight: '600', color: C.skySoft },
  infoNote: { fontSize: 13, lineHeight: 19, color: C.text },
  small: { fontSize: 13, color: C.muted },
  tiny: { fontSize: 11, color: C.muted },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  statValue: { fontWeight: '700', fontSize: 18, color: C.text, fontVariant: ['tabular-nums'] },
});
