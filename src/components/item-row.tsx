import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Flag } from '@/components/flag';
import { Chevron } from '@/components/section';
import { C } from '@/constants/theme';
import type { Country } from '@/data/countries';

/** Expandable list row used on the Maps tab (sites, landers, orbiters, missions). */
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
  extra?: string;
  /** Official website, shown as a link at the bottom of the open row. */
  link?: string;
  /** Rows without a flag (planets). */
  hideFlag?: boolean;
  /** Dot colour instead of the standard dot styles. */
  dotColor?: string;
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

export function ItemRow({ on, onPress, name, sub, country, code, dot, accent, kind, inUse, note, helmets = 0, crew, extra, link, hideFlag, dotColor }: ItemProps) {
  const dotStyle =
    dot === 'mars'
      ? { backgroundColor: C.text, borderWidth: 2.5, borderColor: C.sky }
      : dot === 'sky'
        ? { backgroundColor: C.sky, borderWidth: 1.5, borderColor: C.text }
        : dot === 'crewed'
          ? { backgroundColor: C.text, borderWidth: 2.5, borderColor: C.orange }
          : { backgroundColor: C.orange };
  const dotFinal = dotColor ? { backgroundColor: dotColor } : dotStyle;
  const tint = accent === C.sky ? 'rgba(90,176,255,0.12)' : 'rgba(255,159,67,0.12)';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: on }} style={[styles.item, on && { borderColor: accent, backgroundColor: tint }]}>
      <View style={styles.itemHead}>
        <View style={[styles.rowDot, dotFinal]} />
        {!hideFlag && <Flag country={country} code={code} width={24} />}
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
          {!!extra && <Text style={styles.small}>{extra}</Text>}
          <Text style={styles.infoNote}>{note}</Text>
          {!!link && <OfficialLink url={link} />}
        </View>
      )}
    </Pressable>
  );
}

/** "Official site ↗", opening in the in-app browser. */
export function OfficialLink({ url }: { url: string }) {
  return (
    <Pressable onPress={() => WebBrowser.openBrowserAsync(url)} accessibilityRole="link" accessibilityLabel="Official site" hitSlop={8} style={styles.linkWrap}>
      <Text style={styles.link}>Official site ↗</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  linkWrap: { alignSelf: 'flex-start', marginTop: 6 },
  link: { fontSize: 14, fontWeight: '600', color: C.sky },
  item: { borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(13,33,71,0.8)', paddingHorizontal: 12 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  itemBody: { gap: 3, paddingBottom: 12, paddingLeft: 20 },
  rowDot: { width: 10, height: 10, borderRadius: 999 },
  nameWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowNameFit: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: C.text },
  helmets: { flexDirection: 'row', gap: 2 },
  rowSub: { minWidth: 34, textAlign: 'right', fontVariant: ['tabular-nums'] },
  small: { fontSize: 13, color: C.muted },
  inUse: { fontSize: 13, fontWeight: '600', color: C.skySoft },
  crewLine: { fontSize: 13, color: C.text, lineHeight: 18 },
  infoNote: { fontSize: 13, lineHeight: 19, color: C.text },
});
